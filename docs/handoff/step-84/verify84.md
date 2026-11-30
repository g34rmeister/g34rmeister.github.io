# Step 84 verification of agy's PARTLY citation fixes (10-3, 10-4, 10-5)

Method: every changed or added cited line in `git diff` (compared by sentence, references mapped by URL) was checked against freshly fetched sources (all 50 cited URLs resolve with HTTP 200; fetched texts in `work-n1/w84/`). No newly added URL is wrong: each page title matches the reference text. Note that `fetch_text.py` caps output at 20000 characters by default, so I refetched the seven longer sources with `--max 200000` before judging.

Verdict counts (changed cited lines): 10-3: 4 PARTLY, 0 NOT SUPPORTED, about 38 SUPPORTED. 10-4: 1 PARTLY, 0 NOT SUPPORTED, 19 SUPPORTED. 10-5: 0 problems, 3 SUPPORTED.

## Problems (smallest fix each)

### 10-3

1. robotics-10-3.html:413 (wrong parameter name, introduced by this diff; the old text was right)
   Text: `... searching a 5 cm grid at 10 cm via <code>downsample_factor: 2</code>) ...`
   Source (configuring_smac_2d.md): the parameter is `<name>.downsampling_factor`, YAML `downsampling_factor: 1`. The page's prose only says "at 2 `downsample_factor`".
   Fix: `downsampling_factor: 2`. Verdict: PARTLY (the claim is right, the identifier is wrong; readers who copy it get an invalid parameter).

2. robotics-10-3.html:452 (PARTLY)
   Text: "Instead of testing many velocity combinations, it follows the drivable arc between the robot and a lookahead point ("carrot") on the path.[27]"
   Source (RPP README): "The core idea is to find a point on the path in front of the robot and find the linear and angular velocity to help drive towards it"; "lookahead_arc ... The drivable arc between the robot and the carrot" is a published debug/collision-check path, not what the controller follows. "Instead of testing many velocity combinations" is not stated anywhere.
   Fix: "It picks a lookahead point ("carrot") on the path and computes the curvature and velocity needed to drive toward it."

3. robotics-10-3.html:552 (PARTLY, only the unchanged half)
   Text: "...computes the optimal command as a softmax-weighted sum across the batch, accelerated with CPU vectorization (AVX2 and MFMA)."
   The new AVX2/MFMA part is SUPPORTED (MPPI README: "CPU vectorization through AVX2 and MFMA"). But the sources say only "The output scores are used to set the best control with a soft max function"; "weighted sum" is not stated.
   Fix: "It then uses a softmax function over the batch scores to set the best control, accelerated with CPU vectorization (AVX2 and MFMA)."

4. robotics-10-3.html:262 (PARTLY, wording risk)
   Text: "...a smaller value creates a smooth potential field across the inflation radius so planners stay in the middle of halls and aisles.[10][8]"
   The direction follows from the formula in inflation_layer.hpp (`exp(-1.0 * cost_scaling_factor_ * (...))`), but the Tuning Guide says "increase your inflation layer cost scale and radius in order to adequately produce a smooth potential" and never names cost_scaling_factor, so ref 8 reads as the opposite.
   Fix: keep ref 10 for the "smaller value" part and attach ref 8 only to "smooth potential field ... middle of halls and aisles" (or say "a gentler decay").

### 10-4

5. robotics-10-4.html:255 (PARTLY, the agy fix did not close the gap)
   Text: "You can send a navigation goal and watch its live feedback right from the ROS 2 command-line interface:[3][4]" followed by `ros2 action send_goal ... --feedback`.
   Added ref 4 (robot_navigator.py) only shows `ActionClient(self, NavigateToPose, 'navigate_to_pose')`; neither it nor NavigateToPose.action mentions the CLI or `--feedback`.
   Source that does (HTTP 200): https://github.com/ros2/ros2_documentation/blob/rolling/source/ROS-Framework/interfaces/actions/Working-with-actions/Understanding-ROS2-Actions/Understanding-ROS2-Actions.rst : "To see the feedback of this goal, add ``--feedback`` to the ``ros2 action send_goal`` command:". (The .html twin sits behind an Anubis bot wall, so cite the .rst on GitHub.)
   Fix: add that page as a reference for this sentence; ref 4 can then be dropped or kept for the action name.

### Pre-existing items inside touched lines (not caused by agy; fix if cheap)

- robotics-10-3.html:438: "Controllers, once called "local planners" in ROS 1, run in a fast loop: 20 times a second by default [13]" cites only the Controller Server page, which does not say the ROS 1 part (navigation_servers.md does: "Controllers, also known as local planners in ROS 1"). Add [1].
- robotics-10-3.html:569 (Wait): "waiting is safer than driving around it" and "so a moving obstacle has time to clear the path" are in no cited source (editorial).
- robotics-10-3.html:425: "The route server is a specialized planner" is a loose paraphrase; the source says the route server "does not contain multiple routing algorithms like the planner".
- robotics-10-3.html:334: "(including the three below, State Lattice, and others)": "others" is not backed by refs 17/18.
- robotics-10-3.html:538: snippet sets `use_velocity_scaled_lookahead_dist: true`; the RPP page's example has `false` (the min/max/time values only apply when true, so it is internally consistent).
- robotics-10-4.html:308: "Blackboard ... a shared key-value memory space" is not defined in refs 7/10 (Gemini left it, as noted in its Not-done list).
- robotics-10-4.html:314: caption says the tree omits selector nodes and error_msg attributes; it also omits FollowPath's `tracking_feedback` attribute (trivial).

## SUPPORTED changed lines (compact)

10-3 (line: ref -> source quote theme):
218 [1] "host a map of algorithm plugins"; route server "set of plugins for scoring edges in the graph, parsing graph files, and performing operations"; 227 [1][2][3] planner global / controller local representation, "A costmap is a regular 2D grid of cells", "used in the planner and controller servers"; 234 [7][8] "taking in a map from either SLAM or map_server", "resizes a non-rolling costmap", "walls and rooms", map_topic default "map"; 237 [5][6] "2D raycasting for 2D lidars, depth", "raytrace clear", clearing: true; 240 [6][9][8] "exponential decay ... near collision", "steer ... away from walls and quickly detect collisions", last plugin in both costmaps; 255 [9][4] inflation_radius, FREE_SPACE = 0 (the "keeps the cost from other layers" is an inference); 259 [9][4] "places a lethal cost around obstacles within the robot's fully inscribed radius", INSCRIBED_INFLATED_OBSTACLE = 253; 262 first two sentences [9][10][6] formula, default 10.0, example 3.0 both costmaps; 265, 320, 321 [6][13][14][3] "hosts the global costmap", "hosts the local costmap", 1 Hz / 5 Hz, odom, rolling_window, 3x3 m, plugins list, "maintaining a local view centered around it"; 326 [6][7][5][15][16][8] class names, LaserScan/PointCloud2, Bresenham, 3.0 / 2.5, Voxel layers; 334 [1][14][17][18] planner computes path with global costmap, three Smac planners incl. State Lattice; 338 [18][17][19] holonomic Dijkstra/A*, "tiny artifacts ... near the end of paths"; 341 [17][20] cost-aware A*, "center of aisles", built-in smoother, circular/omni; 344, 414 [17][21][22] car-like and legged, SE2, DUBIN default, 72 bins = 5 degrees, 0.4 m, REEDS_SHEPP reverse_penalty, analytic expansion ratio, default goal heading; 391 [20][6] Smac 2D YAML matches page, NavFn under GridBased in example params; 412 [6][18][17] use_astar, 146 ms on ~75 m with discontinuity artifacts; 413 (apart from the parameter name) [17][20][22] 4- or 8-connected, cost_travel_multiplier 2.0, 5 cm at factor 2 gives 10 cm; 422-425 [1] smoother and route-server descriptions, "lanes, areas the robot is allowed to navigate, a teach-and-repeat route, or urban roadways"; 429 [23][19][6][21] weights, signal-processing filter, enforce_path_inversion comment "Hybrid A* or State Lattice", "cusps"; 430 [6] DistanceScorer, CostmapScorer; 438 (new part) [1][13] "accesses the local costmap", odometry filtering, 20.0 Hz; 442-448 [24] Dynamic Window Approach, critics list wording; 452 first sentence and 454-458 [25] "service / industrial robot needs", curvature, cost_scaling_dist, approach scaling, footprint projected, "robot will stop"; 461 [26][28][6] successor to TEB, convex/differentiable, 1000@50/2000@30, 100+ Hz and 50+ Hz, 2.8 s; 508 [6][25] snippet values match; 552 AVX2/MFMA [28]; 563, 566, 572 [1][6][29][30] behavior plugins spin/backup/wait, ClearEntireCostmap service in default BT, "email, SMS, Slack, Matrix"; 596 check answer.

10-4: 214, 217 [1][2] cancel/preempt, future, feedback; 237 table cell (PoseStamped, behavior_tree) [3]; 264 [5][6][7][8] "when the XML file of the tree is parsed", BT tick calls action server, Action Server Client names, behavior_plugins "also matches action server names"; 273 [5] "dozens of states and hundreds of transitions", "challenging and error prone"; 284 [7] four categories; 288 [7][10] service client for ClearCostmap; 291 [7][11][10]; 297 [7][10] PipelineSequence re-ticks, RateController + FollowPath in default tree; 304 [7][10] Rate Controller, hz="1.0", Inverter around GlobalUpdatedGoal; 314 [10] omission caption; 376 [7][10]; 382, 453 [6][10] 1.57 / 5.0 / 0.30 at 0.15, "move from a poor location into free space"; 391 [1] "deterministic behavior ... startup and shutdown"; 407, 410, 413 [1] on_configure/on_activate/finalized wording; 417 [12][1] ordered list, reverse order, bond.

10-5: 235 [4] "fully statically-linked, self-contained, executable"; 293 [1][5] "drop-in replaceable with ... global localization", waitUntilNav2Active default localizer 'amcl'; 298 [1] "This does not provide sensor data", scan "based on the static map".

## Output files
- verify84.md (this file), chk84-10-3.json (30 records, 9 partial), chk84-10-4.json (11 records, 3 partial), chk84-10-5.json (3 records, 0 partial)
