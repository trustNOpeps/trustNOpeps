(() => {
  'use strict';
  const key = 'haammkaki.lang.v1';
  const valid = value => ['id', 'en'].includes(value);
  const data = window.pageTranslations;
  if (!data) return;
  const original = new WeakMap();
  const table = {};
  const normal = s => s.trim().replace(/\s+/g, ' ');
  for (const lang of ['id', 'en']) {
    table[lang] = new Map(Object.entries(data[lang]).map(([s, v]) =>
      [normal(s.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>')), v]));
  }
  let language;
  const picker = document.createElement('div');
  picker.className = 'language-choice';
  picker.setAttribute('role', 'group');
  const style = document.createElement('style');
  style.textContent = `
    .language-choice {display:flex;align-items:center;justify-content:flex-end;grid-column:1/-1;flex:0 0 auto;gap:3px;margin:8px 0 12px}
    .language-choice button {all:unset;box-sizing:border-box;cursor:pointer;display:grid;place-items:center;font:600 12px/1.1 Inter,system-ui,sans-serif;letter-spacing:.02em;min-width:35px;min-height:34px;border:1px solid transparent;border-radius:6px;color:inherit}
    .language-choice button[aria-pressed="true"] {border-color:currentColor;background:color-mix(in srgb,currentColor 8%,transparent)}
    .language-choice button:focus-visible {outline:2px solid currentColor;outline-offset:1px}
    .nav-shell .language-choice {margin:0}
    @media(max-width:1350px){.nav-shell .brand-note{display:none}}
    @media(max-width:480px){.site-header .nav-shell{gap:6px;padding-inline:12px}.nav-shell .language-choice{margin-left:auto}.nav-shell .mobile-navigation{margin-left:3px}}
    @media print {.language-choice{display:none}}
  `;
  document.head.append(style);
  for (const [code, name] of [['id', 'Bahasa Indonesia'], ['en', 'English']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = code;
    button.title = name;
    button.setAttribute('aria-label', name);
    button.textContent = code.toUpperCase();
    button.onclick = () => {
      setLanguage(code);
      try { localStorage.setItem(key, code); } catch {}
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', code);
        history.replaceState(history.state, '', url);
      }
    };
    picker.append(button);
  }
  const mobile = document.querySelector('.nav-shell .mobile-navigation');
  const header = document.querySelector('main > header');
  if (mobile) mobile.before(picker);
  else if (header) header.after(picker);
  else document.querySelector('main').prepend(picker);

  function formatted(node, s) {
    const id = node.parentElement?.id;
    if (language === 'en') {
      if (id === 'fit-note' && s.startsWith('Titik ')) return s.replace('Titik ', 'Points ').replace(/Periksa linearitas.*/, 'Check linearity, the strain measurement method and the number of points.');
      if (id === 'notice' && /^Analisis .* selesai\./.test(s)) return s.replace(/^Analisis (.*) selesai\..*/, 'Analysis complete for $1. You can adjust the fit range.');
      if (/^Estimasi bahan \+ pengerjaan:/.test(s)) return s.replace('Estimasi bahan + pengerjaan','Materials and labour').replace('Pemanfaatan bersih','Net utilisation').replace('Sisa usable','Usable remainder');
      if (/^Batang \d+$/.test(s)) return s.replace('Batang','Bar');
      return;
    }
    if (['beamresult','weldresult','quoteresult'].includes(id)) {
      const labels = {'Bending stress':'Tegangan lentur', Deflection:'Lendutan', Limit:'Batas', 'Yield ratio':'Rasio kekuatan luluh terhadap tegangan', 'Deflection utilization':'Persentase batas lendutan', Throat:'Tebal leher las', 'Effective area':'Luas efektif','Average shear':'Tegangan geser rata-rata', Utilization:'Persentase kapasitas', Cost:'Biaya', Markup:'Tambahan harga', Tax:'Pajak'};
      return s.replace(/^([^:\n]+):/gm, (match,label) => labels[label] ? labels[label]+':' : match);
    }
    if (id === 'piececount') return s.replace('pieces','potong');
    if (/^Bar \d+:/.test(s)) return s.replace(/^Bar /gm,'Batang ').replaceAll('remainder','sisa');
    if (/^\d+ stock bars/.test(s)) return s.replace('stock bars','batang').replace('minimum bar count proven','jumlah minimum terverifikasi').replace('trim per end','potongan tiap ujung');
    if (/^Estimasi bahan \+ pengerjaan:/.test(s)) return s.replace('Sisa usable','Sisa yang bisa dipakai').replace('Trim','Potongan ujung').replace('Kerf','Lebar sayatan total');
    if (/^Q: .*Hydraulic power:/.test(s)) return s.replace('Hydraulic power','Daya hidraulik');
    if (/^Density .*pump η fallback/.test(s)) return s.replace('Density','Massa jenis').replace('pump η fallback','η cadangan pompa').replace('drive','penggerak').replace('discount','diskonto').replace('flow tolerance','toleransi debit').replace('CO₂e factor','faktor CO₂e').replaceAll('yr','tahun');
    if (/^\d+ records .* columns/.test(s)) return s.replace('records','baris').replace('columns','kolom').replace('local only','di perangkat ini');
    if (/^\d+ excluded$/.test(s)) return s.replace('excluded','dikecualikan');
    if (/^N=\d+ .*NFFT=/.test(s)) return s.replace('coherent gain','penguatan koheren').replace('mean removed','rata-rata dikurangi');
    if (/^Sampling .*user supplied/.test(s)) return s.replace('Sampling','Pencuplikan').replace('user supplied','masukan pengguna');
    if (/^LIMIT [\d.]+ mm$/.test(s)) return s.replace('LIMIT','BATAS');
  }

  // Retain source strings across switches, including labels regenerated by the app.
  function translate(node) {
    const current = node.nodeValue;
    if (!current || !current.trim()) return;
    const cached = original.get(node);
    const source = cached?.output === current ? cached.source : current;
    const token = normal(source);
    const value = table[language].get(token) ?? formatted(node, source.trim());
    if (!value && !cached) return;
    const output = value ? source.replace(source.trim(), () => value) : source;
    original.set(node, {source, output});
    if (output !== current) {
      const el = node.parentElement;
      if (el?.tagName === 'OPTION' && !el.hasAttribute('value')) el.value = el.value;
      node.nodeValue = output;
    }
  }
  const exclude = 'script,style,pre:not(#beamresult,#weldresult,#quoteresult),#channel,#timecol,#force-column,#extension-column,#quoteSupplier,#items td:first-child,#supplierlist td:first-child,#comparisonrows td:first-child,#comparison td:first-child,code,textarea,[contenteditable],.language-choice,[translate="no"],[data-user-content]';
  function visit(root) {
    if (root.nodeType === 3) {
      if (root.parentElement && !root.parentElement.closest(exclude)) translate(root);
      return;
    }
    if (root.nodeType !== 1 || root.closest(exclude)) return;
    for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
      if (root.hasAttribute(name)) translate(root.getAttributeNode(name));
    }
    for (const child of root.childNodes) visit(child);
  }
  function setLanguage(lang) {
    language = lang;
    document.documentElement.lang = lang;
    picker.setAttribute('aria-label', lang === 'id' ? 'Bahasa' : 'Language');
    for (const button of picker.children) button.setAttribute('aria-pressed', String(button.lang === lang));
    visit(document.documentElement);
    for (const link of document.querySelectorAll('a[href^="https://mech-os-shaft-studio-preview.vercel.app/"]')) {
      const url = new URL(link.href);
      url.searchParams.set('lang', lang);
      link.href = url.href;
    }
    document.dispatchEvent(new Event('portfolio:language'));
  }
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  setLanguage([requested, saved, navigator.language.split('-')[0], document.documentElement.lang].find(valid) || 'en');
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') visit(record.target);
      else for (const node of record.addedNodes) visit(node);
    }
  });
  observer.observe(document.body, {childList:true, subtree:true, characterData:true});
})();
