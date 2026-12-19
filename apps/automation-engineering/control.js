// All signals use engineering units except command u and load d (fractions).
;(() => {
'use strict'
const names = {
  tank:['02 / Tank level','02 / Level tangki','m'],
  motor:['05 / Motor speed','05 / Putaran motor','rpm'],
  heat:['06 / Temperature','06 / Suhu','°C'],
  first:['First order + delay','Orde satu + tunda','pu'],
  second:['Second order','Orde dua','pu'],
  integrator:['Integrator','Integrator','pu'],
  pressure:['Pressure','Tekanan','bar'],
  belt:['Belt speed','Kecepatan sabuk','m/s']
}
const ranges = {
  target:[0.0001,1e4],K:[0.001,1e4],tau:[0.01,1e3],z:[-2,5],wn:[0.001,100],
  kp:[0,1e6],ki:[0,1e6],kd:[0,1e6],filter:[0,10],dt:[0.001,1],duration:[0.1,1800],
  dead:[0,200],delay:[0,200],noise:[0,1000],seed:[0,4294967295],limit:[0.001,1],manual:[0,1],
  handoff:[0,1800],load:[-1,1],at:[0,1800],dry:[0,1800],fan:[0,1]
}
function preset(model='tank'){
  if(!Object.hasOwn(names,model)) throw Error('model')
  const [K,tau,target,kp,ki,load,duration] = ({
    tank:[0.15,2,1.3,2,.15,.25,70],
    motor:[1500,.8,1100,.001,.0015,.18,16],
    heat:[90,30,72,.02,.00065,.10,300],
    pressure:[10,3,7,.17,.05,.13,36],
    belt:[3,1,2,.6,.45,.2,16],
    integrator:[1,2,1,1,0,0,32]
  })[model] || [1,2,1,1,.5,0,16]
  return {model,K,tau,target,kp,ki,load,duration,at:duration*.5,mode:'auto',z:.5,wn:2,kd:0,
    dead:0,delay:0,dt:duration>=70?.1:.02,noise:0,seed:42,filter:.1,limit:1,manual:1,handoff:2,dry:0,fan:0}
}
function validate(c){
  if(!Object.hasOwn(names,c.model)||!['auto','manual','transfer','ramp','pulse'].includes(c.mode)) throw Error('model / mode')
  for (const [k,[min,max]] of Object.entries(ranges))
    if(!Number.isFinite(c[k])||c[k]<min||c[k]>max) throw Error(k+' ∈ ['+min+', '+max+']')
  if(!Number.isInteger(c.seed)) throw Error('seed ∈ ℤ')
  if(c.model==='heat'&&c.target<=25) throw Error('SP > 25 °C')
  if(c.model==='tank'&&c.target>2) throw Error('SP ≤ 2 m')
  if(c.mode==='transfer'&&(c.ki===0||c.handoff>=c.duration||c.handoff<c.dt)) throw Error('Ki > 0, Δt ≤ tₐ < T')
  if(c.duration/c.dt>30000||c.duration/c.dt<5) throw Error('5 ≤ T / Δt ≤ 30000')
  if(c.model==='second'&&c.dt*c.wn*(1+2*Math.abs(c.z))>.6) throw Error('Δt · ωₙ · (1 + 2|ζ|) ≤ 0.6')
}
const clip=(x,max)=>Math.max(0,Math.min(x,max))
function run(c){
  validate(c)
  const {model,dt:h,K,tau,z,wn,target,mode}=c
  const tank=model==='tank', motor=model==='motor', heat=model==='heat'
  const start=heat?25:tank?.2:0, span=target-start
  const samples=[], alarms=new Map()
  const ns=Math.floor(c.duration/h+1e-9), lag=Math.round(c.delay/h), dead=Math.round(c.dead/h)
  let y=start, v=0, acc=0, d=0, prev=start, u=0, seed=c.seed, automatic=false
  let iae=0,ise=0,itae=0,effort=0,sat=0,wh=0
  for(let n=0;n<=ns;n++){
    const t=n*h
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const raw=(motor?Math.round(y):y)+c.noise*(seed/2147483648-1)
    const pv=lag?(samples[n-lag]?.raw??start):raw
    const e=target-pv, load=t+1e-10>=c.at?c.load:0
    d=(c.filter*d-c.kd*(pv-prev))/(c.filter+h)
    prev=pv
    let cmd
    if(mode==='auto'||(mode==='transfer'&&t+1e-10>=c.handoff)){
      if(!automatic&&mode==='transfer') acc=u-c.kp*e-d
      automatic=true
      cmd=c.kp*e+acc+d
      if((cmd<c.limit||e<0)&&(cmd>0||e>0)) acc+=c.ki*e*h
    } else {
      cmd=c.manual*(mode==='ramp'?n/ns:mode==='pulse'?Number(n===0):1)
    }
    u=clip(cmd,c.limit)
    const delayed=dead?(samples[n-dead]?.u??0):u
    const dry=tank&&c.dry>0&&t+1e-10>=c.dry
    const a=dry?0:delayed
    function alarm(key){ if(!alarms.has(key)) alarms.set(key,t) }
    if(dry&&delayed>0) alarm('DRY')
    if(tank&&y<.1) alarm('LL')
    if(tank&&y>=1.9) alarm('HH')
    if(heat&&y>=90) alarm('HOT')
    const error=target-y
    samples.push({t,y,pv,u,a,load,error,raw})
    if(n===ns) break
    iae+=Math.abs(error)*h
    ise+=error*error*h
    itae+=Math.abs(error)*t*h
    effort+=u*u*h
    if(cmd>c.limit||cmd<0) sat+=h
    if(heat||motor) wh+=(heat?2000*a+50*c.fan:1500*a)*h/3600
    const x=K*(a-load)
    if(tank||model==='integrator'){
      y+=x*h
      if(tank) y=clip(y,2)
    } else if(model==='second'){
      // Fixed-step RK4 for y'' = wn²(x-y) − 2 ζ wn y'.
      const f=(p,q)=>wn*wn*(x-p)-2*z*wn*q
      const b1=f(y,v),v2=v+h*b1/2,b2=f(y+h*v/2,v2)
      const v3=v+h*b2/2,b3=f(y+h*v2/2,v3),v4=v+h*b3,b4=f(y+h*v3,v4)
      y+=h*(v+2*v2+2*v3+v4)/6
      v+=h*(b1+2*b2+2*b3+b4)/6
    } else {
      const cooling=heat?1+c.fan:1
      const eq=heat?25+K*a/cooling-K*load/cooling:x
      y+=(eq-y)*-Math.expm1(-h*cooling/tau)
      if(heat)y=Math.max(25,y)
      if(motor||model==='pressure'||model==='belt') y=Math.max(0,y)
    }
    if(!Number.isFinite(y)||Math.abs(y)>1e10) throw Error('Divergence |y| > 10¹⁰ @ '+t+' s')
  }
  const m={IAE:iae,ISE:ise,ITAE:itae,'∫u² dt':effort,'Clip (s)':sat,'e(T)':samples.at(-1).error}
  if(heat||motor) m['≈ Wh']=wh
  if(span!==0&&!['pulse','ramp'].includes(mode)){
    const ratio=samples.map(p=>(p.y-start)/span)
    const lo=ratio.findIndex(x=>x>=.1),hi=ratio.findIndex(x=>x>=.9)
    let peak=0,last=-1,min=0
    ratio.forEach((x,i)=>{
      if(x>ratio[peak]) peak=i
      min=Math.min(min,x)
      if(Math.abs(1-x)>.02) last=i
    })
    m['10–90% (s)']=hi<0?null:(hi-lo)*h
    m['Peak (s)']=peak===0||peak===ns?null:peak*h
    m['±2% (s)']=ns-last-1>=Math.ceil(ns*.05)?(last+1)*h:null
    m['OS (%)']=Math.max(0,ratio[peak]-1)*100
    m['US (%)']=-min*100
  }
  return {samples,m,alarms:[...alarms]}
}
function tune(c,rule){
  validate(c)
  if(['tank','integrator','second'].includes(c.model)) throw Error('FOPDT')
  const theta=(Math.round(c.dead/c.dt)+Math.round(c.delay/c.dt))*c.dt
  const f=c.model==='heat'?1+c.fan:1
  const T=c.tau/f,K=c.K/f,r=theta/T
  let kp=T/(K*(theta+Math.max(T,8*theta))),ti=T
  if(rule!=='IMC'){
    if(!r) throw Error('θ ≥ Δt')
    kp=rule==='ZN'?.9/(K*r):(.9+r/12)/(K*r)
    ti=rule==='ZN'?3.33*theta:theta*(30+3*r)/(9+20*r)
  }
  const out={...c,kp,ki:kp/ti,kd:0,mode:'auto'}
  validate(out)
  return out
}
const fmt=x=>!Number.isFinite(x)?'—':String(+x.toPrecision(5))
function analysis(c){
  const second=c.model==='second',integral=['integrator','tank'].includes(c.model)
  const {wn:w,z,K,tau,kp}=c, f=c.model==='heat'?1+c.fan:1
  const L=c.dt*(Math.round(c.dead/c.dt)+Math.round(c.delay/c.dt))
  const tf=second?K+'·'+w+'²/(s² + '+fmt(2*z*w)+'s + '+fmt(w*w)+')':
    integral?K+'/s':K+'/('+tau+'s + '+f+')'
  const state=second?'A = [[0, 1], ['+fmt(-w*w)+', '+fmt(-2*z*w)+']], B = [0, '+fmt(K*w*w)+']ᵀ, C = [1, 0]':
    'A = '+fmt(integral?0:-f/tau)+', B = '+fmt(integral?K:K/tau)+', C = 1'
  const poles=g=>{
    if(!second) return fmt(integral?-g*K:-(f+g*K)/tau)
    const D=z*z-1-g*K
    return D<0?fmt(-z*w)+' ± j'+fmt(w*Math.sqrt(-D)):
      fmt((-z+Math.sqrt(D))*w)+', '+fmt((-z-Math.sqrt(D))*w)
  }
  const bode=[]
  const value=q=>{
    const re=integral?0:second?1-(q/w)**2:f
    const im=integral?q:second?2*z*q/w:tau*q
    return {db:20*Math.log10(K/Math.hypot(re,im)),angle:(-Math.atan2(im,re)-L*q)*180/Math.PI}
  }
  let pm=null,gm=null
  for(let i=0;i<=600;i++){
    const q=10**(i/100-3),{db,angle}=value(q)
    if(!Number.isFinite(db)) continue
    const prev=bode.at(-1),loop=db+20*Math.log10(kp)
    if(prev&&kp>0&&(!second||z>0)){
      if(pm===null&&prev.loop>=0&&loop<0) pm=180+prev.angle+(angle-prev.angle)*prev.loop/(prev.loop-loop)
      if(gm===null&&prev.angle>=-180&&angle< -180) gm=-prev.loop-(loop-prev.loop)*(180+prev.angle)/(prev.angle-angle)
    }
    bode.push({t:Math.log10(q),angle,db,loop})
  }
  return {tf,state,poles,bode,pm,gm,stable:integral?0:second?Math.sign(z):1,L}
}
if(typeof window==='undefined'){ module.exports={run,preset,validate,tune,analysis}; return }
function chart(series,xname){
  let ymin=0,ymax=0,xmax=-Infinity,xmin=Infinity
  for(const [list,k] of series) for(const p of list){
    ymin=Math.min(ymin,p[k]);ymax=Math.max(ymax,p[k]);xmin=Math.min(xmin,p.t);xmax=Math.max(xmax,p.t)
  }
  const x=t=>64+509*(t-xmin)/(xmax-xmin||1), y=v=>159-144*(v-ymin)/(ymax-ymin||1)
  const ticks=[0,.25,.5,.75,1].map(r=>{
    const t=xmin+(xmax-xmin)*r,v=ymin+(ymax-ymin)*r
    return '<path stroke="currentColor" opacity=".15" d="M64 '+y(v)+'h509 M'+x(t)+' 15v144"/><text x="58" y="'+(y(v)+4)+'" text-anchor="end">'+fmt(v)+'</text><text x="'+x(t)+'" y="179" text-anchor="middle">'+fmt(t)+'</text>'
  }).join('')
  const lines=series.map(([list,k,color])=>{
    const stride=Math.max(1,Math.ceil(list.length/1600)),points=[]
    for(let i=0;i<list.length;i+=stride){
      let low=i,high=i
      for(let j=i+1;j<Math.min(i+stride,list.length);j++){
        if(list[j][k]<list[low][k])low=j
        if(list[j][k]>list[high][k])high=j
      }
      for(const n of new Set([Math.min(low,high),Math.max(low,high)]))points.push(x(list[n].t).toFixed(2)+','+y(list[n][k]).toFixed(2))
    }
    return '<polyline fill="none" stroke="'+color+'" stroke-width="2" points="'+points.join(' ')+'"/>'
  }).join('')
  const legend=series.map(([,k,color,name])=>'<span style="border-bottom:3px solid '+color+'">'+(name||k)+'</span>').join(' · ')
  return '<div>'+legend+' · '+xname+'</div><svg role="img" aria-label="'+series.map(a=>a[3]||a[1]).join(', ')+'" viewBox="0 0 604 193" style="display:block;width:100%;height:auto;fill:currentColor;font:12px monospace">'+ticks+lines+'</svg>'
}
window.modules.control={title:['Control lab','Lab kendali'],
examples:['tank','motor','heat'].map(preset),
valid(data){
  try{
    if(typeof data.model!=='string'||Object.keys(data).length!==Object.keys(preset()).length)return false
    validate(data);return true
  }catch{return false}
},
mount(el,id,save,initial){
  const tr=(a,b)=>id?b:a, $=s=>el.querySelector(s)
  const labels={target:'SP',K:'K',tau:'τ (s)',wn:'ωₙ (rad/s)',z:'ζ',kp:'Kp',ki:'Ki',kd:'Kd',filter:'Tf (s)',dt:'Δt (s)',duration:'T (s)',
    delay:tr('Sensor lag','Tunda sensor')+' (s)',dead:tr('Dead time','Tunda proses')+' (s)',noise:'± '+tr('Noise','Derau'),seed:'Seed',
    manual:'u (0–1)',limit:'u max',handoff:'tₐ (s)',load:tr('Load','Beban')+' d',at:'t(d) (s)',fan:tr('Fan','Kipas')+' (0–1)',dry:tr('Dry at (s), 0 off','Kering (s), 0 mati')}
  const modes={auto:tr('Closed loop','Loop tertutup'),manual:tr('Open step','Tangga terbuka'),transfer:'Manual → Auto',pulse:tr('One pulse','Satu pulsa'),ramp:'Ramp'}
  let c=preset(),pinned=null,latest
  let invalid=false
  if(initial&&Object.keys(initial).length){
    try{
      if(typeof initial.model!=='string')throw Error()
      const copy=preset(initial.model)
      for(const key of Object.keys(copy)) if(Object.hasOwn(initial,key))copy[key]=initial[key]
      validate(copy);c=copy
    }catch{invalid=true}
  }
  const green='#068773',amber='#ce7920',blue='#457adc',red='#c45070'
  function build(){
    const {model,mode}=c,unit=names[model][2]
    const options=(obj,key)=>Object.entries(obj).map(([k,v])=>'<option value="'+k+'" '+(k===key?'selected':'')+'>'+(Array.isArray(v)?v[+!!id]:v)+'</option>').join('')
    const fields=ks=>'<div class="row">'+ks.map(k=>'<label>'+labels[k]+(k==='target'?' ('+unit+')':'')+'<input style="width:8em;display:block" type="number" step="any" required name="'+k+'" value="'+c[k]+'" min="'+ranges[k][0]+'" max="'+ranges[k][1]+'"></label>').join('')+'</div>'
    const integral=['tank','integrator'].includes(model),second=model==='second',auto=['transfer','auto'].includes(mode)
    const gains=auto?['kp','ki','kd','filter']:[]
    const controls=[...gains,'limit',...(mode==='auto'?[]:['manual']),...(mode==='transfer'?['handoff']:[])]
    const plant=['K',...(integral?[]:second?['wn','z']:['tau']),...(model==='heat'?['fan']:model==='tank'?['dry']:[]),'load','at','dead','delay','noise','seed']
    el.innerHTML='<div class="card"><div class="row"><label>'+tr('Scenario','Skenario')+' <select data-model>'+options(names,model)+'</select></label><label>Loop <select data-mode>'+options(modes,mode)+'</select></label><button data-reset>'+tr('Defaults','Setelan awal')+'</button></div>'+
      fields(['target','duration','dt',...controls])+
      '<details><summary>'+tr('Plant, disturbance & sensor','Proses, gangguan & sensor')+'</summary>'+fields(plant)+'</details>'+
      '<div class="row"><button class="primary" data-run>'+tr('Simulate','Simulasikan')+'</button>'+
      (!integral&&!second?['IMC','ZN','CC'].map(x=>'<button data-tune="'+x+'">'+x+' → PI</button>').join(''):'')+
      '<button data-pin>'+tr('Pin curve','Simpan kurva')+'</button><button data-csv>CSV</button></div>'+
      '<p role="alert">'+(invalid?tr('Invalid settings. Defaults loaded.','Setelan tidak valid. Setelan awal dimuat.'):'')+'</p></div><div data-results></div>'
    $('[data-model]').onchange=e=>{c=preset(e.target.value);pinned=null;build()}
    $('[data-mode]').onchange=e=>{c.mode=e.target.value;build()}
    $('[data-reset]').onclick=()=>{c=preset(c.model);pinned=null;build()}
    $('[data-run]').onclick=()=>render(true)
    $('[data-pin]').onclick=()=>{pinned=pinned?null:latest.samples;render(true)}
    for(const input of el.querySelectorAll('input'))input.onchange=()=>render(true)
    for(const btn of el.querySelectorAll('[data-tune]'))btn.onclick=()=>{
      try{c=tune(c,btn.dataset.tune);build()}catch(e){$('[role=alert]').textContent=e.message}
    }
    $('[data-csv]').onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([['t_s,y_'+unit+',pv,u,a,load,error,raw',...latest.samples.map(p=>Object.values(p).join(','))].join('\r\n')],{type:'text/csv;charset=utf-8'}))
      a.download=model+'-trace.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    }
    render(!invalid)
    invalid=false
  }
  function render(commit){
    const out=$('[data-results]'),msg=$('[role=alert]')
    if(!invalid)msg.textContent=''
    const draft={...c}
    for(const input of el.querySelectorAll('input[name]'))draft[input.name]=input.valueAsNumber
    try{
      latest=run(draft)
    }catch(err){
      msg.textContent=err.message
      $('[data-csv]').disabled=$('[data-pin]').disabled=true
      out.replaceChildren()
      return
    }
    c=draft
    $('[data-csv]').disabled=$('[data-pin]').disabled=false
    $('[data-pin]').textContent=pinned?tr('Unpin','Lepas kurva'):tr('Pin curve','Simpan kurva')
    const {m,samples:s,alarms}=latest, {tf,state,poles,bode,pm,gm,stable,L}=analysis(c)
    const unit=names[c.model][2],tank=c.model==='tank',heat=c.model==='heat',motor=c.model==='motor'
    const details=tank?tr('Pump → tank → level sensor.','Pompa → tangki → sensor level.')+' h₀ = 0.2 m, dh/dt = K(a − d), 0…2 m. LL < 0.1 m, HH ≥ 1.9 m. DRY → a = 0.':
      motor?tr('VFD → motor → encoder.','VFD → motor → enkoder.')+' f = 50a Hz, '+tr('resolution','resolusi')+' 1 rpm. P ≈ 1500a W.':
      heat?tr('Heater → chamber → thermometer.','Pemanas → ruang → termometer.')+' T₀ = 25 °C. HOT ≥ 90 °C. P ≈ 2000a + 50·fan W.':''
    const reference=[{t:0,y:c.target},{t:s.at(-1).t,y:c.target}]
    out.innerHTML='<div class="grid"><section class="card"><h3>'+tr('Tracking','Respons')+' · '+unit+'</h3>'+
      chart([[reference,'y',amber,'SP'],[s,'y',green,'y'],[s,'pv',blue,'PV'],...(pinned?[[pinned,'y',red,'y*']]:[])],'t (s)')+
      '<label>'+tr('Inspect sample','Periksa sampel')+' <input type="range" min="0" max="'+(s.length-1)+'" value="'+(s.length-1)+'" style="width:100%"></label><output></output></section>'+
      '<section class="card"><h3>'+tr('Command & load','Perintah & beban')+'</h3>'+
      chart([[s,'u',blue,'u'],[s,'a',green,'a'],[s,'load',amber,'d']],'t (s)')+'<p>'+details+'</p><strong>'+alarms.map(([k,t])=>k+' @ '+fmt(t)+' s').join(' · ')+'</strong></section></div>'+
      '<section class="card"><h3>'+tr('Run metrics','Metrik simulasi')+'</h3><div class="row">'+Object.entries(m).map(([k,v])=>'<div>'+k+'<div class="metric">'+fmt(v)+'</div></div>').join('')+'</div><p>'+
      tr('Relative to SP over the full run. Settling requires a final 5% observation window. Final error is a sample, not an asymptote.','Relatif terhadap SP sepanjang simulasi. Waktu tunak mensyaratkan minimal 5% durasi akhir dalam pita. Galat akhir adalah sampel terakhir.')+
      '</p><details><summary>'+tr('Error trace','Grafik galat')+'</summary>'+chart([[s,'error',red,'SP − y']],'t (s)')+'</details></section>'+
      '<section class="card"><h3>G(s) = '+tf+'</h3><p>'+state+', D = 0. '+tr('Poles','Kutub')+' = '+poles(0)+'. '+tr('No finite zeros','Tanpa zero berhingga')+'. '+
      (stable>0?tr('Stable plant','Proses stabil'):stable<0?tr('Unstable plant','Proses tidak stabil'):tr('Marginal plant','Proses marginal'))+
      '</p><details><summary>Bode · '+tr('P margins & root locus','Margin P & lokus akar')+'</summary><p>'+
      tr('Linearized plant and sensor, total delay','Proses dan sensor linear, tunda total')+' '+fmt(L)+' s. '+tr('First descending crossings for P only','Perpotongan turun pertama khusus P')+' (Kp = '+c.kp+'). PM ≈ '+fmt(pm)+'°, GM ≈ '+fmt(gm)+' dB. '+
      tr('Root samples ignore delays.','Sampel akar mengabaikan tunda.')+'</p><div class="grid"><div>'+chart([[bode,'db',green,'|G| dB']],'log₁₀ ω (rad/s)')+'</div><div>'+chart([[bode,'angle',blue,'∠G °']],'log₁₀ ω (rad/s)')+'</div></div><table><thead><tr><th>Kp</th><th>1 + Kp G(s) = 0</th></tr></thead><tbody>'+
      [0,.25,.5,1,2,4].map(g=>'<tr><td>'+fmt(g*c.kp)+'</td><td>'+poles(g*c.kp)+'</td></tr>').join('')+'</tbody></table></details>'+
      '<p>'+tr('Set Ki or Kd to zero to disable I or D. Delays round to the nearest sample. Command u and applied input a use fractions of full scale.','Atur Ki atau Kd ke nol untuk menonaktifkan I atau D. Tunda dibulatkan ke sampel terdekat. Perintah u dan masukan aktual a berupa fraksi skala penuh.')+'</p></section>'
    const slider=$('input[type=range]')
    slider.oninput=()=>{
      const p=s[slider.valueAsNumber]
      $('output').textContent='t = '+fmt(p.t)+' s · y = '+fmt(p.y)+' · PV = '+fmt(p.pv)+' · e = '+fmt(p.error)+' · u = '+fmt(p.u)+' · a = '+fmt(p.a)+' · d = '+fmt(p.load)
    }
    slider.oninput()
    if(commit)save({...c})
  }
  build()
  return ()=>{latest=null;pinned=null}
}}
})()
