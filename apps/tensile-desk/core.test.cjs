const { test } = require('node:test'); const a = require('node:assert/strict'); const { parseDelimited, mappedRecords, analyseRecords, regression, specimenSummary, sampleStats, analyse } = require('./core.js');
test('known force and extension produce MPa and engineering strain', () => { const r = analyse('force_N,extension_mm\n0,0\n1000,0.5', 10, 50); a.equal(r[1].stress, 100); a.equal(r[1].strain, 0.01); });
test('converts explicit kN, inch, and cm² units', () => { const records = mappedRecords(['Load', 'Travel'], [['1', '1']], { force: 'Load', extension: 'Travel' }, { force: 'kN', extension: 'in' }); const r = analyseRecords(records, { area: 1, areaUnit: 'cm2', length: 2, lengthUnit: 'in' }); a.equal(r[0].stress, 10); a.equal(r[0].strain, .5); });
test('parses quoted semicolon CSV', () => a.deepEqual(parseDelimited('force;extension\n"1";"2"').rows, [['1', '2']]));
test('regression returns Young modulus and R²', () => { const fit = regression([0,.001,.002,.003].map(strain => ({ strain, stress: 200000 * strain + 2 })), 0, 3); a.ok(Math.abs(fit.slope - 200000) < 1e-8); a.ok(Math.abs(fit.intercept - 2) < 1e-10); a.equal(fit.r2, 1); });
test('UTS and sample SD calculations', () => { a.equal(specimenSummary([{ stress: 10, strainPercent: 1 }, { stress: 15, strainPercent: 2 }]).utsMPa, 15); const s = sampleStats([10,14,18]); a.equal(s.mean,14); a.equal(s.sampleSd,4); });
for (const [name, fn] of [['wrong mapping', () => mappedRecords(['A'], [['1']], { force:'A', extension:'A' }, { force:'N', extension:'mm' })], ['negative import', () => mappedRecords(['F','E'], [['-1','0']], { force:'F', extension:'E' }, { force:'N', extension:'mm' })], ['unclosed quote', () => parseDelimited('F,E\n"1,2')], ['zero geometry', () => analyse('force_N,extension_mm\n1,1', 0, 10)], ['constant strain regression', () => regression([{strain:0,stress:1},{strain:0,stress:2}],0,1)]]) test(`rejects ${name}`, () => a.throws(fn));

const basic = { area: 10, areaUnit: 'mm2', length: 50, lengthUnit: 'mm' };
const mapping = { force: 'F', extension: 'E' };
const units = { force: 'N', extension: 'mm' };
const map = rows => mappedRecords(['F', 'E'], rows, mapping, units);
test('BOM, quoted headers, escaped quotes, CRLF and decimal commas', () => {
  const p = parseDelimited('\uFEFF"Load, N, cell";E;"note"\r\n1,5;2,5e-1;"a ""note""\nline"');
  a.equal(p.rows[0][2], 'a "note"\nline');
  a.deepEqual(mappedRecords(p.headers, p.rows, { force: p.headers[0], extension: 'E' }, units),
    [{ force: 1.5, extension: 0.25, sourceIndex: 1 }]);
});
test('tab file preserves empty first header and final empty value', () => {
  const p = parseDelimited('\tF\tE\n1\t2\t');
  a.equal(p.headers[0], 'kolom_1');
  a.throws(() => mappedRecords(p.headers, p.rows, mapping, units));
});
test('rejects shifted columns, stray quotes and duplicate spreadsheet headers', () => {
  for (const line of ['1,0,2', '1','"1"2,3', '1"2",3']) a.throws(() => parseDelimited('F,E\n' + line));
  a.throws(() => mappedRecords(['F', ' f ', 'E'], [[1,2,3]], mapping, units));
  a.throws(() => map([[1,2,3]]));
});
test('never coerces missing or malformed readings to zero', () => {
  for (const f of [null, undefined, true, false, [], '', ' ', '0x10', '2e309','1e-999', '1,000.12']) {
    a.throws(() => map([[f, 0]]));
    a.throws(() => analyseRecords([{ force: f, extension: 0 }], basic));
  }
});
test('5000 point boundary on paste and restore', () => {
  const input = 'F,E\n' + '1,2\n'.repeat(5000);
  a.equal(parseDelimited(input).rows.length, 5000);
  a.throws(() => parseDelimited(input + '1,2'));
  a.throws(() => analyseRecords(Array(5001).fill({ force: 1, extension: 1 }), basic));
});
test('overflow in conversions and strain percent is rejected', () => {
  a.throws(() => analyseRecords([{ force: 1, extension: 1 }], { ...basic, area: 1e308, areaUnit: 'm2' }));
  a.throws(() => analyseRecords([{ force: 1, extension: 1e308 }], { ...basic, length: 1 }));
  a.throws(() => mappedRecords(['F','E'], [[1e308,0]], mapping, { ...units, force: 'kN' }));
});
test('pound-force, square inches and centimetres', () => {
  const records = mappedRecords(['F','E'], [[1000,0.254]], mapping, { force: 'lbf', extension: 'cm' });
  const [p] = analyseRecords(records, { area: 1, areaUnit: 'in2', length: 2, lengthUnit: 'in' });
  a.ok(Math.abs(p.stress - 6.894757293) < 1e-9);
  a.ok(Math.abs(p.strainPercent - 5) < 1e-12);
});
const curve = [1,2,4,1].map((stress,i) => ({ stress, strain:i/1000, strainPercent:i/10 }));
test('inclusive fit on noisy data with manually calculated slope and R squared', () => {
  const fit = regression(curve, '0', '2');
  a.ok(Math.abs(fit.slope - 1500) < 1e-8);
  a.ok(Math.abs(fit.intercept - 5/6) < 1e-12);
  a.ok(Math.abs(fit.r2 - 27/28) < 1e-12);
  a.equal(fit.n, 3);
});
test('out-of-range or malformed intervals never silently truncate', () => {
  for (const args of [[-1,3],[0,4],[0.5,2],[1,1],[null,3],['',3],[2,0]]) {
    a.throws(() => regression(curve, ...args));
  }
});
test('flat and negative slopes are unsuitable for Young modulus', () => {
  a.throws(() => regression(curve.map(p => ({ ...p, stress: 0.1 })), 0, 2));
  a.throws(() => regression(curve, 2, 3));
});
test('peak is not necessarily final point, absent fit and sample SD remain unavailable', () => {
  const s = specimenSummary(curve, null);
  a.equal(s.utsIndex, 2);
  a.equal(s.modulusMPa, null);
  a.deepEqual(sampleStats([null, 0]), { n: 1, mean: 0, sampleSd: null });
  a.deepEqual(sampleStats([]), { n: 0, mean: null, sampleSd: null });
});
