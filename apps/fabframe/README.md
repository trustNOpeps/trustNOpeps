# FABFRAME 4.1

[Open the planner](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) · [Case study](../../projects/fabframe.md)

Plan one rectangular stand or bench made from square hollow sections. Set the outside dimensions, choose one to three levels of rails and inspect the projected frame. The cut list, stock allocation, mass, cost and CAD exports use the same member coordinates. English and Indonesian are available throughout the interface. No account or third-party runtime is required.

## Compare structural options

[Frame model, load conventions, benchmarks and limitations](docs/analysis.md)

Choose the force location, anchorage and gravity, then compare the three layouts under the same external load. Review the nodal movement, member stresses, reactions and first elastic buckling mode. For repeated proportional loading, select an example or specify an S–N curve. The analysis JSON includes the inputs, equilibrium residual, mesh and member results. The CSV uses the drawing IDs. These are preliminary estimates. Neither the global model nor the separate rail and weld panels establish a safe working load.

Open **Wall buckling and second-order response** to inspect the plate estimate and include geometric nonlinearity. Enter a measured initial mode amplitude to compare both signs. Select a converged branch in the plot. The optional report page includes the results. Version 4 projects load with linear analysis by default if these fields are absent.

Under **Fatigue**, paste signed weld toe stress pairs, measured displacements or anonymized paid pilot outcomes. Each tool exports a separate JSON with the source and calculation. Data stays in the open page until cleared or replaced. Save before changing language or project.

## Try a small job

Start with 600 × 400 × 700 mm, 30 × 30 × 2 mm mild steel and two rail levels. The four legs are 700 mm long. Four rails measure 540 mm and another four measure 340 mm. The total is 6,320 mm and the ideal mass is 11.113 kg. For two 6 m bars the plan reserves 36 mm for cuts and 20 mm for end trims. The two remaining lengths are 320 mm and 5,304 mm. Compare alternative bar lengths under **Cut plan**. Update the price for the actual stock before using the estimate.

## File handoff

* **Save JSON** preserves parameters for later editing. Versions 2, 3 and 4 are readable. The active valid project is stored locally, so keep separate copies when changing projects or devices.
* **Workshop ZIP** includes STEP solids, a top view DXF, a dimensioned SVG with member origins, a cut CSV and notes. It omits the quote and editable project. The drawing still includes the project name and revision.
* **Full ZIP** adds the editable JSON, quote CSV, FreeCAD macro, calculation results and manifest. The manifest maps the M01… member IDs to STEP solids in order. Coordinates are in millimetres from the front left floor corner, with X right, Y back and Z up.
* **Print / PDF** includes the layout, cut plan, assumptions, estimate and checks. STEP carries separate solids. Use the FreeCAD macro for editable boolean features. DXF is a 1:1 top projection, not a CNC toolpath.

## What the numbers mean

* Ideal sharp corners, square cuts and butt joints. Rails fit between four full-height legs. The lower level starts at 100 mm and the optional middle level at half the height rounded down to a millimetre. Weld volume, corner radii, coatings, fixtures and manufacturing tolerances are excluded.
* The optimizer searches for the fewest equal-length bars, with one kerf per piece and trim at both ends. The interface identifies a bounded search fallback. It does not combine different stock lengths, optimize reusable offcuts or choose a supplier.
* The selected material determines density. Changing material clears the elastic modulus, yield strength and weld allowable. Supply values for the actual grade and process. An individual simply supported rail carries a static midspan point load. The weld check assumes equal legs and uniform direct shear with an independently entered force. These checks cannot rate the frame or establish compliance. Verify weld details, load paths, buckling, fatigue and stability independently.
* IDR amounts are examples. Total equals stock, labour, finishing and delivery costs plus a markup on cost and tax on the subtotal. The model does not assign resale value to unused stock.

## Run and verify

Open index.html directly or serve this directory with a static server. There is no build step. From the repository root run:

```sh
node --test apps/fabframe/tests/check.cjs
python apps/fabframe/tests/acceptance.py
```

The [release workflow](../../.github/workflows/fabframe-acceptance.yml) pins the CAD and browser dependencies. The acceptance test checks Chromium downloads, archive integrity, member IDs, STEP geometry with Open CASCADE, DXF with ezdxf and macro syntax. The GUI test executes the generated FreeCAD macros in Xvfb and checks both outputs. A separate [Windows script](tests/native-cad.ps1) inspects imports in running installations of AutoCAD or SOLIDWORKS. See the engineering notes for prerequisites.

Canonical source lives on main. The eleven static files in gh-pages/apps/fabframe publish the app. Roll back a release by reverting its scoped commit on each branch, leaving unrelated portfolio paths unchanged.
