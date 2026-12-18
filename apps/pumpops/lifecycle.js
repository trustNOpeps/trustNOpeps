'use strict';
(() => {
const engine = typeof module==='undefined' ? globalThis.PumpCurve : require('./curve-core.js');
function evaluate(p,en=false){
  const fail=(id,eng)=>{throw Error(en?eng:id)};
  function num(v,min=0,max=1e15){
    if(!/^\d+(?:\.\d+)?$/.test(String(v).trim())||+v<min||+v>max)
      fail('Gunakan angka '+min+' hingga '+max+' dan titik desimal.', 'Enter '+min+' to '+max+' using a decimal point.');
    return +v;
  }
  if(!['IDR','USD','EUR'].includes(p.currency)) fail('Mata uang salah.','Invalid currency.');
  const life=num(p.life,1,100), rate=num(p.rate,0,100)/100;
  if(!Number.isInteger(life)) fail('Umur harus tahun bulat.','Use whole years.');
  const ef=p.factor===''?null:num(p.factor,0,100);
  if(ef!==null && (!p.source || !p.source.trim()))fail('Cantumkan sumber, wilayah dan tahun faktor emisi.','Include factor source, region and year.');
  const lines=p.profile.trim().split(/\r?\n/);
  if(lines.length>96)fail('Maksimum 96 baris.','Maximum 96 rows.');
  let hours=0;
  const rows=lines.map((l,i)=>{
    const cells=l.split(',');
    if(cells.length!==4)fail('Periksa empat kolom di baris '+(i+1),'Check four columns on row '+(i+1));
    const [h,t,a,b]=cells.map((x,j)=>num(x,j===0?0.0001:0,[8760,1e7,1e6,1e6][j]));
    hours+=h;
    return {h,t,a,b};
  });
  if(hours>8760+1e-8)fail('Total jam melebihi 8.760.','Total exceeds 8,760 hours.');
  const pv=engine.financial(1,0,life,rate).npv;
  const options=['a','b'].map(k=>{
    const cap=num(p['cap'+k]),om=num(p['om'+k]);
    const energy=rows.reduce((s,r)=>s+r.h*r[k],0),cost=rows.reduce((s,r)=>s+r.h*r[k]*r.t,0);
    const op=cost+om;
    return {energy,cost,day:cost/365,month:cost/12,cap,om,op,tco:cap+op*life,lcc:cap+op*pv,carbon:ef===null?null:energy*ef};
  });
  const [a,b]=options,capital=b.cap-a.cap;
  const compare=p.same===true?[.8,1,1.2].map(scale=>{
    const annual=(a.cost-b.cost)*scale+a.om-b.om;
    const f=engine.financial(annual,capital,life,rate);
    return {scale,annual,npv:f.npv,roi:f.roi,payback:capital>0?f.payback:null};
  }):null;
  return {hours,rows,options,compare};
}
if(typeof module!=='undefined'){module.exports=evaluate;return}
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
let en=q.get('lang')==='en';
const T=s=>s.split('|')[+en]||s.split('|')[0];
const seed=q.get('kw');
const inputs=$('inputs');
const fields={
  project:'Nama studi|Study name',currency:'Mata uang|Currency',
  profile:'Jam/tahun, tarif/kWh, kW A, kW B|Hours/year, tariff/kWh, kW A, kW B',
  capa:'CAPEX A',capb:'CAPEX B',oma:'O&M tahunan A|Annual O&M A',omb:'O&M tahunan B|Annual O&M B',
  life:'Umur studi (tahun)|Study life (years)',rate:'Diskonto riil (%)|Real discount (%)',
  factor:'kg CO₂e/kWh',source:'Sumber, wilayah, tahun|Source, region, year',
  same:'Saya sudah memeriksa kesetaraan debit, head layanan dan durasi A dan B di setiap baris.|I checked matching flow, useful head and duration for A and B in every row.'
};
function read(){
  return Object.fromEntries(Object.keys(fields).map(k=>[k,k==='same'?$(k).checked:$(k).value]));
}
function setup(data){
  document.documentElement.lang=en?'en':'id';
  $('lang').textContent=en?'ID':'EN';
  $('title').textContent=T('Energi dan biaya siklus hidup|Energy and life-cycle costs');
  document.title='PumpOps | '+$('title').textContent;
  $('intro').textContent=T('Bandingkan kondisi awal A dengan usulan B. Angka awal hanya ilustrasi. Ganti dengan data proyek sebelum mengambil keputusan.|Compare baseline A with proposal B. Replace illustrative inputs with project data before making decisions.');
  function field(k){
    const el=k==='profile'?'<textarea rows="4" maxlength="10000" id="profile"></textarea>':
      k==='currency'?'<select id="currency"><option>IDR</option><option>USD</option><option>EUR</option></select>':
      '<input id="'+k+'" maxlength="200" '+(k==='same'?'type="checkbox"':['project','source'].includes(k)?'':'inputmode="decimal"')+'>';
    return '<label>'+(k==='same'?el+' ':'')+T(fields[k])+(k==='same'?'':el)+'</label>';
  }
  const pair=(a,b)=>'<div class="pair">'+field(a)+field(b)+'</div>';
  inputs.innerHTML='<section><h2>01 / '+T('Profil beban|Load profile')+'</h2>'+pair('project','currency')+
    '<small>'+T('Mata uang hanya label. Masukkan ulang semua nilai uang jika diganti.|Currency is a label. Re-enter monetary values if changed.')+'</small><p>'+
    T('Gunakan daya listrik masuk termasuk rugi motor dan VFD. Satu baris per kondisi, dipisahkan koma. Gunakan titik desimal.|Use electrical input including motor and VFD losses. One comma-separated row per condition. Use a decimal point.')+'</p>'+
    field('profile')+(seed!==null?'<p>'+T('Daya B di baris pertama diisi dari tautan studio saat halaman dibuka. Periksa jam dan tarif.|B power in row one was prefilled from the studio link at page load. Verify hours and tariff.')+'</p>':'')+
    field('same')+'</section><section><h2>02 / '+T('Investasi dan perawatan|Investment and maintenance')+'</h2>'+pair('capa','capb')+pair('oma','omb')+pair('life','rate')+
    '<small>'+T('O&M di luar listrik. Gunakan biaya investasi dari hari ini, tanpa biaya masa lalu.|O&M excludes electricity. Use forward capital costs, excluding sunk costs.')+'</small></section><section><h2>03 / '+T('Emisi opsional|Optional emissions')+'</h2>'+
    field('factor')+field('source')+'<small>'+T('Kosongkan faktor jika belum tersedia. Periksa sumber secara mandiri.|Leave factor blank if unavailable. Verify the source independently.')+'</small></section>';
  for(const k of Object.keys(fields)){
    if(k==='same')$(k).checked=data[k]===true;
    else $(k).value=data[k];
  }
  update();
}
function update(){
  const p=read(),out=$('output'),buttons=$('tools');
  $('error').textContent=out.textContent=buttons.textContent=$('printData').textContent='';
  let r;
  try{r=evaluate(p,en)}catch(e){$('error').textContent=e.message;return}
  const [a,b]=r.options,m=r.compare?.[1],unit=p.currency;
  const fmt=n=>n==null?'—':n.toLocaleString(en?'en-US':'id-ID',{maximumFractionDigits:3});
  const table=rows=>'<table>'+rows.map((row,i)=>'<tr>'+row.map(v=>{
    const tag=i?'td':'th';
    return '<'+tag+'>'+(typeof v==='string'?v:fmt(v))+'</'+tag+'>';
  }).join('')+'</tr>').join('')+'</table>';
  const metrics=[
    ['energy','kWh/'+T('tahun|year')],['carbon',T('kg CO₂e/tahun|kg CO₂e/year')],
    ['day',T('Listrik/hari|Power/day')],['month',T('Listrik/bulan|Power/month')],['cost',T('Listrik/tahun|Power/year')],
    ['om',T('O&M/tahun|O&M/year')],['op',T('OPEX/tahun|OPEX/year')],['cap','CAPEX'],['tco','TCO'],['lcc',T('LCC kini|LCC today')]
  ];
  const summary=[[unit,'A','B'],...metrics.map(([key,name])=>[name,a[key],b[key]])];
  const cases=m?[['Tarif','Δ OPEX','NPV'],...r.compare.map(c=>[c.scale*100+'%',c.annual,c.npv])]:[];
  if(en&&m)cases[0][0]='Tariff';
  const savings=m?[
    [T('Hemat energi per tahun (kWh)|Annual energy savings (kWh)'),a.energy-b.energy],
    [T('Emisi dihindari per tahun (kg CO₂e)|Annual avoided emissions (kg CO₂e)'),a.carbon===null?null:a.carbon-b.carbon],
    ['NPV ('+unit+')',m.npv],
    [T('ROI sepanjang studi (%)|Lifetime ROI (%)'),m.roi],
    [T('Balik modal sederhana (tahun)|Simple payback (years)'),m.payback]
  ]:[];
  out.innerHTML='<section class="dark"><h2>'+T('Estimasi perubahan|Estimated change')+'</h2>'+
    (m?savings.map(([label,n])=>'<small>'+label+'</small><strong>'+fmt(n)+'</strong>').join(''):
    T('Periksa kesetaraan layanan untuk melihat penghematan. Nilai tiap opsi tetap tersedia.|Check equivalent service to see savings. Individual costs remain available.'))+
    '<small>'+T('Hasil model, bukan penghematan terukur.|Model estimates, not verified savings.')+'</small></section>'+
    '<section><h2>'+T('Konsumsi listrik|Energy use')+' · '+fmt(r.hours)+' h</h2>'+
    [a,b].map((v,i)=>'AB'[i]+' · '+fmt(v.energy)+' kWh<i style="width:'+100*v.energy/Math.max(a.energy,b.energy,1e-12)+'%"></i>').join('')+table(summary)+
    '<p>'+T('Biaya harian dan bulanan adalah rata-rata tahunan. TCO tanpa diskonto. LCC mencakup investasi awal dan nilai kini OPEX.|Daily and monthly costs are annual averages. TCO is undiscounted. LCC includes capital and discounted OPEX.')+'</p></section>'+
    (m?'<section><h2>'+T('Dampak tarif|Tariff sensitivity')+' · '+unit+'</h2>'+table(cases)+
    '<p>'+T('Δ OPEX adalah biaya A dikurangi B per tahun. NPV adalah LCC A dikurangi B. ROI memakai arus kas tanpa diskonto. ROI dan balik modal memerlukan tambahan investasi positif. Balik modal juga memerlukan penghematan positif.|Δ OPEX is annual cost A minus B. NPV is LCC A minus B. ROI uses undiscounted cash flows. ROI and payback require positive incremental investment. Payback also requires positive savings.')+'</p></section>':'')+
    '<section>'+T('Energi = Σ(kW × jam). Listrik = Σ(kWh × tarif). OPEX konstan dibayar akhir tahun. Pajak, biaya beban puncak, eskalasi, penggantian dan nilai sisa tidak dimodelkan.|Energy = Σ(kW × hours). Electricity cost = Σ(kWh × tariff). Constant OPEX at year-end. Excludes taxes, demand charges, escalation, replacements and residual value.')+'</section>';
  const assumptions=Object.entries(fields).map(([k,label])=>[T(label),k==='same'?(p.same?T('Ya|Yes'):T('Tidak|No')):p[k]]);
  $('printData').textContent=assumptions.map(row=>row.join(' · ')).join('\n');
  function action(name,fn){
    const btn=document.createElement('button');btn.textContent=name;btn.onclick=fn;buttons.append(btn);
  }
  action(T('Cetak / PDF|Print / PDF'),()=>window.print());
  action('CSV',()=>{
    const csv=engine.csv([...assumptions,[],...summary,[],...savings,[],...cases,[T('Estimasi model|Model estimate')]]);
    const link=document.createElement('a');link.download='PumpOps-LCC.csv';
    link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  });
}
inputs.oninput=update;
inputs.onsubmit=e=>e.preventDefault();
$('lang').onclick=()=>{en=!en;setup(read())};
setup({project:'PumpOps',currency:'IDR',profile:seed===null?'4000,1450,12,9\n2000,1450,8,6':'4000,1450,,'+(/^\d+(?:\.\d+)?$/.test(seed)?seed:''),
  same:false,capa:0,capb:85000000,oma:0,omb:0,life:8,rate:10,factor:'',source:''});
})();

