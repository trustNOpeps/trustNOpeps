# FABFRAME 3.0 — Preliminary CAD & fabrication automation

Browser-local, dependency-free rectangular SHS frame studio. Three rail layouts (8/12/16 components), direct AP214 STEP solid export, top-plan DXF, orthographic SVG with principal dimensions and member labels, editable FreeCAD macro, CSV cut schedule, quotation, versioned JSON and manufacturing ZIP. The ZIP includes a revision/provenance manifest, coordinate convention and explicit checks/limitations. No account or API key.

## Engineering scope
- Ideal sharp-corner hollow sections; butt joints; optional lower and intermediate rails. No weld geometry, fabrication tolerances, global frame stability, buckling, fatigue or design certification.
- Stock optimizer minimizes purchased bar count if bounded search proves optimum; otherwise reports feasible fallback. Kerf per cut, trim per end; identical stock lengths.
- Isolated simply supported rail, central static point load: elastic bending and deflection only. Fillet weld: uniform direct shear only. Material properties and allowable stress are user-entered assumptions; not recommendations. Quotation is illustrative user-supplied cost, markup and tax.
- STEP contains separate solids, not native feature history; DXF is a 2D top plan, not CNC instructions. The coordinate convention is origin at the outside lower-left frame corner, +X width, +Y depth and +Z up. Verify imported geometry, tolerances and joints independently.

## Run / QA
Open index.html or serve with a static HTTP server. Run node --test tests/check.cjs. Browser/CAD acceptance procedure: tests/acceptance.py. GitHub Actions runs these checks on PR. Proprietary CAD application imports require a separate licensed installation and are not certified by open-kernel tests.

## Deployment
Canonical main/apps/fabframe; gh-pages/apps/fabframe publishes static assets. https://trustnopeps.github.io/trustNOpeps/apps/fabframe/
