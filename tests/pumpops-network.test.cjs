'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {solve,inp}=require('../apps/pumpops/network.js');
const near=(x,y,t=1e-6)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y);
const source='R,R,0,50\n',simple=source+'J,J,10,10',pipe='R,J,100,100,120';
test('Hazen Williams 10 L/s versus inverse SI velocity relation',()=>{
  const r=solve(simple,pipe);
  near(r.pipes[0].q,10);
  const v=0.010/(Math.PI*0.05**2);
  near(r.pipes[0].velocity,v);
  near(r.nodes[1].pressure,40-100*(v/(0.849*120*0.025**0.63))**(1/0.54),0.02);
  assert.ok(r.energy<1e-7 && r.mass<1e-6);
});
test('Branched continuity and reverse edges',()=>{
 const r=solve(simple+'\nB,J,2,5',pipe+'\nB,J,100,100,120');
 near(r.pipes[0].q,15);near(r.pipes[1].q,-5);near(r.nodes[0].net,15);
});
test('Symmetric loop splits demand',()=>{
 const r=solve(simple+'\nA,J,0,0\nB,J,0,0',['R,A','A,J','R,B','B,J'].map(s=>s+',100,100,120').join('\n'));
 r.pipes.forEach(p=>near(p.q,5));
});
test('Two reservoirs, common node at midpoint head',()=>{
 const r=solve(source+'J,J,0,0\nT,R,0,40',pipe+'\nJ,T,100,100,120');
 near(r.nodes[1].h,45);near(r.nodes[0].net,-r.nodes[2].net);
});
test('Zero load and doubled demand INP',()=>{
 near(solve(simple,pipe,0).nodes[1].pressure,40);
 const s=inp(solve(simple,pipe,2));assert.ok(s.includes('J 10 20')&&s.includes('P1 R J 100 100 120 0 OPEN')&&s.includes('UNITS LPS'));
});
test('Disconnected, unknown endpoint, malformed and duplicate IDs rejected',()=>{
 for(const text of [simple+'\nK,J,0,1',simple+'\nj,J,0,1',source+'<J>,J,0,1',source+'J,J,0,',source+'K,J,0,1'])assert.throws(()=>solve(text,pipe));
});
