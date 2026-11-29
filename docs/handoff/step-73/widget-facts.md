# Step 73 widget facts

Every on-screen string in the five new widgets (`assets/js/widgets.js`), traced to its lesson sentence. Wording is copied or lightly restated. "UI" means interface text that makes no factual claim.

## bc-checks (8-4)
| On-screen string | Lesson sentence (section) |
|---|---|
| Sender / Receiver (safety device); Black channel: standard cables, switches | "Safety messages and ordinary messages travel on the same cable and through the same switches." (8-4 §02) |
| Network errors: Incorrect sequence, Corruption, Delay, Incorrect addressing | "repetition, loss, addition, incorrect sequence, corruption, delay and incorrect addressing of telegrams" (§02) |
| Incorrect sequence -> Counter: "A consecutive telegram counter ensures the correct sequence." | "Counter: a consecutive telegram counter ensures the correct sequence." (§02) |
| Corruption -> Checksum (CRC): "Checksums are used to catch data corruption." | "Checksum (CRC): checksums are used to catch data corruption." (§02) |
| Delay -> Watchdog: "a timer that is triggered with each new telegram, to detect delays" | "Watchdog: a timer that is triggered with each new telegram, to detect delays." (§02) |
| Incorrect addressing -> F-address / production identifier; "unique address of a safe communication node, used to check the authenticity of the connection" | SEW-EURODRIVE sentence (§03: "the F-address the unique address of a safe communication node ... used to check the authenticity of the connection"); "Each safety transmission carries a production identifier, which makes sure the message arrives at the correct receiver" (§04). Pairing is the widget's reading of these two sentences. |
| "The checks happen in the sending and receiving safety devices, not in the network" | "The checks happen in the sending and receiving safety devices, so the switches and cables in between are not part of the safety function." (§02) |
| "safe state: value 0"; substitute value "0", emergency stop treated as actuated | "the substitute value '0' is used on the safe controller, so for an emergency stop input the '0' safe state is assumed as if the emergency stop had been actuated." (§02) |
| "An output module that detects an error switches off all its safe outputs." | "if it detects an error, all safe outputs on the module are switched off." (§02) |
| "Also on Phoenix Contact's list ... repetition, loss and addition" (no pairing) | Same error-list sentence (§02); the lesson pairs no check with them. |

## maint-strategy (9-1)
| On-screen string | Lesson sentence (section) |
|---|---|
| Reactive, run-to-failure; trigger "done after equipment has failed or stopped. Nothing is done until something breaks." | "The simplest approach is run-to-failure servicing"; "Reactive maintenance is maintenance done after equipment has failed or stopped."; "Nothing is done until something breaks." (§01) |
| Example: DOE "run it till it breaks" mode | "It calls reactive maintenance basically the 'run it till it breaks' maintenance mode." (§01) |
| 45.7 percent reactive; 3.3 times more downtime | "On average, 45.7 percent of manufacturing machinery maintenance is reactive maintenance."; "...experience 3.3 times more downtime than those relying on it least." (§01) |
| Preventive, planned schedule; trigger text | "Preventive maintenance is maintenance that is scheduled, timed, or based on an operating cycle."; "The work is done on schedule whether or not the machine shows a problem." (§01) |
| Example: lubricant by calendar time or run time; oil by distance driven | "activities such as changing lubricant are based on calendar time or equipment run time."; "Changing oil by distance driven is the preventive case." (§01) |
| Predictive, observed data; trigger text | "Predictive maintenance is initiated based on predictions of failure made using observed data such as temperature, noise, and vibration."; "Instead of a calendar, the trigger is a measurement that suggests a part is wearing out." (§01) |
| Example: oil analyzed; monitor vibration, temperature, lubrication degradation | "Having the oil analyzed to determine its actual condition and lubrication properties is the predictive case."; "predictive work means periodically monitoring for excessive vibration, temperature and/or lubrication degradation." (§01) |
| Fifteen percent less downtime, eighty-seven percent lower defect rate | "Among plants relying primarily on planned maintenance, leading adopters of predictive maintenance achieved fifteen percent less downtime and an eighty-seven percent lower defect rate." (§01) |

## rev-counter (9-5)
| On-screen string | Lesson sentence (section) |
|---|---|
| Controller / Backup battery / Revolution counters boxes | "each motor has a resolver ... the controller also counts whole motor turns (the revolution counter)"; "The controller also depends on a backup battery while the robot is switched off." (9-5 §01) |
| "The controller depends on the backup battery while the robot is switched off." | Same battery sentence (§01) |
| Alert 38213 Battery charge low; less than 2 months | "the battery low alert (38213 Battery charge low) is displayed when remaining backup capacity (robot powered off) is less than 2 months." (§01) |
| "keep the power to the controller turned on until the battery is to be replaced" (to avoid an unsynchronized robot) | "The recommendation to avoid an unsynchronized robot is to keep the power to the controller turned on until the battery is to be replaced." (§01) |
| 36 months / 18 months battery lifetime | "The typical lifetime of a new battery is 36 months if the robot is powered off 2 days/week or 18 months if the robot is powered off 16 h/day." (§01) |
| "Update the revolution counters." as last step of battery replacement | "The last step of that manual's battery replacement procedure is 'Update the revolution counters.'" (§01) |
| When an update is needed (manual calibration values; against synchronization position) | "Updating the revolution counter is necessary when calibration values have been entered manually or an axis revolution counter must be updated against the synchronization position." (§01) |
| Two update steps (zero positions at synchronization marking; FlexPendant taps) | "The first step ... move the robot and positioner axes to their respective zero positions at the synchronization marking."; "tap Calibration, select the mechanical unit, tap Revolution Counters, and tap Update Rev. Counters." (§01) |
| "Always follow the manual for your own robot" | "always follow the manual for your own robot." (§01) |
| Box captions "switched on/off", "charged", "being replaced", "update needed", "no update needed", "rely on battery" | UI state labels. "rely on battery" restates "depends on a backup battery"; "update needed" restates the last-step sentence. "no update needed" only means none of the lesson's update triggers is selected. |

## nav2-bt (10-4)
| On-screen string | Lesson sentence (section) |
|---|---|
| NavigateRecovery, RecoveryNode, 6 retries; first child NavigateWithReplanning, second the recovery subtree | "Top-level Recovery Loop: The root element is a RecoveryNode named NavigateRecovery with number_of_retries='6'..." (10-4 §03) |
| NavigateWithReplanning, PipelineSequence; RateController 1 Hz; ComputePathToPose; FollowPath | "Continuous Pipelined Replanning: Inside NavigateWithReplanning, a PipelineSequence controls two concurrent actions. First, RateController hz='1.0' ..." (§03) |
| Status RUNNING for ComputePathToPose and FollowPath | "They return RUNNING while the server works, and resolve to SUCCESS or FAILURE when the sub-task completes." and the action-node list naming ComputePathToPose and FollowPath (§02) |
| Local RecoveryNodes; status FAILURE | "Contextual Server Recoveries: If ComputePathToPose or FollowPath fails, their local RecoveryNode intercepts the failure and attempts a quick contextual recovery (e.g. ClearEntireCostmap) before escalating up the tree." (§03) |
| Status FAILURE for NavigateWithReplanning; second branch runs | "If contextual fixes fail and NavigateWithReplanning returns FAILURE, the second branch of NavigateRecovery executes." (§03) |
| RoundRobin: Clear both costmaps, Spin 1.57 rad, Wait 5.0 s, BackUp 0.30 m | "Escalating Recovery Subtree: ... first clearing both local and global costmaps, then spinning 90 degrees (1.57 rad) ... waiting 5.0 seconds ... backing up 0.30 meters" (§03) |
| "status: the walkthrough does not state one" (steps 1, 2, 7-10) | No status is given for those nodes in the walkthrough. |

## nav2-pick (10-3)
| On-screen string | Lesson sentence (section) |
|---|---|
| Drivetrains: Differential drive, Omnidirectional, Ackermann (car-like), Industrial AMR | Planner table "Typical Drivetrain" column: "Differential, Omnidirectional" / "Ackermann, Car-like, Industrial AMRs" (10-3 §02) |
| NavFn reason: holonomic point mass; fast; cuts corners | "It assumes the robot is a holonomic point mass. While computationally fast ... tends to cut corners closely around obstacles" (§02) |
| Smac 2D reason: ideal for circular differential-drive and omnidirectional; cost_travel_multiplier; corridor centerlines | "Ideal for circular differential-drive and omnidirectional robots."; "...penalizes traveling through inflated costmap cells, naturally guiding the robot down corridor centerlines." (§02) |
| Hybrid-A* reason: SE(2), non-holonomic, car-like (Ackermann), industrial mobile robots, minimum_turning_radius | "A kinematically feasible SE(2) path planner for non-holonomic, car-like (Ackermann) and industrial mobile robots constrained by a physical minimum_turning_radius" (§02) |
| MPPI reason: motion models DiffDrive, Omni, Ackermann | "forward-simulated through kinematically verified motion models (DiffDrive, Omni, Ackermann)" (10-3 §04) |
| Regulated Pure Pursuit reason: industrial service robots and AMRs | "designed specifically for industrial service robots and AMRs." (§04) |
| "The lesson does not tie DWB to a particular drivetrain." | Absence: the DWB paragraph (§04) names no drivetrain. |
| Mapping of Differential/Omni -> MPPI, Ackermann -> MPPI, AMR -> RPP | Widget's reading of the two §04 sentences above; the lesson never states a controller recommendation per drivetrain. |
