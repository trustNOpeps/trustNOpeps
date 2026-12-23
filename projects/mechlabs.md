# MechLabs — Engineering Workbench

**Status:** Public educational workbench · English and Indonesian · December 2026

**[Launch interactive demo](https://mechlabs-workbench.vercel.app/)** · [Back to portfolio](https://trustnopeps.github.io/trustNOpeps/)

## Why this exists

I built MechLabs to make it easier to check how specimen dimensions and units affect a tensile curve. A student can follow each load and extension pair from the original entry to the chart and CSV.

## What you can explore

- **Workbench:** Enter force, original cross-sectional area, original gauge length and extension. The app calculates engineering stress and strain, accepts multiple points, plots the results and exports CSV.
- **Unit Lab:** Convert force, stress and length.
- **Material Compare:** Enter your *own* material property values and provenance. Nothing is silently presented as a verified handbook value.
- **Saved Runs:** Keep experiments in the current browser using local storage, with save, rename, delete and export.
- **About:** Formulas, traceability, limitations and independent educational-use boundaries.

## Governing relationships

Engineering stress: **σ = F / A₀**, where F is in N and A₀ in mm², giving N/mm² = MPa.

Engineering strain: **ε = ΔL / L₀**, dimensionless; percentage strain is 100ε.

The optional single-point slope **σ / ε** is a *secant estimate*, not a verified Young's modulus. It should only be interpreted carefully in an approximately linear-elastic region.

The built-in sample curve is expressly **synthetic**. Values are not measured specimens or standards-certified results.

## Design and verification

The original Lovable workbench now has a separate [React and TypeScript repository](https://github.com/trustNOpeps/Mechlabs). The bilingual release retains the original layout, checks the specimen geometry and keeps synthetic curves separate from measurements. The browser saves the current draft locally.

[User guide](https://github.com/trustNOpeps/Mechlabs/blob/main/docs/workbench.md) · [Release checks](https://github.com/trustNOpeps/Mechlabs/blob/main/docs/verified.md) · [Test run](https://github.com/trustNOpeps/Mechlabs/actions/runs/51217653851)

If you used the [earlier demo](https://mechlabs-engineering.lovable.app/), export your records there. Browser storage does not transfer between sites.

## Limits

Independent learning tool only; not affiliated with a laboratory or standards agency. Do not use for safety-critical design, certified material characterization or engineering sign-off. Local browser storage is not a backed-up cloud database.
