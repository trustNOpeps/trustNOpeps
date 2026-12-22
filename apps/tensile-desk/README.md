![Tensile Desk synthetic tensile analysis](https://raw.githubusercontent.com/trustNOpeps/Tensile-Desk/main/preview.jpg)

[Bahasa Indonesia](https://trustnopeps.github.io/trustNOpeps/apps/tensile-desk/?lang=id) · [English](https://trustnopeps.github.io/trustNOpeps/apps/tensile-desk/?lang=en)

# Tensile Desk

**A local-first material-testing research workbench.** Import force–extension data, explicitly map columns and units, calculate engineering stress–strain, select a regression range for Young's modulus, compare specimens, and export reviewable results.

No account, API key, server, telemetry, or uploaded data is required.

## What it does

- Imports CSV, TXT, XLS, and XLSX data in the browser. CSV supports commas, semicolons, tabs, and quoted cells.
- Requires an explicit force-column, extension-column, and input-unit mapping before analysis.
- Converts N, kN, or lbf; mm, cm, m, or in; and mm², cm², m², or in² to SI-derived working values.
- Calculates engineering stress (`MPa`), engineering strain, and strain (%), retaining acquisition order.
- Computes engineering UTS as the maximum supplied engineering-stress point.
- Fits `σ = Eε + b` by ordinary least squares over the point-index range selected by the user and reports `E`, intercept, point count, and `R²`.
- Compares up to 20 analyzed specimens, including mean and sample standard deviation (`n − 1`) for UTS and fitted modulus.
- Exports the current plot as PNG, all summaries and data sheets as XLSX, and a browser print/PDF report.
- Saves a project to browser storage and supports portable JSON backup/restore.
- Includes a clearly labelled synthetic example, never presented as experimental material data.

## Language and exports

Pilih **ID** atau **EN** di bagian atas halaman. Pilihan bahasa tersimpan di browser. Anda dapat berganti bahasa tanpa kehilangan data atau mengubah satuan. Nama lembar dan judul kolom Excel mengikuti bahasa saat ekspor. Gunakan cadangan JSON untuk melanjutkan analisis di perangkat lain.

Select **ID** or **EN** at the top of the page. The browser remembers your choice. Changing languages preserves the current data, units and fit range. Excel sheet names and column headings follow the selected language. For the original English workbook schema, select EN before exporting. Project backups use the same JSON format in either language.

## Worked example

Choose **Contoh sintetis** to load 11 points. With 10 mm² and 50 mm, the 3,000 N peak gives 300 MPa. Select points 0–6 and apply the range for a 200 GPa linear fit. A high R² alone cannot establish elasticity. Keep the original export and check the strain channel before reporting a result.

The table excludes built-in examples from statistics when measured inputs are present. A missing fit has no modulus and does not contribute to the modulus mean. Check the two sample sizes. Loaded files are limited to 5 MB, 100 columns and 2–5,000 data rows. Use ungrouped numbers and semicolon delimiters for decimal commas. Use trusted files only.

[Review evidence and rollback](https://github.com/trustNOpeps/Tensile-Desk/blob/main/RELEASE.md) · [Engineering references and commercial pilot](RESEARCH.md)

## Method

Engineering stress and strain use the original specimen geometry:

```text
σ = F / A₀            (N/mm² = MPa)
ε = ΔL / L₀           (dimensionless)
E = slope of σ vs ε   (MPa; displayed in GPa)
```

The analyst—not the app—chooses the fit interval. `R²` is a goodness-of-fit indicator, not evidence that the selected region is physically elastic or that a test is valid. Use a suitable strain measurement and enough well-resolved points in the intended linear region.

## Important boundaries

Tensile Desk is an educational/research aid, **not** a certified laboratory information system. It does not claim compliance with ASTM, ISO, or any other test method; determine yield strength; apply extensometer verification, machine-compliance/toe correction, or uncertainty analysis; or validate specimen preparation, test rate, calibration, or material condition. Engineering stress is based on original area and is not true stress.

ASTM E8/E8M describes metallic-material tension tests and notes that standardized specimen data may not represent all end-product or in-service behavior. ISO 6892-1 discusses linear regression over a selected range and the need to assess fit quality. Consult the applicable licensed standard and laboratory procedure rather than treating this app as a standard implementation.

## Input workflow

1. Enter initial area and gauge length, choosing their units.
2. Choose a CSV/XLSX file or paste tabular data, then select **Baca & pilih kolom**.
3. Explicitly select the force and extension columns and their source units.
4. Select **Tambahkan hasil**. Update the regression start/end point indices and click **Terapkan rentang**.
5. Choose **Input baru** to clear the draft before changing name/geometry/data and analyzing again. Use **Buka** to review a saved curve independently of the input form. Each analysis appends a new result.
6. Save locally, back up JSON, or export PNG/XLSX/print-PDF.

Malformed cells, missing mapping, invalid geometry, negative inputs, nonfinite values, mismatched mapping, and more than 5,000 imported rows are rejected rather than silently discarded.

## Local use and testing

Open `index.html` in a modern browser. The bundled SheetJS Community Edition distribution enables XLS/XLSX import/export offline after download; it is Apache-2.0 licensed and its notice is retained in `vendor/SHEETJS-NOTICE.txt`.

Run calculation tests with Node.js 20+:

```sh
node --test core.test.cjs
```

The unit suite covers numerical fixtures, unit conversion, regression/R², UTS/sample SD, CSV variants, malformed input, invalid units/mapping, zero geometry, and degenerate regression.

## Sources

- [ASTM E8/E8M scope and significance](https://store.astm.org/standards/e8_e8m) — background only; the application does not implement or certify this standard.
- [ISO 6892-1:2019 public preview](https://www.psqca.com.pk/DPS/mechnicalDFPublicReview/PS-ISO6892-1_2019.pdf) — discusses regression-based modulus determination and measurement limitations.
- [U.S. DOE materials-science handbook](https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1017-93_VOL1.pdf) — stress, strain, and slope relationship.
- [SheetJS CE license](https://docs.sheetjs.com/docs/miscellany/license/) — bundled dependency, Apache-2.0.

## Structure

- `core.js` — validated, dependency-free calculation and statistics layer.
- `app.js` — browser import, rendering, storage, and export interactions.
- `core.test.cjs` — Node numerical and malformed-input fixtures.
- `vendor/` — unmodified offline spreadsheet library and attribution notice.

Independent learning project created for the **haammkaki** portfolio with AI-assisted implementation. It is not evidence of laboratory accreditation, commercial deployment, or professional certification.
