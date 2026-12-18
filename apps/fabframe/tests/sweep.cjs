// Reproducible cross-check fixtures. Pipe stdout to reference.py --sweep.
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const F=require("../frame.js"), FabPro=require("../engineering.js");
const source=fs.readFileSync(path.join(__dirname,"../app.js"),"utf8");
const calculate=vm.runInNewContext(source.slice(source.indexOf("const defs"),source.indexOf("function render"))+";calculate",{FabPro});
let i=0;
for(const design of ["open","upper","mid"])for(const support of ["pinned","fixed"]){
  const q=calculate({w:712.5,d:459.2,h:802.3,s:32.1,t:1.8,stock:6000,kerf:3,rho:7850,design});
  for(const at of ["shared","front","left","leg4","right","leg2","back","leg1","leg3"]){
    const v={at,support,fx:i%3===0?100:-40,fy:i%2?20:-30,fz:300,gravity:i%2?"on":"off",nu:.31,elastic:200000};
    console.log(JSON.stringify({inputs:{...v,w:q.w,d:q.d,h:q.h,s:q.s,t:q.t,material:q.rho,design},frame:F.analyse(q,v)}));
    i++;
  }
}
