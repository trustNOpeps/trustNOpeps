import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDecision,importDecision,normalizedRating,ahpAnalysis,restoreLibrary,csvCell} from '../core.js';

test('null is excluded from both endpoints and preserved on import',()=>{
  const d=makeDecision(),c=d.criteria[0];
  c.input='value';
  d.options.forEach((o,i)=>o.scores[c.id]=[20,80,null][i]);
  assert.equal(normalizedRating(d,d.options[0],c),0);
  c.direction='cost';
  assert.equal(normalizedRating(d,d.options[0],c),10);
  const copy=importDecision(d);
  assert.equal(copy.options[2].scores[copy.criteria[0].id],null);
});

test('blank ratings and real zero stay distinct',()=>{
  const d=makeDecision(),key=d.criteria[0].id;
  d.options[0].scores[key]=null;
  d.options[1].scores[key]=0;
  const copy=importDecision(d);
  assert.deepEqual(copy.options.slice(0,2).map(o=>o.scores[copy.criteria[0].id]),[null,0]);
});

test('restore retains active selection, line breaks, history and pair direction',()=>{
  const d=makeDecision();
  d.notes.reflection='A\nB';
  d.history=[{at:'2026-01-01',event:'Rating updated'}];
  d.ahpPairs={'novelty|rest':5};
  const {current}=restoreLibrary({items:[makeDecision(),d],currentId:d.id});
  assert.equal(current.notes.reflection,d.notes.reflection);
  assert.equal(current.history[0].event,d.history[0].event);
  assert.deepEqual(ahpAnalysis(current.criteria,current.ahpPairs).weights,ahpAnalysis(d.criteria,d.ahpPairs).weights);
});
test('reject duplicate IDs, malformed scores and oversized libraries',()=>{
  const d=makeDecision();
  assert.throws(()=>restoreLibrary({items:Array(31).fill(d)}));
  d.options[0].scores[d.criteria[0].id]='abc';
  assert.throws(()=>importDecision(d));
  d.options[0].scores[d.criteria[0].id]=3;
  d.criteria[1].id=d.criteria[0].id;
  assert.throws(()=>importDecision(d));
});
test('quote CSV separators and neutralize formula-like labels',()=>{
  assert.equal(csvCell(' =A,"B"'),'"\' =A,""B"""');
  assert.equal(csvCell(-2),'"-2"');
});
