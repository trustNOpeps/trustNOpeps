/* Manufacturing package and engineering UI; no remote processing. */
const val = (k) => ($(k).value.trim() === "" ? NaN : Number($(k).value));
const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
let proState = null;
function refreshPro() {
  proState = null;
  $("package").disabled = true;
  $("quotecsv").disabled = true;
  if (!state) {
    for (const k of ["beamresult", "weldresult", "quoteresult", "packstatus"])
      $(k).textContent = "Invalid frame";
    return;
  }
  const q = state;
  let beam, weld, quote;
  const report = (id, fn, fmt) => {
    try {
      const a = fn();
      $(id).textContent = fmt(a);
      return a;
    } catch (e) {
      $(id).textContent = e.message;
      return null;
    }
  };
  beam = report(
    "beamresult",
    () =>
      FabPro.beam({
        s: q.s,
        t: q.t,
        L: q.w - 2 * q.s,
        P: val("load"),
        E: val("elastic"),
        Fy: val("yield"),
        limit: val("deflimit"),
      }),
    (a) =>
      "Bending stress: " +
      a.stress.toFixed(2) +
      " MPa\nDeflection: " +
      a.deflection.toFixed(3) +
      " mm\nLimit: " +
      a.limit.toFixed(3) +
      " mm\nYield ratio: " +
      (a.yieldRatio === null ? "N/A" : a.yieldRatio.toFixed(2)) +
      "\nDeflection utilization: " +
      (100 * a.deflectionRatio).toFixed(1) +
      "%",
  );
  weld = report(
    "weldresult",
    () =>
      FabPro.weld({
        force: val("wforce"),
        leg: val("wleg"),
        length: val("wlength"),
        count: val("wcount"),
        allowable: val("wallow"),
      }),
    (a) =>
      "Throat: " +
      a.throat.toFixed(3) +
      " mm\nEffective area: " +
      a.area.toFixed(2) +
      " mm²\nAverage shear: " +
      a.stress.toFixed(2) +
      " MPa\nUtilization: " +
      (a.utilization * 100).toFixed(1) +
      "%",
  );
  quote = report(
    "quoteresult",
    () =>
      FabPro.quote({
        bars: q.bins.length,
        price: val("price"),
        labor: val("labor"),
        finish: val("finish"),
        delivery: val("delivery"),
        markup: val("markup"),
        tax: val("tax"),
      }),
    (a) =>
      "Cost: " +
      money(a.cost) +
      "\nMarkup: " +
      money(a.profit) +
      "\nTax: " +
      money(a.taxAmount) +
      "\nTotal: " +
      money(a.total),
  );
  $("packstatus").textContent =
    q.bins.length +
    " stock bars · " +
    (q.packing.optimal
      ? "minimum bar count proven"
      : "search limit reached; feasible allocation only") +
    " · " +
    q.packing.trim +
    " mm trim per end";
  $("quotecsv").disabled = !quote;
  if (beam && weld && quote) {
    proState = { beam, weld, quote };
    $("package").disabled = false;
  }
}
function quoteCSV(a) {
  return (
    "Item,IDR\n" +
    Object.entries(a)
      .map(([k, v]) => k + "," + v.toFixed(2))
      .join("\n") +
    "\n"
  );
}
function cutCSV(q) {
  return (
    "Part,Length_mm,Quantity,Total_mm\n" +
    q.rows.map((r) => [...r, r[1] * r[2]].join(",")).join("\n") +
    "\n\nBar,Part,Length_mm,Kerf_mm,Trim_each_end_mm\n" +
    q.bins
      .flatMap((b, i) =>
        b.cuts.map((c) =>
          [i + 1, c.name, c.l, q.kerf, q.packing.trim].join(","),
        ),
      )
      .join("\n")
  );
}
function planDXF(q) {
  let s =
    "999\nFABFRAME v3.1 top plan; units mm; origin outside lower-left; +X width, +Y depth, +Z up.\n0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n";
  for (const [x, y, z, a, b] of q.parts.filter(
    (p) => p[2] === 0 || p[2] === q.h - q.s,
  )) {
    const pts = [
      [x, y],
      [x + a, y],
      [x + a, y + b],
      [x, y + b],
    ];
    pts.forEach((p, i) => {
      const n = pts[(i + 1) % 4];
      s +=
        "0\nLINE\n8\nFRAME\n10\n" +
        p[0] +
        "\n20\n" +
        p[1] +
        "\n30\n0\n11\n" +
        n[0] +
        "\n21\n" +
        n[1] +
        "\n31\n0\n";
    });
  }
  return s + "0\nENDSEC\n0\nEOF\n";
}
function zipStore(files) {
  const encoder = new TextEncoder(),
    chunks = [],
    central = [];
  let offset = 0;
  function crc(bytes) {
    let c = -1;
    for (const b of bytes) {
      c ^= b;
      for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ -1) >>> 0;
  }
  function header(n) {
    const a = new Uint8Array(n),
      v = new DataView(a.buffer);
    return {
      a,
      u16: (p, x) => v.setUint16(p, x, true),
      u32: (p, x) => v.setUint32(p, x, true),
    };
  }
  for (const [name, content] of Object.entries(files)) {
    const n = encoder.encode(name),
      b = encoder.encode(content),
      c = crc(b),
      h = header(30),
      d = header(46);
    h.u32(0, 0x04034b50);
    h.u16(4, 20);
    h.u16(12, 33);
    h.u32(14, c);
    h.u32(18, b.length);
    h.u32(22, b.length);
    h.u16(26, n.length);
    d.u32(0, 0x02014b50);
    d.u16(4, 20);
    d.u16(6, 20);
    d.u16(14, 33);
    d.u32(16, c);
    d.u32(20, b.length);
    d.u32(24, b.length);
    d.u16(28, n.length);
    d.u32(42, offset);
    chunks.push(h.a, n, b);
    central.push(d.a, n);
    offset += h.a.length + n.length + b.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0),
    end = header(22),
    count = Object.keys(files).length;
  end.u32(0, 0x06054b50);
  end.u16(8, count);
  end.u16(10, count);
  end.u32(12, size);
  end.u32(16, offset);
  return new Blob([...chunks, ...central, end.a], { type: "application/zip" });
}
$("quotecsv").onclick = () => {
  const a = FabPro.quote({
    bars: state.bins.length,
    price: val("price"),
    labor: val("labor"),
    finish: val("finish"),
    delivery: val("delivery"),
    markup: val("markup"),
    tax: val("tax"),
  });
  save("quotation.csv", quoteCSV(a), "text/csv");
};
$("csv").onclick = () => save("cuts.csv", cutCSV(state), "text/csv");
$("package").onclick = () => {
  if (!state || !proState) return;
  try {
    const q = state,
      a = proState;
    const manifest = {
      format: "fabframe-manufacturing-package",
      version: "3.1",
      project: $("projectname").value,
      revision: $("revision").value,
      units: "mm",
      coordinateSystem: {
        origin: "outside lower-left frame corner",
        x: "width",
        y: "depth",
        z: "up",
      },
      geometry: {
        members: q.parts.length,
        overallMm: { width: q.w, depth: q.d, height: q.h },
        shsMm: { side: q.s, wall: q.t },
        solidVolumeMm3: (q.s * q.s - (q.s - 2 * q.t) ** 2) * q.total,
      },
      cutStock: {
        stockMm: q.stock,
        kerfMm: q.kerf,
        endTrimMm: q.packing.trim,
        bars: q.bins.length,
        minimumBarCountProven: q.packing.optimal,
        searchNodes: q.packing.nodes,
      },
      checks: [
        "ZIP entries use CRC-32 integrity fields",
        "STEP: separate ideal hollow solids in millimetres",
        "DXF: 2D top projection; $INSUNITS=4 (millimetres)",
        "SVG: nominal dimensions and member labels",
      ],
      limitations: [
        "No weld geometry represented",
        "No global frame structural analysis or design approval",
        "Verify imported geometry, tolerances, loads and joints before production",
      ],
    };
    const files = {
      "frame.step": FabCad.step(q),
      "plan.dxf": planDXF(q),
      "drawing.svg": drawing(q),
      "cuts.csv": cutCSV(q),
      "quotation.csv": quoteCSV(a.quote),
      "project.json": JSON.stringify(config(), null, 2),
      "frame.FCMacro": macro(q),
      "screening.json": JSON.stringify(a, null, 2),
      "manifest.json": JSON.stringify(manifest, null, 2),
      "README.txt":
        "FABFRAME preliminary manufacturing package v3.1\nProject and revision are recorded in manifest.json and drawing.svg. All geometry is in mm; origin is outside lower-left frame corner (+X width, +Y depth, +Z up). STEP contains separate hollow solids; DXF is a 2D top projection. ZIP entries include CRC-32 fields.\nNo design approval, weld geometry, weld or structural certification. Verify imported geometry, tolerances, loads, joints and material properties before production.\nStock optimization: " +
        (q.packing.optimal
          ? "proven minimum count"
          : "bounded search fallback"),
    };
    const url = URL.createObjectURL(zipStore(files));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fabframe-manufacturing.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    $("packstatus").textContent = "Export failed: " + e.message;
  }
};
document.querySelectorAll("input,select").forEach((el) => {
  el.addEventListener("input", refreshPro);
  el.addEventListener("change", refreshPro);
});
$("reset").addEventListener("click", refreshPro);
$("preset").addEventListener("change", refreshPro);
refreshPro();
