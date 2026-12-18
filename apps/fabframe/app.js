const $ = (id) => document.getElementById(id);
const defs = [
  ["w", "Outside width", 600, 200, 2400],
  ["d", "Outside depth", 400, 200, 1500],
  ["h", "Outside height", 700, 250, 1500],
  ["s", "Tube side", 30, 15, 100],
  ["t", "Wall thickness", 2, 1, 10],
];
function calculate(p) {
  const { w, d, h, s, t, stock, kerf } = p;
  if (
    Object.entries(p).some(([k, v]) => k !== "design" && !Number.isFinite(v)) ||
    ![7850, 2700, 8000].includes(p.rho)
  )
    throw Error("Enter all dimensions.");
  for (const [id, label, v, min, max] of defs)
    if (p[id] < min || p[id] > max) throw Error(`${label}: ${min}–${max} mm.`);
  if (2 * t >= s || w <= 2 * s || d <= 2 * s || (p.design !== "upper" && h <= 100 + 2 * s))
    throw Error("Tube or frame dimensions leave no clearance.");
  if (stock < 1000 || stock > 12000 || kerf < 0 || kerf > 10)
    throw Error("Stock: 1000–12000 mm; kerf: 0–10 mm.");
  const { rows, parts } = FabPro.geometry(w, d, h, s, p.design || "open");
  const cuts = parts.map((p, i) => ({
    name: rows[[1, 2, 0][p[6]]][0],
    l: p[3 + p[6]],
    id: "M" + String(i + 1).padStart(2, "0"),
  }));
  const packing = FabPro.pack(cuts, stock, kerf, p.trim ?? 0);
  const bins = packing.bins;
  const total = rows.reduce((a, r) => a + r[1] * r[2], 0);
  return {
    ...p,
    rows,
    bins,
    parts,
    packing,
    total,
    mass: (s * s - (s - 2 * t) ** 2) * total * 1e-9 * p.rho,
  };
}
function render() {
  updateStudio();
}

let lang = navigator.language.startsWith("id") ? "id" : "en";
try {
  const saved = localStorage.getItem("fabframe-lang");
  if (["en", "id"].includes(saved)) lang = saved;
} catch {}
const L = (en, id) => lang === "id" ? id : en;
const num = (n, digits = 1) => new Intl.NumberFormat(L("en-GB","id-ID"), {
  maximumFractionDigits: digits,
}).format(n);
const money = n => "Rp" + num(n, 0);
const partName = key => ({
  Leg: L("Leg","Kaki"), "Width rail": L("Width rail","Palang lebar"),
  "Depth rail": L("Depth rail","Palang samping")
})[key];
const options = values => values.map(([k, title]) => `<option value="${k}">${title}</option>`).join("");
const select = (id, title, values) => `<label>${title}<select id="${id}">${options(values)}</select></label>`;
const input = (id, label, value, min=0, max=1e12, step="any") =>
  `<label>${label}<input type="number" required id="${id}" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;
const section = (id, n, title, action="") =>
  `<div class="heading"><h2 id="${id}"><span>${n}</span>${title}</h2>${action}</div>`;
const down = (id, title, cls="") => `<button class="${cls}" id="${id}">${title} <span aria-hidden="true">↓</span></button>`;

function layout() {
  document.documentElement.lang = lang;
  document.title = "FABFRAME | " + L("Square tube frame planner and cut list","Desain rangka hollow dan daftar potong");
  for (const key of ["en","id"]) $(key).setAttribute("aria-pressed", String(lang === key));
  $("nav").innerHTML = [
    ["model", L("Frame","Rangka")], ["cuts", L("Cut plan","Pemotongan")],
    ["cost", L("Estimate","Biaya")], ["structure", L("Analysis","Analisis")], ["fatigue", L("Fatigue","Kelelahan")],
    ["files", L("Export","Ekspor")], ["guide",L("Guide","Panduan")]
  ].map(([id,name]) => `<a href="#${id}">${name}</a>`).join("");
  const presets = [["600,400,700",L("Workshop stand","Dudukan alat")],
    ["1000,600,850",L("Assembly bench","Meja perakitan")],["400,400,450",L("Small stand","Dudukan kecil")]];
  const labels = ["Lebar","Kedalaman","Tinggi","Sisi hollow","Tebal dinding"];
  const dimensions = defs.map(([id,name,v,min,max],i) => input(id,L(name.replace("Outside ","").replace(/^./,c=>c.toUpperCase()),labels[i]),v,min,max,0.1));
  $("studio").innerHTML = `
    <div class="intro" id="model">
      <div><h1>${L("Square tube frame","Rangka hollow persegi")}</h1>
      <p>${L("Set the outside dimensions to see what to cut, how much to buy and what it will cost.","Masukkan ukuran luar untuk melihat daftar potong, kebutuhan bahan, dan perkiraan biaya.")}</p></div>
      <div class="actions">
        <button id="open">${L("Open JSON","Buka JSON")}</button><input type="file" hidden id="import" accept=".json,application/json">
        ${down("json",L("Save JSON","Simpan JSON"))}
        ${down("package",L("Full ZIP","ZIP lengkap"),"primary")}
      </div>
    </div>
    <div class="project">
      <label>${L("Project","Proyek")}<input id="projectname" maxlength="60" value="${L("Workshop stand 01","Dudukan alat 01")}" required></label>
      <label>Rev.<input id="revision" maxlength="20" value="A" required></label>
      <span id="status" role="status"></span>
    </div>
    <div id="error" role="alert"></div>
    <section class="bench">
      <div class="controls">
        ${section("parameters","01",L("Dimensions","Ukuran"),'<button id="reset">'+L("Reset","Atur ulang")+'</button>')}
        ${select("preset",L("Starting dimensions","Contoh ukuran"),[...presets,["custom",L("Custom","Ukuran sendiri")]])}
        <div class="eyebrow">${L("Outside dimensions","Ukuran luar")} · mm</div>
        <div class="cols three">${dimensions.slice(0,3).join("")}</div>
        <div class="eyebrow">${L("Square tube","Hollow persegi")} · mm</div>
        <div class="cols">${dimensions.slice(3).join("")}</div>
        ${select("design",L("Rail layout","Susunan palang"),[
          ["open",L("Top and bottom","Atas dan bawah")],["upper",L("Top only","Atas saja")],["mid",L("Top, middle and bottom","Atas, tengah, dan bawah")]])}
        ${select("material",L("Material","Bahan"),[
          ["7850",L("Mild steel","Baja karbon rendah")],["2700","Aluminium"],["8000",L("Stainless steel","Baja tahan karat")]])}
        <p class="hint" id="levels"></p>
      </div>
      <article>
        <div class="viewbar">
          <select id="viewmode" aria-label="${L("View","Tampilan")}">${options([["iso",L("Isometric","Isometrik")],["front",L("Front","Depan")],["side",L("Side","Samping")],["top",L("Top","Atas")]])}</select>
          <button id="rotate">${L("Rotate","Putar")} 90° ↻</button>
        </div>
        <svg id="view" viewBox="0 0 640 380" role="img"></svg>
        <div id="spec"></div>
        <div class="metrics">${[["mass",L("Net mass","Massa bersih")],["length",L("Cut length","Panjang total")],["bars",L("Stock bars","Batang utuh")],["total",L("Estimate","Estimasi")]].map(([id,title])=>`<div>${title}<strong id="${id}">—</strong></div>`).join("")}</div>
      </article>
    </section>
    <p class="note">${L("For planning only. Check the loads, joints and tolerances before fabrication.","Gunakan untuk perencanaan awal. Periksa beban, sambungan, dan toleransi sebelum fabrikasi.")} <a href="#structure">${L("Review assumptions","Periksa asumsi")} ↗</a></p>
    <section class="panel">
      ${section("cuts","02",L("Cut plan","Rencana potong"),down("csv",L("Cut list CSV","Daftar potong CSV")))}
      <div class="split">
        <div>
          <div class="cols three">${input("stock",L("Bar length (mm)","Panjang batang (mm)"),6000,1000,12000,0.1)}
          ${input("kerf",L("Kerf (mm)","Lebar potong (mm)"),3,0,10,0.1)}
          ${input("trim",L("Trim per end (mm)","Pangkas tiap ujung (mm)"),5,0,100,0.1)}</div>
          <p class="hint">${L("Each piece uses one saw cut. Both ends of every bar are trimmed.","Satu kali potong untuk tiap komponen. Kedua ujung setiap batang dipangkas.")}</p>
          <table><caption id="piececount"></caption><thead><tr><th>${L("Part","Bagian")}</th><th>mm</th><th>${L("Qty","Jml")}</th><th>Σ mm</th></tr></thead><tbody id="bom"></tbody></table>
          <details><summary>${L("Compare bar lengths","Bandingkan panjang batang")}</summary>
            <p>${L("Compare offcuts at the same kerf and trim. Check supplier prices before switching.","Lebar potong dan pangkasan tetap sama. Cek harga pemasok sebelum mengganti panjang batang.")}</p><div id="compare"></div>
          </details>
        </div>
        <div><h3 id="cutplan"></h3><div id="stockvisual"></div><p id="estimate"></p><p id="packstatus" class="hint"></p></div>
      </div>
    </section>
    <section class="panel">
      ${section("cost","03",L("Cost estimate","Perkiraan biaya"),down("quotecsv",L("Estimate CSV","Rincian CSV")))}
      <div class="split">
        <div>
          <div class="cols">
          ${input("price",L("Price per bar (Rp)","Harga per batang (Rp)"),180000,0,1e12,1)}
          ${input("labor",L("Labour (Rp)","Ongkos kerja (Rp)"),150000,0,1e12,1)}
          ${input("finish",L("Finishing (Rp)","Finishing (Rp)"),0,0,1e12,1)}
          ${input("delivery",L("Delivery (Rp)","Pengiriman (Rp)"),0,0,1e12,1)}
          ${input("markup",L("Markup on cost (%)","Markup biaya (%)"),20,0,100)}
          ${input("tax",L("Tax (%)","Pajak (%)"),0,0,100)}
          </div>
          <p class="hint">${L("Example rates in Indonesian rupiah. Update the price when you change the material, section or bar length. Tax applies after markup.","Angka awal hanya contoh. Sesuaikan harga jika bahan, profil, atau panjang batang berubah. Pajak dihitung setelah penambahan markup.")}</p>
        </div>
        <div class="result" id="quoteresult"></div>
      </div>
    </section>
    ${analysisPanel()}
    <section class="panel">
      ${section("checks","06",L("Rail and weld checks","Perhitungan palang dan las"))}
      <p>${L("These separate examples use their own loads. The rail shares the material properties entered above.","Contoh terpisah ini menggunakan beban sendiri. Sifat bahan palang mengikuti data di atas.")}</p><div id="limitWarning" role="status"></div>
      <div class="split">
        <div>
          <h3>${L("Single rail","Satu palang")}</h3>
          <div class="cols">
            ${select("axis",L("Span direction","Arah bentang"),[["width",L("Width","Lebar")],["depth",L("Depth","Kedalaman")]])}
            ${input("load",L("Midspan load (N)","Beban di tengah (N)"),500,0,1e8)}
            ${input("deflimit",L("Deflection limit L/n, n","Batas lendutan L/n, nilai n"),360,1,10000)}
          </div>
          <div class="result" id="beamresult"></div>
          <p>${L("Simply supported rail with a static point load at midspan. This model omits self-weight, buckling, connection stiffness and load sharing. It cannot determine the load capacity of the frame.","Palang bertumpu sederhana dengan beban titik statis di tengah. Model mengabaikan berat sendiri, tekuk, kekakuan sambungan, dan pembagian beban. Hasil ini tidak menentukan kapasitas beban rangka.")}</p>
        </div>
        <div>
          <h3>${L("Fillet weld","Las sudut")}</h3>
          <div class="cols">
            ${input("wforce",L("Shear force (N)","Gaya geser (N)"),500,0,1e8)}
            ${input("wleg",L("Leg size (mm)","Ukuran kaki las (mm)"),2,0.1,50)}
            ${input("wlength",L("Effective length per weld (mm)","Panjang efektif per las (mm)"),25,1,100000)}
            ${input("wcount",L("Number of welds","Jumlah jalur las"),2,1,100,1)}
            ${input("wallow",L("Allowable shear (MPa)","Tegangan geser izin (MPa)"),80,1,1000)}
          </div>
          <div class="result" id="weldresult"></div>
          <p>${L("Equal legs and uniform direct shear only. The force is entered separately. Check eccentricity, base metal, fatigue and applicable codes independently.","Las berkaki sama dengan geser langsung yang merata. Masukkan gaya las secara terpisah. Periksa eksentrisitas, logam dasar, kelelahan, dan standar yang berlaku.")}</p>
        </div>
      </div>
    </section>
    <section class="panel">
      ${section("files","07",L("Drawings and files","Gambar dan berkas"))}
      <p id="cadCheck"></p><div class="actions">
        ${down("step","STEP 3D") }${down("dxf",L("Top plan DXF","Tampak atas DXF"))}${down("drawing",L("Drawing SVG","Gambar SVG"))}
        ${down("cad",L("FreeCAD macro","Makro FreeCAD"))}
        <button id="report">${L("Print / PDF","Cetak / PDF")}</button>
        ${down("shop",L("Workshop ZIP","ZIP bengkel"))}
        ${down("zip",L("Full ZIP","ZIP lengkap"),"primary")}
      </div>
      <p>${L("Share the workshop ZIP for the drawing, cut list, STEP and DXF without prices. The full ZIP also includes the editable project, estimate, FreeCAD macro and assumptions.","ZIP bengkel berisi gambar, daftar potong, STEP, dan DXF tanpa rincian biaya. ZIP lengkap juga memuat proyek yang bisa disunting, estimasi biaya, makro FreeCAD, dan asumsi perhitungan.")}</p>
    </section>
    <section class="panel">
      ${section("guide","08",L("Field guide","Panduan"))}
      <details><summary>${L("How is mass calculated?","Bagaimana massa dihitung?")}</summary>
        <p>${L("Four full-height legs support the rails. Each rail fits between two legs, so subtract twice the tube width. The mass assumes sharp corners and excludes welds and finishes.","Empat kaki setinggi rangka menopang palang. Panjang palang sama dengan ukuran luar dikurangi dua kali sisi hollow. Massa dihitung dengan asumsi sudut tajam, tanpa las dan lapisan akhir.")}</p>
        <div id="formula"></div>
        <p>${L("Try increasing the wall from 2 to 3 mm. Compare mass and deflection, then change the stock length to see the effect on offcuts.","Coba ubah tebal dinding dari 2 menjadi 3 mm. Bandingkan massa dan lendutan, lalu ubah panjang batang untuk melihat perubahan sisa potong.")}</p>
      </details>
      <details><summary>${L("Opening files in CAD","Membuka berkas di CAD")}</summary>
        <p>${L("Import STEP for individual solids. For editable hollow sections, open the FCMacro in FreeCAD, run it and choose a parent folder. A new subfolder holds the FCStd and STEP files. The DXF is a top view at 1:1 in mm, not a CNC toolpath.","Impor STEP untuk melihat tiap komponen padat. Untuk menyunting profil, buka FCMacro di FreeCAD, jalankan, lalu pilih folder tujuan. Berkas FCStd dan STEP disimpan dalam subfolder baru. DXF berisi tampak atas skala 1:1 dalam mm. Berkas ini bukan lintasan pahat CNC.")}</p>
        <a href="https://github.com/FreeCAD/FreeCAD-documentation/blob/main/wiki/FreeCAD_Scripting_Basics.md">FreeCAD</a> · <a href="https://ezdxf.readthedocs.io/en/stable/concepts/units.html">DXF</a>
      </details>
      <details><summary>${L("Before fabrication","Sebelum fabrikasi")}</summary>
        <p>${L("Confirm stock sizes, cut allowances, rail heights and weld access with the fabricator. Verify the section properties, joints, bracing and overall stability for the actual loads. Save a JSON copy before changing devices or starting another project.","Konfirmasikan ukuran bahan, kelonggaran potong, tinggi palang, dan akses las dengan bengkel. Periksa sifat penampang, sambungan, pengaku, serta stabilitas rangka sesuai beban aktual. Simpan salinan JSON sebelum pindah perangkat atau memulai proyek lain.")}</p>
      </details>
    </section>
    <footer>FABFRAME 4.0 <a href="https://github.com/trustNOpeps/trustNOpeps/tree/main/apps/fabframe">${L("Source and tests","Kode dan pengujian")} ↗</a></footer>
    <div id="printout"></div>`;
}
