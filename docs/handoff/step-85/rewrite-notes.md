# Step 85 Rewrite Notes: `robotics-10-3.html` and `robotics-10-4.html`

## `robotics-10-3.html`

### Section 01: Task servers and costmap layers
- **Terms explained (with source):**
  - `action server` ("ROS nodes that carry out long-running tasks on request"): `assets/js/glossary-data.js` (`action server`) + `robotics-10-4.html` link.
  - `controller` (Nav2 controller server vs physical computer): `robotics-10-3.html` Section 01/04 + `assets/js/glossary-data.js` (`controller`).
  - `plugins` ("interchangeable add-on modules"): `robotics-10-3.html` L218 + `docs/handoff/step-81/audits/jargon-ch9-11.md` L55.
  - `costmap` / global vs local costmap ("global one for the whole area, and the controller uses a local one right around the robot"): `robotics-10-3.html` L227, L320-321 + `assets/js/glossary-data.js` (`costmap`).
  - `PointCloud2` / point clouds ("sets of 3D surface points"): `assets/js/glossary-data.js` (`point cloud`).
  - `SLAM` ("building a map while tracking the robot's location"): `assets/js/glossary-data.js` (`SLAM`).
  - `non-rolling costmap` ("a fixed map that does not move with the robot"): `docs/handoff/step-83/nav2-cites.md` L47 (`rolling_window`).
  - `2D raycasting` ("tracing beams outward from the sensor"): `robotics-10-3.html` L237 + `docs/handoff/step-83/nav2-cites.md` L40, L48.
  - `exponential decay function` ("a penalty that drops off rapidly with distance"): `robotics-10-3.html` L240, L262 + `assets/js/glossary-data.js` (`inflation layer`).
  - `inscribed radius` / `footprint` ("distance from the robot's center to the nearest edge of its outline (footprint)"): `robotics-10-3.html` L259 + `assets/js/glossary-data.js` (`robot footprint`).
  - `smooth potential field` ("a gentle cost slope"): `robotics-10-3.html` L262 + `docs/handoff/step-83/nav2-cites.md` L44.
  - `YAML` parameter file ("a plain-text settings file; 4.7 showed how ROS 2 parameter files work"): `assets/js/glossary-data.js` (`parameter file`) + `docs/handoff/step-81/audits/jargon-ch9-11.md` L26.
  - `Hz` ("times per second"): `assets/js/glossary-data.js` (`frequency`).
  - `rolling_window: true` ("moves with the robot") and `voxel_layer` ("3D obstacle cells"): `docs/handoff/step-83/nav2-cites.md` L47, L48 (`3D volumetric clearance`).
- **Moved into `<details class="deeper">` ("For the curious: inflation formula and costmap YAML parameters"):**
  - The `<div class="article-callout key-formula">` block (unchanged byte-for-byte, with refs `[9][4]`).
  - The `cost_scaling_factor` parameter values (`3.0` example vs `10.0` default, with refs `[9][6]`).
  - The `nav2_params.yaml` `global_costmap` / `local_costmap` `<pre class="article-code">` block (unchanged byte-for-byte).
  - Existing `<details class="deeper">` ("For the curious: pluginlib loading, class names and raycasting details") kept at the end of Section 01.

### Section 02: Global path planners
- **Terms explained (with source):**
  - `pose` ("its position and heading"): `assets/js/glossary-data.js` (`pose`).
  - `wavefront Dijkstra` / `A*` ("grid search"): `docs/handoff/step-83/nav2-cites.md` L51, L56.
  - `holonomic` ("can move in any direction without needing room to turn first"): `robotics-10-3.html` L338.
  - `discontinuity artifacts` ("small jagged discontinuity artifacts"): `robotics-10-3.html` L338, L422 + `docs/handoff/step-83/nav2-cites.md` L51.
  - `differential-drive` ("two driven wheels on one axis") and `omnidirectional` ("can move in any direction"): `assets/js/glossary-data.js` (`differential drive`) + `robotics-10-3.html` L338, L341.
  - `Ackermann` ("steering front wheels like an automobile"), `minimum turning radius` ("a tightest turning circle"), `non-holonomic` ("cannot slide sideways"), and `kinematically feasible` ("paths the vehicle's steering can actually drive"): `robotics-10-3.html` L344, L594 + `docs/handoff/step-83/nav2-cites.md` L53.
  - Table guide prose around the unchanged planner table: `2D Grid (x, y)` / `point mass`, `SE(2) (x, y, θ)` ("tracks position and heading angle θ", from `robotics-10-3.html` L414), `Reeds-Shepp` ("a car-like motion model that allows both forward and reverse driving", from `docs/handoff/step-83/nav2-cites.md` L57), and `AMRs` ("autonomous mobile robots (robots that map their surroundings and plan their own paths)", from `assets/js/glossary-data.js` `AMR`).
- **Moved into `<details class="deeper">` ("For the curious: planner YAML, class names, search graphs and kinematic models"):**
  - The `planner_server` YAML `<pre class="article-code">` block and its intro paragraph (unchanged YAML, with refs `[20][6]`), combined with the existing `NavFn` / `Smac Planner 2D` / `Smac Planner Hybrid-A*` C++ class names and parameter internals (`tolerance`, `downsampling_factor`, `angle_quantization_bins`, `DUBIN` vs `REEDS_SHEPP`, `reverse_penalty`, `w_smooth`, `w_data`).

### Section 03: Smoothers and the route server
- **Terms explained (with source):**
  - `smoother` ("cleans up that path before the robot drives it"): `robotics-10-3.html` L419, L422 + `assets/js/glossary-data.js` (`smoother`).
  - `route server` and `navigation graph` ("a network of connected nodes and travel edges"): `robotics-10-3.html` L425 + `assets/js/glossary-data.js` (`route server`).
  - `cusps` ("direction changes (gear changes, also called cusps)"): `docs/handoff/step-83/nav2-cites.md` L58 (`gear changes or cusps`).
- **Moved into `<details class="deeper">` ("For the curious: smoother optimizers, cusps and route graph scorers"):**
  - `enforce_path_inversion: true` parameter key and `cusps` terminology moved from body prose into the section's existing details box alongside `SimpleSmoother`, `SavitzkyGolaySmoother`, `DistanceScorer`, and `CostmapScorer`.

### Section 04: Local trajectory controllers
- **Terms explained (with source):**
  - `20 Hz` (`times a second`): `assets/js/glossary-data.js` (`frequency`).
  - `control efforts` ("forward and turning speeds"): `robotics-10-3.html` L452 + `assets/js/glossary-data.js` (`geometry_msgs/msg/Twist`).
  - `DWA` / `trajectories` / `critics` ("tests candidate forward and turning speeds and scores the resulting short arcs (trajectories) with a stack of scoring plugins called critics"): `robotics-10-3.html` L442, L550.
  - `lookahead point ("carrot")` ("a point on the path ahead of the robot"): `robotics-10-3.html` L452.
  - `MPC` ("plans several seconds ahead using a motion model"), `Gaussian perturbations` ("random speed variations"), `prediction horizon` ("multi-second lookahead window"), `rollouts` ("candidate paths"), and `softmax` ("a weighted rule that favors the best paths"): `robotics-10-3.html` L461, L500 + `docs/handoff/step-83/nav2-cites.md` L67.
  - Table guide prose around the unchanged controller table: `stochastic sampling` ("testing many random candidate variations"), `rollouts`, and `SIMD` ("Single Instruction, Multiple Data, CPU vector hardware that evaluates many candidate trajectories at once"): `robotics-10-3.html` L461 + `docs/handoff/step-83/nav2-cites.md` L68.
- **Moved into `<details class="deeper">` ("For the curious: controller YAML, critic class names, equations and MPPI batch math"):**
  - DWB critic C++ class names (`ObstacleFootprintCritic`, `BaseObstacleCritic`, `PathAlignCritic`, `PathDistCritic`, `GoalAlignCritic`, `GoalDistCritic`, `RotateToGoalCritic`, `OscillationCritic`).
  - RPP parameter names (`regulated_linear_scaling_min_radius`, `cost_scaling_dist`, `approach_velocity_scaling_dist`, `min_approach_linear_velocity`, `max_allowed_time_to_collision_up_to_carrot`).
  - MPPI formula (`time_steps * model_dt`) and existing DWB/RPP/MPPI equations and vectorization details.
  - The `controller_server` YAML `<pre class="article-code">` block and its intro paragraph (unchanged YAML, with refs `[6][25]`).

### Section 05: Behaviors and recovery
- **Terms explained (with source):**
  - `TF buffers` ("without duplicating expensive copies in memory"): `robotics-10-3.html` L563.
  - `service` vs plugin ("called as a quick service from the behavior tree"): `assets/js/glossary-data.js` (`service`).
  - `rad` ("radians, or rad, about 90 degrees"): `robotics-10-4.html` L382.

### Section 06: Waypoints and fleets
- **Terms explained (with source):**
  - `waypoints` ("a sequence of stops") and `dispatcher` ("fleet manager"): `robotics-10-3.html` L577, L586 + `assets/js/glossary-data.js` (`waypoint following`).

---

## `robotics-10-4.html`

### Section 01: Actions: asking for a long task
- **Terms explained (with source):**
  - `preempt` ("replace"): `docs/handoff/step-83/nav2-cites.md` L134 ("preempt it with a new one").
  - `asynchronously` / `future` ("hands back a placeholder called a future for its result instead of freezing"): `robotics-10-4.html` L217 + `docs/handoff/step-83/nav2-cites.md` L141.
  - `Goal` / `Feedback` / `Result` and table types (`geometry_msgs/PoseStamped`, `builtin_interfaces/Duration`): `robotics-10-4.html` table + `assets/js/glossary-data.js` (`pose`, `feedback message`).
  - `orientation: {w: 1.0}` ("facing forward (w: 1.0 in ROS 2's orientation format)"): `robotics-10-4.html` L261.
  - `XML` ("plain-text Extensible Markup Language") and `tick` ("On each step—called a tick, explained in Section 02"): `robotics-10-4.html` L264, L276.

### Section 02: Behavior trees: how Nav2 makes decisions
- **Terms explained (with source):**
  - `Finite State Machines (FSMs)` ("taught in optional 6.7, where a robot stays in one state at a time and jumps along transition arrows"): `assets/js/glossary-data.js` (`finite state machine`) + `CLAUDE.md` (Ch6 optional).
  - `tick` ("one top-to-bottom check pass"): `robotics-10-4.html` L276 + `assets/js/glossary-data.js` (`behavior tree`).
  - `RUNNING` ("still working on a task that takes more than one tick"): `robotics-10-4.html` L281.
  - `leaf nodes` ("endpoints at the tips of branches") and `wrap ROS 2 service client` ("for a quick one-off request"): `assets/js/glossary-data.js` (`service`) + `robotics-10-4.html` L288.
  - `Decorator Nodes` ("Wrapper nodes placed above a single child"): `robotics-10-4.html` L304 + `docs/handoff/step-81/audits/jargon-ch9-11.md` L44.
  - `Blackboard` ("a simple shared notice board (key/value storage)") and `ports` ("named slots called ports"): `robotics-10-4.html` L308 + `docs/handoff/step-83/nav2-cites.md` L156.

### Section 03: Walking through Nav2's default behavior tree
- **Terms explained (with source):**
  - Shortened XML note ("shortened to omit the selector nodes that pick plugin names and the error_msg attributes"): `docs/handoff/step-83/nav2-cites.md` L157.
  - `ReactiveSequence` (`CheckIfNewPathNeeded`) and `ReactiveFallback` (`RecoveryFallback`): pointed out explicitly right below the XML with the inner condition tags (`GlobalUpdatedGoal`, `IsGoalNearby`, `TruncatePathLocal`, `ValidatePath`, `GoalUpdated`) and an honest note that the walkthrough skips their reactive re-ticking rules.
  - Escalating recovery list split from one 45-word sentence into a 4-item bulleted list (`ClearEntireCostmap`, `Spin` 1.57 rad, `Wait` 5.0 s, `BackUp` 0.30 m at 0.15 m/s).

### Section 04: Lifecycle nodes: starting and stopping in order
- **Terms explained (with source):**
  - `Unconfigured`, `Inactive`, `Active`, `Finalized` rewritten in plain everyday steps in the main list, removing C++ constructor/method jargon from first view.
- **Moved into `<details class="deeper">` ("For the curious: lifecycle callbacks, node_names and design source"):**
  - C++ constructor constraint, `on_configure()`, `on_activate()`, and `node_names` parameter detail moved from Section 04 body into the section's details box alongside `[15]`.

### Section 05: Where to go next
- Formatted `<code>colcon</code>` consistently and kept all five concept headings (`[16]`) and cross-references intact.
