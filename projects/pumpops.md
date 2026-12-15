# PumpOps V3 — Industrial Energy & Retrofit Assessment Studio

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

## Reproduce the example

Load the synthetic example. Record the operating point for each period, then compare the sum of baseline kWh minus retrofit kWh with the reported difference. Reject missing service equivalence before interpreting payback. A real assessment needs a measured duty profile.

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/apps/pumpops/`. Run `node --test scripts/study-examples.test.cjs` with Node.js 20+ from the root. The fixtures check calculation logic only.
