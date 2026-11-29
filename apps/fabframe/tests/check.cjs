const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
// Evaluate the production calculation function without binding browser controls.
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const defs=source.slice(source.indexOf('const defs='),source.indexOf(';let turn='));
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
