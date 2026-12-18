const {test}=require('node:test'),assert=require('node:assert/strict');
const evaluate=require('../apps/pumpops/lifecycle.js');
const project={currency:'IDR',profile:'100,10,20,15\n200,4,8,6',capa:100,capb:10100,oma:200,omb:300,life:2,rate:10,factor:'0.5',source:'synthetic test',same:true};
test('load-weighted energy, average bills, operational emissions and capital',()=>{
 const {options:[a,b],compare:[low,m,high]}=evaluate(project);
 assert.equal(a.energy,3600);assert.equal(b.energy,2700);
 assert.equal(a.cost,26400);assert.equal(a.day,26400/365);assert.equal(a.month,2200);
 assert.equal(a.carbon-b.carbon,450);assert.equal(a.tco,53300);
 assert.equal(m.annual,6500);assert.equal(m.payback,10000/6500);assert.equal(m.roi,30);
 const expected=6500/1.1+6500/1.21-10000;
 assert.ok(Math.abs(m.npv-expected)<1e-8);
 assert.ok(Math.abs(a.lcc-b.lcc-expected)<1e-8);
 assert.equal(low.annual,5180);assert.equal(high.annual,7820);
});
test('unconfirmed service, no factor, zero discount and adverse savings',()=>{
 const r=evaluate({...project,same:false,rate:0,factor:''});
 assert.equal(r.compare,null);assert.equal(r.options[0].carbon,null);assert.equal(r.options[0].tco,r.options[0].lcc);
 const m=evaluate({...project,profile:'8760,1,1,2',capb:0}).compare[1];
 assert.equal(m.roi,null);assert.equal(m.payback,null);assert.ok(m.npv<0);
});
test('reject malformed profiles, missing emissions source, excessive hours and invalid currency',()=>{
 for(const diff of [{profile:'8761,1,2,3'},{profile:'1,2,,3'},{profile:'-1,2,3,4'},{profile:'1,1,NaN,3'},{source:''},{life:3.5},{currency:'<script>'}])
 assert.throws(()=>evaluate({...project,...diff}));
});
