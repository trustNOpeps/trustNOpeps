const keys = [
  ...defs.map((x) => x[0]),
  "stock",
  "kerf",
  "material",
  "price",
  "labor",
  "projectname",
  "revision",
  "design",
  "trim",
  "load",
  "elastic",
  "yield",
  "deflimit",
  "wforce",
  "wleg",
  "wlength",
  "wcount",
  "wallow",
  "finish",
  "delivery",
  "markup",
  "tax",
];
function config() {
  return {
    format: "fabframe",
    version: 3,
    ...Object.fromEntries(keys.map((k) => [k, $(k).value])),
  };
}
function enrich() {
  if (!state) {
    ["formula", "stockvisual", "estimate"].forEach(
      (k) => ($(k).textContent = ""),
    );
    return;
  }
  const q = state;
  const area = q.s * q.s - (q.s - 2 * q.t) ** 2;
  const used = q.total + q.parts.length * q.kerf;
  const remaining = q.bins.length * (q.stock - 2 * q.packing.trim) - used;
  $("formula").textContent =
    `A = ${q.s}² − (${q.s} − 2 × ${q.t})² = ${area.toFixed(2)} mm²\nL = ${q.rows.map((r) => r[2] + " × " + r[1]).join(" + ")} = ${q.total} mm\nm = ${area.toFixed(2)} × ${q.total} × 10⁻⁹ × ${q.rho} = ${q.mass.toFixed(3)} kg`;
  $("formula").style.whiteSpace = "pre-wrap";
  $("stockvisual").innerHTML = q.bins
    .map(
      (b, i) =>
        `<div>Batang ${i + 1}<div class="bar">${b.cuts.map((c) => `<span style="width:${((c.l + q.kerf) / q.stock) * 100}%" title="${c.name}: ${c.l} mm + kerf ${q.kerf} mm">${c.l}</span>`).join("")}</div></div>`,
    )
    .join("");
  const price = $("price").value.trim() === "" ? NaN : Number($("price").value),
    labor = $("labor").value.trim() === "" ? NaN : Number($("labor").value);
  $("estimate").textContent =
    Number.isFinite(price) && Number.isFinite(labor) && price >= 0 && labor >= 0
      ? `Estimasi bahan + pengerjaan: ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(q.bins.length * price + labor)} · Pemanfaatan bersih ${((100 * q.total) / (q.bins.length * q.stock)).toFixed(1)}% · Sisa usable ${remaining.toFixed(1)} mm · Trim ${(2 * q.packing.trim * q.bins.length).toFixed(1)} mm · Kerf ${(q.parts.length * q.kerf).toFixed(1)} mm`
      : "Masukkan biaya nonnegatif yang valid.";
  try {
    localStorage.setItem("fabframe-v2", JSON.stringify(config()));
  } catch (e) {
    $("status").textContent =
      "Penyimpanan browser tidak tersedia. Gunakan ekspor JSON.";
  }
  const mode = $("viewmode").value;
  if (mode !== "iso") {
    const width = mode === "side" ? q.d : q.w,
      height = mode === "top" ? q.d : q.h,
      sc = Math.min(570 / width, 400 / height);
    $("view").innerHTML =
      q.parts
        .map(([x, y, z, a, b, c]) => {
          let xx = mode === "side" ? y : x,
            yy = mode === "top" ? y : q.h - z - c,
            ww = mode === "side" ? b : a,
            hh = mode === "top" ? b : c;
          return `<rect x="${65 + xx * sc}" y="${40 + yy * sc}" width="${ww * sc}" height="${hh * sc}" fill="#b4c5aa" fill-opacity=".6" stroke="#284e39"/>`;
        })
        .join("") +
      `<text x="65" y="495" font-size="14">${mode.toUpperCase()} · ${width} × ${height} mm</text>`;
  }
}
function applyConfig(p) {
  if (!p || p.format !== "fabframe" || ![2, 3].includes(p.version))
    throw Error("Gunakan file proyek FABFRAME v2/v3.");
  const values = {};
  for (const k of keys) {
    if (p.version === 2 && p[k] == null)
      p[k] =
        $(k).defaultValue ||
        ($(k).tagName === "SELECT" ? $(k).options[0].value : $(k).value);
    if (k === "design") {
      if (!["open", "upper", "mid"].includes(p[k]))
        throw Error("Invalid design");
      values[k] = p[k];
    } else if (k === "projectname" || k === "revision") {
      if (
        typeof p[k] !== "string" ||
        p[k].length > (k === "revision" ? 20 : 60)
      )
        throw Error(
          k === "revision" ? "Revisi tidak valid." : "Nama proyek tidak valid.",
        );
      values[k] = p[k];
    } else {
      if (
        p[k] == null ||
        !["number", "string"].includes(typeof p[k]) ||
        String(p[k]).trim() === "" ||
        !Number.isFinite(Number(p[k]))
      )
        throw Error("Parameter hilang: " + k);
      values[k] = Number(p[k]);
    }
  }
  calculate(
    Object.fromEntries(
      [...defs.map((x) => x[0]), "stock", "kerf"]
        .map((k) => [k, values[k]])
        .concat([
          ["rho", values.material],
          ["design", values.design],
          ["trim", values.trim],
        ]),
    ),
  );
  if (
    ![7850, 2700, 8000].includes(values.material) ||
    values.price < 0 ||
    values.labor < 0
  )
    throw Error("Material atau biaya tidak valid.");
  keys.forEach((k) => ($(k).value = values[k]));
  render();
  enrich();
  if (typeof refreshPro === "function") refreshPro();
}
$("json").onclick = () =>
  save("project.json", JSON.stringify(config(), null, 2), "application/json");
$("import").onchange = async () => {
  try {
    const f = $("import").files[0];
    if (!f) return;
    if (f.size > 100000) throw Error("Ukuran file maksimal 100 KB.");
    applyConfig(JSON.parse(await f.text()));
    $("status").textContent = "Proyek berhasil dibuka.";
  } catch (e) {
    $("status").textContent = e.message;
  }
  $("import").value = "";
};
document
  .querySelectorAll("input,select")
  .forEach((e) => e.addEventListener("input", enrich));
["reset", "rotate"].forEach((k) => $(k).addEventListener("click", enrich));
$("preset").addEventListener("change", enrich);
$("viewmode").onchange = () => {
  render();
  enrich();
};
$("report").onclick = () => {
  if (state) window.print();
};
function macro(q) {
  return `# FABFRAME v2 - editable boolean construction, millimetres\nimport FreeCAD as App\nimport Part, Import, os, tempfile\ntry:\n    from PySide import QtWidgets\nexcept ImportError:\n    from PySide import QtGui as QtWidgets\nfolder = QtWidgets.QFileDialog.getExistingDirectory(None, 'Choose parent export folder')\nif folder:\n    folder = tempfile.mkdtemp(prefix='fabframe-',dir=folder)\n    doc = App.newDocument('FabFrame')\n    parts = ${JSON.stringify(q.parts)}\n    t = ${q.t}\n    objects = []\n    for i, (x,y,z,a,b,c,axis) in enumerate(parts):\n        outer = doc.addObject('Part::Box','Outer_%02d' % i)\n        outer.Length, outer.Width, outer.Height = a,b,c\n        outer.Placement.Base = App.Vector(x,y,z)\n        dims = [a-2*t,b-2*t,c-2*t]\n        pos = [x+t,y+t,z+t]\n        dims[axis] = [a,b,c][axis]+2\n        pos[axis] = [x,y,z][axis]-1\n        inner = doc.addObject('Part::Box','Void_%02d' % i)\n        inner.Length,inner.Width,inner.Height = dims\n        inner.Placement.Base = App.Vector(*pos)\n        tube = doc.addObject('Part::Cut','Tube_%02d' % (i+1))\n        tube.Base, tube.Tool = outer,inner\n        doc.recompute()\n        if tube.Shape.isNull() or not tube.Shape.isValid():\n            raise RuntimeError('Invalid tube geometry')\n        outer.Visibility = False\n        inner.Visibility = False\n        objects.append(tube)\n    doc.recompute()\n    if App.GuiUp:\n        import FreeCADGui as Gui\n        Gui.activeDocument().activeView().viewAxonometric()\n        Gui.activeDocument().activeView().fitAll()\n    doc.saveAs(os.path.join(folder,'fabframe.FCStd'))\n    Import.export(objects,os.path.join(folder,'fabframe.step'))\n    App.Console.PrintMessage('Exported: '+folder+'\\n')\n`;
}
$("cad").onclick = () => save("frame.FCMacro", macro(state));
try {
  const p = localStorage.getItem("fabframe-v2");
  if (p) applyConfig(JSON.parse(p));
} catch (e) {
  $("status").textContent =
    "Proyek tersimpan tidak dapat dibaca; memakai konfigurasi awal.";
}
enrich();
