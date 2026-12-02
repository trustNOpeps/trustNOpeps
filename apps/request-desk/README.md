# Request Desk V2 — Procurement & Quotation Workspace

[Live demo](https://trustnopeps.github.io/trustNOpeps/apps/request-desk/) · Independent local-first product by haammkaki.

## Workflow
1. Set project, company, RFQ reference, currency and notes.
2. Add or import up to 100 request lines from CSV or XLSX. Use the exported template; XLSX first sheet must use the four columns and values only.
3. Add up to 50 suppliers. Record one quotation per supplier with item unit prices, discount, shipping, tax, lead days and manually assessed quality and responsiveness.
4. Compare complete, responsive quotes using adjustable cost/lead/quality weights. A human selects the supplier and records status.
5. Print RFQ or evaluation to PDF; export evaluation CSV or native XLSX workbook (RFQ, comparison, quoted items, method), email/WhatsApp draft and versioned JSON backup. Restore v1 or v2 JSON. Data auto-saves locally where storage is available.

## Calculation contract
All quotes in one explicitly selected currency; changing currency while quotes exist is blocked. No FX conversion. IDR uses whole rupiah; USD/EUR/SGD/AUD/GBP two decimal places. Quantity accepts up to three decimals. Unit prices use integer minor units; round line extensions half-up, calculate discount on subtotal, then tax on discounted subtotal plus shipping; percentages are in basis points. Totals above safe integer limits are rejected. Blank price means incomplete; zero means explicit zero. No tax-law or financial approval claim.

Score = normalized weighted mean of cost, lead time and manual quality (0–100). Cost and lead scores are 100 × eligible minimum / supplier value; zero receives 100 (positive values score zero when minimum is zero). Only complete responsive quotes are ranked; weights need not sum to 100. Set criteria before evaluation. No auto award. Reference: [World Bank rated criteria](https://www.worldbank.org/ext/en/what-we-do/project-procurement/rated-criteria), inspiration only, not compliance.

## Privacy and limits
Browser localStorage is not encrypted; export backups. One active workspace; use named JSON backups for separate projects. Changing RFQ items clears quotes after confirmation. Cloud sync, inventory, approvals, live tax/FX, supplier portal and automatic sending are not implemented. SheetJS CE 0.20.3 is bundled locally for native XLSX (reused byte-identically from Tensile Desk). Imports are limited to 1 MB, one worksheet, 100 rows, and a 10-second worker timeout; formula/error cells are rejected. Use CSV if worker execution is unavailable on file://. User text uses DOM textContent; CSV formula-like cells are prefixed with an apostrophe (see [OWASP CSV Injection](https://community.owasp.org/attacks/CSV_Injection)); treat exports as untrusted and review in spreadsheet software. No client brand/data. Synthetic example only.

## Run/test
No external runtime calls or build step. Vendored SheetJS is Apache-2.0; see vendor/LICENSE and vendor/SHEETJS-NOTICE.txt. Serve this directory with python3 -m http.server 8000. Run node --test core.test.cjs, node --check app.js and node --check core.js. Browser acceptance workflow uses Playwright and exercises XLSX export/reimport. Source canonical here; portfolio mirrors must be synchronized before publication.
