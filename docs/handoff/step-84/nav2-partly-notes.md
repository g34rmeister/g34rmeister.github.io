# Step 84: Nav2 PARTLY Citation Fixes Notes

## Changes Applied

### robotics-10-3.html

- **10-3 · "Instead of hardcoding one fixed loop..."**
  - Old: `each server loads interchangeable modules called plugins at runtime.`
  - New: `the planner, smoother, controller, and behavior servers host interchangeable modules called plugins at runtime, while the route server uses plugins for scoring edges, parsing graphs, and route operations.`
  - Ref & quote: `[1]` (`navigation_servers.md`): "The planner, smoother and controller servers will be configured at runtime with the names (aliases) and types of algorithms to use." (route server uses plugins for scoring edges, parsing graphs and route operations, not multiple algorithms).

- **10-3 · "Both the global planner and the local controller..."**
  - Old: `rely on a shared 2D grid map built by nav2_costmap_2d.`
  - New: `each use a 2D grid map (a costmap) built by nav2_costmap_2d: the planner uses a global one, and the controller uses a local one.`
  - Ref & quote: `[1]` ("The planner will have access to a global environmental representation", "The controller will have access to a local environment representation"), `[3]` (ENV: "A costmap is a regular 2D grid of cells"), `[10]` (`costmap_2d/index.md`: "It is used in the planner and controller servers for creating the space to check for collisions").

- **10-3 · "StaticLayer: Reads the saved floor plan..."**
  - Old: `Reads the saved floor plan from the /map topic, published by a Simultaneous Localization and Mapping (SLAM) node or map server. It fills the base grid with permanent architectural features (walls, columns, safety barriers) and resizes the costmap to fit the building. [5]`
  - New: `Takes in a saved map from Simultaneous Localization and Mapping (SLAM) or map_server (on the /map topic by default). [90] It places static obstacles such as walls and rooms onto the planning space and, by default, resizes a non-rolling costmap to match the incoming map. [90][91]`
  - Ref & quote: `[90]` (STATIC: "taking in a map from either SLAM or `map_server` (or other) to place into the costmap. By default, it resizes a non-rolling costmap to match the incoming map and places the static obstacles on the planning space.", `map_topic` default `"map"`), `[91]` (TUNE: "setting key features like walls and rooms for global planning").

- **10-3 · "ObstacleLayer: Reads live sensors..."**
  - Old: `Reads live sensors such as 2D Light Detection and Ranging (LiDAR) scans or 3D point clouds. It traces sensor beams to mark new obstacles in the robot’s path and clear cells where obstacles have moved away. [5]`
  - New: `Uses 2D raycasting with live sensors such as 2D Light Detection and Ranging (LiDAR), depth sensors, or PointCloud2 point clouds. [4] It marks obstacles in the costmap and raytraces to clear cells where obstacles have moved away. [4][5]`
  - Ref & quote: `[4]` (OBST: "uses 2D raycasting for 2D lidars, depth, or other sensors", `marking`: "Whether source should mark in costmap.", `clearing`: "Whether source should raytrace clear in costmap.", `data_type`: "`"LaserScan"` or `"PointCloud2"`"), `[5]` (`nav2_params.yaml`).

- **10-3 · "InflationLayer: Runs last..."**
  - Old: `It does not mark new sensor obstacles; instead, it propagates an exponential cost decay field outward from every lethal cell to ensure the robot maintains safe clearance. [6]`
  - New: `It places an exponential decay function around lethal obstacles to increase the cost near collisions, helping steer navigation algorithms away from walls and quickly detect collisions. [6][91]`
  - Ref & quote: `[6]` (`inflation.md`: "This layer places an exponential decay functions around obstacles to increase cost to traverse near collision."), `[91]` (TUNE: "Inflates with an exponential function the lethal costs to help steer navigation algorithms away from walls and quickly detect collisions").

- **10-3 · "When d > r_inflation..."**
  - Old: `When d > r_inflation, the inflation layer adds no cost, so an empty cell stays at cost = 0 (FREE_SPACE). [6][2]`
  - New: `Beyond r_inflation (inflation_radius), the layer does not inflate, so the cell keeps the cost from the other layers (0, or FREE_SPACE, for an empty cell). [6][2]`
  - Ref & quote: `[6]` (`inflation.md`: `inflation_radius` "Radius to inflate costmap around lethal obstacles."), `[2]` (`cost_values.hpp`: `static constexpr unsigned char FREE_SPACE = 0;`).

- **10-3 · "Inside that radius the robot would hit..."**
  - Old: `which is why Nav2’s parameter guide simply calls this cost lethal. [6]`
  - New: `which is why Nav2’s parameter guide calls it a lethal cost, even though the code labels this band INSCRIBED_INFLATED_OBSTACLE (253). [6][2]`
  - Ref & quote: `[6]` (`inflation.md`: "It also places a lethal cost around obstacles within the robot's fully inscribed radius"), `[2]` (`cost_values.hpp`: `INSCRIBED_INFLATED_OBSTACLE = 253`).

- **10-3 · "The cost_scaling_factor sets how steeply..."**
  - Old: `The cost_scaling_factor sets how steeply that penalty drops with distance. [6][5] ... A large value makes a sharp cliff that drops to zero fast, letting the robot pass through narrow corridors. [6][5] A smaller value spreads a wide buffer that guides paths toward the open centerline of aisles. [6][5]`
  - New: `The cost_scaling_factor sets how steeply that penalty drops with distance. [6][7] ... In the exponential formula above, a larger value makes the cost drop faster, leaving wider open low-cost space; a smaller value creates a smooth potential field across the inflation radius so planners stay in the middle of halls and aisles. [7][91]`
  - Ref & quote: `[6]` ("Exponential decay factor across inflation radius."; default `10.0`), `[5]` (`cost_scaling_factor: 3.0`), `[7]` (`inflation_layer.hpp`: `exp(-1.0 * cost_scaling_factor_ * (distance * resolution_ - inscribed_radius_))`), `[91]` (TUNE: "They really want to look for a smooth potential field rather than wide open 0-cost spaces in order to stay in the middle of spaces", "for halls, aisles, and similar; **please create a smooth potential to provide the best performance**").

- **10-3 · "Production systems run two separate costmaps..."**
  - Old: `Production systems run two separate costmaps configured in a YAML configuration file: [5]`
  - New: `Nav2’s example parameters configure two separate costmaps in a YAML configuration file (one hosted by the planner server and one by the controller server): [5][15][92]`
  - Ref & quote: `[5]` (`nav2_params.yaml`), `[15]` (CTRL: "It also hosts the local costmap."), `[92]` (PLAN: "It also hosts the global costmap.").

- **10-3 · "global_costmap: Uses the fixed map frame..."**
  - Old: `It updates at 1 Hz across the entire building for long-range path planning. [5]`
  - New: `It updates at 1 Hz and is the map the planner server searches. [5][92]`
  - Ref & quote: `[5]` (`global_frame: map`, `plugins: ["static_layer", ...]`, `update_frequency: 1.0`), `[92]` (PLAN: "It also hosts the global costmap.").

- **10-3 · "local_costmap: Uses the continuous odometry..."**
  - Old: `Uses the continuous odometry (odom) frame with rolling_window: true, creating a 3×3 m sliding grid centered on the robot. It updates at 5 Hz directly from sensor voxels and discards stale static information so the robot can react fast to nearby obstacles. [5]`
  - New: `Uses the odometry (odom) frame with rolling_window: true, maintaining a 3×3 m local view centered on the robot. [5][10] It updates at 5 Hz using voxel_layer and inflation_layer, and has no static_layer in its plugins list. [5]`
  - Ref & quote: `[5]` (`global_frame: odom`, `rolling_window: true`, `width: 3`, `height: 3`, `update_frequency: 5.0`, `plugins: ["voxel_layer", "inflation_layer"]`), `[10]` (`costmap_2d/index.md`: "`rolling_window` ... If `true`, the costmap moves with the robot, maintaining a local view centered around it.", "`width` Width of costmap (m).").

- **10-3 · "The three standard costmap plugins use..."**
  - Old: `... [6][5] ObstacleLayer subscribes directly ... For 3D volumetric clearance, Nav2 provides VoxelLayer and SpatioTemporalVoxelLayer. [5]`
  - New: re-cited `[5][90]` for class names and `/map` subscription, `[4][93][94]` for `ObstacleLayer` raycasting/ranges, and `[91]` for `VoxelLayer` and `SpatioTemporalVoxelLayer`.
  - Ref & quote: `[5]` (class names), `[90]` (STATIC: `/map` from SLAM or `map_server`), `[4]` (OBST: `2D raycasting`, `raytrace_max_range` 3.0, `obstacle_max_range` 2.5, `[min_obstacle_height, max_obstacle_height]`), `[93]` (RAY: "A 2D implementation of Bresenham's raytracing algorithm..."), `[94]` (OBSTCPP line 796 `nav2_util::raytraceLine(`), `[91]` (TUNE: `VoxelLayer` and `SpatioTemporalVoxelLayer`).

- **10-3 · "The planner server computes..."**
  - Old: `The planner server computes an obstacle-free, kinematically valid path from the robot’s current pose to a goal pose using the global costmap. [1] Nav2 supports several swappable planner plugins: [11]`
  - New: `The planner server computes a valid path from the robot’s current pose to a goal pose using the global costmap. [1][92] Nav2 supports several swappable planner plugins (including the three below, State Lattice, and others): [11][95]` (also changed `all three planner plugins` -> `these three planner plugins` in the table intro).
  - Ref & quote: `[1]` ("compute a valid, and potentially optimal, path from the current pose to a goal pose"), `[92]` (PLAN: "It also hosts the global costmap."), `[11]` (Smac index lists 2D, Hybrid-A*, State Lattice), `[95]` (NAVFN: "wavefront Dijkstra or A* expanded holonomic planner").

- **10-3 · "NavFn Planner: The classic ROS..."**
  - Old: `The classic ROS navigation planner. It treats the robot as a point that can move in any direction and finds a grid route quickly. [1][11] Because it tends to cut corners close to obstacles and leaves sharp turns, you usually run a smoother afterward. [1][11]`
  - New: `Uses wavefront Dijkstra (or A*) and assumes a holonomic robot that can move in any direction. [95] Its paths can have small discontinuity artifacts (particularly near the end of paths), so a smoother is often run afterward. [11][14]`
  - Ref & quote: `[95]` (NAVFN: "wavefront Dijkstra or A* expanded holonomic planner"), `[11]` ("For reference: NavFn compute the path in 146ms, including some nasty path discontinuity artifacts"), `[14]` (SG: "particularly in NavFn to remove tiny artifacts that can occur near the end of paths").

- **10-3 · "Smac Planner 2D: A modern 2D grid planner..."**
  - Old: `A modern 2D grid planner that pays attention to inflated cost values. [11] Instead of hugging walls, it steers paths down the centerline of corridors. [11] It also includes a built-in smoother and fits circular differential-drive or omnidirectional robots well. [11]`
  - New: `A cost-aware 2D A* grid planner. [11] Using cost_travel_multiplier, it steers away from high-cost areas and can place paths in the center of aisles. [12] It also includes a built-in smoother and fits circular differential-drive or omnidirectional robots. [11][12]`
  - Ref & quote: `[11]` ("We support circular differential-drive and omni-directional drive robots using the `SmacPlanner2D` planner which implements a cost-aware A* planner."), `[12]` (SMAC2D: `cost_travel_multiplier` "Cost multiplier to apply to search to steer away from high cost areas. Larger values will place in the center of aisles more exactly"; `smoother:` block).

- **10-3 · "Smac Planner Hybrid-A*: Built for car-like..."**
  - Old: `Built for car-like (Ackermann) vehicles and industrial autonomous mobile robots (AMRs) that have a physical minimum turning radius. [11] It plans smooth curves, supports reversing when needed, and matches the robot’s heading at the goal. [11]`
  - New: `Built for car-like (Ackermann) and legged vehicles with a minimum turning radius. [11][96] It computes curvature-constrained, kinematically feasible paths, supports reversing, and (in its default goal heading mode) plans to the orientation of the user’s goal pose. [11][96][97]`
  - Ref & quote: `[11]` ("We support car-like (ackermann) and legged vehicles using the `SmacPlannerHybrid` plugin"; "kinematically feasible and support reversing"), `[96]` (SMACH: `minimum_turning_radius` "Minimum turning radius in meters of vehicle"; `goal_heading_mode` "With default mode, the planner will plan the goal with the orientation of the goal pose as was sent by the user."), `[97]` (SMACRM: "useful for curvature constrained or kinematically feasible planning").

- **10-3 · "Here is how to configure a planner..."**
  - Old: `This example, from the Smac 2D configuration page, selects SmacPlanner2D...`
  - New: `This example, adapted from the Smac 2D configuration page and Nav2’s example parameters, selects SmacPlanner2D...`
  - Ref & quote: `[12]` (SMAC2D example block), `[5]` (`planner_server`, `expected_planner_frequency: 20.0`, `planner_plugins: ["GridBased"]`).

- **10-3 · "NavFn (nav2_navfn_planner::NavfnPlanner)..."**
  - Old: `Computes a global navigation function using Dijkstra’s wave-front propagation or 2D A* over the grid, assuming a holonomic point-mass robot. It typically finishes in ~100–150 ms on large maps, though its paths can have angular discontinuities. [1][11]`
  - New: `Uses wavefront Dijkstra’s expansion or A* (use_astar) as a holonomic planner. [5][95] In the Smac comparison on a roughly 75 m path, it took 146 ms and left path discontinuity artifacts. [11]`
  - Ref & quote: `[5]` (`nav2_navfn_planner::NavfnPlanner`), `[95]` (NAVFN: "wavefront Dijkstra or A* expanded holonomic planner"; `use_astar`), `[11]` ("For reference: NavFn compute the path in 146ms, including some nasty path discontinuity artifacts" for "a roughly 75 m path").

- **10-3 · "Smac Planner 2D (nav2_smac_planner::SmacPlanner2D)..."**
  - Old: `... and includes an integrated conjugate gradient smoother. [11]`
  - New: `... and includes an integrated smoother. [11][12][97]`
  - Ref & quote: `[11]` (Smac index), `[12]` (SMAC2D: `cost_travel_multiplier`, `smoother:` block), `[97]` (SMACRM: "2D grid-search with either 4 or 8-connected neighborhoods").

- **10-3 · "Smac Planner Hybrid-A* (nav2_smac_planner::SmacPlannerHybrid)..."**
  - Old: `Searches an SE(2) state space (position and heading) for non-holonomic robots constrained by a minimum_turning_radius (for example, 0.4 m). It quantizes headings into angular bins (typically 72 bins, or 5° resolution) and builds curvature-continuous trajectories with Dubins or Reeds-Shepp motion models. It also supports bidirectional search with a configurable reverse_penalty, and it runs analytic expansions to snap straight to the goal pose once within heuristic distance. [11]`
  - New: `Searches an SE(2) state space (position and heading) with collision checking, constrained by a minimum_turning_radius (for example, 0.40 m). [96][97] It quantizes headings with angle_quantization_bins (default 72, for 5° increments) and uses DUBIN (the default) or REEDS_SHEPP motion models. [96][97] When using REEDS_SHEPP, it supports reversing with a configurable reverse_penalty, and it attempts analytic expansions at a frequency proportional to its configured ratio and the minimum heuristic. [96]`
  - Ref & quote: `[96]` (SMACH: `angle_quantization_bins` default 72 for 5 degree increments, `minimum_turning_radius: 0.40`, `DUBIN` default / `REEDS_SHEPP`, `reverse_penalty` in `REEDS_SHEPP`, analytic expansions proportional to ratio and minimum heuristic), `[97]` (SMACRM: "SE2 (X, Y, theta) search and collision checking on Dubin or Reeds-Shepp motion models").

- **10-3 · "That graph can model designated warehouse aisles..." (and quiz item)**
  - Old (body): `That graph can model designated warehouse aisles, virtual highway lanes, or teach-and-repeat paths. [1][5]`
  - New (body): `That graph can represent lanes, areas the robot is allowed to navigate, a teach-and-repeat route, or urban roadways. [1]`
  - Old (quiz): `(such as designated warehouse aisles, automated guided vehicle (AGV) guide paths, or virtual road networks) rather than searching through the unconstrained free-space costmap grid.`
  - New (quiz): `(such as lanes, areas the robot is allowed to navigate, a teach-and-repeat route, or urban roadways) rather than searching through the free-space costmap.`
  - Ref & quote: `[1]` (`navigation_servers.md`: "a graph that can be generated to represent lanes, areas the robot is allowed to navigate, a teach-and-repeat route, urban roadways, and more.").

- **10-3 · "With non-holonomic planners like Hybrid-A*..."**
  - Old: `With non-holonomic planners like Hybrid-A*, setting enforce_path_inversion: true keeps cusp points intact where the robot shifts between forward and reverse gears. [5]`
  - New: `With planners like Hybrid-A* or State Lattice, setting enforce_path_inversion: true ensures the smoother does not smooth over direction changes (also called cusps). [5][96]`
  - Ref & quote: `[5]` (`enforce_path_inversion: true` `# True for Hybrid A* or State Lattice to not smooth over directional changes`), `[96]` (SMACH: "inverting the direction of travel ... commonly called gear changes or cusps.").

- **10-3 · "Route graphs are scored by plugins..."**
  - Old: `Route graphs are scored by plugins such as DistanceScorer and CostmapScorer. [1][5]`
  - New: `Route graphs are scored by plugins such as DistanceScorer and CostmapScorer. [5]`
  - Ref & quote: `[5]` (`edge_cost_functions: ["DistanceScorer", "CostmapScorer"]`).

- **10-3 · "Each cycle, a controller reads..." & "Nav2 offers three main..." & "Controllers publish geometry_msgs/msg/Twist..."**
  - Old (:438): `Each cycle, a controller reads the local costmap and current odometry, then outputs velocity commands on cmd_vel to track the path while dodging moving obstacles. [1] Nav2 offers three main controller architectures: [16][17][18]`
  - New (:438): `Each cycle, a controller accesses the local costmap (local environment representation) and filtered odometry velocity, then computes feasible control efforts for the robot base to follow. [1][15] Three of Nav2’s controllers are: [16][17][18]`
  - Old (:550): `<p>Controllers publish geometry_msgs/msg/Twist velocity messages on cmd_vel. [1]</p>`
  - New (:550): dropped sentence (unsupported by `[1]`).
  - Ref & quote: `[1]` ("The controller will have access to a local environment representation to attempt to compute feasible control efforts for the base to follow."), `[15]` (CTRL: "The controller server filters the velocity portion of the odometry messages received before sending them to the controller plugin.").

- **10-3 · "DWB Controller: An extensible update..." (and critic bullets)**
  - Old: `An extensible update to the Dynamic Window Approach (DWA). [16] At each tick, it samples reachable forward and turning speeds within the robot’s acceleration limits and simulates short curved arcs ahead. [16] It scores every candidate arc using a stack of critic plugins: [16]` + uncited bullets (`Discards or heavily penalizes arcs that hit obstacles or enter inflated cost zones.`, `Guides in-place rotation... once the robot reaches the target spot.`, `Penalizes rapid back-and-forth flipping that makes robots jitter in tight doorways.`).
  - New: `A ROS 2 controller using the Dynamic Window Approach (DWA). [16] It samples velocities and scores trajectories with a stack of critic plugins: [16]` + `ObstacleFootprint checks the full robot footprint against obstacles; BaseObstacle penalizes trajectories near obstacles. [16]`, `Encourages in-place rotation to match the goal heading. [16]`, `Penalizes oscillating back-and-forth motion. [16]`.
  - Ref & quote: `[16]` (`dwb_controller/index.md`: "It is a fork of David Lu's controller modified for ROS 2 using the Dynamic Window Approach.", `BaseObstacle`: "Penalizes trajectories near obstacles.", `ObstacleFootprint`: "Checks full robot footprint against obstacles.", `RotateToGoalCritic`: "Encourages in-place rotation to match goal heading.", `OscillationCritic`: "Penalizes oscillating back-and-forth motion.").

- **10-3 · "Regulated Pure Pursuit: A geometric tracking algorithm..." (and bullets)**
  - Old: `A geometric tracking algorithm built for industrial service robots and AMRs. [17] Instead of testing many velocity combinations, it computes the circular arc needed to steer toward a moving lookahead point (“carrot”) placed ahead on the path. [17] Crucially, it introduces three adaptive regulation mechanisms: [17]` + bullets mentioning `preventing high-speed centrifugal skidding`, `granting sensors more integration time in tight corridors`, `Linearly ramps speed down... to achieve clean, overshoot-free stops`.
  - New: `A controller specifically targeting service and industrial robot needs. [17] Instead of testing many velocity combinations, it follows the drivable arc between the robot and a lookahead point (“carrot”) on the path. [98] It uses adaptive velocity regulation features, including: [17]` + bullets using `[17]` wording (`to reduce overshoot at high speeds around blind corners`, `Slows linear velocity in proximity to obstacles, triggered when within cost_scaling_dist of an obstacle`, `Starts slowing down at approach_velocity_scaling_dist from the end of the path, down to a minimum threshold of min_approach_linear_velocity to ensure progress when approaching the goal`).
  - Ref & quote: `[17]` (`configuring_regulated_pp.md`: "specifically targeting service / industrial robot needs.", "reduce overshoot at high speeds around blind corners", "The minimum distance from an obstacle to trigger the scaling of linear velocity", "The distance (m) left on the path at which to start slowing down", "The minimum velocity (m/s) threshold to apply when approaching the goal to ensure progress."), `[98]` (RPPRM: "The drivable arc between the robot and the carrot").

- **10-3 · "MPPI Controller: Model Predictive Path Integral..."**
  - Old: `an advanced Model Predictive Control (MPC) method. [18] Unlike older gradient-based MPC, it does not require smooth, textbook mathematical formulas to optimize a path. [18] At each cycle, it tests a large batch (for example, 1,000–2,000) of randomized candidate paths over a multi-second horizon using the robot’s motion model (DiffDrive, Omni, or Ackermann) and scores them with critics. [18] It computes a weighted blend across the batch into an optimal velocity command and runs at 30–100+ Hz on modern multi-core central processing units (CPUs). [18]`
  - New: `a Model Predictive Control (MPC) variant and successor to TEB and pure path-tracking MPC controllers. [18] It supports objective functions that do not need to be convex or differentiable. [18] At each cycle, it applies a batch (for example, 1,000 at 50 Hz or 2,000 at 30 Hz) of randomly sampled Gaussian perturbations over a prediction horizon (time_steps * model_dt, such as 2.8 s in Nav2’s example parameters) using the robot’s motion model (Differential, Omnidirectional, or Ackermann) and scores them with critics. [18][5] It sets the best control using a softmax function and has been measured at 100+ Hz on a 4th-generation Intel i5 processor (or 50+ Hz in its README). [18][99]`
  - Ref & quote: `[18]` (`configuring_mppic.md`: "The MPPI algorithm is an MPC variant", "a successor to TEB and pure path tracking MPC controllers", "objective functions which are not require to be convex nor differentiable", "`1000` @ 50 Hz or `2000` @ 30 Hz", "Differential, Omnidirectional, and Ackermann robots", "`time_steps * model_dt` is the prediction horizon", "set the best control with a soft max function", "measured to run at 100+ Hz on a modest Intel processor (4th gen i5)"), `[5]` (`time_steps: 56`, `model_dt: 0.05`), `[99]` (MPPIRM: "50+ Hz").

- **10-3 · "MPPI (nav2_mppi_controller::MPPIController)..."**
  - Old: `accelerated with multi-threaded Single Instruction, Multiple Data (SIMD) instructions. [18]`
  - New: `accelerated with CPU vectorization (AVX2 and MFMA). [18][5][99]`
  - Ref & quote: `[18]` (`configuring_mppic.md`), `[5]` (`time_steps: 56`, `model_dt: 0.05`), `[99]` (MPPIRM: "relies on CPU vectorization through AVX2 and MFMA").

- **10-3 · "Recovery behaviors handle..." & "ClearCostmap..."**
  - Old: `In Nav2, the behavior_server hosts modular behavior plugins that share costmaps and transform (TF) buffers without duplicating expensive memory instances: [1][5]` + `ClearCostmap: Clears leftover sensor artifacts or ghost obstacles from costmaps after dynamic obstacles move away or perception filters misbehave. [1]`
  - New: `In Nav2, the behavior_server hosts modular behavior plugins (such as spin, backup, and wait) that share costmaps and transform (TF) buffers without duplicating expensive memory instances, while costmap clearing is called as a service from the behavior tree: [1][5][19][20]` + `ClearCostmap (called from the behavior tree): Clears fake obstacles left in the costmap when faults occur in the perception system. [1][20]`
  - Ref & quote: `[1]` ("Examples may include faults in the perception system resulting in the environmental representation being full of fake obstacles. The clear costmap recovery would then be triggered to allow the robot to move."), `[19]` (BEH default plugins: `spin, backup, drive_on_heading, wait`), `[20]` (BTXML: `<ClearEntireCostmap ... service_name="local_costmap/clear_entirely_local_costmap"/>`).

- **10-3 · "If autonomous recovery routines fail..."**
  - Old: `It can send alerts via Short Message Service (SMS), Slack, or factory Supervisory Control and Data Acquisition (SCADA) systems. [1]`
  - New: `It can send alerts via email, Short Message Service (SMS), Slack, or Matrix. [1]`
  - Ref & quote: `[1]` ("This can be done via email, SMS, Slack, Matrix, etc.").

---

### robotics-10-4.html

- **10-4 · "Suppose you tell an autonomous mobile robot..."**
  - Old: `That trip takes time, and things change along the way. Obstacles can move, the robot may need a new path, or an operator may need to cancel the mission mid-trip. [1]`
  - New: `Navigation takes time, and the client may want to cancel or preempt the goal mid-trip. [1][2]`
  - Ref & quote: `[1]` ("action servers are a common way to control long running tasks like navigation."), `[2]` (ROSACT: "the ability to cancel or preempt the goal.").

- **10-4 · "Because navigation takes time, Nav2 uses..."**
  - Old: `An action server manages a long-running, asynchronous (non-blocking), and preemptible (cancelable) task. First, a client sends a goal. Next, the server streams live feedback while working, and it returns a final result status when the job ends. [1]`
  - New: `An action server handles a long-running task asynchronously (returning a future to its result) and supports canceling or preempting the goal. [1][2] First, a client sends a goal. Next, the server streams live feedback while working, and returns a result when the job ends. [1]`
  - Ref & quote: `[1]` ("return a future to its result", "provide feedback to their clients"), `[2]` (ROSACT: "the ability to cancel or preempt the goal.").

- **10-4 · Goal table row ("The target 3D coordinate pose...")**
  - Old: `The target 3D coordinate pose and frame (typically map), plus an optional path to a custom behavior tree XML file.`
  - New: `The target pose (a PoseStamped, so it carries a coordinate frame) and a behavior tree name.`
  - Ref & quote: `[3]` (`NavigateToPose.action`: `geometry_msgs/PoseStamped pose`, `string behavior_tree`).

- **10-4 · "You can send a navigation goal..."**
  - Old: `You can send a navigation goal and watch its live feedback right from the ROS 2 command-line interface: [3]`
  - New: `You can send a navigation goal and watch its live feedback right from the ROS 2 command-line interface: [3][90]`
  - Ref & quote: `[3]` (`NavigateToPose.action` fields), `[90]` (`robot_navigator.py`: `ActionClient(self, NavigateToPose, 'navigate_to_pose')`). Note: `--feedback` (ROS 2 actions tutorial) listed under Not done below because the tutorial URL is not in the report.

- **10-4 · "The BT Navigator (bt_navigator) acts as..."**
  - Old: `Instead, it loads an Extensible Markup Language (XML) behavior tree and writes the goal pose onto a shared memory board called a blackboard. ... It calls /compute_path_to_pose on the planner server, /follow_path on the controller server, and recovery actions like /spin or /backup on the behavior server. [4]`
  - New: `Instead, it parses an Extensible Markup Language (XML) behavior tree. [5] As the tree ticks (Section 02 explains behavior trees and ticks), its behavior tree nodes call the action servers from 10.3 to process each task: ComputePathToPose calls the planner server, FollowPath calls the controller server, and Spin, Wait, and BackUp call the behavior server (where action server names match the plugin names such as spin and backup). [4][7][91]`
  - Ref & quote: `[4]` ("When the behavior tree ticks the corresponding BT node, it will call the action server to process its task."), `[5]` ("when the XML file of the tree is parsed"), `[7]` (`nav2_specific_nodes.md`: `ComputePathToPose`, `FollowPath`, `Spin, Wait, Backup - Behaviors Action Server Client`), `[91]` (BEH: "List of plugin names to use, also matches action server names").

- **10-4 · "Traditional mobile robot control often relied..."**
  - Old: `In an FSM, adding one new recovery action or sensor condition requires adding links across dozens of existing states, creating brittle code that is hard to maintain. [5]`
  - New: `With many possible states and rules, an FSM can have dozens of states and hundreds of transitions, which becomes challenging and error prone. [5]`
  - Ref & quote: `[5]` (`behavior_trees.md`: "challenging and error prone with many possible states and rules"; "a finite state machine (FSM) which may have dozens of states and hundreds of transitions").

- **10-4 · "BehaviorTree.CPP defines four main node categories..."**
  - Old: `BehaviorTree.CPP defines four main node categories: [7]`
  - New: `Nav2’s behavior tree documentation groups nodes into four categories: [7]`
  - Ref & quote: `[7]` (`nav2_specific_nodes.md` sections Action, Condition, Decorator, Control).

- **10-4 · "Action Nodes: Leaf nodes..."**
  - Old: `Leaf nodes at the ends of branches that do the actual work. In Nav2, action nodes usually wrap ROS 2 action or service clients. ... They return RUNNING while the server works, then resolve to SUCCESS or FAILURE when the sub-task finishes. [7]`
  - New: `Leaf nodes that do the actual work. In Nav2, an action node is often connected to a ROS 2 action server, though some (such as costmap clearing) wrap a ROS 2 service client instead. ... They return RUNNING while still running, and SUCCESS or FAILURE otherwise. [7][9]`
  - Ref & quote: `[7]` ("An `ActionNode` in the context of BTs is not necessarily connected to an Action Server in the ROS 2 context (but often it is)", "`ClearCostmapService` action node is *not* an action server client, but a service client", "return `SUCCESS` ... `RUNNING` when still running, and will return `FAILURE` otherwise."), `[9]` (BTXML: `<ClearEntireCostmap ... service_name=...>`).

- **10-4 · "Condition Nodes: Leaf nodes..."**
  - Old: `Leaf nodes that check system status without sending motor commands or blocking. They inspect the current state and typically return SUCCESS if the condition is true and FAILURE otherwise. Examples include GoalUpdated (checks if an operator sent a new destination)...`
  - New: `Check a condition and typically return SUCCESS if it is true and FAILURE otherwise. Examples include GoalUpdated (checks if the goal on the goal topic has been updated)...`
  - Ref & quote: `[7]` (`nav2_specific_nodes.md`: "Typically they will return `SUCCESS` if the condition is true and `FAILURE` otherwise."; "GoalUpdated - Checks if the goal on the goal topic has been updated").

- **10-4 · "PipelineSequence: A specialized Nav2..."**
  - Old: `A specialized Nav2 control node. A standard Sequence only ticks the single child currently running. By contrast, PipelineSequence re-ticks earlier running children on every tick. This lets Nav2 plan and track concurrently: the planner keeps updating the path ahead while the controller drives the robot.`
  - New: `A specialized Nav2 control node that re-ticks earlier children when a child returns RUNNING. In the default tree, it contains the planner (inside RateController) and FollowPath, so Nav2 can keep updating the path ahead while the controller drives the robot. [7][9]`
  - Ref & quote: `[7]` ("The `PipelineSequence` control node re-ticks previous children when a child returns `RUNNING`."), `[9]` (BTXML: `PipelineSequence` containing `RateController` + `ComputePathToPose` and `FollowPath`).

- **10-4 · "Decorator Nodes: Wrapper nodes..."**
  - Old: `Wrapper nodes that hold exactly one child and change how it runs. Examples include RateController (limits how often its child ticks to a fixed rate, such as hz="1.0" for 1 Hz replanning) and Inverter (flips SUCCESS to FAILURE and vice versa). [7]`
  - New: `Nodes such as RateController (controls how often its child node ticks at a constant frequency, such as hz="1.0" in the default tree) and Inverter (used in the default tree around GlobalUpdatedGoal). [7][9]`
  - Ref & quote: `[7]` ("Rate Controller - Controls the ticking of its child node at a constant frequency. The tick rate is an exposed port"), `[9]` (BTXML: `<RateController hz="1.0">` and `<Inverter><GlobalUpdatedGoal/></Inverter>`).

- **10-4 · "Once you know what each node type does..."**
  - Old: `Below is the default tree, navigate_to_pose_w_replanning_and_recovery.xml, that runs inside the BT Navigator...`
  - New: `Below is the default tree, navigate_to_pose_w_replanning_and_recovery.xml (shortened to omit the selector nodes and error_msg attributes), that runs inside the BT Navigator...`
  - Ref & quote: `[9]` (BTXML contains the five `*Selector` nodes and `error_msg=` attributes omitted from the excerpt).

- **10-4 · "Continuous Pipelined Replanning: Inside NavigateWithReplanning..."**
  - Old: `and sending velocity commands to the robot base.`
  - New: `and calling the controller server to follow the path. [7][9]`
  - Ref & quote: `[7]` ("FollowPath - FollowPath Action Server Client (Controller Interface)"), `[9]` (BTXML).

- **10-4 · "Escalating Recovery Subtree: If local fixes fail..." (and quiz item)**
  - Old (:382): `RoundRobin tries stronger actions one by one: first clearing both local and global costmaps, then spinning 90 degrees (1.57 radians, or rad) to clear sensor blind spots, waiting 5.0 seconds for moving obstacles to walk away, and backing up 0.30 meters out of tight corners.`
  - New (:382): `RoundRobin tries actions one by one: first clearing both local and global costmaps, then spinning 1.57 radians (rad, about 90 degrees), waiting 5.0 seconds, and backing up 0.30 meters (at 0.15 m/s) to move from a poor location into free space. [4][9]`
  - Old (:453): `waiting 5.0 seconds for dynamic obstacles to clear, and backing up 0.30 meters.`
  - New (:453): `waiting 5.0 seconds, and backing up 0.30 meters.`
  - Ref & quote: `[4]` (`navigation_servers.md`: "Backing up or spinning in place ... allow the robot to move from a poor location into free space it may navigate successfully"), `[9]` (BTXML: `<Spin spin_dist="1.57"`, `<Wait wait_duration="5.0"`, `<BackUp backup_dist="0.30" backup_speed="0.15"`).

- **10-4 · "Imagine turning on a mobile robot..."**
  - Old: `Imagine turning on a mobile robot and having its path follower try to drive the wheels before the map has even finished loading. In a multi-node robot system, nodes that start reading sensors before parameters load or before coordinate transforms are ready cause timing bugs (race conditions) and sudden crashes. To start up and shut down in a predictable order, every Nav2 server runs as a managed lifecycle node. [1]`
  - New: `Imagine turning on a mobile robot and having its path follower try to act before the map has even finished loading. To achieve deterministic behavior during startup and shutdown, every Nav2 server runs as a managed lifecycle node. [1]`
  - Ref & quote: `[1]` (`ros2.md`: "This helps in deterministic behavior of ROS systems in startup and shutdown.", "all servers utilize it.").

- **10-4 · "Inactive: The configure transition..."**
  - Old: `Now it reads parameters, sets up memory buffers, subscribes to static maps and sensor topics, and loads its plugin algorithms. Crucially, the node stays quiet: it does not run callbacks, publish transforms, or send velocity commands.`
  - New: `Now it sets up all parameters, ROS networking interfaces, and (for safety systems) dynamically allocated memory, while staying inactive and not yet processing data.`
  - Ref & quote: `[1]` (`ros2.md`: "The configuration stage, triggering the `on_configure()` method, will setup all parameters, ROS networking interfaces, and for safety systems, all dynamically allocated memory.").

- **10-4 · "Active: The activate transition..."**
  - Old: `It turns on its lifecycle publishers, starts its execution timers, and begins real-time navigation work.`
  - New: `It activates the ROS networking interfaces and sets program states to start processing information.`
  - Ref & quote: `[1]` (`ros2.md`: "The activation stage, triggering the `on_activate()` method, will activate the ROS networking interfaces and set any states in the program to start processing information.").

- **10-4 · "Finalized: The shutdown transition..."**
  - Old: `The shutdown transition moves the node here when stopping. It frees dynamic resources, stops threads, and safely destroys the node.`
  - New: `Stopping transitions the node through deactivating, cleaning up, and shutting down to end in the finalized state, where networking interfaces stop processing, memory is deallocated, and the node exits cleanly.`
  - Ref & quote: `[1]` (`ros2.md`: "To shutdown, we transition into deactivating, cleaning up, shutting down and end in the finalized state. The networking interfaces are deactivated and stop processing, deallocate memory, exit cleanly").

- **10-4 · "If any critical server crashes..."**
  - Old: `If any critical server crashes, the bond breaks...`
  - New: `If a server crashes, the bond breaks, and the lifecycle manager transitions the system down to prevent a critical failure.`
  - Ref & quote: `[1]` (`ros2.md`: "If a server crashes, it lets the lifecycle manager know and transition down the system to prevent a critical failure.").

---

### robotics-10-5.html

- **10-5 · "Micromamba is a single, self-contained..."**
  - Old: `Micromamba is a single, self-contained program file that needs nothing else installed first. [4]`
  - New: `Micromamba is a fully statically linked, self-contained executable. [4]`
  - Ref & quote: `[4]` (`micromamba-installation.html`: "micromamba is a fully statically-linked, self-contained, executable.").

- **10-5 · "The map to odom transform..."**
  - Old: `It stands in for global localization (10.1), so no Adaptive Monte Carlo Localization (AMCL) is needed. [1]`
  - New: `It is drop-in replaceable with global localization (10.1), so no separate localization node such as Adaptive Monte Carlo Localization (AMCL, Nav2’s default localizer) is needed. [1][10]`
  - Ref & quote: `[1]` (`nav2_loopback_sim/README.md`: "It is drop-in replaceable with AMR simulators and global localization by providing: - Map -> Odom transform"), `[10]` (`robot_navigator.py`: `def waitUntilNav2Active(self, navigator: str = 'bt_navigator', localizer: str = 'amcl'):`).

- **10-5 · "It does not simulate real sensors..."**
  - Old: `It does not simulate real sensors. Instead, it can publish a laser scan computed from the static map to keep the collision monitor fed. [1]`
  - New: `It does not provide real sensor data. Instead, it can publish a laser scan based on the static map to keep the collision monitor fed. [1]`
  - Ref & quote: `[1]` (`nav2_loopback_sim/README.md`: "Note: This does not provide sensor data", "`scan`: To publish a range laser scan sensor based on the static map").

---

## Not done

- **10-4 · CLI `--feedback` flag (`10-4:255-259`)**: Added `[90]` (`robot_navigator.py`) for `/navigate_to_pose`, while `nav2-cites.md` does not give an exact URL for the ROS 2 actions tutorial covering `--feedback`.
- **10-4 · `Sequence` control node (`10-4:296`)**: Left unchanged because `nav2-cites.md` does not give the exact `behaviortree.dev` URL for `BTCPP-Seq` and `[7]` does not define `Sequence`.
- **10-4 · `Fallback` (Selector) control node (`10-4:300`)**: Left unchanged because `nav2-cites.md` does not give the exact `behaviortree.dev` URL for `BTCPP-Fb` and `[7]` does not define `Fallback`.
- **10-4 · `Blackboard` definition (`10-4:308`)**: Left unchanged because `nav2-cites.md` does not give the exact `behaviortree.dev` URL for `BTCPP-BB` (`[7]` and `[9]` show ports like `path="{path}"`, not the term "Blackboard").
- *(Already completed in Step 83, no edit needed)*: `10-4:240-243` (10–20 Hz already removed) and `10-4:276` (`bt_loop_duration` already applied).

## Summary

Applied PARTLY citation fixes across `robotics-10-3.html`, `robotics-10-4.html`, and `robotics-10-5.html`, adding `ref-90`–`ref-99` to `robotics-10-3.html` and `ref-90`–`ref-91` to `robotics-10-4.html` using exact URLs from `nav2-cites.md`. Narrowed unsupported prose, aligned parameter/behavior descriptions with the quoted Nav2 sources, and kept `<pre>` blocks intact. Four `10-4` items depending on unprovided external URLs (`--feedback` tutorial, `BTCPP-Seq`, `BTCPP-Fb`, `BTCPP-BB`) remain in Not done.
