"use strict";
const $ = (id) => document.getElementById(id);
let nf;
let noticeText;
const defaultName = (n) => t("Spesimen ", "Specimen ") + n;
const displayName = (s) =>
  s.source === "Synthetic example" && /^Synthetic steel-like \d+$/.test(s.name)
    ? t("Contoh baja ", "Steel example ") + s.name.split(" ").at(-1)
    : s.name;
const KEY = "tensile-desk-project-v2";
let generation = 0,
  draftSource = "Pasted CSV";
let staged = null,
  specimens = [],
  active = null;
const fmt = (n) => (Number.isFinite(n) ? nf.format(n) : "—");
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function message(text, good = false) {
  if (!good && $("notice").getBoundingClientRect().top < 0)
    $("notice").scrollIntoView({ block: "center" });
  noticeText = typeof text === "function" ? text : () => text;
  $("notice").textContent = noticeText();
  $("notice").className = `status${good ? " ok" : ""}`;
}
function slug(value) {
  return (
    String(value || "tensile-desk")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "tensile-desk"
  );
}
function currentGeometry() {
  return {
    area: $("area").value,
    areaUnit: $("area-unit").value,
    length: $("length").value,
    lengthUnit: $("length-unit").value,
  };
}
function enableExports(on) {
  ["png", "xlsx", "print"].forEach((id) => ($(id).disabled = !on));
}
function suggest(headers, words) {
  return (
    headers.find((h) => words.some((word) => h.toLowerCase().includes(word))) ||
    headers[0]
  );
}
function options(headers) {
  return headers
    .map((h) => `<option value="${esc(h)}">${esc(h)}</option>`)
    .join("");
}
function invalidate() {
  generation++;
  staged = null;
  $("mapping").hidden = true;
  $("analyse").disabled = true;
}
$("data").oninput = () => {
  invalidate();
  $("file").value = "";
  if (!$("data").value || draftSource !== "Synthetic example")
    draftSource = "Pasted CSV";
};
function stage(headers, rows, source) {
  if (
    headers.length > 100 ||
    headers.some((h) => !h.trim() || h.length > 200) ||
    new Set(headers.map((h) => h.trim().toLowerCase())).size !== headers.length
  )
    throw Error("Gunakan maksimal 100 judul kolom unik.");
  if (rows.length < 2 || rows.length > 5000)
    throw Error("Gunakan 2 hingga 5.000 titik per spesimen.");
  $("analyse").disabled = false;
  staged = { headers, rows, source };
  $("force-column").innerHTML = options(headers);
  $("extension-column").innerHTML = options(headers);
  $("force-column").value = suggest(headers, [
    "force",
    "load",
    "gaya",
    "newton",
  ]);
  $("extension-column").value = suggest(headers, [
    "extension",
    "elongation",
    "travel",
    "displacement",
    "delta",
    "pertambahan",
  ]);
  if (
    $("force-column").value === $("extension-column").value &&
    headers.length > 1
  )
    $("extension-column").selectedIndex = 1;
  $("mapping").hidden = false;
  message(
    () =>
      t(
        `${rows.length} baris terbaca. Periksa kolom dan satuan sebelum melanjutkan.`,
        `${rows.length} rows loaded. Check the columns and units before continuing.`,
      ),
    true,
  );
}
function prepareText() {
  invalidate();
  try {
    if ($("data").value.length > 2000000) throw Error("Teks terlalu panjang.");
    const parsed = Tensile.parseDelimited($("data").value);
    stage(parsed.headers, parsed.rows, draftSource);
  } catch (error) {
    message(() => localizedError(error.message));
  }
}
async function readFile(file) {
  try {
    if (!file) return;
    invalidate();
    const token = generation;
    $("data").value = "";
    $("file").value = "";
    draftSource = file.name;
    if (file.size > 5000000) throw Error("Ukuran berkas maksimum 5 MB.");
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      if (!window.XLSX)
        throw Error(
          "Pembaca XLSX belum tersedia; muat ulang halaman lalu coba lagi.",
        );
      const buffer = await file.arrayBuffer();
      if (token !== generation) return;
      const book = XLSX.read(buffer, {
        type: "array",
        sheets: 0,
        sheetRows: 5002,
      });
      const sheet = book.Sheets[book.SheetNames[0]];
      const bounds = XLSX.utils.decode_range(
        sheet["!fullref"] || sheet["!ref"] || "A1",
      );
      if (bounds.e.c >= 100 || bounds.e.r > 5000)
        throw Error(
          "Lembar terlalu besar. Gunakan maksimal 100 kolom dan 5.000 titik.",
        );
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
      if (data.length < 2)
        throw Error(
          "Lembar Excel membutuhkan header dan setidaknya satu baris data.",
        );
      const headers = data.shift().map((v) => String(v).trim());
      $("data").value = [headers, ...data]
        .map((row) =>
          row
            .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
            .join("\t"),
        )
        .join("\n");
      stage(headers, data, file.name);
    } else {
      const value = await file.text();
      if (token !== generation) return;
      $("data").value = value;
      prepareText();
    }
  } catch (error) {
    message(() => localizedError(error.message));
  }
}
function readMapping() {
  if (!staged) {
    prepareText();
    if (!staged) throw Error("Baca data dahulu.");
  }
  return Tensile.mappedRecords(
    staged.headers,
    staged.rows,
    { force: $("force-column").value, extension: $("extension-column").value },
    { force: $("force-unit").value, extension: $("extension-unit").value },
  );
}
function makeSpecimen() {
  if (specimens.length >= 20)
    throw Error(
      "Maksimum 20 spesimen. Unduh cadangan sebelum memulai proyek baru.",
    );
  const points = Tensile.analyseRecords(readMapping(), currentGeometry());
  const end = Math.min(
    Math.max(1, Math.ceil(points.length * 0.25)),
    points.length - 1,
  );
  let fit = null;
  try {
    fit = Tensile.regression(points, 0, end);
  } catch {
    /* Keep the curve available for manual fitting. */
  }
  const item = {
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,
    name: $("specimen-name").value.trim() || defaultName(specimens.length + 1),
    geometry: currentGeometry(),
    mapping: {
      force: $("force-column").value,
      extension: $("extension-column").value,
      forceUnit: $("force-unit").value,
      extensionUnit: $("extension-unit").value,
    },
    source: staged.source,
    points,
    fit,
  };
  specimens.push(item);
  generatedName = true;
  $("specimen-name").value = defaultName(specimens.length + 1);
  active = item.id;
  render();
  message(
    () =>
      t(
        `Hasil ${displayName(item)} sudah tersedia. Periksa rentang regresi.`,
        `${displayName(item)} is ready. Check the fit range.`,
      ),
    true,
  );
}
function getActive() {
  return specimens.find((s) => s.id === active);
}
function updateFit() {
  try {
    const item = getActive();
    if (!item) return;
    item.fit = Tensile.regression(
      item.points,
      $("fit-start").value,
      $("fit-end").value,
    );
    item.manual = true;
    render();
    message(
      () =>
        t(
          "Regresi modulus diperbarui.",
          "The modulus estimate now uses the selected range.",
        ),
      true,
    );
  } catch (error) {
    const item = getActive();
    item.fit = null;
    item.manual = false;
    const range = [$("fit-start").value, $("fit-end").value];
    render();
    $("fit-start").value = range[0];
    $("fit-end").value = range[1];
    message(() => localizedError(error.message));
  }
}
function chartSvg(items, selected) {
  const points = items.flatMap((item) => item.points);
  const maxX = points.reduce((m, p) => Math.max(m, p.strainPercent), 0) || 1,
    maxY = points.reduce((m, p) => Math.max(m, p.stress), 0) || 1;
  const colors = ["#26754e", "#994b22", "#345d92", "#77549a", "#9a423a"];
  const x = (v) => 75 + (v / maxX) * 530,
    y = (v) => 300 - (v / maxY) * 245;
  const extra = Math.floor((items.length - 1) / 4) * 16;
  let svg = `<svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${360 + extra}" role="img" aria-label="${t("Kurva tegangan teknik terhadap regangan teknik dalam persen.", "Engineering stress versus engineering strain in percent.")}">`;
  svg += `<g transform="translate(0 ${extra})">`;
  for (let i = 0; i <= 4; i += 1) {
    svg += `<line x1="75" y1="${y((maxY * i) / 4)}" x2="605" y2="${y((maxY * i) / 4)}" stroke="#dce4d8"/><text x="65" y="${y((maxY * i) / 4) + 4}" text-anchor="end" font-size="11" fill="#516654">${fmt((maxY * i) / 4)}</text><text x="${x((maxX * i) / 4)}" y="322" text-anchor="middle" font-size="11" fill="#516654">${fmt((maxX * i) / 4)}</text>`;
  }
  svg += `<text x="75" y="${22 - extra}" font-size="12" fill="#24352f">${t("Tegangan teknik", "Engineering stress")} / MPa</text><text x="605" y="349" text-anchor="end" font-size="12" fill="#24352f">${t("Regangan teknik", "Engineering strain")} / %</text>`;
  items.forEach((item, i) => {
    const color = colors[i % colors.length];
    svg += `<polyline points="${item.points.map((p) => `${x(p.strainPercent)},${y(p.stress)}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2.5"/>`;
    if (item === selected && item.fit) {
      const a = item.points[item.fit.start],
        b = item.points[item.fit.end];
      svg += `<line class="fit" stroke="#aa492b" stroke-width="2" stroke-dasharray="5 3" x1="${x(a.strainPercent)}" y1="${y(item.fit.slope * a.strain + item.fit.intercept)}" x2="${x(b.strainPercent)}" y2="${y(item.fit.slope * b.strain + item.fit.intercept)}"/>`;
    }
    svg += `<text x="${35 + (i % 4) * 150}" y="${42 - extra + Math.floor(i / 4) * 16}" font-size="10" fill="${color}">${i + 1}. ${item.source === "Synthetic example" ? "[S] " : ""}${esc(displayName(item).slice(0, 15))}</text>`;
  });
  return `${svg}</g></svg>`;
}
function gpa(s) {
  return s.fit ? s.fit.slope / 1000 : null;
}
function render() {
  const item = getActive();
  $("remove").disabled = !item;
  $("comparison").innerHTML = "";
  $("stats").innerHTML = "";
  enableExports(Boolean(item));
  for (const id of ["comparison", "results"])
    $(id).closest(".scroll").hidden = !item;
  if (!item) {
    $("source").textContent = t("BELUM ADA DATA", "NO DATA");
    $("chart").className = "empty";
    $("chart").textContent = t(
      "Impor data atau gunakan contoh sintetis untuk mulai.",
      "Import your data or try the synthetic example.",
    );
    ["uts", "modulus", "r2"].forEach((id) => ($(id).textContent = "—"));
    $("count").textContent = "0";
    $("fit-controls").hidden = true;
    $("results").innerHTML = "";
    return;
  }
  const summary = Tensile.specimenSummary(item.points, item.fit);
  $("source").textContent =
    item.source === "Synthetic example"
      ? t("CONTOH SINTETIS", "SYNTHETIC EXAMPLE")
      : t("INPUT PENGGUNA", "TEST DATA");
  $("uts").textContent = fmt(summary.utsMPa);
  $("modulus").textContent = fmt(gpa(item));
  $("r2").textContent = fmt(summary.r2);
  $("count").textContent = summary.points;
  $("chart").className = "";
  $("chart").innerHTML = chartSvg(specimens, item);
  $("fit-controls").hidden = false;
  $("fit-start").max = item.points.length - 2;
  $("fit-end").max = item.points.length - 1;
  $("fit-start").value = item.fit?.start ?? 0;
  $("fit-end").value = item.fit?.end ?? item.points.length - 1;
  const f = item.fit;
  $("fit-note").textContent =
    displayName(item) +
    " · A₀ = " +
    fmt(Number(item.geometry.area)) +
    " " +
    item.geometry.areaUnit.replace("2", "²") +
    " · L₀ = " +
    fmt(Number(item.geometry.length)) +
    " " +
    item.geometry.lengthUnit +
    t(" · Puncak di titik ", " · Peak at point ") +
    summary.utsIndex +
    ". " +
    (f
      ? (item.manual
          ? t("Rentang pilihan", "Selected range")
          : t(
              "Estimasi awal, periksa rentang elastis",
              "Preliminary fit. Check the elastic range",
            )) +
        " " +
        f.start +
        "–" +
        f.end +
        ", n = " +
        f.n +
        t(", intersep = ", ", intercept = ") +
        fmt(Math.abs(f.intercept) < 1e-10 ? 0 : f.intercept) +
        " MPa. " +
        (f.n === 2
          ? t(
              "Dua titik selalu membentuk garis. Tambahkan titik untuk menilai linearitas. ",
              "Two points always form a line. Include more points to assess linearity. ",
            )
          : "") +
        (item.points.slice(f.start, f.end + 1).some((p) => p.strain > 0.0025)
          ? t(
              "Regangan melebihi 0,25%. Model ini memakai geometri awal.",
              "Strain exceeds 0.25%. This model uses the original dimensions.",
            )
          : "")
      : t(
          "Regresi belum valid. Pilih rentang dengan kenaikan tegangan dan variasi regangan.",
          "No valid fit yet. Choose a range where stress increases and strain varies.",
        ));
  $("results").innerHTML = item.points
    .map(
      (p, i) =>
        `<tr><td>${i}</td><td>${fmt(p.force)}</td><td>${fmt(p.extension)}</td><td>${fmt(p.stress)}</td><td>${fmt(p.strainPercent)}</td></tr>`,
    )
    .join("");
  $("comparison").innerHTML = specimens
    .map((s, i) => {
      const q = Tensile.specimenSummary(s.points, s.fit);
      return `<tr class="${s.id === active ? "active-row" : ""}"><td>${i + 1}. ${esc(displayName(s))}${s.source === "Synthetic example" ? " [S]" : ""}</td><td>${q.points}</td><td>${fmt(q.utsMPa)}</td><td>${fmt(gpa(s))}</td><td>${fmt(q.r2)}</td><td><button class="secondary tiny" data-open="${s.id}">${t("Buka", "Open")}</button></td></tr>`;
    })
    .join("");
  const measured = specimens.filter((s) => s.source !== "Synthetic example");
  const group = measured.length ? measured : specimens;
  const uts = Tensile.sampleStats(
      group.map((s) => Tensile.specimenSummary(s.points, s.fit).utsMPa),
    ),
    e = Tensile.sampleStats(group.map(gpa));
  $("stats").innerHTML =
    `<tr><td>${t("Rata-rata", "Mean")} ± SD ${measured.length ? "(input)" : "[S]"}</td><td>n=${uts.n}, E=${e.n}</td><td>${fmt(uts.mean)} ± ${fmt(uts.sampleSd)}</td><td>${fmt(e.mean)} ± ${fmt(e.sampleSd !== null && e.sampleSd < Math.abs(e.mean) * Number.EPSILON * 4 ? 0 : e.sampleSd)}</td><td colspan="2">—</td></tr>`;
}
function download(name, blob) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportPng() {
  const svg = document.querySelector("#chart svg");
  if (!svg) return;
  const filename = slug(getActive().name);
  const data = new XMLSerializer().serializeToString(svg),
    img = new Image(),
    url = URL.createObjectURL(new Blob([data], { type: "image/svg+xml" }));
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = svg.viewBox.baseVal.height * 2;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fffef9";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => download(`${filename}-stress-strain.png`, blob),
      "image/png",
    );
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    message(() => t("Gagal membuat PNG.", "Could not create the PNG."));
  };
  img.src = url;
}
function sheetRows(rows) {
  if (language === "en") return XLSX.utils.json_to_sheet(rows);
  const keys = {
    Specimen: "Spesimen",
    Source: "Sumber",
    Points: "Jumlah_titik",
    UTS_engineering_MPa: "UTS_MPa",
    Modulus_GPa: "Modulus_GPa",
    Fit_start: "Indeks_awal",
    Fit_end: "Indeks_akhir",
    Fit: "Regresi",
    Intercept_MPa: "Intersep_MPa",
    Peak_index: "Indeks_puncak",
    area: "Luas_awal",
    areaUnit: "Satuan_luas",
    length: "Panjang_ukur_awal",
    lengthUnit: "Satuan_panjang",
    force: "Kolom_gaya",
    extension: "Kolom_pertambahan_panjang",
    forceUnit: "Satuan_gaya",
    extensionUnit: "Satuan_pertambahan_panjang",
    index: "Indeks",
    force_N: "Gaya_N",
    extension_mm: "Pertambahan_panjang_mm",
    engineering_stress_MPa: "Tegangan_teknik_MPa",
    engineering_strain: "Regangan_teknik",
    engineering_strain_percent: "Regangan_teknik_persen",
  };
  return XLSX.utils.json_to_sheet(
    rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [keys[key] || key, value]),
      ),
    ),
  );
}
function exportXlsx() {
  try {
    if (!window.XLSX) throw Error("Pembuat XLSX belum tersedia.");
    const book = XLSX.utils.book_new();
    const summaries = specimens.map((s) => {
      const q = Tensile.specimenSummary(s.points, s.fit);
      return {
        Specimen: displayName(s),
        Source:
          s.source === "Synthetic example"
            ? t("Contoh sintetis", "Synthetic example")
            : s.source === "Pasted CSV"
              ? t("Data tempel", "Pasted data")
              : s.source,
        Points: q.points,
        UTS_engineering_MPa: q.utsMPa,
        Modulus_GPa: gpa(s),
        R2: q.r2,
        Fit_start: s.fit?.start,
        Fit_end: s.fit?.end,
        Fit: s.fit
          ? s.manual
            ? "Manual"
            : t("Estimasi awal", "Preliminary")
          : t("Tidak tersedia", "Unavailable"),
        Intercept_MPa: s.fit?.intercept,
        Peak_index: q.utsIndex,
        ...s.geometry,
        ...s.mapping,
      };
    });
    XLSX.utils.book_append_sheet(
      book,
      sheetRows(summaries),
      t("Ringkasan", "Summary"),
    );
    specimens.forEach((s, index) =>
      XLSX.utils.book_append_sheet(
        book,
        sheetRows(
          s.points.map((p, i) => ({
            index: i,
            force_N: p.force,
            extension_mm: p.extension,
            engineering_stress_MPa: p.stress,
            engineering_strain: p.strain,
            engineering_strain_percent: p.strainPercent,
          })),
        ),
        defaultName(index + 1),
      ),
    );
    XLSX.writeFile(book, "tensile-desk-results.xlsx");
  } catch (error) {
    message(() => localizedError(error.message));
  }
}
function project() {
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    specimens,
    active,
  };
}
function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(project()));
    message(
      () =>
        t("Proyek disimpan di browser ini.", "Project saved in this browser."),
      true,
    );
  } catch {
    message(() =>
      t(
        "Penyimpanan gagal. Unduh cadangan JSON.",
        "Could not save the project. Download a JSON backup instead.",
      ),
    );
  }
}
function restoreProject(value) {
  const invalid = () => {
    throw Error("Berkas proyek tidak valid. Periksa format dan data.");
  };
  if (
    value?.schemaVersion !== 2 ||
    !Array.isArray(value.specimens) ||
    value.specimens.length > 20
  )
    invalid();
  const seen = new Set();
  const next = value.specimens.map((s) => {
    if (
      !s ||
      typeof s.id !== "string" ||
      !/^[a-z0-9.-]{1,100}$/i.test(s.id) ||
      seen.has(s.id) ||
      !Array.isArray(s.points) ||
      s.points.length < 2 ||
      s.points.length > 5000
    )
      invalid();
    seen.add(s.id);
    const str = (x, max = 256) => {
      if (typeof x !== "string" || !x.trim() || x.length > max) invalid();
      return x;
    };
    const { area, areaUnit, length, lengthUnit } = s.geometry;
    const geometry = {
      area: String(area),
      areaUnit: str(areaUnit),
      length: String(length),
      lengthUnit: str(lengthUnit),
    };
    const m = s.mapping;
    const mapping = {
      force: str(m.force),
      extension: str(m.extension),
      forceUnit: str(m.forceUnit),
      extensionUnit: str(m.extensionUnit),
    };
    if (
      mapping.force === mapping.extension ||
      !Object.hasOwn(Tensile.UNITS.force, mapping.forceUnit) ||
      !Object.hasOwn(Tensile.UNITS.length, mapping.extensionUnit)
    )
      invalid();
    const points = Tensile.analyseRecords(
      s.points.map(({ force, extension }, i) => ({
        force,
        extension,
        sourceIndex: i + 1,
      })),
      geometry,
    );
    let fit = null;
    if (s.fit) {
      try {
        fit = Tensile.regression(points, s.fit.start, s.fit.end);
      } catch {
        /* Legacy range may be invalid. */
      }
    }
    return {
      id: s.id,
      name: str(s.name, 80),
      source: str(s.source, 512),
      points,
      fit,
      geometry,
      mapping,
      manual: s.manual === true,
    };
  });
  if (
    specimens.length &&
    !confirm(
      t(
        "Ganti proyek yang sedang dibuka dengan isi cadangan?",
        "Replace the open project with this backup?",
      ),
    )
  )
    return;
  specimens = next;
  active = seen.has(value.active) ? value.active : next[0]?.id || null;
  resetDraft();
  render();
  message(
    () =>
      t(
        `${next.length} spesimen dipulihkan. Hasil dihitung ulang dari data awal.`,
        `Restored ${next.length} specimen${next.length === 1 ? "" : "s"}. Results were recalculated from the original measurements.`,
      ),
    true,
  );
}
function resetDraft() {
  invalidate();
  draftSource = "Pasted CSV";
  $("data").value = "";
  $("file").value = "";
  generatedName = true;
  $("specimen-name").value = defaultName(specimens.length + 1);
  $("force-unit").value = "N";
  $("extension-unit").value = "mm";
}
invalidate();

$("sample").insertAdjacentHTML(
  "afterend",
  '<button type="button" id="fresh" class="secondary">Input baru</button>',
);
$("fresh").onclick = () => {
  resetDraft();
  $("specimen-name").focus();
};
$("fit-note").setAttribute("role", "status");
$("fit-note").insertAdjacentHTML(
  "beforebegin",
  '<button id="refit" class="secondary" type="button">Terapkan rentang</button>',
);
$("refit").onclick = updateFit;
for (const id of ["fit-start", "fit-end"]) {
  $(id).oninput = () => {
    enableExports(false);
    $("fit-note").textContent = t(
      "Rentang berubah. Terapkan rentang untuk memperbarui hasil dan mengaktifkan ekspor.",
      "Apply the new range to update the results and enable exports.",
    );
  };
  $(id).onkeydown = (e) => {
    if (e.key === "Enter") updateFit();
  };
}
$("prepare").onclick = prepareText;
$("file").onchange = (event) => readFile(event.target.files[0]);
$("analyse").onclick = () => {
  try {
    makeSpecimen();
  } catch (error) {
    message(() => localizedError(error.message));
  }
};

$("sample").onclick = () => {
  resetDraft();
  draftSource = "Synthetic example";
  $("specimen-name").value = `Synthetic steel-like ${specimens.length + 1}`;
  $("area").value = 10;
  $("length").value = 50;
  $("area-unit").value = "mm2";
  $("length-unit").value = "mm";
  $("data").value =
    "force_N,extension_mm\n0,0\n400,0.01\n800,0.02\n1200,0.03\n1600,0.04\n2000,0.05\n2400,0.06\n2600,0.10\n2800,0.25\n3000,0.55\n2900,0.80";
  prepareText();
  staged.source = "Synthetic example";
  try {
    makeSpecimen();
  } catch (error) {
    message(() => localizedError(error.message));
  }
};
$("comparison").onclick = (event) => {
  const id = event.target.dataset.open;
  if (id) {
    active = id;
    render();
    $("source").scrollIntoView({ block: "center" });
  }
};
$("remove").onclick = () => {
  if (!confirm(t("Hapus spesimen aktif?", "Remove the active specimen?")))
    return;
  specimens = specimens.filter((s) => s.id !== active);
  active = specimens[0]?.id || null;
  render();
  message(
    () =>
      t(
        "Spesimen aktif dihapus dari proyek lokal.",
        "The active specimen was removed from this project.",
      ),
    true,
  );
};
$("png").onclick = exportPng;
$("xlsx").onclick = exportXlsx;
$("print").onclick = () => window.print();
$("save").onclick = saveLocal;
$("download-project").onclick = () =>
  download(
    "tensile-desk-project.json",
    new Blob([JSON.stringify(project(), null, 2)], {
      type: "application/json",
    }),
  );
$("restore").onchange = async (event) => {
  try {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    if (file.size > 50000000) throw Error("Cadangan melebihi 50 MB.");
    restoreProject(JSON.parse(await file.text()));
  } catch (error) {
    message(() => localizedError(error.message));
  }
};
$("clear-project").onclick = () => {
  if (
    !confirm(
      t(
        "Kosongkan proyek dan hapus salinan browser?",
        "Clear this project and delete its saved copy from this browser?",
      ),
    )
  )
    return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    message(() =>
      t(
        "Tidak dapat menghapus simpanan browser.",
        "Could not delete the saved copy from this browser.",
      ),
    );
    return;
  }
  resetDraft();
  specimens = [];
  active = null;
  render();
  message(
    () =>
      t("Penyimpanan lokal dikosongkan.", "Project and browser copy cleared."),
    true,
  );
};
let generatedName = true;
$("specimen-name").oninput = () => {
  generatedName = false;
};
function setLanguage(code, save = false) {
  const draft = [$("fit-start").value, $("fit-end").value];
  const pending = !!getActive() && $("xlsx").disabled;
  language = code;
  nf = new Intl.NumberFormat(t("id-ID", "en-US"), {
    maximumSignificantDigits: 6,
  });
  localize();
  if (generatedName)
    $("specimen-name").value = defaultName(specimens.length + 1);
  $("refit").textContent = t("Terapkan rentang", "Apply range");
  $("fresh").textContent = t("Input baru", "New input");
  $("notice").textContent = noticeText?.() || "";
  if (save) {
    try {
      localStorage.setItem(preference, code);
    } catch {}
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", code);
      history.replaceState(null, "", url);
    } catch {}
    render();
    if (getActive()) {
      $("fit-start").value = draft[0];
      $("fit-end").value = draft[1];
      if (pending) $("fit-start").oninput();
    }
  }
}
for (const code of ["id", "en"])
  $("lang-" + code).onclick = () => setLanguage(code, true);
setLanguage(language);
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) restoreProject(saved);
  else render();
} catch {
  render();
  message(() =>
    t(
      "Proyek lokal tidak dapat dibuka. Periksa izin penyimpanan atau cadangan JSON.",
      "Could not open the saved project. Check browser storage permissions or restore a JSON backup.",
    ),
  );
}
