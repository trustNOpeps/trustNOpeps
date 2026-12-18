/* Linear 3D Euler–Bernoulli frame. N, mm, MPa, rad. All axes are global
   permutations, so no general rotation matrix or numerical integration is needed. */
(function(root) {
"use strict";
const vector = n => new Float64Array(n);
const matrix = n => Array.from({length:n},()=>vector(n));
const norm = a => Math.hypot(...a);
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const plus = (a,b,f=1) => a.map((x,i)=>x+f*b[i]);
const memberId = i => "M"+String(i+1).padStart(2,"0");

function section(s,t,E,nu) {
  if(!(s>2*t && t>0 && E>0 && nu>=0 && nu<0.5)) throw Error("section");
  return {A:s*s-(s-2*t)**2,I:(s**4-(s-2*t)**4)/12,
    J:t*(s-t)**3,G:E/(2*(1+nu)),s,E};
}

// Local order at each end: u, v, w, rx, ry, rz. Positive P denotes compression.
// The consistent initial-stress matrix integrates N'(x)^T N'(x) for cubic bending.
function element(L,{E,A,I,G,J}) {
  const K=matrix(12), H=matrix(12);
  for(const [i,k] of [[0,E*A/L],[3,G*J/L]]) {
    K[i][i]=K[i+6][i+6]=k;
    K[i][i+6]=K[i+6][i]=-k;
  }
  for(const [v,r,sign] of [[1,5,1],[2,4,-1]]) {
    const ids=[v,r,v+6,r+6], a=sign*L,b=L*L;
    const bend=[[12,6*a,-12,6*a],[6*a,4*b,-6*a,2*b],
                [-12,-6*a,12,-6*a],[6*a,2*b,-6*a,4*b]];
    const geom=[[36,3*a,-36,3*a],[3*a,4*b,-3*a,-b],
                [-36,-3*a,36,-3*a],[3*a,-b,-3*a,4*b]];
    ids.forEach((i,u)=>ids.forEach((j,v)=>{
      K[i][j]=bend[u][v]*E*I/L**3;
      H[i][j]=geom[u][v]/(30*L);
    }));
  }
  return {K,H};
}

// In-place lower Cholesky. Eliminate subdivision nodes before the frame joints.
// A non-positive pivot brackets loss of stiffness in the linearized eigenproblem.
function factor(K,H=null,scale=0,buffer=matrix(K.length)) {
  const n=K.length, cols=[];
  for(let i=0;i<n;i++){
    const b=buffer[i], k=K[i], h=H?.[i];
    for(let j=0;j<=i;j++) b[j]=h?k[j]-scale*h[j]:k[j];
  }
  for(let j=0;j<n;j++){
    const pivot=buffer[j][j];
    if(!(pivot>0) || !Number.isFinite(pivot))return null;
    const d=buffer[j][j]=Math.sqrt(pivot);
    cols.length=0;
    for(let i=j+1;i<n;i++) if(buffer[i][j]!==0) {
      const row=buffer[i], v=row[j]/=d;
      cols.push(i);
      for(const k of cols)row[k]-=v*buffer[k][j];
    }
  }
  return buffer;
}
function solve(F,b) {
  const x=Float64Array.from(b);
  for(let i=0;i<x.length;i++) {
    for(let j=0;j<i;j++)x[i]-=F[i][j]*x[j];
    x[i]/=F[i][i];
  }
  for(let i=x.length-1;i>=0;i--) {
    for(let j=i+1;j<x.length;j++)x[i]-=F[j][i]*x[j];
    x[i]/=F[i][i];
  }
  return x;
}
function buckling(K,H) {
  const buf=matrix(K.length);
  let lo=0,hi=1;
  while(factor(K,H,hi,buf)) {
    lo=hi;hi*=2;
    if(hi>1e12)return null;
  }
  for(let i=0;i<65 && hi-lo>1e-7*hi;i++){
    const mid=(lo+hi)/2;
    if(factor(K,H,mid,buf))lo=mid;
    else hi=mid;
  }
  if(!(lo>0))throw Error("unstable");
  const lambda=(hi+lo)/2;
  const F=factor(K,H,lo*(1-1e-5),buf);
  if(!F)throw Error("mode");
  let mode=vector(K.length).map((_,i)=>Math.cos(i*1.37+.2));
  for(let k=0;k<4;k++){
    const y=solve(F,H.map(row=>dot(row,mode))), mag=norm(y);
    mode=y.map(a=>a/mag);
  }
  const km=K.map(row=>dot(row,mode)), hm=H.map(row=>dot(row,mode));
  const residual=norm(plus(km,hm,-lambda))/Math.max(norm(km),1e-15);
  if(!Number.isFinite(residual)||residual>1e-3)throw Error("mode");
  return {lambda,mode,residual};
}

function mesh(q,sub) {
  const nodes=[],map=new Map(),edges=[],feet=[],joints=new Set(),targets={};
  function node(p,joint=false) {
    const key=p.map(v=>v.toFixed(7)).join("/");
    if(!map.has(key)){map.set(key,nodes.length);nodes.push(p)}
    const id=map.get(key);
    if(joint)joints.add(id);
    return id;
  }
  function span(a,b,axis,member) {
    const step=(b[axis]-a[axis])/sub;
    let from=node(a,true),mid;
    for(let i=1;i<=sub;i++){
      const p=a.slice();p[axis]+=i*step;
      const to=node(p,i===sub);
      if(i===sub/2)mid=to;
      edges.push({from,to,L:step,axis,member});
      from=to;
    }
    return mid;
  }
  const r=q.s/2, X=q.w-r,Y=q.d-r,Z=q.h-r;
  const levels=[0,...new Set(q.parts.slice(4).map(p=>p[2]+r))];
  for(const x of [r,X])for(const y of [r,Y]){
    const i=feet.length;
    feet.push(node([x,y,0],true));
    for(let j=1;j<levels.length;j++)span([x,y,levels[j-1]],[x,y,levels[j]],2,i);
    targets["leg"+(i+1)]=node([x,y,Z],true);
  }
  q.parts.slice(4).forEach(([x,y,z,a,b,c,axis],i)=>{
    const p=[x+r,y+r,z+r];p[axis]=r;
    const end=p.slice();end[axis]=axis===0?X:Y;
    const mid=span(p,end,axis,i+4);
    if(Math.abs(z+r-Z)<1e-6)targets[["front","back","left","right"][i%4]]=mid;
  });
  targets.shared=feet.map((_,i)=>targets["leg"+(i+1)]);
  return {nodes,edges,feet,targets,joints};
}
function addBlock(matrix,ids,block,scale=1) {
  ids.forEach((i,a)=>{if(i>=0)ids.forEach((j,b)=>{if(j>=0)matrix[i][j]+=scale*block[a][b]})});
}
function fatigue(delta,curve,blocks) {
  const {ref,cycles,m}=curve;
  if(![delta,ref,cycles,m].every(Number.isFinite)||!(ref>0&&cycles>0&&m>0&&delta>=0))throw Error("SN");
  const bins=blocks.filter(b=>b.n!==0).map(({min,max,n,index})=>{
    if(![min,max,n].every(Number.isFinite)||!(max>min&&n>=1&&Number.isInteger(n)))throw Error("cycles");
    const range=(max-min)*delta;
    const damage=n/cycles*(range/ref)**m;
    if(!Number.isFinite(damage))throw Error("damage");
    return {index,min,max,n,range,damage,life:damage?n/damage:null};
  });
  return {bins,damage:bins.reduce((a,b)=>a+b.damage,0)};
}

function analyse(q,v,sub=4) {
  if(![2,4,8].includes(sub))throw Error("mesh");
  const sec=section(q.s,q.t,v.elastic,v.nu);
  const {nodes,edges,feet,targets,joints}=mesh(q,sub);
  const total=nodes.length*6,free=new Int32Array(total).fill(-1);
  const order=nodes.map((_,i)=>i).sort((a,b)=>Number(joints.has(a))-Number(joints.has(b)));
  let n=0;
  for(const i of order)for(let j=0;j<6;j++)
    if(!feet.includes(i)||(v.support==="pinned" && j>=3))free[6*i+j]=n++;
  const K=matrix(n), H=matrix(n), live=vector(total),dead=vector(total);
  const targetsAt=targets[v.at];
  if(targetsAt==null||!["fixed","pinned"].includes(v.support))throw Error("load");
  const loaded=Array.isArray(targetsAt)?targetsAt:[targetsAt];
  const forces=[v.fx,v.fy,-v.fz];
  if(!forces.every(Number.isFinite))throw Error("force");
  for(const id of loaded)forces.forEach((f,j)=>live[id*6+j]=f/loaded.length);
  const selfWeight=v.gravity==="on"?q.mass*9.80665:0;
  for(const e of edges){
    const {axis,L,from,to,member}=e;
    e.dofs=Array.from({length:12},(_,i)=>(i<6?from:to)*6+(i%6>=3?3:0)+(axis+i%3)%3);
    e.ids=e.dofs.map(k=>free[k]);
    e.local=element(L,sec);
    addBlock(K,e.ids,e.local.K);
    const len=[q.w-q.s,q.d-q.s,q.h-q.s/2][axis];
    const load=-selfWeight*q.parts[member][3+axis]/q.total*L/len;
    const w=e.weight=vector(12), vertical=(2-axis+3)%3;
    w[vertical]=w[6+vertical]=load/2;
    if(vertical!==0){
      const j=vertical===1?5:4;
      w[j]=(vertical===1?1:-1)*load*L/12;
      w[j+6]=-w[j];
    }
    e.dofs.forEach((k,i)=>dead[k]+=w[i]);
  }
  const F=factor(K);
  if(!F)throw Error("singular");
  function expand(d){return Array.from(free,i=>i<0?0:d[i])}
  function response(load){
    const b=vector(n);
    free.forEach((j,i)=>{if(j>=0)b[j]=load[i]});
    return expand(solve(F,b));
  }
  const load=plus(live,dead), disp=response(load), variable=response(live);
  const residual=live.map(x=>-x);
  const members=q.parts.map((_,i)=>({id:memberId(i),peakMPa:0,cyclicMPa:0,compressionN:0,tensionN:0,twistNmm:0}));
  const normal=(f,end)=>(Math.abs(f[end])/sec.A+(Math.abs(f[end+4])+Math.abs(f[end+5]))*q.s/(2*sec.I));
  let worstCycle=0;
  for(const e of edges) {
    function actions(u) {
      const d=e.dofs.map(i=>u[i]);
      return e.local.K.map(row=>dot(row,d));
    }
    const f=plus(actions(disp),e.weight,-1), g=actions(variable), m=members[e.member];
    e.dofs.forEach((d,i)=>residual[d]+=f[i]);
    addBlock(H,e.ids,e.local.H,(f[0]-f[6])/2);
    m.compressionN=Math.max(m.compressionN,f[0],-f[6]);
    m.tensionN=Math.max(m.tensionN,-f[0],f[6]);
    m.twistNmm=Math.max(m.twistNmm,Math.abs(f[3]));
    for(const end of [0,6]){
      m.peakMPa=Math.max(m.peakMPa,normal(f,end));
      m.cyclicMPa=Math.max(m.cyclicMPa,normal(g,end));
      for(const scale of v.scales||[]) worstCycle=Math.max(worstCycle,normal(plus(f,g,scale-1),end));
    }
  }
  const reactions=feet.map((id,i)=>({id:memberId(i),xyz:nodes[id],force:Array.from(residual.slice(6*id,6*id+3)),moment:Array.from(residual.slice(6*id+3,6*id+6))}));
  let force=[0,0,0],moment=[0,0,0];
  nodes.forEach((p,i)=>{
    const a=Array.from(load.slice(i*6,i*6+6));
    if(feet.includes(i))for(let j=0;j<6;j++)a[j]+=residual[6*i+j];
    force=plus(force,a.slice(0,3));
    moment=plus(plus(moment,a.slice(3)),cross(p,a));
  });
  const size=Math.max(q.w,q.d,q.h),ref=Math.max(1,norm(forces)+selfWeight);
  const balance=Math.max(norm(force),norm(moment)/size)/ref;
  if(!Number.isFinite(balance)||balance>1e-6)throw Error("equilibrium");
  const shape=u=>nodes.map((_,i)=>u.slice(6*i,6*i+3));
  const deformed=shape(disp);
  const peakMM=Math.max(...deformed.map(norm));
  const critical=members.reduce((a,b)=>a.peakMPa>=b.peakMPa?a:b);
  const cyclic=members.reduce((a,b)=>a.cyclicMPa>=b.cyclicMPa?a:b);
  const eigen=members.some(m=>m.compressionN>1e-8)?buckling(K,H):null;
  const mode=eigen?shape(expand(eigen.mode)):null;
  const fatigueResult=v.curve?fatigue(cyclic.cyclicMPa,v.curve,v.blocks):null;
  return {section:sec,sub,peakMM,critical,cyclic,worstCycle,members,reactions,force,moment,balance,
    selfWeight,appliedN:forces,loaded,lambda:eigen?.lambda??null,modeError:eigen?.residual??null,
    fatigue:fatigueResult,mesh:{nodes,segments:edges.map(e=>[e.from,e.to,e.member]),deformed,mode}};
}

// Verify each shell and its relation to the cut list before enabling CAD exports.
function inspect(q) {
  let interfaces=0,volume=0;
  const close=(a,b)=>Math.abs(a-b)<=1e-6+Math.abs(b)*1e-8;
  const cuts=q.bins.flatMap(b=>b.cuts);
  if(cuts.length!==q.parts.length)throw Error("count");
  for(const [i,p] of q.parts.entries()){
    const axis=p[6],len=p[axis+3];
    const cut=cuts.find(c=>c.id===memberId(i));
    if(!cut||!close(cut.l,len)||p.slice(0,3).some((x,k)=>x< -1e-7||x+p[k+3]>[q.w,q.d,q.h][k]+1e-7))throw Error("bounds");
    const {pts,faces}=root.FabCad.tubeMesh(p,q.t), edges=new Set();
    let v=0;
    for(const face of faces) {
      face.forEach((a,j)=>{
        const b=face[(j+1)%face.length],key=a+"/"+b;
        if(edges.has(key)||a===b)throw Error("edge");
        edges.add(key);
      });
      const local=face.map(id=>plus(pts[id],p,-1));
      for(let j=1;j<local.length-1;j++)v+=dot(local[0],cross(local[j],local[j+1]))/6;
    }
    for(const edge of edges)if(!edges.has(edge.split("/").reverse().join("/")))throw Error("shell");
    if(!close(v,(q.s**2-(q.s-2*q.t)**2)*len))throw Error("volume");
    volume+=v;
    let contacts=0;
    for(let j=0;j<i;j++){
      const b=q.parts[j];
      const overlap=[0,1,2].map(k=>Math.min(p[k]+p[k+3],b[k]+b[k+3])-Math.max(p[k],b[k]));
      if(overlap.every(x=>x>1e-7))throw Error("overlap");
      if(j<4 && Math.abs(overlap[axis])<1e-7 && overlap.every((x,k)=>k===axis||close(x,q.s)))contacts++;
    }
    if(i>=4 && contacts!==2)throw Error("joint");
    interfaces+=contacts;
  }
  if(!close(volume,(q.s**2-(q.s-2*q.t)**2)*q.total))throw Error("total");
  return {solids:q.parts.length,interfaces,volumeMm3:volume,positiveOverlaps:0,closedMeshes:true};
}
const api={inspect,section,element,factor,solve,buckling,analyse,fatigue};
root.Frame3D=api;
if(typeof module!=="undefined")module.exports=api;
})(globalThis);
