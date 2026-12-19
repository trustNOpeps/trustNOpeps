const {test}=require('node:test');
const a=require('node:assert/strict');
const P=require('../apps/pumpops/pumps.js');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-6,x+' != '+y);
// Analytical fixtures only. H_A = 60 - 0.5 Q, H_B = 40 - 0.25 Q.
function lines(id,h1,h2,speed=100,trim=100){
  return [[0,h1,0,2],[60,(h1+h2)/2,80,3],[120,h2,60,4]]
    .map(r=>[id,'"fixture, test"',...r,speed,trim,40,80,15,100,1].join(',')).join('\n');
}
const A=lines('A',60,0),B=lines('B',40,10);
const analyze=(rows,h,options)=>P.analyze(P.header+'\n'+rows,typeof h==='function'?h:()=>h,options);
const AB=A+'\n'+B;
test('single analytical duty, power, margins, BEP, POR, power curve',()=>{
  const r=analyze(A,q=>21+.0025*q*q,{duty:60,motor:90,drive:90,rho:1000,npsha:()=>7});
  const p=r.points[0];
  near(p.q,60);near(p.h,30);near(p.kw,9.80665*30/60/.8/.81);
  near(p.shaft,p.kw*.81);near(p.motorRequired,p.shaft);
  near(p.margin,4);near(p.score,80);near(r.bep[0].q,60);
  a.match(p.status,/POR/);near(r.curve.find(x=>x.q===60).kw,p.kw);
});
test('series unlike units sum heads with translated downstream NPSHr',()=>{
  const r=analyze(AB,55,{mode:'series',duty:60,npsha:()=>6});
  const p=r.points[0];near(p.q,60);near(p.units[1].npsha,36);near(p.margin,3);
  near(p.kw,p.units[0].kw+p.units[1].kw);near(r.stages[0].q,10);near(r.stages[1].q,60);
});
test('parallel unlike units sum flows, blocked branch excludes motor power claim',()=>{
  const r=analyze(AB,30,{mode:'parallel',duty:100});
  near(r.points[0].q,100);near(r.points[0].units[1].q,40);
  const p=analyze(AB,50,{mode:'parallel'}).points[0];
  near(p.q,20);a.equal(p.kw,null);a.match(p.status,/closed/);
});
test('identical units, parallel and series',()=>{
  const AA=A+'\n'+lines('C',60,0);
  near(analyze(AA,30,{mode:'parallel'}).points[0].q,120);
  near(analyze(AA,60,{mode:'series'}).points[0].q,60);
});
test('scaled affinity and changed trim withhold unknown NPSHr',()=>{
  for(const [speed,trim] of [[80,100],[100,95]]){
    const s=speed*trim/1e4;
    const p=analyze(lines('X',60,0,speed,trim),30*s*s).points[0];
    near(p.q,60*s);near(p.kw,analyze(A,30).points[0].kw*s**3);a.equal(p.npshr,null);
  }
});
test('standby and missing NPSHr never imply a measured margin',()=>{
  const r=P.analyze(P.demo(),()=>44,{mode:'parallel',npsha:()=>7});
  near(r.points[0].q,80);a.equal(r.points[0].margin,null);
  a.equal(r.rank.length,2);a.equal(r.stages.length,1);
});
test('NPSH shortfall and off-envelope ranking suppressed',()=>{
  const p=analyze(A,30,{duty:60,npsha:()=>3.2,margin:1}).rank[0];
  a.equal(p.score,null);a.match(p.status,/shortfall/);
  a.equal(analyze(A,5,{duty:110}).rank[0].score,null);
});
test('missing crossings, shutoff, curve endpoint, coincident and multiple intersections',()=>{
  a.equal(analyze(A,80).points.length,0);
  const p=analyze(A,60).points[0];near(p.q,0);a.equal(p.kw,null);
  a.match(analyze(A,0).points[0].status,/runout/);
  a.equal(analyze(A,q=>60-.5*q).points.length,0);
  const r=analyze(lines('C',10,10).replace('60,10,80','60,40,80'),20);
  a.equal(r.points.length,2);near(r.points[0].q,20);near(r.points[1].q,100);
  a.equal(r.rank[0].score,null);
});
test('invalid input and unsupported inverse curves fail explicitly',()=>{
  for(const rows of [A.replace('60,30','0,30'),A.replace('60,30','60,Infinity'),lines('A',60,0,100,90),
    A.replace('80,3','101,3'),A.replace('fixture',''),lines('D',10,30)+'\n'+B])
    a.throws(()=>analyze(rows,30,{mode:'parallel'}));
  a.throws(()=>analyze(A,NaN));
  a.throws(()=>analyze(A,30,{drive:0}));
});
test('parallel independent speeds, increased flow without extrapolated NPSHr',()=>{
  // H1 = 60 - 0.5 Q1. H2 = 38.4 - 0.4 Q2. At 30 m: Q1=60, Q2=21.
  const rows=A+'\n'+lines('B',60,0,80);
  const p=analyze(rows,30,{mode:'parallel',duty:81,npsha:()=>8}).points[0];
  near(p.q,81);near(p.units[1].q,21);a.equal(p.npshr,null);a.equal(p.margin,null);
});
test('partial curve data unavailable across gaps, invalid extreme efficiency fails',()=>{
  const r=analyze(A.replace('80,3',','),35,{npsha:()=>7});
  a.equal(r.points[0].kw,null);a.equal(r.points[0].margin,null);
  a.throws(()=>analyze(A.replace('80,3','1e-318,3'),30));
});

test('no ranking for missing limits, unknown suction, or zero NPSH margin',()=>{
  const opts={duty:60,margin:0,npsha:()=>8};
  for(const rows of [A.replaceAll(',40,80,15,100,',',,,15,100,'),
    A.replaceAll(',40,80,15,100,',',40,80,,,'),A.replace('80,3','80,')])
    a.equal(analyze(rows,30,opts).rank[0].score,null);
  for(const npsha of [undefined,()=>3])
    a.equal(analyze(A,30,{...opts,npsha}).rank[0].score,null);
});
test('equal service: H=60s²−24s at 48 m3/h, s=0.8 gives 19.2 m',()=>{
  const c=analyze(A,19.2,{duty:48,rho:1000,motor:90,drive:95}).controls[0];
  near(c.speed_pct,80);near(c.valve_m,16.8);
  const k=9.80665*48/3600/.9;
  near(c.valve_kW,k*36/.64);near(c.vfd_kW,k*19.2/.8/.95);
  near(c.delta_kW,c.valve_kW-c.vfd_kW);
  a.match(c.status,/verify NPSH/);
});
test('no throttling: conversion loss can increase input power',()=>{
  const c=analyze(A,30,{duty:60,drive:95}).controls[0];
  near(c.speed_pct,100);near(c.valve_m,0);
  near(c.vfd_kW,c.valve_kW/.95);a.ok(c.delta_kW<0);
});
test('reject invalid controls and known suction or AOR deficits',()=>{
  for(const [duty,h,opts] of [[0,30],[60,0],[130,5],[60,31],[60,25,{npsha:()=>3}],[105,6]])
    a.equal(analyze(A,h,{duty,...opts}).controls[0].delta_kW,undefined);
  a.match(analyze(lines('Y',10,10).replace('60,10,80','60,40,80'),20,{duty:60}).controls[0].status,/nonmonotone/);
});
test('speed is relative to original rpm, never extrapolate beyond last flow',()=>{
  near(analyze(lines('X',60,0,90),19.2,{duty:48}).controls[0].speed_pct,80);
  a.match(analyze(B,1,{duty:60}).controls[0].status,/speed outside/);
});
