/* Standalone educational scan engine. No host calls from user programs. */
(function () {
"use strict";
const BOOL='BOOL', INT='INT', REAL='REAL', DT=100;
const types={I0:BOOL,I1:BOOL,I2:BOOL,I3:BOOL,AUTO:BOOL,AI:REAL,FB:REAL,Q0:BOOL,Q1:BOOL,AQ:REAL,M0:BOOL,M1:BOOL,R0:BOOL,N:INT,X:REAL};
const outputs=['Q0','Q1','AQ','M0','M1','R0','N','X'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function check(ok,msg){if(!ok)throw Error(msg)}
function valid(t,x){
 check(t===BOOL?typeof x==='boolean':Number.isFinite(x)&&(t!==INT||Number.isInteger(x)&&x>=-32768&&x<=32767),'Type / range: '+t);
 return x
}
function fresh(r=false){
 const v={}; for(const [k,t] of Object.entries(types))v[k]=t===BOOL?false:0;
 v.R0=r; return {v,blocks:{},scans:0,speed:0,trip:'',ack:false,enabled:false};
}
function off(s){s.v.Q0=s.v.Q1=false;s.v.AQ=0;s.speed=0;s.enabled=false}
function event(s,cmd,fault=''){
 if(fault){off(s);s.trip=fault;s.ack=false;return}
 if(cmd==='ack'&&s.trip)s.ack=true;
 if(cmd==='reset'&&(!s.trip||s.ack))Object.assign(s,fresh(s.v.R0));
 if(cmd==='stop')off(s);
 if(cmd==='start'&&!s.trip)s.enabled=true;
}
function block(name,a,b){
 const [x,p,z,w]=a,rise=x&&!b.last,fall=!x&&b.last===true;
 b.last=x;
 if(name==='R_TRIG')return rise;
 if(name==='F_TRIG')return fall;
 if(name==='SET'||name==='RESET')return x?name==='SET':p;
 if(name==='LIMIT'){check(x<=z,'LIMIT');return Math.min(z,Math.max(x,p))}
 if(name==='SCALE'){check(a[2]!==p,'SCALE');return w+(x-p)*(a[4]-w)/(z-p)}
 if(name==='PID'){
   const err=x-p;
   const value=z*err+(b.i||0)+a[4]*(err-(b.e??err))/(DT/1000);
   b.e=err; b.i=valid(REAL,(b.i||0)+w*err*DT/1000);return value
 }
 if(name.startsWith('CT')){
   check(Number.isInteger(p)&&p>=0&&p<=32767,'PV');
   let n=b.n??(name==='CTD'?p:0);
   const down=name==='CTUD'&&w&&!b.down;b.down=w;
   if(z)n=name==='CTD'?p:0;
   else n+=(rise?(name==='CTD'?-1:1):0)-Number(down);
   b.n=Math.min(32767,Math.max(0,n));return b.n
 }
 check(Number.isInteger(p)&&p>=0&&p<=86400000,'PT (ms)');
 if(name==='TON'){b.ms=x?(rise?0:Math.min(p,b.ms+DT)):0;return x&&b.ms>=p}
 if(name==='TOF'){
   if(x){b.ms=0;return true}
   if(b.ms===undefined)return false;
   b.ms=fall?0:Math.min(p,b.ms+DT);return b.ms<p
 }
 if(b.ms!==undefined&&b.ms<p)b.ms+=DT;
 if(rise&&(b.ms===undefined||b.ms>=p))b.ms=0;
 return b.ms!==undefined&&b.ms<p
}
const signatures={R_TRIG:'B',F_TRIG:'B',SET:'BB',RESET:'BB',TON:'BN',TOF:'BN',TP:'BN',CTU:'BNB',CTD:'BNB',CTUD:'BNBB',LIMIT:'NNN',SCALE:'NNNNN',PID:'NNNNN'};
const priorities={OR:1,XOR:2,AND:3,'=':4,'<>':4,'<':4,'>':4,'<=':4,'>=':4,'+':5,'-':5,'*':6,'/':6,MOD:6};
const ops={OR:(a,b)=>a||b,XOR:(a,b)=>a!==b,AND:(a,b)=>a&&b,'=':(a,b)=>a===b,'<>':(a,b)=>a!==b,'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b,'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,MOD:(a,b)=>a%b};
function compile(source){
 check(typeof source==='string'&&source.length<=8192,'8192 chars max');
 const tokens=source.toUpperCase().match(/\/\/[^\n]*|:=|<>|>=|<=|[A-Z_][A-Z_0-9]*|\d+(?:\.\d+)?|[^\s]/g)?.filter(t=>!t.startsWith('//'))||[];
 check(tokens.length&&tokens.length<=1600,'1…1600 tokens');
 let pos=0,idx=0,depth=0;
 const peek=()=>tokens[pos], take=()=>tokens[pos++], eat=x=>peek()===x?(++pos,true):false;
 function need(x){check(eat(x),'Expected '+x+' @ '+(pos+1))}
 const vars={...types},writable=new Set(outputs);
 if(eat('VAR')){
   while(!eat('END_VAR')){
     const k=take();need(':');const t=take();need(';');
     check(/^[A-Z][A-Z0-9_]{0,23}$/.test(k)&&!own(vars,k)&&!own(signatures,k)&&![BOOL,REAL,INT,'TRUE','FALSE','IF','NOT','FOR','CASE','ELSE','ELSIF','END_IF','END_CASE','END_FOR'].includes(k)&&[BOOL,REAL,INT].includes(t),'VAR '+k);
     vars[k]=t;writable.add(k)
   }
 }
 function charge(c){
   check(--c.budget>=0,'Instruction limit');
   if(c.budget%128===0)check(Date.now()-c.start<250,'Time limit')
 }
 function node(t,f){return {t,run:c=>{charge(c);return valid(t,f(c))}}}
 function expression(min=1){
   check(++depth<=32,'Nesting');let a;const k=take();
   if(k==='('){a=expression();need(')')}
   else if(k==='NOT'||k==='-'){
     const b=expression(7);check((b.t===BOOL)===(k==='NOT'),'Unary type');a=node(b.t,c=>k==='NOT'?!b.run(c):-b.run(c))
   }else if(k==='TRUE'||k==='FALSE')a=node(BOOL,()=>k==='TRUE');
   else if(/^\d/.test(k))a=node(REAL,()=>Number(k));
   else if(own(vars,k))a=node(vars[k],c=>c.v[k]);
   else{
     check(own(signatures,k),'Reference: '+k);need('(');const args=[];
     do{args.push(expression())}while(eat(','));need(')');
     check(args.map(b=>b.t===BOOL?'B':'N').join('')===signatures[k],'Arguments: '+k);
     const id=idx++,t=k.startsWith('CT')?INT:['SCALE','LIMIT','PID'].includes(k)?REAL:BOOL;
     a=node(t,c=>{check(!c.calls.has(id),'Repeated block in loop');c.calls.add(id);return block(k,args.map(b=>b.run(c)),c.blocks[id]??={})})
   }
   while(own(priorities,peek())&&priorities[peek()]>=min){
     const op=take(),p=priorities[op],l=a,r=expression(p+1);
     check((l.t===BOOL)===(r.t===BOOL)&&(p<=3?l.t===BOOL:['=','<>'].includes(op)||l.t!==BOOL),'Operator '+op);
     a=node(p<=4?BOOL:REAL,c=>ops[op](l.run(c),r.run(c)))
   }
   depth--;return a
 }
 function statements(end,level=0){
   check(level<=12,'Nesting');const list=[],writes=new Set();
   while(peek()&&!end.includes(peek())){
     if(eat('IF')){
       const branches=[];do{
         const test=expression();check(test.t===BOOL,'IF BOOL');need('THEN');
         branches.push([test,statements(['ELSE','ELSIF','END_IF'],level+1)])
       }while(eat('ELSIF'));
       const fallback=eat('ELSE')?statements(['END_IF'],level+1):()=>{};need('END_IF');
       list.push(c=>{for(const [test,fn] of branches)if(test.run(c))return fn(c);fallback(c)})
     }else if(eat('CASE')){
       const key=expression();check(key.t!==BOOL,'CASE');need('OF');const choices=new Map();
       while(peek()!=='ELSE'&&peek()!=='END_CASE'){
         const n=Number(take());check(Number.isInteger(n)&&!choices.has(n),'CASE label');need(':');
         choices.set(n,statements(['ELSE','END_CASE','label'],level+1))
       }
       const fallback=eat('ELSE')?statements(['END_CASE'],level+1):()=>{};need('END_CASE');
       list.push(c=>(choices.get(key.run(c))||fallback)(c))
     }else if(end.includes('label')&&/^\d/.test(peek()))break;
     else if(eat('FOR')){
       const k=take();check(vars[k]===INT,'FOR INT');need(':=');const lo=Number(take());need('TO');const hi=Number(take());need('DO');
       check(Number.isInteger(lo)&&Number.isInteger(hi)&&hi>=lo&&hi-lo<64&&hi<=32767,'FOR range');
       const body=statements(['END_FOR'],level+1);need('END_FOR');
       list.push(c=>{for(let j=lo;j<=hi;j++){c.v[k]=j;body(c)}})
     }else{
       const k=take();check(writable.has(k)&&!writes.has(k),'Target / duplicate: '+k);writes.add(k);need(':=');
       const e=expression();check((vars[k]===BOOL)===(e.t===BOOL),'Type '+k);
       list.push(c=>{if(['Q0','Q1','AQ'].includes(k)){check(!c.out.has(k),'Conflict '+k);c.out.add(k)}
         if(c.images.length<32)c.images.push({...c.v});
         c.v[k]=valid(vars[k],e.run(c));c.trace.push(c.v[k])})
     }
     need(';')
   }
   return c=>{charge(c);for(const f of list)f(c)}
 }
 const run=statements([]);return {run,vars}
}
function scan(s,p,input){
 check(s.enabled&&!s.trip,'Inhibited');
 try{
   const v={...s.v},blocks=JSON.parse(JSON.stringify(s.blocks));
   for(const [k,t] of Object.entries(p.vars))if(!own(v,k))v[k]=t===BOOL?false:0;
   for(const k of ['I0','I1','I2','I3','AUTO','AI'])v[k]=valid(types[k],input[k]??(k==='AI'?0:false));
   v.FB=s.speed;
   const c={v,blocks,trace:[],images:[],start:Date.now(),budget:4096,calls:new Set(),out:new Set()};p.run(c);
   check(v.AQ>=0&&v.AQ<=100,'AQ 0…100');
   const speed=s.speed+((v.Q0?v.AQ:0)-s.speed)*(1-Math.exp(-DT/500));
   Object.assign(s,{v,blocks,speed,scans:s.scans+1,images:c.images});return c.trace
 }catch(e){event(s,'trip',e.message);throw e}
}
const tags=Object.keys(types).filter(k=>types[k]===BOOL);
const contacts=['',...tags,...tags.map(k=>'NOT '+k),'AI >= 50','FB > 1','TRUE'];
const coils=['OUT','SET','RESET','TON','TOF','TP','R_TRIG','F_TRIG','CTU','CTD','CTUD','MOVE'];
const example=[
 ['I0','Q0','NOT I1','OUT','Q0',500,'Run latch'],
 ['Q0','','','TON','Q1',500,'Drive ready'],
 ['I2','','','CTU','N',10,'Parts / I3 reset'],
 ['','','','MOVE','AQ','LIMIT(0,AI,100)','Drive %']
];
function ladder(rows){
 const used=new Set();
 return rows.map(([a,b,c,k,q,par],i)=>{
   check(!used.has(q),'#'+(i+1)+' duplicate '+q);used.add(q);
   let x='('+(a||'TRUE')+(b?' OR '+b:'')+')'+(c?' AND '+c:'');
   if(k==='MOVE'){check(/^[A-Za-z0-9_ ()<>=,+*./-]+$/.test(par)&&!String(par).includes('//'),'MOVE');x=par}
   else if(k!=='OUT')x=k+'('+x+(['SET','RESET'].includes(k)?','+q:k.startsWith('CT')?','+par+',I3'+(k==='CTUD'?',I2':''):k.endsWith('TRIG')?'':','+par)+')';
   return q+' := '+x+';'
 }).join('\n')
}
function clean(data){
 if(!data||!Array.isArray(data.rows)||data.rows.length>32||typeof data.st!=='string'||data.st.length>8192)return null;
 if(!data.rows.every(r=>Array.isArray(r)&&r.length===7&&r.slice(0,3).every(x=>contacts.includes(x))&&coils.includes(r[3])&&outputs.includes(r[4])&&['number','string'].includes(typeof r[5])&&String(r[5]).length<=120&&typeof r[6]==='string'&&r[6].length<=80))return null;
 return {rows:data.rows.map(r=>r.slice()),st:data.st,mode:data.mode==='st'?'st':'ld'}
}
if(typeof window==='undefined'){module.exports={fresh,event,compile,scan,ladder,example,clean};return}
window.modules.plc={valid:d=>!!clean(d)&&['ld','st'].includes(d.mode)&&Object.keys(d).every(k=>['rows','st','mode'].includes(k)),title:['PLC studio','Studio PLC'],mount(el,id,save,initial){
 const t=(a,b)=>id?b:a;
 const $=q=>el.querySelector(q), all=q=>Array.from(el.querySelectorAll(q));
 let data=clean(initial)||clean({rows:example,st:ladder(example)}), s=fresh(), timer=null,prog,err='',trace=[],clip=[],zoom=100;
 const history=[],redo=[];
 const button=(action,en,indo,cls='')=>'<button type="button" class="'+cls+'" data-cmd="'+action+'">'+t(en,indo)+'</button>';
 el.innerHTML='<style>.plc-work textarea{width:100%;font:14px/1.6 monospace;padding:12px;box-sizing:border-box}.plc-work .rail{border-inline:3px solid currentColor;display:flex;gap:10px;align-items:center;min-width:max-content;padding:8px;border-bottom:1px solid #79888866}.plc-work .live{background:#43805f25;color:#246144}.plc-work .rail select,.plc-work .rail input{width:auto;max-width:160px}.plc-work input[type=checkbox]{width:1.1em;height:1.1em}.plc-work pre{white-space:pre-wrap;overflow-wrap:anywhere}.plc-work .bad{color:#b23524}.plc-work .hot{background:#b8decb;color:#203b30}.plc-work .io{display:flex;align-items:center;gap:5px}.plc-work .lane{display:grid;gap:4px}.plc-work code{overflow-wrap:anywhere}</style>'+
 '<div class="plc-work"><div class="card"><div class="row">'+button('start','Run','Jalankan','primary')+button('step','Single scan','Satu scan')+button('pause','Pause','Jeda')+button('stop','Stop','Hentikan')+button('ack','Acknowledge','Akui')+button('reset','Reset','Reset')+'</div><p role="status" data-status></p><div class="row" data-io></div><div class="row" data-trip></div>'+
 '<p>'+t('Simulation only. Clear faults, acknowledge, reset, then start explicitly. A scan can move the model.','Hanya simulasi. Hilangkan gangguan, akui, reset lalu jalankan kembali. Satu scan dapat menggerakkan model.')+'</p></div>'+
 '<section class="card"><div class="row">'+button('ld','Ladder','Ladder')+button('st','Structured Text','Structured Text')+button('convert','LD to ST (replace)','LD ke ST (timpa)')+button('undo','Undo','Urungkan')+button('redo','Redo','Ulangi')+'</div><div data-tools class="row"></div><div data-editor style="overflow:auto"></div><p data-error role="alert" class="bad"></p><details><summary>'+t('Program & execution rules','Program dan aturan eksekusi')+'</summary><pre data-src></pre><p>'+
 t('Parallel A or B, then series C. Empty A conducts. MOVE ignores contacts. PT in ms. CTU/D reset via I3, CTUD counts down via I2. Edits stop and reinitialize. Click or drag a contact to change it.','A atau B paralel lalu C seri. A kosong terhubung. MOVE mengabaikan kontak. PT dalam ms. I3 mereset penghitung, I2 menurunkan CTUD. Edit menghentikan dan menginisialisasi ulang. Klik atau seret kontak untuk mengubahnya.')+'</p><p>'+
 t('Read inputs, execute in order, commit outputs, then update drive. Feedback FB follows Q0 × AQ with a 0.5 s time constant. R0 survives reset. Trip forces speed to zero instantly. No safety rating.','Baca input, eksekusi berurutan, terapkan output, lalu perbarui motor. FB mengikuti Q0 × AQ dengan konstanta waktu 0,5 s. R0 bertahan saat reset. Gangguan langsung menolkan kecepatan. Tanpa sertifikasi keselamatan.')+'</p></details></section>'+
 '<div class="grid"><section class="card"><h3>'+t('Variable watch','Pantauan variabel')+'</h3><div data-watch class="row"></div></section><section class="card"><h3>'+t('Drive speed','Kecepatan motor')+'</h3><div data-speed class="metric"></div><progress max="100" style="width:100%"></progress><pre data-block></pre></section></div></div>';
 const input={AI:65},faults=new Set();
 function pause(){clearInterval(timer);timer=null}
 function fault(){return [...faults].join(' / ')}
 function cmd(action){
   pause();
   event(s,action,fault());
   if(action==='reset'||action==='stop')trace=[];
   if((action==='start'||action==='step')&&prog&&!s.trip){
     event(s,'start');tick();
     if(action==='start'&&s.enabled)timer=setInterval(tick,DT)
   }
   refresh()
 }
 function tick(){
   try{trace=scan(s,prog,input)}catch(e){pause();trace=[]}
   refresh()
 }
 for(const name of ['I0 '+t('Start','Mulai'),'I1 '+t('Stop','Berhenti'),'I2','I3','AUTO','AI %',t('E-stop','Stop darurat'),t('Guard open','Pintu terbuka'),t('Overload','Beban lebih'),t('Power loss','Listrik putus'),t('Feedback loss','Umpan balik hilang')]){
   const label=document.createElement('label'),box=document.createElement('input'),k=name.split(' ')[0];
   label.className='io';label.append(box,name);box.type=k==='AI'?'range':'checkbox';
   if(k==='AI'){box.value=65;box.min=0;box.max=100}
   const isFault=!own(types,k);
   $(isFault?'[data-trip]':'[data-io]').append(label);
   box.oninput=()=>{
     if(isFault){
       if(box.checked)faults.add(name);else faults.delete(name);
       if(faults.size){if(name.startsWith('Power')||name.startsWith('Listrik'))s=fresh(s.v.R0);trace=[];cmd('stop')}
       else refresh()
     }else{input[k]=k==='AI'?Number(box.value):box.checked;if(k==='AI')label.lastChild.textContent='AI '+box.value+'%'}
   }
 }
 function refresh(){
   $('[data-status]').textContent=[s.trip?(s.ack?'ACK ':'TRIP ')+s.trip:timer?'RUN':s.enabled?'PAUSE':'STOP','100 ms','Scan '+s.scans,(s.scans/10).toFixed(1)+' s'].join('  /  ');
   $('[data-speed]').textContent=s.speed.toFixed(2)+' %';$('progress').value=s.speed;
   const watch=$('[data-watch]');watch.replaceChildren();
   for(const [k,v] of Object.entries(s.v)){
     const tag=document.createElement('code');tag.textContent=k+' '+(typeof v==='boolean'?Number(v):Number(v.toFixed(3)));
     if(v===true)tag.className='hot';watch.append(tag)
   }
   $('[data-block]').textContent=Object.entries(s.blocks).map(([k,b])=>'FB'+k+'  '+JSON.stringify(b)).join('\n');
   all('.rail').forEach((r,i)=>{
     r.classList.toggle('live',!!trace[i]);r.querySelector('output').textContent=trace[i]===undefined?'-':Number(trace[i]).toFixed(0);
     const im=s.images?.[i];
     const on=(x,j)=>!x?j!==1:x==='TRUE'||(x==='AI >= 50'?im.AI>=50:x==='FB > 1'?im.FB>1:x.startsWith('NOT ')?!im[x.slice(4)]:im[x]);
     const [a,b]=data.rows[i];
     r.querySelectorAll('[data-contact]').forEach((field,j)=>field.classList.toggle('hot',trace[i]!==undefined&&!!im&&on(field.value,j)&&(j!==2||on(a,0)||on(b,1))))
   })
 }
 function validate(){
   pause();s={...fresh(s.v.R0),trip:s.trip,ack:s.ack};trace=[];err='';prog=null;
   const preview=$('[data-src]');preview.replaceChildren();
   try{
     for(const r of data.rows)if(['TON','TOF','TP','CTU','CTD','CTUD'].includes(r[3])&&data.mode==='ld')check(/^\d+$/.test(String(r[5])),'PT / PV');
     const src=data.mode==='ld'?ladder(data.rows):data.st;
     for(const part of src.split(/(\b(?:IF|THEN|ELSE|ELSIF|END_IF|FOR|END_FOR|TRUE|FALSE|VAR|END_VAR|AND|OR|NOT|CASE|END_CASE|TON|TOF|TP|CTU|CTUD|CTD|PID|LIMIT|SCALE)\b)/i)){
       const token=document.createElement('span');token.textContent=part;
       if(/^[A-Z_]+$/i.test(part)){token.style.color='#00695e';token.style.fontWeight='bold'}
       preview.append(token)
     }
     prog=compile(src)
   }catch(e){err=e.message}
   $('[data-error]').textContent=err;refresh()
 }
 function change(fn,redraw=true){
   history.push(JSON.stringify(data));if(history.length>50)history.shift();redo.length=0;
   fn();if(redraw)render();else validate();save(clean(data))
 }
 function selected(){return all('.rail').map((r,i)=>r.querySelector('input').checked?i:-1).filter(i=>i>=0)}
 function render(){
   const editor=$('[data-editor]'),toolbar=$('[data-tools]');editor.replaceChildren();toolbar.replaceChildren();
   for(const mode of ['st','ld'])$('[data-cmd="'+mode+'"]').setAttribute('aria-pressed',String(data.mode===mode));
   if(data.mode==='st'){
     const area=document.createElement('textarea');area.value=data.st;area.rows=12;area.spellcheck=false;area.maxLength=8192;area.setAttribute('aria-label','Structured Text');
     area.oninput=()=>change(()=>data.st=area.value,false);editor.append(area)
   }else{
     toolbar.innerHTML=button('new','+ Rung','+ Rung')+button('copy','Copy','Salin')+button('paste','Paste','Tempel')+button('duplicate','Duplicate','Duplikat')+button('del','Delete','Hapus')+button('in','+','+')+button('out','-','-');
     const board=document.createElement('div');board.style.zoom=zoom+'%';editor.append(board);
     data.rows.forEach((r,i)=>{
       const row=document.createElement('div');row.className='rail';row.innerHTML='<label class="io"><input type="checkbox"> #'+(i+1)+'</label><span class="lane"></span><span>—</span><span class="lane"></span><output></output>';
       const slot=(j,opts,txt)=>{
         const field=document.createElement(opts?'select':'input');field.setAttribute('aria-label','#'+(i+1)+' '+txt);
         if(opts)for(const v of opts)field.add(new Option(v?(v.startsWith('NOT ')?'[/] '+v.slice(4):v):j===1?'— open —':'— wire —',v));
         else {field.maxLength=j===5?120:80;field.placeholder=txt}
         field.value=r[j];field.onchange=()=>change(()=>r[j]=field.value);
         if(j<3){
           field.dataset.contact=String(j);
           field.draggable=true;field.ondragstart=e=>e.dataTransfer.setData('text/plain',field.value);field.ondragover=e=>e.preventDefault();
           field.ondrop=e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain');if(contacts.includes(v))change(()=>r[j]=v)}
         }
         return field
       };
       if(r[3]!=='MOVE'){
         row.children[1].append(slot(0,contacts,'A'),slot(1,contacts,'B'));row.children[2].append(slot(2,contacts,'C'))
       }
       row.children[3].append(slot(3,coils,'Block'));
       if(['TON','TOF','TP','CTU','CTD','CTUD','MOVE'].includes(r[3]))row.children[3].append(slot(5,null,r[3]==='MOVE'?'Expression':'PT / PV'));
       row.append(' (',slot(4,outputs,'Coil'),') ',slot(6,null,t('Comment','Catatan')));board.append(row)
     })
   }
   validate()
 }
 function dispatch(action){
   if(['start','stop','pause','step','ack','reset'].includes(action))return cmd(action);
   if(action==='undo'||action==='redo'){
     const [from,to]=action==='undo'?[history,redo]:[redo,history];
     if(from.length){to.push(JSON.stringify(data));data=JSON.parse(from.pop());render();save(clean(data))}
     return
   }
   if(['ld','st'].includes(action))return change(()=>data.mode=action);
   if(action==='convert'){
     try{const src=ladder(data.rows);compile(src);change(()=>{data.st=src;data.mode='st'})}catch(e){$('[data-error]').textContent=e.message}
     return
   }
   if(data.mode!=='ld')return;
   if(action==='in'||action==='out'){
     zoom=Math.min(150,Math.max(60,zoom+(action==='in'?10:-10)));$('[data-editor] div').style.zoom=zoom+'%';return
   }
   const indices=selected();
   if(['copy','duplicate','del'].includes(action)&&!indices.length){$('[data-error]').textContent=t('Select a rung first','Pilih rung dahulu');return}
   if(action==='del')return change(()=>data.rows=data.rows.filter((_,j)=>!indices.includes(j)));
   if(action==='copy'||action==='duplicate')clip=indices.map(i=>data.rows[i].slice());
   if(action==='copy')return;
   const add=action==='new'?[['I0','','','OUT',outputs.find(q=>types[q]===BOOL&&!data.rows.some(r=>r[4]===q))||'M0',500,'']]:clip.map(r=>r.slice());
   if(!add.length||data.rows.length+add.length>32){$('[data-error]').textContent=t('Clipboard empty or >32 rungs','Papan klip kosong atau >32 rung');return}
   change(()=>data.rows.push(...add))
 }
 function clicked(e){if(e.target.dataset.cmd)dispatch(e.target.dataset.cmd)}
 function key(e){
   if(data.mode!=='ld'||e.target.matches('textarea,input:not([type=checkbox])'))return;
   const action=(e.ctrlKey||e.metaKey)?({c:'copy',v:'paste',z:'undo',y:'redo',d:'duplicate'})[e.key.toLowerCase()]:e.key==='Delete'?'del':null;
   if(action){e.preventDefault();dispatch(action)}
 }
 el.addEventListener('click',clicked);el.addEventListener('keydown',key);render();
 return ()=>{pause();el.removeEventListener('click',clicked);el.removeEventListener('keydown',key)}
}};
})();

