// Local checks for user-supplied observations. Never transmit observations.
(function(root){
"use strict";
function rainflow(history){
  if(history.length<2||!history.every(Number.isFinite))throw Error("history");
  const peaks=[],stack=[],bins=[];
  for(const value of history){
    if(value===peaks.at(-1))continue;
    if(peaks.length>=2&&(value-peaks.at(-1))*(peaks.at(-1)-peaks.at(-2))>0)peaks.pop();
    peaks.push(value);
  }
  const record=(a,b,n)=>bins.push({range:Math.abs(a-b),mean:(a+b)/2,n});
  for(const peak of peaks){
    stack.push(peak);
    while(stack.length>=3){
      const [a,b,c]=stack.slice(-3);
      if(Math.abs(c-b)<Math.abs(b-a))break;
      if(stack.length===3){record(a,b,.5);stack.shift()}
      else {record(a,b,1);stack.splice(-3,2)}
    }
  }
  for(let i=1;i<stack.length;i++)record(stack[i-1],stack[i],.5);
  return bins;
}
function weld(samples,ref,cycles,m){
  if(![ref,cycles,m].every(x=>Number.isFinite(x)&&x>0)||!Number.isSafeInteger(cycles))throw Error("curve");
  const history=samples.map(([a,b])=>(5*a-2*b)/3);
  const bins=rainflow(history);
  if(!bins.length)throw Error("constant");
  let damage=0,range=0;
  for(const b of bins){
    b.damage=b.n/cycles*(b.range/ref)**m;
    range=Math.max(range,b.range);
    damage+=b.damage;
  }
  if(!Number.isFinite(damage)||damage<=0)throw Error("damage");
  return {ref,cycles,m,damage,range,bins,history};
}
function observations(raw,kind,frame){
  const rows=raw.trim().split(/\r?\n/).map((line,i)=>{
    const parts=line.split(",").map(x=>x.trim());
    if(parts.length!==2||parts.some(x=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(x)||!Number.isFinite(+x)||Math.abs(+x)>1e12))throw Error(String(i+1));
    return parts.map(Number);
  });
  if(kind==="weld")return rows;
  if(kind==="trial"){
    if(!frame||rows.some(([id])=>!Number.isInteger(id)||!frame.mesh.nodes[id]))throw Error("node");
    const data=rows.map(([id,measured])=>{
      const predicted=frame.mesh.deformed[id][2];
      return {id,xyz:frame.mesh.nodes[id],measured,predicted,error:predicted-measured};
    });
    return {data,rmseMM:Math.sqrt(data.reduce((a,b)=>a+b.error**2,0)/data.length)};
  }
  if(rows.some(([price,paid])=>!(price>0&&Number.isSafeInteger(price)&&[0,1].includes(paid))))throw Error("price");
  const groups=new Map();
  for(const [price,paid] of rows){
    const g=groups.get(price)||{price,offers:0,paid:0};
    g.offers++;g.paid+=paid;groups.set(price,g);
  }
  return Array.from(groups.values()).map(g=>({...g,conversion:g.paid/g.offers}));
}
root.Evidence={rainflow,weld,observations};
if(typeof module!=="undefined")module.exports=root.Evidence;
})(globalThis);

function evidencePanel(){
  return `<details id="evidence"><summary>${L("Check weld data, load tests or paid trials","Periksa data las, uji beban, atau uji penjualan")}</summary>
    ${select("eKind",L("Evidence","Jenis data"),[["weld",L("Weld toe · stress history","Kaki las · riwayat tegangan")],["trial",L("Measured displacement","Perpindahan terukur")],["offers",L("Paid pilots","Uji coba berbayar")]])}
    <div id="eWeld">
      <p>${L("Type a surface hot spot only. Paste paired, signed normal stresses perpendicular to the weld toe at 0.4t and 1.0t (MPa), in time order, from a validated fine mesh or measurements. Use a matching single-slope hot-spot curve over the full range. Include all reversals. Do not use member peaks or weld root data.","Hanya untuk titik kritis permukaan tipe a. Tempel pasangan tegangan normal bertanda yang tegak lurus garis kaki las pada 0,4t dan 1,0t (MPa), sesuai urutan waktu, dari mesh halus tervalidasi atau pengukuran. Gunakan kurva satu kemiringan yang sesuai untuk seluruh rentang. Sertakan semua pembalikan. Jangan memakai puncak tegangan batang atau data akar las.")}</p>
      <div class="cols three">${input("eRef","Δσ ref (MPa)","",.01,1e5)}${input("eN","N ref","",1,1e12,1)}${input("eM","m","",1,12)}</div>
    </div>
    <div id="eTest" hidden><p>${L("Match the current load, gravity and anchors. Enter node ID and measured Z displacement in mm, upward positive, relative to the unloaded frame. Compare with the linear solution. Use an independently approved test procedure.","Samakan kondisi beban, berat sendiri, dan angkur. Isi ID simpul dan perpindahan Z terukur dalam mm dari kondisi tanpa beban. Arah atas positif. Pembanding memakai model linier. Gunakan prosedur uji yang telah disetujui secara independen.")}</p><details><summary>${L("Node coordinates","Koordinat simpul")}</summary><div id="eNodes"></div></details></div>
    <p id="eOffers" hidden>${L("One genuine FABFRAME software offer per customer. Enter the price in IDR and 1 for a confirmed payment or 0 for a closed offer without payment. Exclude pending deals, duplicates and free demos. Keep customer names private.","Satu penawaran perangkat lunak FABFRAME per calon pelanggan. Isi harga dalam rupiah dan angka 1 untuk pembayaran terkonfirmasi atau 0 untuk penawaran yang sudah ditutup tanpa pembayaran. Abaikan penawaran tertunda, duplikat, dan demo gratis. Jangan masukkan nama pelanggan.")}</p>
    <label>${L("Reference · detail and curve source, test or cohort","Referensi · detail dan sumber kurva, pengujian, atau kelompok pelanggan")}<input id="eSource" maxlength="160"></label>
    <label>${L("Two columns per row, comma separated, decimal point, no header","Dua kolom tiap baris, pisahkan dengan koma, gunakan titik desimal, tanpa judul kolom")}<textarea rows="5" style="width:100%;box-sizing:border-box;font:inherit" id="eRaw"></textarea></label>
    <p>${L("Local session only. Save results before switching language or projects.","Data hanya ada di sesi ini. Simpan hasil sebelum mengganti bahasa atau proyek.")}</p>
    <div class="row"><button id="eRun">${L("Evaluate data","Hitung hasil")}</button>${down("eSave",L("Evidence JSON","Data uji JSON"))}</div>
    <div id="eResult" role="status"></div></details>`;
}
function clearEvidence(){
  $("eSave").disabled=true;$("eSave").onclick=null;
  $("eResult").replaceChildren();
  $("eNodes").replaceChildren();
  if($("eKind").value==="trial"&&proState?.frame){
    $("eNodes").innerHTML=dataTable("mm",["ID","X","Y","Z"],proState.frame.mesh.nodes.map((p,i)=>[i,...p.map(x=>fmt(x,4))]));
  }
}
function bindEvidence(){
  $("eKind").onchange=()=>{
    const k=$("eKind").value;
    $("eWeld").hidden=k!=="weld";$("eTest").hidden=k!=="trial";$("eOffers").hidden=k!=="offers";
    $("eSource").value=$("eRaw").value="";
    clearEvidence();
  };
  $("evidence").oninput=clearEvidence;
  $("eRun").onclick=()=>{
    clearEvidence();
    const kind=$("eKind").value,source=$("eSource").value.trim(),raw=$("eRaw").value;
    const target=$("eResult");
    try{
      if(!source)throw Error("source");
      let result=Evidence.observations(raw,kind,proState?.frame);
      if(kind==="weld"){
        if(["eRef","eN","eM"].some(k=>!$(k).validity.valid))throw Error("curve");
        result=Evidence.weld(result,val("eRef"),val("eN"),val("eM"));
        target.textContent=L("Weld toe · rainflow, including half cycles","Kaki las · rainflow, termasuk setengah siklus")+" · Δσ max "+fmt(result.range)+" MPa · D "+fmt(result.damage,7)+
          (result.damage>=1?L(" · Damage limit reached."," · Batas kerusakan tercapai."):L(" · Review curve applicability and remaining load history."," · Tinjau kesesuaian kurva dan sisa riwayat beban."));
      }else if(kind==="trial"){
        target.innerHTML=dataTable("RMSE "+fmt(result.rmseMM,5)+" mm",["ID",L("Measured","Terukur"),L("Linear","Linier"),"Δ mm"],result.data.map(r=>[r.id,...[r.measured,r.predicted,r.error].map(x=>fmt(x,5))]));
      }else target.innerHTML=dataTable(L("Recorded decisions","Keputusan tercatat"),["IDR",L("Offers","Penawaran"),L("Paid","Dibayar"),"%"],result.map(r=>[money(r.price),r.offers,r.paid,fmt(100*r.conversion,1)]));
      const report=JSON.stringify({kind,source,raw,result,project:kind==="offers"?undefined:config()},null,2);
      $("eSave").disabled=false;$("eSave").onclick=()=>save(kind+".json",report,"application/json");
    }catch{target.textContent=L("Check the reference, both columns, curve or node IDs. Stress must vary.","Periksa referensi, kedua kolom, kurva atau ID simpul. Tegangan harus berubah.") }
  };
}
