(()=>{
'use strict'
const $=k=>document.getElementById(k),M=window.modules,keys=Object.keys(M),key='haammkaki.lab.1'
const fresh=name=>({version:1,name,revision:0,station:'line',data:{}})
let list=[],id=false,cleanup,undo=[],redo=[],blocked=false
const tr=(en,indo)=>id?indo:en
function verify(p){
 if(p?.version===0&&p.settings)p={...fresh(p.name),data:p.settings}
 if(p?.version!==1||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Number.isSafeInteger(p.revision)||p.revision<0||!keys.includes(p.station)||!p.data||Array.isArray(p.data)||typeof p.data!=='object'||Object.keys(p.data).some(k=>!keys.includes(k)||!M[k].valid(p.data[k])))throw Error('Invalid project')
 return {...fresh(p.name),station:p.station,data:p.data,revision:p.revision}
}
try{const s=JSON.parse(localStorage.getItem(key));if(s){list=s.list.map(verify);id=s.id===true}}catch{blocked=true}
if(!list.length)list.push(fresh('Workshop 01'))
const current=()=>list[0]
function persist(){
 let msg=tr('Saved locally','Tersimpan lokal')
 try{if(blocked)throw Error();localStorage.setItem(key,JSON.stringify({list,id}))}
 catch{msg=tr('Memory only · export a backup','Hanya di memori · ekspor cadangan')}
 $('status').textContent='R'+current().revision+' · '+msg
 $('back').disabled=!undo.length;$('next').disabled=!redo.length
}
function save(k,d){
 const p=current()
 if(!M[k].valid(d)){ $('status').textContent=tr('Invalid settings · unsaved','Pengaturan tidak valid · belum disimpan');return }
 if(JSON.stringify(d)===JSON.stringify(p.data[k]))return
 undo.push(structuredClone(p));if(undo.length>50)undo.shift()
 redo=[];p.data[k]=structuredClone(d);p.revision++;persist()
}
function button(parent,label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;$(parent).append(b);return b}
function mount(){
 cleanup?.();$('station').replaceWith($('station').cloneNode(false))
 const p=current(),k=p.station
 document.documentElement.lang=id?'id':'en'
 $('tag').textContent=tr('SIMULATION ONLY','HANYA SIMULASI')
 $('lang').textContent=id?'English':'Indonesia'
 $('wide').textContent=tr('Full screen','Layar penuh')
 $('wide').hidden=!document.fullscreenEnabled
 $('files').textContent=$('manager').textContent=tr('Projects','Proyek')
 $('report').textContent=tr('Print / PDF','Cetak / PDF')
 $('export').textContent=tr('Export','Ekspor')
 $('back').title=tr('Undo','Urungkan');$('next').title=tr('Redo','Ulangi')
 $('recent').setAttribute('aria-label',tr('Recent projects','Proyek terakhir'))
 $('recent').replaceChildren(...list.map((x,i)=>new Option(x.name,i)))
 $('tabs').replaceChildren()
 keys.forEach((n,i)=>{const b=button('tabs',M[n].title[+id],()=>{if(n!==k){p.station=n;mount()}})
 const num=document.createElement('span');num.textContent='0'+(i+1);b.prepend(num)
 if(k===n)b.setAttribute('aria-current','page')})
 $('hint').textContent={
 line:tr('Run a cycle, inject a fault and check how recovery affects throughput.','Jalankan siklus, picu gangguan, lalu amati dampak pemulihan pada laju produksi.'),
 control:tr('Change one gain at a time. Compare tracking error and overshoot.','Ubah satu penguatan tiap kali. Bandingkan galat dan lonjakan respons.'),
 plc:tr('Switch I0 on and step through the scan. Inspect outputs before running continuously.','Aktifkan I0 dan jalankan satu siklus. Periksa keluaran sebelum menjalankan simulasi kontinu.'),
 io:tr('Compare raw signals with scaled values and test a failed sensor.','Bandingkan sinyal mentah dengan hasil konversi dan uji kegagalan sensor.'),
 sizing:tr('Check the load and supply assumptions before selecting parts.','Periksa asumsi beban dan suplai sebelum memilih komponen.')
 }[k]
 $('guide').textContent=tr('Quick guide','Panduan')
 $('warning').textContent=tr('Educational models only. Never connect to machinery.','Model untuk pembelajaran. Jangan hubungkan ke mesin.')
 let initializing=true
 cleanup=M[k].mount($('station'),id,d=>{
   if(initializing){if(!p.data[k]&&M[k].valid(d))p.data[k]=structuredClone(d)}
   else save(k,d)
 },structuredClone(p.data[k]))
 initializing=false
 persist()
}
function open(p){list.unshift(p);undo=[];redo=[];mount()}
$('recent').onchange=e=>open(list.splice(+e.target.value,1)[0])
$('wide').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('lang').onclick=()=>{id=!id;mount()}
function move(a,b){if(!a.length)return;const x=a.pop();b.push(current());x.revision=current().revision+1;list[0]=x;mount()}
$('back').onclick=()=>move(undo,redo);$('next').onclick=()=>move(redo,undo)
$('report').onclick=()=>{document.title=current().name+' · R'+current().revision+' · Automation Engineering Lab';window.print()}
function menu(title){$('manager').textContent=title;$('ops').replaceChildren();$('panel').showModal()}
function op(label,fn){button('ops',label,()=>{$('panel').close();fn()})}
$('guide').onclick=()=>{
 menu(tr('Quick guide','Panduan'))
 $('ops').textContent=tr('Modules run independently. Switching tabs or language restarts the simulation. Valid project settings are saved in this browser. Export JSON to restore settings on another device. Pause before printing. Alt + 1–5 switches tools.','Tiap modul berjalan mandiri. Berpindah modul atau bahasa mengulang simulasi. Pengaturan valid tersimpan di peramban ini. Ekspor JSON untuk melanjutkan di perangkat lain. Jeda sebelum mencetak. Alt + 1–5 untuk berpindah alat.')
}
$('files').onclick=()=>{
 menu($('files').textContent)
 const named=(name,fn)=>{let v=prompt(tr('Project name','Nama proyek'),name)?.trim();if(v&&v.length<=80)fn(v);else if(v)alert(tr('Maximum 80 characters','Maksimal 80 karakter'))}
 op(tr('New','Baru'),()=>named('Workshop '+(list.length+1),n=>open(fresh(n))))
 op(tr('Save as copy','Simpan salinan'),()=>named(current().name+' (2)',n=>open({...structuredClone(current()),name:n})))
 op(tr('Rename','Ubah nama'),()=>named(current().name,n=>{current().name=n;current().revision++;mount()}))
 op(tr('Import JSON','Impor JSON'),()=>$('upload').click())
 op(tr('Delete','Hapus'),()=>{if(confirm(tr('Delete ','Hapus ')+current().name+'?')){list.shift();open(list.shift()||fresh('Workshop 01'))}})
}
$('upload').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{if(f.size>524288)throw Error();open(verify(JSON.parse(await f.text())))}
 catch{alert(tr('Invalid project or file over 512 KiB','Proyek tidak valid atau berkas melebihi 512 KiB'))}
}
$('export').onclick=()=>{menu($('export').textContent);window.exportsLab(op,current(),$('station'),id)}
document.addEventListener('keydown',e=>{if(e.altKey&&/^[1-5]$/.test(e.key)&&!$('panel').open)$('tabs').children[e.key-1]?.click()})
mount()
})()

