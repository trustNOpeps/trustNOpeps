# PumpOps 4 | Pump system assessment

[Launch Studio](https://trustnopeps.github.io/trustNOpeps/apps/pumpops/studio.html) · [Energy & VFD](https://trustnopeps.github.io/trustNOpeps/apps/pumpops/) · [Benchmarks, standards and pilot criteria](pumpops-research.md)

For MEP design reviews and facility energy screening. All calculations run in the browser. Save a separate project per scenario before leaving. No telemetry, cloud account, manufacturer catalogue or commercial performance guarantee. ID and EN interfaces share SI field names, CSV keys and some English messages.

## Worked assessment

1. Open Studio. The two units reproduce the earlier synthetic V3 curve, B on standby. Water at 20 °C, atmospheric free surfaces 2 and 18 m above the pump, 10 m of 150 mm suction pipe and 100 m of 100 mm discharge pipe. At 80 m³/h the system needs 24.79178 m, while A supplies 44 m. The unthrottled result is about 115.318 m³/h at 33.873 m, 15.804 kW electrical. Do not report savings against an 80 m³/h alternative without equalizing service.
2. Edit boundaries, absolute or gauge kPa and local barometer. Use zero velocity at large free surfaces. For a closed loop specify pressure, elevation and velocity at the same reference node before suction losses. Supply measured custom fluid properties at the working temperature. Newtonian single-phase service only. A viscous fluid may need corrected vendor curves.
3. Enter one pipe per line in flow order. S or D, material label, length m, internal diameter mm, roughness mm, sum of fitting K and **additional** equivalent metres. Do not count a fitting twice. Include entrance, exit and valves explicitly. Material names never silently set roughness. Diameter comparison holds target flow, K and extra lengths constant. Recheck fittings and capital cost separately.
4. Download the CSV example. Keep the exact header. Use decimal points, one ID per physical unit and a source reference on every row. Enter flow m³/h, head m, efficiency %, NPSHr m or blank, speed %, trim % of original diameter, POR and AOR bounds at reference speed in m³/h, active 1 or 0. Repeat settings across the unit. Set every B row to 1 for series or parallel tests. Verify permissions, fluid, impeller, reference speed, test conditions and NPSH definition before use.
5. Inspect the predicted intersections, BEP samples, unit loads, stage combinations and suction conditions. Click a pipe to inspect it. Use chart controls to zoom, pan and save SVG. Print in the browser to PDF, save results as CSV/XLSX or JSON, reload project or assessment JSON. The report prints the selected view. Keep the inputs with the results.
6. Compare equivalent operating profiles in the VFD or lifecycle tools. The cost link transfers proposed grid kW only. Confirm duty independently. Trace each emissions factor to the applicable region and period. Import dated inspection data into Maintenance. Verify indicators with measurements and qualified personnel before maintenance decisions.

## Engineering basis

With Q converted to m³/s, v = 4Q/(πD²), Re = ρvD/μ. Darcy loss = [f(L+Le)/D + ΣK]v²/(2g). Laminar f = 64/Re, transitional interpolation from 2,000 to 4,000, then iterative Colebrook, with Haaland comparison. Water density and viscosity use [IAPWS liquid water](https://iapws.org/public/documents/fKF3T/LiquidWater.pdf) near 0.1 MPa with [saturation pressure](https://iapws.org/public/documents/6dGkr/Supp-sat.pdf). Zero °C uses triple-point vapour pressure. Verify pressure effects beyond ambient. SG uses 1000 kg/m³ as reference.

TDH = Δz + Δp/(ρg) + Δ(v²)/(2g) + Σloss. EGL at segment ends is gauge total head including pump rise, HGL subtracts local velocity head. Intermediate elevations are required for local pressure interpretation. NPSHa = (p1 absolute − pv)/(ρg) + z1 + v1²/(2g) − suction loss. Minimum source elevation uses current flow and specified reserve only. Check the full operating envelope, intake geometry, uncertainty, temperature and vendor requirements. Joukowsky Δp = ρaΔv assumes sudden full arrest. No reflection, valve history or transient solver.

Piecewise-linear curves, bounded sign scans and bisection. Tangencies between samples may be missed. A unique root does not prove stability. Series adds heads at equal flow with zero interstage loss. Parallel adds flows at common head with ideal check valves and zero branch losses. Check casing pressure, reverse flow, isolations and sequencing. Stages follow active CSV order, no automatic switching. Single mode uses first active unit. Ranking considers each unit individually, including standby. Score = η percent × min(Q/Qd,Qd/Q), gated by duty tolerance, positive duty, known power, complete POR and AOR bounds, operation inside AOR, and a positive NPSH margin meeting the specified reserve. Outside POR still requires review. Sample BEP can differ from the true peak. No shutoff power estimate. Size motors against maximum absorbed power, service factor and site derating.

### Equal service comparison

In Studio, Valve vs VFD evaluates each candidate separately, including standby. Both cases deliver the design flow Q against the same system head. Exclude the control valve from pipe losses. The fixed baseline runs at the entered speed without drive losses (only appropriate for a mechanically fixed baseline). The valve dissipates Hpump(Q) − Hsystem(Q). For a drive, solve s² Hpump(Q/s) = Hsystem(Q) for the speed fraction relative to that baseline. The displayed speed is percent of original rpm. Interpolate efficiency at Q/s and apply the entered motor and drive efficiencies. A negative delta means the drive uses more power. Multiply kW difference by hours only for this duty. Use measured data for actual savings.

The search stops at the last supplied flow or the 1% input guard. It rejects rising curves, insufficient head, known AOR violations and known baseline suction deficits. Missing limits do not prevent an exploratory comparison. Confirm the speed range, cooling, NPSHr and operating limits before selection. At Q = 48 m³/h on the analytical test curve H = 60 − 0.5Q, a 19.2 m system needs 16.8 m throttling or 80% speed. This is a test fixture.

Speed 1–100% and trim 95–100% are input guards only. Flow scales by their product as fractions, head by its square, efficiency assumed unchanged. Validate against vendor limits. NPSHr withheld after scaling. Hydraulic kW = ρgQH/1000. Divide by pump, motor and drive efficiencies as fractions to estimate grid input.

Network uses a separate steady Hazen–Williams water model. Independent demand snapshots do not simulate tank storage, controls or transients. INP is an interchange export, native EPANET execution unverified. No coupling of network and pump solver. Do not infer acceptance, certification, real savings or confirmed faults.

## Verification and recovery

Run `node --test tests/pumpops*.cjs` from repository root with Node 22+. Serve `python -m http.server 8000 --directory apps/pumpops`. With Playwright and Chrome installed run `python scripts/pumpops_v3_qa.py http://localhost:8000/` for byte checks and both browser suites. Local Chrome checks cover 320–1920 px, data round-trip and print. Numerical tests include IAPWS, Hagen–Poiseuille, analytical intersections, network conservation and discounted cash flow. Retain actual duty readings and independently check supplier curves before a supervised pilot.

Rollback by reverting the scoped PR and restoring only the changed PumpOps files from the preceding gh-pages commit, preserving unrelated projects. Run the same byte and browser checks after recovery.

---

## Legacy PumpOps V3 — Industrial Energy & Retrofit Assessment Studio

[Live engineering workbench](https://trustnopeps.github.io/trustNOpeps/apps/pumpops/) · [Canonical source](../apps/pumpops/)

## Problem and scope
Facility engineers and students need to compare pumping energy at a comparable service duty before committing to a field assessment. PumpOps is a browser-local preliminary calculation, not a pump selector or monitoring system.

## Two independent workspaces
- Fixed-duty calculator (retained from V2.2): identical Q, H and hours, user pump and motor efficiencies, annual electricity cost, tariff sensitivity, NPV and simple payback.
- Curve/VFD assessment: baseline and retrofit reference curves, units (m³/h, L/s, US gpm; m or ft), optional efficiency column, explicit provenance and synthetic/user data classification. Up to 200 curve points; up to 24 duty profiles with combined hours ≤8,760.

## Engineering method
- Piecewise-linear interpolation of non-increasing head versus strictly increasing flow. No extrapolation. An intersection is sought only in the scaled pump's supplied flow domain; out-of-domain and ambiguous flat/coincident cases are rejected. Nonmonotonic curves are not supported.
- System head = static head + (Ksystem + Kthrottle) Q² with Q in m³/h and K in m/(m³/h)². Profiles use a common useful system curve and independently entered baseline/retrofit throttle losses. The model assumes a single centrifugal pump, steady incompressible flow, fixed fluid density, and quadratic friction.
- At speed ratio s, reference pump Q scales by s, H by s². Pump efficiency is interpolated at the homologous point or uses a declared constant fallback; unchanged homologous efficiency is an approximation. Motor and drive efficiencies are user-supplied constants. Actual electrical kW = ρgQH / (1000 × ηpump × ηmotor × ηdrive), with Q converted to m³/s. No speed-cubed savings shortcut.
- A profile is comparable only when both predicted flows are within the chosen 0.1–2% tolerance of required flow and of each other (relative to required flow). The common system curve represents service head; additional throttle losses are not useful service. If any profile fails, annual savings, NPV and payback are withheld; duty results remain visible. The tolerance is an analytical convention, not an engineering acceptance standard.
- Annual energy sums kW × hours over profiles; cost sums energy × tariff. Annual net saving includes user-entered net O&M. NPV uses constant annual end-of-year cash flows; payback only for positive savings, undiscounted lifetime ROI only for positive CAPEX. Tariff sensitivity ±20%; optional user-supplied kg CO₂e/kWh factor (zero means not applied).

## Reproducible synthetic example
Same illustrative reference pump: (Q m³/h, H m, η %) = (0,60,45), (100,40,78), (200,0,50). The normal-demand profile has static head 12.8 m and Ksystem 0.002; baseline 100% speed, Kthrottle 0.002875; retrofit 80% speed without throttle. Both intersections are Q=80 m³/h; baseline pump head 44 m and retrofit pump head 25.6 m. The second profile uses 64% speed at 64 m³/h. These are synthetic equations, not manufacturer's curves or field measurements.

## Workflow
Edit or import each curve CSV with header flow,head or flow,head,eff_pct; select units and describe provenance. Download the profile template; enter explicit hours, tariff, static head, K, required flow and speeds. Calculate; inspect curves, duty table and comparable-service gate. Export CSV, native XLSX workbook (assessment, inputs, both curves and sensitivity), JSON report, print/PDF and project backup/restore. The old fixed-duty calculator has its own CSV/print. Local processing, no account or API. No automatic persistence: export before leaving. Excel library SheetJS CE 0.20.3 is bundled under Apache-2.0 with notice and license.

## Validation and limits
Analytical tests cover curve interpolation, conversions, operating intersection and boundaries, no/ambiguous intersection, speed scaling, static-head barrier, efficiency interpolation, equal-service gate, annual hours, financial calculations, backup and CSV safety. Automated Chromium tests cover 320/390/768/1440, fixed-duty regression, imports, exports, restore and print. See [CI](https://github.com/trustNOpeps/trustNOpeps/actions/workflows/pumpops-ci.yml) and [live QA](https://github.com/trustNOpeps/trustNOpeps/actions/workflows/pumpops-live.yml); check exact run conclusions.

No NPSH/cavitation, minimum flow, BEP/allowable operating region, motor loading, pump control dynamics, transients, parallel pumps, uncertainty, taxes, inflation, financing, deterioration or site validation. Confirm manufacturer speed limits and performance, measured flow/head/kW, service requirements and equipment constraints before decisions. No commercial adoption, certified design or measured savings claimed.

## References
- [Hydraulic Institute: pump system operating point](https://datatool.pumps.org/pump-fundamentals/combined)
- [Hydraulic Institute: system curves](https://datatool.pumps.org/pump-fundamentals/sys-curves)
- [Hydraulic Institute: pump curves](https://datatool.pumps.org/pump-fundamentals/pump-curves.html)
- [U.S. DOE: pump systems](https://www.energy.gov/cmei/ito/pump-systems)
- [ORNL MEASUR pumping system assessments](https://industrialresources.ornl.gov/measur/suite/docs/group__pumping__system__assessments)

Canonical main/apps/pumpops; deployed unchanged in gh-pages/apps/pumpops. No hosting migration.
