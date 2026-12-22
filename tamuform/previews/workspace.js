'use strict';
const byId = id => document.getElementById(id);
const labels = {
  "Inquiry workspace — Tamuform": "Ruang kerja — Tamuform",
  "LEAD WORKSPACE / PRIVATE": "RUANG KERJA / PRIVAT",
  "PIPELINE / INQUIRIES": "PROSPEK / PERMINTAAN",
  "Prospect workspace.": "Ruang kerja prospek.",
  "TOTAL INQUIRIES": "TOTAL PERMINTAAN",
  "NEW": "BARU",
  "IN PROGRESS": "DIPROSES",
  "WON": "BERHASIL",
  "Search": "Cari",
  "Name, property, email": "Nama, properti, email",
  "All statuses": "Semua status",
  "Filter": "Saring",
  "Clear": "Hapus filter",
  "PROPERTY": "PROPERTI",
  "SERVICE": "LAYANAN",
  "WEBSITE": "SITUS",
  "CLIENT MESSAGE": "PESAN KLIEN",
  "Follow-up date": "Tanggal tindak lanjut",
  "Internal notes": "Catatan internal",
  "Save changes →": "Simpan perubahan →",
  "New": "Baru",
  "Contacted": "Dihubungi",
  "Qualified": "Sesuai",
  "Proposal": "Penawaran",
  "Won": "Berhasil",
  "Lost": "Batal",
  "PORTFOLIO PREVIEW · Fictional examples ·": "DEMO PORTOFOLIO · Data fiktif ·",
  "Back to case study ↗": "Kembali ke studi kasus ↗",
  "Case study ↗": "Studi kasus ↗",
  "Export example CSV ↓": "Ekspor contoh CSV ↓",
  "Cove House · example": "Cove House · contoh",
  "Garden Stay · example": "Garden Stay · contoh",
  "Demo contact A ·": "Kontak contoh A ·",
  "Demo contact B ·": "Kontak contoh B ·",
  "Villa": "Vila",
  "Boutique Hotel": "Hotel butik",
  "Workflow": "Alur kerja",
  "Website": "Situs web",
  "We would like a bilingual website with a clearer direct-inquiry flow.": "Kami memerlukan situs dwibahasa yang memudahkan tamu menghubungi kami.",
  "Our team needs one place to review inquiries and track follow-ups.": "Tim kami perlu tempat untuk meninjau permintaan dan memantau tindak lanjut.",
  "Confirm page scope and preferred launch window.": "Konfirmasi cakupan halaman dan target peluncuran.",
  "Prepare a pilot proposal for the inquiry workflow.": "Siapkan penawaran uji coba untuk alur permintaan.",
  "Two fictional examples. The production application uses a protected server-side workspace.": "Dua contoh fiktif. Ekspor memuat semua perubahan yang sudah disimpan di tab ini.",
  "#0001 / Example record": "#0001 / Data contoh",
  "#0002 / Example record": "#0002 / Data contoh",
  "Use fictional data only. Reloading resets your edits.": "Gunakan data fiktif saja. Perubahan hilang saat halaman dimuat ulang."
};
let indonesian = new URLSearchParams(location.search).get('lang') === 'id';
const t = (en,id) => indonesian ? id : en;
const filter = byId('preview-filter');
const notice = byId('preview-status');
const nodes = [];
const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.parentElement.closest('textarea,.stage,script')) continue;
  const key=node.data.trim();
  if(Object.hasOwn(labels,key)) nodes.push([node,node.data,node.data.replace(key,labels[key])]);
}
// Do not accept input until defaults can be captured in this same task.
document.querySelectorAll('form input,form select,form textarea').forEach(field=>field.disabled=false);
const read = form => Object.fromEntries(new FormData(form));
const records = Array.from(document.querySelectorAll('.lead-card'),card=>{
  const form=card.querySelector('form');
  form.reset();
  const record={card,form,saved:read(form)};
  form.addEventListener('submit',event=>{
    event.preventDefault();
    record.saved=read(form);
    refresh(t('Saved in this tab. ','Tersimpan di tab ini. '));
  });
  return record;
});
function refresh(message=''){
  let count=0;
  const query=filter.elements.q.value.trim().toLowerCase();
  const stage=filter.elements.status.value;
  for(const {card,saved} of records){
    const badge=card.querySelector('.stage');
    badge.className='stage stage-'+saved.status;
    badge.textContent=filter.querySelector('option[value="'+saved.status+'"]').textContent;
    card.hidden=!card.querySelector('.lead-head').textContent.toLowerCase().includes(query)||!!(stage&&stage!==saved.status);
    if(!card.hidden)count++;
  }
  const stages=records.map(r=>r.saved.status);
  const counts=[records.length,stages.filter(s=>s==='new').length,stages.filter(s=>['contacted','qualified','proposal'].includes(s)).length,stages.filter(s=>s==='won').length];
  document.querySelectorAll('.metric-grid strong').forEach((el,i)=>el.textContent=counts[i]);
  notice.textContent=message+(count?t('Showing '+count+' of '+records.length+'.',count+' dari '+records.length+' ditampilkan.'):t('No matches. Clear the filters to see all records.','Tidak ada hasil. Hapus filter untuk melihat semua data.'));
}
function language(){
  document.documentElement.lang=t('en','id');
  for(const [node,en,id] of nodes) node.data=t(en,id);
  byId('switch-language').textContent=t('ID','EN');
  filter.elements.q.placeholder=t('Name, property, email','Nama, properti, email');
  document.querySelectorAll('.preview-banner a,.admin-header-right a').forEach(a=>a.href=t('../index.html','../id.html'));
  document.querySelector('.brand').href=t('./landing-en.html','./landing-id.html');
  records.forEach(({form,saved})=>{
    const field=form.elements.notes;
    const initial=field.defaultValue, translated=labels[initial];
    if(translated && [initial,translated].includes(saved.notes)){
      if(field.value===saved.notes)field.value=t(initial,translated);
      saved.notes=t(initial,translated);
    }
  });
  refresh();
}
byId('switch-language').onclick=()=>{
  indonesian=!indonesian;
  language();
  if(location.protocol!=='file:')history.replaceState(null,'','?lang='+document.documentElement.lang);
};
filter.onsubmit=e=>{e.preventDefault();refresh()};
byId('clear-filter').onclick=()=>{filter.reset();refresh();filter.elements.q.focus()};
byId('export-example').onclick=()=>{
  const quote=v=>'"'+String(v).replace(/^(?=\s*[=+@\-＝＋＠－]|[\t\r\n])/,"'").replaceAll('"','""')+'"';
  const rows=records.map(({card,saved})=>[card.querySelector('h2').textContent,saved.status,saved.followup_date,saved.notes].map(quote).join(','));
  const header=t('Property,Stage,Follow-up,Notes','Properti,Status,Tindak lanjut,Catatan');
  const url=URL.createObjectURL(new Blob(['\ufeff'+[header,...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download='tamuform-fictional-examples.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notice.textContent=t('Export includes all saved examples.','Ekspor memuat seluruh contoh yang sudah disimpan.');
};
language();
document.querySelectorAll('button[disabled]').forEach(b=>b.disabled=false);
