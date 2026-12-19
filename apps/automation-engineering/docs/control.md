# Control lab

Choose a scenario, run the default settings and pin the output. Change one parameter at a time. For example, set tank dry time to 1 s. Compare the two traces, inspect the first alarm times, then restore defaults. CSV contains every sample, including delayed measurement PV, true output y, raw sensor sample, command u, applied command a, disturbance d and SP − y. Only project settings persist. The comparison trace lasts until it is unpinned, the scenario changes or the panel unmounts.

## Three experiments

All inputs are teaching assumptions. The regulator attempts to recover within 2% of the original step after a load change.

|Case and I/O path|Model and initial condition|Experiment and computed default result|
|---|---|---|
|02. Level transmitter → PI → pump → tank|A = 1 m², h(0) = 0.2 m, dh/dt = K(a − d), K = 0.15 m/s. The outlet demand is AKd. Water spills above 2 m and withdrawal is limited at empty.|At 35 s introduce 25% outlet demand. SP = 1.3 m, y(70 s) ≈ 1.2955 m. Dry source forces a = 0. DRY marks a commanded empty supply, LL below 0.1 m, HH from 1.9 m.|
|05. Encoder → PI → ideal VFD → motor|Speed begins at 0 rpm. The drive requests 50a Hz. The default 1500 rpm at 50 Hz represents an ideal four-pole reference. K = 1500 rpm, τ = 0.8 s, speed sensor rounded to integer rpm.|At 8 s introduce 18% opposing demand. SP = 1100 rpm, y(16 s) ≈ 1099.84 rpm. Increase load above 27% to see capacity loss. Approximate energy 5.55 Wh.|
|06. Thermometer → PI → heater → chamber|Air begins at ambient 25 °C. Temperature rise uses K = 90 K and τ = 30 s. A fixed fan setting from 0 to 1 increases heat rejection by up to 100%.|At 150 s introduce 10% cooling demand. SP = 72 °C, y(300 s) ≈ 71.91 °C. Open-loop full heat without the fan trips the HOT indicator at 90 °C. Approximate default energy 98.18 Wh.|

Energy integrates applied fractions against fixed nameplates, 1500 W for the drive or 2000 W for the heater plus 50 W × fan. These proxies omit drive losses, torque curves and electrical transients. Alarms indicate simulated threshold crossings only. This simulator does not implement safety functions or command equipment.

## Equations and timing

Time is in seconds. One full command equals 1. The input to the plant is a − d. Positive d resists the actuator. Negative d assists it. A first-order process follows τ y′ + f y = K(a − d), with f = 1 except in the heating model where f = 1 + fan and y here denotes rise above ambient. Motor, pressure, belt speed and temperature rise cannot become negative. K is in output units per full input, or output units per second for integrators. 1 bar = 100000 Pa and 1 rpm = π/30 rad/s. The generic second order process follows y″ + 2ζωₙ y′ + ωₙ² y = ωₙ² K(a − d) from rest.

1. Read y at t = nΔt. Add bounded uniform noise from an unsigned 32-bit linear congruential generator with multiplier 1664525 and increment 1013904223. Round each process and measurement delay independently to the nearest sample. Prior measurement history equals the starting value. Prior commands equal zero.
2. Compute e = SP − PV. Apply the parallel controller u = Kp e + I + D. D = (Tf Dprev − Kd ΔPV)/(Tf + Δt) differentiates measurement. Set I or D gains to zero to disable those terms. Gain units are reciprocal output units for Kp, Kp/s for Ki and Kp·s for Kd. At manual transfer, initialize I from the last command minus proportional and derivative terms. Update I by Ki e Δt unless that would drive an already saturated command further into the limit.
3. Clamp u to [0, limit]. Apply dead time then the dry fault. Step and ramp operate in open loop. A pulse lasts one sample and has area manual × Δt before clipping. It approximates a finite excitation, not a unit Dirac impulse.
4. Advance one held-input interval. First-order updates use the exact exponential and integrators use exact linear increments before physical bounds. Second order uses classical RK4 with Δt ωₙ(1 + 2|ζ|) ≤ 0.6. The run permits 5 to 30000 intervals, discards a fractional final interval and aborts on nonfinite states or |y| above 10¹⁰. Inspect twice the sample rate when tracking rapid motion. Rendering uses min/max decimation independent of the solver.

## Interpretation

IAE, ISE and ITAE are left sums of |SP − y|, (SP − y)² and t|SP − y| times Δt. Effort integrates u². Clip time counts pre-limit commands strictly outside the allowed range. Step ratios use (y − y₀)/(SP − y₀). Rise is first 90% crossing minus first 10% crossing. Peak is the earliest global maximum of this ratio when interior. Overshoot measures excess above 1 and undershoot excursion below 0. Settling is the first sample after the final ±2% violation with at least 5% of the run left. A dash indicates an undefined or unobserved metric. A finite trace cannot prove asymptotic stability.

The displayed transfer function, poles and state matrices describe the underlying continuous plant without delays or limits. Bode samples include the rounded total delay. Margins interpolate the first descending crossings for continuous proportional feedback only at 100 points per decade from 0.001 to 1000 rad/s. Missing crossings and singularities are omitted. Negative and zero damping disable margins. Root samples solve the delay-free proportional characteristic equation. These calculations do not certify the discrete PI or PID loop.

PI tuning uses a first-order model with effective gain G = K/f, time constant T = τ/f and rounded delay θ. IMC uses λ = max(T, 8θ), Kp = T/[G(λ + θ)] and Ti = T. With r = θ/T > 0, open-loop Ziegler–Nichols uses Kp = 0.9/(Gr) and Ti = 3.33θ. Cohen–Coon uses Kp = (0.9 + r/12)/(Gr) and Ti = θ(30 + 3r)/(9 + 20r). Ki = Kp/Ti. These are starting values for simulation.

## Verification

Run `node --test control.checks.cjs`. Benchmark 05 checks y(2) = 1 − exp(−1) with 10⁻¹³ absolute tolerance. For benchmark 06, ζ = 0.5 and ωₙ = 2 rad/s give peak π/√3 s and 100 exp(−π/√3)% overshoot. Bisection on the analytic trace resolves the last crossing. At Δt = 0.02 s the numerical results are 1.82 s, 16.3021%, and 4.04 s settling. Tests allow one sample of timing error and 0.005 percentage points of overshoot error. Halving Δt must reduce absolute error at 1 s by more than 12×. Benchmark 10 checks identical seeded traces.

References for [canonical dynamics](https://ctms.engin.umich.edu/CTMS/index.php?example=Introduction&section=SystemAnalysis), [IMC](https://apmonitor.com/pdc/index.php/Main/ProportionalIntegralControl), [Cohen–Coon](https://people.mines.edu/jjechura/wp-content/uploads/sites/120/2019/02/CHEN403_14_CohenCoonExample.pdf) and [open-loop tuning](https://tudr.thapar.edu/server/api/core/bitstreams/13f4a8a7-a0f8-4f1c-a41a-5b14d25da4ca/content#page=37).

