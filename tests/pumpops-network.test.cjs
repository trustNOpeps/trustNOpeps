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
const link={path:'R,A',csv:require('../apps/pumpops/pumps.js').demo()};
const network=source+'A,J,0,0\nB,J,10,10', line='A,B,100,100,120';
test('Pump + pipe, independent energy balance and unit conversion',()=>{
  const r=solve(network,line,1,link);
  near(r.pump.q,10);near(r.pump.gain,60-36*.2);
  near(r.nodes[2].pressure,solve(simple,pipe).nodes[1].pressure+52.8);
});
test('Crossing a curve knot with two demands',()=>{
  const r=solve(network+'\nC,J,0,20',line+'\nA,C,150,150,125',1,link);
  near(r.pump.q,30);near(r.pump.gain,40-8*.4);
  near(r.nodes[0].net,30);assert.ok(r.mass<1e-6&&r.energy<1e-7);
});
test('Variable flow between reservoirs against analytically specified head',()=>{
  const loss=10.67*100*(.01/120)**1.852/.1**4.87;
  const r=solve(source+'A,J,0,0\nB,R,0,'+(102.8-loss),line,1,link);
  near(r.pump.q,10);
});
test('No reverse, shutoff or extrapolated delivery',()=>{
  for(const f of [0,6])assert.throws(()=>solve(network,line,f,link),/Reverse/);
  assert.throws(()=>solve(network,line,1,{...link,path:'A,R'}),/Reverse/);
});
test('Reject unconnected, ambiguous or rising pump curves',()=>{
  assert.throws(()=>solve(network,line,1,{...link,path:'Z,R'}));
  assert.throws(()=>solve(network,line,1,{...link,csv:link.csv.replaceAll(',,,,,0',',,,,,1')}));
  assert.throws(()=>solve(network,line,1,{...link,csv:link.csv.replace('100,40','100,70')}));
});
test('EPANET multipoint curve, hourly pattern preserves base demands',()=>{
  const r=solve(network,line,1.5,link),s=inp(r,[1.5,1,.8]);
  assert.match(s,/B 10 10 D1/);assert.match(s,/U1 R A HEAD HC1/);
  assert.equal(s.match(/^HC1 /gm).length,4);assert.match(s,/DURATION 3:00/);
  assert.match(inp(r),/B 10 15/);assert.throws(()=>inp(r,[-1]));
});
