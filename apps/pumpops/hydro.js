/* PumpOps · steady, incompressible, Newtonian single-path model.
 * q m³/h, d and rough mm, mu mPa·s, nu mm²/s, pressures kPa.
 * All elevations refer to the pump NPSH datum. Grade lines are gauge.
 */
(function () {
  'use strict';
  const g = 9.80665;
  function check(x, lo, hi, label) {
    if (!Number.isFinite(x) || x < lo || x > hi) throw RangeError(label+' ∈ ['+lo+', '+hi+']');
    return x;
  }

  function demo() {
    return {
      fluid:'water', temp:20, rho:998.2, mu:1.002, pv:2.34, altitude:0, atm:null,
      closed:false, z1:2, z2:18, p1:0, p2:0, absolute:false, v1:0, v2:0, wave:1000,
      segments:[
        {side:'S',material:'Steel',length:10,d:150,rough:0.045,k:1.5,le:0},
        {side:'D',material:'Steel',length:100,d:100,rough:0.045,k:3,le:0}
      ]
    };
  }
  function properties(rho,mu,pv) {
    check(rho,1,30000,'ρ (kg/m³)');
    check(mu,1e-4,1e7,'μ (mPa·s)');
    check(pv,0,1e5,'Pv (kPa abs)');
    return {rho,mu,nu:1000*mu/rho,pv,sg:rho/1000};
  }
  function water(temp) {
    // IAPWS SR6-08(2011), equations 2 and 7, liquid at 0.1 MPa.
    const T = check(temp,0,100,'Water / Air (°C)')+273.15;
    const a = 10/(593-T), b = 10/(T-232), u = T/300;
    const volume = 4615.1805/1e5 * (0.0193763157 + 6744.58446*a**4 - 222521.604*a**5
      + 100231247*a**7 - 1635521180*a**8 + 8322996580*a**9 + 0.00578545292*b
      - 0.0153195665*b**2 + 0.0311337859*b**3 - 0.0423546241*b**4
      + 0.0338713507*b**5 - 0.0119946761*b**6);
    const mu = (280.68*u**-1.9 + 511.45*u**-7.7 + 61.131*u**-19.6 + 0.45903*u**-40)/1000;
    // IAPWS supplementary saturation release (1992), Eq 1. Clamp to triple point below 0.01°C.
    const Ts = Math.max(T,273.16), t = 1-Ts/647.096;
    const pv = 22064*Math.exp(647.096/Ts*(-7.85951783*t + 1.84408259*t**1.5
      - 11.7866497*t**3 + 22.6807411*t**3.5 - 15.9618719*t**4 + 1.80122502*t**7.5));
    return properties(1/volume,mu,pv);
  }

  function turbulent(re,rr) {
    // Haaland seed, then Colebrook-White in 1/sqrt(f). Darcy, not Fanning.
    let y = -1.8*Math.log10((rr/3.7)**1.11 + 6.9/re);
    const haaland = 1/(y*y);
    for (let i=1;i<=50;i++) {
      const next = -2*Math.log10(rr/3.7 + 2.51*y/re);
      if (Math.abs(next-y)<1e-10) return {f:1/(next*next),haaland,iterations:i};
      y=next;
    }
    throw Error('Colebrook: no convergence / tidak konvergen');
  }
  function friction(re,rr) {
    check(re,0,1e20,'Re');
    check(rr,0,0.05,'ε/D');
    if (re<=2000) return {regime:re?'laminar':'zero',f:re?64/re:0,haaland:null,iterations:0};
    if (re<4000) {
      const f = 0.032+(re-2000)/2000*(turbulent(4000,rr).f-0.032);
      return {regime:'transition',f,haaland:null,iterations:0};
    }
    return {regime:'turbulent',...turbulent(re,rr)};
  }
  function segment(s,q,fluid,wave) {
    const D = check(s.d,0.1,20000,'ID (mm)')/1000;
    const length = check(s.length,0,1e7,'L (m)');
    const le = check(s.le,0,1e7,'Le (m)');
    const k = check(s.k,0,1e7,'ΣK');
    const rr = check(s.rough,0,s.d*0.05,'ε (mm)')/s.d;
    const v = 4*q/(Math.PI*D*D*3600);
    const re = v*D*1e6/fluid.nu;
    const r = friction(re,rr);
    const vh = v*v/(2*g);
    const major = r.f*length/D*vh;
    const minor = (k+r.f*le/D)*vh;
    const loss = check(major+minor,0,Number.MAX_VALUE,'Loss (m)');
    const equivalent = r.f ? le+k*D/r.f : null;
    // Instantaneous full velocity loss, local Joukowsky estimate; no wave propagation.
    const surge = fluid.rho*wave*v/1000;
    return {...s,...r,q,v,re,vh,major,minor,loss,equivalent,surge};
  }
  function solve(s,q,npshr=null,target=0) {
    check(q,0,1e7,'Q (m³/h)');
    if (npshr!==null) check(npshr,0,1e5,'NPSHr (m)');
    check(target,0,1e5,'ΔNPSH (m)');
    if (!s || !['water','custom'].includes(s.fluid) || typeof s.closed!=='boolean' ||
        typeof s.absolute!=='boolean') throw Error('Fluid / boundary conditions · Fluida / kondisi batas');
    check(s.temp,-273.14,3000,'T (°C)');
    const fluid = s.fluid==='water'?water(s.temp):properties(s.rho,s.mu,s.pv);
    const {rho,pv} = fluid;
    const altitude = check(s.altitude,-500,11000,'Altitude (m)');
    const atm = s.atm==null ? 101.325*(1-0.0065*altitude/288.15)**5.25588 : check(s.atm,1,200,'Patm (kPa abs)');
    const offset = s.absolute?0:atm;
    const p1 = check(check(s.p1,-200,1e6,"P1")+offset,1e-9,1e6,'P1 (kPa abs)');
    const p2 = s.closed?p1:check(check(s.p2,-200,1e6,"P2")+offset,1e-9,1e6,'P2 (kPa abs)');
    const z1 = check(s.z1,-1e5,1e5,'z₁ (m)');
    const z2 = s.closed?z1:check(s.z2,-1e5,1e5,'z₂ (m)');
    const v1 = check(s.v1,0,1e3,'v₁ (m/s)');
    const v2 = s.closed?v1:check(s.v2,0,1e3,'v₂ (m/s)');
    const wave = check(s.wave,1,1e4,'a (m/s)');
    const mPerKpa = 1000/(rho*g);
    const staticHead = z2-z1, pressureHead = (p2-p1)*mPerKpa, velocityHead = (v2*v2-v1*v1)/(2*g);
    if (!Array.isArray(s.segments) || !s.segments.length || s.segments.length>500)
      throw Error('1–500 pipe segments / segmen pipa');
    let major=0,minor=0,suction=0,discharge=false;
    const segments = s.segments.map(row=>{
      if (row.side==='D') discharge=true;
      else if (row.side!=='S' || discharge) throw Error('Pipe order / Urutan pipa: S → D');
      const pipe = segment(row,q,fluid,wave);
      major+=pipe.major;
      minor+=pipe.minor;
      if (!discharge) suction+=pipe.loss;
      return pipe;
    });
    const loss = major+minor;
    const head = staticHead+pressureHead+velocityHead+loss;
    const start = (p1-atm)*mPerKpa+z1+v1*v1/(2*g);
    let x=0,egl=start,after=false;
    for (const pipe of segments) {
      if (!after && pipe.side==='D') {egl+=head;after=true;}
      pipe.x = x+=pipe.length;
      pipe.egl = egl-=pipe.loss;
      pipe.hgl = egl-pipe.vh;
    }
    const npsha = (p1-pv)*mPerKpa+z1+v1*v1/(2*g)-suction;
    const margin = npshr===null?null:npsha-npshr;
    const minLevel = margin===null || s.closed?null:z1+target-margin;
    const warnings=[],warningsID=[];
    function warn(en,id) {warnings.push(en);warningsID.push(id);}
    if (p1<=pv || p2<=pv) warn('Boundary pressure at or below vapour pressure. Single-phase model invalid.',
      'Tekanan batas mencapai atau di bawah tekanan uap. Model satu fase tidak berlaku.');
    if (s.fluid==='water' && Math.max(p1,p2)>300) warn('Water properties use 0.1 MPa. Verify pressure correction.',
      'Sifat air dihitung pada 0,1 MPa. Periksa koreksi tekanan.');
    if (segments.some(p=>p.regime==='transition')) warn('Transition flow. Friction is interpolated.',
      'Aliran transisi. Faktor gesek diinterpolasi.');
    if (segments.some(p=>p.re>1e8 || p.v>20)) warn('Extreme velocity or Re. Check units and model range.',
      'Kecepatan atau Re ekstrem. Periksa satuan dan rentang model.');
    if (head<0) warn('Negative head. Check gravity flow and control losses.',
      'Head negatif. Periksa aliran gravitasi dan rugi katup kontrol.');
    if (npsha<=0) warn('Nonpositive NPSHa. Check for flashing immediately.',
      'NPSHa nol atau negatif. Segera periksa risiko penguapan.');
    if (margin===null) warn('NPSHr missing. Cavitation risk unresolved.',
      'NPSHr belum tersedia. Risiko kavitasi belum dapat dinilai.');
    else if (margin<=0 || margin<target) warn('Insufficient suction margin. Review level, losses and duty.',
      'Margin isap tidak cukup. Periksa ketinggian cairan, rugi isap dan titik kerja.');
    return {...fluid,atm,p1,p2,start,staticHead,pressureHead,velocityHead,major,minor,loss,suction,
      head,npsha,margin,minLevel,segments,warnings,warningsID};
  }
  function sensitivity(s,q) {
    if (s.fluid!=='water') return [];
    return [-10,-5,0,5,10].map(dt=>s.temp+dt).filter(t=>t>=0&&t<=100).map(temp=>{
      const {npsha,head,warnings,warningsID} = solve({...s,temp},q);
      return {temp,npsha,head,warnings,warningsID};
    });
  }
  const api = {demo,water,friction,solve,sensitivity,head:(s,q)=>solve(s,q).head};
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  else globalThis.Hydro=api;
})();

