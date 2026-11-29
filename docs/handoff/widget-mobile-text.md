# Widget text on phones (found in step 74)

At 320 px wide, a widget drawn on a 560-unit canvas is scaled to about 270 px, so its 12-unit labels render at about 5-6 px. The text below each widget repeats the facts, but the drawings themselves are hard to read on a phone. Measured with Playwright at 320 px (smallest rendered SVG text in each widget):

| Lesson | Widget | Smallest text at 320 px | Canvas width | Status |
|---|---|---|---|---|
| 6-7 | `fsm` | 4.7 px | 680 | |
| 6-1 | `arduino-uno-3d` | 5.2 px | 360 | |
| 4-8 | `moveit-pipeline` | 5.3 px | 560 | done (step 74) |
| 6-2 | `pwm` | 5.3 px | 560 | done (step 74: narrower phone canvas) |
| 6-3 | `encoder` | 5.3 px | 560 | done (step 74: narrower phone canvas) |
| 6-4 | `pid` | 5.3 px | 560 | done (step 74: narrower phone canvas) |
| 6-8 | `kalman` | 5.3 px | 560 | done (step 74: narrower phone canvas) |
| 9-2 | `troubleshoot-steps` | 5.3 px | 560 | |
| 10-2 | `costmap-inflation` | 5.7 px | 560 | |
| 10-4 | `nav2-bt` | 5.7 px | 560 | done (step 74) |
| 4-7 | `launch-tree` | 5.7 px | 560 | |
| 5-4 | `plr-risk-graph` | 5.7 px | 560 | |
| 7-2 | `lighting-angles` | 5.7 px | 560 | |
| 8-3 | `modbus` | 5.7 px | 560 | done (step 74: fields stacked on phones) |
| 7-6 | `pinhole-projection` | 5.9 px | 360 | |
| 1-3 | `robot-arm-3d` | 6.3 px | 360 | |
| 1-3 | `robot-configs-3d` | 6.3 px | 360 | |
| 1-6 | `frames-3d` | 6.3 px | 360 | |
| 10-1 | `amr-frames-3d` | 6.3 px | 360 | |
| 5-4 | `safety-cell-3d` | 6.3 px | 360 | |
| 7-3 | `threshold` | 6.9 px | 580 | done (step 74: images stacked on phones) |
| 6-6 | `odometry` | 7 px | 420 | |
| 1-6 | `arm` | 7.4 px | 400 | |
| 2-3 | `movejl` | 7.4 px | 400 | |
| 6-9 | `trapezoid` | 7.8 px | 380 | |
| 10-3 | `nav2-pick` | 8 px | 400 | |
| 9-5 | `rev-counter` | 8 px | 400 | |
| 1-1 | `edge-case-classifier` | 8.5 px | 380 | |
| 1-3 | `agv-vs-amr` | 8.5 px | 380 | |
| 1-7 | `cycle-time-positioner` | 8.5 px | 380 | |
| 2-5 | `vacuum-cup-sizing` | 8.5 px | 380 | |
| 2-6 | `offs-vs-reltool` | 8.5 px | 380 | |
| 2-7 | `pallet-indexing` | 8.5 px | 380 | |
| 2-8 | `vision-frame-shift` | 8.5 px | 380 | |
| 3-2 | `prflow` | 8.5 px | 380 | |
| 4-1 | `ros-domain-id` | 8.5 px | 380 | |
| 4-2 | `qos` | 8.5 px | 380 | |
| 4-4 | `rosgraph` | 8.5 px | 380 | |
| 4-6 | `square-fsm` | 8.5 px | 380 | |
| 6-1 | `ultrasonic-distance` | 8.5 px | 380 | |
| 6-10 | `jacobian-singularity` | 8.5 px | 380 | |
| 6-5 | `gyro-drift` | 8.5 px | 380 | |
| 7-1 | `fov` | 8.5 px | 380 | |
| 7-1 | `f-number-aperture` | 8.5 px | 380 | |
| 7-4 | `stereo-disparity` | 8.5 px | 380 | |
| 7-5 | `presence-area-check` | 8.5 px | 380 | |
| 8-1 | `dlr-ring-recovery` | 8.5 px | 380 | |
| 8-2 | `ethernet-ip-messaging` | 8.5 px | 380 | |
| 8-6 | `zones` | 8.5 px | 380 | |
| 8-6 | `vlan` | 8.5 px | 380 | |
| 9-1 | `maint-strategy` | 8.9 px | 360 | |

## Fix pattern (used for `bc-checks` in 8-4, `moveit-pipeline` in 4-8 and `nav2-bt` in 10-4)
- Draw a second, stacked layout on a narrow canvas (8-4 uses 260 x 290) when the widget is under 460 px wide, and switch with a `ResizeObserver` (see `initBcChecks` in `assets/js/widgets.js`). Text then renders at about 12 px.
- `isNarrowWidget(root)` in `widgets.js` decides the layout. `moveit-pipeline` reflows its grid to two columns and computes its arrows from the stage positions; `nav2-bt` draws the tree as an indented outline (one node per row). Trees such as `launch-tree` can use the same outline idea.
- Plots (pwm, encoder, pid, kalman) only need a narrower canvas on phones (300-320 units instead of 560): their coordinates all derive from `left`/`right`, so text goes from about 5 px to 9-10 px with no other change.
- `fsm` (6-7) animates the static state diagram in the lesson's own HTML (680 units wide), so a phone version needs a second, stacked figure in the lesson.
- 3D widgets (`*-3d`): the small text is the in-scene chip labels; the chip dock below the scene already shows the same names at full size.
- `plr-risk-graph` (5-4) is a safety widget: Claude/Opus only.
- Check each changed widget at 320 px and 1280 px, light and dark, and rerun `node scripts/test_widgets.js`.

Suggested order: anything under 6 px first (fsm, the 560-wide plots and diagrams), then 6-8 px. Widgets at 8.5 px use a 380-unit canvas already and are lower priority.
