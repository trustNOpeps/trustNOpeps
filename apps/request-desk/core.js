(function(root){
'use strict';
const currencies={IDR:0,USD:2,EUR:2,SGD:2,AUD:2,GBP:2};
const stages=['draft','requested','received','evaluated','selected'];
function str(v,max,required=false){if(typeof v!=='string'||v.length>max||required&&!v.trim())throw Error('Teks tidak valid (maks '+max+' karakter).');return v.trim();}
function decimal(v,places,max,min=0){const s=String(v);if(!/^\d+(?:\.\d+)?$/.test(s)||s.split('.')[1]?.length>places)throw Error('Angka tidak valid; maksimal '+places+' desimal.');const [a,b='']=s.split('.');const n=Number(a+b.padEnd(places,'0'));if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Angka di luar batas.');return n;}
function validateItem(i){return {name:str(i.name,120,true),quantity:decimal(i.quantity,3,1000000000,1)/1000,unit:str(i.unit,30,true),specification:str(i.specification??'',1000)};}
function cell(v){let s=String(v??'');if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s)||/^[\s]*[＝＋－＠]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
function csv(rows){return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n');}
function toCSV(items){return csv([['Nama barang','Jumlah','Satuan','Spesifikasi'],...items.map(validateItem).map(i=>[i.name,i.quantity,i.unit,i.specification])]);}
function parseCSV(input){if(typeof input!=='string'||input.length>1000000)throw Error('CSV maksimal 1 MB.');let s=input.replace(/^\uFEFF/,''),rows=[],row=[],v='',mode=0;function push(){row.push(v);v='';mode=0;}function end(){push();rows.push(row);row=[];if(rows.length>101)throw Error('Maksimal 100 barang.');}
for(let j=0;j<s.length;j++){let c=s[j];if(mode===1){if(c==='"'){if(s[j+1]==='"'){v+='"';j++;}else mode=2;}else v+=c;continue;}if(c===','){push();continue;}if(c==='\r'||c==='\n'){if(c==='\r'&&s[j+1]==='\n')j++;end();continue;}if(mode===2)throw Error('CSV: karakter setelah kutip penutup.');if(c==='"'){if(v)throw Error('CSV: kutip tidak valid.');mode=1;}else v+=c;}
if(mode===1)throw Error('CSV: kutip tidak tertutup.');if(row.length||v||mode===2)end();const header=rows.shift();if(!header||header.join('|')!=='Nama barang|Jumlah|Satuan|Spesifikasi'||!rows.length)throw Error('Gunakan header template dan minimal satu barang.');return parseRows([header,...rows]);}
function parseRows(rows){if(!Array.isArray(rows)||rows.length<2||rows.length>101||rows[0].join('|')!=='Nama barang|Jumlah|Satuan|Spesifikasi')throw Error('Gunakan template 4 kolom, maksimal 100 barang.');return rows.slice(1).map(r=>{if(!Array.isArray(r)||r.length!==4)throw Error('Data harus 4 kolom.');return validateItem({name:r[0],quantity:r[1],unit:r[2],specification:r[3]});});}
function summary(items){return {lines:items.length,units:new Set(items.map(i=>i.unit.toLowerCase())).size};}
function fresh(){return {schemaVersion:2,project:'RFQ baru',company:'',reference:'',currency:'IDR',stage:'draft',items:[],suppliers:[],quotes:[],weights:[50,25,25],selected:'',notes:''};}
function id(v){if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(v))throw Error('ID tidak valid.');return v;}
function integer(v,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Nilai angka di luar batas.');return v;}
function money(v,currency){if(!Object.hasOwn(currencies,currency))throw Error('Mata uang tidak didukung.');return decimal(v,currencies[currency],1000000000000);}
function divide(a,b){return (a+b/2n)/b;}
function totals(items,q){if(!items.length||q.prices.length!==items.length||q.prices.some(p=>p===null))return null;let subtotal=0n;for(let i=0;i<items.length;i++){const qty=BigInt(decimal(items[i].quantity,3,1000000000,1));subtotal+=divide(qty*BigInt(q.prices[i]),1000n);}
const discount=divide(subtotal*BigInt(q.discount),10000n),net=subtotal-discount+BigInt(q.shipping),tax=divide(net*BigInt(q.tax),10000n),total=net+tax;if([subtotal,discount,net,tax,total].some(v=>v>BigInt(Number.MAX_SAFE_INTEGER)))throw Error('Total terlalu besar.');return {subtotal:Number(subtotal),discount:Number(discount),shipping:q.shipping,tax:Number(tax),total:Number(total)};}
function validate(raw){if(!raw||typeof raw!=='object')throw Error('Backup tidak valid.');if(raw.schemaVersion===1){if(!Array.isArray(raw.items))throw Error('Backup lama tidak valid.');return validate({...fresh(),items:raw.items.map((i,n)=>({...validateItem(i),id:'legacy-'+n}))});}if(raw.schemaVersion!==2)throw Error('Versi backup tidak didukung.');
if(!Object.hasOwn(currencies,raw.currency)||!stages.includes(raw.stage))throw Error('Mata uang atau status tidak valid.');if(!Array.isArray(raw.items)||raw.items.length>100||!Array.isArray(raw.suppliers)||raw.suppliers.length>50||!Array.isArray(raw.quotes)||raw.quotes.length>50)throw Error('Batas data terlampaui.');
let items=raw.items.map(i=>({...validateItem(i),id:id(i.id)})),suppliers=raw.suppliers.map(s=>({id:id(s.id),name:str(s.name,120,true),contact:str(s.contact??'',200),notes:str(s.notes??'',1000)}));if(new Set(items.map(i=>i.id)).size!==items.length||new Set(suppliers.map(s=>s.id)).size!==suppliers.length)throw Error('ID ganda.');
let quotes=raw.quotes.map(q=>{if(!suppliers.some(s=>s.id===q.supplier)||!Array.isArray(q.prices)||q.prices.length!==items.length)throw Error('Penawaran tidak cocok dengan daftar barang.');const a={supplier:q.supplier,prices:q.prices.map(p=>p===null?null:integer(p,0,1e12)),discount:integer(q.discount,0,10000),tax:integer(q.tax,0,10000),shipping:integer(q.shipping,0,1e12),lead:integer(q.lead,0,3650),quality:integer(q.quality,0,100),responsive:q.responsive===true,notes:str(q.notes??'',1000)};totals(items,a);return a;});if(new Set(quotes.map(q=>q.supplier)).size!==quotes.length)throw Error('Penawaran ganda.');
if(!Array.isArray(raw.weights)||raw.weights.length!==3)throw Error('Bobot tidak valid.');const weights=raw.weights.map(w=>integer(w,0,100));if(!weights.some(Boolean))throw Error('Bobot tidak boleh semuanya nol.');const selected=str(raw.selected??'',64);if(selected&&!quotes.some(q=>q.supplier===selected&&q.responsive&&totals(items,q)))throw Error('Pilihan harus penawaran lengkap dan responsif.');if(raw.stage==='selected'&&!selected)throw Error('Pilih pemasok terlebih dahulu.');
return {schemaVersion:2,project:str(raw.project,120,true),company:str(raw.company??'',120),reference:str(raw.reference??'',80),currency:raw.currency,stage:raw.stage,items,suppliers,quotes,weights,selected,notes:str(raw.notes??'',2000)};}
function compare(p){const rows=p.quotes.map(q=>({q,s:p.suppliers.find(s=>s.id===q.supplier),cost:totals(p.items,q)}));const eligible=rows.filter(r=>r.cost&&r.q.responsive);const minCost=Math.min(...eligible.map(r=>r.cost.total)),minLead=Math.min(...eligible.map(r=>r.q.lead)),w=p.weights,sum=w.reduce((a,b)=>a+b,0);for(const r of rows){if(!eligible.includes(r)){r.score=null;continue;}const cost=r.cost.total===0?100:100*minCost/r.cost.total,lead=r.q.lead===0?100:100*minLead/r.q.lead;r.score=(cost*w[0]+lead*w[1]+r.q.quality*w[2])/sum;}return rows.sort((a,b)=>(b.score??-1)-(a.score??-1)||a.s.name.localeCompare(b.s.name));}
function report(p, lang = 'id') {
  const en = lang === 'en';
  const labels = en ? ['Draft','Requested','Received','Evaluated','Selected'] :
    ['Draf','Permintaan terkirim','Penawaran diterima','Selesai dinilai','Pemasok terpilih'];
  return [
    en ? 'REQUEST DESK / RFQ DRAFT' : 'REQUEST DESK / DRAF PERMINTAAN HARGA',
    p.project, p.company, p.reference, 'Status: ' + (labels[stages.indexOf(p.stage)] || p.stage),
    (en ? 'Currency: ' : 'Mata uang: ') + p.currency, '',
    en ? 'Please quote the following items, including specifications, quote validity and delivery times.' :
      'Mohon sertakan harga, spesifikasi, masa berlaku penawaran, dan waktu pengiriman untuk barang berikut.',
    ...p.items.map((i,n) => (n+1)+'. '+i.name+' ('+i.quantity+' '+i.unit+')\n   '+i.specification),
    '', p.notes, en ? 'This request is neither a purchase order nor a contract.' :
      'Permintaan ini belum mengikat sebagai pesanan atau kontrak.'
  ].filter((x,i) => x || i>5).join('\n');
}
const api={currencies,stages,validateItem,toCSV,parseCSV,parseRows,csv,summary,fresh,validate,money,decimal,totals,compare,report};if(typeof module==='object')module.exports=api;else root.RequestDesk=api;
})(globalThis);
