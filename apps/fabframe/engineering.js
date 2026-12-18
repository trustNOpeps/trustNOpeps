/* FABFRAME 3 engineering utilities. Units: N, mm, MPa, IDR. */
(function(root){
'use strict';
function finite(x,min,max,name){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error('Invalid '+name);return x}
function pack(cuts,stock,kerf,trim=0){
 finite(stock,1,12000,'stock');finite(kerf,0,10,'kerf');finite(trim,0,100,'end trim');
 const capacity=stock-2*trim;if(capacity<=0||!Array.isArray(cuts)||!cuts.length||cuts.length>24)throw Error('Invalid stock/cuts');
 const items=cuts.map(c=>({...c,cost:finite(c.l,0.01,12000,'cut length')+kerf})).sort((a,b)=>b.cost-a.cost);
 if(items.some(c=>c.cost>capacity+1e-8))throw Error('Cut exceeds usable stock');
 let best=[];for(const c of items){let b=best.find(b=>b.used+c.cost<=capacity+1e-8);if(!b){b={used:0,cuts:[]};best.push(b)}b.used+=c.cost;b.cuts.push(c)}
 const lower=Math.ceil((items.reduce((a,c)=>a+c.cost,0)-1e-8)/capacity);let nodes=0,limited=false;
 function dfs(i,bins){if(best.length===lower||limited)return;if(++nodes>200000){limited=true;return}if(i===items.length){if(bins.length<best.length)best=bins.map(b=>({used:b.used,cuts:b.cuts.slice()}));return}
 const c=items[i],seen=new Set();for(const b of bins){const k=b.used.toFixed(8);if(seen.has(k)||b.used+c.cost>capacity+1e-8)continue;seen.add(k);b.used+=c.cost;b.cuts.push(c);dfs(i+1,bins);b.cuts.pop();b.used-=c.cost}
 if(bins.length+1<best.length){bins.push({used:c.cost,cuts:[c]});dfs(i+1,bins);bins.pop()}}
 dfs(0,[]);return {bins:best,optimal:!limited||best.length===lower,lower,nodes,capacity,trim,kerf};
}
function beam({s,t,L,P,E,Fy,limit=360}){
 for(const [k,v,min,max] of [['s',s,1,1000],['t',t,.01,500],['L',L,1,100000],['P',P,0,1e8],['E',E,1,1e7],['Fy',Fy,1,1e5],['limit',limit,1,10000]])finite(v,min,max,k);
 if(2*t>=s)throw Error('Invalid hollow profile');
 const I=(s**4-(s-2*t)**4)/12,Z=I/(s/2),A=s*s-(s-2*t)**2,M=P*L/4,stress=M/Z,deflection=P*L**3/(48*E*I);
 return {I,Z,A,M,stress,deflection,limit:L/limit,yieldRatio:stress?Fy/stress:null,deflectionRatio:deflection/(L/limit)};
}
function weld({force,leg,length,count,allowable}){
 for(const [k,v,min,max] of [['force',force,0,1e8],['leg',leg,.1,50],['length',length,1,100000],['count',count,1,100],['allowable',allowable,1,1000]])finite(v,min,max,k);
 if(!Number.isInteger(count))throw Error('Weld count must be integer');
 const throat=leg/Math.sqrt(2),area=throat*length*count,stress=force/area;return {throat,area,stress,utilization:stress/allowable};
}
function quote({bars,price,labor,finish,delivery,markup,tax}){
 for(const [k,v] of Object.entries({bars,price,labor,finish,delivery,markup,tax}))finite(v,0,k==='markup'||k==='tax'?100:1e12,k);
 if(!Number.isInteger(bars))throw Error('Invalid bar count');const material=bars*price,cost=material+labor+finish+delivery,profit=cost*markup/100,subtotal=cost+profit,taxAmount=subtotal*tax/100;return {material,cost,profit,subtotal,taxAmount,total:subtotal+taxAmount};
}
function geometry(w,d,h,s,design){
 if(!['open','upper','mid'].includes(design))throw Error('Unknown design');
 const parts=[],rows=[['Leg',h,4]];for(const x of [0,w-s])for(const y of [0,d-s])parts.push([x,y,0,s,s,h,2]);
 const levels=design==='upper'?[h-s]:design==='mid'?[100,Math.floor(h/2),h-s]:[100,h-s];
 if(levels.some((z,i)=>i&&z-levels[i-1]<s-1e-8))throw Error('Rail levels overlap');
 for(const z of levels){for(const y of [0,d-s])parts.push([s,y,z,w-2*s,s,s,0]);for(const x of [0,w-s])parts.push([x,s,z,s,d-2*s,s,1])}
 rows.push(['Width rail',w-2*s,2*levels.length],['Depth rail',d-2*s,2*levels.length]);return {parts:parts.map(part=>part.map(v=>+v.toFixed(8))),rows:rows.map(([name,l,n])=>[name,+l.toFixed(8),n])};
}
const api={pack,beam,weld,quote,geometry};root.FabPro=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
