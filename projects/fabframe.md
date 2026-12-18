# FABFRAME 3.2

[Open FABFRAME](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) · [Source and assumptions](../apps/fabframe/) · [Release tests](https://github.com/trustNOpeps/trustNOpeps/actions/runs/50293240759)

## What should the workshop buy?

A 600 × 400 × 700 mm stand with two levels of rails needs 6.32 m of square tube. A supplier offers 6 m bars. How much of the second bar will be left for the next job?

With 30 × 30 × 2 mm tube, the four legs are 700 mm long. The rails fit between them, so four measure 540 mm and four measure 340 mm. At 3 mm per cut and 5 mm of trim at each end of each bar, the default plan leaves two offcuts, **320 mm and 5,304 mm**. The total leftover length alone would hide the fact that most of the second bar is still in one piece.

Change the width or bar length and compare the new cut plan. Each part has an ID that appears in the stock allocation, CSV and drawing. The workshop ZIP keeps the prices out of that handoff. The full ZIP includes the project's editable parameters and costs.

## Berapa batang yang perlu dibeli?

Untuk dudukan berukuran 600 × 400 × 700 mm dengan dua tingkat palang, total panjang hollow yang dibutuhkan adalah 6,32 m. Jika pemasok menjual batang 6 m, berapa panjang sisa yang bisa dipakai untuk pekerjaan berikutnya?

Dengan hollow 30 × 30 × 2 mm, keempat kaki masing-masing berukuran 700 mm. Palang dipasang di antara kaki, sehingga panjangnya 540 mm untuk empat palang lebar dan 340 mm untuk empat palang samping. Dengan lebar potong 3 mm dan pangkasan 5 mm di setiap ujung batang, tersisa **320 mm dan 5.304 mm**. Sisa batang kedua masih cukup panjang untuk digunakan kembali.

Ubah lebar rangka atau panjang batang untuk membandingkan rencana potong. Cocokkan ID komponen di tiap batang dengan CSV dan gambar. Gunakan ZIP bengkel jika harga perlu dirahasiakan. Simpan ZIP lengkap untuk melanjutkan pekerjaan dan meninjau biaya.

## Release checks · 18 December 2026

| Check | Result |
| --- | --- |
| [Node tests](../apps/fabframe/tests/check.cjs) | 11 passed, including mass, cutting loss, equal-length IDs, stock limits, rail and weld examples, quotation and solid topology |
| Browser | Chrome at 320, 390, 430, 768, 820, 1024, 1280 and 1440 CSS px in both languages. Checked editing, invalid data, JSON restoration, rotation and stock comparison |
| File handoff | Nine archives checked locally, including a fractional-size example and two price-free workshop packages. Checked two-page A4 examples in both languages |
| [CAD acceptance](../apps/fabframe/tests/acceptance.py) | All three standard layouts passed STEP import, solid count, validity, external dimensions and volume in Open CASCADE. The DXF audit checked units and 32 line entities |
| Accessibility | Automated axe scans on the default page at 320, 390 and 1440 px in both languages reported no violations. Manual assistive technology testing remains open |

The tool checks one simply supported rail and uniform shear in a fillet weld separately. It does not rate a complete frame. The user supplies the material properties, allowable stresses and costs. Verify the actual loads, connections, bracing, stability, tolerances and material grade before fabrication. Physical fabrication, FreeCAD GUI execution and proprietary CAD imports remain unverified.

Perhitungan palang dan las dilakukan secara terpisah. Hasilnya tidak menetapkan daya dukung seluruh rangka. Pastikan sifat bahan, tegangan izin, harga, kondisi beban, sambungan, pengaku, stabilitas, dan toleransi sesuai dengan pekerjaan di lapangan sebelum fabrikasi.

### Design references

[Onshape frame cut lists](https://cad.onshape.com/help/Content/PartStudio/cut_list.htm) · [OpenCutList cutting diagrams](https://docs.opencutlist.org/features/parts/parts-list/cutting-diagrams) · [W3C guidance on input validation](https://www.w3.org/WAI/tutorials/forms/validation/)
