/* Fixed scan manufacturing examples. State is measured in 50 ms ticks. */
(function(){
'use strict'
const defaults={caseNo:1,speed:0.4,stroke:0.6,fill:2,flow:250,feed:1,pack:1.5,cap:3,demand:480,kw:1.5,tariff:1450}
const ranges={speed:[0.1,1,0.05],stroke:[0.2,2,0.05],fill:[0.2,4,0.05],flow:[50,350,5],feed:[0.2,4,0.05],pack:[0.2,4,0.05],cap:[1,8,1],demand:[1,6000,1],kw:[0.1,30,0.1],tariff:[1,10000,1]}
const cases={1:['Conveyor sorting','Penyortiran'],3:['Bottle filling','Pengisian botol'],4:['Pick and place','Pemindah pneumatik'],8:['Two-stage line','Lini dua stasiun']}
const ticks=t=>Math.round(t*20)
function settings(x){
 const c={...defaults}
 if([1,3,4,8].includes(x?.caseNo)) c.caseNo=x.caseNo
 for(const [k,[min,max,step]] of Object.entries(ranges)){
  if(Number.isFinite(x?.[k]) && x[k]>=min && x[k]<=max) c[k]=+(Math.round(x[k]/step)*step).toFixed(3)
 }
 return c
}
const phases={1:['INDEX','SORT','HOME','EXIT'],3:['INDEX','FILL','VERIFY','EXIT'],4:['A+','B+','A−','B−'],8:['FEED ∥ PACK']}
function create(config){
 const c=settings(config)
 return {c,n:0,up:0,run:false,estop:false,armed:false,trip:'',fault:'',ack:false,phase:0,time:0,total:0,reject:0,
  x:0,a:0,b:0,ml:0,bad:false,queue:0,infeed:0,packer:0,packed:false,watch:0,events:[],history:[],actions:[],failures:0,repaired:0,repair:0}
}
function log(s,event){
 s.events.push([s.n,event]); if(s.events.length>500) s.events.shift()
}
function trip(s,code){
 if(s.trip) return
 s.trip=code;s.run=false;s.ack=false;s.failedAt=s.n
 if(!['STOP','GUARD'].includes(code)) s.failures++
 log(s,'TRIP '+code)
}
const immediate=['POWER','GUARD','STOP','OVERLOAD']
const delayed={1:['JAM','PE_LOW','AIR'],3:['JAM','PE_LOW','VALVE'],4:['AIR','LIMIT'],8:['JAM']}
function act(s,cmd,record=true){
 if(record && s.actions.length<10000) s.actions.push([s.n,cmd])
 else if(record) s.truncated=true
 if(cmd==='start' && !s.trip && !s.fault && !s.run) {s.run=s.armed=true;log(s,'RUN')}
 else if(cmd==='stop' && s.run){s.run=false; log(s,'HOLD')}
 else if(cmd==='ack' && s.trip && !s.ack){s.ack=true; log(s,'ACK '+s.trip)}
 else if(cmd==='clear' && s.estop){s.estop=false;log(s,'CLEAR STOP')}
 else if(cmd==='clear' && s.fault){log(s,'CLEAR '+s.fault);s.fault='';s.watch=0}
 else if(cmd==='reset' && !s.estop && !s.fault && s.ack && s.trip){
  if(!['STOP','GUARD'].includes(s.trip)){s.repaired++;s.repair+=s.n-s.failedAt}
  s.trip='';s.ack=false;s.run=false;log(s,'READY')
 }
 else if(immediate.includes(cmd) || delayed[s.c.caseNo].includes(cmd)){
  if(cmd==='STOP'){s.estop=true;s.ack=false;log(s,'INJECT STOP');trip(s,'STOP')}
  else if(!s.fault && !s.trip){
   s.fault=cmd;log(s,'INJECT '+cmd)
   if(immediate.includes(cmd)) trip(s,cmd)
  }
 }
}
function advance(s){
 s.phase=(s.phase+1)%4;s.time=0;log(s,phases[s.c.caseNo][s.phase])
 if(!s.phase){s.total++; if(s.bad) s.reject++;log(s,s.bad?'REJECT':'GOOD');s.x=s.a=s.b=s.ml=0;s.bad=false}
}
const segment=(c,d)=>Math.ceil(20*d/c.speed-1e-9)
function ideal(c){
 const travel=segment(c,.9)+segment(c,.3)
 return ({1:travel+2,3:travel+ticks(c.fill)+1,4:4*ticks(c.stroke),8:Math.max(ticks(c.feed),ticks(c.pack))})[c.caseNo]
}
function scan(s){
 if(!s.armed)return
 s.n++
 if(s.run){
  s.up++
  const {c,phase:p,fault:f}=s,k=c.caseNo,stroke=ticks(c.stroke)
  const blocked=(f==='JAM' && (k===8 || p===0 || p===3)) ||
    (f==='PE_LOW' && !p && s.x>=.9) || (f==='AIR' && (k===4 || (s.bad && (p===1||p===2)))) ||
    (f==='LIMIT' && s.time>=stroke-1) || (f==='VALVE' && p===1)
  if(blocked){if(++s.watch>=20)trip(s,f)}
  else{
   s.watch=0;s.time++
   if(k===8){
    if(!s.packed && s.queue){s.packed=true;s.queue--;log(s,'PACK')}
    if(s.packed && ++s.packer>=ticks(c.pack)){
     s.packed=false;s.packer=0;s.total++;log(s,'GOOD')
    }
    s.infeed=Math.min(s.infeed+1,ticks(c.feed))
    if(s.infeed===ticks(c.feed) && s.queue<c.cap){s.infeed=0;s.queue++;log(s,'BUFFER')}
   }else if(k===4){
    const axis=p%2?'b':'a'
    s[axis]=p<2?s.time/stroke:1-s.time/stroke
    if(s.time===stroke)advance(s)
   }else if(p===0 || p===3){
    const end=p ? .3 : .9
    s.x=(p ? .9 : 0)+(s.time>=segment(c,end)?end:s.time*c.speed/20)
    if(s.time>=segment(c,end) && !(f==='PE_LOW' && !p)){
     if(!p && k===1)s.bad=(s.total%3===2)
     advance(s)
    }
   }else if(k===1){
    const duration=s.bad?stroke:1
    s.a=s.bad?(p===1?s.time/duration:1-s.time/duration):0
    if(s.time===duration)advance(s)
   }else if(p===1){
    s.ml=c.flow*s.time/20
    if(s.time===ticks(c.fill))advance(s)
   }else{s.bad=Math.abs(s.ml-500)>10;advance(s)}
  }
 }
 if(s.n%10===0){
  s.history.push([s.n,s.total,s.reject,s.queue,+s.run,s.trip||'OK'])
  if(s.history.length>1200)s.history.shift()
 }
}
function stats(s){
 const {total:t,up:u,c,n}=s,g=t-s.reject,h=u/72000,e=c.kw*h
 return {availability:n?u/n:null,performance:u?ideal(c)*t/u:null,quality:t?g/t:null,oee:n&&u&&t?ideal(c)*g/n:null,
 cycle:t?u/20/t:null,takt:3600/c.demand,rate:n?72000*g/n:null,mtbf:s.failures?u/20/s.failures:null,
 mttr:s.repaired?s.repair/20/s.repaired:null,energy:g?e/g:null,cost:g?e*c.tariff/g:null}
}
function replay(actions,end,c){
 const s=create(c);let i=0
 for(let n=0;n<=end;n++){
  while(actions[i]?.[0]===n)act(s,actions[i++][1])
  if(n<end)scan(s)
 }
 return s
}
if(typeof window==='undefined'){module.exports={create,act,scan,stats,replay,ideal};return}
function plant(s){
 const {c,x,a,b,bad,phase:p,run}=s,k=c.caseNo,at=70+400*x
 const belt=k===4?'':`<path d="M55 162 H585" stroke="#98b6ad" stroke-width="30" stroke-linecap="round"/><g fill="#fff">${Array.from({length:14},(_,i)=>`<circle cx="${60+i*40}" cy="162" r="9"/>`).join('')}</g>`
 let body=''
 if(k===8){
  const unit=(x,color)=>`<rect x="${x}" y="107" width="28" height="40" rx="3" fill="${color}"/>`
  body=unit(42+100*s.infeed/ticks(c.feed),'#dc8139')+Array.from({length:c.cap},(_,i)=>unit(175+35*i,i<s.queue?'#007668':'#d2e4df')).join('')+(s.packed?unit(465+100*s.packer/ticks(c.pack),'#153736'):'')+`<text x="45" y="87">M1</text><text x="173" y="87">Q · ${s.queue} / ${c.cap}</text><text x="475" y="87">M2</text>`
 }else if(k===4){
  body=`<rect x="68" y="34" width="178" height="50" fill="#86b8ab"/><path d="M210 59 H${260+a*230}" stroke="#153736" stroke-width="14"/><text x="80" y="66">A</text><g transform="translate(${260+a*230} 0)"><rect x="-26" y="32" width="52" height="80" fill="#007668"/><text x="-7" y="78" fill="white">B</text><path d="M-30 125 v42 h10 M30 125 v42 h-10" stroke="#153736" stroke-width="7" fill="none" transform="translate(0 -15) scale(${1-b*.4} 1)"/></g><rect x="${(p===0?490:260+230*a)-15}" y="119" width="30" height="27" fill="#dc8139"/><path d="M215 160 h90 M445 160 h90" stroke="#86b8ab" stroke-width="10"/>`
 }else{
  const y=bad && k===1?(p===1?48*a:48):0
  body=`<path d="M430 70 v77" stroke="#007668" stroke-width="2" stroke-dasharray="5 5"/><text x="315" y="57">PE1</text><rect x="354" y="42" width="24" height="17" fill="${x>=.9&&s.fault!=='PE_LOW'?'#007668':'#a5bfb6'}"/>`
  if(k===1)body+=`<rect x="408" y="24" width="44" height="43" fill="#153736"/><path d="M430 67 v${34+48*a}" stroke="#78998f" stroke-width="12"/><rect x="${at-26}" y="${101+y}" width="52" height="46" rx="5" fill="${bad?'#bb5026':'#007668'}"/><text x="456" y="56">Y1</text>`
  else body+=`<path d="M400 18 h30 v42" stroke="#153736" stroke-width="15" fill="none"/><text x="452" y="53">Y1</text>${run&&p===1&&s.fault!=='VALVE'?'<path d="M430 60 v75" stroke="#007668" stroke-width="5"/>':''}<path d="M${at-11} 80 h22 v12 l11 9 v46 h-44 v-46 l11-9 Z" fill="#007668" fill-opacity=".12" stroke="#153736" stroke-width="2"/><rect x="${at-20}" y="${145-Math.min(44,s.ml*.08)}" width="40" height="${Math.min(44,s.ml*.08)}" fill="#007668"/><text x="60" y="48">${s.ml.toFixed(1)} mL</text>`
 }
 return `<svg viewBox="0 0 640 215" style="width:100%;background:#eef5f1;border-radius:10px;font:19px monospace" fill="#153736" role="img" aria-label="${phases[k][p]}">${belt}${body}<circle cx="590" cy="32" r="11" fill="${s.trip?'#bb5026':run?'#007668':'#9aaea5'}"/></svg>`
}
function mount(el,id,save,initial){
 const tr=(en,ind)=>id?ind:en
 const labels={speed:tr('Belt','Sabuk')+' (m/s)',stroke:tr('Stroke','Langkah')+' (s)',fill:tr('Valve open','Buka katup')+' (s)',flow:tr('Flow','Debit')+' (mL/s)',feed:'M1 (s)',pack:'M2 (s)',cap:tr('Buffer slots','Kapasitas antrean'),demand:tr('Demand / h','Target / jam'),kw:tr('Run load','Beban aktif')+' (kW)',tariff:'Rp / kWh'}
 const fields={1:['speed','stroke'],3:['speed','flow','fill'],4:['stroke'],8:['feed','pack','cap']}
 const info={1:tr('PE1 at 0.9 m. Divert every third part with Y1.','PE1 di 0,9 m. Y1 menyortir tiap benda ketiga.'),3:tr('Index, dose via Y1 and reject outside 500 ± 10 mL.','Posisikan, isi via Y1 dan tolak di luar 500 ± 10 mL.'),4:tr('Extend A, close B, retract A and release B at limits.','Majukan A, tutup B, tarik A dan buka B saat mencapai batas.'),8:tr('M1 feeds the queue. M2 packs one part at a time.','M1 memasok antrean. M2 mengemas satu per satu.')}
 const reasons={STOP:tr('E-stop pressed','Stop darurat ditekan'),POWER:tr('Power lost','Daya terputus'),GUARD:tr('Guard open','Pelindung terbuka'),OVERLOAD:tr('Overload trip','Beban berlebih'),JAM:tr('Blocked drive','Penggerak macet'),PE_LOW:tr('PE1 missing','PE1 tidak aktif'),AIR:tr('No air supply','Tekanan udara hilang'),LIMIT:tr('No end switch','Sensor batas gagal'),VALVE:tr('No valve flow','Katup tanpa aliran')}
 let carry=0,s=create(initial),paused=false,rate=1,play=null
 const q=sel=>el.querySelector(sel)
 function draw(){
  const c=s.c,k=c.caseNo
  const button=(cmd,en,ind)=>`<button type="button" data-act="${cmd}" ${cmd==='start'?'class="primary"':cmd==='STOP'?'style="background:#a33419;color:white"':''}>${tr(en,ind)}</button>`
  el.innerHTML=`<div class="card"><div class="row"><label>${tr('Cell','Sel')}<select data-case>${Object.entries(cases).map(([n,v])=>`<option value="${n}" ${k==n?'selected':''}>0${n} · ${v[+id]}</option>`).join('')}</select></label>
  <label>${tr('Speed','Kecepatan')}<select data-rate>${[.25,1,2,5,10].map(r=>`<option value="${r}" ${rate===r?'selected':''}>${r}×</option>`).join('')}</select></label>
  ${button('start','Start','Mulai')}${button('stop','Stop','Henti')}${button('STOP','E-stop','Darurat')}${button('pause','Pause','Jeda')}${button('step','+50 ms','+50 ms')}${button('new','New run','Ulang dari awal')}${button('replay','Replay','Putar ulang')}</div>
  <p>${info[k]}</p><div data-status></div><div data-plant style="max-width:810px;margin:auto"></div><div data-tags></div></div>
  <div class="grid"><div class="card"><h3>${tr('Interlocks','Interlock')}</h3><div class="row"><select aria-label="Fault" data-fault>${[...immediate.filter(f=>f!=='STOP'),...delayed[k]].map(f=>`<option value="${f}">${reasons[f]}</option>`).join('')}</select>${button('inject','Inject','Picu')}</div><p role="status" data-alarm></p>
  <div class="row">${button('clear','Clear cause','Pulihkan kondisi')}${button('ack','Acknowledge','Konfirmasi')}${button('reset','Reset','Reset')}</div>
  <p>${tr('Simulation only. All commands off on trip. Clear the cause, acknowledge, reset, then start separately.','Hanya simulasi. Saat trip semua perintah mati. Pulihkan kondisi, konfirmasi, reset, lalu mulai terpisah.')}</p>
  <h3>${tr('Run settings','Parameter simulasi')}</h3><form><div class="row">${[...fields[k],'demand','kw','tariff'].map(key=>{const [min,max,step]=ranges[key];return `<label>${labels[key]}<input type="number" required name="${key}" min="${min}" max="${max}" step="${step}" value="${c[key]}"></label>`}).join('')}</div><button type="submit">${tr('Apply & restart at zero','Terapkan dan ulang dari nol')}</button></form></div>
  <div class="card"><h3>${tr('Simulated production','Simulasi produksi')}</h3><div data-results></div><div data-curve></div><p>${tr('Clock begins on start. Pause freezes time. Energy uses constant running power.','Waktu dimulai saat mesin aktif. Jeda membekukan waktu. Daya operasi diasumsikan tetap.')}</p>
  <div class="row">${button('csv','Trend CSV','Tren CSV')}${button('events','Events CSV','Kejadian CSV')}</div><ol data-events style="font:13px monospace"></ol></div></div>`
  q('form').onsubmit=e=>{e.preventDefault();reset({...c,...Object.fromEntries([...new FormData(e.target)].map(([a,v])=>[a,Number(v)]))})}
  q('[data-case]').onchange=e=>reset({...c,caseNo:Number(e.target.value)})
  q('[data-rate]').onchange=e=>rate=Number(e.target.value)
  el.querySelectorAll('[data-act]').forEach(btn=>btn.onclick=()=>handle(btn.dataset.act))
  render()
 }
 function reset(c){carry=0;s=create(c);play=null;paused=false;save(s.c);draw()}
 function handle(cmd){
  if(cmd==='new')return reset(s.c)
  if(cmd==='pause')paused=!paused
  else if(cmd==='step'){paused=true;step()}
  else if(cmd==='replay'){carry=0;play={actions:s.actions,end:s.n,i:0};s=create(s.c);paused=false;sync()}
  else if(cmd==='csv'||cmd==='events'){
   const rows=cmd==='csv'?s.history:s.events
   const data=(cmd==='csv'?'s,total,rejected,queue,run,alarm':'s,event')+'\n'+rows.map(([n,...rest])=>[n/20,...rest].join(',')).join('\n')
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));link.download='cell-'+s.c.caseNo+'-'+cmd+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }else{play=null;act(s,cmd==='inject'?q('[data-fault]').value:cmd);if(cmd==='start')paused=false}
  render()
 }
 function sync(){
  if(!play)return
  while(play.actions[play.i]?.[0]===s.n)act(s,play.actions[play.i++][1])
  if(s.n>=play.end){paused=true;carry=0;play=null}
 }
 function step(){scan(s);sync()}
 function render(){
  const k=s.c.caseNo,v=stats(s),z=(a,d=2)=>a==null?'—':a.toFixed(d),pct=a=>a==null?'—':z(a*100,1)+'%'
  q('[data-status]').textContent=[play?'REPLAY':'SIM',z(s.n/20)+' s',paused?'Ⅱ':'',s.trip?'TRIP':s.run?'RUN':'STOP',...phases[k].map((p,i)=>i===s.phase?'['+p+']':p)].filter(Boolean).join('  ·  ')
  q('[data-plant]').innerHTML=plant(s)
  q('[data-tags]').textContent=(k===4?'A0 '+ +(s.a===0)+' · A1 '+ +(s.a===1)+' · B0 '+ +(s.b===0)+' · B1 '+ +(s.b===1):k===8?tr('Bottleneck','Kendala')+' · '+(s.c.feed===s.c.pack?'M1 = M2':s.c.feed>s.c.pack?'M1':'M2'):'PE1 '+ +(s.x>=.9&&s.fault!=='PE_LOW')+' · M1 '+ +(s.run&&(s.phase===0||s.phase===3))+' · Y1 '+ +(s.run&&s.phase===1&&(k===3||s.bad)))+' · '+tr('Ideal cycle','Siklus ideal')+' '+z(ideal(s.c)/20)+' s'
  const status=s.trip?'P1 · '+reasons[s.trip]+(delayed[k].includes(s.trip)?' · timeout 1 s':'')+(s.ack?' · ACK':'')+(s.estop?' · E-STOP':'')+(s.fault?' · ACTIVE '+s.fault:s.estop?'':' · CLEAR'):s.fault?'P2 · '+reasons[s.fault]+' · '+z(s.watch/20)+' s':tr('Ready • no fault','Siap • tanpa gangguan')
  const advice={
   JAM:tr('Check simulated belt travel and blocked transfer.','Periksa gerak sabuk dan hambatan pemindahan di model.'),
   PE_LOW:tr('Check PE1 against the 0.9 m target.','Bandingkan PE1 dengan target 0,9 m.'),
   AIR:tr('Compare cylinder motion with its solenoid command.','Bandingkan gerak silinder dengan perintah solenoida.'),
   LIMIT:tr('Check the active cylinder end switch.','Periksa sensor batas silinder aktif.'),
   VALVE:tr('Check Y1 against the change in fill volume.','Bandingkan Y1 dengan perubahan volume pengisian.'),
   GUARD:tr('Check guard feedback.','Periksa umpan balik pelindung.'),
   OVERLOAD:tr('Check the simulated load relay.','Periksa relai beban simulasi.'),
   POWER:tr('Check simulated supply status.','Periksa status catu daya simulasi.')
  }
  const msg=status+' '+(advice[s.fault]||'')
  if(q('[data-alarm]').textContent!==msg)q('[data-alarm]').textContent=msg
  q('[data-act=pause]').textContent=paused?tr('Resume','Lanjut'):tr('Pause','Jeda')
  const locked={start:s.run||!!s.trip||!!s.fault,stop:!s.run,inject:s.fault||s.trip,ack:!s.trip||s.ack,clear:!s.estop&&!s.fault,reset:!s.ack||s.estop||s.fault,replay:!s.n||s.truncated||play,step:!s.armed,pause:!s.armed}
  el.querySelectorAll('[data-act]').forEach(btn=>{btn.disabled=!!locked[btn.dataset.act]})
  const rows=[[tr('Good / rejects','Baik / ditolak'),(s.total-s.reject)+' / '+s.reject],['OEE',pct(v.oee)],['A · P · Q',[v.availability,v.performance,v.quality].map(pct).join(' · ')],[tr('Good / h','Baik / jam'),z(v.rate,1)],[tr('Cycle / takt (s)','Siklus / takt (s)'),z(v.cycle)+' / '+z(v.takt)],[tr('Downtime (s)','Waktu henti (s)'),z((s.n-s.up)/20)],['MTBF / MTTR (s)',z(v.mtbf)+' / '+z(v.mttr)],['kWh / unit',z(v.energy,5)],['Rp / unit',z(v.cost)]]
  q('[data-results]').innerHTML='<table>'+rows.map(([a,b])=>'<tr><th scope="row">'+a+'</th><td>'+b+'</td></tr>').join('')+'</table>'
  const trend=q('[data-curve]')
  if(s.history.length>1 && (s.n%10===0 || !trend.firstChild)){
   const h=s.history.slice(-120),first=h[0],last=h[h.length-1],span=last[0]-first[0]
   const norm=Math.max(1,span/ideal(s.c),last[1]-first[1])
   const points=h.map(([t,total,bad])=>[10+380*(t-first[0])/span,98-86*(total-bad-first[1]+first[2])/norm].join(',')).join(' ')
   trend.innerHTML='<svg viewBox="0 0 400 110" style="width:100%" aria-hidden="true"><path d="M10 10V98H390" fill="none" stroke="#a1bab4"/><path d="M10 98 L390 '+(98-86*span/ideal(s.c)/norm)+'" stroke="#bb5026" stroke-dasharray="5 5" stroke-width="2"/><polyline points="'+points+'" fill="none" stroke="#007668" stroke-width="3"/></svg><small>'+tr('Good parts (solid) vs ideal (dashed)','Unit baik (utuh) vs ideal (putus-putus)')+' · '+z(first[0]/20,1)+'–'+z(last[0]/20,1)+' s · '+(last[1]-last[2]-first[1]+first[2])+' / '+z(span/ideal(s.c),1)+'</small>'
  }else if(s.history.length<2)trend.textContent=''
  q('[data-events]').innerHTML=s.events.slice(-7).reverse().map(([n,e])=>'<li>'+z(n/20)+' s · '+e+'</li>').join('')
 }
 save(s.c);draw()
 let last=performance.now()
 const timer=setInterval(()=>{const now=performance.now(),dt=now-last;last=now
  if(paused||!s.armed)return
  carry+=Math.min(dt,250)*rate
  if(carry<50)return
  while(carry>=50&&!paused){carry-=50;step()}
  render()
 },50)
 return ()=>clearInterval(timer)
}
const valid=x=>!!x && Object.keys(x).length===Object.keys(defaults).length && Object.entries(settings(x)).every(([k,v])=>x[k]===v)
window.modules.line={title:['Production line','Lini produksi'],mount,valid,examples:[1,3,4,8].map(caseNo=>settings({caseNo}))}
})()


