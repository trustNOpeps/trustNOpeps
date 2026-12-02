'use strict';
const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('id-ID', { maximumSignificantDigits: 6 });
const KEY = 'tensile-desk-project-v2';
let staged = null, specimens = [], active = null;
const fmt = n => Number.isFinite(n) ? nf.format(n) : '—';
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
function message(text, good = false) { $('notice').textContent = text; $('notice').className = `status${good ? ' ok' : ''}`; }
function slug(value) { return String(value || 'tensile-desk').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tensile-desk'; }
function currentGeometry() { return { area: $('area').value, areaUnit: $('area-unit').value, length: $('length').value, lengthUnit: $('length-unit').value }; }
function enableExports(on) { ['png','xlsx','print'].forEach(id => $(id).disabled = !on); }
function suggest(headers, words) { return headers.find(h => words.some(word => h.toLowerCase().includes(word))) || headers[0]; }
function options(headers) { return headers.map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join(''); }
function stage(headers, rows, source) {
  staged = { headers, rows, source }; $('force-column').innerHTML = options(headers); $('extension-column').innerHTML = options(headers);
  $('force-column').value = suggest(headers, ['force','load','gaya','newton']); $('extension-column').value = suggest(headers, ['extension','elongation','travel','displacement','delta','pertambahan']);
  if ($('force-column').value === $('extension-column').value && headers.length > 1) $('extension-column').selectedIndex = 1;
  $('mapping').hidden = false; message(`${rows.length} baris siap. Konfirmasikan mapping dan satuan secara eksplisit.`, true);
}
function prepareText() { try { const parsed = Tensile.parseDelimited($('data').value); stage(parsed.headers, parsed.rows, 'Pasted CSV'); } catch (error) { message(error.message); } }
async function readFile(file) {
  try {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      if (!window.XLSX) throw Error('Pembaca XLSX belum tersedia; muat ulang halaman lalu coba lagi.');
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' }); const sheet = book.Sheets[book.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }); if (data.length < 2) throw Error('Lembar Excel membutuhkan header dan setidaknya satu baris data.');
      const headers = data.shift().map((v, i) => String(v || `kolom_${i + 1}`)); stage(headers, data.map(row => row.map(v => String(v))), file.name);
    } else { $('data').value = await file.text(); prepareText(); }
  } catch (error) { message(error.message); }
}
function readMapping() {
  if (!staged) { prepareText(); if (!staged) throw Error('Baca data dahulu.'); }
  return Tensile.mappedRecords(staged.headers, staged.rows, { force: $('force-column').value, extension: $('extension-column').value }, { force: $('force-unit').value, extension: $('extension-unit').value });
}
function makeSpecimen() {
  const points = Tensile.analyseRecords(readMapping(), currentGeometry());
  const end = Math.min(Math.max(1, Math.ceil(points.length * .25)), points.length - 1); const fit = Tensile.regression(points, 0, end);
  const item = { id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, name: $('specimen-name').value.trim() || `Specimen ${specimens.length + 1}`, geometry: currentGeometry(), mapping: { force: $('force-column').value, extension: $('extension-column').value, forceUnit: $('force-unit').value, extensionUnit: $('extension-unit').value }, source: staged.source, points, fit };
  const existing = specimens.findIndex(s => s.id === active); if (existing >= 0) specimens[existing] = item; else specimens.push(item); active = item.id; render(); message(`Analisis ${item.name} selesai. Rentang regresi awal dapat diubah.`, true);
}
function getActive() { return specimens.find(s => s.id === active); }
function updateFit() { try { const item = getActive(); if (!item) return; item.fit = Tensile.regression(item.points, $('fit-start').value, $('fit-end').value); render(); message('Regresi modulus diperbarui.', true); } catch (error) { message(error.message); } }
function chartSvg(items, selected) {
  const points = items.flatMap(item => item.points); const maxX = Math.max(...points.map(p => p.strainPercent), 1), maxY = Math.max(...points.map(p => p.stress), 1); const colors = ['#26754e','#b76635','#345d92','#77549a','#9a423a']; const x = v => 75 + (v / maxX) * 530, y = v => 300 - (v / maxY) * 245;
  let svg = `<svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="Kurva engineering stress terhadap engineering strain dalam persen.">`;
  for (let i = 0; i <= 4; i += 1) { svg += `<line x1="75" y1="${y(maxY * i / 4)}" x2="605" y2="${y(maxY * i / 4)}" stroke="#dce4d8"/><text x="65" y="${y(maxY * i / 4) + 4}" text-anchor="end" font-size="11" fill="#516654">${fmt(maxY * i / 4)}</text><text x="${x(maxX * i / 4)}" y="322" text-anchor="middle" font-size="11" fill="#516654">${fmt(maxX * i / 4)}</text>`; }
  svg += `<text x="75" y="22" font-size="12" fill="#24352f">Engineering stress / MPa</text><text x="605" y="349" text-anchor="end" font-size="12" fill="#24352f">Engineering strain / %</text>`;
  items.forEach((item, i) => { const color = colors[i % colors.length]; svg += `<polyline points="${item.points.map(p => `${x(p.strainPercent)},${y(p.stress)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/>`; if (item === selected && item.fit) { const a = item.points[item.fit.start], b = item.points[item.fit.end]; svg += `<line class="fit" x1="${x(a.strainPercent)}" y1="${y(item.fit.slope * a.strain + item.fit.intercept)}" x2="${x(b.strainPercent)}" y2="${y(item.fit.slope * b.strain + item.fit.intercept)}"/>`; } svg += `<text x="${80 + i * 130}" y="42" font-size="10" fill="${color}">● ${esc(item.name).slice(0, 18)}</text>`; }); return `${svg}</svg>`;
}
function render() {
  const item = getActive(); $('remove').disabled = !item; $('comparison').innerHTML = ''; $('stats').innerHTML = ''; enableExports(Boolean(item));
  if (!item) { $('source').textContent = 'BELUM ADA DATA'; $('chart').className = 'empty'; $('chart').textContent = 'Impor data atau gunakan contoh sintetis untuk mulai.'; ['uts','modulus','r2'].forEach(id => $(id).textContent = '—'); $('count').textContent = '0'; $('fit-controls').hidden = true; $('results').innerHTML = ''; return; }
  const summary = Tensile.specimenSummary(item.points, item.fit); $('source').textContent = item.source === 'Synthetic example' ? 'CONTOH SINTETIS' : 'INPUT PENGGUNA'; $('uts').textContent = fmt(summary.utsMPa); $('modulus').textContent = fmt(summary.modulusMPa / 1000); $('r2').textContent = fmt(summary.r2); $('count').textContent = summary.points; $('chart').className = ''; $('chart').innerHTML = chartSvg(specimens, item);
  $('fit-controls').hidden = false; $('fit-start').max = item.points.length - 2; $('fit-end').max = item.points.length - 1; $('fit-start').value = item.fit.start; $('fit-end').value = item.fit.end; $('fit-note').textContent = `Titik ${item.fit.start}–${item.fit.end}; n = ${item.fit.n}; E = ${fmt(item.fit.slope / 1000)} GPa; intercept = ${fmt(item.fit.intercept)} MPa. Periksa linearitas, metode pengukuran strain, dan kecukupan titik.`;
  $('results').innerHTML = item.points.map((p, i) => `<tr><td>${i}</td><td>${fmt(p.force)}</td><td>${fmt(p.extension)}</td><td>${fmt(p.stress)}</td><td>${fmt(p.strainPercent)}</td></tr>`).join('');
  $('comparison').innerHTML = specimens.map(s => { const q = Tensile.specimenSummary(s.points, s.fit); return `<tr class="${s.id === active ? 'active-row' : ''}"><td>${esc(s.name)}</td><td>${q.points}</td><td>${fmt(q.utsMPa)}</td><td>${fmt(q.modulusMPa / 1000)}</td><td>${fmt(q.r2)}</td><td><button class="secondary tiny" data-open="${s.id}">Buka</button></td></tr>`; }).join('');
  const uts = Tensile.sampleStats(specimens.map(s => Tensile.specimenSummary(s.points, s.fit).utsMPa)), e = Tensile.sampleStats(specimens.map(s => Tensile.specimenSummary(s.points, s.fit).modulusMPa / 1000)); $('stats').innerHTML = `<tr><th>Mean ± sample SD</th><th>n=${uts.n}</th><th>${fmt(uts.mean)} ± ${fmt(uts.sampleSd)}</th><th>${fmt(e.mean)} ± ${fmt(e.sampleSd)}</th><th colspan="2">—</th></tr>`;
}
function download(name, blob) { const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function exportPng() { const svg = $('chart svg'); if (!svg) return; const data = new XMLSerializer().serializeToString(svg), img = new Image(), url = URL.createObjectURL(new Blob([data], { type:'image/svg+xml' })); img.onload = () => { const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720; const context = canvas.getContext('2d'); context.fillStyle = '#fffef9'; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(img,0,0,canvas.width,canvas.height); canvas.toBlob(blob => download(`${slug(getActive().name)}-stress-strain.png`, blob), 'image/png'); URL.revokeObjectURL(url); }; img.src = url; }
function exportXlsx() { try { if (!window.XLSX) throw Error('Pembuat XLSX belum tersedia.'); const book = XLSX.utils.book_new(); const summaries = specimens.map(s => { const q = Tensile.specimenSummary(s.points, s.fit); return { Specimen:s.name, Source:s.source, Points:q.points, UTS_engineering_MPa:q.utsMPa, Modulus_GPa:q.modulusMPa/1000, R2:q.r2, Fit_start:s.fit.start, Fit_end:s.fit.end }; }); XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(summaries), 'Summary'); specimens.forEach((s, index) => XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(s.points.map((p,i) => ({ index:i, force_N:p.force, extension_mm:p.extension, engineering_stress_MPa:p.stress, engineering_strain:p.strain, engineering_strain_percent:p.strainPercent }))), `Specimen ${index+1}`)); XLSX.writeFile(book, 'tensile-desk-results.xlsx'); } catch (error) { message(error.message); } }
function project() { return { schemaVersion: 2, exportedAt: new Date().toISOString(), specimens, active }; }
function saveLocal() { localStorage.setItem(KEY, JSON.stringify(project())); message('Proyek disimpan di browser ini.', true); }
function restoreProject(value) { if (!value || value.schemaVersion !== 2 || !Array.isArray(value.specimens)) throw Error('Berkas proyek Tensile Desk tidak valid.'); specimens = value.specimens; active = specimens.some(s => s.id === value.active) ? value.active : specimens[0]?.id || null; render(); message(`${specimens.length} spesimen dipulihkan.`, true); }
function loadForm(item) { $('specimen-name').value = item.name; $('area').value = item.geometry.area; $('area-unit').value = item.geometry.areaUnit; $('length').value = item.geometry.length; $('length-unit').value = item.geometry.lengthUnit; }
$('prepare').onclick = prepareText; $('file').onchange = event => readFile(event.target.files[0]); $('analyse').onclick = () => { try { makeSpecimen(); } catch (error) { message(error.message); } }; $('fit-start').onchange = updateFit; $('fit-end').onchange = updateFit;
$('sample').onclick = () => { $('specimen-name').value = `Synthetic steel-like ${specimens.length + 1}`; $('area').value = 10; $('length').value = 50; $('area-unit').value = 'mm2'; $('length-unit').value = 'mm'; $('data').value = 'force_N,extension_mm\n0,0\n400,0.01\n800,0.02\n1200,0.03\n1600,0.04\n2000,0.05\n2400,0.06\n2600,0.10\n2800,0.25\n3000,0.55\n2900,0.80'; prepareText(); staged.source = 'Synthetic example'; try { makeSpecimen(); } catch (error) { message(error.message); } };
$('comparison').onclick = event => { const id = event.target.dataset.open; if (id) { active = id; loadForm(getActive()); render(); } }; $('remove').onclick = () => { specimens = specimens.filter(s => s.id !== active); active = specimens[0]?.id || null; if (active) loadForm(getActive()); render(); message('Spesimen aktif dihapus dari proyek lokal.', true); };
$('png').onclick = exportPng; $('xlsx').onclick = exportXlsx; $('print').onclick = () => window.print(); $('save').onclick = saveLocal; $('download-project').onclick = () => download('tensile-desk-project.json', new Blob([JSON.stringify(project(), null, 2)], { type:'application/json' })); $('restore').onchange = async event => { try { restoreProject(JSON.parse(await event.target.files[0].text())); } catch (error) { message(error.message); } }; $('clear-project').onclick = () => { localStorage.removeItem(KEY); specimens = []; active = null; render(); message('Penyimpanan lokal dikosongkan.', true); };
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) restoreProject(saved); else render(); } catch { render(); }
