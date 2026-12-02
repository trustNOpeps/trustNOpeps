# Request Desk — independent procurement workspace

[Live app](https://trustnopeps.github.io/trustNOpeps/apps/request-desk/) · [Canonical source and methods](https://github.com/trustNOpeps/Request-Desk)

## Problem
Small teams need to prepare consistent RFQs, record comparable supplier offers, and document cost and qualitative criteria without assuming catalogue prices or sending orders automatically.

## Implementation
Local-first HTML/CSS/JavaScript, an RFQ editor, supplier directory, per-item quotations, explicit single-currency minor-unit rounding, tax and discount inputs, manual responsiveness and quality, normalized weighted evaluation, workflow stage and manual choice. Native XLSX uses locally bundled SheetJS CE 0.20.3 (Apache-2.0); CSV, versioned JSON backup/restore, email/WhatsApp drafts and print reports are available. Sample data is synthetic. No account, backend, tracking or automatic messages.

## Evidence
Canonical merged commit: f3534fc938a9f57c1cd536cf7efc5cce0ac49202. [Release acceptance run](https://github.com/trustNOpeps/Request-Desk/actions/runs/46805659570): 22 numerical/validation tests, browser workflows at 320, 390, 768 and 1440 px including RFQ, supplier, quotation, selection, persistence, backup, CSV, XLSX, and print content. Canonical source mirrors into main/apps/request-desk and published gh-pages/apps/request-desk.

## Boundaries
Decision support only. No purchase order, commercial relationship, regulatory compliance, tax advice, multi-user approval, FX conversion, inventory, or encrypted cloud storage. One active workspace, portable named backups. Supplier responsiveness and quality are user judgments. Public availability is not evidence of adoption or commercial outcomes.
