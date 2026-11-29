# FABFRAME 3.0 — CAD & Fabrication Automation

[Live app](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) · [Source](../apps/fabframe/)

Browser-local parametric SHS frame studio with 8/12/16-part layouts, direct STEP solids, DXF top plan, orthographic drawing, cut-stock optimization, cost quotation, preliminary isolated-rail bending and fillet-weld shear screening, JSON project persistence and manufacturing ZIP.

Release acceptance: [GitHub Actions](https://github.com/trustNOpeps/trustNOpeps/actions/runs/46268474040) — seven unit tests, Chrome viewports 320/390/768/1440 px, three ZIP downloads with CRC checks, STEP imports in Open CASCADE, matching volumes and dimensions, DXF imports in ezdxf, cut-list totals, SVG parsing and macro syntax. Source merged in 3bdc3a0; Pages assets merged in 0bf095d. Proprietary CAD imports, FreeCAD macro GUI execution for v3, global structural analysis, actual fabrication and design certification remain unverified. STEP transfers geometry, not native CAD feature history. No safety-critical use.

Source: main/apps/fabframe. Publication: gh-pages/apps/fabframe. Export existing projects as JSON before switching domains.
