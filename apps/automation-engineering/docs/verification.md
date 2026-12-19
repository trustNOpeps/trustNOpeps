# Verification record • 19 December 2026

## Scope and baseline

The main profile previously featured four engineering entries. Mechatronics-Lab documented ultrasonic servo simulation and Mechlabs described a mechanical learning workbench. No automation app was found at the target path on main. The portfolio uses a separate published branch. The new link extends the existing Mechatronics row without changing the seven scene structure, registered IDs or numbering. No backend or plant network is needed for the exercises.

Baseline main 62ab7cd743b1b246eb8caa4b1bc3017debfeaa93, gh-pages f327b179ce50bdf4cc65a7da1ed173a1f807429a. GitHub API branch review and path checks were used because direct git DNS resolution failed. This was a targeted audit, not an exhaustive inspection of all repositories. [Pages change](https://github.com/trustNOpeps/trustNOpeps/pull/17).

## Independent checks

Node v24.20.0, Windows. 49 passing assertions grouped as 10 production tests, 12 control, 13 PLC, 8 instrumentation and 6 sizing tests. Run node --test core.test.cjs for details. All examples are simulations.

| ID | Input and independent reference | Observed / acceptance |
|---|---|---|
|01|T = (mA − 4) × 100 / 16, 12 bit ADC. Signed profile gain 0.5, offset 25|4, 12, 20 → 0, 50, 100 °C exactly. 3.99 and 20.01 flagged|
|02|π(0.05 m)²/4 × 600000 Pa|1178.10 N ±0.005 N ideal, 90% efficiency reduces usable force|
|03|1500 W / (1500 rpm × π / 30)|9.5493 N·m ±0.00005|
|04|120 × 50 Hz / 4 poles|1500 rpm synchronous, slip separate|
|05|Zero initial state, unit step at t = τ = 2 s|0.63212056 rounded. Absolute difference from 1 − exp(−1) below 1e−13|
|06|ζ = 0.5, ωn = 2 rad/s, analytical underdamped step|16.3021% overshoot, peak 1.82 s, last 2% crossing sampled at 4.04 s. See control notes for convergence|
|07|TON, TOF and TP scan arrays at 100 ms|Exact Boolean sequences, zero and non-aligned presets checked|
|08|E-stop, release, acknowledge and reset|Commands inhibited until deliberate restart. No physical stopping time modeled|
|09|270000 of 300000 ticks up, 8550 parts, 171 rejected, 30 ticks per ideal cycle|0.9 × 0.95 × 0.98 = 83.79% exactly at displayed precision|
|10|Same tank preset and noise seed|Identical sample arrays on repeated execution|

## Browser and export evidence

Chrome 159, desktop engine. Five modules opened at 320, 360, 390, 412, 768, 1024, 1280, 1366, 1440, 1920 and 2560 CSS pixels. No document overflow detected. Indonesian tab switching, simulated E-stop recovery, PLC step, all nine JSON imports and reload tested. Invalid syntax, wrong version and bad line configuration rejected. Conveyor JSON, CSV, SVG, PNG, XLSX and ZIP downloads succeeded after allowing local image blobs. OpenPyXL opened 85 worksheet rows in the sample and Python ZIP verification passed. Chrome produced an A4 PDF. Pagination for all scenarios, Excel desktop and hardware remain unverified.

## Limits and follow-up

Tested submodels are independent. No configurable common PLC backplane, freeform plant editor, full FBD, vendor compiler, arbitrary piping solver, external fieldbus, industrial historian or certified safety model. Real motor losses, pneumatic compressibility, process uncertainty and sensor installation require field data. ESP32 toolchain absent. AVR compiler failed Windows DLL relocation even on version query. No board test. No customer interviews or sales. See the [research notes](research.md) for pricing hypotheses and stop criteria.

Local settings are plaintext. Avoid sensitive data, export backups and use a separate origin for confidential work. No external script, dynamic code execution or runtime API calls. CSP limits script origins and blocks connections. Schema and size checks reduce import risk. No independent penetration test. No screen reader audit, Firefox/Safari validation, Lighthouse score, hardware timing bound or universal translation review. Technical tokens and some diagnostics use English. Release decision is a learning preview, pending integrated commissioning tests, broader browser checks and customer validation.
