// FABFRAME engineering workspace. The model is independent of the display language.
const analysisKeys=["support","at","gravity","fx","fy","fz","nu","dispLimit","fatigueType",
  "snRef","snCycles","snSlope","min1","max1","cycles1","min2","max2","cycles2","order","bow"];
const fmt=(x,d=3)=>x===null?"—":(x!==0&&(Math.abs(x)<10**(-d)||Math.abs(x)>1e7)?x.toExponential(2):num(x,d));
const blockInputs=i=>`<h3>${L("Load block","Blok beban")} ${i}</h3><div class="cols three">
  ${input("min"+i,L("Min. ×","Min. ×"),0,-10,10)}
  ${input("max"+i,L("Max. ×","Maks. ×"),i===1?1:0.5,-10,10)}
  ${input("cycles"+i,L("Cycles","Siklus"),i===1?100000:0,0,1e12,1)}</div>`;
function analysisPanel(){
  return `<section class="panel structural">
  ${section("structure","04",L("Frame analysis","Analisis rangka"),down("analysisFile",L("Analysis JSON","Analisis JSON")))}
  <p id="materialNote"></p>
  <div class="split">
    <div>
      <div class="cols">
        ${select("support",L("Anchored feet","Angkur kaki"),[["fixed",L("Fixed","Jepit")],["pinned",L("Pinned","Sendi")]])}
        ${select("gravity",L("Self-weight","Berat sendiri"),[["on",L("Included","Dihitung")],["off",L("Excluded","Diabaikan")]])}
      </div>
      ${select("at",L("Applied load location","Lokasi beban luar"),[
        ["front",L("Front rail midpoint","Tengah palang depan")],["back",L("Rear rail midpoint","Tengah palang belakang")],
        ["left",L("Left rail midpoint","Tengah palang kiri")],["right",L("Right rail midpoint","Tengah palang kanan")],
        ["shared",L("Split across all four corners","Dibagi rata ke empat sudut")],
        ["leg1",L("Front left","Kiri depan")+" · M01"],["leg2",L("Rear left","Kiri belakang")+" · M02"],
        ["leg3",L("Front right","Kanan depan")+" · M03"],["leg4",L("Rear right","Kanan belakang")+" · M04"]])}
      <div class="cols three">
        ${input("fx",L("Right +X (N)","Kanan +X (N)"),0,-1e6,1e6)}
        ${input("fy",L("Back +Y (N)","Belakang +Y (N)"),0,-1e6,1e6)}
        ${input("fz",L("Down −Z (N)","Bawah −Z (N)"),500,-1e6,1e6)}
      </div>
      <div class="cols">
        ${input("elastic",L("Elastic modulus (MPa)","Modulus elastisitas (MPa)"),200000,1,1e7)}
        ${input("yield",L("Yield strength (MPa)","Tegangan luluh (MPa)"),235,1,1e5)}
        ${input("nu",L("Poisson’s ratio","Rasio Poisson"),0.3,0,0.49)}
        ${input("dispLimit",L("Displacement limit (mm)","Batas perpindahan (mm)"),2,0.001,1000)}
      </div>
      <p>${L("Example inputs only. Enter the total force on the top level. Both support options restrain translation at all four feet. A stand resting freely on the floor needs a separate contact and tipping analysis.","Nilai awal hanya contoh. Masukkan gaya total di tingkat teratas. Kedua jenis tumpuan menahan perpindahan keempat kaki. Jika rangka hanya diletakkan di lantai, periksa kontak dan risiko terguling secara terpisah.")}</p>
    </div>
    <div>
      <div class="plot">
        <div class="row"><b id="critical"></b><select id="shape" aria-label="${L("Diagram","Diagram")}">
          ${options([["motion",L("Displacement","Perpindahan")],["mode",L("Buckling mode","Bentuk tekuk")]])}
        </select></div>
        <svg viewBox="0 0 510 286" id="deform" role="img" aria-label="${L("Frame response","Respons rangka")}"></svg>
        <div id="scaleNote"></div>
      </div>
      <div class="result" id="globalResult"></div>
    </div>
  </div>
  <div id="structureAlert" role="status"></div>
  <p id="stabilityNote"></p>
  <details id="secondPanel"><summary>${L("Wall buckling and second-order response","Tekuk dinding dan respons orde kedua")}</summary>
    <div class="cols">
    ${select("order",L("Analysis","Analisis"),[["linear",L("Linear","Linier")],["second",L("Add geometric nonlinearity","Tambahkan nonlinieritas geometri")]])}
    ${input("bow",L("Initial mode amplitude ± (mm)","Amplitudo awal modus ± (mm)"),0,0,100)}</div>
    <p>${L("The plate estimate applies peak linear compression uniformly to a long, simply supported flat wall. Check yield first. The optional elastic solution updates axial force and bending stiffness in four load steps. Enter a measured or specified deviation to test both signs of the first mode. The comparison table uses linear results. Select a solved branch in the plot to see incremental movement.","Estimasi pelat memakai tegangan tekan puncak linier secara merata pada dinding datar panjang bertumpu sederhana. Periksa luluh terlebih dahulu. Analisis elastis opsional memperbarui gaya aksial dan kekakuan lentur dalam empat tahap beban. Masukkan deviasi terukur atau sesuai spesifikasi untuk menguji kedua arah modus pertama. Tabel perbandingan memakai hasil linier. Pilih cabang yang sudah dihitung pada grafik untuk melihat perpindahan tambahan.")}</p>
    <div id="advanced" class="result" role="status"></div>
  </details>
  <div class="row"><button id="compareFrames">${L("Compare three layouts","Bandingkan tiga susunan")}</button>
    ${down("memberCSV",L("Member forces CSV","Gaya komponen CSV"))}</div>
  <div id="alternatives" aria-live="polite"></div>
  <details><summary>${L("Support reactions and member stresses","Reaksi tumpuan dan tegangan komponen")}</summary>
    <div id="reactionTable"></div><div id="memberTable"></div><p id="balance"></p>
  </details>
  <details><summary>${L("Model assumptions and validation","Asumsi dan validasi model")}</summary>
    <p>${L("Linear 3D Euler–Bernoulli beams with rigid centreline joints, six degrees of freedom per node and four elements per span. The hollow section has sharp corners. Torsion uses a thin-wall approximation. Gravity follows the cut mass. Results sample the mesh nodes and element ends.","Model balok Euler–Bernoulli 3D linier memakai sambungan kaku pada garis tengah, enam derajat kebebasan per simpul, dan empat elemen per bentang. Penampang bersudut tajam. Torsi memakai pendekatan dinding tipis. Berat sendiri mengikuti massa potongan. Hasil diambil pada simpul dan ujung elemen.")}</p>
    <p>${L("In the linear model, normal stress combines axial force with bending in both planes. Shear, torsional stress, joint flexibility, local wall buckling, imperfections, plasticity, impact and vibration are excluded. The displacement limit is a user criterion. Check short spans and thick walls with a more detailed model.","Pada model linier, tegangan normal menggabungkan gaya aksial dan lentur dua arah. Model mengabaikan tegangan geser dan torsi, kelenturan sambungan, tekuk lokal, ketidaksempurnaan, plastisitas, benturan, dan getaran. Pengguna menetapkan batas perpindahan. Periksa bentang pendek dan dinding tebal dengan model lebih rinci.")}</p>
    <a href="https://github.com/trustNOpeps/trustNOpeps/blob/main/apps/fabframe/docs/analysis.md">${L("Methods and benchmarks","Metode dan uji pembanding")} ↗</a>
  </details>
  </section>
  <section class="panel structural">
    ${section("fatigue","05",L("Fatigue under repeated loads","Kelelahan akibat beban berulang"))}
    <div class="split">
      <div>
        ${select("fatigueType",L("S–N data","Data S–N"),[["off",L("No curve selected","Belum memilih kurva")],["demo",L("Worked example only","Contoh perhitungan")],["custom",L("My detail curve","Kurva detail saya")]])}
        <div id="spectrum">
          <div class="cols three">
            ${input("snRef","Δσ ref (MPa)",80,0.01,1e5)}
            ${input("snCycles","N ref",2000000,1,1e12,1)}
            ${input("snSlope",L("Slope m","Eksponen m"),3,1,12)}
          </div>
          ${blockInputs(1)}${blockInputs(2)}
          <p>${L("Multipliers apply to the three external forces together. Use 0 to 1 for loading from rest, or −1 to 1 for full reversal. Enter zero cycles to omit the second block. Self-weight stays constant.","Pengali berlaku untuk tiga gaya luar sekaligus. Gunakan 0 sampai 1 untuk beban dari nol, atau −1 sampai 1 untuk pembalikan penuh. Isi nol siklus untuk melewati blok kedua. Berat sendiri tetap.")}</p>
        </div>
      </div>
      <div>
        <div id="fatigueResult" class="result"></div>
        <p>${L("D ≥ 1 reaches the assumed damage limit. D below 1 does not guarantee life. Use a verified stress-range curve for the actual detail and stress ratio. This single-slope Miner estimate assumes the same curve for all members. It omits mean-stress corrections, weld hot spots and variable load directions.","D ≥ 1 menandai tercapainya batas kerusakan asumsi. D di bawah 1 tidak menjamin umur pakai. Gunakan kurva rentang tegangan yang sesuai dengan detail dan rasio tegangan aktual. Estimasi Miner ini memakai satu kemiringan kurva untuk semua komponen. Koreksi tegangan rata-rata, konsentrasi tegangan di las, dan perubahan arah beban tidak dihitung.")}</p>
      </div>
    </div>
  ${evidencePanel()}
  </section>`;
}

let lastSolve=null;
function analyseFrame(q,v){
  const blocks=[1,2].map(i=>({index:i,n:v["cycles"+i],min:v["min"+i],max:v["max"+i]})).filter(b=>b.n>0);
  const curve=v.fatigueType==="off"?null:{ref:v.snRef,cycles:v.snCycles,m:v.snSlope};
  const scales=curve?blocks.flatMap(b=>[b.min,b.max]):[];
  const key=JSON.stringify([q.parts,q.t,q.rho, ...analysisKeys.map(k=>v[k]),v.elastic,v.yield]);
  if(lastSolve?.key===key)return lastSolve.data;
  const data=Frame3D.analyse(q,{...v,curve,blocks,scales});
  lastSolve={key,data};
  return data;
}
function diagram(a){
  const {nodes,segments,deformed,mode}=a.mesh;
  const isMode=$("shape").value==="mode";
  const branch=a.second.find(r=>r.converged&&"s"+r.amplitude===$("shape").value);
  const u=branch?branch.moved:isMode?mode:deformed;
  $("deform").replaceChildren();
  $("scaleNote").textContent="";
  if(!u){$("scaleNote").textContent=L("No positive buckling mode found.","Tidak ditemukan modus tekuk positif.");return}
  const max=Math.max(...u.map(p=>Math.hypot(...p)));
  const amp=max>0?.14*Math.max(state.w,state.h,state.d)/max:0;
  const moved=nodes.map((p,i)=>p.map((x,j)=>x+amp*u[i][j]));
  const proj=([x,y,z])=>[(x+y)*.866,(x-y)*.5-z];
  const all=[...nodes,...moved].map(proj);
  const bounds=[0,1].map(i=>[Math.min(...all.map(p=>p[i])),Math.max(...all.map(p=>p[i]))]);
  const scale=Math.min(452/(bounds[0][1]-bounds[0][0]),236/(bounds[1][1]-bounds[1][0]));
  const xy=p=>proj(p).map((x,i)=>[255,143][i]+scale*(x-(bounds[i][0]+bounds[i][1])/2));
  const lines=(pts,base)=>segments.map(([i,j,m])=>{
    const color=base?"#80948b":(!branch&&!isMode&&a.members[m].id===a.critical.id?"#b04b1c":"#185344");
    return `<path d="M${xy(pts[i])} L${xy(pts[j])}" stroke="${color}" stroke-width="${base?1.4:3}" ${base?'stroke-dasharray="4 3"':""} stroke-linecap="round"/>`;
  }).join("");
  $("deform").innerHTML=lines(nodes,true)+lines(moved,false)+a.loaded.map(i=>{
    const [x,y]=xy(nodes[i]);return `<circle cx="${x}" cy="${y}" r="5" fill="#b04b1c" stroke="white"/>`;
  }).join("");
  $("scaleNote").textContent=(isMode?L("Mode 1 · arbitrary amplitude","Modus 1 · amplitudo bebas"):
    (branch?L("Second order","Orde kedua")+" · "+fmt(branch.amplitude)+" mm":L("Displacement","Perpindahan"))+" × "+fmt(amp,2))+L(" · dots mark load points"," · titik menunjukkan lokasi beban");
}
const dataTable=(caption,labels,data)=>`<div class="tableScroll" tabindex="0" role="region" aria-label="${caption}"><table>
  <caption>${caption}</caption><thead><tr>${labels.map(x=>`<th>${x}</th>`).join("")}</tr></thead>
  <tbody>${data.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
function compareLayouts(){
  const v=analysisValues();
  const csv=["Layout,Mass_kg,Bars,Estimate_IDR,Peak_mm,Normal_MPa,Elastic_lambda1,Anchor_uplift_N"];
  const data=["upper","open","mid"].map((design,i)=>{
    const label=[L("Top","Atas"),L("Two levels","Dua tingkat"),L("Three levels","Tiga tingkat")][i];
    try {
      const q=model({...v,design}), a=analyseFrame(q,{...v,order:"linear"});
      const quote=FabPro.quote({...v,bars:q.bins.length});
      const uplift=Math.max(0,...a.reactions.map(r=>-r.force[2]));
      csv.push([design,q.mass,q.bins.length,quote.total,a.peakMM,a.critical.peakMPa,a.lambda,uplift].join(","));
      return [label,fmt(q.mass,2),q.bins.length,money(quote.total),fmt(a.peakMM,4),fmt(a.critical.peakMPa),fmt(a.lambda,2),fmt(uplift,2)];
    }catch{csv.push(design+",unavailable,,,,,,");return [label,L("Unavailable","Tidak tersedia"),"—","—","—","—","—","—"]}
  });
  $("alternatives").innerHTML=dataTable(L("Same external load, section, stock and labour rates. Check labour for each layout.","Beban luar, profil, stok, dan ongkos kerja sama. Sesuaikan ongkos tiap opsi."),[L("Rails","Palang"),"kg",L("Bars","Batang"),"IDR",L("Motion mm","Gerak mm"),"σ MPa","λ₁",L("Uplift N","Angkat N")],data);
  $("alternatives").insertAdjacentHTML("beforeend",down("layoutFile",L("Comparison CSV","Perbandingan CSV")));
  $("layoutFile").onclick=()=>save("comparison.csv",csv.join("\n"),"text/csv");
}
function analysisValues(){
  return Object.fromEntries(keys.map(k=>[k,validate(k,$(k).value)]));
}
function validateSpectrum(v) {
  if(v.order==="linear"&&v.bow!==0)invalid("order",L("Enable second-order analysis to use an initial deviation.","Aktifkan analisis orde kedua untuk memakai deviasi awal."));
  if(v.fatigueType==="off")return;
  for(const i of [1,2]){
    if(v["cycles"+i]>0 && v["max"+i]<=v["min"+i])
      invalid("max"+i,L("Maximum must exceed minimum.","Nilai maksimum harus lebih besar dari minimum."));
  }
  if(v.cycles1===0&&v.cycles2===0)invalid("cycles1",L("Enter at least one cycle.","Masukkan minimal satu siklus."));
}
function refreshAnalysis(q,v,errors) {
  $("bow").disabled=v.order!=="second";
  $("advanced").replaceChildren();
  const off=v.fatigueType==="off";
  $("spectrum").hidden=off;
  $("fatigueResult").classList.remove("warn");
  for(const k of ["snRef","snCycles","snSlope"])$(k).readOnly=v.fatigueType!=="custom";
  for(const k of ["critical","deform","scaleNote","globalResult","reactionTable","memberTable","balance",
    "structureAlert","fatigueResult","alternatives","stabilityNote","cadCheck"]) $(k).replaceChildren();
  $("shape").disabled=$("memberCSV").disabled=$("analysisFile").disabled=$("compareFrames").disabled=true;
  if(!q)return;
  try{
    proState.geometryCheck=Frame3D.inspect(q);
    const c=proState.geometryCheck;
    $("cadCheck").textContent=L("Geometry checked before export","Geometri diperiksa sebelum ekspor")+" · "+
      c.solids+L(" closed solids"," solid tertutup")+" · "+c.interfaces+L(" rail ends in contact"," ujung palang bersentuhan")+
      " · "+num(c.volumeMm3,2)+" mm³. "+L("No overlapping volumes. Verify the files in your CAD software.","Tidak ada volume bertumpuk. Periksa juga berkas di aplikasi CAD tujuan.");
  }catch{
    const message=L("Geometry check failed. CAD export paused.","Pemeriksaan geometri gagal. Ekspor CAD dihentikan.");
    errors.push({message});$("cadCheck").textContent=message;
    return;
  }
  if(![...analysisKeys,"elastic","yield"].every(k=>v[k]!=null)||errors.some(e=>analysisKeys.includes(e.field))){
    $("globalResult").textContent=L("Complete the highlighted inputs.","Lengkapi isian yang ditandai.");return;
  }
  let a;
  try{a=analyseFrame(q,v)}
  catch{
    const message=L("The solver could not verify this load case. Review the dimensions and material properties.","Perhitungan kasus ini tidak dapat diverifikasi. Tinjau ukuran dan sifat bahan.");
    errors.push({message});$("globalResult").textContent=message;
    return;
  }
  a={...a,fatigue:a.fatigue?{...a.fatigue,bins:a.fatigue.bins.map(b=>({...b}))}:null};
  proState.frame=a;
  const selected=$("shape").value;
  while($("shape").options.length>2)$("shape").remove(2);
  for(const r of a.second)if(r.converged){
    const id="s"+r.amplitude;
    $("shape").add(new Option(L("Second order","Orde kedua")+" · "+fmt(r.amplitude)+" mm",id,false,id===selected));
  }
  $("shape").disabled=false;
  $("memberCSV").disabled=$("analysisFile").disabled=!!errors.length;
  $("compareFrames").disabled=!proState.quote;
  const warnings=[];
  const warn=(condition,en,id)=>{if(condition)warnings.push(L(en,id))};
  const stress=a.critical.peakMPa, utilization=stress/v.yield;
  warn(utilization>=1,"Nominal stress reaches yield. Linear results are outside the elastic range.","Tegangan nominal mencapai luluh. Hasil linier di luar rentang elastis.");
  warn(a.peakMM>=v.dispLimit,"The displacement limit is reached.","Batas perpindahan tercapai.");
  warn(a.lambda!==null&&a.lambda<=1,"The reference load reaches or exceeds the first buckling load.","Beban acuan mencapai atau melebihi beban tekuk pertama.");
  warn(a.reactions.some(r=>r.force[2]<-1e-5),"An anchor must resist uplift. Check hold-down forces.","Ada gaya angkat. Periksa kapasitas tarik angkur.");
  warn(Math.min(q.w-q.s,q.d-q.s,...[...new Set(q.parts.slice(4).map(p=>p[2]+q.s/2))].map((z,i,zs)=>z-(zs[i-1]||0)))<3*q.s||q.t/q.s>0.15,
    "Short spans or thick walls can reduce beam model accuracy.","Bentang pendek atau dinding tebal dapat mengurangi ketelitian model balok.");
  warn(a.peakMM>Math.min(q.w,q.d,q.h)/50,"Large movement. Check geometric nonlinearity.","Perpindahan besar. Tinjau nonlinieritas geometri.");
  const wall=a.wall;
  const extra=[[L("Elastic plate stress","Tegangan tekuk pelat"),fmt(wall.criticalMPa,2)+" MPa"],
    [L("Peak compression","Tekan maksimum")+" · "+(wall.id||"—"),fmt(wall.compressionMPa,3)+" MPa"],
    [L("Compression / plate stress","Tekan / tegangan tekuk"),fmt(100*wall.compressionMPa/wall.criticalMPa,2)+"%"]];
  const exceeds=wall.compressionMPa>=wall.criticalMPa;
  warn(exceeds,"Compression reaches the ideal wall buckling estimate.","Tekanan mencapai estimasi tekuk dinding ideal.");
  if(wall.criticalMPa>=v.yield)extra.push([L("Lower threshold","Ambang lebih rendah"),L("Yield","Luluh")]);
  let flagged=exceeds;
  for(const r of a.second){
    if(!r.converged){
      flagged=true;
      warn(true,"Second-order solution unavailable. Check mode, stability and convergence.","Hasil orde kedua tidak tersedia. Periksa modus, stabilitas, dan konvergensi.");
      extra.push([L("No solution","Tidak ada solusi"),{
        "no-mode":L("No positive mode","Tanpa modus positif"),critical:L("Critical load reached","Beban kritis tercapai"),
        tangent:L("Loss of stiffness","Kehilangan kekakuan"),iterations:L("Did not converge","Tidak konvergen")
      }[r.reason]]);continue;
    }
    const x=fmt(r.amplitude)+" mm";
    extra.push([L("Movement","Perpindahan")+" · "+x,fmt(r.peakMM,5)+" mm"],
      [L("Peak stress","Tegangan puncak")+" · "+x,fmt(r.peakMPa,3)+" MPa"]);
    flagged ||= r.peakMPa>=v.yield||r.maxRotation>.1||r.peakMM>=v.dispLimit;
  }
  warn(a.second.some(r=>r.peakMPa>=v.yield||r.maxRotation>.1),"Yield or a rotation above 0.1 rad requires further analysis.","Luluh atau rotasi di atas 0,1 rad memerlukan analisis lanjutan.");
  warn(a.second.some(r=>r.peakMM>=v.dispLimit),"Second-order displacement reaches the limit.","Perpindahan orde kedua mencapai batas.");
  rows("advanced",extra,flagged);
  $("critical").textContent=L("Peak stress","Tegangan puncak")+" · "+a.critical.id;
  diagram(a);
  rows("globalResult",[
    [L("Self-weight","Berat sendiri"),fmt(a.selfWeight,2)+" N"],
    [L("Peak nodal movement","Perpindahan simpul terbesar"),fmt(a.peakMM,5)+" mm"],
    [L("Normal stress","Tegangan normal")+" · "+a.critical.id,fmt(stress,3)+" MPa"],
    [L("Stress / yield","Tegangan / luluh"),fmt(100*utilization,2)+"%"],
    [L("Elastic buckling factor λ₁","Faktor tekuk elastis λ₁"),fmt(a.lambda,3)]],utilization>=1||a.peakMM>=v.dispLimit||(a.lambda!==null&&a.lambda<=1));
  $("stabilityNote").textContent=(a.lambda===null?L("No positive mode resolved.","Modus positif tidak ditemukan."):
    L("λ₁ scales every load, including self-weight. It is an ideal elastic prediction, not a safety factor.","λ₁ mengalikan semua beban, termasuk berat sendiri. Ini prediksi elastis ideal, bukan faktor keamanan."))+
    (a.lambda!==null&&a.lambda*utilization>=1?L(" Nominal yielding is predicted before elastic buckling."," Luluh nominal diperkirakan terjadi lebih dulu daripada tekuk elastis."):"");
  $("reactionTable").innerHTML=dataTable(L("Reactions · N and N·mm","Reaksi · N dan N·mm"),["ID","Fx","Fy","Fz","Mx","My","Mz"],
    a.reactions.map(r=>[r.id,...[...r.force,...r.moment].map(x=>fmt(Math.abs(x)<1e-7?0:x,2))]));
  $("memberTable").innerHTML=dataTable(L("Peak values by member","Nilai maksimum per komponen"),
    ["ID",L("Compression N","Tekan N"),L("Tension N","Tarik N"),"σ (MPa)","|T| (N·mm)"],
    a.members.map(m=>[m.id,...[m.compressionN,m.tensionN,m.peakMPa,m.twistNmm].map(x=>fmt(Math.abs(x)<1e-7?0:x,3))]));
  $("balance").textContent=a.mesh.nodes.length+L(" nodes"," simpul")+" · "+a.mesh.segments.length+L(" elements"," elemen")+
    " · "+L("Equilibrium residual ","Residu keseimbangan ")+a.balance.toExponential(2);
  if(off){
    $("fatigueResult").textContent=L("Choose a verified curve to estimate damage or explore the example. No fatigue assessment is active.","Pilih kurva yang sudah diverifikasi atau pelajari contohnya. Kelelahan belum dihitung.");
  }else{
    const f=a.fatigue, outside=a.worstCycle>=v.yield;
    const label=v.fatigueType==="demo"?L("Illustration only","Hanya contoh"):L("User curve","Kurva pengguna");
    const info=[[label,a.cyclic.id],...f.bins.map((b,i)=>["Δσ · "+b.index,fmt(b.range,3)+" MPa"]) ];
    for(const b of f.bins){
      info.push([L("S–N cycles at Δσ","Siklus S–N pada Δσ")+b.index,fmt(b.life,0)]);
      info.push(["D"+b.index,fmt(b.damage,6)]);
    }
    info.push([L("Miner damage Σ n/N","Kerusakan Miner Σ n/N"),fmt(f.damage,6)]);
    rows("fatigueResult",info,outside||f.damage>=1);
    warn(outside,"A cycle reaches nominal yield. Do not use the elastic fatigue estimate.","Siklus mencapai luluh nominal. Estimasi kelelahan elastis tidak berlaku.");
    warn(f.damage>=1,"Cumulative fatigue damage reaches 1.","Akumulasi kerusakan lelah mencapai 1.");
    if(outside)$("fatigueResult").textContent=L("Cycle reaches yield. Elastic damage estimate withheld.","Siklus mencapai luluh. Estimasi kerusakan elastis tidak ditampilkan.");
    a.fatigue.validElasticRange=!outside;
    a.fatigue.source=v.fatigueType;
    if(outside){a.fatigue.damage=null;for(const b of f.bins){b.damage=null;b.life=null}}
  }
  $("structureAlert").textContent=warnings.join(" ");
  proState.warnings.push(...warnings);
}
function frameData(){
  return {format:"fabframe-analysis",version:"4.0",inputs:config(),units:["N","mm","MPa","N·mm"],
    applicationVersion:"4.1",method:"3D rigid-joint beams, linear base solution, optional von Karman second order, k=4 plate screen. Ideal elastic buckling scales all loads. Single-slope nominal stress range S-N model only when selected.",
    limits:"No design rating. Includes plate screening and optional elastic second-order results. No contact or code compliance. External weld histories are reported separately.",
    warnings:proState.warnings,geometry:proState.geometryCheck,frame:proState.frame};
}
function membersCSV(){
  return ["ID,Compression_N,Tension_N,Normal_MPa,Torsion_Nmm,ExternalStress_MPa",
    ...proState.frame.members.map(m=>[m.id,m.compressionN,m.tensionN,m.peakMPa,m.twistNmm,m.cyclicMPa].join(","))].join("\n");
}
function analysisPrint(){
  const title=L("Frame analysis","Analisis rangka");
  const params=analysisKeys.slice(0,18).filter(k=>$("fatigueType").value!=="off"||analysisKeys.indexOf(k)<=8)
    .map(k=>`<div>${escapeXML($(k).labels[0].firstChild.textContent)}${/^(min|max|cycles)/.test(k)?" "+k.slice(-1):""} · ${escapeXML($(k).selectedOptions?.[0].textContent??$(k).value)}</div>`).join("");
  return `<div class="sheet"><h2>${escapeXML($("projectname").value)} · ${title}</h2>
    <div class="params">${params}</div>
    ${["globalResult","stabilityNote","structureAlert","reactionTable","balance","fatigueResult","cadCheck"].map(id=>$(id).outerHTML.replace(/ id="[^"]+"/g,"")).join("")}
    <p>${L("Preliminary rigid-joint frame, anchored feet. See analysis JSON for plate and second-order checks. User limits require independent review.","Rangka awal dengan sambungan kaku dan kaki berangkur. Lihat JSON analisis untuk pemeriksaan pelat dan orde kedua. Tinjau batas masukan secara terpisah.")}</p></div>`;
}
