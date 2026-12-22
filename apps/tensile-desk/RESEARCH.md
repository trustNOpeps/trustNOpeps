# Tensile Desk | Engineering review and pilot design

Reviewed 22 December 2026. The engineering notes use public technical sources. The proposed pilot, prices and decision thresholds are hypotheses. No customer interviews, sales or instrument compatibility tests are asserted.

## Reading a result

Use the workbench to review exported uniaxial tensile data before a lab meeting. Keep the raw machine export unchanged. Record specimen ID, orientation, material condition, temperature, test rate, instrument calibration, original dimensions and the applicable lab procedure alongside the project.

1. **Check the channel.** Use extension measured over the same initial gauge length used in the calculation. A percentage strain channel is already normalized. Feeding it into an extension field divides by length again. Crosshead travel can include grip and frame deflection, biasing stiffness downward. Check the [Instron guide, tip 3](https://www.instron.com/wp-content/uploads/2024/07/7-tips-for-materials-testing-1.pdf#page=5).
2. **Check geometry.** Use the original cross section perpendicular to loading. For a uniform rectangular coupon use width × thickness. For a round section use πd²/4. With N and mm, engineering stress is F/A₀ in MPa and engineering strain is ΔL/L₀. The specimen's changing area is excluded. See [Cambridge DoITPoMS on nominal and true stress](https://www.doitpoms.ac.uk/tlplib/mechanical_testing_metals/true.php).
3. **Review the trace in acquisition order.** A truncated file can miss the peak. A spike can become the peak. Treat the displayed maximum as the highest observed engineering stress until the test record supports a UTS interpretation. Flag anomalies against the raw record and document any exclusions. [ASTM E8/E8M](https://store.astm.org/standards/e8_e8m) addresses metallic specimens and cautions against extrapolating coupon results to service performance.
4. **Select the proportional loading region.** Exclude seating, unloading and yielding. Fit stress against dimensionless strain with a free intercept. Ordinary least squares assumes negligible error in the predictor. Two distinct points determine a line without testing linearity. Repeat with both endpoints shifted by one sample and report how much the slope changes. A high R² alone cannot establish elasticity. [ASTM E111, §§5.4–5.6](https://store.astm.org/standards/e111) discusses measurement errors and requires instantaneous geometry correction above 0.25% strain for its modulus determination. This tool uses original geometry throughout. Follow the method applicable to the material.
5. **Compare like specimens.** Group by material, orientation, procedure and strain measurement method. Sample SD uses n − 1 and needs at least two independent specimens. Scatter among specimens does not estimate instrument bias. Save the range, units, fit and source metadata with every report.

### Hand calculation for an independent check

For a synthetic 10 mm² coupon with a 50 mm gauge length, map the following columns as kN and mm. Use the first three data rows for the fit.

```csv
force_kN,extension_mm
0,0
1,0.025
2,0.050
3,0.150
2.5,0.250
```

The third point gives 2,000/10 = 200 MPa at 0.050/50 = 0.001 strain (0.1%). The first three points have slope 200,000 MPa = 200 GPa, intercept 0 MPa and R² = 1. Peak stress is 300 MPa at the fourth point. The final point is 250 MPa at 0.5%. Entering 11 mm² instead of 10 mm² reduces both slope and peak by 9.09% while R² remains unchanged. This is a useful demonstration of why input review matters.

## Product comparison

| Current workflow | What the alternative does well | Where to test Tensile Desk |
| --- | --- | --- |
| [Instron Bluehill Universal](https://www.instron.com/wp-content/uploads/2017/02/bluehill-universal-results-and-raw-data-exports-en.pdf) | Exports configurable CSV or text data and reports | Recheck a simple extracted data table away from the machine. Keep metadata headers in the original file. |
| [ZwickRoell testXpert Analytics](https://www.zwickroell.com/accessories/testxpert-testing-software/test-data-management/) | Centralizes access to machine and test data | Review a few exported specimens locally. Leave traceability, retention and access controls in the lab system. |
| Existing spreadsheet template | Supports lab-specific formulas and custom layouts | Measure whether explicit mapping and interval selection reduce unit errors or repeated setup time. |

Vendor documentation describes advertised capabilities. Direct integration, time savings and competitive superiority remain unverified.

## Low-cost validation in Indonesian teaching labs

**Decision today.** Offer the free workbench for education and exploratory review. Test demand for onboarding and report setup before building a hosted product. Keep controlled QA decisions in the lab's validated process.

- Recruit six consenting analysts from three teaching labs. Use anonymized, approved files, including an unfamiliar column order, mixed units and one truncated trace. Have an instructor independently calculate reference values. Alternate spreadsheet-first and app-first sessions to reduce practice effects.
- Ask each analyst to import, choose a fit, compare two specimens, export and reopen without coaching. Record completion time, wrong units, peak interpretation, fit rationale, recovery and help requests. Compare identical intervals against the reference before assessing judgment. Never collect raw data without permission.
- Proceed only if at least five of six finish unassisted, no silent unit mistakes reach reports, the median paired time saving is at least 20% and two labs request a second use within 30 days. Investigate any unexplained calculation discrepancy before expansion.
- Offer the same optional one-hour setup session and reusable lab worksheet to five budget holders at Rp500,000 per lab. Record actual paid bookings separately from expressions of interest. Require two bookings before investing in paid features. With zero bookings, stop paid development and interview nonbuyers. With one, revise the offer and retest.

### Illustrative service economics

Assume Rp1,200,000 of initial preparation (12 hours at Rp100,000/hour), Rp300,000 monthly overhead and Rp50,000 direct expenses per booking. Include preparation and follow-up in delivery time. Each row assumes a Rp500,000 booking and excludes tax. Round required bookings up.

| Delivery time | Total variable cost | Contribution | Monthly break-even | Recover setup plus first month |
| --- | ---: | ---: | ---: | ---: |
| 2 hours | Rp250,000 | Rp250,000 | 2 | 6 |
| 3 hours | Rp350,000 | Rp150,000 | 2 | 10 |
| 5 hours | Rp550,000 | −Rp50,000 | Impossible | Impossible |

At two hours per booking and four bookings per month, operating surplus would be Rp700,000/month before tax and setup recovery. Two months at that volume would cover setup. Track actual sales time, travel, support, acquisition costs and payment delays. Reprice or stop if fully loaded costs reach the fee. These figures are planning inputs, not observed revenue or local market rates.
