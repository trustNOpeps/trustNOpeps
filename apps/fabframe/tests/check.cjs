const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
// Evaluate the production calculation function without binding browser controls.
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const defs=source.match(/const defs\s*=\s*\[[\s\S]*?\];/)[0];
const calc=source.slice(source.indexOf('function calculate('),source.indexOf('function render('));
const FabPro=require('../engineering.js');
const calculate=vm.runInNewContext(defs+';'+calc+';calculate',{FabPro});
const p={w:600,d:400,h:700,s:30,t:2,stock:6000,kerf:3,rho:7850};
test('default geometry, volume and mass',()=>{const q=calculate(p);assert.equal(q.parts.length,12);assert.equal(q.total,6320);assert.equal((30*30-26*26)*q.total,1415680);assert.ok(Math.abs(q.mass-11.113088)<1e-9);});
test('stock allocation conserves lengths and kerf',()=>{const q=calculate(p);assert.equal(q.bins.flatMap(b=>b.cuts).length,12);assert.ok(q.bins.every(b=>b.used<=p.stock));assert.equal(q.bins.reduce((s,b)=>s+b.used,0),q.total+12*p.kerf);});
test('reject invalid geometry and stock',()=>{for(const patch of [{t:10,s:15},{w:NaN},{stock:1000,w:2400},{h:250,s:100},{rho:0},{kerf:-1}])assert.throws(()=>calculate({...p,...patch}));});
test('material mass scales with density',()=>{assert.ok(Math.abs(calculate({...p,rho:2700}).mass/calculate(p).mass-2700/7850)<1e-12);});

const Cad=require('../cad-export.js');
test('frame variants and closed oriented STEP topology',()=>{for(const [design,count] of [['upper',8],['open',12],['mid',16]]){const q=calculate({...p,design,trim:5});assert.equal(q.parts.length,count);assert.equal(q.bins.flatMap(b=>b.cuts).length,count);assert.ok(q.bins.every(b=>b.used<=5990));assert.equal(q.packing.optimal,true);assert.equal((Cad.step(q).match(/MANIFOLD_SOLID_BREP/g)||[]).length,count);for(const part of q.parts){const mesh=Cad.tubeMesh(part,q.t),edges=new Map();for(const f of mesh.faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],k=[a,b].sort((a,b)=>a-b).join(':');edges.set(k,(edges.get(k)||0)+(a<b?1:-1))}assert.ok([...edges.values()].every(v=>v===0));}}});
test('exact packing beats first fit decreasing on known example',()=>{const q=FabPro.pack([6,5,3,2,2,2].map(l=>({l})),10,0);assert.equal(q.bins.length,2);assert.equal(q.optimal,true)});
test('beam, weld and quotation reference values',()=>{const b=FabPro.beam({s:30,t:2,L:540,P:500,E:200000,Fy:235});assert.equal(b.M,67500);assert.ok(b.deflection>0);const w=FabPro.weld({force:500,leg:2,length:25,count:2,allowable:80});assert.ok(Math.abs(w.stress-7.0710678118654755)<1e-9);assert.equal(FabPro.quote({bars:2,price:180000,labor:150000,finish:0,delivery:0,markup:20,tax:0}).total,612000)});

test('IDs follow the solid order even for equal cuts',()=>{
  for(const design of ['upper','open','mid']){
    const q=calculate({...p,w:600,d:600,h:540,design});
    const items=q.bins.flatMap(b=>b.cuts);
    assert.equal(new Set(items.map(c=>c.id)).size,q.parts.length);
    items.forEach(({id,l})=>{
      const part=q.parts[Number(id.slice(1))-1];
      assert.equal(part[3+part[6]],l);
    });
  }
});
test('fractional stock and end trims balance without rounding away a cut',()=>{
  const q=calculate({...p,w:712.5,s:32.1,t:1.8,h:802.3,kerf:3.2,trim:2.2});
  assert.equal(q.rows[1][1],648.3);
  const spare=q.bins.reduce((n,b)=>n+q.packing.capacity-b.used,0);
  assert.ok(Math.abs(spare+q.total+q.parts.length*q.kerf+2*q.trim*q.bins.length-q.stock*q.bins.length)<1e-7);
  assert.equal(FabPro.pack([{l:999.9}],1000,.1).bins.length,1);
  assert.throws(()=>FabPro.pack([{l:999.9}],1000,.2));
});
test('lower clearance applies only to layouts with lower rails',()=>{
  const small={...p,h:250,s:100};
  assert.equal(calculate({...small,design:'upper'}).parts.length,8);
  for(const design of ['open','mid'])assert.throws(()=>calculate({...small,design}));
});
test('independent beam reference, zero force and input boundaries',()=>{
  const beam={s:30,t:2,L:540,P:500,E:200000,Fy:235};
  const a=FabPro.beam(beam);
  assert.ok(Math.abs(a.I-29418.666666666668)<1e-8);
  assert.ok(Math.abs(a.deflection-500*540**3/(48*200000*29418.666666666668))<1e-10);
  assert.equal(FabPro.beam({...beam,P:0}).yieldRatio,null);
  assert.throws(()=>FabPro.beam({...beam,E:0}));
  assert.throws(()=>FabPro.weld({force:1,leg:2,length:10,count:1.5,allowable:80}));
  assert.equal(FabPro.quote({bars:2,price:180000,labor:150000,finish:20000,delivery:10000,markup:20,tax:10}).total,712800);
});

const Frame=require('../frame.js');
const base={elastic:200000,nu:.3,support:'fixed',gravity:'off',at:'shared',fx:0,fy:0,fz:1000};
function near(x,y,abs=1e-7) {assert.ok(Math.abs(x-y)<abs, x+' differs from '+y)}
test('3D beam cantilever against axial, torsion and both bending solutions',()=>{
  const S=Frame.section(30,2,200000,.3), L=830;
  const K=Frame.element(L,S).K.slice(6).map(row=>row.slice(6));
  const F=Frame.factor(K);
  const x=Frame.solve(F,[145,260,355,780,0,0]);
  near(x[0],145*L/(S.A*S.E));
  near(x[1],260*L**3/(3*S.E*S.I));
  near(x[2],355*L**3/(3*S.E*S.I));
  near(x[3],780*L/(S.G*S.J));
  near(x[4],-355*L**2/(2*S.E*S.I));
  near(x[5],260*L**2/(2*S.E*S.I));
  assert.equal(Frame.factor([[1,0],[0,0]]),null);
});
test('nine independent 2026-11-29 frame references, unrounded tolerance',()=>{
  for(const [design,values] of [
    ['upper',[[.003823,1.116],[.166658,24.332],[.155945,5.021]]],
    ['open',[[.003823,1.116],[.160774,23.937],[.124911,3.909]]],
    ['mid',[[.003823,1.116],[.139922,22.627],[.065001,2.912]]]
  ]) {
    const q=calculate({...p,design});
    [{},{at:'front',fz:500},{fx:100,fz:0}].forEach((patch,i)=>{
      const a=Frame.analyse(q,{...base,...patch});
      near(a.peakMM,values[i][0],.000001);
      near(a.critical.peakMPa,values[i][1],.001);
      assert.ok(a.balance<1e-8&&a.modeError<1e-5);
    });
  }
});
test('column eigenvalues, pinned, fixed and cantilever Euler solutions',()=>{
  const S=Frame.section(30,2,200000,.3), L=1400, n=12;
  const block=Frame.element(L/n,S);
  for(const [factor,held] of [[1,[0,2*n]],[.5,[0,1,2*n,2*n+1]],[2,[0,1]]]){
    const free=Array.from({length:2*(n+1)},(_,i)=>i).filter(i=>!held.includes(i));
    const [K,H]=['K','H'].map(key=>{
      const M=free.map(()=>Array(free.length).fill(0));
      for(let j=0;j<n;j++)for(let a=0;a<4;a++)for(let b=0;b<4;b++){
        const i=free.indexOf(2*j+a), k=free.indexOf(2*j+b),m=[1,5,7,11];
        if(i>=0&&k>=0)M[i][k]+=block[key][m[a]][m[b]];
      }
      return M;
    });
    const cr=Frame.buckling(K,H);
    near(cr.lambda/(Math.PI**2*S.E*S.I/(factor*L)**2),1,.0002);
    assert.ok(cr.residual<1e-5);
    assert.equal(Frame.buckling(K,H.map(row=>row.map(x=>-x))),null);
  }
});
test('gravity balances at all feet and eccentric loads produce anchor demand',()=>{
  const q=calculate({...p,design:'mid'});
  for(const support of ['fixed','pinned']){
    const a=Frame.analyse(q,{...base,support,gravity:'on',fx:100,fy:-65,at:'leg4'});
    assert.ok(a.balance<1e-8);
    near(a.reactions.reduce((sum,r)=>sum+r.force[2],0),1000+q.mass*9.80665,1e-6);
    if(support==='pinned')for(const r of a.reactions)near(Math.hypot(...r.moment),0,1e-5);
    assert.ok(a.reactions.some(r=>r.force[2]<0));
  }
});
test('elastic response doubles and buckling multiplier halves',()=>{
  const q=calculate(p), a=Frame.analyse(q,base), b=Frame.analyse(q,{...base,fz:2000});
  near(a.lambda,b.lambda*2,.0001);
  near(2*a.peakMM,b.peakMM);
  for(const r of a.reactions)near(r.force[2],250);
  const z=Frame.analyse(q,{...base,fz:0});
  assert.equal(z.lambda,null);near(z.peakMM,0);
});
test('mesh sensitivity in all layouts, combined loading',()=>{
  for(const design of ['upper','open','mid']){
    const q=calculate({...p,design}),v={...base,gravity:'on',fx:100,fy:20,at:'front'};
    const a=Frame.analyse(q,v,4),b=Frame.analyse(q,v,8);
    near(a.peakMM/b.peakMM,1,.02);
    near(a.lambda/b.lambda,1,.01);
    near(a.critical.peakMPa/b.critical.peakMPa,1,.01);
  }
});
test('two-block Miner damage uses range, handles zero load and rejects invalid cycles',()=>{
  const curve={ref:80,cycles:2e6,m:3},blocks=[{min:-1,max:1,n:1e6},{min:0,max:1,n:2e6}];
  const f=Frame.fatigue(40,curve,blocks);
  near(f.damage,.625);near(f.bins[0].life,2e6);
  near(Frame.fatigue(0,curve,blocks).damage,0);
  assert.throws(()=>Frame.fatigue(40,curve,[{min:1,max:1,n:4000}]));
  const v={...base,at:'front',curve,blocks},q=calculate(p);
  near(Frame.analyse(q,v).fatigue.damage,Frame.analyse(q,{...v,gravity:'on'}).fatigue.damage);
});
test('preflight rejects mismatched cuts, displaced solids and open shells',()=>{
  const q=calculate({...p,s:32.1,w:712.5,t:1.8,h:802.3});
  const a=Frame.inspect(q);assert.equal(a.interfaces,16);
  near(a.volumeMm3,q.mass*1e9/q.rho,.0001);
  const bad=structuredClone(q);bad.bins[0].cuts[0].l++;
  assert.throws(()=>Frame.inspect(bad));
  const shifted=structuredClone(q);shifted.parts[4][0]++;
  assert.throws(()=>Frame.inspect(shifted));
  const original=Cad.tubeMesh;
  try{
    Cad.tubeMesh=(...args)=>{const m=original(...args);m.faces.pop();return m};
    assert.throws(()=>Frame.inspect(q));
  }finally{Cad.tubeMesh=original}
});

const Data=require('../evidence.js');
test('flat plate reference and axial tension does not trigger leg compression',()=>{
  near(Frame.plate(102,1,210000,.3),75.92003385,.001);
  const a=Frame.analyse(calculate(p),{...base,fz:-1000});
  near(a.wall.compressionMPa,0,1e-7);
});
test('nonlinear tangent matches central differences including initial curvature',()=>{
  const d=Array.from({length:12},(_,i)=>.002*Math.sin(i)),seed=d.map(x=>-2.3*x);
  const e={L:135,local:Frame.element(135,Frame.section(30,2,200000,.3))};
  const calc=d=>Frame.membrane(e,d,seed,44800000);
  const {tangent}=calc(d);
  for(let i=0;i<12;i++){
    const perturb=h=>calc(d.map((x,j)=>j===i?x+h:x)).correction;
    const a=perturb(1e-7),b=perturb(-1e-7);
    for(let j=0;j<12;j++)near((a[j]-b[j])/2e-7,tangent[j][i],1e-4);
  }
});
test('second order axial shortening, imperfection reversal and loss of stability',()=>{
  const q=calculate(p),v={...base,order:'second',bow:0};
  const r=Frame.analyse(q,v);
  near(r.second[0].peakMM,250*685/(200000*224),1e-8);
  const a=Frame.analyse(q,{...v,bow:1});
  assert.equal(a.second.length,2);
  for(const s of a.second){
    assert.ok(s.converged&&s.ratio<1e-7&&s.peakMM>r.peakMM);
  }
  near(a.second[0].peakMM,a.second[1].peakMM,1e-5);
  assert.equal(Frame.analyse(q,{...v,fz:0,bow:1}).second[0].reason,'no-mode');
  assert.equal(Frame.analyse(q,{...v,fz:r.lambda*1100}).second[0].reason,'critical');
});
test('weld toe extrapolation, reversal, rainflow residuals, history validation',()=>{
  const f=Data.weld([[0,0],[60,30],[0,0]],80,2e6,3);
  near(f.range,80);near(f.damage,5e-7,1e-12);
  const bins=Data.rainflow([0,1,1,4,2,5,0]);
  assert.deepEqual(bins.map(b=>[b.range,b.n]),[[2,1],[5,.5],[5,.5]]);
  assert.throws(()=>Data.weld([[0,0],[0,0]],80,2e6,3));
  assert.throws(()=>Data.observations('1,','weld'));
});
test('load test residuals and distinct closed-offer cohorts',()=>{
  const frame=Frame.analyse(calculate(p),base);
  near(Data.observations('0,-0.1','trial',frame).rmseMM,.1);
  assert.throws(()=>Data.observations('999999,1','trial',frame));
  const groups=Data.observations('100,1\n100,0\n150,0','offers');
  assert.deepEqual(groups.map(g=>g.conversion),[.5,0]);
  assert.throws(()=>Data.observations('100,2','offers'));
});

// Independent closed-form reference for an initially sinusoidal pin-ended column.
// At P/Pcr=1/2 the incremental lateral deflection equals the initial amplitude.
test('second order reproduces amplification of a sinusoidally imperfect column',()=>{
  const ctx={};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../frame.js'),'utf8')
    .replace('const api={','const api={nonlinear,addBlock,'),ctx);
  const {nonlinear,addBlock}=ctx.Frame3D;
  const sec=Frame.section(30,2,200000,.3),L=2000,n=12,total=6*(n+1);
  let size=0;
  const free=Array.from({length:total},(_,i)=>{
    const j=i%6;
    return ((j===0&&i>0)||(j===1&&i>1&&i<6*n)||j===5)?size++:-1;
  });
  const K=Array.from({length:size},()=>new Float64Array(size));
  const edges=Array.from({length:n},(_,i)=>{
    const dofs=Array.from({length:12},(_,j)=>6*i+j);
    const ids=dofs.map(k=>free[k]),local=Frame.element(L/n,sec);
    addBlock(K,ids,local.K);
    return {dofs,ids,local,L:L/n,weight:new Float64Array(12)};
  });
  const load=new Float64Array(total),seed=new Float64Array(total);
  load[6*n]=-.5*Math.PI**2*sec.E*sec.I/L**2;
  for(let i=0;i<=n;i++){
    seed[6*i+1]=Math.sin(Math.PI*i/n);
    seed[6*i+5]=Math.PI/L*Math.cos(Math.PI*i/n);
  }
  const expand=u=>free.map(k=>k<0?0:u[k]);
  const shape=u=>Array.from({length:n+1},(_,i)=>u.slice(6*i,6*i+3));
  const result=nonlinear(K,edges,free,load,sec,seed,expand,shape,2);
  assert.ok(result.converged);
  near(result.moved[n/2][1],2,.0001);
});
