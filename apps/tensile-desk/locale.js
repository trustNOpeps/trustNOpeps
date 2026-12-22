"use strict";
const preference = "tensile-desk-language";
const selectedLanguage = new URLSearchParams(location.search).get("lang");
let language = "id";
try {
  if (localStorage.getItem(preference) === "en") language = "en";
} catch {}
if (["id", "en"].includes(selectedLanguage)) language = selectedLanguage;
const t = (id, en) => (language === "en" ? en : id);
const labels = [...document.querySelectorAll("[data-en]")].map((el) => [
  el.firstChild,
  el.firstChild.nodeValue,
  el.dataset.en,
]);
const aria = [...document.querySelectorAll("[data-label]")].map((el) => [
  el,
  el.getAttribute("aria-label"),
  el.dataset.label,
]);
function localize() {
  document.documentElement.lang = language;
  for (const [node, id, en] of labels) node.nodeValue = t(id, en);
  for (const [el, id, en] of aria) el.setAttribute("aria-label", t(id, en));
  for (const code of ["id", "en"])
    document
      .getElementById("lang-" + code)
      .setAttribute("aria-pressed", String(language === code));
  document.querySelector("meta[name=description]").content =
    document.querySelector(".intro").textContent;
}
const errors = new Map([
  [
    "Gunakan maksimal 100 judul kolom unik.",
    "Use up to 100 columns, each with a unique name.",
  ],
  [
    "Gunakan 2 hingga 5.000 titik per spesimen.",
    "Use 2 to 5,000 points per specimen.",
  ],
  ["Teks terlalu panjang.", "The pasted data is too long."],
  ["Ukuran berkas maksimum 5 MB.", "Choose a file no larger than 5 MB."],
  [
    "Pembaca XLSX belum tersedia; muat ulang halaman lalu coba lagi.",
    "Reload the page to enable Excel imports.",
  ],
  [
    "Lembar terlalu besar. Gunakan maksimal 100 kolom dan 5.000 titik.",
    "The sheet exceeds 100 columns or 5,000 points.",
  ],
  [
    "Lembar Excel membutuhkan header dan setidaknya satu baris data.",
    "Include column names and at least two rows of data.",
  ],
  ["Baca data dahulu.", "Choose your data columns first."],
  [
    "Maksimum 20 spesimen. Unduh cadangan sebelum memulai proyek baru.",
    "You’ve reached 20 specimens. Download a backup before starting another project.",
  ],
  [
    "Pembuat XLSX belum tersedia.",
    "Excel export is unavailable. Reload the page and try again.",
  ],
  [
    "Berkas proyek tidak valid. Periksa format dan data.",
    "Check the file format and contents. This project could not be restored.",
  ],
  ["Cadangan melebihi 50 MB.", "The backup exceeds 50 MB."],
  [
    "Hasil di luar rentang numerik. Periksa data dan satuan.",
    "The result is outside the supported range. Check the values and units.",
  ],
  [
    "Sediakan 2–256 kolom, termasuk gaya dan pertambahan panjang.",
    "Include separate force and extension columns. Use up to 100 columns.",
  ],
  ["Header kolom harus unik.", "Give each column a different name."],
  ["Berkas atau data tempel kosong.", "The file or pasted data is empty."],
  [
    "Teks melebihi 5 juta karakter.",
    "The text exceeds five million characters.",
  ],
  ["Maksimal 256 kolom.", "Use up to 100 columns."],
  ["Maksimal 5.000 titik data.", "Use up to 5,000 data points."],
  [
    "CSV memiliki tanda kutip yang belum ditutup.",
    "Close the unmatched quotation mark in the CSV.",
  ],
  [
    "Sediakan satu header dan setidaknya satu baris pengukuran.",
    "Include a header and at least two rows of measurements.",
  ],
  ["Masukkan 1–5.000 titik data.", "Enter 2 to 5,000 data points."],
  [
    "Pilih kolom gaya dan pertambahan panjang yang berbeda.",
    "Choose different columns for force and extension.",
  ],
  [
    "Luas dan panjang ukur awal harus lebih besar dari nol.",
    "Initial area and gauge length must both be greater than zero.",
  ],
  [
    "Pilih dua indeks bulat yang valid, dengan indeks akhir lebih besar dari indeks awal.",
    "Choose two whole numbers within the data range. The end index must be greater than the start.",
  ],
  [
    "Regangan tidak bervariasi. Pilih rentang lain.",
    "Strain is constant. Choose another range.",
  ],
  [
    "Tegangan konstan. R² tidak terdefinisi. Pilih rentang lain.",
    "Stress is constant, so R² is undefined. Choose another range.",
  ],
  [
    "Kemiringan tidak positif. Pilih bagian elastis yang meningkat.",
    "The slope is zero or negative. Select a rising section of the elastic region.",
  ],
]);
function localizedError(text) {
  if (language === "id") {
    if (
      errors.has(text) ||
      /^(Baris |Titik |Regangan |Tegangan |Satuan |Indeks |Luas awal |Panjang ukur awal |Tanda kutip CSV)/.test(
        text,
      )
    )
      return text;
    return "Data tidak dapat diproses. Periksa format dan isi berkas.";
  }
  if (errors.has(text)) return errors.get(text);
  if (text.startsWith("Satuan ")) return "Choose a supported unit.";
  const quote = text.match(/^Tanda kutip CSV tidak valid pada baris (\d+)/);
  if (quote) return "Check the quotation marks in row " + quote[1] + ".";
  if (
    /^(Baris |Titik |Regangan |Tegangan |Indeks |Luas awal |Panjang ukur awal )/.test(
      text,
    )
  )
    return text
      .replace(/^Baris /, "Row ")
      .replace(/^Titik /, "Point ")
      .replace(/^Indeks awal/, "Start index")
      .replace(/^Indeks akhir/, "End index")
      .replace(/^Panjang ukur awal/, "Initial gauge length")
      .replace(/^Luas awal/, "Initial area")
      .replace(/^Regangan/, "Strain")
      .replace(/^Tegangan/, "Stress")
      .replace(", gaya", ", force")
      .replace(", pertambahan panjang", ", extension")
      .replace(
        " harus berupa angka tanpa pemisah ribuan.",
        ": enter a number without thousands separators.",
      )
      .replace("hasil terlalu kecil.", "the result is too small.")
      .replace(" terlalu kecil.", " is too small.")
      .replace(
        "nilai negatif tidak didukung.",
        "negative values are not supported.",
      )
      .replace(
        "jumlah kolom berbeda dari header.",
        "the column count differs from the header.",
      )
      .replace(
        "Periksa pemisah dan desimal.",
        "Check delimiters and decimal marks.",
      );
  return "Could not process the data. Check the file format and contents.";
}
