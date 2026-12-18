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
