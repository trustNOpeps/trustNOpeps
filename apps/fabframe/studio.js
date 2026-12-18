let state, proState, turn = 0, toastTimer;
const round = n => +n.toFixed(6);
const val = k => $(k).valueAsNumber;
const storageKey = "fabframe-v2";
const keys = ["projectname","revision","design","material",...defs.map(d=>d[0]),
  "stock","kerf","trim","price","labor","delivery","finish","markup","tax",
  "load","elastic","yield","deflimit","axis","wforce","wleg","wlength","wcount","wallow",...analysisKeys];
const config = () => ({format:"fabframe",version:4,...Object.fromEntries(keys.map(k=>[k,$(k).value]))});
const defaults = k => $(k).tagName==="SELECT" ? $(k).options[0].value : $(k).defaultValue;
function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent=message;
  toastTimer=setTimeout(()=>$("toast").textContent="",5000);
}
function invalid(field,message) {
  throw Object.assign(new Error(message),{field});
}
function validate(k,value) {
  const el=$(k), label=el.labels[0].firstChild.textContent.trim();
  const err=()=>invalid(k,L("Check ","Periksa ")+label+".");
  if(!["string","number"].includes(typeof value)||!String(value).trim()) err();
  if(el.tagName==="SELECT"){
    if(!Array.from(el.options).some(o=>o.value===String(value))) err();
    return String(value);
  }
  if(el.type==="number"){
    const probe=el.cloneNode();
    probe.value=String(value);
    if(!probe.validity.valid || !Number.isFinite(probe.valueAsNumber))
      invalid(k,label+" · "+L("Enter a value from ","Masukkan nilai dari ")+num(+el.min)+"–"+num(+el.max)+
        (el.step==="1"?L(" (whole numbers only)."," (bilangan bulat)."):el.step==="0.1"?L(" (one decimal place at most)."," (maksimal satu angka desimal).") : "."));
    return probe.valueAsNumber;
  }
  if(typeof value!=="string"||value.length>el.maxLength||/[\x00-\x1f\ufffe\uffff]/.test(value)) err();
  return value;
}
function model(v) {
  const {w,d,h,s,t,design,stock,trim,kerf,material}=v;
  if(2*t>=s) invalid("t",L("The wall must be thinner than half the tube side.","Tebal dinding harus kurang dari setengah sisi hollow."));
  if(Math.min(w,d)<=2*s) invalid(w<=2*s?"w":"d",L("Width and depth must each exceed two tube widths.","Lebar dan kedalaman harus lebih dari dua kali sisi hollow."));
  if(design!=="upper" && (h<=100+2*s || (design==="mid" && (Math.floor(h/2)<100+s || h-Math.floor(h/2)<2*s))))
    invalid("h",L("The rails overlap. Increase the height or select fewer levels.","Palang bertumpuk. Tambah tinggi rangka atau kurangi tingkat palang."));
  const minStock=Math.max(w-2*s,d-2*s,h)+kerf+2*trim;
  if(stock+1e-8<minStock) invalid("stock",L("Use a bar at least ","Panjang batang minimal ")+num(minStock)+" mm.");
  return calculate({w,d,h,s,t,stock,kerf,trim,design,rho:+material});
}
function readProject(p) {
  if(!p||p.format!=="fabframe"||![2,3,4].includes(p.version))
    throw Error(L("Choose a FABFRAME v2, v3 or v4 JSON file.","Pilih berkas JSON FABFRAME v2, v3 atau v4."));
  const v={};
  for(const k of keys) {
    const optional=["order","bow"].includes(k)||(p.version<4&&analysisKeys.includes(k))||k==="axis" || (p.version===2 && !["w","d","h","s","t","material","stock","kerf"].includes(k));
    v[k]=validate(k,p[k]===undefined && optional?defaults(k):p[k]);
  }
  if(v.fatigueType==="demo")for(const k of ["snRef","snCycles","snSlope"])v[k]=Number(defaults(k));
  validateSpectrum(v);
  model(v);
  return v;
}
function assign(values) {
  for(const k of keys) $(k).value=values[k];
}
function preview(q) {
  const mode=$("viewmode").value;
  $("rotate").disabled=mode!=="iso"||!q;
  $("view").innerHTML=q?projection(q,mode,mode==="iso"?turn:0):"";
  $("spec").textContent=q?`${num(q.w)} × ${num(q.d)} × ${num(q.h)} mm   /   SHS ${num(q.s)} × ${num(q.s)} × ${num(q.t)}`:"—";
  $("view").setAttribute("aria-label",$("viewmode").selectedOptions[0].textContent+" · "+$("spec").textContent);
}
function cuts(q) {
  const {packing,bins,parts,total,stock,kerf}=q;
  const levels=[...new Set(parts.slice(4).map(p=>num(p[2])))].join(" / ");
  $("levels").textContent=L("Rail undersides above floor","Sisi bawah palang dari lantai")+" · "+levels+" mm";
  $("mass").textContent=num(q.mass,2)+" kg";
  $("length").textContent=num(total/1000,4)+" m";
  $("bars").textContent=bins.length+" × "+num(stock/1000,4)+" m";
  $("piececount").textContent=parts.length+L(" pieces"," komponen");
  $("bom").innerHTML=q.rows.map(([name,l,n])=>`<tr><th scope="row">${partName(name)}</th><td>${num(l)}</td><td>${n}</td><td>${num(l*n)}</td></tr>`).join("");
  const totalStock=bins.length*stock, trim=bins.length*2*packing.trim, loss=parts.length*kerf;
  $("cutplan").textContent=num(100*total/totalStock)+L("% material use","% bahan terpakai");
  $("stockvisual").innerHTML=bins.map((b,i)=>`<div class="barrow">
    <div class="row"><b>${L("Bar ","Batang ")}${i+1}</b><span>${L("Offcut ","Sisa ")}${num(packing.capacity-b.used)} mm</span></div>
    <div class="bar" aria-hidden="true">${b.cuts.map(c=>`<span data-group="${c.name}" style="width:${100*c.cost/packing.capacity}%"></span>`).join("")}</div>
    <div class="pieces">${b.cuts.map(c=>`<span>${c.id} <b>${num(c.l)}</b></span>`).join("")} mm</div></div>`).join("");
  $("estimate").textContent=L("Total offcuts ","Total sisa ")+num(totalStock-total-trim-loss)+" mm · "+L("Saw loss ","Susut potong ")+num(loss)+" mm · "+L("End trim ","Pangkasan ")+num(trim)+" mm";
  $("packstatus").textContent=packing.optimal ? L("Minimum number of bars for this stock length.","Jumlah batang minimum untuk panjang ini.") :
    L("Search limit reached. A better arrangement may exist.","Pencarian mencapai batas. Susunan lain mungkin lebih hemat.");
  $("compare").innerHTML=[...new Set([3000,6000,12000,stock])].sort((a,b)=>a-b).map(size=>{
    try {
      const test=size===stock?packing:FabPro.pack(bins.flatMap(b=>b.cuts),size,kerf,packing.trim);
      return `<div class="row"><button data-stock="${size}" ${size===stock?"disabled":""}>${num(size/1000,4)} m</button><span>${test.bins.length} ${L("bars","batang")} · ${L("offcuts","sisa")} ${num(test.bins.length*test.capacity-total-loss)} mm${test.optimal?"":" *"}</span></div>`;
    } catch {return `<p>${size/1000} m · ${L("too short","terlalu pendek")}</p>`;}
  }).join("")+"<small>"+L("* Minimum not proven.","* Jumlah minimum belum terbukti.")+"</small>";
  const area=q.s**2-(q.s-2*q.t)**2;
  $("formula").textContent=`A = ${num(q.s)}² − (${num(q.s)} − 2 × ${num(q.t)})² = ${num(area,3)} mm²\nL = ${q.rows.map(r=>r[2]+" × "+num(r[1])).join(" + ")} = ${num(total)} mm\nm = ${num(area,3)} × ${num(total)} × 10⁻⁹ × ${num(q.rho)} = ${num(q.mass,3)} kg`;
}
function rows(id, data, warn=false) {
  $(id).classList.toggle("warn",warn);
  $(id).innerHTML=data.map(([key,value])=>`<div class="row"><span>${key}</span><b>${value}</b></div>`).join("");
}
function calculations(q,v) {
  const warnings=[];
  let quote,beam,weld;
  const ready=keys=>keys.every(k=>v[k]!=null);
  if(ready(["price","labor","finish","delivery","markup","tax"])) {
    quote=FabPro.quote({...v,bars:q.bins.length});
    rows("quoteresult",[[L("Material","Bahan"),money(quote.material)],[L("Total cost","Total biaya"),money(quote.cost)],
      ["Markup",money(quote.profit)],[L("Tax","Pajak"),money(quote.taxAmount)],["Total",money(quote.total)]]);
    $("total").textContent=money(quote.total);
  }
  if(ready(["load","elastic","yield","deflimit","axis"])) {
    const span=round((v.axis==="depth"?q.d:q.w)-2*q.s);
    beam=FabPro.beam({s:q.s,t:q.t,L:span,P:v.load,E:v.elastic,Fy:v.yield,limit:v.deflimit});
    const over=beam.stress>=v.yield||beam.deflectionRatio>=1;
    if(over) warnings.push(L("Rail stress or deflection meets or exceeds the entered limit.","Tegangan atau lendutan palang mencapai atau melampaui batas yang dimasukkan."));
    rows("beamresult",[[L("Clear span","Bentang bersih"),num(span)+" mm"],[L("Bending stress","Tegangan lentur"),num(beam.stress,2)+" MPa"],
      [L("Stress / yield","Tegangan / luluh"),num(100*beam.stress/v.yield)+"%"],
      [L("Deflection / limit","Lendutan / batas"),num(beam.deflection,3)+" / "+num(beam.limit,3)+" mm"],
      [L("Deflection ratio","Rasio lendutan"),num(100*beam.deflectionRatio)+"%"]],over);
  }
  if(ready(["wforce","wleg","wlength","wcount","wallow"])) {
    weld=FabPro.weld({force:v.wforce,leg:v.wleg,length:v.wlength,count:v.wcount,allowable:v.wallow});
    if(weld.utilization>=1) warnings.push(L("Weld shear meets or exceeds the entered limit.","Tegangan geser las mencapai atau melampaui batas yang dimasukkan."));
    rows("weldresult",[[L("Throat","Tebal leher"),num(weld.throat,3)+" mm"],[L("Effective area","Luas efektif"),num(weld.area,2)+" mm²"],
      [L("Average shear","Geser rata-rata"),num(weld.stress,2)+" MPa"],[L("Shear / allowable","Geser / batas izin"),num(weld.utilization*100)+"%"]],weld.utilization>=1);
  }
  return {quote,beam,weld,warnings};
}
function updateStudio(persist=true) {
  state=null;
  proState=null;
  const v={}, errors=[];
  for(const k of keys) {
    $(k).removeAttribute("aria-invalid");
    $(k).removeAttribute("aria-describedby");
    try {v[k]=validate(k,$(k).value)} catch(e){ errors.push(e); }
  }
  if(["w","d","h","s","t","design","material","stock","kerf","trim"].every(k=>v[k]!=null)) {
    try {state=model(v)} catch(e){errors.unshift(e)}
  }
  if(analysisKeys.every(k=>v[k]!=null))try{validateSpectrum(v)}catch(e){errors.push(e)}
  document.querySelectorAll(".validation").forEach(e=>e.remove());
  for(const e of errors) if(e.field) {
    $(e.field).setAttribute("aria-invalid","true");
    const note=document.createElement("small");
    note.className="validation";
    note.id="error-"+e.field;
    note.textContent=e.message;
    $(e.field).setAttribute("aria-describedby",note.id);
    $(e.field).labels[0].after(note);
  }
  const dims=[v.w,v.d,v.h].join(",");
  $("preset").value=Array.from($("preset").options).some(o=>o.value===dims)?dims:"custom";
  $("preset").querySelector('[value="custom"]').disabled=true;
  for(const k of ["levels","piececount","stockvisual","cutplan","bom","estimate","packstatus","compare","formula","printout"]) $(k).textContent="";
  for(const k of ["mass","length","bars","total","beamresult","weldresult","quoteresult"]) $(k).textContent="—";
  preview(state);
  if(state) {
    cuts(state);
    proState=calculations(state,v);
  }
  refreshAnalysis(state,v,errors);
  clearEvidence();
  const msg=L("Material sets density only. Check the modulus, yield strength, weld allowable and price against your specifications.",
    "Bahan menentukan massa jenis. Sesuaikan modulus, tegangan luluh, batas geser las, dan harga dengan spesifikasi proyek.");
  $("materialNote").textContent=$("material").selectedOptions[0].textContent+" · "+num(+v.material)+" kg/m³. "+msg;
  $("error").replaceChildren();
  if(errors.length){
    const link=document.createElement("a");
    link.href="#"+(errors[0].field||"parameters");
    link.textContent=errors[0].message;
    $("error").append(link);
  } else if(proState?.warnings.length) {
    const link=document.createElement("a");
    link.href=$("structureAlert").textContent?"#structure":"#checks";
    link.textContent=proState.warnings.join(" ");
    $("error").append(link);
  }
  const blocked=!state||!!errors.length;
  for(const k of ["json","report","package","zip"]) $(k).disabled=blocked;
  for(const k of ["csv","step","dxf","cad"]) $(k).disabled=!state;
  $("shop").disabled=$("drawing").disabled=!state||!v.projectname||!v.revision;
  for(const k of ["shop","drawing","step","cad","dxf","zip","package"])if(!proState?.geometryCheck)$(k).disabled=true;
  $("limitWarning").textContent=(proState?.warnings||[]).filter(w=>!$("structureAlert").textContent.includes(w)).join(" ");
  $("quotecsv").disabled=!proState?.quote;
  if(blocked) $("status").textContent=L("Fix inputs to save or export ZIP","Perbaiki isian untuk menyimpan atau mengunduh ZIP");
  else if(persist) {
    try {
      localStorage.setItem(storageKey,JSON.stringify(config()));
      $("status").textContent=L("Saved in this browser","Tersimpan di peramban ini");
    } catch {
      $("status").textContent=L("Storage unavailable. Save JSON.","Penyimpanan gagal. Simpan JSON.");
    }
  }
}
function save(name,content,type="text/plain") {
  const link=document.createElement("a");
  link.href=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));
  link.download="fabframe-"+name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  toast(L("Download requested","Unduhan dimulai")+" · "+link.download);
}
function printReport(){
  const section=(heading,ids)=>`<h2>${heading}</h2>${ids.map(k=>$(k).outerHTML.replace(/ id="[^"]+"/g,"")).join("")}`;
  const fields=keys.filter(k=>!analysisKeys.includes(k)&&!["projectname","revision","design","material"].includes(k)).map(k=>
    `<div>${escapeXML($(k).labels[0].firstChild.textContent)}${defs.some(d=>d[0]===k)?" (mm)":""} · ${escapeXML($(k).selectedOptions?.[0].textContent ?? $(k).value)}</div>`).join("");
  $("printout").innerHTML=`<div class="sheet">${drawing(state)}
    <p>${escapeXML($("levels").textContent)}</p><p>${escapeXML(document.querySelector(".note").firstChild.textContent)}</p></div>
    <div class="cutSheet">
      ${section($("cutplan").textContent,["stockvisual","estimate","packstatus"])}
      <p>${escapeXML($("spec").textContent)} · ${escapeXML($("mass").textContent)} · ${escapeXML($("bars").textContent)}</p></div>
    <div class="sheet"><h2>${escapeXML($("projectname").value)} · Rev. ${escapeXML($("revision").value)}</h2>
      <div class="params">${fields}</div>
      ${section(L("Estimate","Estimasi"),["quoteresult"])}
      ${section(L("Rail and weld","Palang dan las"),["materialNote","beamresult","weldresult"])}
      <p>${proState.warnings.join(" ")}</p>
      <p>${Array.from($("checks").closest("section").querySelectorAll(".split p"),p=>p.textContent).join(" ")}</p>
    </div>${analysisPrint()}${$("order").value==="second"?`<div class="sheet">
      <h2>${escapeXML($("projectname").value)} · ${L("Second-order response","Respons orde kedua")}</h2>
      <p>${L("Initial mode amplitude","Amplitudo awal modus")} ±${fmt(val("bow"))} mm</p>
      ${section(L("Plate and frame","Pelat dan rangka"),["advanced","structureAlert"])}
      <p>${escapeXML($("secondPanel").querySelector("p").textContent)}</p>
      ${section(L("Linear member forces","Gaya komponen linier"),["memberTable"])}
      </div>`:""}`;
}
function bind() {
  bindEvidence();
  $("compareFrames").onclick=compareLayouts;
  $("shape").onchange=()=>{if(proState?.frame)diagram(proState.frame)};
  for(const k of keys) $(k).addEventListener("input",()=>{
    if(k==="order"&&$("order").value==="linear")$("bow").value="0";
    if(k==="fatigueType"){
      for(const id of ["snRef","snCycles","snSlope"])$(id).value=$(k).value==="custom"?"":defaults(id);
      if($(k).value==="off")for(const id of analysisKeys.slice(12,18))$(id).value=defaults(id);
    }
    if(k==="material") {
      $("fatigueType").value="off";
      for(const id of analysisKeys.slice(9,18))$(id).value=defaults(id);
      // A change of alloy must not silently reuse the previous design values.
      for(const f of ["elastic","yield","wallow"]) $(f).value="";
      toast(L("Enter properties for this material under Checks.","Isi sifat bahan di bagian Perhitungan."));
    }
    render();
  });
  $("preset").onchange=()=>{
    if($("preset").value==="custom") return;
    $("preset").value.split(",").forEach((n,i)=>$(["w","d","h"][i]).value=n);
    render();
  };
  $("compare").onclick=e=>{
    if(!e.target.dataset.stock)return;
    $("stock").value=e.target.dataset.stock;
    render();
    $("stock").focus();
    toast(L("Check the price per bar.","Periksa kembali harga per batang."));
  };
  $("rotate").onclick=()=>{turn=(turn+1)%4;preview(state)};
  $("viewmode").onchange=()=>{turn=0;preview(state)};
  $("reset").onclick=()=>{
    const previous=config();
    $("eKind").onchange();
    assign(Object.fromEntries(keys.map(k=>[k,defaults(k)])));
    turn=0;
    $("viewmode").value="iso";$("shape").value="motion";
    render();
    const undo=document.createElement("button");
    undo.textContent=L("Undo reset","Batalkan");
    undo.onclick=()=>{assign(previous);render();toast(L("Restored","Dipulihkan"))};
    toast(L("Defaults restored. ","Nilai awal dipulihkan. "));
    $("toast").append(undo);
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$("toast").replaceChildren(),15000);
  };
  $("open").onclick=()=>$("import").click();
  $("import").onchange=async event=>{
    const f=event.target.files[0];
    if(!f)return;
    try{
      if(f.size>100000)throw Error(L("File exceeds 100 KB.","Ukuran berkas melebihi 100 KB."));
      const project=readProject(JSON.parse(await f.text()));
      $("eKind").onchange();
      assign(project);
      turn=0;
      render();
      toast(L("Project opened","Proyek dibuka"));
    }catch(e){
      toast(e instanceof SyntaxError?L("Invalid JSON file.","Format JSON tidak valid."):e.message);
    }finally{event.target.value=""}
  };
  const downloads={
    analysisFile:()=>["analysis.json",JSON.stringify(frameData(),null,2),"application/json"],
    memberCSV:()=>["members.csv",membersCSV(),"text/csv"],
    shop:()=>["workshop.zip",zipStore({
      "drawing.svg":drawing(state), "cuts.csv":cutCSV(state),
      "frame.step":FabCad.step(state), "plan.dxf":planDXF(state),
      "README.txt":[
        "FABFRAME 4.1 · "+$("projectname").value+" / "+$("revision").value,
        $("material").selectedOptions[0].textContent+" · "+$("spec").textContent,
        $("bars").textContent+" · "+$("levels").textContent, $("packstatus").textContent,
        L("Preliminary geometry only. Check loads, joints, material grade and tolerances before cutting.",
          "Geometri awal. Periksa beban, sambungan, mutu bahan, dan toleransi sebelum memotong."),
        ...(proState?.warnings||[]),
      ].join("\n"),
    })],
    package:()=>["manufacturing.zip",archive(state,proState)],
    step:()=>["frame.step",FabCad.step(state),"application/step"],
    drawing:()=>["drawing.svg",drawing(state),"image/svg+xml"],
    csv:()=>["cuts.csv",cutCSV(state),"text/csv"],
    dxf:()=>["plan.dxf",planDXF(state),"application/dxf"],
    cad:()=>["frame.FCMacro",macro(state)],
    json:()=>["project.json",JSON.stringify(config(),null,2),"application/json"],
    quotecsv:()=>["quotation.csv",quoteCSV(proState.quote),"text/csv"],
  };
  downloads.zip=downloads.package;
  for(const [k,make] of Object.entries(downloads)) $(k).onclick=()=>{
    try { save(...make()) } catch(e){toast(L("Export failed. Check your inputs.","Ekspor gagal. Periksa isian proyek."));console.error(e)}
  };
  $("report").onclick=()=>window.print();
  for(const k of ["en","id"]) $(k).onclick=()=>{
    if(lang===k)return;
    const p=config(),mode=$("viewmode").value;
    const isExample=p.projectname===defaults("projectname")&&p.revision==="A";
    lang=k;
    try{localStorage.setItem("fabframe-lang",lang)}catch{}
    layout();bind();
    if(isExample)p.projectname=defaults("projectname");
    assign(p);
    $("viewmode").value=mode;
    $("toast").replaceChildren();
    render();
  };
}
window.addEventListener("beforeprint",()=>{
  if(!$("report").disabled) printReport();
  else $("printout").textContent=$("error").textContent;
});
window.addEventListener("afterprint",()=>$("printout").replaceChildren());
layout();
bind();
try{
  const raw=localStorage.getItem(storageKey);
  if(raw)assign(readProject(JSON.parse(raw)));
  render();
}catch(e){
  updateStudio(false);
  $("status").textContent=L("Could not restore the last project. Showing defaults.","Proyek terakhir gagal dimuat. Nilai awal ditampilkan.");
}
