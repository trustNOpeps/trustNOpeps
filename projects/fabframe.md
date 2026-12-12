# FABFRAME 3.1 — CAD & Fabrication Automation

[Live app](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) · [Source](../apps/fabframe/)

Browser-local parametric SHS frame studio with 8/12/16-part layouts, direct STEP solids, DXF top plan, orthographic drawing, cut-stock optimization, cost quotation, preliminary isolated-rail bending and fillet-weld shear screening, JSON project persistence and manufacturing ZIP. Version 3.1 adds member labels, project/revision title block, declared mm coordinate convention and a machine-readable package manifest with stock-optimality and integrity-check status.

Release acceptance: the workflow runs seven unit tests, Chrome viewports 320/390/768/1440 px, three ZIP downloads with CRC checks, STEP imports in Open CASCADE, matching volumes and dimensions, DXF imports in ezdxf, cut-list totals, SVG parsing and macro syntax. V3.1 additionally checks the package manifest. Proprietary CAD imports, FreeCAD macro GUI execution, global structural analysis, actual fabrication and design certification remain unverified. STEP transfers geometry, not native CAD feature history. No safety-critical use.

Source: main/apps/fabframe. Publication: gh-pages/apps/fabframe. Export existing projects as JSON before switching domains.

## Reproduce the example

Set the open frame to 600 × 400 × 700 mm with 25 mm square legs. Four legs at 700 mm plus four rails each at 550 and 350 mm give 6,400 mm of net section length. Stock purchase must account for cutting losses and available lengths. Compare the exported geometry and schedule before quoting.

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/apps/fabframe/`. Run `node --test scripts/study-examples.test.cjs` with Node.js 20+ from the root. The fixtures check calculation logic only.
