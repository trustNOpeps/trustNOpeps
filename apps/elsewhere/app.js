import {restoreLibrary,journalText,csvCell,TEMPLATES,makeDecision,makeBlankDecision,calculate,compareRankings,stressTest,importDecision,uid,clamp,safeText,weightTotal,missingInputs,normalizedRating,ahpAnalysis} from './core.js';
import {t,sample,localize,setLocale,getLocale,translateMessage} from './i18n.js';

const STORAGE='elsewhere.decision.v1';
const LIBRARY_STORAGE='elsewhere.library.v2';
const MAX_DECISIONS=30;
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const esc=(v)=>String(v??'').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const oneDecimal=(value)=>Number(value).toFixed(1);
const percent=(value)=>`${oneDecimal(value)}%`;
const tinyDate=(v)=>{try{return new Date(v).toLocaleDateString(getLocale()==='id'?'id-ID':'en-US',{month:'short',day:'numeric'})}catch{return 'Saved'}};
const validDecision=(x)=>Boolean(x&&typeof x==='object'&&typeof x.id==='string'&&Array.isArray(x.criteria)&&x.criteria.length>=1&&x.criteria.length<=12&&Array.isArray(x.options)&&x.options.length>=2&&x.options.length<=12&&typeof x.title==='string');
let state;
let library=[];
let stored,locked=false;
function storageWarning(){
  $('#storage-alert').hidden=false;
  $('#journal-status').hidden=true;
}
try{
  stored=localStorage.getItem(LIBRARY_STORAGE);
  const rawList=JSON.parse(stored||'null');
  if(stored){
    if(!rawList?.items?.length||rawList.items.length>MAX_DECISIONS||!rawList.items.every(validDecision))throw Error();
    rawList.items.forEach(importDecision);
  }
  if(rawList&&Array.isArray(rawList.items)&&rawList.items.length){
    library=rawList.items.filter(validDecision).slice(0,MAX_DECISIONS);
    state=library.find(d=>d.id===rawList.currentId)||library[0];
  }
  if(!state){
    const legacy=JSON.parse(localStorage.getItem(STORAGE)||'null');
    state=validDecision(legacy)?legacy:makeDecision();
    library=[state];
  }
}catch{locked=true;storageWarning();state=makeDecision();library=[state]}
// Existing English sample decisions receive a non-destructive display-only locale hint.
for (const item of library){
  if (!item.sampleTemplateId && item.isExample){
    item.sampleTemplateId=TEMPLATES.find(template=>template.title===item.title)?.id || null;
  }
  // v4 data remains readable: new fields are additive and stay local.
  item.version=Math.max(Number(item.version)||1,2);
  item.criteria?.forEach(criterion=>{criterion.direction=criterion.direction==='cost'?'cost':'benefit';criterion.input=criterion.input==='value'?'value':'rating'});
  item.options?.forEach(option=>{option.pros=journalText(option.pros,600);option.cons=journalText(option.cons,600)});
  item.ahpPairs??={}; item.risks??=[]; item.history??=[];
}
const viewText=(value)=>state?.sampleTemplateId?sample(value):value;
function blankForCurrentLocale(title,description){
  const blank=makeBlankDecision(title,description);
  if(getLocale()==='id'){
    const names=['Nilai keseluruhan','Kemudahan dan usaha','Kecocokan pribadi','Keyakinan'];
    const hints=['Seberapa besar manfaatnya','Makin tinggi, makin mudah dicapai','Seberapa sesuai dengan kebutuhan Anda','Makin tinggi, makin yakin'];
    blank.criteria.forEach((criterion,i)=>{criterion.name=names[i];criterion.hint=hints[i]});
    blank.options.forEach((option,i)=>{option.name=`Pilihan ${String.fromCharCode(65+i)}`;option.note='Tambahkan keterangan'});
    if(!description.trim())blank.description='Mulai dengan dua pilihan dan sesuaikan nilainya.';
  }
  return blank;
}
let currentView='overview';
let mobileSelected=null;
let toastTimer;
let dialogAction=null;
function save(){
  state.updatedAt=new Date().toISOString();
  const idx=library.findIndex(d=>d.id===state.id);
  if(idx>=0) library[idx]=state; else if(library.length<MAX_DECISIONS) library.unshift(state);
  updateLibraryCount();
  return persist(library,state);
}
function persist(items,current){
  try{
    if(locked||localStorage.getItem(LIBRARY_STORAGE)!==stored)throw Error();
    const next=JSON.stringify({currentId:current.id,items});
    localStorage.setItem(LIBRARY_STORAGE,next);
    stored=next;
    $('#storage-alert').hidden=true;
    $('#journal-status').hidden=false;
    try{localStorage.setItem(STORAGE,JSON.stringify(current))}catch{}
    return true;
  }catch{storageWarning();return false}
}
function record(event){
  state.history??=[];
  state.history.unshift({id:uid(),at:new Date().toISOString(),event:safeText(event,120)});
  state.history=state.history.slice(0,40);
}
function updateLibraryCount(){
  const n=library.length;
  if($('#library-side-count'))$('#library-side-count').textContent=n;
  if($('#library-top-count'))$('#library-top-count').textContent=`(${n})`;
}
function addDecision(decision){
  if(library.length>=MAX_DECISIONS){toast('You have 30 decisions. Remove an old one or export a backup first.');return false;}
  save();state=decision;state.history??=[];record('Workspace created');library.unshift(state);mobileSelected=null;save();return true;
}
function toast(message){const el=$('#toast');el.textContent=translateMessage(message);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3100)}
function baseline(){return calculate(state)}
function experiment(){return calculate(state,state.scenarioWeights||{})}
function weights(){return Object.fromEntries(state.criteria.map(c=>[c.id,clamp(state.scenarioWeights?.[c.id]??c.weight,0,100)]))}
function titleCase(view){return ({overview:'Overview',compare:'Compare options',scenario:'Scenario lab',notes:'Decision journal'})[view]??'Overview'}
function navigate(view){if(!['overview','compare','scenario','notes'].includes(view))return;currentView=view;$('.skip-link').href='#view-'+view;$$('.page-section').forEach(n=>n.classList.toggle('active',n.id===`view-${view}`));$$('.nav-item[data-view]').forEach(n=>{n.classList.toggle('active',n.dataset.view===view);if(n.dataset.view===view)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')});$('#breadcrumb-view').textContent=t(titleCase(view));window.scrollTo({top:0,behavior:'instant'});closeSidebar();render()}
function render(){$('#partial-alert').hidden=!missingInputs(state).length;if(currentView==='overview')renderOverview();if(currentView==='compare')renderCompare();if(currentView==='scenario')renderScenario();if(currentView==='notes')renderNotes();localize(document)}
function renderOverview(){
 const rows=baseline(),lead=rows[0],runner=rows[1];const gap=(lead?.score??0)-(runner?.score??0);const tied=gap<0.0001;
 $('#example-banner').hidden=!state.isExample;
 const routeList=$('#hero-route-list');
 if(routeList) routeList.innerHTML=rows.slice(0,3).map((r,i)=>`<button type="button" data-go="compare" class="route-item route-item-${i+1}" aria-label="Compare route ${i+1}: ${esc(viewText(r.name))}"><span class="route-id">${String(i+1).padStart(2,'0')} /</span><span class="route-title" data-no-i18n>${esc(viewText(r.name))}</span><span class="route-score">${oneDecimal(r.score)} <small>FIT</small></span></button>`).join('')+(rows.length>3?`<button type="button" data-go="compare" class="route-more">+${rows.length-3} OTHER ROUTES ↗</button>`:'');
 $('#decision-heading').textContent=viewText(state.title);$('#decision-description').textContent=viewText(state.description);
 $('#metrics').innerHTML=`<div class="metric"><div class="metric-top">OPTIONS IN PLAY <span class="metric-glyph">◇</span></div><strong class="metric-value">${state.options.length.toString().padStart(2,'0')}</strong><div class="metric-footer">Paths worth exploring</div></div><div class="metric"><div class="metric-top">WHAT MATTERS <span class="metric-glyph">✳</span></div><strong class="metric-value">${state.criteria.length.toString().padStart(2,'0')}</strong><div class="metric-footer">Criteria in your model</div></div><div class="metric"><div class="metric-top">TOP TWO GAP <span class="metric-glyph">↗</span></div><strong class="metric-value">${oneDecimal(gap)}<small style="font-size:16px"> pts</small></strong><div class="metric-footer">Model score difference</div></div>`;
 $('#option-grid').innerHTML=rows.map((r,i)=>`<article class="option-card"><div class="option-top"><span class="option-number">PATH ${String(i+1).padStart(2,'0')} / ${String(rows.length).padStart(2,'0')}</span>${i===0&&!tied?'<span class="option-rank">HIGHEST FIT ↗</span>':i<2&&tied?'<span class="option-rank">TIED SCORE</span>':''}</div><h3 class="option-name" data-no-i18n>${esc(viewText(r.name))}</h3><p class="option-caption" data-no-i18n>${esc(viewText(r.note))||'No description yet. Add a note in the comparison.'}</p><div class="option-bottom"><span class="score-value">${oneDecimal(r.score)}<small>/100</small></span><span class="score-desc">YOUR WEIGHTED<br/>FIT SCORE</span></div><div class="option-progress"><span style="width:${clamp(r.score,0,100)}%"></span></div></article>`).join('');
 $('#insight-panel').innerHTML=`<div class="insight-title"><strong>What matters most right now</strong><span>YOUR WEIGHTS</span></div><div class="insight-graph">${[...state.criteria].sort((a,b)=>b.weight-a.weight).map(c=>`<div class="insight-rowline"><div class="bar-title"><span data-no-i18n>${esc(viewText(c.name))}</span><span>${c.weight}</span></div><div class="track"><div class="track-fill" style="width:${clamp(c.weight,0,100)}%"></div></div></div>`).join('')}</div><div class="insight-footer">These are relative weights, not probabilities. Visit Scenario Lab to challenge them and see whether the leading path changes.</div>`;
}
function renderCompare(){
 const rows=baseline();
 const missing=missingInputs(state);
 const cell=(option,criterion)=>criterion.input==='value'
   ?`<input class="value-input" type="number" step="any" inputmode="decimal" aria-label="Observed ${esc(viewText(criterion.name))} value for ${esc(viewText(option.name))}" data-value-option="${esc(option.id)}" data-value-criterion="${esc(criterion.id)}" value="${option.scores[criterion.id]??''}" placeholder="Value">`
   :`<select aria-label="${esc(viewText(criterion.name))} rating for ${esc(viewText(option.name))}" data-score-option="${esc(option.id)}" data-score-criterion="${esc(criterion.id)}"><option value="" ${option.scores[criterion.id]===null||option.scores[criterion.id]===undefined?'selected':''}>—</option>${Array.from({length:11},(_,n)=>`<option value="${n}" ${option.scores[criterion.id]===n?'selected':''}>${n}/10</option>`).join('')}</select>`;
 $('#matrix-table').innerHTML=`<thead><tr><th scope="col">What matters</th><th scope="col">Weight</th>${state.options.map(o=>`<th scope="col"><span class="option-col-name" data-no-i18n>${esc(viewText(o.name))}</span><br/><button class="cell-edit" data-edit-option="${esc(o.id)}">Edit ↗</button> ${state.options.length>2?`<button aria-label="Remove ${esc(viewText(o.name))}" class="tiny-delete" data-delete-option="${esc(o.id)}">×</button>`:''}</th>`).join('')}<th scope="col"><span class="sr-action">Remove criterion</span></th></tr></thead><tbody>${state.criteria.map(c=>`<tr><td><div class="criterion-name" data-no-i18n>${esc(viewText(c.name))}</div><span class="criterion-meta" data-no-i18n>${esc(viewText(c.hint))} · ${c.input==='value'?t(c.direction==='cost'?'Cost value → min–max normalized':'Benefit value → min–max normalized'):t('Explicit 0–10 rating')}</span><button class="cell-edit" data-edit-criterion="${esc(c.id)}">Edit ↗</button></td><td><strong>${c.weight}</strong></td>${state.options.map(o=>`<td>${cell(o,c)}${c.input==='value'&&normalizedRating(state,o,c)!==null?`<small class="normalized-value">${oneDecimal(normalizedRating(state,o,c))}/10</small>`:''}</td>`).join('')}<td>${state.criteria.length>1?`<button title="Remove criterion" aria-label="Remove ${esc(viewText(c.name))}" class="tiny-delete" data-delete-criterion="${esc(c.id)}">×</button>`:''}</td></tr>`).join('')}<tr class="strong-row"><td><strong>Weighted fit</strong><span class="criterion-meta">Weights normalize to relative shares. Missing values are excluded from that option and flagged below.</span></td><td><strong>${weightTotal(state)||'Equal'}</strong></td>${state.options.map(o=>`<td class="result-cell">${oneDecimal(rows.find(x=>x.id===o.id)?.score??0)}<span style="font-size:12px;color:#96a49a">%</span></td>`).join('')}<td></td></tr></tbody>`;
 $('#matrix-warning').hidden=!missing.length;
 $('#matrix-warning').textContent=missing.length?getLocale()==='id'?`${missing.length} nilai belum diisi. Lengkapi sebelum membandingkan hasil.`:`${missing.length} input${missing.length===1?' is':'s are'} missing. The affected option is scored from its entered criteria only; complete it before relying on the comparison.`:'';
 renderMobileScore();
 $('#compare-ranking').innerHTML=`<div class="section-label">MODELED RANKING</div><h2 class="ranking-headline">Your paths, in order.</h2>${rows.map((r,i)=>`<div class="compare-rank-row"><div class="compare-rank-label"><span data-no-i18n>${i+1}. ${esc(viewText(r.name))}${r.missing.length?` <small>(${r.missing.length} ${t('missing')})</small>`:''}</span><strong>${oneDecimal(r.score)}%</strong></div><div class="track" style="height:10px"><div class="track-fill" style="width:${clamp(r.score,0,100)}%;background:${i===0?'#E34F32':'#A2A7A5'}"></div></div></div>`).join('')}`;
}

function renderMobileScore(){
  const active=state.options.find(o=>o.id===mobileSelected)||state.options[0];
  mobileSelected=active?.id;
  if(!active)return;
  const mobileCell=c=>c.input==='value'
    ?`<input type="number" step="any" inputmode="decimal" id="mobile-score-${esc(c.id)}" data-mobile-value="${esc(c.id)}" value="${active.scores[c.id]??''}" placeholder="Enter ${c.direction==='cost'?'cost':'benefit'} value"><small>Min–max normalized: ${normalizedRating(state,active,c)===null?'—':`${oneDecimal(normalizedRating(state,active,c))}/10`}</small>`
    :`<input type="range" min="0" max="10" step="1" id="mobile-score-${esc(c.id)}" data-mobile-score="${esc(c.id)}" value="${active.scores[c.id]??''}" />`;
  $('#mobile-score').innerHTML=`<div class="mobile-score-intro"><strong>Score one option at a time</strong><span>Choose a path, then adjust each score.</span></div><label class="mobile-choice-label" for="mobile-option-select">Path to rate</label><select id="mobile-option-select" aria-label="Path to rate">${state.options.map(o=>`<option value="${esc(o.id)}" ${o.id===active.id?'selected':''}>${esc(viewText(o.name))}</option>`).join('')}</select><div class="mobile-score-list">${state.criteria.map(c=>`<div class="mobile-score-item"><div class="mobile-score-head"><label for="mobile-score-${esc(c.id)}">${esc(viewText(c.name))}</label>${c.input==='rating'?`<output id="mobile-output-${esc(c.id)}">${active.scores[c.id]??'—'}/10</output>`:''}</div><p>${esc(viewText(c.hint))||'Higher means more desirable for you.'}</p>${mobileCell(c)}</div>`).join('')}</div><p class="mobile-score-tip">All ratings are personal estimates. You can revisit them anytime.</p><div class="mobile-score-actions"><button class="button outline" type="button" data-mobile-edit="${esc(active.id)}">Rename option</button><button class="button ink" type="button" data-go="scenario">Explore what-ifs ↗</button></div>`;
}
function openLibrary(){
  openDialog({kicker:'YOUR SAVED WORK',title:'Your decisions.',description:'Switch between decisions without losing your progress. They are kept on this device only. Export JSON before clearing browser data.',fields:[{id:'library',type:'library'}],onSave:()=>{}});
  $('#dialog-submit').hidden=true;
}
function loadDecision(id){
  const next=library.find(d=>d.id===id);if(!next)return;
  save();state=next;mobileSelected=null;$('#dialog').close();save();navigate('overview');toast('Decision opened');
}
function deleteDecision(id){
  const candidate=library.find(d=>d.id===id);if(!candidate)return;
  if(!confirm(translateMessage(`Delete “${viewText(candidate.title)}” from this device? This cannot be undone.`)))return;
  library=library.filter(d=>d.id!==id);
  if(!library.length){state=makeDecision();library=[state]}
  else if(state.id===id)state=library[0];
  save();$('#dialog').close();navigate('overview');toast('Decision removed');
}

function renderScenario(){renderWeightControls();renderScenarioResults();renderSaved();renderAhp()}
function renderWeightControls(){
 $('#weight-controls').innerHTML=state.criteria.map(c=>`<div class="weight-item"><div class="weight-item-head"><label for="weight-${esc(c.id)}">${esc(viewText(c.name))}</label><span class="weight-item-value" id="value-${esc(c.id)}">${weights()[c.id]}</span></div><input id="weight-${esc(c.id)}" type="range" min="0" max="100" value="${weights()[c.id]}" step="1" data-weight="${esc(c.id)}" /><div class="weight-hint">Original emphasis: ${c.weight} · ${esc(viewText(c.hint))}</div></div>`).join('');
 updatePresetStatus();
  localize($('#view-scenario'));
}
function updatePresetStatus(){const current=weights();const allOriginal=state.criteria.every(c=>current[c.id]===c.weight);$$('.pill').forEach(el=>el.classList.toggle('active',el.dataset.preset==='baseline'&&allOriginal))}
function renderScenarioResults(){
 const {baseline:base,experiment:exp,changed,orderingChanged}=compareRankings(state,state.scenarioWeights);const currentMap=Object.fromEntries(exp.map(x=>[x.id,x]));
 const isTie=exp.length>1&&Math.abs(exp[0].score-exp[1].score)<0.000001;
 $('#scenario-outcome').textContent=isTie?'No clear leader':changed?'The leader changed ↗':orderingChanged?'Rank order changed ↗':'Leader stays the same';
 $('#scenario-outcome').style.background=(changed||orderingChanged)?'#FCDE75':'#DBE4E6';
 $('#scenario-chart').innerHTML=base.map(o=>{const cur=currentMap[o.id]||o;return `<div class="scenario-chart-row"><div class="scenario-chart-title"><span data-no-i18n>${esc(viewText(o.name))}</span><strong>${oneDecimal(cur.score)}%</strong></div><div class="dual-track"><div class="baseline" style="width:${clamp(o.score,0,100)}%"></div><div class="current" style="width:${clamp(cur.score,0,100)}%"></div></div></div>`}).join('')||'<p>No options yet.</p>';
 const stress=stressTest(state,state.scenarioWeights,Number($('#stress-range').value));const colors=['#EF5934','#3D55CF','#D9C3A6','#669D93','#9A88B5'];
 $('#stress-range-value').textContent=`±${$('#stress-range').value}%`;
 $('#stability-results').innerHTML=`<div class="stability-bars" role="group" aria-label="Share of model variations with each option leading">${exp.map((r,i)=>`<div title="${esc(viewText(r.name))}: ${stress.tally[r.id]} of 121 cases" style="width:${(stress.tally[r.id]/stress.count*100).toFixed(2)}%;background:${colors[i%colors.length]}"></div>`).join('')}${stress.tally.tie?`<div title="Tied outcomes: ${stress.tally.tie} of 121 cases" style="width:${(stress.tally.tie/stress.count*100).toFixed(2)}%;background:#97a09b"></div>`:''}</div>${exp.map((r,i)=>`<div class="stability-label"><span><i style="display:inline-block;width:7px;height:7px;margin-right:7px;background:${colors[i%colors.length]};border-radius:50%"></i>${esc(viewText(r.name))}</span><strong>${stress.tally[r.id]}/${stress.count}</strong></div>`).join('')}${stress.tally.tie?`<div class="stability-label"><span><i style="display:inline-block;width:7px;height:7px;margin-right:7px;background:#97a09b;border-radius:50%"></i>Tied outcomes</span><strong>${stress.tally.tie}/${stress.count}</strong></div>`:''}<div class="stability-clarifier">A high count means this option often leads in these <em>invented weight variations</em>, not that it is likely to succeed in real life.</div>`;
 updatePresetStatus();
 localize($('#view-scenario'));
}
function renderAhp(){
 const criteria=state.criteria; const analysis=ahpAnalysis(criteria,state.ahpPairs||{});
 const pairRows=[];
 for(let i=0;i<criteria.length;i++)for(let j=i+1;j<criteria.length;j++){
   const a=criteria[i],b=criteria[j],key=[a.id,b.id].sort().join('|'),ratio=state.ahpPairs?.[key]??1,value=a.id<b.id?ratio:1/ratio;
   pairRows.push(`<label class="ahp-pair"><span data-no-i18n>${esc(viewText(a.name))} <small>vs</small> ${esc(viewText(b.name))}</span><select data-reverse="${a.id>b.id}" data-ahp-pair="${esc(key)}" aria-label="Relative importance of ${esc(viewText(a.name))} versus ${esc(viewText(b.name))}">${[1/9,1/7,1/5,1/3,1,3,5,7,9].map(v=>`<option value="${v}" ${Math.abs(value-v)<1e-8?'selected':''}>${v<1?`${esc(viewText(b.name))} ${Math.round(1/v)}×`:v===1?'Equal importance':`${esc(viewText(a.name))} ${v}×`}</option>`).join('')}</select></label>`);
 }
 const cr=analysis.cr===null?'—':`${(analysis.cr*100).toFixed(1)}%`;
 $('#ahp-panel').innerHTML=`<div class="panel-head"><div><span class="section-label">AHP WEIGHT CHECK</span><h2>Test pairwise priorities.</h2></div><span class="status-tag" style="background:${analysis.consistent?'#DBE4E6':'#FCDE75'}">${analysis.consistent?'Reviewable, not approved':'Review inconsistency'}</span></div><p class="subtle">Compare two criteria at a time. Values are reciprocal. AHP weights are shown for reflection; they do not overwrite your matrix weights.</p><div class="ahp-pairs">${pairRows.join('')||'<p>Add two or more criteria to compare priorities.</p>'}</div><div class="ahp-result"><strong>Consistency ratio: ${cr}</strong><span>${criteria.length<3?'CR is not meaningful below three criteria.':analysis.consistent?'CR ≤ 10% is a review guideline, not an automatic approval.':'CR > 10%: revisit contradictory pairwise judgments.'}</span><div>${criteria.map((c,i)=>`<span class="ahp-weight" data-no-i18n>${esc(viewText(c.name))}: ${(analysis.weights[i]*100).toFixed(1)}%</span>`).join('')}</div></div>`;
}
function renderSaved(){
 $('#saved-scenarios').innerHTML=state.snapshots.length?state.snapshots.map(s=>`<article class="saved-card"><strong data-no-i18n>${esc(s.name)}</strong><small>${esc(tinyDate(s.savedAt))} · ${state.criteria.length} weighted criteria</small><div class="saved-card-foot"><button data-load-snapshot="${esc(s.id)}">Load perspective ↗</button><button aria-label="Remove ${esc(s.name)}" data-delete-snapshot="${esc(s.id)}">×</button></div></article>`).join(''):'<div class="empty-state">No saved perspectives yet. Experiment with your weights and save the ones you want to revisit.</div>';
 localize($('#saved-scenarios'));
}
function riskLevel(risk){const score=risk.likelihood*risk.impact;return score>=15?'High':score>=8?'Medium':'Low'}
function renderRisks(){
 const risks=state.risks||[];
 $('#risk-register').innerHTML=`<div class="risk-grid" role="group" aria-label="Ordinal risk matrix">${Array.from({length:25},(_,i)=>{const likelihood=5-Math.floor(i/5),impact=(i%5)+1;const present=risks.filter(r=>r.likelihood===likelihood&&r.impact===impact).length;return `<span class="risk-cell risk-${riskLevel({likelihood,impact})}" title="Likelihood ${likelihood}, impact ${impact}">${present||''}</span>`}).join('')}</div><p class="risk-limit">Likelihood × impact is an ordinal prioritization aid: a score of 10 is not twice the risk of 5. Set scales for your context.</p>${risks.length?`<div class="risk-list">${risks.map(r=>`<article><strong data-no-i18n>${esc(r.name)}</strong><span>${r.likelihood} × ${r.impact} = ${r.likelihood*r.impact} · ${t(riskLevel(r))}</span><p data-no-i18n>${esc(r.mitigation)||t('No mitigation recorded.')}</p><button class="text-action" data-delete-risk="${esc(r.id)}">Remove</button></article>`).join('')}</div>`:'<p class="empty-state">No risks recorded. Add uncertainties that need active management.</p>'}`;
}
function renderHistory(){
 $('#project-history').innerHTML=(state.history||[]).length?state.history.slice(0,12).map(entry=>`<li><time>${esc(tinyDate(entry.at))}</time><span data-no-i18n>${esc(t(entry.event))}</span></li>`).join(''):'<li>No recorded changes yet.</li>';
}
function renderNotes(){
 for(const field of ['reflection','unknowns','condition'])$(`#journal-${field}`).value=state.notes?.[field]??'';
 const ranks=baseline();const r=ranks[0],tied=ranks.length>1&&Math.abs(ranks[0].score-ranks[1].score)<0.000001;$('#journal-mini').innerHTML=`<span class="section-label">THE CURRENT MODEL</span><h2 data-no-i18n>${esc(viewText(r?.name??'No leader yet'))}</h2><p>${t(tied?'Tied for highest model score':'Currently ranks first')} at ${r?percent(r.score):'—'} based on the criteria and scores you entered. This is a tool for reflection, not external validation.</p><button class="text-action" data-go="compare">Review your scoring ↗</button>`;
 renderRisks();renderHistory();
}
function setScore(optionId,criterionId,score){const o=state.options.find(x=>x.id===optionId);if(!o)return;o.scores[criterionId]=score===''||score===null?null:clamp(score,0,10);state.isExample=false;record('Rating updated');save();render();toast('Score updated')}
function setValue(optionId,criterionId,value){const o=state.options.find(x=>x.id===optionId);if(!o)return;const next=value===''?null:Number(value);o.scores[criterionId]=Number.isFinite(next)?next:null;state.isExample=false;record('Observed value updated');save();render()}
function openDialog({kicker,title,description='',fields=[],submit='Save changes',onSave}){
 closeSidebar();dialogAction=onSave;
 $('#dialog-kicker').textContent=kicker;$('#dialog-title').textContent=title;$('#dialog-description').textContent=description;$('#dialog-submit').textContent=submit;$('#dialog-submit').hidden=false;
 $('#dialog-fields').innerHTML=fields.map(f=>f.type==='library'?`<div class="library-list">${[...library].sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).map(d=>`<div class="library-item"><button type="button" data-open-decision="${esc(d.id)}" class="library-choice"><span class="library-choice-symbol">◇</span><span><strong data-no-i18n>${esc(d.sampleTemplateId?sample(d.title):d.title)}</strong><small>${esc(tinyDate(d.updatedAt))} · ${d.options.length} options · ${d.criteria.length} criteria ${state.id===d.id?'· Current':''}</small></span></button><button type="button" data-delete-decision="${esc(d.id)}" class="library-delete" aria-label="Delete ${esc(d.sampleTemplateId?sample(d.title):d.title)}">×</button></div>`).join('')}</div>`:f.type==='templates'?`<div class="template-list">${TEMPLATES.map(t=>`<button type="button" class="template-item" data-choose-template="${esc(t.id)}"><span>${t.symbol}</span><span><strong>${esc(sample(t.label))}</strong><small>${esc(sample(t.sub))}</small></span><span class="template-arrow">↗</span></button>`).join('')}</div>`:`<div class="dialog-field"><label for="field-${esc(f.id)}">${esc(f.label)}</label>${f.type==='textarea'?`<textarea id="field-${esc(f.id)}" name="${esc(f.id)}" maxlength="${f.max??300}" placeholder="${esc(f.placeholder??'')}">${esc(f.value??'')}</textarea>`:f.type==='select'?`<select id="field-${esc(f.id)}" name="${esc(f.id)}">${(f.options||[]).map(([value,label])=>`<option value="${esc(value)}" ${value===f.value?'selected':''}>${esc(label)}</option>`).join('')}</select>`:`<input id="field-${esc(f.id)}" name="${esc(f.id)}" type="${esc(f.type??'text')}" ${f.required?'required':''} min="${f.min??0}" max="${f.max??120}" ${f.type==='number'?'step="1"':''} value="${esc(f.value??'')}" placeholder="${esc(f.placeholder??'')}" />`}</div>`).join('');
 localize($('#dialog'));
 $('#dialog').showModal();
 const first=$('input,textarea,button[data-choose-template]',$('#dialog-fields'));first?.focus();
}
function openEditDecision(){openDialog({kicker:'THE QUESTION',title:'Name the choice.',description:'Give your decision a clear question. It can be as small or as significant as you like.',fields:[{id:'title',label:'Question or decision',required:true,max:120,value:viewText(state.title)},{id:'description',label:'A little context (optional)',type:'textarea',max:300,value:viewText(state.description)}],onSave:values=>{state.title=safeText(values.title,120);state.description=safeText(values.description,300);state.isExample=false;save();render();toast('Decision updated')}})}
function openNew(){if(library.length>=MAX_DECISIONS)return toast('Decision library is full.');openDialog({kicker:'A CLEAN SLATE',title:'What are you deciding?',description:'Begin with a blank workspace and a few editable starting points.',fields:[{id:'title',label:'Your question',required:true,max:120,placeholder:'Which direction should I take?'},{id:'description',label:'Some context (optional)',type:'textarea',max:300,placeholder:'What makes this decision important?'}],submit:'Create workspace ↗',onSave:values=>{if(!values.title.trim())return;if(!addDecision(blankForCurrentLocale(values.title,values.description)))return;navigate('compare');toast('New decision saved. Start by naming the options.')}})}
function openOptionEditor(id){const o=id?state.options.find(x=>x.id===id):null;if(!o&&state.options.length>=12)return toast('Maximum of 12 options per decision.');openDialog({kicker:o?'EDIT A PATH':'NEW PATH',title:o?'Refine this option.':'Another way forward.',description:'Describe this path in your own words. Ratings can be adjusted in the comparison matrix.',fields:[{id:'name',label:'Option name',required:true,value:o?viewText(o.name):'',max:75,placeholder:'A possible path'},{id:'note',label:'What does this option mean?',type:'textarea',value:o?viewText(o.note):'',max:300,placeholder:'What would this look like in practice?'},{id:'pros',label:'Pros (one per line)',type:'textarea',value:o?.pros??'',max:600,placeholder:'What makes this route attractive?'},{id:'cons',label:'Cons (one per line)',type:'textarea',value:o?.cons??'',max:600,placeholder:'What trade-offs or drawbacks exist?'}],onSave:values=>{if(!values.name.trim())return; if(o){o.name=safeText(values.name,75);o.note=safeText(values.note,300);o.pros=journalText(values.pros,600);o.cons=journalText(values.cons,600)}else{state.options.push({id:uid(),name:safeText(values.name,75),note:safeText(values.note,300),pros:journalText(values.pros,600),cons:journalText(values.cons,600),scores:Object.fromEntries(state.criteria.map(c=>[c.id,c.input==='value'?null:5]))})}state.isExample=false;record('Option saved');save();render();toast('Option saved')}})}
function openCriterionEditor(id){const c=id?state.criteria.find(x=>x.id===id):null;if(!c&&state.criteria.length>=12)return toast('Maximum of 12 criteria per decision.');openDialog({kicker:c?'EDIT CRITERION':'NEW CRITERION',title:c?'Make it measurable.':'What else matters?',description:'Choose an explicit 0–10 rating, or observed values normalized across the current alternatives. Cost values invert the scale so lower is better.',fields:[{id:'name',label:'Criterion name',required:true,max:70,value:c?viewText(c.name):'',placeholder:'e.g. Time flexibility'},{id:'weight',label:'Importance weight (0–100)',required:true,type:'number',min:0,max:100,value:c?.weight??20},{id:'input',label:'Input style',type:'select',value:c?.input??'rating',options:[['rating','Explicit 0–10 rating'],['value','Observed numeric value (min–max)']]},{id:'direction',label:'Direction for observed values',type:'select',value:c?.direction??'benefit',options:[['benefit','Benefit: higher is better'],['cost','Cost: lower is better']]},{id:'hint',label:'What does a 10/10 mean?',max:100,value:c?viewText(c.hint):'',placeholder:'Higher = better for this criterion'}],onSave:values=>{if(!values.name.trim())return;const name=safeText(values.name,70),weight=clamp(values.weight,0,100),hint=safeText(values.hint,100),input=values.input==='value'?'value':'rating',direction=values.direction==='cost'?'cost':'benefit';if(c){const changedInput=c.input!==input;if(changedInput&&!confirm(t('Changing input type resets scores for this criterion. Continue?')))return;c.name=name;c.weight=weight;c.hint=hint;c.input=input;c.direction=direction;if(changedInput)state.options.forEach(o=>o.scores[c.id]=input==='value'?null:5);delete state.scenarioWeights[c.id]}else{const id=uid();state.criteria.push({id,name,weight,hint,input,direction});state.options.forEach(x=>x.scores[id]=input==='value'?null:5)}state.isExample=false;record('Criterion saved');save();render();toast('Criterion saved')}})}
function openTemplates(){openDialog({kicker:'EXAMPLE DECISIONS',title:'Start somewhere.',description:'Try a sample, then replace the made-up ratings with your own. Your current decision remains saved in My decisions.',fields:[{id:'templates',type:'templates'}],onSave:()=>{}});$('#dialog-submit').hidden=true}
function loadTemplate(id){const t=TEMPLATES.find(x=>x.id===id);if(!t)return;if(!addDecision(makeDecision(t)))return;$('#dialog').close();navigate('overview');toast('Example created. Customize it to make it yours.')}
function saveScenario(){if(state.snapshots.length>=15)return toast('Maximum of 15 saved scenarios.');openDialog({kicker:'SAVE PERSPECTIVE',title:'Name this experiment.',description:'Keep a snapshot of these priorities so you can return to them later.',fields:[{id:'name',label:'Scenario name',required:true,max:60,value:'What if I prioritized differently?',placeholder:'My balanced priorities'}],onSave:values=>{state.snapshots.unshift({id:uid(),name:safeText(values.name,60)||'A different perspective',weights:weights(),savedAt:new Date().toISOString()});save();renderSaved();toast('Perspective saved')}})}
function download(blob,name){const link=document.createElement('a'),href=URL.createObjectURL(blob);link.href=href;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),5000)}
function fileStem(){return `elsewhere-${state.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45)||'decision'}`}
function importFile(file){if(!file)return;if(file.size>1500000){toast('This file is too large.');return}file.text().then(text=>{const parsed=JSON.parse(text);const imported=importDecision(parsed);if(!addDecision(imported))return;navigate('overview');toast('Decision added to your library')}).catch(()=>toast('Could not import this JSON decision.'))}
async function importBackup(file){
  if(!file)return;
  if(file.size>5000000)return toast('This backup is too large.');
  try{
    const {items,current}=restoreLibrary(JSON.parse(await file.text()),MAX_DECISIONS);
    if(!confirm(t('Replace all decisions on this device? Export your library first to keep a copy.')))return;
    if(!persist(items,current))return;
    library=items;state=current;mobileSelected=null;
    updateLibraryCount();navigate('overview');toast('Library backup restored');
  }catch{toast('Could not restore this library backup.')}
}
function exportFile(){download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),`${fileStem()}.json`);toast('Your decision has been exported')}
function exportBackup(){download(new Blob([JSON.stringify({version:2,currentId:state.id,exportedAt:new Date().toISOString(),items:library},null,2)],{type:'application/json'}),'elsewhere-library-backup.json');toast('Library backup exported')}

function exportCsv(){const rows=[[t('Decision'),viewText(state.title)],[],[t('Criterion'),t('Input'),t('Direction'),t('Weight'),...state.options.map(o=>viewText(o.name))]];state.criteria.forEach(c=>rows.push([viewText(c.name),t(c.input),c.input==='value'?t(c.direction):'',c.weight,...state.options.map(o=>o.scores[c.id]??'') ]));rows.push([],['Rank','Option','Weighted fit','Pros','Cons','Missing'].map(t));calculate(state).forEach((r,i)=>{const o=state.options.find(x=>x.id===r.id);rows.push([i+1,viewText(o.name),Number(r.score.toFixed(2)),o?.pros||'',o?.cons||'',r.missing.length])});download(new Blob([rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`${fileStem()}.csv`);toast('CSV report exported')}
function closeSidebar(){if($('#sidebar').classList.contains('open')){$('.main').inert=false;$('#menu-button').focus()}$('#sidebar').classList.remove('open');$('#mobile-scrim').hidden=true}

// Language preference is independent of user-owned decisions and backups.
document.addEventListener('click', event=>{
  const control=event.target.closest('button[data-locale]');
  if(!control || !setLocale(control.dataset.locale))return;
  localize(document);  // Restore static English or show Indonesian.
  render();           // Refresh the active view without overwriting user data.
  localize(document);
  closeSidebar();
});
// Navigation and global controls.
$$('.nav-item[data-view]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.view)));
document.addEventListener('click',e=>{const nav=e.target.closest('[data-go]');if(nav)navigate(nav.dataset.go)});
$('#hero-new').addEventListener('click',openNew);$('#hero-examples').addEventListener('click',openTemplates);
$('#step-question').addEventListener('click',openEditDecision);$('#example-personalize').addEventListener('click',()=>navigate('compare'));
$('#change-decision').addEventListener('click',openEditDecision);
for(const id of ['new-sidebar','new-top'])$(`#${id}`).addEventListener('click',openNew);
$('#templates-button').addEventListener('click',openTemplates);
for(const id of ['library-top','library-sidebar'])$(`#${id}`).addEventListener('click',openLibrary);
for(const id of ['export-button','export-from-notes'])$(`#${id}`).addEventListener('click',exportFile);
$('#export-csv').addEventListener('click',exportCsv);$('#export-backup').addEventListener('click',exportBackup);
$('#import-button').addEventListener('click',()=>$('#import-file').click());$('#mobile-import').addEventListener('click',()=>{closeSidebar();$('#import-file').click()});$('#mobile-export').addEventListener('click',()=>{closeSidebar();exportFile()});
$('#import-file').addEventListener('change',e=>{importFile(e.target.files?.[0]);e.target.value=''});
$('#backup-file').addEventListener('change',e=>{importBackup(e.target.files?.[0]);e.target.value=''});
$('#restore-backup').addEventListener('click',()=>$('#backup-file').click());
$('#menu-button').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('.main').inert=true;$('#close-sidebar').focus();$('#mobile-scrim').hidden=false});
$('#close-sidebar').addEventListener('click',closeSidebar);$('#mobile-scrim').addEventListener('click',closeSidebar);
$('#about-button').addEventListener('click',()=>openDialog({kicker:'ABOUT ELSEWHERE',title:'Better questions, not perfect answers.',description:'ELSEWHERE is a local-first decision tool. You decide the scores and weights. Rankings and stress-test variations follow transparent math; they are neither forecasts nor objective recommendations. We do not collect your information.',fields:[],submit:'Understood',onSave:()=>{}}));
// Modal.
$('#dialog-close').addEventListener('click',()=>$('#dialog').close());$('#dialog-cancel').addEventListener('click',()=>$('#dialog').close());
$('#dialog-form').addEventListener('submit',e=>{e.preventDefault();if(!$('#dialog-form').reportValidity())return;const values=Object.fromEntries(new FormData(e.currentTarget));const action=dialogAction;if([...e.currentTarget.querySelectorAll('[required]')].some(el=>!el.value.trim()))return;$('#dialog').close();action?.(values)});
$('#dialog-fields').addEventListener('click',e=>{const el=e.target.closest('[data-choose-template]');if(el)loadTemplate(el.dataset.chooseTemplate);const open=e.target.closest('[data-open-decision]');if(open)loadDecision(open.dataset.openDecision);const del=e.target.closest('[data-delete-decision]');if(del)deleteDecision(del.dataset.deleteDecision)});
// Options / criteria / score matrix.
$('#add-criterion').addEventListener('click',()=>openCriterionEditor(null));$('#add-option').addEventListener('click',()=>openOptionEditor(null));
$('#mobile-score').addEventListener('change',e=>{const selected=e.target.closest('#mobile-option-select');if(selected){mobileSelected=selected.value;renderMobileScore();localize($('#mobile-score'));return;}const range=e.target.closest('[data-mobile-score]');if(range&&mobileSelected)setScore(mobileSelected,range.dataset.mobileScore,range.value);const value=e.target.closest('[data-mobile-value]');if(value&&mobileSelected)setValue(mobileSelected,value.dataset.mobileValue,value.value)});
$('#mobile-score').addEventListener('input',e=>{const range=e.target.closest('[data-mobile-score]');if(range){const out=$(`#mobile-output-${CSS.escape(range.dataset.mobileScore)}`);if(out)out.textContent=`${range.value}/10`}});
$('#mobile-score').addEventListener('click',e=>{const edit=e.target.closest('[data-mobile-edit]');if(edit)openOptionEditor(edit.dataset.mobileEdit)});
$('#matrix-table').addEventListener('change',e=>{const t=e.target.closest('select[data-score-option]');if(t)setScore(t.dataset.scoreOption,t.dataset.scoreCriterion,t.value);const value=e.target.closest('input[data-value-option]');if(value)setValue(value.dataset.valueOption,value.dataset.valueCriterion,value.value)});
$('#matrix-table').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.editOption)openOptionEditor(b.dataset.editOption);
 if(b.dataset.editCriterion)openCriterionEditor(b.dataset.editCriterion);
 if(b.dataset.deleteOption){if(state.options.length<=2){toast('Keep at least two options to compare.');return}if(!confirm(t('Remove this option?')))return;state.options=state.options.filter(x=>x.id!==b.dataset.deleteOption);save();render();toast('Option removed')}
 if(b.dataset.deleteCriterion){if(state.criteria.length<=1||!confirm(t('Remove this criterion?')))return;const id=b.dataset.deleteCriterion;state.criteria=state.criteria.filter(x=>x.id!==id);state.options.forEach(x=>delete x.scores[id]);delete state.scenarioWeights[id];for(const s of state.snapshots)delete s.weights[id];save();render();toast('Criterion removed')}
});
$('#ahp-panel').addEventListener('change',e=>{const pair=e.target.closest('[data-ahp-pair]');if(!pair)return;state.ahpPairs[pair.dataset.ahpPair]=pair.dataset.reverse==='true'?1/Number(pair.value):Number(pair.value);record('AHP pairwise judgment updated');save();renderAhp();localize($('#ahp-panel'))});
// Live scenario controls.
$('#weight-controls').addEventListener('input',e=>{const input=e.target.closest('input[data-weight]');if(!input)return;state.scenarioWeights[input.dataset.weight]=clamp(input.value,0,100);$(`#value-${CSS.escape(input.dataset.weight)}`).textContent=input.value;save();renderScenarioResults()});
$('#reset-weights').addEventListener('click',()=>{state.scenarioWeights={};save();render();toast('Original priorities restored')});
$$('.pill').forEach(b=>b.addEventListener('click',()=>{const type=b.dataset.preset;const vals=Object.fromEntries(state.criteria.map(c=>[c.id,c.weight]));if(type==='balanced')state.scenarioWeights=Object.fromEntries(state.criteria.map(c=>[c.id,50]));else if(type==='invert'){const maximum=Math.max(1,...state.criteria.map(c=>c.weight));state.scenarioWeights=Object.fromEntries(state.criteria.map(c=>[c.id,maximum-c.weight+10]))}else state.scenarioWeights={};save();renderScenario()}));
$('#stress-range').addEventListener('input',renderScenarioResults);
$('#save-scenario').addEventListener('click',saveScenario);
$('#saved-scenarios').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.loadSnapshot){const s=state.snapshots.find(x=>x.id===b.dataset.loadSnapshot);if(s){state.scenarioWeights={...s.weights};save();render();toast('Saved perspective loaded')}}if(b.dataset.deleteSnapshot){state.snapshots=state.snapshots.filter(s=>s.id!==b.dataset.deleteSnapshot);save();renderSaved();toast('Perspective removed')}});
// Journal is saved locally as the user types (no remote requests).
for(const field of ['reflection','unknowns','condition'])$(`#journal-${field}`).addEventListener('input',e=>{state.notes[field]=journalText(e.target.value);save()});
$('#add-risk').addEventListener('click',()=>openDialog({kicker:'RISK REGISTER',title:'Name an uncertainty.',description:'Likelihood and impact use a 1–5 ordinal scale. Their product helps prioritize discussion; it is not a measured probability or monetary loss.',fields:[{id:'name',label:'Risk or uncertainty',required:true,max:100,placeholder:'e.g. Supplier lead time slips'},{id:'likelihood',label:'Likelihood (1 low – 5 high)',type:'number',required:true,min:1,max:5,value:3},{id:'impact',label:'Impact (1 low – 5 high)',type:'number',required:true,min:1,max:5,value:3},{id:'mitigation',label:'Response or mitigation',type:'textarea',max:500,placeholder:'What would reduce or manage it?'}],onSave:values=>{if(state.risks.length>=30)return toast('Maximum of 30 risks.');state.risks.unshift({id:uid(),name:safeText(values.name,100),likelihood:clamp(values.likelihood,1,5),impact:clamp(values.impact,1,5),mitigation:safeText(values.mitigation,500)});record('Risk added');save();render();toast('Risk added')}}));
$('#risk-register').addEventListener('click',e=>{const button=e.target.closest('[data-delete-risk]');if(!button)return;state.risks=state.risks.filter(r=>r.id!==button.dataset.deleteRisk);record('Risk removed');save();render();toast('Risk removed')});
$('#print-report').addEventListener('click',()=>window.print());

updateLibraryCount();
render();

const toolsMenu=document.querySelector('.tools-menu');toolsMenu?.addEventListener('click',e=>{if(e.target.closest('#import-button, #export-button'))toolsMenu.open=false});

for(const button of $$('[data-tool]'))button.addEventListener('click',()=>{
  closeSidebar();$('#'+button.dataset.tool).click();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('#dialog').open)closeSidebar();
});
matchMedia('(max-width: 900px)').addEventListener('change',closeSidebar);
for(const link of $$('a[href="#overview"]'))link.addEventListener('click',e=>{e.preventDefault();navigate('overview')});
