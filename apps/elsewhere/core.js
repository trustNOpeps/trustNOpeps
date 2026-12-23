/** Pure decision-scoring engine. No remote APIs, trackers, or hidden AI judgment. */
export const clamp = (value, min, max) => Math.min(max, Math.max(min, Number.isFinite(Number(value)) ? Number(value) : min));
export const safeText = (value, max = 160) => String(value ?? '').replace(/[\x00-\x1F\x7F]/g, ' ').trim().slice(0, max);
export const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id_${Math.random().toString(36).slice(2, 12)}`);
const c = (id, name, weight, hint, direction='benefit', input='rating') => ({ id, name, weight, hint, direction, input });
const o = (id, name, note, scores) => ({ id, name, note, scores });

export const TEMPLATES = [
  { id:'weekend', symbol:'☼', label:'Plan a weekend', sub:'Simple choices, different rewards', title:'How should I spend my next free weekend?', description:'Three very different ways to spend the same two days. Sample scores are illustrative; make them yours.',
    criteria:[c('budget','Budget friendly',25,'Higher = easier on your wallet'),c('rest','Rest & recovery',30,'Higher = more restful'),c('novelty','Something new',25,'Higher = more memorable'),c('effort','Low travel effort',20,'Higher = less time and effort')],
    options:[o('beach','A day by the sea','Fresh air, a slow afternoon, and no big plan.',{budget:8,rest:8,novelty:6,effort:9}),o('mountain','A mountain escape','A new view, a longer journey, and a change of pace.',{budget:5,rest:7,novelty:10,effort:4}),o('local','Stay close to home','More space to reset, read, and recharge.',{budget:10,rest:9,novelty:3,effort:10})] },
  { id:'career', symbol:'↗', label:'Choose a career path', sub:'Money, growth, meaning, balance', title:'Which next career move fits me best?', description:'Compare different professional paths without pretending the future is predictable.',
    criteria:[c('growth','Learning & growth',35,'Skill-building potential'),c('money','Income stability',25,'Higher = steadier income'),c('meaning','Personal meaning',25,'How worthwhile it feels'),c('time','Work-life flexibility',15,'Higher = more control of time')],
    options:[o('role','Full-time role','A structured team and clearer routine.',{growth:8,money:9,meaning:7,time:5}),o('freelance','Freelance work','Autonomy with changing demand.',{growth:8,money:5,meaning:8,time:9}),o('study','Further study','Longer-term investment in expertise.',{growth:10,money:3,meaning:8,time:6})] },
  { id:'tech', symbol:'▣', label:'Choose a device', sub:'Value, performance, portability', title:'Which laptop is right for my needs?', description:'Think beyond a spec sheet and compare what matters in daily use.',
    criteria:[c('value','Value for money',35,'Higher = better value'),c('speed','Performance',30,'Higher = faster for your tasks'),c('port','Portability',20,'Higher = easier to carry'),c('battery','Battery life',15,'Higher = longer runtime')],
    options:[o('light','Lightweight laptop','Portable and built for everyday productivity.',{value:8,speed:6,port:10,battery:9}),o('power','Performance laptop','More capability with extra bulk.',{value:7,speed:10,port:4,battery:5}),o('used','Refurbished model','A lower-cost alternative worth checking carefully.',{value:9,speed:7,port:7,battery:6})] },
  { id:'living', symbol:'⌂', label:'Find a place to live', sub:'Affordability, commute, lifestyle', title:'Which neighborhood should I choose?', description:'A place is more than a price. Compare the life each location might enable.',
    criteria:[c('afford','Affordability',30,'Higher = lower total housing cost'),c('commute','Ease of commute',25,'Higher = shorter or easier'),c('lifestyle','Lifestyle fit',30,'Higher = better personal fit'),c('space','Space & comfort',15,'Higher = more practical comfort')],
    options:[o('central','City center','Shorter commutes, smaller spaces.',{afford:4,commute:9,lifestyle:8,space:5}),o('suburb','Outer neighborhood','More space and a quieter routine.',{afford:8,commute:5,lifestyle:7,space:9}),o('shared','Shared home','Affordable and social, with compromises.',{afford:10,commute:7,lifestyle:6,space:4})] },
  { id:'engineering', symbol:'⚙', label:'Engineering concept', sub:'Performance, safety, cost, delivery', title:'Which engineering concept should move forward?', description:'An illustrative engineering screen. Validate requirements, hazards and measurements outside this workspace.',
    criteria:[c('performance','Technical performance',30,'Higher = better verified performance'),c('safety','Safety margin',30,'Higher = safer within the stated assumptions'),c('cost','Lifecycle cost',20,'Higher = lower lifecycle cost','cost'),c('delivery','Buildability',20,'Higher = easier to deliver')],
    options:[o('robust','Robust baseline','Conservative construction and known components.',{performance:7,safety:9,cost:5,delivery:8}),o('advanced','Advanced concept','Higher capability with more integration work.',{performance:9,safety:6,cost:4,delivery:4}),o('modular','Modular concept','Incremental path with replaceable modules.',{performance:8,safety:8,cost:7,delivery:7})] },
  { id:'business', symbol:'▤', label:'Business initiative', sub:'Customer value, effort, risk, learning', title:'Which business initiative deserves the next cycle?', description:'Illustrative strategic comparison. Scores are not forecasts of demand, revenue or success.',
    criteria:[c('customer','Customer value',35,'Higher = clearer customer benefit'),c('learning','Learning value',20,'Higher = faster useful learning'),c('effort','Delivery effort',20,'Higher = lower required effort'),c('risk','Execution risk',25,'Higher = lower execution risk')],
    options:[o('improve','Improve the core flow','Reduce friction in the most-used journey.',{customer:8,learning:7,effort:7,risk:8}),o('new','Launch a new offer','Explore a new segment and proposition.',{customer:9,learning:9,effort:3,risk:4}),o('ops','Strengthen operations','Improve reliability behind the scenes.',{customer:6,learning:6,effort:6,risk:9})] }
];

export function makeDecision(template = TEMPLATES[0]) {
  return { version: 1, id: uid(), isExample:true, sampleTemplateId:template.id??null, title: template.title, description: template.description,
    criteria: template.criteria.map(x=>({...x})), options:template.options.map(x=>({...x, scores:{...x.scores}})),
    scenarioWeights:{}, snapshots:[], ahpPairs:{}, risks:[], history:[], notes:{reflection:'',unknowns:'',condition:''}, updatedAt:new Date().toISOString() };
}
export function makeBlankDecision(title, description='') {
  const result=makeDecision({title: safeText(title, 120)||'A question worth exploring',description:safeText(description,300)||'Start with a few options and make the scores your own.',
    criteria:[c('value','Overall value',30,'How much value it creates'),c('effort','Ease & effort',25,'Higher = easier to achieve'),c('fit','Personal fit',30,'How well it meets your needs'),c('risk','Confidence',15,'Higher = greater confidence')],
    options:[o('a','Option A','Add a description',{value:5,effort:5,fit:5,risk:5}),o('b','Option B','Add a description',{value:5,effort:5,fit:5,risk:5})]});
  result.isExample=false; result.sampleTemplateId=null; return result;
}

/** Scores: 0..10 per criterion. Weights are non-negative and relative; 100 is not required. */
/** Turn either an explicit 0–10 rating or an observed value into a comparable 0–10 value.
 * Value normalization is min–max within the current alternatives. It is transparent but
 * can change when alternatives change, so callers should show the method and re-check ranks. */
export function normalizedRating(decision, option, criterion) {
  const raw=option?.scores?.[criterion.id];
  if(raw===null||raw===undefined||raw==='') return null;
  const value=Number(raw);
  if(!Number.isFinite(value)) return null;
  if(criterion.input!=='value') return clamp(value,0,10);
  const values=(decision.options||[]).map(o=>o.scores?.[criterion.id]).filter(v=>v!==null && v!==undefined && v!=='').map(Number).filter(Number.isFinite);
  if(!values.length) return null;
  const min=Math.min(...values),max=Math.max(...values);
  if(max===min) return 10; // equal observed values contribute equally, not a false difference
  const position=(value-min)/(max-min);
  return clamp((criterion.direction==='cost'?1-position:position)*10,0,10);
}

export function missingInputs(decision) {
  return (decision.options||[]).flatMap(option=>(decision.criteria||[])
    .filter(criterion=>normalizedRating(decision,option,criterion)===null)
    .map(criterion=>({optionId:option.id,criterionId:criterion.id})));
}

export function calculate(decision, overrides = {}) {
  const cs = decision.criteria || [];
  const raw = cs.map(x=>clamp(Object.hasOwn(overrides, x.id)?overrides[x.id]:x.weight,0,100));
  const sum = raw.reduce((a,b)=>a+b,0);
  const weights = sum>0 ? raw : cs.map(()=>1);
  const denominator = weights.reduce((a,b)=>a+b,0) || 1;
  return (decision.options||[]).map((opt,index)=>{
    const missing=[];
    const numerator=cs.reduce((total,criterion,i)=>{
      const rating=normalizedRating(decision,opt,criterion);
      if(rating===null){missing.push(criterion.id);return total;}
      return total+rating*weights[i];
    },0);
    const activeDenominator=cs.reduce((total,criterion,i)=>normalizedRating(decision,opt,criterion)===null?total:total+weights[i],0);
    return ({
    id:opt.id, name:opt.name, note:opt.note, index,
    score:activeDenominator>0?numerator/activeDenominator*10:0, missing,
  });}).sort((a,b)=> b.score-a.score || a.index-b.index);
}
export function weightTotal(decision, overrides={}) {
  return decision.criteria.reduce((acc,criterion)=>acc+clamp(Object.hasOwn(overrides,criterion.id)?overrides[criterion.id]:criterion.weight,0,100),0);
}
export function compareRankings(decision, overrides={}) {
  const baseline = calculate(decision);
  const experiment = calculate(decision, overrides);
  const orderingChanged=baseline.some((row,index)=>experiment[index]?.id!==row.id);
  return {baseline,experiment,changed:baseline[0]?.id !== experiment[0]?.id,orderingChanged};
}

const RANDOM_INDEX={1:0,2:0,3:0.58,4:0.9,5:1.12,6:1.24,7:1.32,8:1.41,9:1.45,10:1.49,11:1.51,12:1.48};
/** AHP priorities via the row geometric-mean approximation; pair values are positive
 * reciprocal comparisons. CR is a prompt for review, never an approval. */
export function ahpAnalysis(criteria, pairs={}) {
  const n=criteria.length;
  if(!n) return {weights:[],lambdaMax:0,ci:0,cr:null,consistent:false};
  const matrix=criteria.map((row,i)=>criteria.map((column,j)=>{
    if(i===j)return 1;
    const key=[row.id,column.id].sort().join('|');
    const stored=Number(pairs[key]);
    const value=Number.isFinite(stored)&&stored>0?stored:1;
    return row.id<column.id?value:1/value;
  }));
  const geometric=matrix.map(row=>Math.pow(row.reduce((a,b)=>a*b,1),1/n));
  const total=geometric.reduce((a,b)=>a+b,0)||1;
  const weights=geometric.map(value=>value/total);
  const weighted=matrix.map(row=>row.reduce((sum,value,j)=>sum+value*weights[j],0));
  const lambdaMax=weights.reduce((sum,weight,i)=>sum+(weight?weighted[i]/weight:0),0)/n;
  const ci=n>2?(lambdaMax-n)/(n-1):0;
  const ri=RANDOM_INDEX[n]??1.48;
  const cr=n<3?0:ci/ri;
  return {weights,lambdaMax,ci,cr,consistent:cr<=0.1,matrix};
}
/**
 * Sensitivity experiment, NOT a probabilistic forecast. Generates 121 fixed, deterministic
 * pseudo-samples of independently perturbed weights within +/- variation%.
 * Every run of the same inputs gives the same tally (including first unperturbed sample).
 */
export function stressTest(decision, overrides={},variation=20) {
  const tally = {...Object.fromEntries(decision.options.map(x=>[x.id,0])),tie:0};
  const pct=clamp(variation,0,50)/100;
  const count=121;
  for(let i=0;i<count;i++){
    const perturbed={};
    decision.criteria.forEach((criterion,j)=>{
      const base=clamp(Object.hasOwn(overrides,criterion.id)?overrides[criterion.id]:criterion.weight,0,100);
      const direction=i===0?0:(Math.sin(i*12.9898+j*78.233)*43758.5453)%1;
      perturbed[criterion.id]=Math.max(0,base*(1+pct*direction));
    });
    const results=calculate(decision,perturbed);
    if(results.length>1 && Math.abs(results[0].score-results[1].score)<0.000001)tally.tie++;
    else if(results[0])tally[results[0].id]++;
  }
  return {count, tally, leader:calculate(decision,overrides)[0]?.id};
}
export function importDecision(raw){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.criteria)||!Array.isArray(raw.options))throw new Error('Invalid decision file.');
  if(raw.criteria.length<1||raw.criteria.length>12||raw.options.length<2||raw.options.length>12)throw new Error('The file must have 1–12 criteria and 2–12 options.');
  if(raw.options.some(x=>!x?.scores||typeof x.scores!=='object'||Array.isArray(x.scores)))throw new Error('Invalid scores');
  const ids=raw.criteria.map(x=>x.id);
  if(ids.some(id=>typeof id!=='string'||!id||id.includes('|'))||new Set(ids).size!==ids.length)throw new Error('Invalid criterion IDs');
  if(raw.risks?.length>30||raw.snapshots?.length>15||raw.history?.length>40)throw new Error('Invalid collection size');
  const idMap=new Map();
  const criteria=raw.criteria.map((x,i)=>{const id=`c${i}_${uid().slice(0,8)}`; idMap.set(String(x.id),id);return {id,name:safeText(x.name,70)||`Criterion ${i+1}`,weight:clamp(x.weight,0,100),hint:safeText(x.hint,100),direction:x.direction==='cost'?'cost':'benefit',input:x.input==='value'?'value':'rating'}});
  const options=raw.options.map((x,i)=>({id:`o${i}_${uid().slice(0,8)}`,name:safeText(x.name,75)||`Option ${i+1}`,note:safeText(x.note,300),pros:journalText(x.pros,600),cons:journalText(x.cons,600),scores:Object.fromEntries([...idMap.entries()].map(([old,newId])=>{const criterion=criteria.find(c=>c.id===newId);const rawScore=x.scores?.[old];
    if(rawScore==null||rawScore==='')return [newId,null];
    if(typeof rawScore!=='number'||!Number.isFinite(rawScore)||(criterion.input!=='value'&&(rawScore<0||rawScore>10)))throw new Error('Invalid score');
    return [newId,rawScore]}))}));
  const scenarioWeights=Object.fromEntries([...idMap.entries()].filter(([old])=>raw.scenarioWeights&&Object.hasOwn(raw.scenarioWeights,old)).map(([old,id])=>[id,clamp(raw.scenarioWeights[old],0,100)]));
  const snapshots=(Array.isArray(raw.snapshots)?raw.snapshots:[]).slice(0,15).map((s,i)=>({id:`snap${i}_${uid().slice(0,7)}`,name:safeText(s.name,60)||`Scenario ${i+1}`,savedAt:safeText(s.savedAt,40),weights:Object.fromEntries([...idMap.entries()].map(([old,id])=>[id,clamp(s.weights?.[old]??raw.criteria.find(x=>String(x.id)===old)?.weight??0,0,100)]))}));
  const risks=(Array.isArray(raw.risks)?raw.risks:[]).slice(0,30).map((risk,i)=>({id:`risk${i}_${uid().slice(0,7)}`,name:safeText(risk.name,100)||`Risk ${i+1}`,likelihood:clamp(risk.likelihood,1,5),impact:clamp(risk.impact,1,5),mitigation:safeText(risk.mitigation,500)}));
  const ahpPairs={};
  for(const [key,value] of Object.entries(raw.ahpPairs??{})){
    const [a,b]=key.split('|').map(id=>idMap.get(id));
    if(!a||!b||a===b)continue;
    if(!Number.isFinite(value)||value<1/9||value>9)throw new Error('Invalid comparison');
    ahpPairs[[a,b].sort().join('|')]=a<b?value:1/value;
  }
  const history=(raw.history??[]).map(entry=>({id:uid(),at:safeText(entry.at,40),event:safeText(entry.event,120)}));
  return {version:2,id:uid(),isExample:Boolean(raw.isExample),sampleTemplateId: typeof raw.sampleTemplateId==='string'&&TEMPLATES.some(t=>t.id===raw.sampleTemplateId)?raw.sampleTemplateId:null,title:safeText(raw.title,120)||'Imported decision',description:safeText(raw.description,300),criteria,options,scenarioWeights,snapshots,ahpPairs,risks,history,notes:{reflection:journalText(raw.notes?.reflection,7000),unknowns:journalText(raw.notes?.unknowns,7000),condition:journalText(raw.notes?.condition,7000)},updatedAt:new Date().toISOString()};
}

export function journalText(value,limit=7000){
  return String(value??'').replace(/\r\n?/g,'\n').slice(0,limit);
}
export function csvCell(value){
  let text=String(value??'');
  if(typeof value!=='number' && /^\s*[=+@\-＝＋＠－]/u.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function restoreLibrary(raw,limit=30){
  if(!Array.isArray(raw?.items)||!raw.items.length||raw.items.length>limit)throw new Error('Invalid backup');
  const items=raw.items.map(importDecision);
  const index=raw.items.findIndex(item=>item.id===raw.currentId);
  return {items,current:items[Math.max(0,index)]};
}
