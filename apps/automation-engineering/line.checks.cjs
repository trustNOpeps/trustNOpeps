const {create,act,scan,stats,replay}=require('./line.js')
const test=require('node:test'),assert=require('node:assert/strict')
function run(k,opt={}){const s=create({caseNo:k,...opt});act(s,'start');return s}
function wait(s,n){for(let i=0;i<n;i++)scan(s);return s}
test('Sorter indexes three pieces, classifies the third and actuates Y1',()=>{
 const s=wait(run(1),181)
 assert.equal(s.total,2);assert.equal(s.a,1)
 wait(s,27);assert.equal(s.total,3);assert.equal(s.reject,1)
})
test('Dose tolerance and fill time',()=>{
 for(const [flow,bad] of [[250,0],[255,0],[260,1],[240,1]]){
  const s=wait(run(3,{flow}),101); assert.equal(s.total,1);assert.equal(s.reject,bad)
 }
})
test('A+ B+ A- B- and end switches',()=>{
 const s=run(4)
 for(const expected of [[1,0],[1,1],[0,1],[0,0]]){wait(s,12);assert.deepEqual([s.a,s.b],expected)}
 assert.equal(s.total,1)
})
test('Buffer bounded, M2 limits rate, OEE reconciles',()=>{
 const s=wait(run(8),320);assert.equal(s.total,10);assert.equal(s.queue,3)
 assert.equal(stats(s).oee,300/320)
})
test('Jam trip after one second, ACK and reset cannot restart; replay matches',()=>{
 const s=wait(run(1),10);act(s,'JAM');wait(s,19);assert.equal(s.trip,'')
 scan(s);assert.equal(s.trip,'JAM')
 act(s,'ack');act(s,'reset');act(s,'start');assert.equal(s.run,false)
 wait(s,40);act(s,'clear');act(s,'reset');assert.equal(s.run,false);assert.equal(stats(s).mttr,2)
 act(s,'start');wait(s,90);assert.deepEqual(replay(s.actions,s.n,s.c),s)
})
test('Immediate stop and guard inhibit startup; undefined quality before first item',()=>{
 for(const f of ['GUARD','POWER','STOP','OVERLOAD']){
  const s=create();act(s,f);act(s,'start');assert.equal(s.run,false);assert.equal(stats(s).quality,null)
 }
})
test('Cylinder and valve watchdogs',()=>{
 for(const [n,f] of [[4,'LIMIT'],[4,'AIR'],[3,'VALVE'],[1,'PE_LOW']]){
  const s=run(n);act(s,f);wait(s,100);assert.equal(s.trip,f);assert.equal(s.total,0)
 }
})

test('E-stop never overwrites the original cause',()=>{
 const s=run(4);act(s,'AIR');wait(s,20);act(s,'ack');act(s,'STOP')
 assert.equal(s.ack,false);act(s,'clear');act(s,'ack');act(s,'reset')
 assert.equal(s.fault,'AIR');assert.equal(s.trip,'AIR')
 act(s,'clear');act(s,'reset');assert.equal(s.run,false);assert.equal(s.trip,'')
})
test('PE1 low blocks indexing at all allowed speeds',()=>{
 for(let i=2;i<=20;i++){
  const s=run(1,{speed:i/20});act(s,'PE_LOW');wait(s,220);assert.equal(s.trip,'PE_LOW')
  act(s,'clear');act(s,'ack');act(s,'reset');act(s,'start');wait(s,100)
  assert.ok(s.total>=1)
 }
})
test('09 / 300000 scheduled scans at 30 scans per cycle',()=>{
 const v=stats({...create({caseNo:8}),n:300000,up:270000,total:8550,reject:171})
 assert.deepEqual([v.availability,v.performance,v.quality,v.oee],[.9,.95,.98,.8379])
})
