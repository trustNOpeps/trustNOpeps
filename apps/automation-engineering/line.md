# Production cells

Select the cell and adjust the run settings. Apply starts a fresh, stopped simulation. Start arms the clock. Stop holds the machine and accumulates downtime. Pause suspends the simulated clock. Single step advances 50 ms. Replay re-executes the control events for the current run from zero, including faults. A command during replay takes over from that point. Export the CSV logs before changing cases or leaving the view. The project stores settings, not live machine state.

## Reference runs

Run the checks with `node --test line.checks.cjs` from this directory. The following are deterministic simulations at default settings. Inputs represent teaching examples, not plant observations.

| Case | Problem and signal path | Expected and verified result |
| --- | --- | --- |
| 01 | Separate every third piece. M1 indexes at 0.4 m/s to PE1 at 0.9 m. A repeating class input triggers Y1 only for the third piece. After extension and retraction the belt advances another 0.3 m. | Two normal cycles of 62 scans, then 45 scans to detection and 12 to extend. At scan 181 the diverter is extended. At scan 208 three parts have exited, one diverted and counted as a reject. |
| 03 | Meter a 500 mL dose. PE1 stops M1, Y1 opens for 2 s, then the measured volume is checked against 490–510 mL inclusive before discharge. Volume is flow times elapsed open time. | One item in 101 scans. At 250 mL/s the bottle passes, at 260 mL/s it fails. Reject means a routing flag and count. The downstream gate is not modeled. |
| 04 | Transfer a part from right to left. A and B start retracted. A extends, B closes, A returns, B releases. Only one axis moves at a time. Each phase ends on its commanded limit A1, B1, A0 or B0. | One part per 48 scans. Position is elapsed stroke time divided by nominal duration, reversed for retraction. Limit switches are ideal. A missing limit holds progress just before the end. |
| 08 | Feed a slower packer without overflowing the buffer. M1 adds one part every second while capacity permits. M2 takes a queued part at scan start and packs for 1.5 s. The packer and a blocked feeder can each hold one additional piece. | Starting empty, 10 completions by 16 s, queue at 3, packer bottleneck. OEE 93.75% because initial filling consumes 1 s. |

## Fault exercise

Inject a jam while indexing. After 20 blocked scans, the watchdog latches a trip. Lost PE1 feedback blocks at the detection point. Air loss stops a commanded pneumatic stroke. No valve flow inhibits dosing. These faults are explicit test inputs with a blocked-motion timeout, not inferred root causes. A power loss, open guard, overload contact or E-stop inhibits motion immediately. All simulated drives and valves are assumed off, with position and charge held. One fault at a time plus a separate E-stop is supported.

Acknowledge does not restore feedback. Clear each active condition and acknowledge before resetting. Reset retains interrupted progress and does not start the machine. Resuming a held stroke is a teaching assumption. This behavior cannot establish a safe recovery procedure for real machinery. No physical I/O or certified protective function is provided.

## Measurement basis

- One scan is 0.05 s. Belt segment durations round upward to a scan. Other durations are adjustable in 0.05 s increments. Constant speed, instantaneous switching and ideal sensors apply unless a fault is injected.
- Availability = commanded run time / elapsed armed time. Performance = ideal cycle time × completed count / commanded run time. Quality = accepted / completed. OEE is their product. A missing denominator displays a dash. Watchdog delay counts as commanded run time.
- Ideal cycle is the fastest configured normal cycle, including two bypass scans for sorting or one verification scan for dosing. For parallel stages it is the larger stage duration. The chart compares new accepted parts with that reference across up to 60 s.
- Cycle = run seconds / all completions. Takt assumes one uninterrupted hour divided by requested hourly demand. Rate measures good output per elapsed hour. MTBF and MTTR are short-window estimates using run seconds per equipment trip and latched seconds per completed reset. E-stop and guard events are excluded. They are not reliability guarantees.
- Specific electricity = configured running kW × run hours / accepted parts. Cost multiplies by the entered Rp/kWh. Idle demand, labor, air consumption and materials are omitted.
- CSV history samples every half second and retains the latest 1,200 samples and 500 events. Replay is limited to 10,000 commands. Timing is simulation time. Background tab throttling can reduce wall-clock speed.
- Topology, signal bindings and state transitions are fixed for these exercises. The separate PLC editor does not drive these examples.

