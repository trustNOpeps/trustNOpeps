# MachineScope V2 — Machine Condition Analysis Workbench

[Live application](https://trustnopeps.github.io/trustNOpeps/apps/machinescope/) · [Canonical source and detailed methods](https://github.com/trustNOpeps/machinescope)

## Problem and workflow

A machine sensor record is more useful when the analyst can inspect sample quality, signal shape, frequency content and trends together. Import CSV, map the sensor channel and units, declare known sampling rate or numeric timestamps, and review results before exporting reports. All computation is browser-local, without accounts or a backend.

## Engineering implementation

- Total and AC RMS, mean, absolute peak, peak-to-peak, AC crest factor and channel comparison.
- Modified z-score using median/MAD; full-series or first-quarter reference, adjustable threshold, missing data counted rather than replaced by zero.
- FFT using a radix-2 algorithm and zero-padding to the next power of two; single-sided peak amplitudes, DC and Nyquist handling, rectangular or periodic Hann window and coherent-gain correction; optional mean removal. Requires complete samples and explicit uniform sampling. Numeric timestamp intervals may deviate at most 1% from mean; otherwise spectrum is withheld, not interpolated.
- Non-overlapping record windows for RMS trends, including a final partial window. CSV, JSON, PNG and browser print/PDF, portable validated JSON project backup/restore.
- Synthetic demonstration: 256 Hz sampling, 1,024 records, 32 Hz and 64 Hz components, three injected spikes. No real-machine data bundled.

References: [NIST outlier detection](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm), [SciPy signal processing](https://docs.scipy.org/doc/scipy/tutorial/signal.html), [CWRU bearing data reference](https://engineering.case.edu/bearingdatacenter/download-data-file). Third-party dataset not redistributed; verify license and metadata before use.

## Acceptance evidence

Canonical merged commit: 8a13fe33f5e6dd9fe9b70f4cce0f5d81ea2b3d3c. [Release CI](https://github.com/trustNOpeps/machinescope/actions/runs/46806975687) passed 30 unit tests and four Chromium viewports (320/390/768/1440): FFT, channel/time mapping, irregular timestamp rejection, CSV/PNG export, JSON restoration, trend and print content.

Canonical source is dist/ in the standalone repo. Published runtime is copied unchanged into portfolio gh-pages/apps/machinescope. A dedicated live acceptance workflow verifies deployed bytes and synthetic demo behavior.

## Limits

Not trained AI, predictive maintenance, certified vibration severity rating, bearing diagnosis, remaining useful life, or safety certification. Units are labels, not conversions; do not compare different quantities numerically. Zero padding refines the spectral grid, not resolving power. Verify sensor calibration, anti-aliasing, load, acquisition settings and representative baseline. Real-machine validation and user studies are not claimed. Data lives in memory; export a backup before leaving.

## Reproduce the example

Run the demo at 256 samples per second. With 1,024 samples, the unpadded bin spacing is 0.25 Hz. Inspect bins 128 and 256 for the 32 and 64 Hz components. Injected spikes also spread energy across the spectrum. Preserve the original CSV when comparing window settings.
