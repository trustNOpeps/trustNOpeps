'use strict';
let peaks=[];
function updatePeaks(){
 const input=$('rpm'), rpm=Number(input.value);
 const valid=input.validity.valid && rpm>0;
 peaks=[];
 if(spectrum?.dominant){
  const bins=spectrum.bins;
  peaks=bins.filter((b,i)=>i>0 && b.amplitude>bins[i-1].amplitude &&
    (!bins[i+1] || b.amplitude>=bins[i+1].amplitude) &&
    b.amplitude>=spectrum.dominant.amplitude*1e-6)
    .sort((a,b)=>b.amplitude-a.amplitude).slice(0,5)
    .map(b=>({...b,order:valid?b.frequency*60/rpm:null}));
 }
 $('peakTable').hidden=!peaks.length;
 table('peakRows',peaks.map(b=>[fmt(b.frequency),fmt(b.amplitude),fmt(b.order)]));
 $('orderNote').textContent=!input.validity.valid?tr("Masukkan 0,001 hingga 10.000.000 rpm."):
  !peaks.length?tr("Tidak ada puncak lokal yang dapat ditampilkan."):
  valid?'1× = '+fmt(rpm/60)+tr(" Hz. Orde = frekuensi / (rpm ÷ 60). Gunakan hanya untuk putaran stabil."):
  tr("Masukkan rpm untuk melihat orde putaran. Puncak spektrum saja tidak memastikan penyebab gangguan.");
}
const $=id=>document.getElementById(id),C=MachineCore;let data=C.demo(),source='Demo · synthetic machine signals',synthetic=true,result=null,spectrum=null,trends=[],channelRows=[],clock=null,units={1:'mm/s',2:'°C',3:'rpm'};
const fmt=n=>n===null||n===undefined?'—':n===Infinity?'∞':Math.abs(n)>=1e6||Math.abs(n)>0&&Math.abs(n)<.001?n.toExponential(3):Number(n.toPrecision(5)).toString();
let messageKey='';
function notify(s){messageKey=s;$('message').textContent=tr(s);}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function table(id,rows){const body=$(id);body.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);}}
function config(){return {rpm:$('rpm').value,channel:Number($('channel').value),units:{...units},threshold:Number($('threshold').value),baseline:$('baseline').value,mode:$('mode').value,rate:$('rate').value,timecol:Number($('timecol').value),timescale:Number($('timescale').value),window:$('window').value,detrend:$('detrend').value,size:$('size').value};}
function load(settings={}){const options=data.headers.map((h,i)=>new Option(h,i));$('timecol').replaceChildren(...options);const sensor=data.headers.map((h,i)=>({h,i})).filter(({i})=>data.rows.some(r=>C.numeric(r[i])));if(!sensor.length)throw Error('Tidak ada kanal numerik.');$('channel').replaceChildren(...sensor.map(c=>new Option(c.h,c.i)));$('channel').value=String(settings.channel??sensor.find(c=>/vibration/i.test(c.h))?.i??sensor.find(c=>!/time|timestamp|date/i.test(c.h))?.i??sensor[0].i);if(!$('channel').value)$('channel').value=String(sensor[0].i);for(const [k,v] of Object.entries({threshold:3.5,baseline:'all',mode:synthetic?'rate':'index',rate:synthetic?256:'',rpm:'',timecol:0,timescale:1,window:'hann',detrend:'yes',size:128,...settings})){if(['threshold','baseline','mode','rate','rpm','timecol','timescale','window','detrend','size'].includes(k))$(k).value=v;}
 $('unit').value=units[$('channel').value]??'';updateSummary();render();}
function chart(id,series,xlabel,ylabel,flags=[],reference=null){const svg=$(id);svg.replaceChildren();if(!series.length)return;const ns='http://www.w3.org/2000/svg';function el(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;svg.append(n);return n;}let xmin=series[0].x,xmax=series.at(-1).x,ymin=Infinity,ymax=-Infinity;for(const p of series){if(p.y!==null){ymin=Math.min(ymin,p.y);ymax=Math.max(ymax,p.y);}}if(!Number.isFinite(ymin))return;if(ymin===ymax){let d=Math.max(1,Math.abs(ymin)*.1);ymin-=d;ymax+=d;}else{let d=(ymax-ymin)*.06;ymin-=d;ymax+=d;}const X=x=>85+(x-xmin)/(xmax-xmin||1)*895,Y=y=>245-(y-ymin)/(ymax-ymin)*220;el('rect',{width:1000,height:290,fill:'#181d19'});for(let i=0;i<5;i++){let y=ymin+(ymax-ymin)*i/4;el('line',{x1:85,x2:980,y1:Y(y),y2:Y(y),stroke:'#303a32'});el('text',{x:78,y:Y(y)+4,fill:'#a3afa6','font-size':12,'text-anchor':'end'},fmt(y));}for(let i=0;i<(xmin===xmax?1:6);i++){let x=xmin+(xmax-xmin)*i/5;el('text',{x:X(x),y:266,fill:'#a3afa6','font-size':12,'text-anchor':i===5?'end':'middle'},fmt(x));}el('text',{x:530,y:286,fill:'#a3afa6','font-size':12,'text-anchor':'middle'},xlabel);el('text',{x:90,y:15,fill:'#a3afa6','font-size':12},ylabel);if(reference!==null)el('line',{x1:85,x2:980,y1:Y(reference),y2:Y(reference),stroke:'#819a6b','stroke-dasharray':'5 5'});
 const step=Math.max(1,Math.ceil(series.length/1200));let path='',pen=false;for(let i=0;i<series.length;i+=step){const chunk=series.slice(i,i+step);if(chunk.some(p=>p.y===null)){for(const p of chunk){if(p.y===null){pen=false;continue;}path+=(pen?'L':'M')+X(p.x).toFixed(2)+','+Y(p.y).toFixed(2)+'l0 .01 ';pen=true;}continue;}let a=chunk[0],b=a;for(const p of chunk){if(p.y<a.y)a=p;if(p.y>b.y)b=p;}const keep=a.x<=b.x?[a,b]:[b,a];for(const p of keep){path+=(pen?'L':'M')+X(p.x).toFixed(2)+','+Y(p.y).toFixed(2)+' ';pen=true;}}if(series.length===1)el('circle',{cx:X(xmin),cy:Y(series[0].y),r:4,fill:'#c1ef81'});el('path',{d:path,fill:'none',stroke:'#c1ef81','stroke-width':1.7,'stroke-linecap':'round'});for(const p of flags.filter((_,i)=>i%Math.max(1,Math.ceil(flags.length/800))===0))el('circle',{cx:X(p.x),cy:Y(p.y),r:3.4,fill:'#ffb16b'});}
function render(){notify('');result=null;spectrum=null;trends=[];clock=null;const p=config(),values=data.rows.map(r=>r[p.channel]),unit=units[p.channel]||data.headers[p.channel];$('rate').disabled=p.mode!=='rate';$('timecol').disabled=p.mode!=='time';$('timescale').disabled=p.mode!=='time';$('samplingnote').textContent='';$('fftstatus').textContent='';$('trendnote').textContent='';for(const id of ['chart','spectrum','trendchart','eventRows','trendrows'])$(id).replaceChildren();
for(const id of ['count','rms','acRms','flags','mean','peak','p2p','crest','dominant','amp','grid','resolution'])$(id).textContent='—';
for(const id of ['quality','flagRate','range','xaxis','eventNote','qualityDetail','insightTitle'])$(id).textContent='';
for(const id of ['export','csv','spectrumcsv','trendcsv','png','fftpng','print'])$(id).disabled=true;
try{clock=C.sampling(data.rows,p.mode,p.rate,p.timecol,p.timescale);if(p.mode==='time'&&p.timecol===p.channel)throw Error('Pilih kanal sensor selain kolom waktu.');$('samplingnote').textContent=clock.fs?'Sampling '+fmt(clock.fs)+' Hz · '+tr(clock.kind)+(clock.jitter!==undefined?tr(" · max interval deviation ")+fmt(clock.jitter*100)+'%':''):tr("Record order only. Set sampling rate or timestamp to enable FFT.");}catch(e){clock=null;$('samplingnote').textContent=tr(e.message);}
const axis=i=>clock?.times?clock.times[i]:clock?.fs?i/clock.fs:i+1,xlabel=clock?.fs?tr("Elapsed time (s)"):tr("Record (1-based)");
channelRows=data.headers.map((name,col)=>{if(p.mode==='time'&&col===p.timecol)return null;const a=data.rows.map(r=>r[col]).filter(C.numeric).map(Number);return a.length?{name,unit:units[col]||name,count:a.length,missing:data.rows.length-a.length,...C.metrics(a)}:null;}).filter(Boolean);
table('channels',channelRows.map(r=>[r.name+' / '+r.unit,r.count,fmt(r.mean),fmt(r.rms),fmt(r.acRms),fmt(r.peak),r.missing]));
try{result=C.analyze(values,p.threshold,p.baseline==='first'?Math.floor(data.rows.length*.25):0);for(const [id,v] of Object.entries({count:result.points.length,rms:result.rms,acRms:result.acRms,flags:result.flags.length,mean:result.mean,peak:result.peak,p2p:result.peakToPeak,crest:result.acCrest}))$(id).textContent=fmt(v);$('quality').textContent=result.missing+tr(" excluded");$('flagRate').textContent=fmt(100*result.flags.length/result.points.length)+'% valid';$('range').textContent='MIN '+fmt(result.min)+' / MAX '+fmt(result.max)+' · '+unit;$('xaxis').textContent=xlabel;$('insightTitle').textContent=result.flags.length?tr("Review detected deviations."):tr("No flagged deviations.");$('qualityDetail').textContent='Median '+fmt(result.center)+' · MAD '+fmt(result.mad)+tr(" · baseline ")+result.referenceCount+tr(" valid. Missing ")+result.missing+'.';$('eventNote').textContent=tr("Record index excludes CSV header and blank records. First 200 shown; CSV includes all.");table('eventRows',result.flags.slice(0,200).map(r=>[r.i+1,fmt(r.v),fmt(r.score)]));chart('chart',values.map((v,i)=>({x:axis(i),y:C.numeric(v)?Number(v):null})),xlabel,unit,result.flags.map(r=>({x:axis(r.i),y:r.v})),result.center);for(const id of ['export','csv','png','print'])$(id).disabled=false;}catch(e){notify(e.message);}
try{if(!clock?.fs)throw Error('Set valid sampling rate or timestamps.');if(result===null)throw Error('Selected channel / baseline invalid.');spectrum=C.fft(values,clock.fs,p.window,p.detrend==='yes');$('fftstatus').textContent='N='+spectrum.n+' · NFFT='+spectrum.N+tr(" · coherent gain ")+fmt(spectrum.coherentGain)+' · '+$('window').selectedOptions[0].text+' · '+(p.detrend==='yes'?tr("mean removed"):tr("DC retained"));$('dominant').textContent=fmt(spectrum.dominant?.frequency);$('amp').textContent=fmt(spectrum.dominant?.amplitude);$('grid').textContent=fmt(spectrum.grid);$('resolution').textContent=fmt(spectrum.resolution);chart('spectrum',spectrum.bins.map(b=>({x:b.frequency,y:b.amplitude})),tr("Frequency (Hz)"),unit+tr(" peak"));$('spectrumcsv').disabled=false;$('fftpng').disabled=false;}catch(e){$('fftstatus').textContent=tr(e.message);}
updatePeaks();
try{trends=C.trend(values,Number(p.size));$('trendnote').textContent=trends.length+tr(" non-overlap windows · missing values excluded, final partial window retained.");table('trendrows',trends.slice(0,200).map(w=>[(w.start+1)+'–'+(w.end+1),w.count,w.missing,fmt(w.rms),fmt(w.acRms)]));chart('trendchart',trends.map(w=>({x:axis(w.start),y:w.rms})),xlabel+tr(" / window start"),unit+' RMS');$('trendcsv').disabled=false;}catch(e){$('trendnote').textContent=tr(e.message);}
}
$('rpm').onchange=updatePeaks;
function setData(d,name,isDemo,settings){if(!d.rows.some(r=>r.some(C.numeric)))throw Error('CSV tidak memiliki nilai numerik.');data=d;source=name;synthetic=isDemo;units=settings?.units??(isDemo?{1:'mm/s',2:'°C',3:'rpm'}:{});load(settings);}
$('channel').onchange=()=>{$('unit').value=units[$('channel').value]??'';render();};$('unit').onchange=()=>{units[$('channel').value]=$('unit').value.trim().slice(0,40);render();};for(const id of ['threshold','baseline','mode','rate','timecol','timescale','window','detrend','size'])$(id).onchange=render;
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>5*1024*1024)throw Error('File maksimal 5 MiB.');setData(C.parseCSV(await f.text()),f.name,false);}catch(err){notify(err instanceof SyntaxError?'Backup tidak valid.':err.message);}finally{e.target.value='';}};
$('demo').onclick=()=>setData(C.demo(),'Demo · synthetic machine signals',true);
$('sample').onclick=()=>download('machinescope-demo-synthetic.csv',C.rawCSV(C.demo()),'text/csv');
const json=(v)=>JSON.stringify(v,(k,x)=>x===Infinity?'Infinity':x,2);
function report(){const p=config();return {application:'MachineScope 2.1',language,peaks,source,synthetic,config:p,channel:data.headers[p.channel],sampling:clock?{...clock,times:undefined}:null,metrics:result?{...result,points:undefined,flags:undefined}:null,anomalies:result?.flags.map(x=>({record:x.i+1,value:x.v,score:x.score})),spectrum:spectrum?{...spectrum,bins:undefined}:null,trend:trends,channels:channelRows,limitations:tr("Statistical indications only; not trained AI, fault diagnosis, severity rating or safety certification.")};}
$('export').onclick=()=>download('machinescope-report.json',json(report()),'application/json');
$('csv').onclick=()=>{if(result)download('machinescope-anomalies.csv',C.csv([['record','value','modified_z'],...result.flags.map(x=>[x.i+1,x.v,x.score===Infinity?'Infinity':x.score])]),'text/csv');};
$('spectrumcsv').onclick=()=>{if(spectrum)download('machinescope-spectrum.csv',C.csv([['frequency_Hz','peak_amplitude_input_unit'],...spectrum.bins.map(b=>[b.frequency,b.amplitude])]),'text/csv');};
$('trendcsv').onclick=()=>download('machinescope-trend.csv',C.csv([['start_record','end_record','valid','missing','RMS','AC_RMS'],...trends.map(w=>[w.start+1,w.end+1,w.count,w.missing,w.rms,w.acRms])]),'text/csv');
$('metricscsv').onclick=()=>download('machinescope-channels.csv',C.csv([['channel','unit','valid','missing','mean','RMS','AC_RMS','peak','peak_to_peak','crest_AC'],...channelRows.map(r=>[r.name,r.unit,r.count,r.missing,r.mean,r.rms,r.acRms,r.peak,r.peakToPeak,r.acCrest])]),'text/csv');
$('backup').onclick=()=>download('machinescope-project.json',JSON.stringify({schemaVersion:2,source,synthetic,data,config:config()}),'application/json');
$('restore').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>36*1024*1024)throw Error('Backup maksimal 36 MiB.');const b=JSON.parse(await f.text()),p=b.config;if(b.schemaVersion!==2||typeof b.source!=='string'||b.source.length>255||!b.data||!p||!Array.isArray(b.data.headers)||!Array.isArray(b.data.rows)||b.data.rows.length>50000||b.data.headers.length>32||!b.data.headers.every(h=>typeof h==='string')||!b.data.rows.every(r=>Array.isArray(r)&&r.every(x=>typeof x==='string')))throw Error('Backup tidak valid.');const d=C.validateData(b.data);if(Array.isArray(p.units)||!d.rows.some(row=>C.numeric(row[p.channel]))||typeof b.synthetic!=='boolean'||(p.rpm!==undefined&&(typeof p.rpm!=='string'||p.rpm.length>64))||!Number.isInteger(p.channel)||p.channel<0||p.channel>=d.headers.length||![2.5,3.5,5].includes(p.threshold)||!['all','first'].includes(p.baseline)||!['index','rate','time'].includes(p.mode)||!['hann','rect'].includes(p.window)||!['yes','no'].includes(p.detrend)||!Number.isInteger(p.timecol)||p.timecol<0||p.timecol>=d.headers.length||![1,.001,.000001].includes(p.timescale)||typeof p.rate!=='string'||p.rate.length>64||typeof p.size!=='string'||p.size.length>64||!p.units||typeof p.units!=='object')throw Error('Konfigurasi backup tidak valid.');const safeUnits={};for(const [k,v] of Object.entries(p.units)){if(!/^\d+$/.test(k)||Number(k)>=d.headers.length||typeof v!=='string'||v.length>40)throw Error('Unit backup tidak valid.');safeUnits[k]=v;}setData(d,b.source,b.synthetic===true,{...p,units:safeUnits});}catch(err){notify(err instanceof SyntaxError?'Backup tidak valid.':err.message);}finally{e.target.value='';}};
function png(id,name){const svg=$(id),xml=new XMLSerializer().serializeToString(svg),url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'})),img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=2000;canvas.height=580;canvas.getContext('2d').drawImage(img,0,0,2000,580);canvas.toBlob(b=>{if(b)download(name,b,'image/png');else notify("PNG gagal.");});URL.revokeObjectURL(url);};img.onerror=()=>{URL.revokeObjectURL(url);notify("PNG gagal.");};img.src=url;}
$('png').onclick=()=>png('chart','machinescope-signal.png');$('fftpng').onclick=()=>png('spectrum','machinescope-spectrum.png');
$('print').onclick=()=>{const sheet=$('printsheet');sheet.replaceChildren();const h=document.createElement('h1');h.textContent=tr("MachineScope / Analysis report");sheet.append(h);const pre=document.createElement('pre');const r=report();pre.textContent=[displaySource(),r.synthetic?tr("SYNTHETIC"):tr("USER DATA"),r.channel+' ('+(r.config.units[r.config.channel]||tr("unit unspecified"))+')',tr("Valid / excluded: ")+$('count').textContent+' / '+r.metrics.missing,tr("Sampling: ")+(r.sampling?.fs??tr("unknown"))+' Hz','RMS: '+fmt(r.metrics?.rms),tr("AC RMS: ")+fmt(r.metrics?.acRms),tr("Mean: ")+fmt(r.metrics?.mean),tr("Peak: ")+fmt(r.metrics?.peak),tr("Crest AC: ")+fmt(r.metrics?.acCrest),tr("Flag count: ")+(r.anomalies?.length??'—'),tr("Dominant: ")+fmt(r.spectrum?.dominant?.frequency)+' Hz',tr("Baseline: ")+$('baseline').selectedOptions[0].text+tr(" / threshold ")+r.config.threshold,tr("Window: ")+$('window').selectedOptions[0].text+tr(" / remove mean ")+(r.config.detrend==='yes'?tr('Yes'):tr('No')),tr("Shaft rpm: ")+(r.config.rpm||'—'),...peaks.map(b=>fmt(b.frequency)+' Hz | '+fmt(b.amplitude)+tr(" peak | order ")+fmt(b.order)),tr("Trend windows: ")+r.trend.length,r.limitations].join('\n');sheet.append(pre);for(const id of ['chart','spectrum','trendchart'])if($(id).childNodes.length)sheet.append($(id).cloneNode(true));sheet.hidden=false;try{window.print();}finally{sheet.hidden=true;sheet.replaceChildren();}};

// Translate only fixed interface nodes captured before loading any sensor data.
const dictionary={
 "MachineScope — Condition Analysis Workbench": [
  "MachineScope — Analisis Kondisi Mesin",
  "MachineScope — Condition Analysis Workbench"
 ],
 "WORKSPACE": [
  "RUANG KERJA",
  "WORKSPACE"
 ],
 "01 / Overview": [
  "01 / Ringkasan",
  "01 / Overview"
 ],
 "02 / Signals": [
  "02 / Sinyal",
  "02 / Signals"
 ],
 "03 / Spectrum": [
  "03 / Spektrum",
  "03 / Spectrum"
 ],
 "04 / Trends": [
  "04 / Tren",
  "04 / Trends"
 ],
 "05 / Anomalies": [
  "05 / Anomali",
  "05 / Anomalies"
 ],
 "06 / Method & exports": [
  "06 / Metode & ekspor",
  "06 / Method & exports"
 ],
 "Browser-local processing": [
  "Diproses di browser",
  "Browser-local processing"
 ],
 "No account. No sensor upload.": [
  "Tanpa akun atau unggahan data sensor.",
  "No account. No sensor upload."
 ],
 "Portfolio ↗": [
  "Portofolio ↗",
  "Portfolio ↗"
 ],
 "WORKSPACE /": [
  "RUANG KERJA /",
  "WORKSPACE /"
 ],
 "CONDITION ANALYSIS": [
  "ANALISIS KONDISI",
  "CONDITION ANALYSIS"
 ],
 "● LOCAL ANALYSIS": [
  "● ANALISIS LOKAL",
  "● LOCAL ANALYSIS"
 ],
 "MACHINE INTELLIGENCE / LAB 001 · V2.1": [
  "KECERDASAN MESIN / LAB 001 · V2.1",
  "MACHINE INTELLIGENCE / LAB 001 · V2.1"
 ],
 "Listen to your machine.": [
  "Dengarkan mesin Anda.",
  "Listen to your machine."
 ],
 "Periksa sinyal mesin, tren RMS, dan puncak frekuensi langsung di browser. Data tetap di perangkat Anda.": [
  "Periksa sinyal mesin, tren RMS, dan puncak frekuensi langsung di browser. Data tetap di perangkat Anda.",
  "Inspect machine signals, RMS trends and spectral peaks in your browser. Your data stays on your device."
 ],
 "↓ Laporan JSON": [
  "↓ Laporan JSON",
  "↓ JSON report"
 ],
 "Muat demo": [
  "Muat demo",
  "Load demo"
 ],
 "↑ Impor CSV": [
  "↑ Impor CSV",
  "↑ Import CSV"
 ],
 "Panduan impor CSV dan analisis": [
  "Panduan impor CSV dan analisis",
  "How to import and analyze CSV data"
 ],
 "Gunakan CSV UTF-8 dengan pemisah koma, desimal titik, dan header unik. Maksimal 5 MiB, 50.000 baris, dan 32 kolom. Unduh contoh di": [
  "Gunakan CSV UTF-8 dengan pemisah koma, desimal titik, dan header unik. Maksimal 5 MiB, 50.000 baris, dan 32 kolom. Unduh contoh di",
  "Use a UTF-8 CSV with commas between fields, decimal points and unique column names. Limits are 5 MiB, 50,000 rows and 32 columns. Download a sample from"
 ],
 "Method & exports": [
  "Metode & ekspor",
  "Method & exports"
 ],
 "Pilih kanal sensor dan satuannya. Untuk FFT, masukkan laju sampling yang diketahui atau pilih kolom waktu numerik beserta satuannya. Jangan menebak laju sampling.": [
  "Pilih kanal sensor dan satuannya. Untuk FFT, masukkan laju sampling yang diketahui atau pilih kolom waktu numerik beserta satuannya. Jangan menebak laju sampling.",
  "Choose a sensor channel and its unit. For the FFT, enter the known sampling rate or select a numeric timestamp column and its unit. Never guess the rate."
 ],
 "Periksa sampel yang hilang sebelum menafsirkan spektrum. Gunakan RPM stabil untuk membandingkan frekuensi dengan putaran poros.": [
  "Periksa sampel yang hilang sebelum menafsirkan spektrum. Gunakan RPM stabil untuk membandingkan frekuensi dengan putaran poros.",
  "Check for missing samples before interpreting the spectrum. Use a steady shaft speed to compare frequencies with rotational speed."
 ],
 "Simpan backup JSON sebelum mengganti data atau menutup halaman. Backup berisi data mentah.": [
  "Simpan cadangan JSON sebelum mengganti data atau menutup halaman. Cadangan memuat data mentah.",
  "Save a JSON backup before replacing data or closing the page. The backup includes raw readings."
 ],
 "SAMPEL VALID": [
  "SAMPEL VALID",
  "VALID SAMPLES"
 ],
 "RMS TOTAL": [
  "RMS TOTAL",
  "TOTAL RMS"
 ],
 "Termasuk DC · satuan input": [
  "Termasuk DC · satuan input",
  "Includes DC · input unit"
 ],
 "RMS AC": [
  "RMS AC",
  "AC RMS"
 ],
 "Setelah pengurangan mean": [
  "Setelah dikurangi rata-rata",
  "After removing the mean"
 ],
 "INDIKASI ANOMALI": [
  "INDIKASI ANOMALI",
  "FLAGGED SAMPLES"
 ],
 "01 / SIGNAL EXPLORER": [
  "01 / EKSPLORASI SINYAL",
  "01 / SIGNAL EXPLORER"
 ],
 "Configure & inspect.": [
  "Atur dan periksa sinyal.",
  "Configure & inspect."
 ],
 "Sinyal": [
  "Sinyal",
  "Signal"
 ],
 "Deviasi": [
  "Deviasi",
  "Deviation"
 ],
 "Kanal sensor": [
  "Kanal sensor",
  "Sensor channel"
 ],
 "Satuan input": [
  "Satuan input",
  "Input unit"
 ],
 "Ambang robust": [
  "Ambang robust",
  "Outlier threshold"
 ],
 "Baseline": [
  "Acuan",
  "Baseline"
 ],
 "Seluruh data": [
  "Seluruh data",
  "Entire dataset"
 ],
 "25% awal": [
  "25% awal",
  "First 25%"
 ],
 "Sumbu waktu / sampling": [
  "Sumbu waktu / sampling",
  "Time axis / sampling"
 ],
 "Urutan data (FFT off)": [
  "Urutan data (FFT off)",
  "Record order (FFT off)"
 ],
 "Sampling rate diketahui": [
  "Laju sampling diketahui",
  "Known sampling rate"
 ],
 "Kolom timestamp numerik": [
  "Kolom waktu numerik",
  "Numeric timestamp column"
 ],
 "Sampling rate (Hz)": [
  "Laju sampling (Hz)",
  "Sampling rate (Hz)"
 ],
 "Kolom waktu": [
  "Kolom waktu",
  "Time column"
 ],
 "Unit timestamp": [
  "Satuan waktu",
  "Timestamp unit"
 ],
 "seconds": [
  "detik",
  "seconds"
 ],
 "milliseconds": [
  "milidetik",
  "milliseconds"
 ],
 "microseconds": [
  "mikrodetik",
  "microseconds"
 ],
 "MEAN": [
  "RATA-RATA",
  "MEAN"
 ],
 "ABS PEAK": [
  "PUNCAK ABSOLUT",
  "ABS PEAK"
 ],
 "PEAK TO PEAK": [
  "PUNCAK KE PUNCAK",
  "PEAK TO PEAK"
 ],
 "CREST (AC)": [
  "FAKTOR PUNCAK AC",
  "CREST (AC)"
 ],
 "Channel comparison · values in each channel's own units": [
  "Perbandingan kanal dalam satuan masing-masing",
  "Channel comparison · values in each channel's own units"
 ],
 "CHANNEL": [
  "KANAL",
  "CHANNEL"
 ],
 "AC RMS": [
  "RMS AC",
  "AC RMS"
 ],
 "PEAK": [
  "PUNCAK",
  "PEAK"
 ],
 "MISSING": [
  "HILANG",
  "MISSING"
 ],
 "02 / FREQUENCY DOMAIN": [
  "02 / DOMAIN FREKUENSI",
  "02 / FREQUENCY DOMAIN"
 ],
 "Single-sided amplitude spectrum.": [
  "Spektrum amplitudo satu sisi.",
  "Single-sided amplitude spectrum."
 ],
 "Window": [
  "Fungsi jendela",
  "Window"
 ],
 "Hann (periodic)": [
  "Hann (periodik)",
  "Hann (periodic)"
 ],
 "Rectangular": [
  "Persegi panjang",
  "Rectangular"
 ],
 "DC treatment": [
  "Komponen DC",
  "DC treatment"
 ],
 "Remove mean": [
  "Kurangi rata-rata",
  "Remove mean"
 ],
 "Retain DC": [
  "Pertahankan DC",
  "Retain DC"
 ],
 "DOMINANT NON-DC": [
  "DOMINAN NON-DC",
  "DOMINANT NON-DC"
 ],
 "Hz · peak bin": [
  "Hz · bin puncak",
  "Hz · peak bin"
 ],
 "AMPLITUDE": [
  "AMPLITUDO",
  "AMPLITUDE"
 ],
 "Input unit · peak": [
  "Satuan masukan · puncak",
  "Input unit · peak"
 ],
 "BIN GRID": [
  "JARAK BIN",
  "BIN GRID"
 ],
 "RECORD SPACING": [
  "JARAK FREKUENSI",
  "RECORD SPACING"
 ],
 "Putaran poros (rpm, opsional)": [
  "Putaran poros (rpm, opsional)",
  "Shaft speed (rpm, optional)"
 ],
 "Puncak lokal non-DC · hingga 5 terbesar": [
  "Puncak lokal non-DC · hingga 5 terbesar",
  "Local non-DC peaks · up to five largest"
 ],
 "ORDER (×)": [
  "ORDE (×)",
  "ORDER (×)"
 ],
 "FFT requires uniform, complete samples. Zero-padding refines the displayed grid, not physical resolving power. Window leakage and aliasing remain possible; no automatic fault labels.": [
  "FFT memerlukan sampel lengkap dengan interval seragam. Penambahan nol memperkecil jarak bin pada grafik tanpa meningkatkan daya pisah frekuensi. Kebocoran spektrum dan aliasing tetap mungkin terjadi. Gangguan tidak diklasifikasikan otomatis.",
  "FFT requires uniform, complete samples. Zero-padding refines the displayed grid, not physical resolving power. Window leakage and aliasing remain possible; no automatic fault labels."
 ],
 "03 / TREND REVIEW": [
  "03 / TINJAUAN TREN",
  "03 / TREND REVIEW"
 ],
 "Windowed RMS.": [
  "RMS per jendela.",
  "Windowed RMS."
 ],
 "Non-overlap window (samples)": [
  "Ukuran jendela tanpa tumpang tindih (sampel)",
  "Non-overlap window (samples)"
 ],
 "RECORD RANGE": [
  "RENTANG BARIS",
  "RECORD RANGE"
 ],
 "04 / ANOMALY REGISTER": [
  "04 / DAFTAR ANOMALI",
  "04 / ANOMALY REGISTER"
 ],
 "Potential outliers.": [
  "Dugaan pencilan.",
  "Potential outliers."
 ],
 "RECORD": [
  "BARIS",
  "RECORD"
 ],
 "VALUE": [
  "NILAI",
  "VALUE"
 ],
 "SCORE": [
  "SKOR",
  "SCORE"
 ],
 "ANALYST NOTE": [
  "CATATAN ANALIS",
  "ANALYST NOTE"
 ],
 "Indikasi statistik bukan kondisi aman, diagnosis bearing, atau prediksi sisa umur. Verifikasi beban, sensor, kalibrasi dan konteks operasi.": [
  "Indikasi statistik tidak memastikan keamanan mesin, mendiagnosis kerusakan bantalan, atau memprediksi sisa umur pakai. Periksa beban, sensor, kalibrasi, dan kondisi operasi.",
  "Statistical flags cannot establish safe operation, diagnose bearing faults or predict remaining life. Check the load, sensor, calibration and operating conditions."
 ],
 "05 / METHOD & EXPORT": [
  "05 / METODE & EKSPOR",
  "05 / METHOD & EXPORT"
 ],
 "Transparan sejak awal.": [
  "Transparan sejak awal.",
  "How the analysis works."
 ],
 "RMS total = √mean(x²); RMS AC = √mean((x−mean)²); crest AC = peak AC / RMS AC, undefined pada RMS nol. Modified z = 0.67448975 × |x−median| / MAD; MAD nol memberi skor tak hingga untuk deviasi. Baseline hanya sah jika mewakili kondisi normal.": [
  "RMS total = √rata-rata(x²). RMS AC = √rata-rata((x−rata-rata)²). Faktor puncak AC = puncak AC / RMS AC dan tidak terdefinisi jika RMS AC nol. Skor z termodifikasi = 0,67448975 × |x−median| / MAD. Jika MAD nol, nilai yang berbeda dari median mendapat skor tak hingga. Acuan harus mewakili kondisi normal.",
  "Total RMS = √mean(x²). AC RMS = √mean((x−mean)²). AC crest factor = AC peak / AC RMS, undefined at zero AC RMS. Modified z = 0.67448975 × abs(x−median) / MAD. When MAD is zero, deviations receive an infinite score. The baseline should represent normal operation."
 ],
 "FFT radix-2, zero-padding ke pangkat dua berikutnya, normalisasi jumlah bobot window, faktor dua pada bin selain DC/Nyquist. Timestamp numerik harus meningkat, interval deviasi maksimum 1% dari rata-rata; tidak ada resampling. Data tidak dikonversi satuan.": [
  "FFT radix-2 menambahkan nol hingga panjang data mencapai pangkat dua berikutnya. Amplitudo dinormalisasi dengan jumlah bobot jendela dan digandakan kecuali pada DC dan Nyquist. Waktu harus meningkat dengan deviasi interval maksimal 1% dari rata-rata. Tidak ada pengambilan sampel ulang atau konversi satuan.",
  "The radix-2 FFT pads to the next power of two, normalizes by the sum of window weights and doubles all bins except DC and Nyquist. Numeric timestamps must increase with intervals within 1% of the mean. No resampling or unit conversion is applied."
 ],
 "NIST outlier detection ↗": [
  "Deteksi pencilan NIST ↗",
  "NIST outlier detection ↗"
 ],
 "SciPy signal processing ↗": [
  "Pengolahan sinyal SciPy ↗",
  "SciPy signal processing ↗"
 ],
 "CWRU bearing data reference ↗": [
  "Referensi data bantalan CWRU ↗",
  "CWRU bearing data reference ↗"
 ],
 "Demo sintetis: fs 256 Hz, vibration 32 Hz (2 mm/s peak) + 64 Hz (0.5 mm/s peak), tiga spike buatan. Data CWRU tidak dibundel; periksa hak penggunaan dan metadata sebelum mengimpor data sendiri.": [
  "Demo sintetis pada 256 Hz memuat getaran 32 Hz (puncak 2 mm/s), 64 Hz (puncak 0,5 mm/s), dan tiga lonjakan buatan. Data CWRU tidak disertakan. Periksa izin penggunaan dan metadata sebelum mengimpor data.",
  "Synthetic demo at 256 Hz with 32 Hz vibration (2 mm/s peak), 64 Hz vibration (0.5 mm/s peak) and three injected spikes. CWRU data is not included. Check usage rights and metadata before importing your data."
 ],
 "Data & documents": [
  "Data & dokumen",
  "Data & documents"
 ],
 "↓ Demo CSV": [
  "↓ CSV demo",
  "↓ Demo CSV"
 ],
 "↓ Channel metrics CSV": [
  "↓ CSV metrik kanal",
  "↓ Channel metrics CSV"
 ],
 "↓ Signal PNG": [
  "↓ PNG sinyal",
  "↓ Signal PNG"
 ],
 "↓ Spectrum PNG": [
  "↓ PNG spektrum",
  "↓ Spectrum PNG"
 ],
 "Print / PDF report": [
  "Cetak / laporan PDF",
  "Print / PDF report"
 ],
 "↓ Project backup JSON": [
  "↓ Cadangan proyek JSON",
  "↓ Project backup JSON"
 ],
 "↑ Restore project": [
  "↑ Pulihkan proyek",
  "↑ Restore project"
 ],
 "Data hanya di memori. Backup JSON berisi seluruh data dan konfigurasi; simpan sebelum menutup halaman. Laporan JSON berisi statistik dan anomali, termasuk identitas sumber dan nilai anomali. Jangan bagikan data sensitif tanpa izin.": [
  "Data hanya tersimpan di memori. Simpan cadangan JSON sebelum menutup halaman agar seluruh data dan pengaturan dapat dipulihkan. Laporan JSON menyertakan statistik, nama sumber, dan nilai anomali. Jangan bagikan data sensitif tanpa izin.",
  "Data is held in memory. Save a JSON backup before closing the page to retain all readings and settings. JSON reports include statistics, source information and flagged values. Do not share sensitive data without permission."
 ],
 "Condition Analysis": [
  "Analisis Kondisi",
  "Condition Analysis"
 ],
 "ENGINEERED FOR CURIOSITY. BUILT FOR CLARITY.": [
  "DIRANCANG UNTUK EKSPLORASI DAN KEJELASAN.",
  "ENGINEERED FOR CURIOSITY. BUILT FOR CLARITY."
 ],
 "Use 1–32 named columns, each up to 120 characters.": [
  "Gunakan 1–32 kolom bernama, maksimal 120 karakter per nama.",
  "Use 1–32 named columns, each up to 120 characters."
 ],
 "Column names must be unique.": [
  "Nama kolom harus unik.",
  "Column names must be unique."
 ],
 "Use 1–50,000 records.": [
  "Gunakan 1–50.000 baris data.",
  "Use 1–50,000 records."
 ],
 "Every row must contain one text field per column without NUL characters.": [
  "Setiap baris harus memiliki satu nilai teks per kolom tanpa karakter NUL.",
  "Every row must contain one text field per column without NUL characters."
 ],
 "CSV maksimal 5 MiB.": [
  "CSV maksimal 5 MiB.",
  "CSV files must be at most 5 MiB."
 ],
 "Maximum 32 columns.": [
  "Maksimal 32 kolom.",
  "Maximum 32 columns."
 ],
 "Maksimal 50.000 baris.": [
  "Maksimal 50.000 baris.",
  "Maximum 50,000 rows."
 ],
 "Karakter setelah kutip penutup tidak valid.": [
  "Karakter setelah kutip penutup tidak valid.",
  "Invalid character after the closing quote."
 ],
 "Kutip CSV tidak valid.": [
  "Kutip CSV tidak valid.",
  "Invalid CSV quotation mark."
 ],
 "Kutip CSV tidak ditutup.": [
  "Kutip CSV tidak ditutup.",
  "Unclosed CSV quotation mark."
 ],
 "Metrics require finite numeric samples within ±1e100.": [
  "Nilai sampel harus berupa angka hingga ±1e100.",
  "Metrics require finite numeric samples within ±1e100."
 ],
 "Invalid baseline length.": [
  "Panjang acuan tidak valid.",
  "Invalid baseline length."
 ],
 "Ambang harus positif.": [
  "Ambang harus positif.",
  "Threshold must be positive."
 ],
 "Perlu minimal 5 nilai numerik valid.": [
  "Perlu minimal 5 nilai numerik valid.",
  "At least 5 valid numeric values are required."
 ],
 "Baseline perlu minimal 5 nilai numerik valid.": [
  "Baseline perlu minimal 5 nilai numerik valid.",
  "The baseline requires at least 5 valid numeric values."
 ],
 "Sampling rate harus 0.000001–10.000.000 Hz.": [
  "Sampling rate harus 0.000001–10.000.000 Hz.",
  "Sampling rate must be between 0.000001 and 10,000,000 Hz."
 ],
 "Mapping waktu tidak valid.": [
  "Mapping waktu tidak valid.",
  "Invalid time mapping."
 ],
 "Timestamp kosong/invalid; FFT tidak tersedia.": [
  "Timestamp kosong/invalid; FFT tidak tersedia.",
  "Missing or invalid timestamp. FFT unavailable."
 ],
 "Timestamp harus meningkat dan rate dalam batas.": [
  "Timestamp harus meningkat dan rate dalam batas.",
  "Timestamps must increase and the rate must be within range."
 ],
 "Timestamp harus meningkat tanpa duplikasi.": [
  "Timestamp harus meningkat tanpa duplikasi.",
  "Timestamps must increase without duplicates."
 ],
 "Sampling tidak seragam (>1% deviasi interval); FFT ditolak, tidak ada interpolasi.": [
  "Sampling tidak seragam (>1% deviasi interval); FFT ditolak, tidak ada interpolasi.",
  "Nonuniform sampling (interval deviation over 1%). FFT withheld without interpolation."
 ],
 "FFT perlu ≥8 sampel berurutan valid dan sampling rate.": [
  "FFT perlu ≥8 sampel berurutan valid dan sampling rate.",
  "FFT requires at least 8 consecutive valid samples and a sampling rate."
 ],
 "Window tidak dikenal.": [
  "Window tidak dikenal.",
  "Unknown window function."
 ],
 "Window tren 5–50.000 sampel.": [
  "Window tren 5–50.000 sampel.",
  "Use 5–50,000 samples per trend window."
 ],
 "Maksimal 2.000 window; naikkan ukuran.": [
  "Maksimal 2.000 window; naikkan ukuran.",
  "Maximum 2,000 windows. Increase the window size."
 ],
 "Masukkan 0,001 hingga 10.000.000 rpm.": [
  "Masukkan 0,001 hingga 10.000.000 rpm.",
  "Enter a speed between 0.001 and 10,000,000 rpm."
 ],
 "Tidak ada puncak lokal yang dapat ditampilkan.": [
  "Tidak ada puncak lokal yang dapat ditampilkan.",
  "No local peaks to display."
 ],
 " Hz. Orde = frekuensi / (rpm ÷ 60). Gunakan hanya untuk putaran stabil.": [
  " Hz. Orde = frekuensi / (rpm ÷ 60). Gunakan hanya untuk putaran stabil.",
  " Hz. Order = frequency / (rpm ÷ 60). Use only at steady speed."
 ],
 "Masukkan rpm untuk melihat orde putaran. Puncak spektrum saja tidak memastikan penyebab gangguan.": [
  "Masukkan rpm untuk melihat orde putaran. Puncak spektrum saja tidak memastikan penyebab gangguan.",
  "Enter rpm to see shaft orders. Spectral peaks alone cannot establish the cause of a fault."
 ],
 "Tidak ada kanal numerik.": [
  "Tidak ada kanal numerik.",
  "No numeric channels found."
 ],
 "DATA SINTETIS": [
  "DATA SINTETIS",
  "SYNTHETIC DATA"
 ],
 "DATA PENGGUNA": [
  "DATA PENGGUNA",
  "USER DATA"
 ],
 "Pilih kanal sensor selain kolom waktu.": [
  "Pilih kanal sensor selain kolom waktu.",
  "Choose a sensor channel other than the time column."
 ],
 "CSV tidak memiliki nilai numerik.": [
  "CSV tidak memiliki nilai numerik.",
  "The CSV contains no numeric values."
 ],
 "File maksimal 5 MiB.": [
  "File maksimal 5 MiB.",
  "File size limit is 5 MiB."
 ],
 "Backup maksimal 36 MiB.": [
  "Backup maksimal 36 MiB.",
  "Backup size limit is 36 MiB."
 ],
 "Backup tidak valid.": [
  "Backup tidak valid.",
  "Invalid backup."
 ],
 "Konfigurasi backup tidak valid.": [
  "Konfigurasi backup tidak valid.",
  "Invalid backup settings."
 ],
 "Unit backup tidak valid.": [
  "Unit backup tidak valid.",
  "Invalid backup unit."
 ],
 "PNG gagal.": [
  "PNG gagal.",
  "Could not export PNG."
 ],
 "Grafik, geser horizontal untuk melihat semua nilai": [
  "Grafik, geser horizontal untuk melihat semua nilai",
  "Chart. Scroll horizontally to see all values."
 ],
 "mis. mm/s": [
  "mis. mm/s",
  "e.g. mm/s"
 ],
 "mis. 1920": [
  "mis. 1920",
  "e.g. 1920"
 ],
 "Demo · synthetic machine signals": [
  "Demo · sinyal mesin sintetis",
  "Demo · synthetic machine signals"
 ],
 " records · ": [
  " baris · ",
  " records · "
 ],
 " columns · local only": [
  " kolom · hanya di perangkat ini",
  " columns · local only"
 ],
 "user supplied": [
  "ditentukan pengguna",
  "user supplied"
 ],
 "numeric timestamps": [
  "waktu numerik",
  "numeric timestamps"
 ],
 "record order": [
  "urutan data",
  "record order"
 ],
 " · max interval deviation ": [
  " · deviasi interval maksimum ",
  " · max interval deviation "
 ],
 "Record order only. Set sampling rate or timestamp to enable FFT.": [
  "Data mengikuti urutan baris. Atur laju sampling atau kolom waktu untuk mengaktifkan FFT.",
  "Record order only. Set sampling rate or timestamp to enable FFT."
 ],
 "Elapsed time (s)": [
  "Waktu berlalu (s)",
  "Elapsed time (s)"
 ],
 "Record (1-based)": [
  "Baris (mulai dari 1)",
  "Record (1-based)"
 ],
 " excluded": [
  " dikeluarkan",
  " excluded"
 ],
 "Review detected deviations.": [
  "Periksa deviasi yang terdeteksi.",
  "Review detected deviations."
 ],
 "No flagged deviations.": [
  "Tidak ada deviasi yang ditandai.",
  "No flagged deviations."
 ],
 " · baseline ": [
  " · acuan ",
  " · baseline "
 ],
 " valid. Missing ": [
  " valid. Hilang ",
  " valid. Missing "
 ],
 "Record index excludes CSV header and blank records. First 200 shown; CSV includes all.": [
  "Nomor baris tidak menghitung judul kolom dan baris kosong tanpa pemisah. Tabel menampilkan 200 temuan pertama. CSV mencakup semua temuan.",
  "Record index excludes CSV header and blank records. First 200 shown; CSV includes all."
 ],
 "Set valid sampling rate or timestamps.": [
  "Atur laju sampling atau waktu yang valid.",
  "Set valid sampling rate or timestamps."
 ],
 "Selected channel / baseline invalid.": [
  "Kanal atau acuan tidak valid.",
  "Selected channel / baseline invalid."
 ],
 " · coherent gain ": [
  " · penguatan koheren ",
  " · coherent gain "
 ],
 "mean removed": [
  "rata-rata dikurangi",
  "mean removed"
 ],
 "DC retained": [
  "DC dipertahankan",
  "DC retained"
 ],
 "Frequency (Hz)": [
  "Frekuensi (Hz)",
  "Frequency (Hz)"
 ],
 " peak": [
  " puncak",
  " peak"
 ],
 " non-overlap windows · missing values excluded, final partial window retained.": [
  " jendela tanpa tumpang tindih · nilai kosong diabaikan, jendela terakhir tetap dihitung meski tidak penuh.",
  " non-overlap windows · missing values excluded, final partial window retained."
 ],
 " / window start": [
  " / awal jendela",
  " / window start"
 ],
 "Statistical indications only; not trained AI, fault diagnosis, severity rating or safety certification.": [
  "Hanya indikasi statistik. Hasil ini tidak memberikan diagnosis kerusakan, tingkat keparahan, atau sertifikasi keselamatan.",
  "Statistical indications only; not trained AI, fault diagnosis, severity rating or safety certification."
 ],
 "MachineScope / Analysis report": [
  "MachineScope / Laporan analisis",
  "MachineScope / Analysis report"
 ],
 "SYNTHETIC": [
  "SINTETIS",
  "SYNTHETIC"
 ],
 "USER DATA": [
  "DATA PENGGUNA",
  "USER DATA"
 ],
 "unit unspecified": [
  "satuan belum diisi",
  "unit unspecified"
 ],
 "Valid / excluded: ": [
  "Valid / dikeluarkan: ",
  "Valid / excluded: "
 ],
 "Sampling: ": [
  "Laju sampling: ",
  "Sampling: "
 ],
 "unknown": [
  "belum diketahui",
  "unknown"
 ],
 "AC RMS: ": [
  "RMS AC: ",
  "AC RMS: "
 ],
 "Mean: ": [
  "Rata-rata: ",
  "Mean: "
 ],
 "Peak: ": [
  "Puncak: ",
  "Peak: "
 ],
 "Crest AC: ": [
  "Faktor puncak AC: ",
  "Crest AC: "
 ],
 "Flag count: ": [
  "Jumlah temuan: ",
  "Flag count: "
 ],
 "Dominant: ": [
  "Dominan: ",
  "Dominant: "
 ],
 "Baseline: ": [
  "Acuan: ",
  "Baseline: "
 ],
 " / threshold ": [
  " / ambang ",
  " / threshold "
 ],
 "Window: ": [
  "Jendela: ",
  "Window: "
 ],
 " / remove mean ": [
  " / kurangi rata-rata ",
  " / remove mean "
 ],
 "Shaft rpm: ": [
  "Putaran poros (rpm): ",
  "Shaft rpm: "
 ],
 " peak | order ": [
  " puncak | orde ",
  " peak | order "
 ],
 "Trend windows: ": [
  "Jumlah jendela tren: ",
  "Trend windows: "
 ],
 "Time series selected channel": [
  "Deret waktu kanal terpilih",
  "Time series selected channel"
 ],
 "Frequency spectrum amplitude": [
  "Spektrum amplitudo frekuensi",
  "Frequency spectrum amplitude"
 ],
 "Window RMS trend": [
  "Tren RMS per jendela",
  "Window RMS trend"
 ],
 "Yes": [
  "Ya",
  "Yes"
 ],
 "No": [
  "Tidak",
  "No"
 ]
};
let language='id';
const languageKey='machinescope.language';
function tr(key){
 return Object.hasOwn(dictionary,key)?dictionary[key][language==='en'?1:0]:key;
}
function displaySource(){
 return synthetic && source==='Demo · synthetic machine signals'?tr(source):source;
}
function updateSummary(){$('source').textContent=displaySource();$('sourceType').textContent=synthetic?tr("DATA SINTETIS"):tr("DATA PENGGUNA");$('summary').textContent=data.rows.length+tr(" records · ")+data.headers.length+tr(" columns · local only");}
const translations=[];
const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode, original=node.data, key=original.trim();
 if(Object.hasOwn(dictionary,key)) translations.push(()=>{node.data=original.replace(key,()=>tr(key));});
}
for(const attr of ['aria-label','placeholder']){
 for(const el of document.querySelectorAll('['+attr+']')){
  const key=el.getAttribute(attr);
  if(Object.hasOwn(dictionary,key)) translations.push(()=>el.setAttribute(attr,tr(key)));
 }
}
function setLanguage(value){
 language=value==='en'?'en':'id';
 document.documentElement.lang=language;
 $('language').value=language;
 for(const apply of translations)apply();
 document.querySelector('meta[name=description]').content=language==='id'?
  'Analisis sinyal sensor, spektrum FFT dan tren RMS secara lokal dengan MachineScope.':
  'Analyze sensor signals, FFT spectra and RMS trends locally with MachineScope.';
}
try{language=localStorage.getItem(languageKey)}catch{}
setLanguage(language);
$('language').onchange=event=>{
 const previous=messageKey;
 setLanguage(event.target.value);
 try{localStorage.setItem(languageKey,language)}catch{}
 updateSummary();
 render();
 if(previous)notify(previous);
};
load();
const links=[...document.querySelectorAll('aside .nav')];
function markSection(){
 const current=links.filter(link=>document.querySelector(link.hash).getBoundingClientRect().top<=innerHeight*.35).pop()||links[0];
 for(const link of links){
  link.classList.toggle('active',link===current);
  if(link===current)link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
}
addEventListener('scroll',markSection,{passive:true});
markSection();
