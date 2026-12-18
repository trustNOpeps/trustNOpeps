# FABFRAME 4.1 · engineering notes

[Open the analysis panel](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/#structure) · [Solver](../frame.js) · [Numerical checks](../tests/check.cjs) · [File acceptance](../tests/acceptance.py)

## Which assumptions matter most?

A bolted stand and a stand resting on a floor behave differently. Both support options in this model restrain all three translations at every foot. Fixed feet also restrain rotations. Pinned feet release the rotations. A negative vertical reaction means that the model requires an anchor in tension. A loose foot could lift, change the load path and invalidate the result.

The initial case assumes centred connections, fixed feet, 500 N down at the front rail midpoint, self-weight and a 2 mm displacement criterion. These are illustrative inputs. The isolated rail and direct shear panels use their own loads. They do not verify connections in the global solution.

### Model and sign conventions

* Use N, mm, MPa, N·mm and radians. X points right, Y back and Z up. The downward input has a positive sign for a downward force. The JSON force vector and the reactions follow global axes. A shared force is divided between the four top joints.
* Four nodes per corner set define the rail levels. The column centrelines end at H − s/2. Horizontal centreline spans are W − s and D − s. The cutting lengths W − 2s and D − 2s remain separate. Each centreline span has four two-node Euler–Bernoulli elements and each node has six degrees of freedom. The joints are rigid. Transverse shear deformation, rigid end zones and joint deformation are omitted.
* A = s² − (s − 2t)². I = [s⁴ − (s − 2t)⁴]/12. G = E/[2(1 + ν)]. J ≈ t(s − t)³ is the thin-wall torsion approximation. The member stiffness uses EA, EI in two planes and GJ. Check short spans, thick walls, real corner radii and section data separately.
* Gravity distributes the actual cut mass along each idealized member length at 9.80665 m/s². Consistent transverse loads include end moments. The static problem K u = F uses a Cholesky factorization after applying support conditions. Reported stresses are sampled at element ends. The extreme normal stress magnitude is |N|/A + (|My| + |Mz|)s/(2I). This excludes shear, torsional stress, weld concentrations and local effects. Peak translations are nodal values.
* The equilibrium check sums external forces, reactions, applied couples and moments about the origin. The larger of the resultant force and the resultant moment divided by the largest outside dimension is normalized by external force magnitude plus weight, with a 1 N floor. Relative imbalance above 10⁻⁶ blocks the result.

### Elastic stability

The solver assembles the consistent flexural geometric stiffness H using the average axial force of each element, compression positive and tension stabilizing. It brackets the first positive loss of definiteness of K − λH, then recovers a mode by shifted inverse iteration. The mode is drawn with arbitrary amplitude. No mode is reported if compression is negligible or a positive root cannot be resolved within the search interval.

The entire reference pattern scales, including gravity. λ is neither a design resistance nor an allowable payload multiplier. Nominal yielding may occur much earlier. The eigenproblem excludes wall modes, torsional instability, residual stress, imperfections and contact. Small displacements and linear elastic behaviour are assumptions, even if an input exceeds the warnings.

### Wall check and second-order response

The separate wall estimate uses σcr = 4π²E(t/b)²/[12(1−ν²)] for a long, flat, simply supported elastic plate with b = s−2t. The largest **compressive** fibre stress in the linear member results is applied uniformly. The estimate omits corner restraint, interaction between walls, weld residual stresses and inelastic local buckling. A plate estimate above yield cannot justify an increase in allowable stress. For the default 30 × 2 section σcr ≈ 4278 MPa, far beyond the 235 MPa yield input. Consult the governing design rules or an independently validated shell model.

Select second order to solve for incremental displacement of a stress-free imperfect frame. The user amplitude is the maximum translational norm of the initial mode in mm. Rotations use the same scale. Both signs are solved when the amplitude is nonzero. The mode is one trial shape. It cannot capture arbitrary fabrication tolerances or multiple interacting modes.

For each element let u be the incremental local DOFs, i the initial imperfection and H the unit compressive geometric matrix. The axial extension is e = u₆ − u₀ + iᵀHu + ½uᵀHu (zero-based indexing). The membrane energy EA e²/(2L) replaces the linear axial energy. The solver differentiates this expression twice for the consistent tangent. Bending and torsion remain elastic. Four equal load increments scale gravity and applied force together. Newton iterations require a positive definite tangent and scaled residual below 10⁻⁷ in at most 16 iterations per increment. The force residual includes moment components divided by the tube width. The solver withholds an unconverged branch and refuses a requested imperfection without a resolved mode.

Movement is relative to the unloaded imperfect geometry. The peak normal stress uses axial force EA e/L and end moments from the elastic bending law and consistent weight loads. The default plot, reaction tables, nominal fatigue and layout comparison use the linear baseline. Select each converged branch in the diagram to see incremental movement. JSON frame.second records the branches. Rotation above 0.1 rad is a review prompt, not a design criterion. This formulation assumes moderate rotations. It does not follow snap-through, large rigid rotations, plastic collapse, changing contact or welded shell deformation.

The tests check the tangent by central differences, axial shortening under symmetric load and a sinusoidally imperfect, pin-ended column. For initial amplitude 2 mm and P = 0.5 Pcr the analytical additional midspan deflection is 2 mm. The 12-element numerical result must agree within 0.0001 mm.

### Fatigue

Fatigue is off until a curve is selected. The example uses a synthetic reference of 80 MPa at 2 million cycles with slope 3. It assigns no material or code classification. Custom mode requires a stress **range** at a reference life and a positive slope magnitude. Use a curve for the actual detail, stress ratio, environment and applicable range. All members share one curve.

The two blocks scale all external forces proportionally with fixed gravity. For each block, Δσ = (maximum multiplier − minimum multiplier) × the peak variable normal stress. A reversal from −1 to +1 doubles the range. With N = Nref (Δσref/Δσ)^m, the linear damage sum D = Σ n/N reaches the assumed limit at 1. Constant weight affects the elastic-range screen but cancels from each range. The estimate is suppressed if a cycle endpoint reaches nominal yield. Damage below 1 gives no guarantee of service life. The nominal calculation omits rainflow counting, mean-stress correction, endurance limit, multi-slope behaviour, weld toe stress, multiaxial fatigue or sequence effects.

### External evidence

In section 05, choose a data type and give the data source a traceable identifier. Paste comma-separated pairs without a header. Decimal points are required. Save the separate JSON before changing language or project. This panel never uploads observations. Sample inputs in the tests are synthetic.

* Weld toe. Use simultaneous signed normal surface stresses perpendicular to the toe at 0.4t and 1.0t for a compatible type a detail. The extrapolated history is (5σ₀.₄ − 2σ₁)/3. The calculation removes duplicates and monotonic interior points, counts rainflow cycles with residual half cycles and accumulates single-slope Miner damage for that record. A 0,0 → 60,30 → 0,0 MPa history produces one 80 MPa cycle. Use a verified matching curve over all observed ranges. Check the detail category, thickness, mesh, residual stress, environment, root failure and multiaxial loading separately. Do not extrapolate member stresses or substitute the nominal example curve.
* Test correlation. Each row gives a zero-based mesh node ID and measured vertical travel in mm. Confirm the same coordinates, anchors, load history and gravity baseline. Residual = linear prediction minus reading. RMSE gives the root mean square of those residuals. Record calibration, uncertainty, load case and specimen ID. A qualified reviewer must specify acceptance criteria before testing.
* Paid pilots. Use price in IDR and 1 or 0 for each closed offer, one independent decision per buyer. Review comparable groups separately. A conversion ratio describes only those decisions. It cannot establish market demand by itself.

### Verification

1. Run `node --test apps/fabframe/tests/check.cjs` at the repository root. Tests include axial, torsional and bending cantilever solutions, the [nine historical reference cases](independent-validation-2026-11-29.md), pinned and fixed reactions, gravity, symmetry, mesh sensitivity, a two-block fatigue example, and three isolated column benchmarks against π²EI/(KL)².
2. The browser checks the oriented shell edges, volume, dimensions, rail contact, overlaps and cut IDs before CAD export. This validates the source mesh and assembly. The release tests independently reopen the generated STEP and DXF files, measure each solid and inspect the hollow interior. Those checks cover representative cases. Always inspect a new job in the target application.
3. Run the [browser and kernel suite](../tests/acceptance.py) with the pinned dependencies in the release workflow. Set FABFRAME_CAD_DIR to a new folder to retain the four STEP fixtures and manifests. With the FreeCAD Python modules on the path, run `python apps/fabframe/tests/freecad_check.py PATH_TO_FIXTURES` to import them and save and reopen FCStd documents. The separate GUI test launches FreeCAD in Xvfb, selects the export folder through Qt, runs each browser-generated macro and reopens its native and STEP outputs.
4. Before making a real stand, verify the load locations and combinations, support details, material certificate, applicable design rules, weld procedure, clearances and physical measurements. Neither passing tests nor a low calculated utilization certifies a design.

### Independent numerical cross-check

[The reference calculation](../tests/reference.py) reads the exported analysis JSON. It reuses the mesh and application points but constructs stiffness and load terms separately by three-point Gauss quadrature. NumPy solves the dense equations, then diagonalizes the symmetric, Cholesky-transformed geometric matrix. The test compares all nodal translations, all six reactions at each foot and the lowest positive buckling factor. The relative tolerance on the multiplier is 2 × 10⁻⁶. This validates the implementation against a separate solution of the same idealized model. Neither implementation models real connection flexibility.

Run `python apps/fabframe/tests/reference.py fabframe-analysis.json` with NumPy installed to check one exported result. To reproduce the 54-case sweep across three layouts, two support models and nine load positions, run the following command from the repository root.

```sh
node apps/fabframe/tests/sweep.cjs | python apps/fabframe/tests/reference.py --sweep
```

### Native CAD checks on Windows

Extract the full package. Open plan.dxf in AutoCAD and frame.step as a multibody part in SOLIDWORKS. Keep the matching document active. Run each command in Windows PowerShell 5.1 at the repository root, replacing the manifest path with the one from that package.

```powershell
.\apps\fabframe\tests\native-cad.ps1 -Application AutoCAD -Manifest .\manifest.json
.\apps\fabframe\tests\native-cad.ps1 -Application SolidWorks -Manifest .\manifest.json
```

The script reads the running COM application. AutoCAD checks units and all 32 FRAME line endpoints. SOLIDWORKS checks solid count and sorted volumes. Check the returned document title and manifest hash, then inspect placement, tolerances and joint clearances separately. These commands require installed applications. Script syntax checks alone provide no evidence of successful imports.

### References

* [MIT OpenCourseWare, plate buckling](https://ocw.mit.edu/courses/3-054-cellular-solids-structure-properties-and-applications-spring-2015/9a61d6b13da64cbfe1f642e4747951eb_MIT3_054S15_L5_outpl_trans.pdf)
* [IIW fatigue recommendations, structural hot spot stress extrapolation](https://svv.cz/files/IIW182307FatigueRecomm20121017.pdf)
* [COMSOL cycle counting and cumulative damage](https://doc.comsol.com/6.3/doc/com.comsol.help.fatigue/fatigue_ug_sme.4.25.html)

* [OpenSees elastic beam-column formulation](https://opensees.github.io/OpenSeesDocumentation/user/manual/model/elements/elasticBeamColumn.html)
* [FEniCS elastic buckling benchmark](https://comet-fenics.readthedocs.io/en/latest/demo/beam_buckling/beam_buckling.html)
* [Abaqus eigenvalue buckling assumptions](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEANLRefMap/simaanl-c-eigenbuckling.htm)
* [COMSOL Fatigue Module guide](https://doc.comsol.com/6.3/doc/com.comsol.help.fatigue/FatigueModuleUsersGuide.pdf)
* [SCI fatigue detail guidance](https://steelconstruction.info/upload/Wiki-Files/c/c8/SCI_P356.pdf)
