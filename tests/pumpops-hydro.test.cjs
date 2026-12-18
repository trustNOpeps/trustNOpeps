'use strict';
const {test} = require('node:test');
const a = require('node:assert/strict');
const H = require('../apps/pumpops/hydro.js');
const near = (x,y,t=1e-8)=>a.ok(Number.isFinite(x) && Math.abs(x-y)<t,x+' ≠ '+y);
const g=9.80665;
const simple = {...H.demo(),fluid:'custom',rho:1000,mu:1,pv:2,atm:100};

test('IAPWS SR6-08(2011) §7 verification point at 298.15 K and 0.1 MPa',()=>{
  const w=H.water(25);
  near(w.rho,997.047013,5e-7);
  near(w.mu,0.889996774,5e-10);
  near(w.pv,3.17,0.001);
  near(H.water(100).pv,101.418,0.002);
  near(H.water(0).pv,0.611657,0.00001);
  a.throws(()=>H.water(101));
});
test('Zero flow in open elevated reservoir: no losses, no artificial equivalent length',()=>{
  const r=H.solve(simple,0);
  near(r.head,16);
  near(r.npsha,98/g+2);
  near(r.loss,0);
  a.equal(r.margin,null);
  a.equal(r.segments[0].equivalent,null);
});
test('Pressurized tanks: equal answers in absolute and gauge units',()=>{
  const r=H.solve({...simple,p1:50,p2:160,v2:2},0);
  const b=H.solve({...simple,p1:150,p2:260,v2:2,absolute:true},0);
  near(r.npsha,b.npsha);
  near(r.head,b.head);
  near(r.head,16+112/g);
  near(r.npsha,2+148/g);
});
test('Closed circulation: pressurization affects NPSH but adds zero head',()=>{
  const s={...simple,closed:true,p1:120,v1:2};
  const r=H.solve(s,36,2);
  near(r.head,r.loss);
  near(r.segments.at(-1).egl,r.start);
  near(r.npsha-H.solve({...s,p1:0},36).npsha,120/g);
  a.equal(r.minLevel,null);
});
test('Suction lift: minimum level at specified margin, fixed flow',()=>{
  const s={...simple,z1:-9};
  const r=H.solve(s,80,2,1);
  a.ok(r.margin<0);
  near(r.minLevel,3-98/g+r.suction);
  near(H.solve({...s,z1:r.minLevel},80,2).margin,1);
  a.ok(r.warnings.length);
});
test('Hot water and altitude decrease open-tank NPSH, flag flashing',()=>{
  const s={...H.demo(),temp:95};
  const r=H.sensitivity(s,30);
  a.ok(r[0].npsha>r.at(-1).npsha);
  const hot=H.solve({...s,altitude:3000},30);
  near(hot.atm,70.11,0.05);
  // Positive calculated NPSHa cannot clear a flashing free surface 2 m above the pump.
  a.ok(hot.npsha>0 && hot.warnings[0].includes('Single-phase'));
  a.ok(H.solve({...s,altitude:3000,z1:0},30).npsha<0);
  a.deepEqual(H.sensitivity(simple,30),[]);
});
test('Laminar solution versus Hagen–Poiseuille, 1 L/s and 100 mm ID',()=>{
  const s={...simple,mu:20,segments:[{...simple.segments[0],d:100,k:0}]};
  const r=H.solve(s,3.6);
  near(r.nu,20);
  near(r.sg,1);
  near(r.major,128*0.020*10*0.001/(Math.PI*0.1**4*1000*g));
  a.equal(r.segments[0].regime,'laminar');
});
test('Turbulent Darcy factor, explicit estimate, and continuity across transition',()=>{
  near(H.friction(1e5,0.001).f,0.02217453594);
  near(H.friction(1e5,0.001).haaland,0.021966,0.00001);
  for (const re of [2000,4000]) near(H.friction(re-1e-6,0.002).f,H.friction(re+1e-6,0.002).f);
  a.equal(H.friction(3000,0).regime,'transition');
});
test('Multiple diameters: volume balance, grade lines, equivalent length and surge units',()=>{
  const s={...simple,segments:simple.segments.map(x=>({...x,le:10}))};
  const r=H.solve(s,36);
  const [u,d]=r.segments;
  near(d.v/u.v,2.25);
  near(d.egl,s.z2);
  near(u.egl,s.z1-r.suction);
  near(u.egl-u.hgl,u.v**2/(2*g));
  near(u.minor,u.f*u.equivalent/0.15*u.vh);
  near(d.surge,1000*d.v);
});
test('Invalid geometry, pressure, viscosity, extreme values and reversed segment order',()=>{
  for(const s of [{p1:null},{p1:-100},{mu:0},{z1:Infinity},{segments:[]},
    {segments:[...simple.segments].reverse()},{segments:[{...simple.segments[0],d:0}]}])
    a.throws(()=>H.solve({...simple,...s},20));
  for (const q of [-1,NaN,1e99,'2']) a.throws(()=>H.solve(simple,q));
});

