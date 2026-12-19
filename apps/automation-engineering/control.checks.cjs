const test=require('node:test')
const assert=require('node:assert/strict')
const {run,preset,tune,analysis}=require('./control.js')
const close=(a,b,tol)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=tol,a+' vs '+b+' ± '+tol)
const first={...preset('first'),mode:'manual'}
test('05 / analytic first order and dead time indexing',()=>{
  close(run(first).samples[100].y,1-Math.exp(-1),1e-13)
  close(run({...first,dead:.3}).samples[115].y,1-Math.exp(-1),1e-13)
  close(run({...first,delay:.3}).samples[115].pv,1-Math.exp(-1),1e-13)
})
test('06 / underdamped RK4, analytic last crossing, time step refinement',()=>{
  const exact=t=>1-Math.exp(-t)*(Math.cos(Math.sqrt(3)*t)+Math.sin(Math.sqrt(3)*t)/Math.sqrt(3))
  let lo=3.7,hi=4.3
  for(let i=0;i<55;i++){
    const t=(lo+hi)/2
    if(exact(t)<.98)lo=t
    else hi=t
  }
  const errors=[]
  for(const dt of [.02,.01]){
    const {m,samples}=run({...preset('second'),mode:'manual',dt})
    close(m['Peak (s)'],Math.PI/Math.sqrt(3),dt)
    close(m['OS (%)'],100*Math.exp(-Math.PI/Math.sqrt(3)),.005)
    close(m['±2% (s)'],hi,dt)
    errors.push(Math.abs(samples[1/dt].y-exact(1)))
  }
  assert.ok(errors[1]<errors[0]/12)
})
test('10 / seeded noise and process trace determinism',()=>{
  const a={...preset('tank'),noise:.02}
  assert.deepEqual(run(a),run(a))
  assert.notEqual(run(a).samples[0].pv,run({...a,seed:8}).samples[0].pv)
})
for(const name of ['tank','motor','heat','pressure','belt','integrator']){
  test(name+' / default setpoint recovery',()=>{
    const c=preset(name),{m}=run(c)
    assert.ok(Math.abs(m['e(T)'])<.02*c.target)
    assert.ok(m['±2% (s)']>0)
  })
}
test('Fault detection, fan and energy proxies',()=>{
  // With no drain or reverse drive, integral overshoot cannot be recovered.
  assert.equal(run({...preset('integrator'),ki:.2}).m['±2% (s)'],null)
  const r=run({...preset('tank'),dry:1})
  assert.deepEqual(r.alarms.map(a=>a[0]),['DRY','LL'])
  assert.equal(r.samples.at(-1).y,0)
  const heat={...preset('heat'),mode:'manual',load:0}
  assert.equal(run(heat).alarms[0][0],'HOT')
  assert.equal(run({...heat,fan:1}).alarms.length,0)
  close(run(heat).m['≈ Wh'],2000*300/3600,1e-8)
  close(run({...preset('motor'),mode:'manual'}).m['≈ Wh'],1500*16/3600,1e-8)
})
test('Transfer, delayed PI tuning, P margins and undefined settling',()=>{
  const s=run({...first,mode:'transfer',manual:.3,kd:.5}).samples
  close(s[100].u,.3,1e-12)
  close(tune(first,'IMC').ki,.5,1e-12)
  assert.throws(()=>tune(first,'ZN'))
  close(tune({...first,dead:.2},'ZN').kp,9,1e-12)
  close(tune({...first,dead:.2},'CC').kp,9+1/12,1e-12)
  close(analysis({...first,kp:2}).pm,120,.01)
  assert.equal(run({...first,manual:0}).m['±2% (s)'],null)
})
test('Reject invalid time steps, nonfinite gains and unbounded dynamics',()=>{
  for(const patch of [{dt:0},{dt:.001,duration:90},{kp:NaN},{wn:100,model:'second'}])
    assert.throws(()=>run({...first,...patch}))
  assert.throws(()=>run({...preset('second'),z:-1,mode:'manual',duration:30}),/Divergence/)
})
