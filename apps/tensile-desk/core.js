/* Tensile Desk calculation layer. Browser + Node; no DOM or network access. */
(function (root) {
  'use strict';
  const UNITS = {
    force: { N: 1, kN: 1000, lbf: 4.4482216152605 },
    length: { mm: 1, cm: 10, m: 1000, in: 25.4 },
    area: { mm2: 1, cm2: 100, m2: 1000000, in2: 645.16 }
  };
  const MAX_POINTS = 5000;

  function finite(value, label) {
    if (typeof value === 'string') {
      const s = value.trim();
      // One decimal mark, no grouping separators. Reject JS hex, blanks and booleans.
      if (/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
        value = Number(s.replace(',', '.'));
        if (value === 0 && /[1-9]/.test(s.split(/[eE]/)[0])) throw Error(label + ' terlalu kecil.');
      }
    }
    if (!Number.isFinite(value)) throw Error(label + ' harus berupa angka tanpa pemisah ribuan.');
    return value;
  }

  function checked(n) {
    if (!Number.isFinite(n)) throw Error('Hasil di luar rentang numerik. Periksa data dan satuan.');
    return n;
  }

  function toBase(value, group, unit, label) {
    if (typeof unit !== 'string' || !Object.hasOwn(UNITS[group], unit)) {
      throw Error('Satuan ' + group + ' tidak didukung: ' + unit + '.');
    }
    return checked(finite(value, label) * UNITS[group][unit]);
  }

  function validateHeaders(headers) {
    if (!Array.isArray(headers) || headers.length < 2 || headers.length > 256) {
      throw Error('Sediakan 2–256 kolom, termasuk gaya dan pertambahan panjang.');
    }
    const keys = headers.map(h => String(h).trim().toLowerCase());
    if (new Set(keys).size !== headers.length) throw Error('Header kolom harus unik.');
  }

  function detectDelimiter(source) {
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let quoted = false;
    for (const c of source) {
      if (c === '"') quoted = !quoted;
      if (quoted) continue;
      if (c === '\n' || c === '\r') break;
      if (Object.hasOwn(counts, c)) counts[c]++;
    }
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  }

  function parseDelimited(text) {
    const source = String(text || '').replace(/^\uFEFF/, '').replace(/^(?:[ \t]*\r?\n)+/, '');
    if (!source.trim()) throw Error('Berkas atau data tempel kosong.');
    if (source.length > 5000000) throw Error('Teks melebihi 5 juta karakter.');
    const delimiter = detectDelimiter(source);
    const rows = [];
    let row = [], cell = '', quoted = false, closed = false;
    function finishCell() {
      row.push(cell.trim());
      if (row.length > 256) throw Error('Maksimal 256 kolom.');
      cell = '';
      closed = false;
    }
    function finishRow() {
      finishCell();
      if (row.length > 1 || row[0]) {
        if (rows.length && row.length !== rows[0].length) {
          throw Error('Baris ' + (rows.length + 1) + ': jumlah kolom berbeda dari header. Periksa pemisah dan desimal.');
        }
        rows.push(row);
        if (rows.length > MAX_POINTS + 1) throw Error('Maksimal 5.000 titik data.');
      }
      row = [];
    }
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (source[i + 1] === '"') { cell += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (c === delimiter) finishCell();
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && source[i + 1] === '\n') i++;
        finishRow();
      } else if (c === '"' && !closed && !cell.trim()) quoted = true;
      else if (c === '"' || (closed && c.trim())) throw Error('Tanda kutip CSV tidak valid pada baris ' + (rows.length + 1) + '.');
      else cell += c;
    }
    if (quoted) throw Error('CSV memiliki tanda kutip yang belum ditutup.');
    finishRow();
    if (rows.length < 2) throw Error('Sediakan satu header dan setidaknya satu baris pengukuran.');
    const headers = rows.shift().map((h, i) => h || 'kolom_' + (i + 1));
    validateHeaders(headers);
    return { headers, rows };
  }

  function validateCount(rows) {
    if (!Array.isArray(rows) || !rows.length || rows.length > MAX_POINTS) throw Error('Masukkan 1–5.000 titik data.');
  }

  function mappedRecords(headers, rows, mapping, units) {
    validateHeaders(headers);
    const fi = headers.indexOf(mapping.force), ei = headers.indexOf(mapping.extension);
    if (fi < 0 || ei < 0 || fi === ei) throw Error('Pilih kolom gaya dan pertambahan panjang yang berbeda.');
    validateCount(rows);
    return rows.map((row, index) => {
      const label = 'Baris ' + (index + 2);
      if (!Array.isArray(row) || row.length !== headers.length) throw Error(label + ': jumlah kolom berbeda dari header.');
      const force = toBase(row[fi], 'force', units.force, label + ', gaya');
      const extension = toBase(row[ei], 'length', units.extension, label + ', pertambahan panjang');
      if (force < 0 || extension < 0) throw Error(label + ': nilai negatif tidak didukung.');
      return { force, extension, sourceIndex: index + 1 };
    });
  }

  function analyseRecords(records, geometry) {
    const area = toBase(geometry.area, 'area', geometry.areaUnit, 'Luas awal');
    const length = toBase(geometry.length, 'length', geometry.lengthUnit, 'Panjang ukur awal');
    if (area <= 0 || length <= 0) throw Error('Luas dan panjang ukur awal harus lebih besar dari nol.');
    validateCount(records);
    return records.map((record, index) => {
      const label = 'Titik ' + (index + 1);
      const force = finite(record.force, label + ', gaya');
      const extension = finite(record.extension, label + ', pertambahan panjang');
      if (force < 0 || extension < 0) throw Error(label + ': nilai negatif tidak didukung.');
      const stress = checked(force / area), strain = checked(extension / length);
      if ((force && !stress) || (extension && !strain)) throw Error(label + ': hasil terlalu kecil.');
      return { ...record, force, extension, stress, strain, strainPercent: checked(strain * 100) };
    });
  }

  function regression(points, start, end) {
    validateCount(points);
    start = finite(start, 'Indeks awal');
    end = finite(end, 'Indeks akhir');
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end >= points.length || end <= start) {
      throw Error('Pilih dua indeks bulat yang valid, dengan indeks akhir lebih besar dari indeks awal.');
    }
    const subset = points.slice(start, end + 1);
    const n = subset.length;
    const xs = subset.map(p => finite(p.strain, 'Regangan'));
    const ys = subset.map(p => finite(p.stress, 'Tegangan'));
    // Offset before averaging to preserve resolution for closely spaced measurements.
    const center = v => {
      const delta = v.map(x => x - v[0]);
      const mean = checked(delta.reduce((sum, x) => sum + x, 0) / n);
      return { mean: checked(v[0] + mean), vec: delta.map(x => x - mean) };
    };
    const x = center(xs), y = center(ys);
    const dot = (a, b) => checked(a.reduce((s, v, i) => s + v * b[i], 0));
    const sxx = dot(x.vec, x.vec), sst = dot(y.vec, y.vec);
    if (!sxx) throw Error('Regangan tidak bervariasi. Pilih rentang lain.');
    if (!sst) throw Error('Tegangan konstan. R² tidak terdefinisi. Pilih rentang lain.');
    const slope = checked(dot(x.vec, y.vec) / sxx);
    if (slope <= 0) throw Error('Kemiringan tidak positif. Pilih bagian elastis yang meningkat.');
    const intercept = checked(y.mean - slope * x.mean);
    const residuals = y.vec.map((v, i) => v - slope * x.vec[i]);
    const r2 = Math.max(0, checked(1 - dot(residuals, residuals) / sst));
    return { start, end, n, slope, intercept, r2 };
  }

  function specimenSummary(points, fit) {
    validateCount(points);
    const uts = points.reduce((best, p) => p.stress > best.stress ? p : best);
    return {
      points: points.length, utsMPa: uts.stress, utsIndex: points.indexOf(uts),
      maxStrainPercent: Math.max(...points.map(p => p.strainPercent)),
      modulusMPa: fit ? fit.slope : null, r2: fit ? fit.r2 : null
    };
  }

  function sampleStats(values) {
    const clean = values.filter(Number.isFinite);
    const n = clean.length;
    if (!n) return { n, mean: null, sampleSd: null };
    const mean = checked(clean.reduce((s, v, i) => s + (v - s) / (i + 1), 0));
    const sampleSd = n < 2 ? null : checked(Math.hypot(...clean.map(v => v - mean)) / Math.sqrt(n - 1));
    return { n, mean, sampleSd };
  }

  function analyse(csv, area, length) {
    const parsed = parseDelimited(csv);
    return analyseRecords(mappedRecords(parsed.headers, parsed.rows,
      { force: 'force_N', extension: 'extension_mm' }, { force: 'N', extension: 'mm' }),
      { area, areaUnit: 'mm2', length, lengthUnit: 'mm' });
  }

  const api = { UNITS, parseDelimited, mappedRecords, analyseRecords, regression, specimenSummary, sampleStats, analyse };
  if (typeof module === 'object') module.exports = api;
  else root.Tensile = api;
})(globalThis);
