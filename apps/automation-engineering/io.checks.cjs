const test=require('node:test');
const assert=require('node:assert/strict');
const {normalize,sample,scale,gate,sketch,transact}=require('./io.js');
test('4–20 mA endpoints, signed temperature, ADC error',()=>{
 const c=normalize({raw:4,sensor:1});
 assert.equal(sample(c).out,-50);
 assert.equal(sample({...c,raw:20}).out,150);
 assert.ok(Math.abs(sample({...c,raw:12}).out-50)<=scale(c).step/2);
 assert.equal(sample({...c,raw:3}).error,4);
});
test('engineering source converts to equivalent voltage, offset after gain',()=>{
 const c=normalize({mode:2,value:200,gain:2,offset:3});
 const v=sample(c);
 assert.equal(v.raw,5);
 assert.ok(Math.abs(v.out-403)<.1);
});
test('digital debounce, faults clear outputs, deterministic noise',()=>{
 const c=normalize({sensor:7,raw:1,threshold:.5,delay:2,hyst:.2});
 const a=sample(c),b=sample(c,a);
 assert.equal(a.on,false);assert.equal(b.on,true);
 assert.equal(sample({...c,fault:1},b).on,false);
 assert.equal(sample({...c,noise:10},b,()=>.75).error,4);
});
test('first order filter and deadband',()=>{
 const c=normalize({raw:4,tau:.9,band:45});
 const a=sample(c),b=sample({...c,raw:20},a);
 assert.equal(b.out,0);
 assert.equal(b.filtered,40);
 assert.equal(sample({...c,raw:20},b).out,76);
});
test('virtual bus address isolation and packet loss recovery',()=>{
 const c=normalize({word:1536}),m=new Map();
 transact(c,m,true);
 assert.equal(transact({...c,unit:2},m,false).value,0);
 assert.equal(transact({...c,kind:1},m,true).error,3);
 assert.equal(transact({...c,loss:100,word:0},m,true).error,1);
 assert.equal(transact({...c,timeout:1},m,false).error,1);
 assert.equal(transact({...c,bad:1},m,false).error,2);
 assert.equal(transact(c,m,false).value,1536);
});
test('gate hysteresis and no echo recovery',()=>{
 let on=false;
 assert.deepEqual([45,30,32,34,31,12,0,480,15].map(cm=>on=gate(cm,30,3,on)),[false,true,true,false,false,true,false,false,true]);
});
test('pin conflicts disable generation and untrusted values normalized',()=>{
 assert.equal(sketch(normalize({servo:7})),'');
 assert.match(sketch(normalize({board:2})),/ESP32Servo/);
 assert.match(sketch(normalize({led:"X",limit:Infinity})),/lampPin = 13/);
});
test('01 / calibrated transmitter 4-20 mA = 0-100 C',()=>{
 const c=normalize({sensor:1,gain:.5,offset:25,bits:12});
 for(const [raw,out] of [[4,0],[12,50],[20,100]])assert.equal(sample({...c,raw}).out,out)
 for(const raw of [3.99,20.01])assert.equal(sample({...c,raw}).error,4)
})
