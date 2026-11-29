# Step 73 widgets (T-73e)

Build each widget as its own `function init<Name>(el)` in `assets/js/widgets.js`, placed before `var INIT = {`, and register it in `INIT` under the given key.
- Reuse the existing helpers (`h()`, `s()`, `frame()`, `plotFrame()`, `button()`) and the existing CSS classes (`d-line`, `d-strong`, `d-box`, `d-title`, `d-muted`, `d-fill`, `g.d-active > rect`, `.widget-readout`).
- Do not add CSS and do not rename helpers.
- Use `initPlrRiskGraph` as the model: an SVG plus toggle buttons with `aria-pressed`, a `.widget-readout` line, and a header comment listing each fact used and its source sentence in the lesson.
- **Every label and readout must copy or plainly restate a sentence already in that lesson.** Nothing comes from general knowledge. If the lesson does not say it, the widget does not show it.

| Key | Lesson / section | What it does |
|---|---|---|
| `bc-checks` | 8-4 §02 | Sender → black channel → receiver. Pick an error the lesson names: incorrect sequence, corruption, delay or incorrect addressing. The readout names the measure the lesson pairs with it (counter, CRC, watchdog, F-address/production identifier) and shows the receiver going to the safe state (substitute value 0). List the other three errors from Phoenix Contact's list as "also on the list" with no pairing, because the lesson does not pair them. |
| `maint-strategy` | 9-1 §01 | Three toggles: reactive, preventive, predictive. Each shows its trigger and example from the lesson's text and table (including the DOE oil-change example). |
| `rev-counter` | 9-5 §01 | Toggles for controller power and the battery state the lesson describes. The readout says whether position is kept and when the revolution counters must be updated, all from 9-5 §01. |
| `nav2-bt` | 10-4 §03 | Steps through the lesson's Nav2 behavior tree walkthrough one tick at a time. It highlights the active node and shows SUCCESS, FAILURE or RUNNING exactly as the walkthrough describes. |
| `nav2-pick` | 10-3 §02/§04 | Pick a robot property the lesson discusses (for example, round vs non-circular footprint, or differential vs other drive). It lists the planner or controller the lesson recommends for it, quoting the lesson's reasons. |

## Test
- Make a scratch page outside the repo that loads the site CSS and `widgets.js` with each `<div data-widget="...">`.
- Screenshot each widget at 1280 px (dark) and 320 px (light) with Playwright (`NODE_PATH=<scratchpad>/pw/node_modules`).
- Check that nothing overflows and that keyboard focus works.
- `node scripts/test_widgets.js "$PWD" <outdir>` must still pass for the existing widgets.
