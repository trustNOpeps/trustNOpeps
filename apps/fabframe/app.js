const $ = (id) => document.getElementById(id);
const defs = [
  ["w", "Outside width", 600, 200, 2400],
  ["d", "Outside depth", 400, 200, 1500],
  ["h", "Outside height", 700, 250, 1500],
  ["s", "Tube side", 30, 15, 100],
  ["t", "Wall thickness", 2, 1, 10],
];
let turn = 0,
  state;
$("fields").innerHTML = defs
  .map(
    ([id, label, v, min, max]) =>
      `<label>${label} (mm)<input id="${id}" type="number" value="${v}" min="${min}" max="${max}" step="${id === "t" ? "0.1" : "1"}"></label>`,
  )
  .join("");
function calculate(p) {
  const { w, d, h, s, t, stock, kerf } = p;
  if (
    Object.entries(p).some(([k, v]) => k !== "design" && !Number.isFinite(v)) ||
    ![7850, 2700, 8000].includes(p.rho)
  )
    throw Error("Enter all dimensions.");
  for (const [id, label, v, min, max] of defs)
    if (p[id] < min || p[id] > max) throw Error(`${label}: ${min}–${max} mm.`);
  if (2 * t >= s || w <= 2 * s || d <= 2 * s || h <= 100 + 2 * s)
    throw Error("Tube or frame dimensions leave no clearance.");
  if (stock < 1000 || stock > 12000 || kerf < 0 || kerf > 10)
    throw Error("Stock: 1000–12000 mm; kerf: 0–10 mm.");
  const { rows, parts } = FabPro.geometry(w, d, h, s, p.design || "open");
  const cuts = rows.flatMap(([name, l, n]) =>
    Array.from({ length: n }, () => ({ name, l })),
  );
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
  try {
    let p = Object.fromEntries(
      [...defs.map((x) => x[0]), "stock", "kerf"].map((k) => [
        k,
        $(k).value.trim() === "" ? NaN : Number($(k).value),
      ]),
    );
    p.rho = +$("material").value;
    p.design = $("design").value;
    p.trim = $("trim").value.trim() === "" ? NaN : Number($("trim").value);
    state = calculate(p);
    $("error").textContent = "";
    document
      .querySelectorAll(".buttons button")
      .forEach((b) => (b.disabled = false));
    const q = state;
    const scale = Math.min(440 / (q.w + q.d), 330 / q.h);
    function project(x, y, z) {
      if (turn % 2) [x, y] = [y, x];
      return [
        350 + (x - y) * scale * 0.78,
        440 + (x + y - (q.w + q.d) / 2) * scale * 0.3 - z * scale,
      ];
    }
    const polys = [];
    for (const [x, y, z, a, b, c] of q.parts) {
      const pts = [
        [x, y, z],
        [x + a, y, z],
        [x + a, y + b, z],
        [x, y + b, z],
        [x, y, z + c],
        [x + a, y, z + c],
        [x + a, y + b, z + c],
        [x, y + b, z + c],
      ];
      for (const [f, col] of [
        [[0, 1, 5, 4], "#788e78"],
        [[1, 2, 6, 5], "#45654c"],
        [[4, 5, 6, 7], "#c5d5b9"],
      ])
        polys.push({
          depth: x + y + z * 0.001,
          html: `<polygon points="${f.map((i) => project(...pts[i]).join(",")).join(" ")}" fill="${col}" stroke="#2d4934" stroke-width="1"/>`,
        });
    }
    polys.sort((a, b) => a.depth - b.depth);
    $("view").innerHTML =
      polys.map((p) => p.html).join("") +
      `<text x="30" y="495" fill="#526950" font-size="13">${q.w} × ${q.d} × ${q.h} mm · SHS ${q.s} × ${q.s} × ${q.t}</text>`;
    $("mass").textContent = q.mass.toFixed(2) + " kg";
    $("length").textContent = (q.total / 1000).toFixed(2) + " m";
    $("bars").textContent = q.bins.length;
    $("bom").innerHTML = q.rows
      .map(
        (r) =>
          `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[1] * r[2]}</td></tr>`,
      )
      .join("");
    $("piececount").textContent = " / " + q.parts.length + " pieces";
    $("cutplan").textContent = q.bins
      .map(
        (b, i) =>
          `Bar ${i + 1}: ${b.cuts.map((c) => c.l).join(" + ")} mm | remainder ${(q.stock - 2 * q.packing.trim - b.used).toFixed(1)} mm`,
      )
      .join("\n");
  } catch (e) {
    state = null;
    $("view").innerHTML = "";
    $("bom").innerHTML = "";
    $("cutplan").textContent = "";
    ["mass", "length", "bars"].forEach((k) => ($(k).textContent = "—"));
    $("error").textContent = e.message;
    document
      .querySelectorAll(".buttons button")
      .forEach((b) => (b.disabled = true));
  }
}
function save(name, text, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = "fabframe-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function drawing(q) {
  const scale = Math.min(480 / q.w, 260 / q.h, 260 / q.d);
  const safe = (value) => String(value).replace(/[&<>]/g, "");
  const name = safe($("projectname")?.value || "Untitled");
  const revision = safe($("revision")?.value || "A");
  let rect = (x, y, w, h) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#284e39" stroke-width="1.5"/>`;
  let content = "";
  let labels = "";
  for (const [i, [x, y, z, a, b, c]] of q.parts.entries()) {
    const id = String(i + 1).padStart(2, "0");
    content += rect(
      60 + x * scale,
      340 - (z + c) * scale,
      a * scale,
      c * scale,
    );
    content += rect(
      650 + y * scale,
      340 - (z + c) * scale,
      b * scale,
      c * scale,
    );
    content += rect(60 + x * scale, 440 + y * scale, a * scale, b * scale);
    labels += `<text x="${60 + (x + a / 2) * scale}" y="${340 - (z + c / 2) * scale}" text-anchor="middle" font-size="8">M${id}</text><text x="${650 + (y + b / 2) * scale}" y="${340 - (z + c / 2) * scale}" text-anchor="middle" font-size="8">M${id}</text><text x="${60 + (x + a / 2) * scale}" y="${440 + (y + b / 2) * scale}" text-anchor="middle" font-size="8">M${id}</text>`;
  }
  const cuts = q.rows
    .map(
      (r, i) =>
        `<text x="650" y="${470 + i * 18}" font-size="11">Group ${i + 1}: ${r[0]} · ${r[2]} × ${r[1]} mm</text>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="850" viewBox="0 0 1100 850"><rect width="1100" height="850" fill="white"/><g font-family="Arial" fill="#284e39"><text x="40" y="35" font-size="24">FABFRAME / FABRICATION DRAWING</text>${content}${labels}<g stroke="#385542" stroke-width="1" fill="none"><path d="M60 350 H${60 + q.w * scale} M60 345 v10 M${60 + q.w * scale} 345 v10"/><path d="M45 340 V${340 - q.h * scale} M40 340 h10 M40 ${340 - q.h * scale} h10"/><path d="M650 350 H${650 + q.d * scale} M650 345 v10 M${650 + q.d * scale} 345 v10"/></g><text x="${60 + (q.w * scale) / 2}" y="365" text-anchor="middle" font-size="12">${q.w} mm</text><text x="35" y="${340 - (q.h * scale) / 2}" font-size="12" transform="rotate(-90 35 ${340 - (q.h * scale) / 2})">${q.h} mm</text><text x="${650 + (q.d * scale) / 2}" y="365" text-anchor="middle" font-size="12">${q.d} mm</text><text x="60" y="375">FRONT · W ${q.w} × H ${q.h} mm</text><text x="650" y="375">SIDE · D ${q.d} × H ${q.h} mm</text><text x="60" y="750">TOP · W ${q.w} × D ${q.d} mm</text><text x="650" y="445" font-size="13">CUT LIST (nominal)</text>${cuts}<rect x="600" y="680" width="460" height="125" fill="none" stroke="#284e39"/><text x="615" y="705" font-size="14">PROJECT: ${name}</text><text x="615" y="728" font-size="12">REV: ${revision} · FABFRAME v3.1 · units: mm</text><text x="615" y="751" font-size="12">SHS ${q.s} × ${q.s} × ${q.t} · ${q.design || "open"} · ${q.parts.length} members</text><text x="615" y="774" font-size="10">Origin: outside lower-left frame corner; +X width, +Y depth, +Z up.</text><text x="60" y="790">Member labels identify nominal solids; no weld geometry is represented.</text><text x="60" y="820">Scaled drawing. Refer to dimensions and cut list. Verify fit, tolerances and load capacity before fabrication.</text></g></svg>`;
}
$("drawing").onclick = () =>
  save("drawing.svg", drawing(state), "image/svg+xml");
$("csv").onclick = () =>
  save(
    "cuts.csv",
    "Part,Length_mm,Quantity,Total_mm\n" +
      state.rows.map((r) => [...r, r[1] * r[2]].join(",")).join("\n") +
      "\n\nBar,Part,Cut_mm\n" +
      state.bins
        .flatMap((b, i) => b.cuts.map((c) => `${i + 1},${c.name},${c.l}`))
        .join("\n"),
    "text/csv",
  );
$("json").onclick = () =>
  save("config.json", JSON.stringify(state, null, 2), "application/json");
$("dxf").onclick = () => {
  let s =
    "0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n";
  for (const [x, y, z, a, b] of state.parts.filter(
    (p) => p[2] === 0 || p[2] === state.h - state.s,
  )) {
    const pts = [
      [x, y],
      [x + a, y],
      [x + a, y + b],
      [x, y + b],
    ];
    pts.forEach((p, i) => {
      const n = pts[(i + 1) % 4];
      s += `0\nLINE\n8\nFRAME\n10\n${p[0]}\n20\n${p[1]}\n30\n0\n11\n${n[0]}\n21\n${n[1]}\n31\n0\n`;
    });
  }
  save("plan.dxf", s + "0\nENDSEC\n0\nEOF\n");
};
$("cad").onclick = () => {
  const q = state;
  save(
    "frame.FCMacro",
    `# FABFRAME generated macro. Units: mm. Run inside FreeCAD.\nimport FreeCAD as App, Part, Import, os\nfrom PySide import QtGui\nfolder = QtGui.QFileDialog.getExistingDirectory(None, 'Choose export folder')\nif folder:\n    doc = App.newDocument('FabFrame')\n    parts = ${JSON.stringify(q.parts)}\n    t = ${q.t}\n    objects = []\n    for i, (x,y,z,a,b,c,axis) in enumerate(parts):\n        outer = Part.makeBox(a,b,c,App.Vector(x,y,z))\n        dims = [a-2*t,b-2*t,c-2*t]\n        pos = [x+t,y+t,z+t]\n        dims[axis] = [a,b,c][axis]+2\n        pos[axis] = [x,y,z][axis]-1\n        inner = Part.makeBox(*dims,App.Vector(*pos))\n        obj = doc.addObject('PartDesign::Feature','Tube_%02d' % (i+1))\n        obj.Shape = outer.cut(inner)\n        obj.addProperty('App::PropertyString','Specification')\n        obj.Specification = 'SHS ${q.s} x ${q.s} x ${q.t} mm'\n        objects.append(obj)\n    doc.recompute()\n    Gui.activeDocument().activeView().viewAxonometric()\n    Gui.activeDocument().activeView().fitAll()\n    doc.saveAs(os.path.join(folder,'fabframe.FCStd'))\n    Import.export(objects,os.path.join(folder,'fabframe.step'))\n`,
  );
};
document
  .querySelectorAll("input,select")
  .forEach((el) => el.addEventListener("input", render));
$("preset").onchange = () => {
  const p = $("preset").value.split(",");
  ["w", "d", "h"].forEach((k, i) => ($(k).value = p[i]));
  render();
};
$("reset").onclick = () => {
  defs.forEach(([k, l, v]) => ($(k).value = v));
  $("stock").value = 6000;
  $("kerf").value = 3;
  $("design").value = "open";
  $("trim").value = 5;
  $("material").value = 7850;
  render();
};
$("rotate").onclick = () => {
  turn++;
  render();
};
render();
