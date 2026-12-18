# FABFRAME 4.1

[Open the planner](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) · [Compare layouts](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/#structure) · [Engineering notes](../apps/fabframe/docs/analysis.md) · [Source](../apps/fabframe/)

## Is another set of rails worth the steel?

A fabricator is quoting a 600 × 400 × 700 mm equipment stand made from 30 × 30 × 2 mm square tube. The customer wants the front rail to move less under a static load. Would adding a third level of rails require another bar?

In this example, both the two-level and three-level options need two 6 m bars. The third level adds about **3.10 kg** and reduces peak nodal movement by about **13%**. It also adds four pieces and eight rail ends to fit. The bar purchase stays the same. The labour estimate deserves another look.

| Rail levels | Cut mass | 6 m bars | Peak movement | Peak normal stress |
| --- | ---: | ---: | ---: | ---: |
| Top only | 8.02 kg | 1 | 0.1688 mm | 24.532 MPa |
| Top and bottom | 11.11 kg | 2 | 0.1627 mm | 24.124 MPa |
| Top, middle and bottom | 14.21 kg | 2 | 0.1416 mm | 22.793 MPa |

Example boundary conditions are four fixed feet, ideal rigid joints, a 500 N downward point load at the front rail midpoint and self-weight. E = 200 GPa, ν = 0.30 and density = 7,850 kg/m³. The saw removes 3 mm per piece and trims 5 mm at each end. Values are calculated for the idealized model. They are not physical measurements or rated capacities.

## Apakah palang tambahan sepadan dengan biayanya?

Untuk rangka yang sama, penambahan satu tingkat palang mengurangi perpindahan maksimum sekitar **13%**. Dua batang hollow 6 m tetap cukup. Namun, bengkel perlu memotong empat komponen tambahan dan memasang delapan ujung palang. Hitung ulang waktu kerja dan biaya las sebelum memberikan penawaran.

Pada susunan dua tingkat, empat kaki berukuran 700 mm, empat palang lebar 540 mm, dan empat palang samping 340 mm. Setelah memperhitungkan lebar potong serta pangkasan ujung, sisa kedua batang masing-masing 320 mm dan 5.304 mm. Cocokkan ID komponen pada gambar, CSV, dan urutan potong. Gunakan ZIP bengkel untuk membagikan geometri tanpa harga.

Perhitungan contoh mengasumsikan keempat kaki terjepit, sambungan kaku, beban 500 N ke bawah di tengah palang depan, dan berat sendiri. Jika kaki hanya menyentuh lantai, reaksi tarik menunjukkan perlunya pemeriksaan angkur atau risiko terangkat. Faktor tekuk elastis bukan faktor keamanan. Perhitungan kelelahan membutuhkan kurva S–N yang sesuai dengan detail dan beban aktual.

## What the release tests establish

* [Numerical tests](../apps/fabframe/tests/check.cjs) compare the solver with cantilever solutions, three Euler end conditions, nine historical load cases, a mesh refinement and a two-block fatigue calculation.
* [A separate Python calculation](../apps/fabframe/tests/reference.py) reconstructs stiffness and load terms from the exported mesh using numerical integration. The comparison covers 54 combinations of layout, support and load position. It checks nodal translations, reactions and the first elastic buckling factor.
* [CAD tests](../apps/fabframe/tests/acceptance.py) reopen representative STEP and DXF exports, inspect individual hollow sections and check drawing coordinates. [FreeCAD](../apps/fabframe/tests/freecad_check.py) loads each STEP file and saves and reopens an FCStd document.
* [Release workflow](https://github.com/trustNOpeps/trustNOpeps/actions/runs/50309151988) · [Model scope and references](../apps/fabframe/docs/analysis.md)

A commercial job still needs verified material data, load combinations, support details, appropriate design checks and review by a qualified engineer. The wall check uses an ideal plate. The second-order model allows moderate rotations. Weld toe fatigue requires a separate stress history and a matching curve. The [FreeCAD GUI test](../apps/fabframe/tests/gui.FCMacro) runs four exported macros and reopens their outputs. Proprietary CAD imports, physical performance, certification and paid demand still require independent evidence.

## How much does the initial shape matter?

For the example above, a 1 mm deviation in either direction of the first elastic mode gives about 0.1628 mm of additional movement under load. The linear result is 0.16272 mm. In this case adding rails makes a larger difference than the trial deviation.

Pada contoh ini, penambahan palang lebih berpengaruh terhadap perpindahan daripada deviasi awal 1 mm. Ulangi perbandingan dengan beban dan tumpuan yang sesuai untuk proyek Anda.
