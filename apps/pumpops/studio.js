'use strict'
const $=id=>document.getElementById(id)
let id=new URLSearchParams(location.search).get('lang')!=='en'
const t=(a,b)=>id?a:b, esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=x=>Number.isFinite(x)? +x.toPrecision(6):x??'—'
const demo=()=>({name:'V3 · Synthetic',csv:Pumps.demo(),...Hydro.demo(),mode:'single',duty:80,motor:94,drive:97,tolerance:5,margin:1,diameters:'100,125,150,200',limit:3})
const pipes=['side','material','length','d','rough','k','le']
function render(v){
 document.documentElement.lang=id?'id':'en'
 for(const k of ['net','cost','care'])$(k).search=id?'?lang=id':'?lang=en'
 const labels={net:['Jaringan','Network'],care:['Perawatan','Maintenance'],cost:['Biaya','Costs'],lang:['EN','ID'],title:['Analisis sistem pompa','Pump system analysis'],desc:['Bandingkan kebutuhan sistem dengan kurva pompa. Contoh awal sintetis. Ganti dengan data bersumber sebelum mengambil keputusan.','Compare system requirements with pump curves. Replace the synthetic example with sourced data before making decisions.'],save:['Simpan JSON','Save JSON'],manual:['Metode & referensi','Methods & references'],reset:['Contoh','Example']}
 for(const [k,l] of Object.entries(labels))$(k).textContent=t(...l)
 $('open').innerHTML=t('Buka proyek','Open project')+'<input hidden style="display:none" type="file" id="project" accept=".json">'
 const input=(k,l,type='number')=>`<label class="${type==='text'?'wide':''}">${l}${Array.isArray(type)?`<select name="${k}">${type.map(([a,b])=>`<option value="${a}" ${String(v[k])===String(a)?'selected':''}>${b}</option>`).join('')}</select>`:`<input name="${k}" type="${type}" step="any" ${k==='atm'?'':'required'} value="${esc(v[k])}">`}</label>`
 const area=(k,l,s,n)=>`<label class="wide">${l}<textarea name="${k}" required rows="${n}" spellcheck="false">${esc(s)}</textarea></label>`
 const section=(n,l,s,open='')=>`<details ${open}><summary>0${n} &nbsp; ${l}</summary><div class="grid">${s}</div></details>`
 const yn=(a,b)=>[[false,a],[true,b]]
 $('editor').innerHTML=section(1,t('Titik desain','Design point'),input('name',t('Proyek','Project'),'text')+input('mode',t('Susunan','Arrangement'),[['single',t('Tunggal','Single')],['series',t('Seri','Series')],['parallel',t('Paralel','Parallel')]])+input('duty','Q (m³/h)')+input('motor','η motor (%)')+input('drive','η VFD (%)')+input('tolerance','± Q (%)')+input('margin',t('Target margin (m)','Margin target (m)')),'open')
 +section(2,t('Fluida & batas sistem','Fluid & boundaries'),input('fluid',t('Fluida','Fluid'),[['water',t('Air','Water')],['custom',t('Lainnya','Custom')]])+input('temp','T (°C)')+input('rho','ρ (kg/m³)')+input('mu','μ (mPa·s)')+input('pv','Pv (kPa abs)')+input('altitude',t('Elevasi lokasi (m)','Altitude (m)'))+input('atm',t('Patm opsional (kPa)','Optional Patm (kPa)'))+input('closed',t('Sistem','Circuit'),yn(t('Terbuka','Open'),t('Tertutup','Closed')))+input('absolute',t('Tekanan','Pressure'),yn('Gauge','Absolute'))+['z1','z2','p1','p2','v1','v2'].map(k=>input(k,k+' ('+({z:'m',p:'kPa',v:'m/s'})[k[0]]+')')).join('')+`<p class="wide">${t('1 = sumber, 2 = tujuan. z dari sumbu pompa. Loop tertutup kembali ke 1. Sifat air otomatis pada 0–100 °C.','1 = inlet boundary, 2 = outlet. Elevations relative to pump. Closed circuit returns to 1. Water properties automatic at 0–100 °C.')}</p>`)
 +section(3,t('Segmen pipa','Pipe segments'),area('segments',t('S isap lalu D tekan, bahan, L m, ID mm, ε mm, ΣK, panjang tambahan m','S suction then D discharge, material, L m, ID mm, ε mm, ΣK, extra equivalent m'),Array.isArray(v.segments)?v.segments.map(r=>pipes.map(k=>r[k]).join(',')).join('\n'):v.segments,5)+input('wave',t('Laju gelombang m/s','Wave speed m/s'))+input('limit',t('Batas v m/s','Velocity cap m/s'))+input('diameters',t('Opsi ID tekan (mm)','Discharge IDs (mm)'),'text'))
 +section(4,t('Data pompa','Pump data'),area('csv',t('Kurva CSV · satu ID per unit','CSV curves · one ID per unit'),v.csv,7)+`<label class="wide">${t('Impor kurva','Import curves')}<input type="file" id="file" accept=".csv"></label><p class="wide">${t('Q dalam m³/h, H dan NPSHr dalam m. Efisiensi, putaran dan trim dalam %. POR/AOR dalam m³/h. active 0 untuk cadangan. Cantumkan sumber dan gunakan hanya data berizin.','Q in m³/h, H and NPSHr in m. Efficiency, speed and trim in %. POR/AOR in m³/h. Use active 0 for standby. Cite sources and only use permitted data.')}</p><button type="button" id="template">CSV ↓</button>`,'open')
 +`<button class="run">${t('Hitung sistem','Calculate system')} →</button>`
 $('project').onchange=()=>read('project',s=>{
 const x=JSON.parse(s)
 if(x.version!==4||typeof x.data?.csv!=='string'||typeof x.data.segments!=='string'||!Object.keys(demo()).every(k=>Object.hasOwn(x.data,k)&&['string','number','boolean'].includes(typeof x.data[k])))throw Error('Invalid V4 JSON')
 render(x.data);run()
 })
 $('file').onchange=()=>read('file',s=>{$('editor').elements.csv.value=s;invalidate()})
 $('template').onclick=()=>download('curve.csv',Pumps.demo())
 $('editor').onchange=sync;sync()
}
function sync(){
 const f=$('editor').elements
 for(const k of ['rho','mu','pv'])f[k].readOnly=f.fluid.value==='water'
 for(const k of ['z2','p2','v2'])f[k].readOnly=f.closed.value==='true'
}
async function read(k,cb){
 try{const file=$(k).files[0];if(!file)return;if(file.size>500000)throw Error('Max 500 kB');cb(await file.text())}catch(e){invalidate(e.message)}
}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:name.endsWith('svg')?'image/svg+xml':'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const raw=()=>Object.fromEntries(new FormData($('editor')))
function invalidate(msg){$('report').replaceChildren();$('status').textContent=typeof msg==='string'?msg:t('Hitung ulang setelah perubahan.','Recalculate after editing.')}
function parse(){
 const v=raw()
 for(const el of $('editor').querySelectorAll('input[type=number]'))v[el.name]=el.value===''?null:el.valueAsNumber
 for(const k of ['absolute','closed'])v[k]=v[k]==='true'
 v.segments=v.segments.trim().split(/\r?\n/).map(row=>{
 const a=row.split(',').map(x=>x.trim());if(a.length!==7||a.some(x=>!x))throw Error(t('Periksa 7 kolom pipa','Check 7 pipe columns'))
 return Object.fromEntries(pipes.map((k,i)=>[k,i<2?a[i]:Number(a[i])]))
 })
 if(!(v.limit>0&&v.duty>0&&v.margin>=0&&v.segments.length<=100))throw Error('Q, v > 0 · margin ≥ 0 · max 100')
 return v
}
function draw(data,markers,axis,keys,unit){
 const host=$('plot'),colors=['#146959','#b14b22','#4161a4']
 let zoom=1,offset=0
 function paint(){
 const all=data.concat(markers),max=Math.max(1,...all.map(r=>r[axis])),range=max/zoom
 offset=Math.max(0,Math.min(offset,max-range))
 const ys=data.concat(markers).flatMap(r=>keys.map(k=>r[k])).filter(Number.isFinite)
 const lo=Math.min(0,...ys),hi=Math.max(1,...ys),X=x=>64+(x-offset)*620/range,Y=y=>275-235*(y-lo)/(hi-lo)
 const grid=Array.from({length:6},(_,i)=>`<path stroke="#d3dedf" d="M64 ${275-i*47}h620"/><text x="56" y="${280-i*47}" text-anchor="end">${+(lo+i*(hi-lo)/5).toPrecision(4)}</text><text x="${64+i*124}" y="300" text-anchor="middle">${+(offset+range*i/5).toPrecision(4)}</text>`).join('')
 const paths=keys.map((k,i)=>{
 let move=true,d=''
 for(const r of data){if(!Number.isFinite(r[k])){move=true;continue}d+=(move?'M':'L')+X(r[axis])+','+Y(r[k]);move=false}
 return `<path d="${d}" stroke="${colors[i]}" stroke-width="3" fill="none"/>`
 }).join('')
 const dots=markers.map(r=>`<circle cx="${X(r.q)}" cy="${Y(r.h)}" r="5" fill="#192e41"/><text x="${X(r.q)+6}" y="${Y(r.h)-7}">${esc(r.label)}</text>`).join('')
 host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 334" font-family="system-ui" font-size="14" fill="#183948" role="img" aria-label="${esc(keys.join(' / '))}"><defs><clipPath id="viewport"><rect x="58" y="4" width="634" height="282"/></clipPath></defs>${grid}<text x="8" y="22">${unit}</text>${keys.map((k,i)=>`<text font-weight="bold" x="${100+190*i}" y="22" fill="${colors[i]}">${k}</text>`).join('')}<g clip-path="url(#viewport)">${paths}${dots}</g><text x="335" y="327">${axis==='q'?'Q (m³/h)':'x (m)'}</text></svg>`
 host.firstChild.onpointermove=e=>{
 const box=host.firstChild.getBoundingClientRect(),x=offset+range*((e.clientX-box.left)/box.width*740-64)/620
 const r=data.reduce((a,b)=>Math.abs(a[axis]-x)<Math.abs(b[axis]-x)?a:b)
 $('inspect').textContent=[axis,...keys].map(k=>k+' '+fmt(r[k])).join(' · ')
 }
 $('inspect').textContent=ys.length?t('Geser kursor untuk membaca nilai','Move pointer to inspect'):t('Data tidak tersedia','Data unavailable')
 }
 $('plus').onclick=()=>{zoom=Math.min(16,zoom*2);paint()}
 $('minus').onclick=()=>{zoom=Math.max(1,zoom/2);paint()}
 for(const [k,n] of [['left',-1],['right',1]])$(k).onclick=()=>{offset+=n*Math.max(...data.map(r=>r[axis]))/zoom*.4;paint()}
 $('svg').onclick=()=>download('pumpops.svg',host.innerHTML)
 paint()
}
function local(s){
 if(!id||typeof s!=='string')return s
 const map={
 'Single: first active unit only.':'Tunggal memakai unit aktif pertama.',
 'Affinity estimate: verify speed, trim, efficiency and limits. NPSHr withheld for changed curves.':'Periksa putaran, trim, efisiensi dan batas operasi. NPSHr tidak diproyeksikan.',
 'Ideal check valves, common headers and no branch losses. Verify isolation and reverse flow.':'Katup satu arah ideal, header bersama, rugi cabang nol. Periksa isolasi dan aliran balik.',
 'Zero interstage loss. Check casing pressure and downstream suction conditions.':'Rugi antartahap nol. Periksa tekanan rumah pompa dan kondisi isap berikutnya.',
 'Missing operating limits. Request POR and AOR from supplier.':'Minta data POR dan AOR dari pemasok.',
 'NPSHr incomplete. Verify before selection.':'Lengkapi data NPSHr sebelum memilih pompa.',
 'positive duty required':'perlu debit dan head positif','speed outside curve':'putaran di luar kurva','outside curve':'di luar kurva','insufficient head':'head kurang','nonmonotone curve':'kurva tidak monoton','unresolved speed':'putaran tidak ditemukan','verify speed':'periksa putaran',
 'outside duty':'di luar target','verify limits':'periksa batas','verify NPSH':'periksa NPSH','outside POR':'di luar POR','outside AOR':'di luar AOR',
 'NPSH shortfall':'margin NPSH kurang','No intersection':'tidak ada titik potong','No unique operating point.':'Titik operasi tidak tunggal.',
 'Multiple intersections':'beberapa titik potong','check valve closed / reverse-flow risk':'katup tertutup / risiko aliran balik','power unknown':'daya belum diketahui','upper curve limit / check runout':'batas atas kurva / periksa runout','lower curve limit':'batas bawah kurva','nonpositive NPSHa':'NPSHa nol atau negatif'
 }
 for(const [a,b] of Object.entries(map))s=s.replaceAll(a,b)
 return s
}
function run(){
 try{
 const v=parse(),design=Hydro.solve(v,v.duty)
 if(design.p1<=design.pv||design.p2<=design.pv)throw Error((id?design.warningsID:design.warnings)[0])
 const system=q=>Hydro.head(v,q),available=q=>Hydro.solve(v,q).npsha
 const a=Pumps.analyze(v.csv,system,{...v,rho:design.rho,npsha:available})
 const p=a.points.length===1?a.points[0]:null,q=p?.q??v.duty,h=Hydro.solve(v,q,p?.npshr??null,v.margin)
 const sizes=[...new Set(v.diameters.split(',').map(Number))]
 if(sizes.length>24||sizes.some(d=>!(d>0)))throw Error('1–24 IDs > 0')
 const alternatives=sizes.map(d=>{
 const r=Hydro.solve({...v,segments:v.segments.map(s=>s.side==='D'?{...s,d}:s)},v.duty)
 const vmax=Math.max(...r.segments.map(s=>s.v))
 return {d,vmax,head:r.head,loss:r.loss,kW:r.head>0?r.head*v.duty*r.rho*9.80665/36e5:null,ok:vmax<=v.limit?'✓':'×'}
 }).sort((a,b)=>a.loss-b.loss)
 const curves=a.curve.map(r=>({...r,system:system(r.q),npsha:available(r.q)}))
 if(!curves.length)curves.push({q:v.duty,system:design.head,npsha:design.npsha})
 const markers=[{q:v.duty,h:design.head,label:'Qd'},...a.points.map(r=>({...r,label:'OP'})),...a.bep.map(r=>({...r,label:'BEP '+r.id}))]
 const sheets={}
 function table(title,rows,cols){
 if(!rows.length)return ''
 const fields=cols.split(' '),data=rows.map(r=>fields.map(k=>k==='status'?local(r[k]):r[k]??null))
 sheets[title]=[fields,...data]
 return `<h2>${title}</h2><div class="scroll" tabindex="0"><table><thead><tr>${fields.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${data.map(row=>`<tr>${row.map(x=>`<td>${esc(fmt(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
 }
 const warnings=[...new Set([...(id?h.warningsID:h.warnings),...a.warnings,p?.status, h.segments.some(r=>r.v>v.limit)?t('Kecepatan melampaui batas','Velocity exceeds limit'):null].filter(Boolean))]
 const metrics={'Q · m³/h':q,'TDH · m':h.head,'NPSHa · m':h.npsha,'NPSHr · m':p?.npshr,'Δ NPSH · m':h.margin,'Grid · kW':p?.kw}
 const lineup=h.segments.map((s,i)=>({...s,n:i+1}))
 const lines=lineup.map(s=>`<button data-seg="${s.n}">${s.side}${s.n} · Ø${s.d}</button>`);lines.splice(lineup.filter(s=>s.side==='S').length,0,'<b>◉</b>')
 const fields='q h eff hydraulic shaft kw npsha npshr margin status'
 $('status').textContent=''
 $('report').innerHTML=`<div class="metrics">${Object.entries(metrics).map(([k,x])=>`<div>${k}<strong>${fmt(x)}</strong></div>`).join('')}</div>
 <article><h2>${esc(v.name)} · ${p?t('Titik operasi','Operating point'):t('Hanya debit desain','Design flow only')}</h2><p>${v.mode} · Qd ${v.duty} m³/h · Hd ${fmt(design.head)} m</p><p class="warning">${warnings.map(x=>esc(local(x))).join('<br>')}<br>${t('Konfirmasi NPSHr, rentang kerja, dan margin dengan pemasok. Hasil berupa estimasi.','Confirm NPSHr, operating limits and margin with supplier. Model estimates only.')}</p>
 <div class="bar"><button id="pdf">PDF</button><button id="xlsx">XLSX</button><button id="csv4">CSV</button><button id="json4">JSON</button>${p?.kw>0?`<a href="lifecycle.html?kw=${p.kw}&lang=${id?'id':'en'}">${t('Evaluasi biaya','Evaluate costs')} →</a>`:''}</div>
 <div class="bar"><select id="chart" aria-label="Chart"><option>Head · m</option><option>η · %</option><option>Power · kW</option><option>NPSH · m</option><option>HGL / EGL · m</option></select><button id="plus">+</button><button id="minus">−</button><button id="left">←</button><button id="right">→</button><button id="svg">SVG</button></div><div id="plot" class="scroll"></div><output id="inspect"></output><p>Qd = ${t('target','target')} · OP = ${t('operasi','operating point')} · BEP = ${t('puncak sampel per unit','sample peak per unit')}</p></article>
 <article>${table(t('Titik operasi','Operating points'),a.points,fields)}${table('BEP',a.bep,'id q h eff')}${table(t('Seleksi per unit','Individual ranking'),a.rank,'id score q h eff kw status')}
 <p>${t('Skor = η (%) × rasio debit kecil terhadap besar (operasi dan target). Skor memerlukan POR, AOR, daya, dan margin NPSH positif yang memenuhi target.','Score = efficiency (%) × lower/higher of operating and target flow. Requires POR, AOR, power and positive NPSH margin meeting target.')}</p>
 ${table(t('Katup atau VFD','Valve vs VFD'),a.controls,'id q head valve_m speed_pct valve_kW vfd_kW delta_kW status')}
 <p>${t('Setiap unit diuji sendiri pada debit desain. Delta positif berarti VFD diperkirakan memakai daya lebih kecil. Acuan memakai katup tekan tanpa VFD pada putaran input. Periksa NPSHr, batas putaran dan pendinginan motor dengan pemasok.','Each unit at design flow. Positive delta means lower modeled VFD input. Baseline uses a discharge valve without a drive at the entered speed. Confirm NPSHr, speed limits and motor cooling with the supplier.')}</p>
 ${table(t('Tahap aktif','Staging'),a.stages,'ids q h kw status')}${table(t('Beban unit','Unit loads'),p?.units??[],'id q h eff motorMin npsha npshr status')}
 <p>${t('Daya dalam kW. motorMin hanya beban poros pada titik ini. Periksa beban maksimum dan derating.','Power in kW. motorMin is shaft load here only. Check peak load and derating.')}</p></article>
 <article><div class="pipe">${lines.join(' → ')}</div><output id="segment"></output>
 ${table(t('Sifat fluida','Properties'),[h],'rho mu nu sg pv atm')}${table(t('Neraca head (m)','Head balance (m)'),[h],'staticHead pressureHead velocityHead major minor suction head minLevel')}
 ${table(t('Pipa','Pipes'),lineup,'n material d v re regime f haaland')}${table(t('Profil','Profile'),lineup,'n x major minor equivalent hgl egl surge')}
 <p>${t('x dan head dalam m, v dalam m/s. Surge (kPa) untuk penghentian seketika. Simulasi transien diperlukan untuk desain proteksi.','x and heads in m, v in m/s. Surge (kPa) assumes instant stop. Protection design requires transient analysis.')}</p>
 ${v.fluid==='water'?table(t('Suhu pada Q tetap','Fixed Q temperature'),Hydro.sensitivity(v,q).map(r=>({...r,notes:(id?r.warningsID:r.warnings).join(' ')})),'temp head npsha notes'):''}
 ${table(t('Diameter pada Q desain','Diameter at design Q'),alternatives,'d vmax head loss kW ok')}
 <p>${t('Semua pipa tekan diganti serentak. Urutan rugi terendah, kW hidraulik pada debit target. ✓ hanya untuk batas kecepatan.','All discharge IDs replaced together. Lowest loss first, hydraulic kW at target flow. ✓ checks velocity only.')}</p></article><pre class="print">${esc(JSON.stringify(raw(),null,2))}</pre>`
 sheets.Curves=[['q','h','system','eff','kw','npsha','npshr'],...curves.map(r=>[r.q,r.h,r.system,r.eff,r.kw,r.npsha,r.npshr])]
 sheets.Inputs=Object.entries(raw()).flatMap(([k,s])=>s.split('\n').map(x=>[k,x]))
 sheets.Notes=warnings.map(x=>[x])
 $('chart').onchange=()=>{
 const i=$('chart').selectedIndex
 draw(i===4?lineup:curves,i===0?markers:[],i===4?'x':'q',[['h','system'],['eff'],['kw','shaft'],['npsha','npshr'],['hgl','egl']][i],['m','%','kW','m','m'][i])
 }
 $('chart').onchange()
 document.querySelectorAll('[data-seg]').forEach(el=>el.onclick=()=>{
 const s=lineup[+el.dataset.seg-1];$('segment').textContent=`${s.material} · ${fmt(s.v)} m/s · ΔH ${fmt(s.loss)} m · Re ${fmt(s.re)}`
 })
 $('pdf').onclick=()=>window.print()
 $('csv4').onclick=()=>download('system.csv',PumpCurve.csv(Object.entries(sheets).flatMap(([k,s])=>[[k],...s,[]])))
 $('json4').onclick=()=>download('assessment.json',JSON.stringify({version:4,data:raw(),sheets},null,2))
 $('xlsx').onclick=()=>{const book=XLSX.utils.book_new();for(const [k,s] of Object.entries(sheets))XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(s),k);XLSX.writeFile(book,'system.xlsx')}
 }catch(e){invalidate(e.message)}
}
$('editor').oninput=invalidate
$('editor').onsubmit=e=>{e.preventDefault();run();$('results').scrollIntoView()}
$('lang').onclick=()=>{const v=raw();id=!id;render(v);run()}
$('save').onclick=()=>download('project.json',JSON.stringify({version:4,data:raw()},null,2))
$('reset').onclick=()=>{render(demo());run()}
render(demo());run()
