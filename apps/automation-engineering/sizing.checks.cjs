const {test}=require('node:test'),assert=require('node:assert/strict');
const {motor,cylinder,transition,defaults,motors,fluid,valid}=require('./sizing.js');
const m=defaults(motors),c=defaults(fluid);
function near(actual,expected,tol=1e-8){assert.ok(Math.abs(actual-expected)<=tol,actual+' vs '+expected);}
test('02 / 50 mm cylinder at 6 bar and 90% efficiency',()=>{
 const y=cylinder(c);
 near(y.area,1963.49540849);
 near(y.ideal,1178.10,0.005);
 near(y.force,1060.28752,1e-5);
 near(y.absolute,7.01325);
 near(y.consumption/y.volume,6.9215396,1e-6);
 assert.ok(y.retract<y.force);
 near(cylinder({...c,bore:y.minBore}).force,960);
});
test('Fluid power, stalls, losses, spring return and invalid inputs',()=>{
 const h=cylinder({...c,medium:'Oil',loss:1});
 near(h.power,120);
 assert.equal(h.consumption,null);
 near(h.force,883.57293382);
 assert.equal(cylinder({...c,load:1200}).cycle,null);
 assert.equal(cylinder({...c,action:'1'}).retract,null);
 for(const patch of [{flow:0},{bore:16},{loss:6},{pressure:Infinity},{mech:101}])assert.throws(()=>cylinder({...c,...patch}));
});
test('03 / shaft torque and 04 / synchronous speed',()=>{
 const y=motor({...m,rpm:1500});
 near(y.torque,9.5493,0.00005);
 assert.equal(y.sync,1500);
 assert.equal(y.slip,0);
 near(y.cost,20000);
 near(y.current,2.83014838,1e-6);
 near(motor({...m,method:'Y/Δ'}).start,2*y.current);
});
test('Motor model selection and validation',()=>{
 near(motor({...m,phase:'1',pf:1}).current,4.16666667);
 const dc=motor({...m,phase:'DC',method:'DC',volt:24});
 near(dc.current,69.44444444);
 assert.equal(dc.sync,null);
 for(const patch of [{phase:'DC'},{poles:3},{rpm:0},{efficiency:101},{pf:NaN}])assert.throws(()=>motor({...m,...patch}));
});
test('Starter break before make, reverse interlock, latched trip, reset and jog',()=>{
 let s='OFF';
 for(const [command,expected] of [['F','F Y'],['R','F Y'],['next','F GAP'],['next','F Δ'],['trip','TRIP'],['stop','TRIP'],['F','TRIP'],['reset','OFF'],['next','OFF'],['jog','JOG'],['release','OFF']]){
  s=transition(s,command,'Y/Δ');assert.equal(s,expected);
 }
});
test('Project import validation',()=>{
 const data={values:{...m,...c},items:{M1:['1','','','']}};
 assert.ok(valid(data));assert.ok(!valid({}));data.items.M1[0]='-1';assert.ok(!valid(data));
});
