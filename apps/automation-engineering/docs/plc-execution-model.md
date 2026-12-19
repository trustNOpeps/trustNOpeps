# PLC execution model

## Exercise

This isolated educational model never connects to devices. It does not model stopping distance, contact welding, stored energy, diagnostic coverage or a safety-rated stop. A machine risk assessment and appropriate hardware are necessary outside the simulation.

1. In PLC studio, set AI to 65 percent. Turn I0 on and press Single scan. Q0 is energized. The virtual speed becomes 65 * (1 - exp(-0.1 / 0.5)) = 11.7825 percent. FB still reads 0.
2. Turn I0 off. Scan five more times. The prior Q0 seals in the run command. Q1 becomes true at the sixth sample (500 ms since the first rising sample). A scan advances the process 100 ms after sampling.
3. Toggle I2 on and off across scans. N counts rising edges. I3 resets N. I1 opens the series path. Change the Q0 parallel contact to an open branch to remove latching.
4. While running, trip E-stop. Q0, Q1, AQ and virtual speed go to zero immediately. Clear all simulated faults, acknowledge, then reset. Neither release nor reset runs the program. Only Run or Single scan enables another execution. Inputs remain as set, so check them before restarting.

## Execution order

The browser schedules scans at a nominal 100 ms. Each completed scan represents exactly 100 ms, even when the browser delays callbacks. No wall-clock catchup occurs. Pause freezes outputs. Stop disables outputs and holds memory. Power loss clears nonretained data and trips the model. Reset and program edits clear counters, timers, variables and outputs except R0. Only program settings are saved between mounts.

1. Read I0-I3 and AUTO (forced Boolean inputs), AI (0 to 100 percent) and previous drive speed FB (percent).
2. Execute statements top to bottom against a private image. Earlier writes are visible immediately to later statements. A read before the first write sees the preceding scan. Feedback cycles use this ordered memory semantics without algebraic iteration. Unwritten values hold. BOOL starts false, INT and REAL start zero. M0, M1, R0 are Boolean, N is signed 16-bit, X is floating point.
3. Validate and commit the complete image. Q0, Q1 are Boolean outputs. AQ must be 0 to 100 percent. Duplicate assignments in a statement list, duplicate rung writers, unknown tags, invalid types, non-finite numbers and integer overflow are rejected. Multiple executed writes to one physical output also trip at runtime. On runtime error, discard the partial image and force the simulated safe state.
4. Update a first-order drive by the exact constant-input solution. Speed advances by (target - speed) * (1 - exp(-0.1/0.5)). Target is AQ when Q0 is true and zero otherwise. Q1 is an independent indicator.

## Ladder

Up to 32 fixed-layout rungs. Each computes (A OR B) AND C. Empty A/C are wires, empty B is open. The [/ ] symbol indicates negation. MOVE ignores contacts and evaluates an expression. SET and RESET update a retained-by-scan coil only when the path conducts. Use one writer per tag. The preview shows the translated program and highlights keywords. LD to ST overwrites the independent ST draft. Copying a rung also copies its target, so reassign the duplicate output before running.

Select checkboxes for group operations. Use Ctrl/Cmd+C, V, D, Z, Y and Delete while focused inside ladder controls. Drag a contact to another contact slot, or use the equivalent menus. Scroll the board for panning. Execution colors indicate conducting contacts at their own rung's execution time. The adjacent value is the actual block result. Some browsers reserve native select dragging or shortcut keys.

## Structured Text subset

Case insensitive. Statements end in semicolons. Use // comments. Example:

    VAR J : INT; END_VAR
    FOR J := 1 TO 3 DO X := X + J; END_FOR;
    IF AUTO THEN M0 := AI >= 50; ELSIF I1 THEN M0 := FALSE; ELSE M0 := I0; END_IF;
    Q0 := TON(M0,500);
    N := CTU(I2,10,I3);
    CASE N OF 0: Q1 := FALSE; 10: Q1 := TRUE; ELSE Q1 := I0; END_CASE;
    AQ := LIMIT(0,AI,100);

Expressions support numeric literals, TRUE, FALSE, comparisons, parentheses, unary minus, NOT, AND, OR, XOR, +, -, *, / and MOD. Both Boolean operands evaluate. INT writes check integrality and range. REAL uses binary64. Numeric CASE labels are nonnegative integers. FOR accepts increasing literal integer bounds, at most 64 iterations. Loops use local iteration counts. Each built-in call site runs at most once per scan. An uncalled block freezes its history. There is no arbitrary host-language execution. Limits include 8192 source characters, 1600 tokens, 32 expression levels, 12 statement levels, 4096 runtime charges per scan and a 250 ms guard checked every 128 charges.

- R_TRIG(signal), F_TRIG(signal) assume an initially low signal.
- TON(signal, PT) starts timing at the first true sample, returns true at elapsed >= PT, resets on false. TOF is true while high and remains true on a falling edge while elapsed < PT. Initial low never energizes TOF. TP starts on a rising edge and holds for elapsed < PT, ignoring retriggers during the pulse. Integer PT is in ms from 0 through 86400000. Nonaligned thresholds quantize to the next sample. Use constant presets for timing exercises.
- CTU(up, PV, reset), CTD(down, PV, reset), CTUD(up, PV, reset, down) return current counts, saturating from 0 to 32767. Reset dominates edges. CTD starts and reloads at PV. Other counters start and reset at zero. Compare the result to PV for a done flag. Opposing simultaneous edges cancel. Ladder uses I3 reset and I2 down for CTUD.
- LIMIT(low, value, high), SCALE(value, inputLow, inputHigh, outputLow, outputHigh), SET(condition, oldValue), RESET(condition, oldValue) are built in. SCALE extrapolates.
- PID(setpoint, feedback, Kp, Ki, Kd) returns Kp * error + prior integral + Kd * error difference / 0.1. The first derivative is zero. The integral adds Ki * error * 0.1 each call. This elementary block has no filtering or anti-windup. Use LIMIT for bounded outputs.

This is a teaching subset. No vendor compatibility, custom function definitions, free-form function block diagram editor or unlimited branch topology is claimed. Run node --test plc.checks.cjs for deterministic engine checks.

