# Step 100: every Python code block in the lessons, run (2026-12-10)

29 code blocks import something and parse as Python (`ast.parse`); URScript blocks that also use `def` are excluded by the parser.

| Block | Environment | Result |
|---|---|---|
| 1-4 #1, 2-8 #3, 6-9 #2, 6-10 #5 | Python 3.14, stdlib | run; every printed line matches the output the lesson shows (2-8 gives it as comments) |
| 7-3 #0, 7-5 #0 | venv with opencv-python 5.1.0 and with opencv-python-headless 5.1.0, numpy 2.5.5, synthetic test images | run; 7-3's HSV mask is exactly the blue test part (4331 px), 7-5 finds the 4489 px component |
| 4-4 #19, #20, 4-6 #8, 7-6 #0 | RoboStack ROS 2 Lyrical env (`~/.local/share/robosstics-lab`, Python 3.14.10), 6 s each | start, log their startup lines, no exceptions (4-6 #8 drove "side 1" with no turtlesim listening) |
| 10-5 #13 | same | waits for `bt_navigator` as expected without Nav2 running; no exceptions |
| 4-2 #2, 4-7 #0, #7, #14 | `ros2 launch FILE --show-args` | load; arguments as the lesson describes |
| 4-6 #7, 4-7 #4, #5 | | fragments the lesson marks with `...` (class or `Node` import defined elsewhere) |
| 8-3 #1, #2, #6 | pymodbus 3.16.3 | run in step 99 and again here for the warning order |
| 4-10 #2-#4 | | the 4.10 lab, recorded transcript |
| 4-8 #3 | moveit2 `main` source (`moveit_py/moveit/planning.pyi`, `moveit_cpp.cpp`, `planning_component.cpp`) | not run: `moveit` is not in the local env, and the lesson already calls it an untested extension that needs a MoveItPy parameter file UR does not ship. API check instead: `MoveItPy(node_name=...)`, `get_planning_component(name)`, `set_start_state_to_current_state()`, `set_goal_state(configuration_name=...)`, `plan()` and `execute(trajectory, controllers=[])` all exist with those arguments |

Gap fixed: no Chapter 7 lesson said how to install OpenCV for Python. 7.3 now gives `pip install opencv-python` (PyPI page, new ref 2) and says the 7.3 and 7.5 examples were run with 5.1.0.
