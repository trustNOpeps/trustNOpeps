'use strict';
// Signed flow in L/s, piezometric head in m. H-W for full water pipes.
// See https://epanet-manual.readthedocs.io/en/latest/3_network_model.html
// SI coefficient https://stax.strath.ac.uk/downloads/2227mq00t?locale=en#page=36
const PipeNet = (() => {
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  function number(x,min,max) {
    check(typeof x==='string' && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(x) && +x>=min && +x<=max,
      'Invalid number / Angka tidak valid ('+min+' … '+max+')');
    return +x;
  }
  function rows(text,max) {
    check(typeof text==='string' && text.length<=30000 && text.trim(),'Empty or long input / Isian kosong atau terlalu panjang');
    const result=text.trim().split(/\r?\n/).map(r=>r.split(',').map(x=>x.trim()));
    check(result.length<=max,'Max. '+max);
    return result;
  }
  function parse(nodeText,pipeText) {
    const map=new Map(),nodes=[],pipes=[],fixed=[],unknown=[];
    for(const row of rows(nodeText,100)){
      const [id,type,z,value]=row,key=id.toUpperCase();
      check(row.length===4 && /^[a-zA-Z][a-zA-Z0-9_-]{0,29}$/.test(id) && !map.has(key) && ['J','R'].includes(type),'Check node / Periksa simpul #'+(nodes.length+1));
      const n={id,type,z:number(z,-1000,10000),value:number(value,-1000,10000),i:-1};
      if(type==='J'){check(n.value>=0,'Demand / Kebutuhan ≥ 0');n.i=unknown.length;unknown.push(n)}
      else {check(n.value>=n.z,'Reservoir H ≥ z');fixed.push(n)}
      nodes.push(n);map.set(key,n);
    }
    check(fixed.length,'Add reservoir / Tambahkan reservoir');
    for(const row of rows(pipeText,250)){
      const [from,to,l,d,c]=row,a=map.get(from?.toUpperCase()),b=map.get(to?.toUpperCase());
      check(row.length===5 && a && b && a!==b,'Check pipe / Periksa pipa #'+(pipes.length+1));
      const L=number(l,0.1,100000),D=number(d,5,5000),C=number(c,1,200);
      pipes.push({a,b,L,D,C,r:10.67*L/(1000*C)**1.852/(D/1000)**4.87});
    }
    const seen=new Set(fixed);
    for(let j=0;j<nodes.length;j++)for(const {a,b} of pipes)if(seen.has(a)||seen.has(b)){seen.add(a);seen.add(b)}
    check(seen.size===nodes.length,'Disconnected junction / Simpul terputus');
    return {nodes,pipes,fixed,unknown};
  }
  function linear(A,y) {
    for(let i=0;i<y.length;i++){
      let pivot=i;
      for(let k=i+1;k<y.length;k++)if(Math.abs(A[k][i])>Math.abs(A[pivot][i]))pivot=k;
      [A[i],A[pivot]]=[A[pivot],A[i]];[y[i],y[pivot]]=[y[pivot],y[i]];
      check(Math.abs(A[i][i])>1e-16,'Singular matrix / Matriks singular');
      for(let k=i+1;k<y.length;k++){
        const ratio=A[k][i]/A[i][i];
        for(let j=i;j<y.length;j++) A[k][j]-=ratio*A[i][j];
        y[k]-=ratio*y[i];
      }
    }
    for(let i=y.length-1;i>=0;i--){
      for(let k=i+1;k<y.length;k++) y[i]-=A[i][k]*y[k];
      y[i]/=A[i][i];
    }
    return y;
  }
  function solve(nodeText,pipeText,factor=1) {
    const {nodes,pipes,unknown}=parse(nodeText,pipeText);
    check(Number.isFinite(factor)&&factor>=0&&factor<=10,'0 ≤ factor ≤ 10');
    for(const n of nodes)n.h=n.type==='R'?n.value:0;
    for(const p of pipes)p.q=1;
    for(let iter=1;iter<=100;iter++){
      // Eliminate flow corrections from Newton equations. Floor applies to derivative only.
      const A=unknown.map(()=>new Float64Array(unknown.length)),y=unknown.map(n=>-factor*n.value);
      for(const p of pipes){
        const {q,r,a,b}=p;
        p.w=1/Math.max(1e-10,1.852*r*Math.max(1e-6,Math.abs(q))**0.852);
        p.offset=q-p.w*r*q*Math.abs(q)**0.852;
        for(const [n,m,s] of [[a,b,1],[b,a,-1]])if(n.i>=0){
          A[n.i][n.i]+=p.w;
          if(m.i>=0)A[n.i][m.i]-=p.w;
          else y[n.i]+=p.w*m.h;
          y[n.i]-=s*p.offset;
        }
      }
      const h=linear(A,y);
      for(const n of nodes){if(n.i>=0)n.h=h[n.i];n.net=0;n.pressure=n.h-n.z}
      let energy=0;
      for(const p of pipes){
        p.q=p.offset+p.w*(p.a.h-p.b.h);
        p.a.net+=p.q;p.b.net-=p.q;
        p.loss=p.r*Math.abs(p.q)**1.852;
        p.velocity=4000*p.q/Math.PI/p.D**2;
        energy=Math.max(energy,Math.abs(p.a.h-p.b.h-Math.sign(p.q)*p.loss));
      }
      const mass=Math.max(0,...unknown.map(n=>Math.abs(n.net+factor*n.value)));
      if(energy<1e-7 && mass<1e-6)return {nodes,pipes,energy,mass,iter,factor};
    }
    throw Error('No convergence in 100 iterations / Tidak konvergen dalam 100 iterasi');
  }
  function inp({nodes,pipes,factor}){
    return ['[TITLE]','PumpOps steady snapshot','[JUNCTIONS]',
      ...nodes.filter(n=>n.i>=0).map(n=>[n.id,n.z,n.value*factor].join(' ')),
      '[RESERVOIRS]',...nodes.filter(n=>n.i<0).map(n=>n.id+' '+n.value),
      '[PIPES]',...pipes.map((p,i)=>['P'+(i+1),p.a.id,p.b.id,p.L,p.D,p.C,0,'OPEN'].join(' ')),
      '[OPTIONS]','UNITS LPS','HEADLOSS H-W','[TIMES]','DURATION 0','[END]',''].join('\r\n');
  }
  return {solve,inp};
})();
if(typeof module!=='undefined')module.exports=PipeNet;

if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id),status=get('status'),results=get('results');
  let en=false,snapshot;
  const t=(id,eng)=>en?eng:id;
  function reset(msg){
    snapshot=null;
    get('export').disabled=get('print').disabled=true;
    results.replaceChildren();status.textContent=msg;status.className='bad';
  }
  const f=x=>x.toFixed(3);
  function table(title,cols,rows){
    const heading=document.createElement('h2'),wrap=document.createElement('div'),tbl=document.createElement('table');
    heading.textContent=title;
    for(const row of [cols,...rows]){
      const tr=tbl.insertRow();
      for(const cell of row){
        const td=document.createElement(row===cols?'th':'td');
        td.textContent=cell;tr.append(td);
      }
    }
    wrap.style.overflow='auto';wrap.append(tbl);results.append(heading,wrap);
  }
  function run(){
    reset('');
    try{
      const factors=get('factors').value.split(',').map(x=>x.trim());
      if(factors.length>12 || factors.some(x=>!/^\d+(\.\d+)?$/.test(x)))throw Error(t('Masukkan 1 hingga 12 faktor','Enter 1 to 12 factors'));
      const all=factors.map(x=>PipeNet.solve(get('nodes').value,get('pipes').value,+x)),r=all[0];
      const neg=all.some(s=>s.nodes.some(n=>n.pressure<0));
      const slow=all.some(s=>s.pipes.some(p=>Math.abs(p.velocity)*p.D*1000<4000));
      status.className=neg||slow?'bad':'';
      status.textContent=t('Konvergen','Converged')+' · '+r.iter+t(' iterasi',' iterations')+
        ' · max |ΔQ| '+r.mass.toExponential(1)+' L/s · max |ΔH| '+r.energy.toExponential(1)+' m. '+
        (neg?t('Tekanan negatif. Kebutuhan mungkin tidak terpenuhi. ','Negative pressure. Demand may be unmet. '):'')+
        (slow?t('Periksa aliran rendah. Asumsi turbulen mungkin tidak berlaku.','Check low flows. Turbulence assumption may fail.'):'');
      table(t('Skenario kebutuhan','Demand scenarios'),['×','Σ L/s','min P/γ (m)','max |v| (m/s)'],all.map(s=>[
        s.factor,f(s.nodes.reduce((a,n)=>a+(n.i>=0?n.value*s.factor:0),0)),
        s.nodes.some(n=>n.i>=0)?f(Math.min(...s.nodes.filter(n=>n.i>=0).map(n=>n.pressure))):'—',
        f(Math.max(...s.pipes.map(p=>Math.abs(p.velocity))))]));
      const plot=document.createElement('div'),title=document.createElement('h2');
      plot.id='plot';title.textContent=t('Tinggi tekanan (m)','Pressure head (m)');
      const scale=Math.max(1,...r.nodes.map(n=>Math.abs(n.pressure)));
      for(const n of r.nodes){
        const row=document.createElement('figure'),name=document.createElement('span'),bar=document.createElement('i'),val=document.createElement('strong');
        name.textContent=n.id;val.textContent=f(n.pressure);bar.style.width=100*Math.abs(n.pressure)/scale+'%';
        if(n.pressure<0)bar.style.background='#b54e21';
        row.append(name,bar,val);plot.append(row);
      }
      results.append(title,plot);
      table(t('Simpul · suplai positif','Nodes · positive supply'),['ID','z (m)','HGL (m)','P/γ (m)','± L/s'],r.nodes.map(n=>[n.id,n.z,f(n.h),f(n.pressure),f(n.net)]));
      table(t('Arah aliran','Flow direction'),['ID',t('Lintasan','Path'),'|Q| (L/s)','|v| (m/s)','ΔH (m)'],r.pipes.map((p,i)=>['P'+(i+1),
        p.a.id+(Math.abs(p.q)<1e-6?' · ':p.q<0?' ← ':' → ')+p.b.id,f(Math.abs(p.q)),f(Math.abs(p.velocity)),f(p.loss)]));
      snapshot=r;get('export').disabled=get('print').disabled=false;
    }catch(e){reset(e.message)}
  }
  for(const id of ['nodes','pipes','factors'])get(id).oninput=()=>reset(t('Hitung ulang setelah perubahan.','Recalculate after editing.'));
  get('run').onclick=run;
  get('lang').onclick=()=>{
    en=!en;document.documentElement.lang=en?'en':'id';get('lang').textContent=en?'Indonesia':'English';
    for(const el of document.querySelectorAll('[data-en]')){
      el.dataset.id??=el.textContent;
      el.textContent=en?el.dataset.en:el.dataset.id;
    }
    run();
  };
  get('print').onclick=()=>window.print();
  get('export').onclick=()=>{
    if(!snapshot)return;
    const link=document.createElement('a');
    link.download='PumpOps-network.inp';
    link.href=URL.createObjectURL(new Blob([PipeNet.inp(snapshot)],{type:'text/plain'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  };
  run();
}
