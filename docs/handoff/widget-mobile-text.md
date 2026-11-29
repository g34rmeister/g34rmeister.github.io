# Widget text on phones (found in step 74)

At 320 px wide, a widget drawn on a 560-unit canvas is scaled to about 270 px, so its 12-unit labels render at about 5-6 px. The text below each widget repeats the facts, but the drawings themselves are hard to read on a phone. Measured with Playwright at 320 px (smallest rendered SVG text in each widget), re-measured after step 75:

| Lesson | Widget | Smallest text at 320 px | Canvas width | Status |
|---|---|---|---|---|
| 6-1 | `arduino-uno-3d` | 5.2 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 7-6 | `pinhole-projection` | 5.9 px | 360 | the 8 px projection readout drawn inside the 3D view; the text readout below repeats it |
| 1-3 | `robot-arm-3d` | 6.3 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 1-3 | `robot-configs-3d` | 6.3 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 1-6 | `frames-3d` | 6.3 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 10-1 | `amr-frames-3d` | 6.3 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 5-4 | `safety-cell-3d` | 6.3 px | 360 | in-scene chip labels; the chip dock repeats them at full size |
| 6-6 | `odometry` | 8.9 px | 420 | was 7 px; step 75: square-plot labels 14 px on phones (CSS) |
| 1-6 | `arm` | 9.4 px | 400 | was 7.4 px; step 75: square-plot labels 14 px on phones (CSS) |
| 2-3 | `movejl` | 9.4 px | 400 | was 7.4 px; step 75: square-plot labels 14 px on phones (CSS) |
| 10-2 | `costmap-inflation` | 7.6 px | 424 | was 5.7 px; done (step 75: legend under the grid) |
| 6-9 | `trapezoid` | 9.8 px | 300 | was 7.8 px; step 75: narrower phone canvas |
| 10-3 | `nav2-pick` | 8 px | 400 |  |
| 9-5 | `rev-counter` | 8 px | 400 |  |
| 1-1 | `edge-case-classifier` | 8.5 px | 380 |  |
| 1-3 | `agv-vs-amr` | 8.5 px | 380 |  |
| 1-7 | `cycle-time-positioner` | 8.5 px | 380 |  |
| 2-5 | `vacuum-cup-sizing` | 8.5 px | 380 |  |
| 2-6 | `offs-vs-reltool` | 8.5 px | 380 |  |
| 2-7 | `pallet-indexing` | 8.5 px | 380 |  |
| 3-2 | `prflow` | 8.5 px | 380 |  |
| 4-1 | `ros-domain-id` | 8.5 px | 380 |  |
| 4-2 | `qos` | 8.5 px | 380 |  |
| 4-4 | `rosgraph` | 8.5 px | 380 |  |
| 4-6 | `square-fsm` | 8.5 px | 380 |  |
| 6-1 | `ultrasonic-distance` | 8.5 px | 380 |  |
| 6-10 | `jacobian-singularity` | 8.5 px | 380 |  |
| 6-5 | `gyro-drift` | 8.5 px | 380 |  |
| 7-1 | `fov` | 8.5 px | 380 |  |
| 7-1 | `f-number-aperture` | 8.5 px | 380 |  |
| 7-4 | `stereo-disparity` | 8.5 px | 380 |  |
| 7-5 | `presence-area-check` | 8.5 px | 380 |  |
| 8-1 | `dlr-ring-recovery` | 8.5 px | 380 |  |
| 8-2 | `ethernet-ip-messaging` | 8.5 px | 380 |  |
| 8-6 | `zones` | 8.5 px | 380 |  |
| 8-6 | `vlan` | 8.5 px | 380 |  |
| 9-1 | `maint-strategy` | 8.9 px | 360 |  |
| 2-8 | `vision-frame-shift` | 9.2 px | 380 | was 8.5 px; step 75: coordinates in a legend, view fits both poses |
| 6-4 | `pid` | 9.2 px | 320 | was 5.3 px; done (step 74: narrower phone canvas) |
| 6-8 | `kalman` | 9.2 px | 320 | was 5.3 px; done (step 74: narrower phone canvas) |
| 7-2 | `lighting-angles` | 9.3 px | 346 | was 5.7 px; done (step 75: camera view under the side view) |
| 6-2 | `pwm` | 9.8 px | 300 | was 5.3 px; done (step 74: narrower phone canvas) |
| 6-3 | `encoder` | 9.8 px | 300 | was 5.3 px; done (step 74: narrower phone canvas) |
| 9-2 | `troubleshoot-steps` | 9.8 px | 300 | was 5.3 px; done (step 75: step grid, cards re-wrapped) |
| 6-7 | `fsm` | 10.1 px | 320 | was 4.7 px; done (step 75: stacked state diagram on phones) |
| 4-7 | `launch-tree` | 10.7 px | 300 | was 5.7 px; done (step 75: stacked tree and panels) |
| 4-8 | `moveit-pipeline` | 11.3 px | 260 | was 5.3 px; done (step 74) |
| 5-4 | `plr-risk-graph` | 11.5 px | 280 | was 5.7 px; done (step 75: top-down graph; Opus) |
| 10-4 | `nav2-bt` | 12.4 px | 260 | was 5.7 px; done (step 74) |
| 8-3 | `modbus` | 12.4 px | 260 | was 5.7 px; done (step 74: fields stacked on phones) |
| 8-4 | `bc-checks` | 12.4 px | 260 | done (step 74) |
| 7-3 | `threshold` | 14.1 px | 286 | was 6.9 px; done (step 74: images stacked on phones) |

## Text that spills out of its box (found in step 75)
The site CSS sets `.lesson-diagram .d-title`, `.d-text` and `.d-muted` to 15, 14 and 12 px. That overrides the smaller `font-size` attributes many step-73 widgets were drawn for, so their labels ran past their boxes (8-2 by 130 units). A click-through audit (every button of every widget; text bbox against the rect it sits in, the viewBox and other text) found about 70 cases in 15 widgets, all fixed in step 75. To check again: `boxall75.js` in the step-75 scratchpad, or rebuild it from this description.
- `svgTextWidth(t, str)` measures text in its own font (canvas, so it works before layout). `wrapSvgText(t, maxW, lineH)` breaks a text into tspans and returns the line count. It keeps a space at the end of each line so `textContent` (and the label-in-name check) still reads normally, and a no-break space keeps words together (`det\u00a0J\u00a0=\u00a00`). `flowCard(svg, x, top, w, lines, opts)` draws a box whose lines wrap and grow it; it returns the y below the box.
- Prefer these over hand-broken lines: fonts differ by platform (Chromium on Linux uses Liberation Sans; macOS uses the wider SF).

## Fix pattern (used for `bc-checks` in 8-4, `moveit-pipeline` in 4-8 and `nav2-bt` in 10-4)
- Draw a second, stacked layout on a narrow canvas (8-4 uses 260 x 290) when the widget is under 460 px wide, and switch with a `ResizeObserver` (see `initBcChecks` in `assets/js/widgets.js`). Text then renders at about 12 px.
- `isNarrowWidget(root)` in `widgets.js` decides the layout. `moveit-pipeline` reflows its grid to two columns and computes its arrows from the stage positions; `nav2-bt` draws the tree as an indented outline (one node per row). Trees such as `launch-tree` can use the same outline idea.
- Plots (pwm, encoder, pid, kalman) only need a narrower canvas on phones (300-320 units instead of 560): their coordinates all derive from `left`/`right`, so text goes from about 5 px to 9-10 px with no other change.
- `fsm` (6-7) highlights the static state diagram in the lesson's own HTML (680 units wide); step 75 builds a second, stacked SVG with the same `data-state` groups and shows one or the other.
- 3D widgets (`*-3d`): the small text is the in-scene chip labels; the chip dock below the scene already shows the same names at full size.
- `plr-risk-graph` (5-4) is a safety widget: Claude/Opus only. Its phone version (step 75) draws the same `PLR_PATHS` top-down.
- Check each changed widget at 320 px and 1280 px, light and dark, and rerun `node scripts/test_widgets.js`.

Left: `nav2-pick` and `rev-counter` (8 px: 12-unit box text on a 400-unit canvas, about 9.5 px on a 375 px phone). Widgets at 8.5 px use a 380-unit canvas already and are lower priority.
