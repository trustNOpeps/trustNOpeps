/* Independent signal bench. All device and bus operations stay in memory. */
(() => {
"use strict";
const sensors = [
 ["Ultrasonic","Ultrasonik","cm",0,400],
 ["Temperature","Suhu","°C",-50,150], ["Pressure","Tekanan","kPa",0,1000],
 ["Flow","Debit","L/s",0,20], ["Level","Ketinggian","m",0,5],
 ["Encoder","Enkoder","rpm",0,3000], ["Load cell","Sel beban","N",0,5000],
 ["Inductive","Induktif","bit",0,1], ["Capacitive","Kapasitif","bit",0,1],
 ["Photoelectric","Fotoelektrik","bit",0,1], ["Limit switch","Sakelar batas","bit",0,1]
];
const boards = ["Uno R3","Mega 2560","ESP32 DevKit (classic)"];
const pins = b => b===2 ? [4,13,14,16,17,18,19,21,22,23,25,26,27,32,33] :
 Array.from({length:b===1?52:12},(_,i)=>i+2);
const pinKeys=["trig","echo","servo","led"];
const defaults={sensor:0,mode:0,raw:5,value:25,bits:12,gain:1,offset:0,noise:0,
 tau:0,band:0,threshold:30,hyst:3,delay:1,fault:0,
 unit:1,addr:0,kind:0,word:1,latency:40,timeout:500,loss:0,bad:0,
 board:0,trig:7,echo:8,servo:9,led:13,cm:20,limit:30,margin:3};
const bounds={sensor:[0,10],mode:[0,2],raw:[-100,100,.001],value:[-10000,10000,.001],
 bits:[8,16],gain:[0,10,.001],offset:[-10000,10000,.001],noise:[0,50,.01],
 tau:[0,30,.01],band:[0,5000,.001],threshold:[-10000,10000,.001],
 hyst:[0,5000,.001],delay:[1,100],fault:[0,3],unit:[1,247],addr:[0,65535],
 kind:[0,1],word:[0,65535],latency:[0,5000],timeout:[1,5000],
 loss:[0,100],bad:[0,1],board:[0,2],trig:[2,53],echo:[2,53],servo:[2,53],led:[2,53],
 cm:[0,450,.1],limit:[2,380,.1],margin:[0,20,.1]};
function valid(k,x){
 const [lo,hi,step]=bounds[k];
 return Number.isFinite(x)&&x>=lo&&x<=hi&&(step!==undefined||Number.isInteger(x));
}
function normalize(input){
 const c={...defaults};
 for(const k of Object.keys(c)) if(valid(k,input?.[k])) c[k]=input[k];
 if(pinKeys.some(k=>!pins(c.board).includes(c[k]))) Object.assign(c,{trig:18,echo:19,servo:21,led:22});
 return c;
}
function scale(c){
 const [,,unit,lo,hi]=sensors[c.sensor], digital=c.sensor>=7;
 const min=digital?0:c.mode===0?4:0, max=digital?1:c.mode===0?20:10;
 const levels=digital?1:2**c.bits-1;
 return {unit,lo,hi,min,max,levels,step:(hi-lo)/(max-min)*max/levels,
 signal:digital?"bit":c.mode===0?"mA":"V"};
}
function sample(c,prev={},random=Math.random){
 const {min,max,lo,hi,levels}=scale(c);
 const target=c.mode===2?min+(c.value-lo)*(max-min)/(hi-lo):c.raw;
 const raw=c.fault===1?0:c.fault===2?max:c.fault===3?min:
  target+(random()*2-1)*(max-min)*c.noise/100;
 const code=Math.max(0,Math.min(levels,Math.round(raw/max*levels)));
 const error=c.fault||((raw<min||raw>max)?4:0);
 if(error) return {raw,code,error,on:false,count:0};
 const measured=(lo+(code*max/levels-min)*(hi-lo)/(max-min))*c.gain+c.offset;
 const filtered=prev.filtered==null?measured:prev.filtered+(measured-prev.filtered)*(.1/(c.tau+.1));
 const out=prev.out==null||Math.abs(filtered-prev.out)>=c.band?filtered:prev.out;
 let on=!!prev.on;
 const wanted=on?out>=c.threshold-c.hyst:out>=c.threshold;
 let count=on===wanted?0:(prev.count||0)+1;
 if(count>=c.delay){on=wanted;count=0;}
 return {raw,code,error,filtered,out,on,count};
}
function transact(c,bus,write,r=Math.random()){
 const key=c.unit+"/"+c.kind+"/"+c.addr;
 const fn=c.kind?(write?"05":"01"):(write?"06":"03");
 const ms=r<c.loss/100||c.latency>c.timeout?c.timeout:c.latency;
 if(r<c.loss/100||c.latency>c.timeout) return {key,fn,ms,error:1};
 if(c.bad) return {key,fn,ms,error:2};
 if(write&&c.kind&&c.word>1) return {key,fn,ms:0,error:3};
 if(write) bus.set(key,c.word);
 return {key,fn,ms,value:bus.get(key)??0,error:0};
}
function gate(cm,limit,margin,on){
 return cm>=2&&cm<=400&&(on?cm<=limit+margin:cm<=limit);
}
function sketch(c){
 if(new Set(pinKeys.map(k=>c[k])).size!==4||pinKeys.some(k=>!pins(c.board).includes(c[k]))) return "";
 return `// Simulated sorting gate | ${boards[c.board]} | check electrical ratings before use
#include <${c.board===2?"ESP32Servo":"Servo"}.h>
const byte triggerPin = ${c.trig}, echoPin = ${c.echo}, armPin = ${c.servo}, lampPin = ${c.led};
Servo arm;
bool active = false;
void setup(){
  Serial.begin(9600);
  pinMode(triggerPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(lampPin, OUTPUT);
  arm.attach(armPin);
  arm.write(0);
}
void loop(){
  digitalWrite(triggerPin, LOW);
  delayMicroseconds(3);
  digitalWrite(triggerPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(triggerPin, LOW);
  unsigned long duration = pulseIn(echoPin, HIGH, 30000UL);
  float cm = duration * 0.01715f;
  active = cm >= 2 && cm <= 400 && cm <= (active ? ${(c.limit+c.margin).toFixed(3)}f : ${c.limit.toFixed(3)}f);
  arm.write(active ? 90 : 0);
  digitalWrite(lampPin, active ? HIGH : LOW);
  Serial.print(cm);
  Serial.print(" cm | ");
  Serial.println(active ? "90 deg" : "0 deg");
  delay(100);
}
`;
}
if(typeof module!=="undefined"&&module.exports){
 module.exports={normalize,sample,scale,gate,sketch,transact};return;
}
function validProject(data){
 return !!data && typeof data==="object" && !Array.isArray(data) &&
  Object.keys(data).length===Object.keys(defaults).length &&
  Object.keys(defaults).every(k=>valid(k,data[k])) &&
  pinKeys.every(k=>pins(data.board).includes(data[k]));
}
window.modules.io={valid:validProject,examples:[{...defaults}],title:["Signals & I/O","Sinyal & I/O"],mount(el,id,save,initial){
 const t=(a,b)=>id?b:a;
 let c=normalize(initial),prev={},active=false,seq=0,clock=0;
 const bus=new Map(),log=[];
 const faults=[t("Healthy","Normal"),t("Open circuit","Rangkaian putus"),t("Stuck high","Macet tinggi"),t("Stuck low","Macet rendah"),t("Outside span","Di luar rentang")];
 const $=s=>el.querySelector(s);
 const field=(k,name,opts)=> {
  const [lo,hi,step]=bounds[k];
  return '<label>'+name+(opts?'<select data-key="'+k+'">'+opts.map((x,i)=>'<option value="'+(pinKeys.includes(k)?x:i)+'" '+((pinKeys.includes(k)?x:i)===c[k]?'selected':'')+'>'+x+'</option>').join('')+'</select>':
  '<input required data-key="'+k+'" type="number" min="'+lo+'" max="'+hi+'" step="'+(step?'any':1)+'" value="'+c[k]+'">')+'</label>';
 };
 function render(){
  const {unit,signal,lo,hi,min,max,step}=scale(c);
  el.innerHTML=`<section class="card"><h3>01 · ${t("Signal conditioning","Pengolahan sinyal")}</h3>
  <div class="grid"><div>
  ${field('sensor','Sensor',sensors.map(x=>x[id?1:0]))}
  ${field("mode",t("Source","Sumber"),[c.sensor>=7?"0 / 1":"4–20 mA",c.sensor>=7?"0 / 1":"0–10 V",t("Engineering units","Satuan teknik")])}
  ${field(c.mode===2?'value':'raw',c.mode===2?unit:signal)}
  ${field("fault",t("Injected fault","Gangguan simulasi"),faults.slice(0,4))}
  <details><summary>${t("Calibration and filtering","Kalibrasi dan filter")}</summary>
  ${c.sensor<7?field('bits','ADC · bit'):''}
  ${field('gain',t('Gain','Penguatan'))}${field('offset','Offset · '+unit)}
  ${field('noise',t('Noise ± % span','Derau ± % rentang'))}${field('tau','τ · s')}
  ${field('band','Deadband · '+unit)}${field('threshold',t('Trip','Ambang')+' · '+unit)}
  ${field('hyst',t('Hysteresis','Histeresis')+' · '+unit)}${field('delay',t('Debounce · samples','Debounce · sampel'))}
  </details></div><div>
  <p>${min}–${max} ${signal} → ${lo}–${hi} ${unit}</p>
  <p class="metric" data-pv></p>
  <progress data-gauge max="1" aria-label="PV"></progress>
  <p data-info aria-live="polite"></p>
  <div class="row"><button class="primary" data-sample>+ 100 ms</button><button data-run>+ 1 s</button></div>
  <p>PV = [${lo} + (ADC × ${max}/${scale(c).levels} − ${min}) × ${(hi-lo)}/${max-min}] × ${c.gain} + ${c.offset}</p>
  <small>1 LSB ≈ ${step.toPrecision(4)} ${unit} · α = 0.1 / (τ + 0.1) · ${t("First sample initializes filter. Faults clear output.","Sampel pertama memulai filter. Gangguan mematikan keluaran.")}</small>
  </div></div></section>
  <div class="grid"><section class="card"><h3>02 · Modbus ${t("sandbox","virtual")}</h3>
  <p>${t("Local map only. Time is virtual. Retry after a fault to reconnect.","Peta lokal dengan waktu virtual. Coba lagi setelah gangguan untuk menyambung.")}</p>
  ${field("unit","Unit ID")}${field("kind",t("Type","Tipe"),["Holding · uint16","Coil · bool"])}
  ${field("addr",t("Address (zero-based)","Alamat (mulai 0)"))}${field("word",t("Write value","Nilai tulis"))}
  <details><summary>${t("Link settings","Pengaturan koneksi")}</summary>
  ${field("latency","RTT · ms")}${field("timeout","Timeout · ms")}${field("loss","Loss · %")}
  ${field("bad",t("Response","Respons"),["OK",t("Malformed","Rusak")])}</details>
  <div class="row"><button data-read>${t("Read","Baca")}</button><button data-write>${t("Write","Tulis")}</button>
  <button data-link>${t("Send ADC / bit","Kirim ADC / bit")}</button></div>
  <pre style="white-space:pre-wrap;overflow-wrap:anywhere" data-log aria-live="polite"></pre></section>
  <section class="card"><h3>07 · ${t("Ultrasonic gate","Gerbang ultrasonik")}</h3>
  <p>${t("Move an object into range to rotate the gate. Zero simulates no echo.","Dekatkan objek untuk memutar gerbang. Nol menyimulasikan hilangnya gema.")}</p>
  ${field("board",t("Board","Papan"),boards)}
  <div class="grid">${pinKeys.map(k=>field(k,k.toUpperCase(),pins(c.board))).join('')}</div>
  ${field("cm",t("Distance · cm","Jarak · cm"))}${field("limit",t("Open at or below · cm","Buka pada atau di bawah · cm"))}
  ${field("margin",t("Release margin · cm","Margin pelepasan · cm"))}
  <p data-arm aria-live="polite"></p>
  <button data-ino class="primary">${t("Download","Unduh")} Gate.ino</button>
  <details><summary>${t("Signal map & sketch","Peta sinyal dan kode")}</summary>
  <p>D${c.trig} → TRIG · ECHO → D${c.echo} · D${c.servo} → Servo · D${c.led} → LED</p>
  <p>${t("Logic diagram only. Model assumes 343 m/s and ideal distance. Serial 9600. No hardware test.","Diagram logika saja. Model mengasumsikan 343 m/s dan jarak ideal. Serial 9600. Belum diuji pada perangkat.")}</p>
  <pre data-code style="overflow:auto;max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere"></pre>
  </details></section></div>`;
  $('[data-log]').textContent=log.join('\n');
  refresh();
 }
 function refresh(){
  const {lo,hi,unit,signal}=scale(c);
  $('[data-pv]').textContent=prev.error?'—':prev.out.toFixed(3)+' '+unit;
  $('[data-gauge]').value=prev.error?0:(prev.out-lo)/(hi-lo);
  $('[data-info]').textContent=(seq/10).toFixed(1)+' s · '+prev.raw.toFixed(3)+' '+signal+' → ADC '+prev.code+' · '+faults[prev.error]+' · Q '+Number(prev.on);
  $('[data-link]').disabled=!!prev.error;
  const code=sketch(c);
  $('[data-ino]').disabled=!code;
  $('[data-code]').textContent=code;
  $('[data-arm]').textContent=!code?t("Pin conflict","Konflik pin"):((c.cm<2||c.cm>400?t("Invalid echo","Gema tidak valid"):c.cm+' cm')+' → '+(active?'90° · LED ON':'0° · LED OFF'));
 }
 function click(e){
  if(!e.target.matches("button")||el.querySelector('input:invalid'))return;
  const d=e.target.dataset;
  if('sample' in d||'run' in d){
   for(let i=0;i<('run' in d?10:1);i++){prev=sample(c,prev);seq++;}
   refresh();
  }else if('read' in d||'write' in d||'link' in d){
   if('link' in d&&prev.error)return;
   const req='link' in d?{...c,word:c.kind?Number(prev.on):prev.code}:c;
   const a=transact(req,bus,!('read' in d));
   clock+=a.ms;
   log.unshift(clock+' ms · FC'+a.fn+' · '+c.unit+':'+c.addr+' → '+([a.value,"TIMEOUT",t("Malformed","Rusak"),t("Use 0 or 1","Gunakan 0 atau 1")][a.error]));
   log.length=Math.min(8,log.length);
   $('[data-log]').textContent=log.join('\n');
  }else if('ino' in d&&sketch(c)){
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([sketch(c)],{type:'text/plain'}));
   a.download='Gate.ino';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
 }
 function change(e){
  const k=e.target.dataset.key,n=Number(e.target.value);
  if(!k||!Object.hasOwn(bounds,k))return;
  if(!e.target.checkValidity()||!valid(k,n)){e.target.reportValidity();return;}
  c[k]=n;
  if(k==='board')Object.assign(c,n===2?{trig:18,echo:19,servo:21,led:22}:{trig:7,echo:8,servo:9,led:13});
  if(k==='mode'||k==='sensor'){
   if(c.sensor>=7)c.mode=0;
   const {min,max,lo,hi}=scale(c);
   c.raw=max===1?1:(min+max)/2;c.value=(lo+hi)/2;c.threshold=c.value;c.hyst=(hi-lo)/20;
  }
  if(Object.keys(defaults).indexOf(k)<Object.keys(defaults).indexOf("unit")){
   prev=sample(c,['raw','value','noise','fault'].includes(k)?prev:{});seq++;
  }
  active=gate(c.cm,c.limit,c.margin,active);
  save({...c});
  if(['mode','sensor','board',...pinKeys,'bits','gain','offset'].includes(k)){
   const expanded=Array.from(el.querySelectorAll("details"),x=>x.open);
   render();
   el.querySelectorAll("details").forEach((x,i)=>x.open=expanded[i]);
   el.querySelector('[data-key="'+k+'"]')?.focus({preventScroll:true});
  }else refresh();
 }
 prev=sample(c);seq=1;active=gate(c.cm,c.limit,c.margin,false);
 render();
 el.addEventListener("change",change);
 el.addEventListener("click",click);
 return ()=>{el.removeEventListener("change",change);el.removeEventListener("click",click);};
}};
})();

