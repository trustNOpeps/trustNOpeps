const {test}=require('node:test'), assert=require('node:assert/strict');
const {header,parse,review}=require('../apps/pumpops/maintenance.js');
const one='2025-01-01T00:00:00Z,100,200,10,2,50,0,0';
const two='2025-01-02T00:00:00Z,90,195,11,3,53,0,0';
const three='2025-01-03T00:00:00Z,80,180,12,4,56,1,1';
const ref=['100','200','10','3','55','5'];
test('Sort inspection history and screen against entered equipment limits',()=>{
 const data=parse([header,three,two,one].join('\r\n'));
 assert.equal(data[0].v[0],100);
 const report=review(data,ref);
 assert.deepEqual(report.flags,Array(7).fill(true));
 assert.equal(report.causes.length,6);
 assert.deepEqual(review(data.slice(0,1),ref).flags,Array(7).fill(false));
});
test('Missing measurements and missing limits are not passes',()=>{
 const rows=parse(header+'\n2025-01-01T00:00:00Z,0,,,,,,');
 assert.deepEqual(review(rows,ref).flags,[true,null,null,null,null,null,null]);
 assert.deepEqual(review(rows,Array(6).fill('')).flags,Array(7).fill(null));
 assert.throws(()=>review(rows,[...ref.slice(0,5),'100']));
});
test('Reject malformed, duplicate and injected readings',()=>{
 for(const line of [one+'\n'+one,one.replace('01-01','02-30'),one.replace('100','=1+1'),one.replace('100','Infinity'),one.slice(0,-1)+'2',one+',note'])assert.throws(()=>parse(header+'\n'+line));
});
