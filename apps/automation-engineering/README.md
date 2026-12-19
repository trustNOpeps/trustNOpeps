# Automation Engineering Lab

[Open the lab](https://trustnopeps.github.io/trustNOpeps/apps/automation-engineering/) · [Portfolio](https://trustnopeps.github.io/trustNOpeps/) · [Nine example projects](examples/)

How much production does a jam cost? A counter alone cannot explain a missed target. Run a simulated line, stop a station and inspect the event history, throughput and downtime. Then try a separate PLC exercise to see why clearing a fault must leave a machine stopped. Created for engineering education by Muhamad Hamka (haammkaki).

## Quick start

Open index.html in a modern browser, including offline after extracting the folder. No install, build, login or device credentials. For a stable local origin, serve the directory with a static HTTP server on loopback. Use Node 22 or newer to run `node --test core.test.cjs` in this directory. The portfolio root test command also discovers this file. Production serves the original HTML, CSS and scripts directly.

1. Choose **Production line**, then **Start**. Wait for three pieces. Inject Power lost. Note when the count stops. Clear cause, acknowledge and reset. Check that a separate Start is necessary. Export events before switching tabs.
2. **Control lab** offers a [tank, motor and thermal exercise](docs/control.md). Change the setpoint or gain, pin a trace and compare error, response and saturation.
3. In **PLC studio**, try the [scan exercise](docs/plc-execution-model.md). The editor drives its own virtual motor. Production cases have separate fixed state machines.
4. In **Signals & I/O**, select Temperature, use gain 0.5 and offset 25 on the −50 to 150 °C profile to get 0 to 100 °C. Try 12 mA, then 3 mA. Test the local register map and simulated ultrasonic gate separately. Case 07 connects distance, threshold, hysteresis, servo and LED. With 30 cm threshold and 3 cm margin, approach to 30, retreat to 32 then 34. Expect active, active, inactive. Missing echo clears the command. Compare with [Mechatronics Lab](https://github.com/trustNOpeps/Mechatronics-Lab).
5. In **Sizing & BOM**, compare motor power and torque, estimate cylinder force and enter a parts budget. Check the assumptions before using the numbers.

## Panduan singkat

Pilih Indonesia, lalu Proyek dan Impor JSON untuk membuka salah satu contoh dari folder examples. Di Lini produksi, mulai simulasi dan picu gangguan. Pulihkan penyebab, konfirmasi alarm, lalu tekan Reset. Pastikan mesin tetap berhenti sampai Anda memulainya kembali. Bandingkan waktu henti dan jumlah produk baik. Simpan log sebelum pindah modul. Di Lab kendali, ubah satu parameter setiap kali supaya pengaruhnya terlihat jelas.

Valid settings autosave on this browser origin. Use Projects for a new, renamed or duplicate configuration. Export JSON to transfer it. Import creates a new entry. Runtime history, in-flight parts, PLC memory, traces and uncommitted edits are temporary. Switching tools or language restarts the exercise. Alt + 1 to 5 changes tools. Print the current view to PDF, or export a snapshot as XLSX or CSV. ZIP contains settings and CSV. SVG and PNG apply to available diagrams. Snapshots include screen text, and numeric settings where available. Use each module’s data export for detailed time series.

## Release notes and handoff

First educational preview, December 2026. See [production methods](line.md), [verification and limitations](docs/verification.md), [requirements](docs/traceability.csv) and [research and commercial assessment](docs/research.md). No control hardware, plant network, physical validation or certificate. Do not use for protective functions, field wiring, procurement approval or commissioning real equipment.

The classic scripts register isolated modules in init.js. app.js handles navigation, schema v1, local project history, validation and cleanup. Legacy v0 settings maps can be converted on import. export.js packages Open XML and ZIP without a server. The runtime uses no third-party libraries. Contributions should add a failing reproducible test first, document units and compare to a separate reference. Report sensitive issues privately through GitHub if available. Do not publish credentials or plant records. Respect repository terms. Review rights before adopting MIT for original code and CC BY for original educational notes. No new license granted here.

Deploy by copying the runtime and examples to the same path on gh-pages. Review the root index change independently. Verify the published subpath and refresh. Roll back by reverting the specific Pages merge with parent 1 through a new PR, then revert the matching source merge if required. Preserve unrelated commits. Export local projects before reverting. Previous revisions are listed in the verification notes.
