# Step 85 notes: ticket G (5-1, 5-3, 5-5, 6-1 to 6-4)

Checked all 33 changes in `docs/handoff/step-85/diff-G.txt` and all audit entries for lessons 5-1, 5-3, 5-5, 6-1, 6-2, 6-3, and 6-4 in `docs/handoff/step-81/audits/jargon-ch1-2-5.md` and `docs/handoff/step-81/audits/jargon-ch6-8.md`.

## Reverted
- 5-1 | Strict product liability: In US law | added "(In a lawsuit, the plaintiff is the injured person suing, and the defendant is the company being sued.)" -> reverted to exact old text | Rule 1: `plaintiff` and `defendant` are not defined in any lesson or `assets/js/glossary-data.js` (also L426 notes a person or company may be negligent).
- 6-3 | They are rugged, tolerant of shock | added "(a chip-to-chip serial bus introduced in 6.5 Sensors for Robots)" before `<sup><a href="#ref-10">[10]</a></sup>` -> reverted to `over I2C.<sup><a href="#ref-10">[10]</a></sup>` | Rules 1, 3, 5: `robotics-6-5.html` only expands `I2C (Inter-Integrated Circuit)` and does not explain "chip-to-chip serial bus", 6.5 is a later lesson, and words were inserted inside a `[10]`-cited sentence.
- 6-4 | Minorsky's automatic steering controller (section 02) | added duplicate `<p class="plain-words"><strong>In plain words:</strong> Gain (Kp, Ki, or Kd)...</p>` -> removed | Misplaced accidental duplicate of section 03 plain-words box before `Kp`, `Ki`, `Kd` are introduced.
- 6-4 | where filter coefficient \(\alpha\) | `attenuates high-frequency jitter while preserving true mechanical motion.` -> `(a smoothing weight between 0 and 1) smooths out fast sensor jitter while keeping true mechanical motion.` -> reverted to exact old text (plus separate plain-words sentence logged below) | Rule 1: `between 0 and 1` is not stated in `robotics-6-4.html`, earlier lessons, or `assets/js/glossary-data.js`.
- 6-4 | Exact loop rates differ (section 09) | added duplicate `<p class="plain-words"><strong>In plain words:</strong> Gain (Kp, Ki, or Kd)...</p>` -> removed | Misplaced accidental duplicate of section 03 plain-words box in the nested-loops section.

## Changes
- 5-1 | "Keep people safe" is a duty | added `(Here, ISO stands for the International Organization for Standardization, and A3 stands for the Association for Advancing Automation.)` before `For industrial robots` | `robotics-5-1.html` ref-5 (`International Organization for Standardization`), ref-8 (`Association for Advancing Automation (A3)`), `robotics-1-3.html` L255, `robotics-1-4.html` L497.
- 5-1 | Sometimes people and robots work | added `(These four approaches were introduced in <a href="robotics-1-3.html">1.3 Types of Robots</a>.)` before OSHA sentence | `robotics-1-3.html` `<h1>` and section 08 (four collaborative modes).
- 5-1 | In the European Union (EU), the updated law | added `(By contrast, an EU directive must first be written into each member country&rsquo;s own national law; see the &ldquo;For the curious&rdquo; box below.)` | `robotics-5-1.html` L413 ("Unlike a directive, which each member state must transpose into national law").
- 5-1 | The duty to speak up: Under the NSPE code | `standards; the code puts it this way` -> `standards. The code puts it this way` | `robotics-5-1.html` L428 punctuation split of >35-word lead-in before quote.
- 5-3 | Lidar point clouds and maps: | `facility.` -> `facility. (<a href="robotics-7-4.html">7.4 3D Sensing</a> explains point clouds as sets of 3D surface points.)` (updated diff's `Lesson 7.4` link text per Rule 5) | `robotics-7-4.html` `<h1>` and L262 ("3D cloud of dots ... on a surface"), `assets/js/glossary-data.js` ("point cloud").
- 5-3 | Two frameworks help organize | `Two frameworks` -> `Two frameworks (both introduced in <a href="robotics-5-2.html">5.2 Ethics in Robotics (Hardware, Software)</a>)` (updated diff's `lesson 5.2` link text per Rule 5) | `robotics-5-2.html` `<h1>` and section 09 (IEEE 7000 and EU AI Act).
- 5-3 | 5. Rules: Which safety standards | `ISO 10218 and ISO 13849` -> `ISO 10218 and ISO 13849, from the International Organization for Standardization, ISO`; `(See 5.2.)` -> `(See <a href="robotics-5-2.html">5.2 Ethics in Robotics (Hardware, Software)</a>.)` | `robotics-5-1.html` ref-5, `robotics-1-3.html` L255, `robotics-5-2.html` `<h1>`.
- 5-5 | In October 2024, Universal Robots (UR) launched | added `(Here, pose estimation means finding a part&rsquo;s position and orientation, as in <a href="robotics-1-6.html">1.6 Robot Anatomy and Coordinate Frames</a>.)` (updated diff's `lesson 1.6` link text per Rule 5) | `robotics-1-6.html` `<h1>` and L357 ("pose means position plus orientation"), `robotics-5-5.html` L238.
- 5-5 | A foundation model is a large model | added `You do not need to learn the technical terms in the table below (such as tokens, parameters, or diffusion policies); the main point is that every model listed is a research or early-access platform, not a certified safety controller.` | `robotics-5-5.html` L284 and table L298-L308.
- 5-5 | Answer key (read after you try): | split inline `(1)...(6)` paragraph into `<ol><li>...</li></ol>` | `robotics-5-5.html` L465 existing answer-key text reformatted as list.
- 6-1 | High-level robot software such as | added `In plain words, a thread is one running stream of work, and a standard OS can pause it when other tasks need the processor. Those pauses are scheduling delays, and <a href="robotics-6-3.html">6.3 Encoders and Shaft Encoders</a> covers quadrature encoder counting.` | `robotics-6-1.html` L221, `robotics-2-3.html` L370 ("handle two jobs at once"), `robotics-6-3.html` `<h1>` and section 03.
- 6-1 | Reading the table: (below spec table) | added `<p class="plain-words"><strong>Reading the table:</strong> On a first read, focus on Operating Voltage, DC Current per I/O Pin, and PWM pins, which set the wiring rules below. You can skip the board-level chip and interface names (FPU, bootloader, DAC, ADC, USART, SPI, I2C, CAN, op-amp, HID, and buck converter) for now.</p>` | `robotics-6-1.html` L244, table L246-L306, L354.
- 6-1 | 3. Examine the power regulator | `upload sketches` -> `upload sketches (Arduino programs)` | `robotics-6-1.html` L458 ("An Arduino program (called a 'sketch')").
- 6-1 | When you set a digital pin | added `(In Arduino code, <code>pinMode(pin, INPUT)</code> puts that pin into input mode.)` | `robotics-6-1.html` L464 and `assets/js/glossary-data.js` (`pinMode`).
- 6-1 | Current demands versus pin limits: | `motor's datasheet` -> `motor's datasheet (the maker's specification sheet)` | `robotics-1-3.html` L345 ("manufacturer datasheets"), `robotics-1-6.html` L337-L344 ("datasheet", "as their makers describe them", "Specification").
- 6-1 | A classic beginner pitfall | added `(In plain words, an interrupt is a signal that pauses the main microcontroller program to run a short handler right away; <a href="robotics-6-3.html">6.3 Encoders and Shaft Encoders</a> shows how interrupts work.)` | `assets/js/glossary-data.js` (`interrupt`), `robotics-6-3.html` `<h1>` and section 07.
- 6-2 | A periodic square wave has | added `(In motor control, this PWM switching rate is also called the carrier frequency.)` | `assets/js/glossary-data.js` (`carrier frequency`), `robotics-6-2.html` L331, L385.
- 6-2 | As a percentage, a 0% duty cycle | `A DC motor responds to the average of these fast pulses...` -> `Because the pulses switch much faster than the spinning motor and its coil electrical load can react, the motor responds to the average voltage instead of jerking on and off. (In physics terms, the rotor&rsquo;s inertia and winding&rsquo;s inductance smooth the fast pulses out.)` | `robotics-6-2.html` L232, L244 old text, `robotics-6-1.html` L382 ("wire winding is a coil").
- 6-2 | You might wonder how an Arduino Uno | added `(That means a built-in hardware counter inside the chip flips the pin automatically without bothering the main program.)` | `robotics-6-2.html` L283 ("hardware timer/counter peripherals", "switches the pin by itself").
- 6-2 | Mechanical Dead Zone (Stiction): | `measured breakaway value.` -> `measured breakaway value (the minimum command needed to start the shaft moving).` | `robotics-6-2.html` L410 ("shaft does not turn"), L432 ("threshold value at which the shaft begins turning").
- 6-2 | Inductive Flyback Voltage Spikes: | added `In plain words, both fast decay and slow decay give the trapped motor current a built-in safe path inside the driver chip so voltage spikes do not damage the circuit.` after `[16]` | `robotics-6-2.html` L411 and `assets/js/glossary-data.js` (`flyback protection`).
- 6-3 | Read datasheet terms carefully | `Same Sky uses` -> `The encoder maker Same Sky uses` | `robotics-6-3.html` L337 ("Same Sky (a capacitive encoder maker)").
- 6-3 | Encoders all track rotation | added `On a first read, focus on the rightmost Engineering Trade-Offs column.` after `<sup><a href="#ref-9">[9]</a></sup>` (moved out of `[9]`-cited clause per Rule 3) | `robotics-6-3.html` table header L320 (`Engineering Trade-Offs`).
- 6-3 | Arduino's documentation names reading | added `(Here <code>volatile</code> is the keyword before <code>encoderCount</code> below marking a variable shared with the main program.)` (dropped `C` before `keyword` per Rule 1 since 6-1 says Arduino uses C++) | `robotics-6-3.html` L379, L384.
- 6-3 | Six-axis industrial robot arms | `incremental encoders because <strong>absolute` -> `incremental encoders. That is because <strong>absolute` | `robotics-6-3.html` L428 split of 36-word sentence per Rule 8.
- 6-3 | Gearbox Backlash: Mounting an encoder | added `(A dual-loop system uses one encoder on the motor and one on the load.)` and `(Here "the loop" is the feedback control loop covered in <a href="robotics-6-4.html">6.4 PID Control</a>; because gear play sits between motor and load, only putting a sensor on the output delays what the controller sees.)` | `robotics-6-3.html` L450, `robotics-6-4.html` `<h1>` and sections 01, 04.
- 6-3 | Electromagnetic Interference (EMI): | added `In plain words, differential wiring sends each signal on a pair of wires (signal plus its flipped opposite) so motor noise hits both equally and cancels out.` after `[18]` | `robotics-6-3.html` L452.
- 6-4 | The most widely used algorithm | added `(Here &Aring;str&ouml;m and Murray are the authors of the feedback control textbook cited in source [2].)` | `robotics-6-4.html` ref-2 (L520).
- 6-4 | In plain words: Gain (section 03) | added `<p class="plain-words"><strong>In plain words:</strong> Gain (<code>Kp</code>, <code>Ki</code>, or <code>Kd</code>) is simply the tuning multiplier that sets how strongly each term reacts. If the gains are too small, the motor responds sluggishly; if they are too big, it shakes or overshoots past the target.</p>` | `robotics-6-4.html` L361 and `assets/js/glossary-data.js` (`Kp`, `Ki`, `Kd`).
- 6-4 | In 1953, G. H. Cohen | added `(Here, &ldquo;the plant&rdquo; is the motor or machine being controlled, as labeled in the diagram in section 04.)` | `robotics-6-4.html` L303 diagram ("Motor / plant").
- 6-4 | Move the sliders below | `rise time, steady-state error, overshoot and settling:` -> `rise time (how fast it responds), steady-state error (any lingering offset), overshoot (how far past the target it goes) and settling (how it settles):` | `robotics-6-4.html` L275 ("speeds up the response"), L280 ("overshoots past the target"), L504 ("settles"), `assets/js/glossary-data.js` (`Ki`: "lingering offset").
- 6-4 | Because a setpoint change | added `(Here, \(k\) counts the loop steps, so \(y[k]\) is the current sensor reading and \(y[k-1]\) is the previous one, as in the code in section 05.)` | `robotics-6-4.html` L326-L345, L448-L452.
- 6-4 | where filter coefficient \(\alpha\) | added `In plain words, the filter uses \(\alpha\) to smooth out fast sensor noise while keeping true mechanical motion.` after old text | `robotics-6-4.html` L453 ("High-Frequency Sensor Noise", "filter the derivative term"), L457.
- 6-4 | 1. Inner Torque/Current Loop | added `(In plain words, the innermost loop controls motor current, which sets torque.)` after `[16]` | `robotics-6-4.html` L474-L475.

## Skipped (already fixed)
- 5-1 L287 (`ISO 10218:2025` dead popup): already present verbatim at L287 (`(ISO 10218:2025)`).
- 5-1 L321 (`biomechanical threshold` dead popup): already present at L321 (`biomechanical thresholds`).
- 5-1 L321 (`quasi-static`, `FP-0317`): audit already marks fine (glossed inline).
- 5-1 L409 (`EU AI Act` forward mention): audit already marks fine (explained in 5.2).
- 5-3 L284 (`IFR World Robotics` dead popup): already present verbatim at L284 (`(IFR World Robotics)`).
- 5-3 L342 (`labor market polarization`): audit already marks fine (explained in next sentence).
- 5-3 L378, L407 (`personal data`, `three ways`): audit already marks fine.
- 5-3 L384 (`edge computing` glossary text): in `assets/js/glossary-data.js`, out of scope (Rule 6).
- 5-5 L221 (`deterministic`): L221 already explains right after (`does the same thing every time for the same input`).
- 5-5 L284 (`vision-language-action model` dead popup): already present verbatim at L284 (`<strong>vision-language-action model</strong> (VLA)`).
- 5-5 L323, L326, L358, L399 (>35-word flags in audit): inspected current text; every sentence in these paragraphs is already 13-29 words.
- 5-5 L344 (`Code as Policies` / `control primitives`): next sentence already explains (`hand-written library of perception and control functions`).
- 5-5 L405 (`EU AI Act` Annex I cut): skipped cutting per Rules 3 and 7 (sentence is cited to `[36][37][38]` and nothing gets shorter).
- 6-1 L396-L397 (move TB6612FNG protection features to curious box): skipped moving per Rule 3 (`<sup><a href="#ref-13">[13]</a></sup>` cannot be moved) and Rule 7; `saturation voltage drop` and `fast-recovery diodes` are already explained in L402-L405.
- 6-1 L405 (`LD MOS` / `MOSFET`): already in curious box with inline gloss.
- 6-1 L439 (`LiPo battery` dead popup): already present verbatim at L439 (`(each a LiPo battery)`).
- 6-1 glossary (`TB6612FNG`): in `assets/js/glossary-data.js`, out of scope (Rule 6).
- 6-2 L289 (`millis()` / `delay()`): audit already marks fine (explained in 6-1).
- 6-2 L359, L385, L411 (`servo pulse timing`, `acoustic whine`, `flyback protection` dead popups): all three phrases already present verbatim in L359, L385, L411.
- 6-3 L263 (`quadrature decoding` dead popup): already present verbatim at L263 (`quadrature decoding mode`).
- 6-3 L286, L439 (`EnDat 2.2`, resolution rule): audit already marks fine/low.
- 6-3 L437-L438 (move SSI/BiSS details to L242 curious box): skipped moving per Rule 3 (`<sup><a href="#ref-6">[6]</a></sup>` cannot be moved) and Rule 7.
- 6-4 L230 (>35-word flag): already split into two sentences (13 and 30 words).
- 6-4 L350 (`[7][7]` duplicate citation): not jargon; skipped removing duplicate `<sup>` per Rule 3 (flag for `renumber_refs.py` / ref tools).
- 6-4 L471 (`cascaded control` dead popup): already present verbatim at L471 (`(cascaded control)`).
- 6-4 L476 (`PI-P`): already explained inline (`the position loop is PI and the velocity loop is P only`).

## Needs a source
- 5-1 L287 (`ANSI` expansion, "American National Standards Institute"): not stated in 5-1, earlier lessons, or glossary.
- 5-1 L291 (`decommissioning`, "taking the cell out of service"): not defined in 5-1, earlier lessons, or glossary (and inside `[6][8]`-cited text).
- 5-1 L425 (`plaintiff` and `defendant`): not defined in any lesson or glossary.
- 5-1 L446 (`CE` expansion / EU conformity marking): `CE` is not expanded in 5-1, earlier lessons, or glossary (L449 already glosses `CE declaration` as "a safety compliance document").
- 5-3 L385 (`occupancy-grid maps`): explained later in Ch10, not in 5-3, earlier lessons, or glossary (`3-5` covers `costmap` only).
- 5-5 L240/L243 (`GTC`), L297 (`CoRL`), L317 (`ER` in `Gemini Robotics-ER`): conference/model expansions not in 5-5, earlier lessons, or glossary.
- 5-5 L323 (`fine-tuning`, `data augmentation`): general AI terms not defined in 5-5, earlier lessons, or glossary (requires checking refs `[12]` and `[13]`).
- 5-5 L382 (`safeguard stop`): needs UR manual ref check (also safety quote; see Safety list).
- 6-1 table L258, L302-L303 (`FPU`, `USART`, `SPI`, `I2C`, `CAN`, `HID`): acronym expansions not in 6-1, earlier lessons, or glossary (`Diff #10` tells readers to skip them for now).
- 6-2 L391 (`conduction (on-resistance) loss`): requires checking ref `[16]` (also cited to `[16]` per Rule 3).
- 6-3 L332 (`I2C` expansion / "two-wire serial connection"): not in 6-3, earlier lessons, or glossary (`6-5` is a later lesson and only expands `Inter-Integrated Circuit`).
- 6-3 L437, L452 (`RS-422` expansion): not in 6-3, earlier lessons, or glossary.
- 6-4 L276, L294 (`\tau` dummy integration variable): not explained in 6-4, earlier lessons, or glossary (distinct from Cohen-Coon time constant `\tau` in L420).
- 6-4 L493-L496 (`q`, `\dot{q}`, `\ddot{q}_{ref}`, `mass matrix`, `Coriolis`): inside `For the curious` box; not defined in 6-4, earlier lessons, or glossary.

## Safety: for Opus
- 5-1 L225 (`Guidance from the Occupational Safety and Health Administration (OSHA) on industrial robots describes...`): 42-word safety sentence supported by `[2]`; left untouched per Rules 2 and 3.
- 5-1 L287 (`ANSI and A3 published ANSI/A3 R15.06-2025...`): safety-standard sentence supported by `[7]`; left untouched per Rules 2 and 3 (acronym expansion added in lead-in).
- 5-1 L291 (`ISO 10218-2:2025 ... commissioning, operation, maintenance and decommissioning`): safety-standard sentence supported by `[6][8]`; left untouched per Rules 2 and 3.
- 5-1 L406 (`Self-evolving behavior: When machine learning is used to ensure safety functions... notified body`): EU Machinery Regulation safety requirement supported by `[18][17]`; left untouched per Rules 2 and 3 (needs `machine learning` / `self-evolving` / `notified body` glossing if allowed).
- 5-5 L382, L385, L459 (`safeguard stop`, `protective stop`, `speed scaling`): safety quote `[31]` and safety-configuration rules; left untouched per Rules 2 and 3.
- 6-1 L340 (`Remember the strict electrical ceiling... 200 mA`), L439, L443 (`lithium cobalt oxide`, LiPo thermal runaway and plating voltage limits): electrical/battery safety text left untouched per Rule 2.
- 6-2 L411 (`Inductive Flyback Voltage Spikes: ... body diodes (fast decay) ... shorted motor winding (slow decay)`): motor-driver hazard sentences supported by `[16]` left untouched per Rules 2 and 3; kept Diff #19's plain-words summary sentence appended after `[16]`.

## Summary
- Checked all 33 diff hunks in `diff-G.txt` and all audit entries for 5-1, 5-3, 5-5, and 6-1 to 6-4.
- Reverted 5 diff hunks that broke Rules 1, 3, or 5: `5-1` L425 (`plaintiff`/`defendant`), `6-3` L332 (`I2C` chip-to-chip serial bus inside `[10]`), `6-4` L248 and L478 (accidental duplicate `Gain` boxes), and `6-4` L457 (`between 0 and 1` in `\alpha`).
- Updated 3 cross-lesson links (`5-3` L360, L420, L430; `5-5` L235) to exact `X.Y Title` `<h1>` strings per Rule 5, fixed `6-3` L313 placement after `[9]`, and dropped unsupported `C` in `6-3` L379.
- Fixed remaining open non-safety audit items: `5-1` L287 (`ISO`/`A3` lead-in) and L303 (`1.3` link), `5-3` L430 (`ISO` expansion), `6-3` L428 (split 36-word sentence) and L450 (dual-loop gloss), `6-4` L432 and L457 (plain-words glosses).
- Left `6-1` and `6-2` as-is after verifying all diff hunks; logged safety passages for Opus, missing-source items, and `6-4` L350 `[7][7]` for ref tools.
