(function(root){
'use strict';
const LIMIT=50000;
// Also used by project restore. Re-quoting a legal 5 MiB CSV can double its size.
function validateData(data) {
 const rows=data?.rows, names=data?.headers;
 if (!Array.isArray(names)||!names.length||names.length>32||
     names.some(h=>typeof h!=='string'||!h.trim()||h.trim().length>120||h.includes('\0'))) {
   throw Error('Use 1–32 named columns, each up to 120 characters.');
 }
 const headers=names.map(h=>h.trim());
 if(new Set(headers).size!==headers.length)throw Error('Column names must be unique.');
 if(!Array.isArray(rows)||!rows.length||rows.length>LIMIT)throw Error('Use 1–50,000 records.');
 for(const row of rows){
   if(!Array.isArray(row)||row.length!==headers.length||row.some(x=>typeof x!=='string'||x.includes('\0')))
     throw Error('Every row must contain one text field per column without NUL characters.');
 }
 return {headers,rows};
}
function parseCSV(text){
 if(typeof text!=='string'||text.length>5*1024*1024||new TextEncoder().encode(text).length>5*1024*1024)throw Error('CSV maksimal 5 MiB.');
 let s=text.replace(/^\uFEFF/,''),rows=[],row=[],v='',state=0;
 const push=()=>{if(row.length>=32)throw Error('Maximum 32 columns.');row.push(v);v='';state=0;};
 const end=()=>{// Only physical blank lines are skipped. A row of delimiters still occupies a sample.
   const explicit=row.length>0||state===2||v.trim().length>0;
   push();
   if(explicit)rows.push(row);row=[];if(rows.length>LIMIT+1)throw Error('Maksimal 50.000 baris.');};
 for(let i=0;i<s.length;i++){let c=s[i];if(state===1){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else state=2;}else v+=c;continue;}if(c===','){push();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;end();continue;}if(state===2)throw Error('Karakter setelah kutip penutup tidak valid.');if(c==='"'){if(v)throw Error('Kutip CSV tidak valid.');state=1;}else v+=c;}
 if(state===1)throw Error('Kutip CSV tidak ditutup.');if(row.length||v||state===2)end();
 return validateData({headers:rows.shift(),rows});
}
const numeric=v=>(typeof v==='number'||typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim()))&&Number.isFinite(Number(v))&&Math.abs(Number(v))<=1e100&&
 (typeof v==='number'||Number(v)!==0||!/[1-9]/.test(v.split(/[eE]/)[0]));
function median(a){const b=[...a].sort((a,b)=>a-b),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2;}
// Neumaier compensation preserves small terms when positive and negative peaks cancel.
function average(a){
 let sum=0, correction=0;
 for(const x of a){
   const next=sum+x;
   correction+=Math.abs(sum)>=Math.abs(x)?(sum-next)+x:(x-next)+sum;
   sum=next;
 }
 return (sum+correction)/a.length;
}
// Keep the sub-ULP part of the mean when AC is small relative to a DC offset.
function centered(a){
 const origin=average(a);
 const residual=a.map(x=>x-origin), offset=average(residual);
 // Far from a shared DC offset, re-centering a rounded residual can
 // corrupt the compensated mean of opposite-sign peaks.
 if(residual.some(x=>Math.abs(x)>Math.abs(origin)))return {mean:origin,ac:residual};
 return {mean:origin+offset, ac:residual.map(x=>x-offset)};
}
function metrics(a){
 if(!a.length||a.some(x=>!Number.isFinite(x)||Math.abs(x)>1e100))
   throw Error('Metrics require finite numeric samples within ±1e100.');
 const {mean,ac}=centered(a);
 let min=Infinity,max=-Infinity,acPeak=0;
 for(let i=0;i<a.length;i++){
   min=Math.min(min,a[i]); max=Math.max(max,a[i]); acPeak=Math.max(acPeak,Math.abs(ac[i]));
 }
 // Scale before squaring so tiny sensor signals do not underflow.
 const peak=Math.max(Math.abs(min),Math.abs(max));
 const rmsOf=(x,m)=>m?m*Math.sqrt(average(x.map(v=>(v/m)**2))):0;
 const rms=rmsOf(a,peak),acRms=rmsOf(ac,acPeak);
 return {mean,rms,acRms,min,max,peak,acPeak,peakToPeak:max-min,
         crest:rms?peak/rms:null,acCrest:acRms?acPeak/acRms:null};
}
function analyze(values,threshold=3.5,baselineCount=0){if(!Number.isInteger(baselineCount)||baselineCount<0||baselineCount>values.length)throw Error('Invalid baseline length.');if(!Number.isFinite(threshold)||threshold<=0)throw Error('Ambang harus positif.');const valid=values.map((v,i)=>({v:numeric(v)?Number(v):null,i})).filter(p=>p.v!==null);if(valid.length<5)throw Error('Perlu minimal 5 nilai numerik valid.');const ref=(baselineCount?valid.filter(p=>p.i<baselineCount):valid).map(p=>p.v);if(ref.length<5)throw Error('Baseline perlu minimal 5 nilai numerik valid.');const center=median(ref),mad=median(ref.map(x=>Math.abs(x-center)));const points=valid.map(p=>({...p,score:mad===0?(p.v===center?0:Infinity):0.67448975*Math.abs(p.v-center)/mad}));return {...metrics(valid.map(p=>p.v)),points,center,mad,missing:values.length-valid.length,flags:points.filter(p=>p.score>threshold),referenceCount:ref.length};}
function sampling(rows,mode,rate,col,scale){if(mode==='index')return {fs:null,dt:null,kind:'record order',times:null};if(mode==='rate'){if(!numeric(rate)||Number(rate)<=0||Number(rate)>1e7||Number(rate)<1e-6)throw Error('Sampling rate harus 0.000001–10.000.000 Hz.');const fs=Number(rate);return {fs,dt:1/fs,kind:'user supplied',times:null};}
 if(mode!=='time'||!Number.isInteger(col)||col<0||![1,.001,.000001].includes(scale)||rows.length<2)throw Error('Mapping waktu tidak valid.');const raw=rows.map(r=>r[col]);if(raw.some(x=>!numeric(x)))throw Error('Timestamp kosong/invalid; FFT tidak tersedia.');const times=raw.map(x=>(Number(x)-Number(raw[0]))*scale),dt=times.at(-1)/(times.length-1);if(!Number.isFinite(dt)||dt<=0||1/dt>1e7||1/dt<1e-6)throw Error('Timestamp harus meningkat dan rate dalam batas.');let jitter=0;for(let i=1;i<times.length;i++){const d=times[i]-times[i-1];if(d<=0)throw Error('Timestamp harus meningkat tanpa duplikasi.');jitter=Math.max(jitter,Math.abs(d-dt)/dt);}if(jitter>0.01+1e-12)throw Error('Sampling tidak seragam (>1% deviasi interval); FFT ditolak, tidak ada interpolasi.');return {fs:1/dt,dt,kind:'numeric timestamps',times,jitter};}
function fft(values,fs,window='hann',detrend=true){if(!Number.isFinite(fs)||fs<1e-6||fs>1e7||values.length<8||values.length>LIMIT||Array.from(values).some(x=>!numeric(x)))throw Error('FFT perlu ≥8 sampel berurutan valid dan sampling rate.');if(!['hann','rect'].includes(window))throw Error('Window tidak dikenal.');let n=values.length,N=1;while(N<n)N*=2;const re=new Float64Array(N),im=new Float64Array(N);const samples=Array.from(values,Number);
 const signal=detrend?centered(samples).ac:samples;
 const constant=samples.every(x=>x===samples[0]);
 let gain=0;for(let i=0;i<n;i++){const w=window==='hann'?.5-.5*Math.cos(2*Math.PI*i/n):1;gain+=w;re[i]=signal[i]*w;}
 for(let i=1,j=0;i<N;i++){let bit=N>>1;while(j&bit){j^=bit;bit>>=1;}j^=bit;if(i<j){const tmp=re[i];re[i]=re[j];re[j]=tmp;}}
 for(let len=2;len<=N;len*=2){const half=len/2;for(let k=0;k<half;k++){const angle=-2*Math.PI*k/len,c=Math.cos(angle),s=Math.sin(angle);for(let i=k;i<N;i+=len){const j=i+half,r=re[j]*c-im[j]*s,z=re[j]*s+im[j]*c;re[j]=re[i]-r;im[j]=im[i]-z;re[i]+=r;im[i]+=z;}}}
 const bins=[];let dominant=null;for(let k=0;k<=N/2;k++){const amplitude=Math.hypot(re[k],im[k])/gain*(k===0||k===N/2?1:2);const b={frequency:k*fs/N,amplitude};bins.push(b);// For a pure Nyquist tone, periodic Hann also puts an equal
 // one-sided amplitude in the adjacent bin. Prefer the Nyquist bin on ties.
 if(k>0&&(!dominant||amplitude>dominant.amplitude||
    (k===N/2&&amplitude>=dominant.amplitude*(1-1e-13))))dominant=b;}let scale=0;for(const x of signal)scale=Math.max(scale,Math.abs(x));if(constant||!dominant||dominant.amplitude<=scale*1e-12)dominant=null;return {bins,dominant,n,N,fs,grid:fs/N,resolution:fs/n,coherentGain:gain/n,window,detrend};}
function trend(values,size){if(!Number.isInteger(size)||size<5||size>LIMIT)throw Error('Window tren 5–50.000 sampel.');if(Math.ceil(values.length/size)>2000)throw Error('Maksimal 2.000 window; naikkan ukuran.');const out=[];for(let i=0;i<values.length;i+=size){const segment=values.slice(i,i+size),a=segment.filter(numeric).map(Number);out.push({start:i,end:i+segment.length-1,count:a.length,missing:segment.length-a.length,...(a.length?metrics(a):{rms:null,acRms:null,mean:null,peak:null,crest:null})});}return out;}
function demo(){let rows=[];for(let i=0;i<1024;i++){const t=i/256,spike=[201,505,801].includes(i);rows.push([String(t),(2*Math.sin(2*Math.PI*32*t)+.5*Math.sin(2*Math.PI*64*t)+(spike?9:0)).toFixed(7),(60+.4*Math.sin(2*Math.PI*.5*t)).toFixed(5),(1500+10*Math.sin(2*Math.PI*2*t)).toFixed(4)]);}return {headers:['time_s','vibration_mm_s','temperature_c','rpm'],rows};}
function cell(v){let s=String(v??'');if(typeof v==='string'&&(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s)||/^[\s]*[＝＋－＠]/.test(s)))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
function csv(rows){return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n');}
function rawCSV(d){return [d.headers,...d.rows].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');}
const api={validateData,parseCSV,numeric,median,metrics,analyze,sampling,fft,trend,demo,csv,rawCSV};if(typeof module!=='undefined')module.exports=api;root.MachineCore=api;
})(globalThis);