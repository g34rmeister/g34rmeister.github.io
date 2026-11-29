# Step 69: moved and reworded passages in robotics-6-10.html

01. From the idea to the full math | Added plain-first opener with the flat two-link arm; clarified revolute joints and Jacobian as a velocity matrix; expanded radians (rad) on first use; split long sentences | (none)
02. Forward kinematics: finding the tool from the angles | Reworded heading; added plain-first opener walking shoulder to elbow to tip; clarified serial chain; split long sentences around PythonRobotics, Corke textbook, and lesson 1.6 check | [1]
03. The workspace is a ring | Added plain-first opener; expanded inverse kinematics (IK) on first use; split long sentences | [2]
03. The workspace is a ring | Moved the equal-links edge case (L1 = L2 shrinking the hole to r = 0 with infinitely many solutions) into `<details class="deeper">` | (none)
04. Solving for the joint angles (closed-form inverse kinematics) | Reworded heading; added plain-first opener explaining closed-form vs guess-and-check; explained atan2 on first prose use and expanded two-revolute-joint (2R); split long sentences | [1], [2]
04. Solving for the joint angles (closed-form inverse kinematics) | Moved the trig derivation (squaring FK equations, cross terms, cos² + sin² = 1) into `<details class="deeper">` | (none)
05. Worked example: two answers for one target | Added plain-first opener introducing the target (0.5, 0.2) m inside the ring; split long sentences around the Solution A/B mirror check | [1]
06. Why atan2, and not atan or acos | Added plain-first opener contrasting atan, acos, and atan2; split long sentences; added code formatting on atan/acos/atan2 | [1]
07. Edge cases: rounding at the boundary | Added plain-first opener on computer rounding errors; expanded nan (Not a Number) and tol (tolerance); split long sentences | [1]
08. Robust IK in Python | Added plain-first opener; split long sentences before and after the Python solver and test output | (none)
09. How joint speeds move the tool (the Jacobian and singularities) | Reworded heading; added plain-first opener explaining tool vs joint speeds and singularities; split long sentences | [3]
09. How joint speeds move the tool (the Jacobian and singularities) | Moved condition number scaling values (4.4 at 1 rad to 4,830 at 0.001 rad) into `<details class="deeper">` | (none)
10. From two links to a six-axis robot | Added plain-first opener connecting 2-link ideas to 3D 6/7-axis arms; expanded 3D and six-revolute-joint (6R); simplified main text around spherical wrists, Puma 560, Modern Robotics, and Robotics Toolbox | [4], [5], [6], [7], [8], [9]
10. From two links to a six-axis robot | Moved Denavit-Hartenberg vs product-of-exponentials API names (`FKinSpace`, `FKinBody`, `JacobianSpace`, `JacobianBody`), the `IKinBody` pseudoinverse update rule, and the 2-link Newton-Raphson test (7 iterations, raw angles -304.88 deg and 639.59 deg) into `<details class="deeper">` | [4], [5]
Try it | Split multi-clause sentences in items 1, 2, and 3 | (none)
