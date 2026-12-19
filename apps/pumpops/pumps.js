/* PumpOps. Steady rotodynamic curves in m³/h, m, %, electrical kW.
   Methods: https://datatool.pumps.org/pump-fundamentals/pump-curves
   https://datatool.pumps.org/pump-fundamentals/combined */
(function(root){
'use strict';
const header='id,source,q,h,eff,npshr,speed,trim,porMin,porMax,aorMin,aorMax,active';
function demo(){
  return [header,...['A','B'].flatMap(id=>['0,60,45','100,40,78','200,0,50'].map(row=>
    id+',Synthetic V3 reference,'+row+',,100,100,,,,,'+(id==='A'?1:0)))].join('\n');
}
function check(ok,msg){if(!ok)throw Error(msg)}
function num(t,min,max,label){
  check((typeof t==='number'||(typeof t==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(t)))&&
    Number.isFinite(+t)&&+t>=min&&+t<=max,label+' outside '+min+'…'+max);
  return +t;
}
function parse(csv){
  check(typeof csv==='string'&&csv.length<=200000,'Curve CSV required (≤200k characters)');
  const lines=csv.trim().split(/\r?\n/);
  check(lines.shift().split(',').map(s=>s.trim()).join(',')===header,'Expected '+header);
  check(lines.length>=2&&lines.length<=800,'Use 2–800 curve rows');
  const groups=new Map();
  for(const line of lines){
    const fields=line.match(/(?:^|,)(?:"(?:[^"]|"")*"|[^",]*)(?=,|$)/g)||[];
    check(fields.join('')===line&&fields.length===13,'Expected 13 CSV fields per row');
    const row=fields.map((x,i)=>(i?x.slice(1):x).replace(/^"(.*)"$/,'$1').replaceAll('""','"').trim());
    const [id,source,q,h,eff,npshr,speed,trim,pl,pu,al,au,active]=row;
    check(id&&id.length<=50&&source&&source.length<=300&&!/^[+@=-]/.test(id)&&!/^[+@=-]/.test(source),'ID and source required (plain text)');
    const tag=JSON.stringify([source,...row.slice(6)]);
    if(!groups.has(id)){
      check(groups.size<12,'Maximum 12 units');
      const scale=num(speed,1,100,'Speed %')*num(trim,95,100,'Trim %')/10000;
      function range(a,b,label){
        if(!a&&!b)return null;
        check(a&&b&&+a<+b,label+' requires both bounds in ascending order');
        return [num(a,0,1e6,label)*scale,num(b,0,1e6,label)*scale];
      }
      const por=range(pl,pu,'POR'),aor=range(al,au,'AOR');
      check(!por||!aor||(por[0]>=aor[0]&&por[1]<=aor[1]),'POR must be within AOR');
      check(active==='0'||active==='1','Active must be 1 or 0');
      groups.set(id,{id,source,tag,scale,speed:+speed,por,aor,active:active==='1',data:[]});
    }
    const u=groups.get(id);
    check(u.tag===tag,'Inconsistent settings for '+id);
    const p={q:num(q,0,1e6,'Flow')*u.scale,h:num(h,0,1e5,'Head')*u.scale**2,
      eff:eff===''?null:num(eff,0,100,'Efficiency'),
      npshr:npshr===''?null:num(npshr,0,1e5,'NPSHr')};
    check(!u.data.length||p.q>u.data.at(-1).q,'Flow must strictly increase for '+id);
    check(p.eff!==0||!p.q||!p.h,'Zero efficiency at positive duty');
    if(u.scale!==1)p.npshr=null;
    u.data.push(p);
  }
  for(const u of groups.values()){
    check(u.data.length>=2&&u.data.some(p=>p.h>0),'Need two points and positive head for '+u.id);
    // Only a sampled maximum, not a fitted or guaranteed BEP.
    u.best=u.data.every(p=>p.eff!==null)?u.data.filter(p=>p.q&&p.h&&p.eff)
      .sort((a,b)=>b.eff-a.eff)[0]:null;
  }
  return [...groups.values()];
}
function interpolate(data,x,key='q'){
  const sign=key==='q'?1:-1;
  let lo=0,hi=data.length-1;
  while(hi-lo>1){
    const mid=(hi+lo)>>1;
    if((data[mid][key]-x)*sign<0)lo=mid;else hi=mid;
  }
  const a=data[lo],b=data[hi],t=(x-a[key])/(b[key]-a[key]);
  check(t>=-1e-8&&t<=1+1e-8,'Outside curve domain');
  if(t<=0)return a;
  if(t>=1)return b;
  const mix=k=>a[k]==null||b[k]==null?null:a[k]+(b[k]-a[k])*t;
  return {q:mix('q'),h:mix('h'),eff:mix('eff'),npshr:mix('npshr')};
}
// Parameterize by head for parallel units; splitting at every knot keeps
// all branch inversions linear. A blocked branch is not a zero-power motor.
function group(units,parallel){
  let knots;
  if(parallel){
    for(const u of units)check(u.data[0].q===0&&u.data.every((p,i,d)=>!i||p.h<d[i-1].h),
      'Parallel needs Q=0 and strictly decreasing head for '+u.id);
    const low=Math.max(...units.map(u=>u.data.at(-1).h));
    knots=units.flatMap(u=>u.data.map(p=>p.h)).filter(h=>h>=low);
  }else{
    const low=Math.max(...units.map(u=>u.data[0].q)),high=Math.min(...units.map(u=>u.data.at(-1).q));
    knots=units.flatMap(u=>u.data.map(p=>p.q)).filter(q=>q>=low&&q<=high);
  }
  const xs=[...new Set(knots)].sort((a,b)=>parallel?b-a:a-b);
  function at(x){
    const parts=units.map(u=>parallel&&x>u.data[0].h?
      {...u.data[0],blocked:true}:interpolate(u.data,x,parallel?'h':'q'));
    const sum=k=>parts.reduce((s,p)=>s+p[k],0);
    return {q:parallel?sum('q'):x,h:parallel?x:sum('h'),parts};
  }
  return {xs,at};
}
function analyze(csv,system,options={}){
  const {mode='single',npsha}=options;
  check(['single','series','parallel'].includes(mode),'Invalid mode');
  const value=(k,d,a,b)=>num(options[k]===undefined?d:options[k],a,b,k);
  const duty=value('duty',80,0,1e7),rho=value('rho',998,.01,5e4),
    motor=value('motor',94,.01,100),drive=value('drive',97,.01,100),
    tolerance=value('tolerance',5,0,100),reserve=value('margin',1,0,1e5);
  const all=parse(csv),active=all.filter(u=>u.active),warnings=[];
  check(active.length,'Set active=1 on at least one unit');
  const selected=mode==='single'?active.slice(0,1):active;
  if(selected.length<active.length)warnings.push('Single: first active unit only.');
  if(all.some(u=>u.scale!==1))warnings.push('Affinity estimate: verify speed, trim, efficiency and limits. NPSHr withheld for changed curves.');
  if(mode==='parallel')warnings.push('Ideal check valves, common headers and no branch losses. Verify isolation and reverse flow.');
  if(mode==='series')warnings.push('Zero interstage loss. Check casing pressure and downstream suction conditions.');
  if(all.some(u=>!u.por||!u.aor))warnings.push('Missing operating limits. Request POR and AOR from supplier.');
  if(all.some(u=>u.data.some(p=>p.npshr==null)))warnings.push('NPSHr incomplete. Verify before selection.');
  function evaluate(units,{q,h,parts},details){
    const available=details&&npsha?npsha(q):null;
    check(available==null||Number.isFinite(available),'Invalid NPSHa');
    let boost=0,required=null,shaft=0,motorRequired=0,eligible=q>0&&h>0;
    const rows=parts.map((p,i)=>{
      const {id,best,por,aor,data}=units[i],flags=[];
      const hydraulic=rho*9.80665*p.q*p.h/3.6e6;
      const motorMin=p.eff&&hydraulic?hydraulic*100/p.eff:null;
      if(motorMin===null){shaft=motorRequired=null;eligible=false}
      else if(shaft!==null){shaft+=motorMin;motorRequired=Math.max(motorRequired,motorMin)}
      const kw=motorMin===null?null:motorMin*1e4/motor/drive;
      const inRange=r=>p.q>=r[0]&&p.q<=r[1];
      check(kw===null||Number.isFinite(kw),'Invalid power at '+id+'; check efficiency');
      if(p.blocked)flags.push('check valve closed / reverse-flow risk');
      else if(!p.q)flags.push('shutoff');
      else if(p.q===data.at(-1).q)flags.push('upper curve limit / check runout');
      else if(p.q===data[0].q)flags.push('lower curve limit');
      if(aor&&!inRange(aor)){flags.push('outside AOR');eligible=false}
      if(por)flags.push(inRange(por)?'POR':'outside POR');
      if(!aor||!por){flags.push('verify limits');eligible=false}
      if(!motorMin)flags.push('power unknown');
      if(p.npshr==null||available==null){flags.push('verify NPSH');eligible=false}
      if(p.npshr!=null){
        required=Math.max(required??-Infinity,p.npshr-boost);
        if(available!=null&&(available+boost<=p.npshr||available+boost-p.npshr<reserve)){flags.push('NPSH shortfall');eligible=false}
      }
      if(available!=null&&available+boost<=0){eligible=false;flags.push('nonpositive NPSHa')}
      const row={id,q:p.q,h:p.h,bep:best?.q??null,eff:p.eff,npshr:p.npshr,kw,motorMin,
        npsha:available==null?null:available+boost,status:flags.join(' · ')||'review'};
      if(mode==='series')boost+=p.h;
      return row;
    });
    if(parts.some(p=>p.npshr==null||p.blocked))required=null;
    const hydraulic=rho*9.80665*q*h/3.6e6;
    const kw=shaft===null?null:shaft*1e4/motor/drive,eff=shaft?100*hydraulic/shaft:null;
    check(kw===null||Number.isFinite(kw),'Invalid group power');
    const margin=available==null||required===null?null:available-required;
    const matched=duty>0&&Math.abs(q-duty)<=duty*tolerance/100+1e-8;
    const score=eligible&&matched?eff*Math.min(q/duty,duty/q):null;
    const status=[!matched?'outside duty':null,...new Set(rows.map(r=>r.status))].filter(Boolean).join(' · ');
    return {q,h,kw,shaft,hydraulic,motorRequired,eff,npsha:available,npshr:required,margin,status,units:rows,score};
  }
  // Bracket within each linear segment, including knots. This is a bounded
  // scan, not proof of uniqueness for arbitrary non-monotone system models.
  const cache=new Map();
  function solve(units,plot=false){
    const key=JSON.stringify(units.map(u=>u.id));
    if(cache.has(key))return cache.get(key);
    const {xs,at}=group(units,mode==='parallel'&&units.length>1);
    const points=[],curve=[];
    function residual(x){
      const {q,h}=at(x),loss=system(q);
      check(Number.isFinite(loss),'Invalid system head');
      return h-loss;
    }
    function add(x){
      const p=at(x);
      if(!points.length||Math.abs(points.at(-1).q-p.q)>1e-8*Math.max(1,p.q))
        points.push(evaluate(units,p,true));
    }
    let last,prev,coincident=false;
    function scan(x){
      const y=residual(x);
      if(plot){
        const {q,h,kw,shaft,eff,npshr}=evaluate(units,at(x),false);
        curve.push({q,h,kw,shaft,eff,npshr});
      }
      if(Math.abs(y)<1e-9){
        if(Math.abs(prev)<1e-9)coincident=true;
        else add(x);
      }else if(Math.abs(prev)>=1e-9&&prev*y<0){
        let a=last,b=x;
        for(let k=0;k<70;k++){
          const mid=(a+b)/2,f=residual(mid);
          if(Math.abs(f)<1e-10){a=b=mid;break}
          if(f*prev>0)a=mid;else b=mid;
        }
        check(Math.abs(residual((a+b)/2))<1e-6,'Unresolved hydraulic residual');
        add((a+b)/2);
      }
      last=x;prev=y;
    }
    if(xs.length)scan(xs[0]);
    for(let i=1;i<xs.length;i++){
      const n=Math.max(4,Math.ceil((plot?120:32)/(xs.length-1)));
      for(let j=1;j<=n;j++)scan(j===n?xs[i]:xs[i-1]+(xs[i]-xs[i-1])*j/n);
    }
    if(coincident)points.length=0;
    const status=coincident?'Coincident curves':!xs.length?'No shared domain':
      points.length===0?'No intersection':points.length>1?'Multiple intersections':points[0].status;
    const summary=points.length===1?points[0]:{q:null,h:null,kw:null,eff:null,score:null,status};
    const result={summary,points,curve,status};
    cache.set(key,result);
    return result;
  }
  const {points,curve,status}=solve(selected,true);
  if(points.length!==1)warnings.push(status+'. No unique operating point.');
  if(points.length>1)points.forEach(p=>{p.score=null;p.status='Multiple intersections · '+p.status});
  const rank=all.map(u=>({id:u.id,...solve([u]).summary})).sort((a,b)=>(b.score??-1)-(a.score??-1));
  const stages=selected.map((_,i)=>{
    const set=selected.slice(0,i+1);
    return {ids:set.map(u=>u.id).join(' + '),...solve(set).summary};
  });
  const bep=all.filter(u=>u.best).map(u=>({id:u.id,...u.best}));
  // Match the same useful duty for one unit at a time. The baseline has
  // a discharge valve and no drive. The alternative removes the valve loss.
  function control(u){
    const target=system(duty),d=u.data;
    const row={id:u.id,q:duty,head:target};
    const stop=status=>({...row,status});
    if(!(target>0&&duty>0))return stop('positive duty required');
    if(duty<d[0].q||duty>d.at(-1).q)return stop('outside curve');
    if(d.some((p,i)=>i&&p.h>d[i-1].h))return stop('nonmonotone curve');
    const base=interpolate(d,duty);
    if(base.h<target)return stop('insufficient head');
    row.valve_m=base.h-target;
    const inside=(r,q)=>!r||(q>=r[0]&&q<=r[1]);
    if(!inside(u.aor,duty))return stop('outside AOR');
    const suction=npsha?.(duty);
    if(suction!=null){
      check(Number.isFinite(suction),'Invalid NPSHa');
      if(suction<=0)return stop('nonpositive NPSHa');
      if(base.npshr!=null&&(suction<=base.npshr||suction-base.npshr<reserve))return stop('NPSH shortfall');
    }
    // H(s) = s² Href(Q/s) increases with s for decreasing head.
    // Bound speed by the last measured flow and the parser's 1% guard.
    let lo=Math.max(duty/d.at(-1).q,1/u.speed),hi=1;
    const atSpeed=s=>interpolate(d,Math.min(d.at(-1).q,duty/s));
    if(lo*lo*atSpeed(lo).h>target+1e-9)return stop('speed outside curve');
    for(let i=0;i<60;i++){
      const s=(lo+hi)/2;
      if(s*s*atSpeed(s).h<target)lo=s;else hi=s;
    }
    const v=atSpeed(hi);
    if(Math.abs(hi*hi*v.h-target)>1e-6)return stop('unresolved speed');
    row.speed_pct=hi*u.speed;
    if(!inside(u.aor,v.q))return stop('outside AOR');
    if(!v.eff||!base.eff)return stop('power unknown');
    const factor=rho*9.80665*duty/3.6e6*10000/motor;
    const valve_kW=factor*base.h/base.eff,vfd_kW=factor*target/v.eff*100/drive;
    check(Number.isFinite(valve_kW)&&Number.isFinite(vfd_kW),'Invalid control power');
    const flags=['verify NPSH','verify speed'];
    if(!u.aor||!u.por)flags.push('verify limits');
    if(!inside(u.por,duty)||!inside(u.por,v.q))flags.push('outside POR');
    return {...row,valve_kW,vfd_kW,delta_kW:valve_kW-vfd_kW,status:flags.join(' · ')};
  }
  return {rank,points,curve,warnings,bep,stages,controls:all.map(control)};
}
const api={demo,analyze,parse,header};
if(typeof module!=='undefined')module.exports=api;
root.Pumps=api;
})(globalThis);
