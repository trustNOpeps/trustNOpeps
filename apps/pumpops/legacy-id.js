'use strict';
(() => {
const words = new Map(Object.entries({
  "ENGINEERING DECISION TOOLS": "ALAT BANTU REKAYASA",
  "Engineering portfolio ↗": "Portofolio teknik ↗",
  "P-01 / INDUSTRIAL ENERGY ASSESSMENT": "P-01 / EVALUASI ENERGI INDUSTRI",
  "Pump energy & retrofit assessment": "Energi pompa dan kelayakan retrofit",
  "Estimate centrifugal pump energy use, compare annual operating costs and assess retrofit economics. All calculations run locally in your browser.": "Perkirakan konsumsi energi pompa sentrifugal, bandingkan biaya operasi tahunan dan nilai kelayakan retrofit. Perhitungan berjalan di peramban Anda.",
  "Curve & VFD workbench ↓": "Kurva dan VFD ↓",
  "SCREENING MODEL / REV 3": "KAJIAN AWAL / REV 3",
  "01 / System inputs": "01 / Data sistem",
  "Asset or system name": "Nama aset atau sistem",
  "01 / Hydraulic duty": "01 / Kebutuhan hidraulis",
  "Flow (m³/h)": "Debit (m³/h)",
  "Total dynamic head (m)": "Head dinamis total (m)",
  "Fluid density (kg/m³)": "Massa jenis fluida (kg/m³)",
  "02 / Equipment efficiencies": "02 / Efisiensi peralatan",
  "Current pump efficiency (%)": "Efisiensi pompa saat ini (%)",
  "Current motor efficiency (%)": "Efisiensi motor saat ini (%)",
  "Target pump efficiency (%)": "Target efisiensi pompa (%)",
  "Target motor efficiency (%)": "Target efisiensi motor (%)",
  "03 / Operating economics": "03 / Biaya operasi",
  "Operating hours (h/yr)": "Jam operasi (jam/tahun)",
  "Electricity tariff (IDR/kWh)": "Tarif listrik (IDR/kWh)",
  "Retrofit cost (IDR)": "Biaya retrofit (IDR)",
  "Analysis period (yr)": "Periode analisis (tahun)",
  "Discount rate (%/yr)": "Tingkat diskonto (%/tahun)",
  "Additional O&M savings (IDR/yr)": "Penghematan O&M lain (IDR/tahun)",
  "Both scenarios use the same flow, head and operating hours. This is not a variable-speed control model. Default inputs are illustrative, not measured plant data.": "Kedua skenario menggunakan debit, head dan jam operasi yang sama. Model ini memakai putaran tetap. Data awal hanya contoh, bukan hasil pengukuran fasilitas.",
  "Recalculate": "Hitung ulang",
  "Export CSV": "Ekspor CSV",
  "Print report": "Cetak laporan",
  "Reset": "Atur ulang",
  "View analysis ↓": "Lihat analisis ↓",
  "Calculated locally · no data transmitted": "Dihitung di perangkat ini · data tidak dikirim",
  "02 / Opportunity analysis": "02 / Potensi penghematan",
  "SCENARIO COMPARISON": "PERBANDINGAN SKENARIO",
  "System boundary · steady-state duty": "Batas sistem pada kondisi tunak",
  "Electrical input passes through the motor and pump to deliver hydraulic flow and head": "Motor dan pompa mengubah daya listrik menjadi daya hidraulis untuk menghasilkan debit dan head",
  "ELECTRICAL INPUT": "DAYA LISTRIK",
  "η pump": "η pompa",
  "HYDRAULIC DUTY": "BEBAN HIDRAULIS",
  "Flow Q / Head H": "Debit Q / Head H",
  "Electrical input": "Daya listrik",
  "Pump": "Pompa",
  "Hydraulic output": "Keluaran hidraulis",
  "Annual net savings": "Penghematan bersih tahunan",
  "(IDR/yr)": "(IDR/tahun)",
  "Simple payback": "Waktu balik modal",
  "Baseline electric input": "Daya listrik awal",
  "Retrofit electric input": "Daya listrik retrofit",
  "Annual energy savings": "Penghematan energi tahunan",
  "Net present value": "Nilai kini bersih",
  "Annual electricity cost (IDR/yr)": "Biaya listrik tahunan (IDR/tahun)",
  "Baseline": "Awal",
  "Operating point comparison": "Perbandingan titik operasi",
  "Combined efficiency": "Efisiensi gabungan",
  "Input power (kW)": "Daya masuk (kW)",
  "Energy (kWh/yr)": "Energi (kWh/tahun)",
  "Electricity cost (IDR/yr)": "Biaya listrik (IDR/tahun)",
  "Electricity tariff sensitivity": "Sensitivitas tarif listrik",
  "Tariff scenario": "Skenario tarif",
  "Net savings (IDR/yr)": "Penghematan bersih (IDR/tahun)",
  "Payback (yr)": "Balik modal (tahun)",
  "±20% electricity tariff; all other inputs held constant.": "Tarif listrik berubah ±20%. Parameter lain tetap.",
  "Engineering review": "Tinjauan teknik",
  "Compare measured motor kW, operating profile, fluid properties and maintenance costs before investment.": "Sebelum berinvestasi, bandingkan hasil dengan daya motor terukur, profil operasi, sifat fluida dan biaya perawatan.",
  "Check NPSH, cavitation, minimum flow, and pump duty/BEP separately; not modeled here.": "Periksa NPSH, kavitasi, debit minimum dan titik operasi terhadap BEP secara terpisah. Model ini tidak mengevaluasinya.",
  "03 / Curve & variable-speed workbench": "03 / Kurva dan pengaturan putaran",
  "REV 3 / STEADY STATE": "REV 3 / KONDISI TUNAK",
  "Model separate from the fixed-duty calculator": "Model terpisah dari kalkulator beban tetap",
  "Import manufacturer or measured pump curves at reference speed. Each duty profile describes a common useful system head, optional throttle losses, required service flow and speed ratios. Equal-service screening is required before economics are calculated. The preloaded example is synthetic.": "Impor kurva pabrikan atau hasil pengukuran pada putaran acuan. Setiap profil memuat head layanan yang sama, rugi katup opsional, kebutuhan debit dan rasio putaran. Analisis ekonomi hanya tersedia untuk layanan setara. Contoh awal memakai data sintetis.",
  "Load synthetic example": "Muat contoh sintetis",
  "Backup project JSON": "Cadangkan proyek JSON",
  "Restore project": "Pulihkan proyek",
  "Project / asset": "Proyek / aset",
  "Baseline curve provenance": "Sumber kurva awal",
  "Retrofit curve provenance": "Sumber kurva retrofit",
  "Data classification": "Jenis data",
  "Synthetic / illustrative": "Sintetis / ilustrasi",
  "User-supplied / unverified": "Data pengguna / belum diverifikasi",
  "Baseline pump reference curve": "Kurva acuan pompa awal",
  "Flow unit": "Satuan debit",
  "Head unit": "Satuan head",
  "Import baseline CSV": "Impor CSV awal",
  "Retrofit pump reference curve": "Kurva acuan pompa retrofit",
  "Import retrofit CSV": "Impor CSV retrofit",
  "Strictly increasing flow and non-increasing head; no extrapolation. Efficiency column optional; otherwise constant efficiency below. Reference curves must describe the same fluid and pump configuration at 100% reference speed. Efficiency at scaled homologous flow is an approximation.": "Debit harus meningkat dan head tidak boleh naik. Kurva tidak diekstrapolasi. Jika kolom efisiensi kosong, gunakan efisiensi tetap di bawah. Kedua kurva acuan harus mewakili fluida dan konfigurasi pompa yang sama pada 100% putaran acuan. Efisiensi pada debit hasil penskalaan adalah pendekatan.",
  "Annual operating profiles": "Profil operasi tahunan",
  "Import duty CSV": "Impor CSV profil",
  "Download example CSV": "Unduh contoh CSV",
  "K in m/(m³/h)²; H = static + (K system + K throttle) × Q². Tariff IDR/kWh, hours sum ≤ 8,760, speed 10–100% of reference. Up to 24 profiles. Example: edit hours, tariff, static head, system resistance, valve losses and speeds in each row. Each profile is an independent steady-state condition, not a time-series simulation. Set required flow and verify independently that the common service head is correct.": "K dalam m/(m³/h)². H = head statis + (K sistem + K katup) × Q². Tarif dalam IDR/kWh, maksimal 8.760 jam, putaran 10–100% dari acuan. Masukkan maksimal 24 profil. Sesuaikan jam operasi, tarif, head statis, hambatan sistem, rugi katup dan putaran per baris. Setiap profil mewakili kondisi tunak tersendiri. Tetapkan debit yang dibutuhkan dan verifikasi head layanan secara terpisah.",
  "Baseline fallback pump η (%)": "η tetap pompa awal (%)",
  "Retrofit fallback pump η (%)": "η tetap pompa retrofit (%)",
  "Baseline motor η (%)": "η motor awal (%)",
  "Retrofit motor η (%)": "η motor retrofit (%)",
  "Baseline drive η (%)": "η penggerak awal (%)",
  "Retrofit drive η (%)": "η penggerak retrofit (%)",
  "Net O&M saving (IDR/yr)": "Penghematan O&M bersih (IDR/tahun)",
  "Years": "Tahun",
  "Discount rate (%)": "Tingkat diskonto (%)",
  "Emissions factor (kg CO₂e/kWh)": "Faktor emisi (kg CO₂e/kWh)",
  "Equal-flow tolerance (%)": "Toleransi kesetaraan debit (%)",
  "Calculate curve model": "Hitung kurva",
  "Export results CSV": "Ekspor hasil CSV",
  "Report JSON": "Laporan JSON",
  "Export Excel XLSX": "Ekspor Excel XLSX",
  "Print / PDF report": "Cetak / PDF",
  "Calculated locally. All profiles meet entered flow tolerance; verify actual duty, assumptions and operating limits.": "Perhitungan lokal selesai. Semua profil memenuhi toleransi debit. Verifikasi kondisi aktual, asumsi dan batas operasi.",
  "Duty-point results": "Hasil titik operasi",
  "Profile": "Profil",
  "Hours / tariff": "Jam / tarif",
  "Required m³/h": "Target m³/h",
  "Base Q / H": "Q / H awal",
  "Retrofit Q / H": "Q / H retrofit",
  "Speed % base / retro": "Putaran % awal / retrofit",
  "Pump η % base / retro": "η pompa % awal / retrofit",
  "Base kW / kWh": "Awal kW / kWh",
  "Retrofit kW / kWh": "Retrofit kW / kWh",
  "Service / notes": "Layanan / catatan",
  "Within tolerance": "Dalam toleransi",
  "Plot duty profile": "Grafik profil operasi",
  "Base pump": "Pompa awal",
  "Retrofit pump": "Pompa retrofit",
  "Base system": "Sistem awal",
  "Retrofit system": "Sistem retrofit",
  "Annual results · equal-service screening only": "Hasil tahunan untuk layanan setara",
  "Base kWh/yr": "Awal kWh/tahun",
  "Retrofit kWh/yr": "Retrofit kWh/tahun",
  "Energy savings kWh/yr": "Penghematan energi kWh/tahun",
  "Base cost IDR/yr": "Biaya awal IDR/tahun",
  "Retrofit cost IDR/yr": "Biaya retrofit IDR/tahun",
  "Net savings IDR/yr": "Penghematan bersih IDR/tahun",
  "Simple payback yr": "Balik modal (tahun)",
  "Undiscounted lifetime ROI %": "ROI tanpa diskonto selama periode analisis (%)",
  "Avoided kg CO₂e/yr": "Emisi yang dihindari kg CO₂e/tahun",
  "Factor not applied": "Faktor tidak diterapkan",
  "Net saving IDR/yr": "Penghematan bersih IDR/tahun",
  "Payback yr": "Balik modal (tahun)",
  "Discounted cash flows": "Arus kas terdiskonto",
  "Year": "Tahun",
  "Cash flow IDR": "Arus kas IDR",
  "Present value IDR": "Nilai kini IDR",
  "Engineering limitations": "Batasan model",
  "Single centrifugal pump, steady incompressible flow, non-increasing curve, quadratic system losses, constant density and independent efficiency assumptions. Affinity scaling Q×s and H×s² shifts the reference curve; electrical power is recomputed at the new intersection, not estimated from speed³. No NPSH, cavitation, minimum flow, motor loading, operating region, control dynamics, parallel pumps or calibration checks. Boundary intersections are flagged. Confirm minimum/maximum speed and duty with manufacturer. Equal-flow tolerance is a screening convention, not a contractual or safety acceptance criterion. Emissions factor is user-supplied; 0 means no factor applied. No measured savings or certified pump selection.": "Model ini menggunakan satu pompa sentrifugal, aliran tunak tak termampatkan, kurva head yang tidak naik, rugi sistem kuadratis, massa jenis tetap dan efisiensi terpisah. Hukum afinitas menggeser kurva acuan dengan Q×s dan H×s². Daya listrik dihitung ulang di titik potong baru. Model tidak memeriksa NPSH, kavitasi, debit minimum, beban motor, daerah operasi, dinamika kendali, pompa paralel atau kalibrasi. Titik potong di batas kurva diberi penanda. Verifikasi rentang putaran dan titik operasi dengan pabrikan. Toleransi debit hanya untuk kajian awal dan tidak menetapkan penerimaan kontrak atau keamanan. Masukkan faktor emisi sendiri. Nilai 0 menonaktifkan perhitungan emisi. Hasil ini bukan penghematan terukur atau sertifikasi pemilihan pompa.",
  "Method and assumptions": "Metode dan asumsi",
  "Hydraulic power = ρgQH, with flow converted from m³/h to m³/s. Electrical input = hydraulic power ÷ (pump efficiency × motor efficiency). Annual energy = electrical input × operating hours. NPV uses constant annual net savings and end-of-year discounting, excluding taxes, inflation, depreciation, deterioration and financing. Efficiencies are converted to fractions for calculation.": "Daya hidraulis = ρgQH dengan debit dikonversi dari m³/h ke m³/s. Daya listrik = daya hidraulis ÷ (efisiensi pompa × efisiensi motor). Energi tahunan = daya listrik × jam operasi. NPV menggunakan penghematan bersih tahunan tetap dengan diskonto akhir tahun. Pajak, inflasi, penyusutan, penurunan kinerja dan pembiayaan tidak dihitung. Efisiensi dikonversi menjadi pecahan.",
  "Scope:": "Cakupan",
  "Preliminary screening only. This tool does not select pumps, certify designs or guarantee savings. Validate the duty point against measured motor power and manufacturer pump curves.": "Kajian awal ini tidak memilih pompa, mengesahkan desain atau menjamin penghematan. Verifikasi titik operasi terhadap pengukuran daya motor dan kurva pabrikan.",
  "References:": "Referensi",
  "DOE industry sourcebook": "Buku panduan industri DOE"
}));
Object.entries({
 'PumpOps Studio · Hydraulics and selection →':'PumpOps Studio · Hidraulika dan pemilihan pompa →',
 'No payback':'Tidak balik modal','None':'Tidak ada','Flow (m3/h)':'Debit (m3/h)',
 'This scenario does not produce positive annual net savings.':'Skenario ini tidak memberi penghematan tahunan bersih positif.',
 'Target pump efficiency does not exceed current efficiency.':'Target efisiensi pompa belum melebihi efisiensi saat ini.',
 'Target motor efficiency does not exceed current efficiency.':'Target efisiensi motor belum melebihi efisiensi saat ini.',
 'NPV is negative under the entered cost, horizon and discount rate.':'NPV negatif berdasarkan biaya, periode dan diskonto yang dipilih.',
 'Verify unusually high pump efficiency against manufacturer curve.':'Verifikasi angka efisiensi pompa yang tinggi dengan kurva pabrikan.',
 'Annual hours exceed a non-leap calendar year.':'Jam operasi melebihi jumlah jam setahun biasa.',
 'Invalid inputs - results unavailable':'Data tidak valid. Hasil tidak tersedia.',
 'CSV generated locally':'CSV dibuat di perangkat ini',
 'Economics withheld: one or more profiles lack comparable service or a valid duty point.':'Analisis ekonomi ditunda. Ada profil tanpa layanan setara atau titik operasi yang valid.',
 'Inputs changed. Recalculate curve model.':'Data berubah. Hitung ulang kurva.',
 'Imported. Check units and recalculate.':'Impor selesai. Periksa satuan dan hitung ulang.',
 'Equal flow; boundary point - verify.':'Debit setara. Verifikasi titik di batas kurva.',
 'Curve header must be flow,head or flow,head,eff_pct.':'Judul kolom harus flow,head atau flow,head,eff_pct.',
 'At least two curve points.':'Masukkan sedikitnya dua titik kurva.',
 'Flow must strictly increase; head must not increase. Non-monotonic curves not supported.':'Debit harus meningkat dan head tidak boleh naik. Kurva tidak monoton tidak didukung.',
 'Use duty profile template header.':'Gunakan judul kolom dari templat profil.',
 'Maximum 24 duty profiles.':'Maksimal 24 profil operasi.',
 'Total operating hours cannot exceed 8760 h/year.':'Jam operasi maksimal 8.760 jam per tahun.',
 'CSV column count mismatch.':'Jumlah kolom CSV tidak sesuai.',
 'Header and data required.':'Isi judul kolom dan data.',
 'Years must be integer.':'Jumlah tahun harus bilangan bulat.',
 'Invalid project.':'Proyek tidak valid.',
 'Unsupported backup version.':'Versi cadangan tidak didukung.',
 'Maximum 200 records.':'Maksimal 200 baris.',
 'Unique profile labels, 1–80 characters.':'Gunakan nama profil yang berbeda, 1–80 karakter.'
}).forEach(([en,id])=>words.set(en,id));
const originals=new WeakMap(),button=document.getElementById('legacy-lang');
let indo=false;
function translate(s,e){
 if(e.closest('script,style,textarea,#legacy-lang,#cv-view,#cv-rows td:first-child,.brand b'))return s;
 if(e.id==='cv-provenance')return s.replace(' · SYNTHETIC / ILLUSTRATIVE · Baseline: ',' · SINTETIS / ILUSTRASI · Awal: ').replace(' · USER-SUPPLIED / UNVERIFIED · Baseline: ',' · DATA PENGGUNA / BELUM DIVERIFIKASI · Awal: ');
 if(e.id==='cv-assumptions')return s.replace('Density','Massa jenis').replace('pump η fallback','η pompa tetap').replace('drive','penggerak').replace('discount','diskonto').replace('flow tolerance','toleransi debit').replace('CO₂e factor','faktor CO₂e').replaceAll('yr','tahun');
 if(e.id==='error'&&s.startsWith('Invalid input: ')){
 const label=document.querySelector('#form [aria-invalid=true]')?.labels[0].textContent;
 return 'Data tidak valid. Periksa rentang '+(label||'nilai')+'.';
 }
 if(words.has(s.trim()))return s.replace(s.trim(),words.get(s.trim()));
 if(e.closest('#cv-rows,#cv-chart-note,#cv-error'))return s.replace('solid pump curves / dashed system curves. Pump curve segments are not extrapolated.','garis utuh untuk kurva pompa dan garis putus-putus untuk sistem. Kurva pompa tidak diekstrapolasi.').replaceAll('Baseline: ','Awal: ').replaceAll('No operating intersection within supplied curve domain.','Tidak ada titik potong dalam rentang kurva.').replaceAll('No positive hydraulic operating duty.','Tidak ada titik operasi hidraulis positif.').replaceAll('Unequal required service flow; savings/economics withheld.','Debit tidak setara. Analisis ekonomi ditunda.').replaceAll(' must be numeric.',' harus berupa angka.').replaceAll(' outside ',' di luar rentang ');
 return s.replace('Hydraulic power:', 'Daya hidraulis:').replace(/ yr$/, ' tahun').replace('kWh/yr','kWh/tahun');
}
function refresh(){
 observer.disconnect();
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n;
 while((n=walk.nextNode())){
  const source=originals.get(n)??n.data;
  const rendered=indo?translate(source,n.parentElement):source;
  if(n.data!==rendered){originals.set(n,source);n.data=rendered}
 }
 observer.observe(document.body,{subtree:true,childList:true});
}
const observer=new MutationObserver(refresh);
button.onclick=()=>{
 indo=!indo;
 document.documentElement.lang=indo?'id':'en';
 button.textContent=indo?'English':'Indonesia';
 refresh();
 if(document.getElementById('error').textContent)document.getElementById('calculate').click();
};
window.addEventListener('beforeprint',refresh);
})();
