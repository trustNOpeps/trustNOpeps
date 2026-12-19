(() => {
'use strict';
// [default, lower, upper, English, Indonesian, unit] or [default, options, null, ...]
const motors={
 phase:['3',['3','1','DC'],null,'Phases','Fasa'],
 method:['DOL',['DOL','Y/Δ','Soft','VFD','DC'],null,'Starter','Pengasutan'],
 shaft:[1500,0.1,1e8,'Shaft power','Daya poros','W'],
 rpm:[1450,1,1e6,'Rotor speed','Putaran rotor','rpm'],
 volt:[400,0.1,1e5,'Line voltage','Tegangan saluran','V'],
 efficiency:[90,0.1,100,'Efficiency','Efisiensi','%'],
 pf:[0.85,0.01,1,'Power factor','Faktor daya'],
 freq:[50,0.1,1000,'Frequency','Frekuensi','Hz'],
 poles:[4,2,200,'Poles','Kutub'],
 multiple:[6,0.1,100,'Start factor¹','Faktor awal¹','× I'],
 ratio:[20,0.001,1e4,'Reduction','Reduksi','n₁/n₂'],
 gear:[95,0.1,100,'Gear efficiency','Efisiensi roda gigi','%'],
 drum:[100,1,1e4,'Roller Ø','Ø rol','mm'],
 inertia:[0.08,1e-6,1e6,'Total reflected inertia','Inersia total di poros','kg·m²'],
 net:[5,0.001,1e6,'Mean net torque','Torsi bersih rerata','N·m'],
 hours:[8,0,1e6,'Run time','Waktu operasi','h'],
 rate:[1500,0,1e7,'Tariff assumption','Asumsi tarif','IDR/kWh']
};
const fluid={
 medium:['Air',['Air','Oil'],null,'Medium','Fluida'],
 action:['2',['2','1'],null,'Powered directions','Arah bertenaga'],
 bore:[50,0.1,3000,'Bore','Diameter piston','mm'],
 rod:[16,0,3000,'Rod Ø','Ø batang','mm'],
 stroke:[200,0.1,1e5,'Stroke','Langkah','mm'],
 pressure:[6,0.001,2000,'Supply','Suplai','bar(g)'],
 loss:[0,0,2000,'Feed loss','Rugi suplai','bar'],
 mech:[90,0.1,100,'Force efficiency','Efisiensi gaya','%'],
 load:[800,0.1,1e9,'Extension load','Beban maju','N'],
 sf:[1.2,1,100,'Design factor','Faktor desain'],
 flow:[12,0.001,1e6,'Chamber flow','Debit di ruang silinder','L/min'],
 spring:[100,0,1e8,'Spring resistance','Tahanan pegas','N'],
 back:[1,0.001,1e5,'Spring return time','Waktu balik pegas','s']
};
function defaults(fields){ return Object.fromEntries(Object.entries(fields).map(([k,d])=>[k,d[0]])); }
function valid(d,v){return Array.isArray(d[1])?d[1].includes(v):Number.isFinite(v)&&v>=d[1]&&v<=d[2];}
function check(fields,x){for(const [k,d] of Object.entries(fields))if(!valid(d,x[k]))throw Error(k);}
function motor(x){
 check(motors,x);
 const dc=x.phase==='DC';
 if(dc!==(x.method==='DC')||x.phase==='1'&&x.method!=='DOL')throw Error('phase');
 if(!dc&&x.poles%2!==0)throw Error('poles');
 const omega=x.rpm*Math.PI/30,torque=x.shaft/omega,pin=x.shaft*100/x.efficiency,
 sync=dc?null:120*x.freq/x.poles,slip=dc?null:100*(1-x.rpm/sync),
 current=pin/(x.volt*(dc?1:x.pf)*(x.phase==='3'?Math.sqrt(3):1)),
 start=current*x.multiple/(x.method==='Y/Δ'?3:1),energy=pin*x.hours/1000;
 return {omega,torque,pin,sync,slip,current,start,energy,cost:energy*x.rate,
 output:torque*x.ratio*x.gear/100,speed:omega*x.drum/2000/x.ratio,accel:x.inertia*omega/x.net};
}
function cylinder(x){
 check(fluid,x);
 if(x.rod>=x.bore)throw Error('rod');
 if(x.loss>=x.pressure)throw Error('loss');
 const single=x.action==='1',air=x.medium==='Air',p=x.pressure-x.loss,
 area=Math.PI*x.bore**2/4,annulus=area-Math.PI*x.rod**2/4,
 ideal=area*p/10,eta=x.mech/100,spring=single?x.spring:0,
 force=ideal*eta-spring,retract=single?null:annulus*p/10*eta,
 required=10*(x.load*x.sf+spring)/(eta*area)+x.loss,
 minBore=Math.sqrt(40*(x.load*x.sf+spring)/(Math.PI*eta*p)),
 speed=x.flow*1e6/60/area,extend=x.stroke/speed,
 cycle=force<=x.load?null:extend+(single?x.back:extend*annulus/area),
 volume=(area+(single?0:annulus))*x.stroke/1e6,
 consumption=air?volume*(p+1.01325)/1.01325:null;
 return {area,annulus,ideal,force,retract,required,minBore,speed,cycle,volume,consumption,
 power:air?null:x.pressure*x.flow*100/60,margin:100*(force/(x.load*x.sf)-1),absolute:p+1.01325};
}
// Supervisory state only. A blocked reverse request never becomes a pending start.
function transition(state,command,method){
 if(command==='trip')return 'TRIP';
 if(state==='TRIP')return command==='reset'?'OFF':state;
 if(command==='stop'||command==='reset'||(command==='release'&&state==='JOG'))return 'OFF';
 if(state==='OFF'){
  if(command==='jog')return 'JOG';
  if(['F','R'].includes(command))return command+({'Y/Δ':' Y','Soft':' RAMP','VFD':' RAMP'}[method]||'');
 }
 if(command==='next')return state.replace(/ GAP$/,' Δ').replace(/ Y$/,' GAP').replace(/ RAMP$/,' RUN');
 return state;
}
function settings(data){
 try{
  motor(data.values);cylinder(data.values);
  if(!data.items||typeof data.items!=='object'||Array.isArray(data.items))return false;
  return Object.entries(data.items).every(([key,row])=>['M1','K1','A1','Y1','P1','B1–2'].includes(key)&&
   Array.isArray(row)&&row.length===4&&row.every(v=>typeof v==='string'&&v.length<=200)&&
   Number.isInteger(+row[0])&&+row[0]>=1&&+row[0]<=10000&&Number.isInteger(+row[1])&&+row[1]>=0&&+row[1]<=1e11);
 }catch{return false;}
}
const api={motor,cylinder,transition,defaults,motors,fluid,valid:settings};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
window.modules.sizing={valid:settings,title:['Sizing & BOM','Dimensi & BOM'],mount(el,id,save,initial){
 const t=(a,b)=>id?b:a,fmt=n=>n==null?'—':new Intl.NumberFormat(id?'id-ID':'en-US',{maximumSignificantDigits:6}).format(n);
 const restore=fields=>Object.fromEntries(Object.entries(fields).map(([k,d])=>[k,valid(d,initial?.values?.[k])?initial.values[k]:d[0]]));
 const values=restore({...motors,...fluid}),items=settings(initial)?JSON.parse(JSON.stringify(initial.items)):{};
 let tab=0,state='OFF';
 if(values.phase==='DC')values.method='DC';
 else if(values.phase==='1'||values.method==='DC')values.method='DOL';
 let previous=JSON.stringify({values,items});
 const persist=()=>{
  const next=JSON.stringify({values,items});
  if(next!==previous&&settings({values,items})){previous=next;save(JSON.parse(next));}
 };
 const $=s=>el.querySelector(s);
 const attrs={Air:t('Air','Udara'),Oil:t('Oil','Oli')};
 const modes=[t('Motor drive','Penggerak motor'),t('Cylinder','Silinder'),t('Materials','Material')];
 const error=e=>({poles:t('Enter an even pole count.','Jumlah kutub harus genap.'),rod:t('Rod must be smaller than bore.','Batang harus lebih kecil dari piston.'),loss:t('Loss must be below supply.','Rugi tekanan harus di bawah tekanan suplai.')})[e.message]||t('Check the highlighted inputs.','Periksa masukan yang ditandai.');
 function render(){
 el.innerHTML='<div class="row">'+modes.map((name,i)=>'<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'" class="'+(tab===i?'primary':'')+'">'+name+'</button>').join('')+'</div><div data-panels></div>';
 el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=+b.dataset.tab;state='OFF';render();});
 const box=$('[data-panels]');
 if(tab===2){bom(box);return;}
 const fields=tab?fluid:motors;
 box.innerHTML='<div class="grid"><div class="card"><h3>'+modes[tab]+'</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:12px" data-form></div></div><div class="card"><div aria-live="polite" data-results></div><div data-relay></div></div></div>';
 for(const [k,d] of Object.entries(fields)){
 if(values.phase==='DC'&&['poles','freq','pf'].includes(k)||values.action==='2'&&['spring','back'].includes(k))continue;
 const label=document.createElement('label');
 label.textContent=d[id?4:3]+(d[5]?' · '+d[5]:'');
 const sel=Array.isArray(d[1]),node=document.createElement(sel?'select':'input');
 node.style.cssText='display:block;width:100%;min-width:0';
 if(sel){
 for(const opt of d[1]){
 if(k==='method'&&(values.phase==='DC'?opt!=='DC':values.phase==='1'?opt!=='DOL':opt==='DC'))continue;
 node.add(new Option(attrs[opt]||opt,opt));
 }
 }else Object.assign(node,{type:'number',min:d[1],max:d[2],step:k==='poles'?2:'any',required:true});
 node.value=values[k];node.name=k;
 label.append(node);$('[data-form]').append(label);
 node.oninput=()=>{
 state='OFF';
 values[k]=sel?node.value:node.valueAsNumber;
 if(k==='phase'){values.method=values.phase==='DC'?'DC':'DOL';if(values.phase==='DC')Object.assign(values,{pf:1,poles:4,freq:50});}
 if(k==='action'&&values.action==='2')Object.assign(values,{spring:100,back:1});
 if(['phase','action'].includes(k))render();else update();
 };
 }
 update();
 }
 function update(){
 const results=$('[data-results]'),relay=$('[data-relay]');
 relay.replaceChildren();
 let y;
 try{y=tab?cylinder(values):motor(values);}
 catch(e){results.textContent=error(e);return;}
 persist();
 const rows=tab?[
 ['Piston / rod side','Piston / sisi batang',fmt(y.area)+' / '+fmt(y.annulus),'mm²'],
 ['Chamber','Ruang silinder',y.absolute,'bar(a)'],
 ['Ideal extension','Gaya maju ideal',y.ideal,'N'],
 ['Net extension','Gaya maju bersih',y.force,'N'],
 ['Powered return','Gaya balik fluida',y.retract,'N'],
 ['Required supply','Suplai minimum',y.required,'bar(g)'],
 ['Minimum bore','Diameter minimum',y.minBore,'mm'],
 ['Design margin','Margin desain',y.margin,'%'],
 ['No-stall speed','Kecepatan tanpa macet',y.speed,'mm/s'],
 ['Cycle','Siklus',y.cycle,'s'],
 ['Swept volume','Volume sapuan',y.volume,'L'],
 ['Free air / cycle','Udara bebas / siklus',y.consumption,'L'],
 ['Hydraulic power','Daya hidraulik',y.power,'W']
 ]:[
 ['Torque','Torsi',y.torque,'N·m'],['Angular speed','Kecepatan sudut',y.omega,'rad/s'],
 ['Synchronous','Sinkron',y.sync,'rpm'],['Slip','Slip',y.slip,'%'],
 ['Input','Masukan',y.pin,'W'],['Line current','Arus saluran',y.current,'A'],
 ['Initial current¹','Arus awal¹',y.start,'A'],['Gear torque','Torsi keluaran',y.output,'N·m'],
 ['Belt speed','Kecepatan sabuk',y.speed,'m/s'],['Acceleration time','Waktu akselerasi',y.accel,'s'],
 ['Energy','Energi',y.energy,'kWh'],['Cost','Biaya',y.cost,'IDR']
 ];
 const alert=tab?y.cycle===null?t('Stall predicted. Motion estimates invalid.','Diperkirakan macet. Estimasi gerak tidak berlaku.'):y.margin<0?t('Insufficient design margin.','Margin desain kurang.'):'':y.slip!==null&&y.slip<=0?t('Nonpositive slip. Check induction motor assumptions.','Slip nol atau negatif. Periksa asumsi motor induksi.'):'';
 results.innerHTML='<h3>'+t('Calculated duty','Hasil perhitungan')+'</h3><strong>'+alert+'</strong><table><tbody>'+rows.filter(r=>r[2]!=null).map(([a,b,v,u])=>'<tr><td>'+t(a,b)+'</td><td style="text-align:right"><b>'+(typeof v==='string'?v:fmt(v))+'</b> '+u+'</td></tr>').join('')+'</tbody></table><p>'+(tab?
 t('Quasi-static. F = Δp A η − spring, v = Q/A. Fixed loss, vented return, constant actual flow, unloaded return, no dwell. Air expands isothermally to 1.01325 bar(a). Dead volume, leakage and transients excluded.','Kuasi statis. F = Δp A η − pegas, v = Q/A. Rugi tetap, balik tanpa tekanan lawan atau beban, debit aktual tetap, tanpa jeda. Ekspansi isotermal ke 1,01325 bar(a). Volume mati, kebocoran dan transien diabaikan.') :
 t('T = P/ω, nₛ = 120f/p, t = Jω/Tnet. Balanced sinusoidal AC or steady DC at motor terminals. ¹User estimate × operating current. For Y/Δ enter the DOL factor, divided by three in star. No drive losses or protective device selection.','T = P/ω, nₛ = 120f/p, t = Jω/Tnet. AC sinusoidal seimbang atau DC tunak di terminal motor. ¹Perkiraan pengguna × arus kerja. Untuk Y/Δ masukkan faktor DOL, dibagi tiga saat bintang. Rugi penggerak dan pemilihan proteksi tidak tercakup.'))+'</p><a href="'+(tab?'https://www.festo.com/id/en/s/air-consumption':'https://www.energy.gov/sites/default/files/2014/04/f15/10097517.pdf')+'" target="_blank" rel="noopener noreferrer">'+(tab?'Festo · Air consumption':'DOE · Motor load')+'</a>';
 if(tab)return;
 relay.innerHTML='<h3>'+t('Starter logic','Logika pengasutan')+' · <output></output></h3><div class="row"></div><p>'+t('Step through ideal contacts with Next. Stop before reversing. Jog lasts one press. No coast-down model.','Gunakan Lanjut untuk kontak ideal. Hentikan sebelum berbalik. Jog selama tombol ditekan. Pelambatan bebas diabaikan.')+'</p>';
 const show=()=>{relay.querySelector('output').textContent=state;};
 show();
 for(const [cmd,name] of [['F',t('Forward','Maju')],['R',t('Reverse','Mundur')],['stop','Stop'],['jog','Jog'],['trip','Trip'],['reset','Reset'],['next',t('Next','Lanjut')]]){
 if(cmd==='next'&&!['Y/Δ','Soft','VFD'].includes(values.method))continue;
 const b=document.createElement('button');b.textContent=name;relay.querySelector('.row').append(b);
 const run=c=>{state=transition(state,c,values.method);show();};
 if(cmd==='jog'){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);run('jog');};
 b.onlostpointercapture=b.onblur=()=>run('release');
 b.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat)run('jog');};
 b.onkeyup=()=>run('release');
 }else b.onclick=()=>run(cmd);
 }
 }
 function bom(box){
 let m,c;
 try{m=motor(values);c=cylinder(values);}catch(e){box.textContent=error(e);return;}
 const air=values.medium==='Air',single=values.action==='1';
 const list=[
 ['M1',values.phase+' · '+values.volt+' V · '+values.shaft+' W · '+fmt(m.current)+' A · '+values.rpm+' rpm'],
 ['K1',values.method+' · '+fmt(m.start)+' A '+t('initial','awal')],
 ['A1',(attrs[values.medium])+' · Ø '+values.bore+' × '+values.stroke+' mm · '+values.pressure+' bar(g)'],
 ['Y1',(single?'3/2':air?'5/2':'4/2')+' · '+values.flow+' L/min · '+values.pressure+' bar(g)'],
 ['P1',air?t('Compressor + regulator','Kompresor + regulator'):t('Pump + reservoir + relief','Pompa + tangki + katup pengaman')],
 ['B1–2',t('End sensors · discrete','Sensor ujung · digital')]
 ];
 box.innerHTML='<div class="card"><h3>'+t('Generic assembly','Rakitan generik')+'</h3><p>'+t('Concept only. Verify ratings, supply and protection. Blank = unpriced.','Konsep awal. Verifikasi rating, suplai dan proteksi. Kosong berarti belum ada harga.')+'</p><strong></strong><div style="overflow:auto"><table><thead><tr></tr></thead><tbody></tbody></table></div><h3><output></output></h3><button>CSV ↓</button></div>';
 const headers=['Tag',t('Specification','Spesifikasi'),t('Qty','Jumlah'),'IDR/'+t('unit','unit'),t('Supplier','Pemasok'),t('Datasheet','Lembar data'),'IDR'];
 box.querySelector('strong').textContent=[c.margin<0?t('Insufficient force margin.','Margin gaya kurang.'):'',m.slip!==null&&m.slip<=0?t('Check slip.','Periksa slip.'):''].join(' ');
 for(const h of headers){const th=document.createElement('th');th.textContent=h;box.querySelector('tr').append(th);}
 const tr=[];
 function recalc(){
 let total=0,n=0,ok=true;
 for(const [tag,q,p,s,d,out] of tr){
 const priced=p.value!=='';
 if(!q.validity.valid||!p.validity.valid){ok=false;out.textContent='!';continue;}
 const sum=priced?+q.value * +p.value:null;
 total+=sum||0;n+=Number(priced);out.textContent=fmt(sum);
 items[tag]=[q.value,p.value,s.value,d.value];
 }
 box.querySelector('button').disabled=!ok;
 box.querySelector('output').textContent=ok?t('Priced','Berharga')+' '+n+'/'+tr.length+' · '+(n?'IDR '+fmt(total):'—'):t('Check numbers','Periksa angka');
 if(ok)persist();
 }
 for(const [tag,spec] of list){
 const row=box.querySelector('tbody').insertRow();row.insertCell().textContent=tag;row.insertCell().textContent=spec;
 const old=items[tag]||initial?.items?.[tag];
 const fields=[tag==='B1–2'?'2':'1','','',''].map((def,i)=>{
 const node=document.createElement('input');node.setAttribute('aria-label',tag+' '+headers[i+2]);
 if(i<2)Object.assign(node,{type:'number',min:i?0:1,max:i?1e11:10000,step:1,required:!i});
 node.value=typeof old?.[i]==='string'?old[i].slice(0,200):def;
 node.maxLength=200;node.style.width=i===0?'5em':'10em';node.oninput=recalc;row.insertCell().append(node);return node;
 });
 tr.push([tag,...fields,row.insertCell()]);
 }
 recalc();
 box.querySelector('button').onclick=()=>{
 const csv=[headers,...tr.map(([tag,q,p,s,d],i)=>[tag,list[i][1],q.value,p.value,s.value,d.value,p.value===''?'':q.value*p.value])].map(row=>row.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.download='bom.csv';a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
 };
 }
 render();return ()=>{state='OFF';};
}};
})();
