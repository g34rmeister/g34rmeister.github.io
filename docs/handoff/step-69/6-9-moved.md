# Step 69: moved and reworded passages in robotics-6-9.html

01. From "go there" to a plan in time | Added plain-first opener; expanded MoveJ/MoveL/MoveC, PWM, and PID on first use; split long sentences around hardware recap and WPILib/Modern Robotics descriptions | [1], [2]
02. Speeding up, cruising, and slowing down: the trapezoidal profile | Reworded heading; added plain-first opener with stoplight analogy; kept equations, worked example, and diagram intact; split long sentences | [3]
02. Speeding up, cruising, and slowing down: the trapezoidal profile | Moved WPILib TrapezoidProfile and Corke trapezoidal() implementation details into `<details class="deeper">` | [4], [5]
03. Short moves that never reach full speed: the triangular profile | Reworded heading; added plain-first opener; kept triangular equations, worked example, widget, and Python script/output byte-for-byte | (none)
03. Short moves that never reach full speed: the triangular profile | Moved WPILib negative-cruise branch and Corke "V too small" / "V too big" error checks into `<details class="deeper">` | [4], [5]
04. Smoothing out the bumps: jerk and the S-curve profile | Reworded heading; added plain-first opener; split long sentences explaining infinite jerk at corners, motor torque/current steps, 7-segment S-curve, and Ruckig | [6], [7], [8], [9], [10]
04. Smoothing out the bumps: jerk and the S-curve profile | Moved seven-segment algebra case note and Ruckig near-velocity-limit feasibility check into `<details class="deeper">` | [10]
05. Smooth curves with polynomials: cubic and quintic time scaling | Reworded heading; added plain-first opener with slider analogy; kept polynomial formulas and comparison table byte-for-byte; split sentences | [2], [5]
05. Smooth curves with polynomials: cubic and quintic time scaling | Moved cubic four-condition and quintic six-condition coefficient derivation into `<details class="deeper">` | (none)
06. Choosing the path: joint, straight-line, and circular moves | Reworded heading; added plain-first opener with pen-across-desk analogy; expanded Universal Robots (UR) on first use; split sentences across MoveJ, MoveL, and MoveC | [2], [5], [11], [12]
06. Choosing the path: joint, straight-line, and circular moves | Moved Corke ctraj unit-quaternion and SLERP orientation detail into `<details class="deeper">` | [5]
07. Rounding corners without stopping: zones and blend radii | Reworded heading; added plain-first opener; split long sentences across ABB zonedata, radius vs diameter disagreement, corner path failure, UR blend_radius/movep, and MoveIt tolerance | [5], [11], [12], [13], [14], [15], [16], [17], [18], [19], [20], [21]
07. Rounding corners without stopping: zones and blend radii | Moved parabolic-blend-to-velocity-ramp equivalence note into `<details class="deeper">` | (none)
08. Adding timing to paths in ROS 2 and MoveIt | Reworded heading; added plain-first opener; expanded ROS 2 and URDF on first use; kept MoveIt collision and hardware-damage warnings and Ruckig fallback defaults warning intact | [22], [23]
08. Adding timing to paths in ROS 2 and MoveIt | Moved TOTG author/resample rate (`computeTimeStamps`, 0.1 s) and Ruckig real-time loop / CoppeliaSim / `pip install ruckig` details into `<details class="deeper">` | [10], [21]
09. Why straight-line moves can get stuck: singularities | Reworded heading; added plain-first opener; kept inverse-kinematics vs joint-angle contrast, wrist singularity explanation, and practical rule in main text | [2]
09. Why straight-line moves can get stuck: singularities | Moved ABB `SingArea \Wrist` / `SingArea \Off` details and ABB forum MoveJ / non-motion execution notes into `<details class="deeper">` | [13], [24], [25], [26]
10. Choosing a profile in practice | Added plain-first opener; kept profile comparison table byte-for-byte; split sentences around limits vs duration T and chapter loop recap | (none)
