const {test}=require('node:test');const a=require('node:assert/strict');const C=require('./core.js');const item={id:'i',name:'Cable',quantity:2,unit:'roll',specification:'Cat 6'};
function fixture(){return {...C.fresh(),items:[item],suppliers:[{id:'s',name:'Supplier',contact:'',notes:''}],quotes:[{supplier:'s',prices:[100],discount:1000,tax:1000,shipping:20,lead:3,quality:80,responsive:true,notes:''}]};}
test('valid item',()=>a.equal(C.validateItem(item).quantity,2));
for(const [name,change] of [['blank name',{name:' '}],['zero quantity',{quantity:0}],['invalid quantity',{quantity:NaN}],['missing unit',{unit:''}],['oversized name',{name:'a'.repeat(121)}],['precision',{quantity:0.0001}]])test('rejects '+name,()=>a.throws(()=>C.validateItem({...item,...change})));
test('money rounding',()=>a.deepEqual(C.totals([item],fixture().quotes[0]),{subtotal:200,discount:20,shipping:20,tax:20,total:220}));
test('fractional quantity half-up',()=>a.equal(C.totals([{...item,quantity:0.5}],{...fixture().quotes[0],prices:[1],discount:0,tax:0,shipping:0}).total,1));
test('currency precision and invalid amount',()=>{a.equal(C.money('1.25','USD'),125);a.throws(()=>C.money('1.25','IDR'));a.throws(()=>C.money('-1','USD'));a.throws(()=>C.money('','USD'));});
test('incomplete quote excluded',()=>{const p=fixture();p.quotes[0].prices=[null];a.equal(C.compare(p)[0].score,null);});
test('nonresponsive excluded',()=>{const p=fixture();p.quotes[0].responsive=false;a.equal(C.compare(p)[0].score,null);});
test('weighted score',()=>a.equal(C.compare(fixture())[0].score,95));
test('zero cost/lead finite',()=>{const p=fixture();Object.assign(p.quotes[0],{prices:[0],shipping:0,lead:0});a.equal(C.compare(p)[0].score,95);});
test('CSV round-trip quoted values',()=>{const i={...item,specification:'a,"b"\nc'};a.deepEqual(C.parseCSV(C.toCSV([i])),[C.validateItem(i)]);});
test('CSV formula neutralized',()=>a.match(C.toCSV([{...item,name:'=1+1'}]),/"'=1\+1"/));
test('CSV malformed rejected',()=>{a.throws(()=>C.parseCSV('Nama barang,Jumlah,Satuan,Spesifikasi\n"x,1,u,x'));a.throws(()=>C.parseCSV('wrong\nx'));});
test('v1 migration',()=>a.equal(C.validate({schemaVersion:1,items:[item]}).schemaVersion,2));
test('backup round trip',()=>a.deepEqual(C.validate(JSON.parse(JSON.stringify(fixture()))),fixture()));
test('invalid backup rejected',()=>{const p=fixture();p.quotes[0].prices=[];a.throws(()=>C.validate(p));a.throws(()=>C.validate({...fixture(),weights:[0,0,0]}));a.throws(()=>C.validate({...fixture(),currency:'XYZ'}));});
test('selected requires complete responsive quote',()=>{const p=fixture();p.selected='s';p.stage='selected';a.equal(C.validate(p).selected,'s');p.quotes[0].responsive=false;a.throws(()=>C.validate(p));});
test('summary separates units',()=>a.deepEqual(C.summary([item,{...item,unit:'piece'}]),{lines:2,units:2}));
