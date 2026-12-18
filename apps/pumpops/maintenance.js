'use strict';
(() => {
const header='utc,flow_m3h,discharge_kPa_abs,input_kW,vibration_mm_s_rms,bearing_C,seal_leak,noise';
const labels=[['Flow','Debit'],['Discharge','Tekanan keluar'],['Input power','Daya listrik'],['Vibration','Getaran'],['Bearing','Bantalan'],['Seal leak','Kebocoran seal'],['Noise','Suara abnormal']];
const units=['m³/h','kPa abs','kW','mm/s RMS','°C','',''];
let id=false;
const t=(en,indo)=>id?indo:en;
function number(v,i){
  if(v==='')return null;
  if(typeof v!=='string'||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||v.length>16||+v>1e9||+v<(i===4?-273.15:0)||i>=5&&![0,1].includes(+v))throw Error(t('Invalid value','Nilai tidak valid'));
  return Number(v);
}
function parse(text){
  if(typeof text!=='string'||text.length>500000)throw Error('CSV ≤ 500 kB');
  const lines=text.trim().split(/\r?\n/), seen=new Set();
  if(lines.shift()!==header||!lines.length||lines.length>2000)throw Error(t('Check header and supply 1–2000 rows.','Periksa judul kolom dan masukkan 1–2000 baris.'));
  return lines.map((line,i)=>{
    const [time,...v]=line.split(',').map(s=>s.trim());
    try{
      if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(time)||!Number.isFinite(Date.parse(time))||new Date(time).toISOString()!==time.slice(0,-1)+'.000Z'||seen.has(time))throw Error(t('Invalid or duplicate time','Waktu tidak valid atau ganda'));
      seen.add(time);
      if(v.length!==7||!v.some(Boolean))throw Error(t('Expected 8 columns with at least one reading','Perlu 8 kolom dengan minimal satu pengamatan'));
      return {time,v:v.map(number)};
    }catch(e){throw Error(t('Row ','Baris ')+(i+2)+' · '+e.message)}
  }).sort((a,b)=>a.time.localeCompare(b.time));
}
function review(rows,ref){
  const [q,p,w,v,b,tol]=ref.map((x,i)=>number(x,i===5?0:i));
  if([q,p,w].includes(0)||[q,p,w].some(x=>x!==null)&&(tol===null||tol>=100))throw Error(t('Expected values must be positive. Enter tolerance from 0 to below 100%.','Nilai harapan harus positif. Isi toleransi mulai 0 hingga kurang dari 100%.'));
  const limits=[q,p,w,v,b,0,0], last=rows.at(-1).v;
  const flags=last.map((x,i)=>x===null||limits[i]===null?null:i<2?x<limits[i]*(1-tol/100):i===2?x>w*(1+tol/100):x>limits[i]);
  const causes=[];
  if(flags[0]||flags[1])causes.push(t('Possible suction restriction, entrained air or reduced speed. Compare strainer pressure drop, tank level and speed with the baseline.','Kemungkinan hambatan sisi isap, udara ikut masuk atau putaran turun. Bandingkan beda tekanan saringan, level tangki dan putaran dengan acuan.'));
  if(flags[2])causes.push(t('Check the power meter, fluid density, actual duty and mechanical drag.','Periksa meter daya, massa jenis fluida, titik operasi dan hambatan mekanis.'));
  if(flags[3]||flags[6])causes.push(t('Cavitation, hydraulic imbalance or misalignment can produce similar symptoms. Review suction pressure, NPSH at actual flow, distance from BEP and vibration spectrum.','Kavitasi, ketidakseimbangan hidraulis atau ketidakselarasan poros dapat menimbulkan gejala serupa. Tinjau tekanan isap, NPSH pada debit aktual, jarak dari BEP dan spektrum getaran.'));
  if(flags[4])causes.push(t('Check sensor accuracy, lubrication history, bearing load and cooling.','Periksa akurasi sensor, riwayat pelumasan, beban bantalan dan pendinginan.'));
  if(flags[5])causes.push(t('Refer leakage to the site team. Verify seal type, permitted leakage and flush conditions.','Laporkan kebocoran kepada tim fasilitas. Verifikasi tipe seal, batas kebocoran dan kondisi pembilasan.'));
  if(rows.length>=3&&rows.slice(-3).every(r=>r.v[0]!==null&&r.v[0]>0&&r.v[2]>0)){
    const a=rows.slice(-3).map(r=>r.v[2]/r.v[0]);
    if(a[2]>a[1]&&a[1]>a[0])causes.push(t('Specific energy rose over three readings. Verify equal total head, meter uncertainty and impeller wear before attributing degradation.','Energi per m³ naik selama tiga pengukuran. Pastikan head total setara, tinjau ketidakpastian alat dan keausan impeler sebelum menyimpulkan penurunan kinerja.'));
  }
  return {flags,causes,limits};
}
if(typeof module!=='undefined'){module.exports={parse,review,header};return}
const el=k=>document.getElementById(k), fmt=x=>x==null?'—':x.toLocaleString(id?'id-ID':'en-US',{maximumSignificantDigits:6});
const fieldNames=[['Asset / duty','Aset / kondisi kerja'],['Reference source','Sumber acuan'],...labels.slice(0,5),['Tolerance %','Toleransi %']];
const fields=fieldNames.map((_,i)=>{
 const l=document.createElement('label'),input=document.createElement('input');
 l.append(document.createElement('span'),input);el('ref').append(l);
 input.maxLength=i<2?120:16;if(i>=2)input.inputMode='decimal';return input;
});
let rows=[],active=false;
function invalidate(){active=false;el('report').hidden=true;el('error').textContent=''}
function lang(){
 document.documentElement.lang=id?'id':'en';
 document.querySelectorAll('[data-en]').forEach(e=>e.textContent=t(e.dataset.en,e.dataset.id));
 el('lang').textContent=t('Indonesia','English');
 fields.forEach((f,i)=>f.previousSibling.textContent=(i>=2&&i<=4?t('Expected ','Target '):i===5||i===6?t('Limit ','Batas '):'')+t(...fieldNames[i])+' '+(units[i-2]||''));
 if(active)run();
}
const name=i=>t(...labels[i])+' '+units[i];
function table(key,headers,data){
 const table=document.createElement('table');
 for(const [i,row] of [headers,...data].entries()){
   const tr=table.insertRow();for(const x of row){const c=document.createElement(i?'td':'th');c.textContent=x;tr.append(c)}
 }
 el(key).replaceChildren(table);
}
function chart(){
 const i=+el('metric').value, points=rows.filter(r=>r.v[i]!==null), ys=points.map(r=>r.v[i]);
 const start=Date.parse(points[0].time),end=Date.parse(points.at(-1).time),lo=Math.min(...ys),hi=Math.max(...ys);
 const xy=points.map(r=>[end===start?320:110+480*(Date.parse(r.time)-start)/(end-start),hi===lo?100:160-120*(r.v[i]-lo)/(hi-lo)]);
 el('plot').innerHTML='<svg viewBox="0 0 640 200" role="img" aria-label="'+name(i)+'"><path d="M100 22V172H610" fill="none" stroke="#8ba39e"/><text x="4" y="'+(hi===lo?100:45)+'">'+fmt(hi)+'</text>'+(hi===lo?'':'<text x="4" y="164">'+fmt(lo)+'</text>')+'<polyline fill="none" stroke="#08655d" stroke-width="2" points="'+xy.join(' ')+'"/>'+xy.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#173340"><title>'+points[j].time+' · '+fmt(ys[j])+'</title></circle>').join('')+'</svg>';
 el('summary').textContent=points[0].time+' → '+points.at(-1).time+' · n = '+points.length+(points.length>1?' · Δ '+fmt(ys.at(-1)-ys[0])+' '+units[i]:t(' · One reading only',' · Baru satu pengukuran'));
}
function values(){return fields.map(x=>x.value.trim())}
function run(){
 invalidate();
 try{
  rows=parse(el('log').value);
  const [asset,source,...ref]=values();
  if(!asset||ref.slice(0,5).some(Boolean)&&!source)throw Error(t('Enter an asset and a source for any limits.','Isi nama aset dan sumber untuk batas yang digunakan.'));
  const {flags,causes,limits}=review(rows,ref),last=rows.at(-1);
  el('latest').textContent=asset+' · '+last.time;
  table('compare',[t('Reading','Parameter'),t('Latest','Terakhir'),t('Reference','Acuan'),'Δ %',t('Check','Evaluasi')],labels.map((_,i)=>[name(i),fmt(last.v[i]),fmt(limits[i]),i<3&&flags[i]!=null?fmt((last.v[i]/limits[i]-1)*100):'—',flags[i]==null?t('Not checked','Belum dinilai'):flags[i]?t('Investigate','Periksa'):t('No flag','Tanpa indikasi')]));
  el('flags').replaceChildren();
  for(const c of causes){const a=document.createElement('article');a.textContent=c;el('flags').append(a)}
  table('history',['UTC',...labels.map((_,i)=>name(i))],rows.map(r=>[r.time,...r.v.map(fmt)]));
  el('metric').replaceChildren();
  for(let i=0;i<7;i++)if(rows.some(r=>r.v[i]!==null))el('metric').add(new Option(name(i),i));
  chart();el('report').hidden=false;active=true;
 }catch(e){el('error').textContent=e.message}
}
function download(text,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:ext==='csv'?'text/csv':'application/json'}));a.download='PumpOps-inspection.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
el('log').value=header+'\n';
el('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 invalidate();e.target.value='';
 try{
  if(f.size>600000)throw Error('≤ 600 kB');
  const text=await f.text();
  const project=f.name.toLowerCase().endsWith('.json')?JSON.parse(text):{log:text,fields:values()};
  if(!Array.isArray(project.fields)||project.fields.length!==fields.length||!project.fields.every((s,i)=>typeof s==='string'&&s.length<=fields[i].maxLength))throw Error('JSON');
  review(parse(project.log),project.fields.slice(2));
  fields.forEach((x,i)=>x.value=project.fields[i]);el('log').value=project.log;run();
 }catch(err){el('error').textContent=err.message}
};
el('log').oninput=el('ref').oninput=invalidate;
el('metric').onchange=chart;el('run').onclick=run;
el('template').onclick=()=>download(header+'\r\n','csv');
el('save').onclick=()=>{run();if(active)download(JSON.stringify({fields:values(),log:el('log').value}), 'json')};
el('csv').onclick=()=>download([header,...rows.map(r=>[r.time,...r.v].join(','))].join('\r\n'),'csv');
el('print').onclick=()=>window.print();el('lang').onclick=()=>{id=!id;lang()};
lang();
})();
