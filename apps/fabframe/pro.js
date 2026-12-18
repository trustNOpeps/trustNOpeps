// All exports use the same validated state. Package schema 4.0, project schema 4.
function quoteCSV(a) {
  const rows = [
    [L("Stock bars","Bahan"),a.material], [L("Labour","Ongkos kerja"),val("labor")],
    ["Finishing",val("finish")],[L("Delivery","Pengiriman"),val("delivery")],
    [L("Cost","Biaya"),a.cost],["Markup ("+val("markup")+"%)",a.profit],
    ["Subtotal",a.subtotal],[L("Tax","Pajak")+" ("+val("tax")+"%)",a.taxAmount],["Total",a.total],
  ];
  return L("Item,IDR","Uraian,IDR")+"\n"+rows.map(([k,v])=>k+","+v.toFixed(2)).join("\n")+"\n";
}
function cutCSV(q) {
  return L("Part,Length_mm,Quantity,Total_mm","Bagian,Panjang_mm,Jumlah,Total_mm")+"\n"+
    q.rows.map(([name,l,n])=>[partName(name),l,n,round(l*n)].join(",")).join("\n")+
    "\n\n"+L("Bar,Part,Length_mm,Kerf_mm,Trim_each_end_mm,ID,Offcut_mm","Batang,Bagian,Panjang_mm,Lebar_potong_mm,Pangkas_tiap_ujung_mm,ID,Sisa_mm")+"\n"+
    q.bins.flatMap((b,i)=>b.cuts.map((c,j)=>[i+1,partName(c.name),c.l,q.kerf,q.packing.trim,c.id,
      j===b.cuts.length-1?round(q.packing.capacity-b.used):""].join(","))).join("\n")+"\n";
}
function planDXF(q) {
  let s =
    "999\nFABFRAME v4.1 top plan; units mm; origin outside lower-left; +X width, +Y depth, +Z up.\n0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n";
  for (const [x, y, z, a, b] of q.parts.filter(
    (p) => p[2] === 0 || Math.abs(p[2] - (q.h - q.s)) < 1e-8,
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

function archive(q,a) {
    const manifest = {
      format: "fabframe-manufacturing-package",
      version: "4.0",
      applicationVersion: "4.1",
      project: $("projectname").value,
      revision: $("revision").value,
      units: "mm",
      coordinateSystem: {
        origin: "outside lower-left frame corner",
        x: "width",
        y: "depth",
        z: "up",
      },
      language: lang,
      materialDensityKgM3: q.rho,
      railAxis: $("axis").value,
      members: q.parts.map(([x,y,z,a,b,c,axis], i)=>({
        id:"M"+String(i+1).padStart(2,"0"), stepName:"Tube_"+(i+1),
        originMm:[x,y,z], lengthMm:[a,b,c][axis], axis:"XYZ"[axis],
      })),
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
      warnings: a.warnings,
      checks: [
        "ZIP entries use CRC-32 integrity fields",
        "STEP: separate ideal hollow solids in millimetres",
        "DXF: 2D top projection; $INSUNITS=4 (millimetres)",
        "SVG: nominal dimensions and member labels",
      ],
      limitations: [
        "No weld geometry represented",
        "Beam model and ideal plate screen. Separate weld data required. No design approval",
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
      "screening.json": JSON.stringify({beam:a.beam,weld:a.weld,quote:a.quote,warnings:a.warnings}, null, 2),
      "analysis.json": JSON.stringify(frameData(),null,2),
      "members.csv": membersCSV(),
      "manifest.json": JSON.stringify(manifest, null, 2),
      "README.txt": [
        "FABFRAME 4.1 · "+$("projectname").value+" / "+$("revision").value,
        L("Preliminary layout in mm. X right, Y back, Z up. See manifest.json for member IDs, assumptions and warnings.",
          "Rancangan awal dalam mm. X ke kanan, Y ke belakang, Z ke atas. Lihat manifest.json untuk ID komponen, asumsi, dan peringatan."),
        L("Check materials, costs, joints, tolerances, load capacity and stability before fabrication. No design approval.",
          "Periksa bahan, harga, sambungan, toleransi, daya dukung, dan stabilitas sebelum fabrikasi. Dokumen ini bukan persetujuan desain."),
        $("stabilityNote").textContent, $("cadCheck").textContent,
        $("packstatus").textContent, $("materialNote").textContent, ...a.warnings,
      ].join("\n"),
    };
    return zipStore(files);
}

function macro(q) {
  return `# FABFRAME 4.1 - editable boolean construction, millimetres\nimport FreeCAD as App\nimport Part, Import, os, tempfile\ntry:\n    from PySide import QtWidgets\nexcept ImportError:\n    from PySide import QtGui as QtWidgets\nfolder = QtWidgets.QFileDialog.getExistingDirectory(None, 'Choose parent export folder')\nif folder:\n    folder = tempfile.mkdtemp(prefix='fabframe-',dir=folder)\n    doc = App.newDocument('FabFrame')\n    parts = ${JSON.stringify(q.parts)}\n    t = ${q.t}\n    objects = []\n    for i, (x,y,z,a,b,c,axis) in enumerate(parts):\n        outer = doc.addObject('Part::Box','Outer_%02d' % i)\n        outer.Length, outer.Width, outer.Height = a,b,c\n        outer.Placement.Base = App.Vector(x,y,z)\n        dims = [a-2*t,b-2*t,c-2*t]\n        pos = [x+t,y+t,z+t]\n        dims[axis] = [a,b,c][axis]+2\n        pos[axis] = [x,y,z][axis]-1\n        inner = doc.addObject('Part::Box','Void_%02d' % i)\n        inner.Length,inner.Width,inner.Height = dims\n        inner.Placement.Base = App.Vector(*pos)\n        tube = doc.addObject('Part::Cut','Tube_%02d' % (i+1))\n        tube.Base, tube.Tool = outer,inner\n        doc.recompute()\n        if tube.Shape.isNull() or not tube.Shape.isValid():\n            raise RuntimeError('Invalid tube geometry')\n        outer.Visibility = False\n        inner.Visibility = False\n        objects.append(tube)\n    doc.recompute()\n    if App.GuiUp:\n        import FreeCADGui as Gui\n        Gui.activeDocument().activeView().viewAxonometric()\n        Gui.activeDocument().activeView().fitAll()\n    doc.saveAs(os.path.join(folder,'fabframe.FCStd'))\n    Import.export(objects,os.path.join(folder,'fabframe.step'))\n    App.Console.PrintMessage('Exported: '+folder+'\\n')\n`;
}
