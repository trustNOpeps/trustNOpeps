# FABFRAME v3 independent engineering screening — 2026-11-29

Scope: sample geometry only; NOT design approval, production certification or proprietary CAD compatibility acceptance. Tested release source 3bdc3a0, Pages 0bf095d. Separate offline Python 3D Euler–Bernoulli frame calculation and CadQuery 2.8.0 inspection; not integrated into the public app. The accompanying reproducibility kit is delivered separately to the owner.

## Geometry verification (actual)
All samples 600 x 400 x 700 mm, ideal SHS 30 x 30 x 2 mm; each solid valid, section-volume relation matched, no positive-volume bounding-box overlaps; nominal rail-leg face interfaces are not weld verification.

| Variant | Solids | Volume mm³ | Nominal interfaces |
|---|---:|---:|---:|
| upper | 8 | 1021440 | 8 |
| open | 12 | 1415680 | 16 |
| mid | 16 | 1809920 | 24 |

Sample SHA-256: upper 487f35534c73d4c753507120dc0d8d3611efd1b7dab258819d9af6b0728b81d6; open 424d46f29f37eec32c235c3e26678dae437c2f80e166c7e4c5fefbf85773f14e; mid cd17f89f92fa301e1dde2ba2e5f6136af70817a513c48ac5c6dbde4613fc8c80.

## Independent structural calculation (actual, sample cases)
Assumed E=200000 MPa, nu=0.3, fully fixed feet, ideal rigid centerline joints, approximate thin-wall torsion constant. No self-weight, load factors, stability, weld/contact behavior or physical validation. Nine static nodal cases solved; four closed-form cantilever benchmarks (axial, two bending directions, torsion), force/moment equilibrium and positive-definite reduced stiffness checks passed. Maximum nodal displacement change between 4 and 8 subdivisions per span below 3% in every case. This checks the numerical model, not actual safety.

| Variant | Illustrative load | Max translation mm | Max element-end normal stress estimate MPa |
|---|---|---:|---:|
| upper | 1000 N vertical at four corners | 0.003823 | 1.116 |
| upper | 500 N rail midpoint | 0.166658 | 24.332 |
| upper | 100 N lateral at four corners | 0.155945 | 5.021 |
| open | 1000 N vertical at four corners | 0.003823 | 1.116 |
| open | 500 N rail midpoint | 0.160774 | 23.937 |
| open | 100 N lateral at four corners | 0.124911 | 3.909 |
| mid | 1000 N vertical at four corners | 0.003823 | 1.116 |
| mid | 500 N rail midpoint | 0.139922 | 22.627 |
| mid | 100 N lateral at four corners | 0.065001 | 2.912 |

Normal stress estimate excludes torsional/shear/local stresses. Do not infer load rating.

## Remaining gates
- AutoCAD Windows and SOLIDWORKS actual import/diagnostics, dimensions, volume, solid count, native save/reopen: NOT TESTED; no licensed Windows CAD available in execution environment.
- Physical fabrication and project-specific engineering approval: NOT CERTIFIED. Require actual use/load/support data, material certificates, connection and stability assessment, drawings/tolerances, applicable code, qualified fabrication and inspection, and authorized review.
- Vendor references: https://help.solidworks.com/2026/english/SolidWorks/sldworks/c_Step_Files.htm ; https://help.autodesk.com/view/ACD/2025/ENU/?caas=caas%2Fsfdcarticles%2Fsfdcarticles%2FImporting-a-STEP-file-into-AutoCAD.html
- Applicable-code determination must precede use of standards; SNI 1729:2020 and 1727:2020 concern buildings/structures, not automatically every equipment stand. AWS D1.1 addresses structural steel weld design, qualification, fabrication and inspection: https://www.aws.org/standards-and-publications/codes-and-standards/d1-1/
