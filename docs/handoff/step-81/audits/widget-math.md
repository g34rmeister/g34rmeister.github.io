# Widget math audit: assets/js/widgets.js (read-only; leads for Opus to re-check)

Scratch scripts: /tmp/claude-1000/-home-gerald-Documents-vscode-g34rmeister-github-io/8807d311-ab99-4d53-8b93-1ff749bffa2c/scratchpad/a81/work-w1/ (pid.js, sq.js, sq2.js, odo.js, jac.js, arm3d3.js)

Most serious first. No widget computed a wrong core number in the formula-based widgets; the problems are mostly in what the widget cannot do vs what the lesson asks, hard-coded text that only holds for the defaults, and one rule that reads reversed.

## A. Wrong or unreachable for a learner

### 1. `assets/js/widgets.js:242-258` (simulate) and 252-345 (initPid) · pid · lesson 6-4 (exercises at lesson lines 494-495)
Lesson exercise: "set Ki and Kd to zero. Increase Kp until the step response begins sustained oscillations, noting the ultimate gain Ku. Calculate the Ziegler-Nichols PID gains ... and test them in the simulator." The simulated plant cannot reach a sustained oscillation, so there is no Ku to find.
- Plant (line 243): `tau = 0.4, b = 8, umax = 12, load = 0.6`; `w += ((b*(u-load) - w)/tau)*dt; th += w*dt`. That is 1/(s(tau s+1)) with P feedback: tau*th'' + th' + b*Kp*th = ..., a 2nd-order system whose damping envelope decays at 1/(2*tau) = 1.25 /s for every Kp. It is never marginally stable; the slider ends at Kp = 10.
- Verified (pid.js): Kp=10, Ki=Kd=0 -> max 1.651 (65% overshoot), last 0.940, ringing decays. zeta = 1/(2*sqrt(tau*b*Kp)) = 0.088 at Kp=10, still decaying by 6 s. Output stays under 12 V so the clamp does not create a limit cycle.
- Second exercise line: "Simulate a heavy external load disturbance by applying a continuous offset in the simulator." There is no load/offset control; `load` is a fixed 0.6 (line 243).
- Fix options: (a) add a transport delay or an extra lag (e.g. a 3rd state) so a finite Ku exists inside the slider range, and a "load disturbance" slider wired to `load`; or (b) reword the exercise to "raise Kp and watch the overshoot grow; no Ku exists for this idealised motor, so use the lesson's textbook plant instead".

### 2. `assets/js/widgets.js:653` (note text) vs the plotted result · odometry · lesson 6-6 (lines 485-503)
Note says "unequal wheel diameters bend the two runs in opposite directions, while a wheelbase error over- or under-turns both the same way." In the drawing it is the other way round in absolute geometry.
- Verified (odo.js, copy of `run()`): Ed=+0.5%, Eb=0: CCW end (0.579,-0.442), CW end (0.619,-0.472): both drift to the same side. Ed=0, Eb=+5%: CCW end (-0.546,0.685), CW end (0.685,-0.546): mirror images, opposite sides. Headings: Ed=0.5 -> both runs +15.3 deg off in the same absolute sense; Eb=5 -> -17.1 deg (CCW) vs +17.1 deg (CW).
- The lesson's wording ("wheelbase error reduces the total amount of rotation in both runs; unequal diameters add to the turns in one direction and subtract in the other") is about turn magnitude relative to direction of travel and is consistent with the model; the widget sentence is not, because a learner reading "bend in opposite directions" sees the opposite on screen.
- Fix: replace with e.g. "unequal wheel diameters make the robot curve the same way in both runs (so it over-turns in one run and under-turns in the other); a wheelbase error under- or over-turns in both runs, so the two end points land on opposite sides." Keep it consistent with lesson line 493.

### 3. `assets/js/widgets.js:3267` · square-fsm · lesson 4-6
Hard-coded text `'° · Drift: 0.1 s ticks cause turn overshoot of ~1.7° per corner.'` is true only for some turn rates.
- Verified (sq2.js, same loop as `tick()`): overshoot per corner by turn rate (rad/s): 0.5 1.7 deg, 0.6 2.8, 0.7 2.2, 0.8 1.7, 0.9 2.8, 1.0 1.7, 1.1 4.5, 1.2 6.3, 1.3 6.8, 1.4 6.3, 1.5 4.5, 1.6 1.7, 1.7 7.4, 1.8 2.8, 1.9 8.0, 2.0 1.7. Final pose drift grows accordingly (sq.js: 1.5/1.5 ends 0.35 m off at 18 deg; 1.3/1.7 ends 0.59 m off at 30 deg; default 0.12 m, 6.7 deg).
- Fix: compute it: after each turn, overshoot = heading_after_turn - pi/2 (store at the TURN->FORWARD transition), and show the measured value; or show the final position error when state === 'DONE'.

### 4. `assets/js/widgets.js:6135-6136` · pinhole-projection · lesson 7-6 (worked example lines 277-280)
Readout prints the arithmetic with rounded intermediate values, so the displayed sum does not add up. Example: X=0.10, Y=0.05, Z=0.45, f=800: `x' = 0.222`, readout "u = 800 x 0.222 + 320 = 497.8" but 800*0.222+320 = 497.6 (497.8 is from the unrounded 0.2222). Default pose (0.10, 0.05, 1.00) is exact (400, 280), so the lesson example is fine; any other pose shows a sum that is off by up to ~0.5 px.
- Fix: show 4 decimals for x'/y' (`toFixed(4)`), or write "u = 800 x (0.10/0.45) + 320".

## B. Misleading label or rule stated more strongly than the model

### 5. `assets/js/widgets.js:2689-2690` · offs-vs-reltool · lesson 2-6 (lines 336-440)
Widget assumes tool X = +world X when the tool points down (`rel_x = dx*cos + dz*sin`; `rel_z = dx*sin - dz*cos`; at tilt 0, RelTool x = Offs x). The lesson's own code uses quaternion `[0,0,1,0]` ("a 180 deg rotation about Y, so tool Z points down"). That rotation maps tool X to world -X, so in the lesson's cell `RelTool(pPick, 100, 0, 0)` moves -X in the work object, the opposite of what the widget draws. Z axis (the approach case, the main teaching point) is correct: verified tool Z = (sin, -cos), tool X = (cos, sin) are orthonormal.
- Fix: either state in the widget note "assumes tool X points along +X of the work object" or flip the sign of x contributions to match the lesson's quaternion.

### 6. `assets/js/widgets.js:3650` · edge-case-classifier · lesson 1-1
`isRobot = (verdict.indexOf('robot') !== -1 && verdict.indexOf('Not') === -1)` highlights the verdict box gold for "Close to robot; single-job tool" (CNC machine tool), which the lesson says is NOT a robot (single job, clause 3.6 multipurpose). "Robotic device" (piloted drone) is not highlighted only by case-sensitivity luck ('Robotic' has capital R). Fix: add an explicit `isRobot` boolean to each CANDIDATES entry.

### 7. `assets/js/widgets.js:8246` and 8120-8300 (draw) · costmap-inflation · lesson 10-2 (lines 256-260, "For the curious")
Lesson says cost decays exponentially (cost_scaling_factor) and cells within the inscribed radius are marked lethal/inscribed. Widget: cell shading is linear in distance (`t = (inflR - dist)/max(inflR-1,0.5)`, opacity 0.16-0.55), no inscribed/lethal zone is drawn, `robot_radius` does not affect any cell cost (only the circle and the "in collision" test via `footprintOverlapsOccupied`), and `inflation_radius < robot_radius` (e.g. 0.5 vs 2.5) is allowed with no hint that Nav2 expects inflation_radius > inscribed radius. Also distances are centre-to-centre for inflation but centre-to-cell-rectangle for the footprint test, so the two "collision" ideas differ by up to half a cell. Not a wrong number (no numbers shown), but the picture teaches a linear falloff. Fix: draw opacity as `exp(-k*dist)`-like and label "shading is only schematic"; optionally shade cells with dist <= robot_radius as "inscribed".

### 8. `assets/js/widgets.js:3502` and note near 3470 · dlr-ring-recovery · lesson 8-1 (line 317)
Readout/note say recovery "within worst-case 2890 µs"; lesson qualifies it as "copper DLR, default beacon settings" (and recommends <= 50 nodes). Widget omits the qualifier; the ring has 3 nodes. Fix: append "(copper ring, default beacon settings)".

### 9. `assets/js/widgets.js:7683` · robot-configs-3d · lesson 1-3
"Decoupled orthogonal axes, zero singularities" for the gantry is a claim not in the lesson (lesson 1-3 only says three linear joints; no ref). True for a pure Cartesian machine but unsourced in a course that requires every claim traced. Fix: drop or cite.

### 10. Lesson 1-7 vs cycle-time widget · `assets/js/widgets.js` (readout in initCycleTimePositioner: `outputGain = ((T1 / T2) - 1) * 100`)
Worked example inputs (90/60/2): widget prints "Output rises by 63%" (150/92 = 1.630); lesson line 489 says "output rises by about 60%". Not a widget error; the lesson rounds loosely. Fix the lesson ("about 63%") or leave.

## C. Edge-case glitches (low)

- `assets/js/widgets.js:2318` agv-vs-amr: if the obstacle is placed after the AGV has already passed x=155 (progress > ~0.37), `agvX` snaps back to 155 ("teleports" backwards through the obstacle).
- `assets/js/widgets.js:252` onward, pid: Kp=0 (slider minimum) with no integral: arm falls to -27 rad (pid.js: Kp=0 -> last -26.98; Kp=0.1 -> -5.0); readout shows "Overshoot 0% · final position -26.976 rad" while the plot clamps at -0.2 rad (flat line). Harmless but looks odd.
- `assets/js/widgets.js:3014`: label "ROS_DOMAIN_ID (0 to 101)" with slider max 115; the "Invalid: Highest assignable ID is 232" branch is unreachable (max 115). Harmless; consider max 232 or drop the branch.
- Lesson 7-4 exercise 2 ("2.0 m to 4.0 m ... Check with the stereo calculator") cannot be reproduced: depth slider max is 3000 mm (`assets/js/widgets.js:3291`). The Load button only loads the 1.0 m case. Fix: raise max to 4000 or reword exercise.
- Lesson 2-5 exercise (line 659, 1.5 kg box, a=4, mu=0.5, "Robotiq's horizontal formula") needs `FH = m(g + a/mu)S`; the vacuum-cup widget only implements the lift formula `m(g+a)S` (`assets/js/widgets.js` ~line 2570, `var Fh = m * (g + a) * S`) and has no mu input. Widget cannot check that exercise.
- Ethernet/IP messaging widget (4297+): packet drawing shows "Eth | IP | UDP | Pure I/O Payload (no protocol headers)". Consistent with lesson 8-2 and its cited source, but real implicit frames carry a sequence count and CIP framing; consider "(no per-message service headers)" if the source allows.

## D. Checked and found correct (what I checked)

- pwm (6-2): V_avg = duty*V, analogWrite value round(d*255): 60% -> 153, 25% -> 64; waveform edges at 0 and 100%.
- encoder (6-3): CPR = PPR*4, revs = count/CPR, distance = revs*pi*d; Gray sequence 00,10,11,01 consistent with note.
- arm (1-6) and movejl (2-3): FK/IK against lesson numbers (0.4241, 0.4898 m; solution A theta2=+45 -> theta1 30.00; B theta2=-45); IK branch sign, reach ring 0.1-0.7 m; MoveL stays in reach for default A->B (tip (0.424,0.490)->(0.394,0.231)). Only note: singularity warning (arm) fires for |theta2|<1 deg but not for the folded pose theta2 = +-180 (low).
- odometry (6-6): model math consistent with dtheta=(dR-dL)/b; heading/cw start, endpoints reproduce above; (only the note text, item 2).
- kalman (6-8): K = Pp/(Pp+R), x = xp + K(z-xp), P = (1-K)Pp, initial x=2.00, P=0.04, U=0.5, Q default 0.01 / R 0.05; matches worked example (K=0.5, P=0.025 for R=Pp); slider ranges allow the R=0.01 and R=0.50 exercise.
- trapezoid (6-9): t_a, t_c, T, v_peak, area for trapezoid and triangle; D=0.5/0.25/0.5 -> t_a 0.5, t_c 1.5, T 2.5; D=0.05 -> t_a 0.316, v_peak 0.158, T 0.632; boundary D = v^2/a continuous.
- jacobian-singularity (6-10): detJ = L1 L2 sin(theta2), and inverse-Jacobian joint speeds for 0.1 m/s radial; preset labels 82/-192, 164/-383, 821/-1915 deg/s reproduced exactly (jac.js).
- ultrasonic-distance (6-1): d = t*0.0343/2; presets 583/1749/5831/117/23324 us -> 10/30/100/2.0/400 cm; t/58 comparison; in/out-of-range test.
- gyro-drift (6-5): error = bias*t (0.3 deg/s * 100 s = 30 deg), wrap to 0-360.
- ros-domain-id (4-1): 7400/7401/7410/7411 + 250*D (+2*P); domain 7 -> 9150; domain 12 -> 10400; 0-101 recommended / >101 ephemeral warning / 232 max all match lesson.
- qos (4-2): compatible unless (pub Best Effort and sub Reliable) or (pub Volatile and sub Transient Local); matches ROS 2 table in lesson.
- plr-risk-graph (5-4): PLR_PATHS (line 9899) = S1F1P1 a, S1F1P2 b, S1F2P1 b, S1F2P2 c, S2F1P1 c, S2F1P2 d, S2F2P1 d, S2F2P2 e; matches ISO 13849-1 graph and lesson examples (S2F2P2 e, S1F2P2 c, S2F2P1 d); S/F/P definitions text matches lesson.
- safety-cell-3d (5-4): calcS = ISO 13855 rule (K=2000, C=max(0,8(d-14)), recalc K=1600 if S>500, floor 500); examples 319.4 mm and 500.0 mm reproduced.
- stereo-disparity (7-4): disparity = B f / Z; 60/700/1000 -> 42, 2000 -> 21 reachable on slider.
- fov (7-1): AFOV = 2 atan(H/2f), FOV = 2 WD tan(AFOV/2) (= H WD / f); 8.8/16/400 -> 30.8 deg, 220 mm; f for 110 mm part = 32 mm reachable.
- f-number-aperture (7-1): D = f/N, area ratio (1.4/N)^2 table (1/2 ... 1/128) correct.
- presence-area-check (7-5): thresholds 4000-5000 inclusive match lesson script; torn < 3000.
- pinhole-projection (7-6): u = fx X/Z + 320, v = fy Y/Z + 240, optical-frame axes (x right, y down, z forward) right-handed, default pose (400,280) matches lesson; only the rounded-intermediate readout (item 4).
- vision-frame-shift (2-8): true P = (223.660, 145.000) and naive (225,140), error 5.18 mm reproduced.
- vacuum-cup-sizing (2-5): F = m(g+a)S, A = F/dP, D = 2 sqrt(A/(n pi)); worked example 44 N, 740 mm2, 22 mm per cup.
- cycle-time-positioner (1-7): T1 = weld+load, T2 = max+index, busy%, output gain; worked example 150 s / 92 s / 98% (see item 10 for 63 vs 60%).
- pallet-indexing (2-7): row = i DIV 3, col = i MOD 3, offset = (col*pitch, row*pitch); pitch 60 mm = 0.06 m as in lesson.
- modbus (8-3): function codes 0x03/0x06/0x10, pymodbus call names, 128-255 range, exception code 2 above 255; matches lesson.
- threshold (7-3): `raw > th` equals cv.THRESH_BINARY (<= th -> 0).
- frames-3d (1-6): ZYX roll-pitch-yaw rotation columns correct; wobj yaw transform; gimbal-lock warning at |pitch| ~ 90.
- robot-arm-3d (1-3): FK/IK round-trip test, 18,291 random in-limit poses, 0 mismatches (arm3d3.js; copy of fk/ik); reach = L1+L2+L3+L4 = 0.78 m.
- amr-frames-3d (10-1): map->odom = truth * odom^-1 (checked algebraically), estimate = compose(m2o, odom) equals truth right after AMCL.
- rev-counter (9-5), nav2-bt (10-4), nav2-pick (10-3), maint-strategy (9-1), bc-checks (8-4), dashboard (9-6), vlan (8-6), zones (8-6): statements and statistics compared with lesson text (45.7%, 3.3x, 15%, 87%, 2 months, 36/18 months, BT retries 6, 1 Hz, spin 1.57 rad, wait 5 s, backup 0.30 m, UR dashboard reply lists) - all match; no computation.
- blocks (2-1): generated RAPID/URScript lines for MoveJ/MoveL/SetDO/WaitTime/WaitDI and set_digital_out/sleep/while-wait are syntactically valid and consistent with lesson 2-3 code; "stop exactly" warning works.
- fsm (6-7): transition table logic and E-stop-from-any-state; arduino-uno-3d (6-1) spec text (490 Hz on pin 9, 6 PWM, 10-bit ADC, 14 digital I/O).

## E. Not checked (or only skimmed)
- prflow (3-2), rosgraph (4-4), launch-tree (4-7), moveit-pipeline (4-8), troubleshoot-steps (9-2): read only for numbers; no quantitative claims found, text/structure not compared line by line with their lessons.
- lighting-angles (7-2): qualitative only; geometry of the side-view drawings and the camera-view text not verified against the lesson.
- robot-configs-3d (1-3): SCARA/delta/gantry kinematics (workspace clamps, delta IK) not numerically verified.
- arduino-uno-3d component geometry, 3D engine helpers (projection, depth sort, culling): not tested.
- ros-domain-id: did not check against the live ROS docs page for per-domain participant limits (e.g. domain 101); only against the lesson's statements.
- No browser run: all checks were by reading code and copying pure computations into Node; NaN/Infinity at slider extremes checked by inspection (all denominators bounded away from 0 by slider minimums: trapezoid a_max >= 0.1, Z >= 0.4, WD >= 50, jacobian guard |detJ| > 1e-4).
