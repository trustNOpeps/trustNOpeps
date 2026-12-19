const test=require('node:test'),a=require('node:assert/strict');
const {compile,scan,fresh,event,ladder,example,clean}=require('./plc.js');
function run(src){
 const s=fresh(),p=compile(src);event(s,'start');
 return {s,step:(input={})=>{scan(s,p,input);return s.v}}
}
for(const [name,inputs,expected] of [
 ['TON',[0,1,1,1,1,0],[0,0,0,1,1,0]],
 ['TOF',[0,1,0,0,0,0],[0,1,1,1,0,0]],
 ['TP',[0,1,0,0,0,1],[0,1,1,0,0,1]],
 ['R_TRIG',[0,1,1,0,1],[0,1,0,0,1]],
 ['F_TRIG',[0,1,1,0,1],[0,0,0,1,0]]]){
 test(name+' at 100 ms intervals',()=>{
   const {step}=run('Q0 := '+name+'(I0'+(name.endsWith('TRIG')?'':',200')+');');
   a.deepEqual(inputs.map(x=>Number(step({I0:!!x}).Q0)),expected)
 })
}
test('zero time presets and non-aligned timer',()=>{
 const {step}=run('Q0 := TON(I0,0); Q1 := TOF(I0,0); M0 := TP(I0,0); M1 := TON(I0,105);');
 const v=step({I0:true});a.ok(v.Q0&&v.Q1&&!v.M0&&!v.M1);
 a.ok(!step({I0:true}).M1);a.ok(step({I0:true}).M1);a.ok(!step().Q1)
});
test('Emergency stop, release, acknowledge, reset and deliberate restart',()=>{
 const {s,step}=run(ladder(example));step({I0:true,AI:50});a.ok(s.speed>0);
 event(s,'stop','E-stop');a.equal(s.speed,0);a.equal(s.v.Q0,false);
 event(s,'ack','E-stop');a.ok(!s.ack);
 event(s,'reset');event(s,'start');a.ok(!s.enabled);
 event(s,'ack');a.ok(!s.enabled);event(s,'reset');a.ok(!s.enabled);
 a.throws(()=>step({I0:true}));event(s,'start');a.ok(!step().Q0);a.ok(step({I0:true}).Q0)
});
test('Ladder, feedback delay, latch, repeated deterministic execution',()=>{
 const scenario=()=>{
  const {s,step}=run(ladder(example));step({I0:true,AI:70});
  a.equal(s.v.FB,0);const speed=70*(1-Math.exp(-.2));a.equal(s.speed,speed);
  a.ok(step().Q0);a.equal(s.v.FB,speed);a.ok(!step({I1:true}).Q0);return s
 };a.deepEqual(scenario(),scenario());
 const edit=example.map(r=>r.slice());edit[0][0]='I2';a.ok(!run(ladder(edit)).step({I0:true}).Q0)
});
test('CTUD edge, simultaneous edges, reset',()=>{
 const {step}=run('N := CTUD(I0,5,I3,I2);');
 a.equal(step({I0:true}).N,1);a.equal(step({I0:true}).N,1);step();
 a.equal(step({I0:true,I2:true}).N,1);step();a.equal(step({I2:true}).N,0);
 a.equal(step({I0:true,I3:true}).N,0)
});
test('CTD lower limit and CTU saturation',()=>{
 const {step}=run('N := CTD(I0,1,I3);');
 a.equal(step().N,1);a.equal(step({I0:true}).N,0);step();a.equal(step({I0:true}).N,0);
 const x=run('N := CTU(I0,1,I3);');x.s.blocks[0]={last:false,n:32767};a.equal(x.step({I0:true}).N,32767)
});
test('Typed declarations, FOR, CASE, ELSIF, arithmetic, scaling, PID',()=>{
 const {step}=run('VAR J : INT; END_VAR FOR J := 1 TO 3 DO N := N+J; END_FOR; CASE N OF 6: Q0 := TRUE; 12: Q0 := FALSE; ELSE Q0 := FALSE; END_CASE; IF I1 THEN X := 0; ELSIF Q0 THEN X := SCALE(AI,4,20,0,100); ELSE X := 5; END_IF; AQ := LIMIT(0,PID(60,X,2,0,0),100);');
 const v=step({AI:12});a.equal(v.N,6);a.equal(v.X,50);a.equal(v.AQ,20);a.ok(!step().Q0)
});
test('Retained R0 only',()=>{
 const {step,s}=run('R0 := SET(I0,R0); M0 := I0;');step({I0:true});event(s,'reset');a.ok(s.v.R0&&!s.v.M0)
});
test('Bad reference, unsafe syntax, types, duplicate writes and runtime faults',()=>{
 for(const src of ['Q0:=window.alert(1);','Q0:=UNKNOWN;','Q0:=1;','Q0:=I0; Q0:=I1;','I0:=TRUE;','WHILE TRUE DO END_WHILE;','VAR N:BOOL; END_VAR'])a.throws(()=>compile(src));
 for(const src of ['Q0:=TRUE; X:=1/0;','N:=32768;','Q0:=TON(TRUE,-1);','Q0:=I0; IF TRUE THEN Q0:=TRUE; END_IF;','AQ:=101;','FOR N:=1 TO 64 DO FOR N:=1 TO 64 DO X:=0; END_FOR; END_FOR;']){
   const {s,step}=run(src);a.throws(()=>step());a.ok(s.trip&&!s.v.Q0&&!s.enabled);a.equal(s.scans,0)
 }
 a.equal(clean({rows:[['<script>']],st:''}),null)
});
