# Jargon audit: Ch6 (6-1..6-10), Ch7 (7-1..7-6), Ch8 (8-1..8-6)

Method: all 22 lessons read via lesson_text.py (line numbers below are the article line numbers it prints, i.e. HTML lines). Key terms from build_index.py, glossary from assets/js/glossary-data.js (all 167 key terms across these chapters have a glossary entry; none MISSING). Sentence length by script (>35 words, excluding captions, answers, quotes noted); acronym first-use by script plus reading. Glossary popup matching read from assets/js/learning.js (whole word, plural `s`/`es` only, first use only, skips tables, code, figures, headings and callouts).

Overall: much better than a typical technical course. The step-73 rewrite handled the intros well and most lessons open with plain-word hooks. What it missed: (a) 6-8 (Kalman maths) and 6-4/6-5 formula symbols that are only explained in "For the curious" boxes or not at all; (b) vendor/standard-name density in 8-1, 8-2, 8-4, 8-6 body text (clause and object-model detail that belongs in "For the curious"); (c) a handful of undefined everyday-engineering words used across lessons (yaw, hexadecimal 0x, port, checksum/CRC, datasheet, covariance, structured light, Hue/Saturation/Value); (d) dead glossary popups (13 key terms never appear as a phrase in the body).

Cross-references: all lesson-to-lesson links I checked are right (6-5 to 6.1, 6-7 to 6.1, 6-8 to 6.6, 6-10 to 1.6/2.3, 6-9 to 1.6/2.3, 7-x to 2.8/7.1/7.2/4.6/5.5, 8-x to 1.7/2.5/5.4/8.1/8.2/8.3/8.4, 8-5 to 4.6). Titles match. No Ch7 or Ch8 lesson depends on Ch6 (no link, no use of PWM, PID, encoders, Kalman, odometry in Ch7-8). Forward references without a pointer are listed below (6-5 to 6.8, 6-5/6-6 atan2 to 6.10, 6-1 quadrature to 6.3, 6-9 forward kinematics to 6.10, 8-5 ros2_control to 4.8, 8-1 OPC UA and Modbus to 8.5/8.3).

Counts: 20 top findings, 62 further findings (grouped by lesson), 13 dead-popup key terms, 29 sentences over 35 words (only 8 are real body sentences, listed), 0 wrong cross-references (2 imprecise).

---------------------------------------------------------------------------

## TOP 20 (most confusing for a newcomer first)

### 1. robotics-6-8.html:234, 276-303 · Kalman matrix block: symbols and words never explained
- L234: "It keeps track of two things: its best estimate of the system’s state and a number showing how uncertain that estimate is (the error covariance)."
- L284: "Process noise (\(\mathbf{w}_k, \mathbf{Q}\)): \(\mathbf{w}_k \sim \mathcal{N}(0, \mathbf{Q})\) is zero-mean Gaussian process noise with covariance matrix \(\mathbf{Q}\)."
- L294-303 equations use P, K, I, a superscript T, a superscript -1 and hats, none glossed. L295 only says "the estimation uncertainty \(\mathbf{P}_k^-\)".
- Problem: "state vector", "matrix", "covariance", "Gaussian", "zero-mean", "white", "transpose", "inverse", "identity" are all used before the 1D worked example (Section 04) that makes them concrete. "covariance" has no glossary entry (only inside the key-term definitions of Kalman gain, Q, R, which themselves use it). A beginner meets 8 undefined words in 25 lines. Variance is explained, but only at L320.
- Fix (no new course facts for the first two): add a 3-line "Reading guide" before L273: "In this section x is the robot's state (for example position and heading) written as a column of numbers (a vector). A matrix is a grid of numbers that turns one vector into another. Q and R are the uncertainty (spread) of the motion and of the sensor; P is the uncertainty of the current estimate. If you only track one number, as in Section 04, every matrix becomes one ordinary number, so you can skip to Section 04 and come back." Then add to L295 "(P is the error covariance: how uncertain the estimate is)". Move the variance sentence from L320 up here.
- [NEW FACT, general maths, no course ref] glosses for "identity matrix", "transpose", "inverse". Safer: say "T and -1 are standard matrix operations you do not need to compute by hand; the 1D version in Section 04 shows what they do". Check `ref_claims.py 6-8` ([2] Welch and Bishop is the likely source).

### 2. robotics-8-1.html:311 · five networking terms in one paragraph
- Verbatim: "In standard Ethernet, plugging switches into a loop causes a broadcast storm: broadcast packets circle endlessly and disable the network. To use ring topologies safely, industrial protocols implement media redundancy management. Device Level Ring (DLR) is an EtherNet/IP protocol defined by the standards group ODVA.[5] In a DLR network, one device works as the active ring supervisor and the remaining devices act as ring nodes. The active ring supervisor transmits beacon frames through both of its ring ports to monitor network health.[5]"
- Problem: "broadcast packets", "media redundancy management", "ODVA" (never expanded in 8-1, 8-2 or 8-4), "EtherNet/IP" (explained only at L332, after this), "beacon frames". The loop idea itself is the key beginner idea and is buried.
- Fix: "A loop of cables is normally a problem: a message sent to everyone (a broadcast) can circle the loop forever and jam the network (a broadcast storm). A Device Level Ring avoids this. One device, the ring supervisor, blocks one of its two ports so the ring behaves like a line, and sends small check messages (beacon frames) both ways. DLR is part of EtherNet/IP (Section 07), defined by the standards group ODVA.[5]" Drop "media redundancy management". Uses only facts already in L311-314.

### 3. robotics-8-1.html:224 and 244 · sinking/sourcing wording is circular
- L224 verbatim: "The terms sinking and sourcing describe which power rail a terminal connects to. Sinking provides a path to supply common (-).[1] Sourcing provides a path to supply source (+).[1]"
- L244: "An NPN sinking field device requires a PLC I/O module with a sourcing input."
- Problem: this is the lesson's key term and the most-confusing idea in Ch8. "supply common", "supply source", "rail", "polarity", "optical isolator" are all undefined; "path to supply common" does not say which way the current goes. The glossary definition repeats the same wording (and adds "PLC I/O module with a sourcing input" to the popup).
- Fix (facts already in the lesson): lead with the plain picture before the standard wording: "Sourcing means the terminal pushes current out from the positive (+) side. Sinking means the terminal lets current flow in and down to the negative (-) side. A device that sinks needs a partner that sources, like two ends of a one-way pipe. NPN sensors sink, PNP sensors source." Keep the quoted [1] sentences after it. Note 2-5 L436 already says "sink current (NPN), source current (PNP)" for UR tool outputs; add "(you met NPN/PNP outputs in 2.5)".

### 4. robotics-6-2.html:411 (and 391) · drivers: body diodes, fast/slow decay, shorted winding
- Verbatim L411: "Newer metal-oxide-semiconductor field-effect transistor (MOSFET) drivers, such as the DRV8833, handle this inside the chip. They instead let the recirculating current flow back to the power supply through the output transistors’ body diodes (fast decay).[16] Alternatively, they can recirculate that current through the shorted motor winding (slow decay).[16]"
- L391: "For a small driver such as the DRV8833, Texas Instruments (TI) notes that conduction (on-resistance) loss usually dominates.[16]"
- Problem: DRV8833 is introduced with no description; MOSFET, body diode, recirculating, decay, shorted winding all unexplained in the main text. This sits in the lesson's key-term "flyback protection". The previous sentence (spike has "nowhere to go") is plain; this one drops the reader.
- Fix: "Newer drivers built from MOSFET transistors (such as the DRV8833, a small motor-driver chip) handle this inside the chip: the spike current is given a safe path through the chip’s own transistors, either back to the power supply (fast decay) or around through the motor winding (slow decay).[16]" Move "body diodes" and "recirculate" to a "For the curious" line.

### 5. robotics-6-5.html:316-328 and 340 · yaw never defined; noise term n appears before it is explained
- L316: "your controller has to integrate (add up) angular velocity over time to track heading (yaw angle \(\psi\)):[12]"; L328: "so yaw is the axis most sensitive to drift."
- L319 formula contains "n(\tau)" and "\omega_{true}"; only L340 (curious box) says "\(n\) is fast white noise and \(b_{gyro}\) is a slowly changing bias".
- Problem: "yaw" is not defined anywhere in Ch1-6 (1-6 only mentions Roll-Pitch-Yaw in a widget alt text; 6-5 defines pitch and roll tilt at L289 but never yaw). The reader cannot tell what "the axis most sensitive to drift" is. The formula has a symbol (n) explained only after the lesson moves on.
- Fix: after L316 add "Yaw is the turning angle around the vertical axis, that is, which way the robot faces (pitch and roll are the two tilts from L289)." After the L319 formula add "Here ω_true is the real turn rate, b_gyro the small constant error, and n the random noise." All three already in the lesson (L313, L340).

### 6. robotics-8-4.html:263, 271, 274 · standards in body text; safety wording hard to read (explanation only)
- L263: "PROFIsafe is suitable up to SIL 3 (Safety Integrity Level 3), but a safety device on PROFIsafe (an F-device) only needs the level its own safety function requires.[2] For drives, IEC 61800-5-2 defines safety stopping and monitoring functions for drives with integrated safety, called F-drives.[2]"
- L274: "PROFIsafe meets safety requirements up to SIL 3 under IEC 61508 and PL e (Performance Level e) category 4 under ISO 13849.[2] Lesson 5.4 (robotics-5-4.html) explains Performance Levels."
- L271: "It is now an international standard, IEC 61784-3-3, for functional safety communication.[2]"
- Problem: SIL is never explained in the course (5-4 explains Performance Levels only); "category 4", "IEC 61800-5-2", "F-drives" are clause/edition detail in the beginner path. The lesson is otherwise plain.
- Fix (added explanation only, safety wording unchanged): after "SIL 3" add "(SIL is a rating, like Performance Level in 5.4, for how reliably a safety function must work; a higher number means a stricter requirement)". [NEW FACT: what SIL is. Candidate support: ref [2] (PI PROFIsafe document); check `ref_claims.py 8-4 2`.] Suggest moving the IEC/ISO numbers and the F-drives sentence into a "For the curious" box.

### 7. robotics-8-6.html:272-275 · VLAN trunking paragraph
- Verbatim: "A switch port normally serves one VLAN (an access port), while a trunk port carries several VLANs between switches. If a device can talk a port into becoming a trunk, it can reach VLANs it should not see. To prevent switch spoofing, managed switches in industrial networks should disable Dynamic Trunking Protocol and configure switch ports as static access ports.[2]" and "Network administrators should prune (remove) VLAN 1 from trunks and use a dedicated VLAN to keep management traffic separate from user data and protocol traffic.[2]"
- Also L269: "A virtual LAN divides physical networks into smaller logical broadcast domains" (broadcast domain unexplained; same wording as the glossary popup).
- Problem: access port, trunk port, switch spoofing, Dynamic Trunking Protocol, pruning, VLAN 1 in two sentences: 6 unexplained terms for a newcomer, and the point (keep a robot's network apart from other traffic) is already made in L266-271.
- Fix: keep L266-271; shorten L272 to "Ports normally serve one VLAN; a trunk port can carry several VLANs between switches, so switches should be set to stop an attacker's device from turning a port into a trunk.[2]" and move "Dynamic Trunking Protocol", "static access ports" and "prune VLAN 1" into a "For the curious" box. Replace "broadcast domains" with "separate groups that cannot see each other's traffic" (same fact).

### 8. robotics-7-1.html:241, 319, 361, 372 · optics paragraphs with 4-6 undefined terms each
- L241: "Larger pixels generally hold more charge before they saturate and have better signal-to-noise ratios.[1] Small pixels let camera makers pack millions of pixels into compact sensor formats. They make it easier to reach high resolution for a given sensor size, but pixel crosstalk can lower contrast at high spatial frequencies.[1]" (saturate, signal-to-noise ratio, sensor format, crosstalk, spatial frequency, dynamic range in L241 intro).
- L319: "An imaging lens collects diverging light rays from each object point and focuses them onto a conjugate point on the sensor plane."
- L361: "Depth of field is the axial range of object distances where features remain acceptably in focus without refocusing the lens. Stopping down a lens to a higher f-number, such as moving from f/2.8 to f/8, narrows the optical cone. This narrower cone reduces the diameter of blur circles for objects slightly in front of or behind the nominal focal plane, increasing depth of field."
- L372: "Conventional lenses have an angular field of view, which introduces parallax error..." (entocentric, parallax, optical axis, oblique, centroid, sub-pixel).
- Fix: in L241 say what matters in plain words: "A bigger pixel collects more light, so its picture is cleaner (less noise); smaller pixels give more detail but blur neighbouring pixels together." In L319 drop "conjugate point" ("focuses them to a point on the sensor"). In L361 add "(stopping down means making the opening smaller)". These use the lesson's own facts. 7-5 L309/L312 repeats the parallax sentence; keep one plain version.

### 9. robotics-7-3.html:225, 311, 355-364 · HSV, image moments, Canny
- L225: "Then HSV becomes useful because it lets you separate parts by color instead of intensity alone. In OpenCV’s HSV color space, the hue channel spans from 0 to 179. Saturation and value span from 0 to 255.[1]" Hue, saturation, value are never explained in the body (only in the popup text) and "channel" is not explained.
- L311: "You calculate the centroid coordinates from image moments using Cx = M10 / M00 and Cy = M01 / M00.[9]" M00, M10, M01 not explained; "image moments" is a key term whose body use is one sentence. The 2.8 pointer is good.
- L355-364: Canny: "5x5 Gaussian smoothing filter", "intensity gradients ... using a Sobel kernel", "Non-maximum suppression", "hysteresis thresholding with minVal and maxVal" (4 stages, 6 terms; each stage has one sentence but the words are not glossed).
- Fix: L225 add "(hue is the colour type, saturation how pure the colour is, value how bright it is)" (same as glossary). L311: "M00 is the part's area in pixels and M10, M01 are position-weighted sums, so dividing gives the centre (centroid)" [NEW FACT: meaning of M00/M10/M01; cv.moments docs (ref [9]) support it, check `ref_claims.py 7-3 9`]. L355: add "smooth the image to remove noise; find where brightness changes fastest (the gradient); thin the thick edges to one pixel; keep only strong edges and edges joined to them" (these paraphrase L355-364; no new facts).

### 10. robotics-7-6.html:266-274 · CameraInfo block
- L266: "The plumb_bob distortion model ... consists of five coefficients: k1, k2, t1, t2, and k3.[3] Coefficients k1, k2, k3 capture radial distortion (such as barrel or pincushion bowing), while t1, t2 capture tangential distortion..."
- L272-274: "intrinsic camera matrix K ... 9-element row-major array [fx, 0, cx, 0, fy, cy, 0, 0, 1], where fx, fy are horizontal and vertical focal lengths in pixels and cx, cy mark the optical principal point." "rectification matrix R ... aligns coordinates to the rectified camera frame ... R is typically an identity matrix." "projection matrix P ... 3x4 row-major".
- Problem: row-major, principal point, rectified, identity matrix, projection, tangential, "focal lengths in pixels" (7-1 and 7-4 give focal length in mm; the "in pixels" unit appears first in 7-4's Try it and here) in three bullets. The worked example at L277 is plain and good; the bullets above it are the barrier.
- Fix: put the L277 worked example (u = fx*X/Z + cx) before the three bullets and say "Only K matters for this example; R and P matter for stereo cameras and rectified images, and you can treat them as given". Add "(focal length measured in pixels instead of millimetres: lens focal length divided by pixel size)" [NEW FACT: conversion, standard; check `ref_claims.py 7-6 3`].

### 11. robotics-8-2.html:241-250 · EtherNet/IP object model in the body
- L250: "Explicit messages use TCP for request-reply client-server transactions addressed to the Message Router object.[2] ... Each explicit message names the requested service, the object class, the instance number, and the attribute identifier."
- L241: "...change-of-state (COS) transmission, a sensor module sends an update as soon as an input flips from off to on, without waiting for a polling cycle. The requested packet interval (RPI) ..."; L247: "the scanner (the controlling PLC) and the adapter ... set up an association called a connection ... byte offset".
- Problem: object class / instance number / attribute identifier / Message Router are CIP internals; polling, payload and byte offset are undefined. Nothing in the lab (8-3) uses them.
- Fix: move the object-model sentence and COS/RPI to the existing "For the curious" box (L258); keep "implicit = repeating I/O over UDP, explicit = as-needed requests over TCP" (L244) and the "agreed in advance, so no headers" idea (L247).

### 12. robotics-8-2.html:373-376, 8-3.html:236-246, 395, 280-282, 8-6.html:345 · hexadecimal, port and endian never explained before use
- 8-2 L376: "Modbus TCP messages include a 7-byte Modbus Application Protocol (MBAP) header before the command and transmit over TCP on registered port 502.[8]"; L373: "the 16-bit value 0x1234 goes onto the wire as byte 0x12 followed by byte 0x34."
- 8-3 L245: "The Modbus server responds to function code 0x03 to read holding registers and 0x04 to read input registers." L395: "An exception response carries function code 0x83 (calculated as 0x03 + 0x80 = 131 in decimal notation)."
- 8-3 L282: "The converted binary list uses little-endian notation, so the first element represents the least significant bit." vs 8-3 L236 "Values are sent in big-endian byte order."
- 8-6 L345: "Function code 0x10 in hexadecimal equals 16 in decimal." (the only place hex is named, three lessons after first use.)
- Problem: "0x" notation is used from 8-2 L373 on (about 20 times) but "hexadecimal" is explained only in 8-6 L345. "port" and "port 502" have no plain explanation (4-9 glossary has "TCP socket"; no lesson defines "port"). Two different "endian" ideas (bytes on the wire: big; bit list in URScript: little) appear in adjacent lessons with no warning that they are unrelated.
- Fix: in 8-2 L373 add "(0x means the number is written in hexadecimal, base 16; 0x10 is 16, 0x12 is 18)" and move the 8-6 sentence there. Add at 8-2 L376: "A port is a numbered door on a computer; a server listens on one, and 502 is the registered number for Modbus." (general fact, no ref; or only say "port 502 is the number Modbus servers listen on" which is in the ref). In 8-3 L282 add "(this is about the order of bits in a list, unrelated to the byte order Modbus uses on the wire)".

### 13. robotics-6-4.html:272-274, 442, 484 · PID terms and formula symbols
- L272-274 verbatim fragments: "shortens rise time", "steady-state error (droop/offset)", "introduces phase lag into the feedback loop, so excessive integral gain \(K_i\) causes severe overshoot and resonant ringing", "it inherently acts as a high-pass filter that amplifies high-frequency electrical sensor noise". (Six undefined words in three bullets, and "gain" itself never defined; the lesson key terms are the three terms.)
- L442 formula "D[k] = -K_d (y[k] - y[k-1]) / Δt": "k" (the step number) is never said; the integral formulas use τ as a dummy variable with no remark.
- L484 (curious): "M(q)\ddot{q}_{ref}", "Coriolis", "mass matrix": q and q-double-dot not explained.
- Fix: L272 add "Kp, Ki and Kd are gains: multipliers that set how strongly each part reacts." L442: "k counts the control steps, so y[k] is this step’s measurement and y[k-1] the previous one" (the lesson says this implicitly at L320). Replace "introduces phase lag ... resonant ringing" with the plain facts already in the lesson: "too much integral gain causes overshoot and shaking". Move "high-pass filter" into the curious box.

### 14. robotics-6-8.html:472-473 · EKF/UKF paragraph
- L472: "The EKF approximates non-linear functions with flat tangent lines around the current state estimate, “in something akin to a Taylor series,” using matrices of partial derivatives (Jacobians).[2] ... the EKF can become unstable or underestimate its covariance if local linearity fails, “raising the possibility that the filter will diverge.”"
- L473: sigma points, "weighted sample points", "mean and covariance as weighted sums" (UKF).
- Problem: Taylor series, partial derivatives, Jacobians (taught in 6.10, forward, no pointer), diverge, sigma points: 6 undefined terms in two paragraphs. The prior paragraph (L463-469) is plain: straight-line vs curved.
- Fix: keep L463-469; reduce L472-473 to the idea (EKF: replace the curve with a straight line near the current guess; UKF: push a few chosen sample points through the curve) and move Taylor/partial-derivative/sigma-point wording to the curious box at L476. Add "(Jacobians are explained in Lesson 6.10)".

### 15. robotics-6-5.html:291, 6-6.html:344 · atan2 used 5 lessons before it is explained
- 6-5 L291 formula: "\phi = \text{atan2}(a_y, a_z), \quad \theta = \text{atan2}\left(-a_x, \sqrt{a_y^2 + a_z^2}\right)"
- 6-6 L341-344: "You can do this with the standard atan2 function: \theta = \text{atan2}(\sin\theta, \cos\theta)"
- Problem: atan2 is a key term of 6-10 (defined there at L294). 4-6 L659 uses it in code and says it "keeps the heading error between −π and π" but never says what it is. 6-5/6-6 give it no gloss.
- Fix: at 6-5 L291 add "(atan2(y, x) is the angle of the point (x, y); Lesson 6.10 explains it)". At 6-6 L341 add "atan2 (angle of a point, explained in 6.10)". No new facts.

### 16. robotics-7-4.html:222-225 · "structured light" and AI terms undefined
- L225: "Structured light and stereo vision qualify as 3D sensing because they calculate depth through deterministic geometry from a calibrated physical baseline (a fixed, measured spacing built into the sensor). Neural network inference, by contrast, predicts 3D structure from 2D images without geometric anchors.[1]"
- Problem: "structured light" is never explained in the lesson (stereo is, from L230); "deterministic geometry", "geometric anchors", "neural network inference" are jargon for a 3-sentence compare; L222 also has "triangulation" and "radar waves". 5-2/5-5 introduce neural networks only briefly.
- Fix: "Stereo cameras and structured light (a projector throws a known pattern onto the part and the camera measures how it bends) calculate depth directly from geometry. A neural network instead guesses depth from a flat picture, learned from examples." [NEW FACT: what structured light is. Source [1] (the cited 3D-perception paper) or 2.8 L219 (2.5D/3D cameras); check `ref_claims.py 7-4 1` and `build_index.py --find "structured light"`.] The guess-based wording uses only L225's own sentences.

### 17. robotics-6-1.html:249-303 (table) and 308-337 · spec table is a wall of acronyms
- Table cells: "Renesas RA4M1 (32-bit Arm Cortex-M4 with FPU)", "0.5 KB used by the bootloader", "ADC Resolution ... analogRead() defaults to 10-bit", "True Analog DAC Output", "External Interrupt Pins (attachInterrupt())", "USART, SPI, I2C", "UART, SPI, I2C, CAN (external transceiver needed), op-amp, USB 2.0 full-speed (HID capable)", "stepped down to 5 V by a buck converter".
- L333: "External power from a 7–12 V battery or adapter enters through the barrel jack (or VIN pin) and steps down to 5 V through the onboard linear regulator. ... The dedicated ATmega16U2 translates USB packets from your computer into Universal Asynchronous Receiver-Transmitter (UART) serial data on digital pins 0 (receive, RX) and 1 (transmit, TX)."
- Problem: FPU, bootloader, DAC, ADC, USART, SPI, I2C, CAN, op-amp, HID, buck converter, linear regulator are all unexplained; first-time Arduino readers cannot use the table. It is a table (no glossary popups). I2C/SPI are expanded only later (6-5 L277, L300).
- Fix: add one sentence under the table: "You do not need every row on the first read. The rows that matter for this chapter are Operating Voltage, DC Current per I/O Pin and PWM pins; the rest are listed so you can compare boards." Expand SPI/I2C/CAN once in 6-1 or point to 6-5. Move "FPU/HID/op-amp" detail into "For the curious".

### 18. robotics-8-5.html:388-397 and 4.8 pointer · ros2_control paragraph
- L388: "To link ROS 2 motion planning to industrial robot controllers, the robotics community uses the ros2_control framework. Inside ros2_control, the Controller Manager connects the controllers to the hardware-abstraction side of the framework.[8]"
- L391-397: "Resource Manager", "update() method", "read() and write()", "update_rate parameter", "fallback controllers ... return_type::ERROR".
- Problem: ros2_control and the controller manager are taught in 4.8 section 04 ("Testing motions safely with ros2_control and mock hardware"), but 8-5 gives no pointer ("Chapter 4 introduced ROS 2, and 4.6 had you write a ROS 2 package" is the only link, and 4.6 does not cover it). The paragraph then jumps to C++ identifiers.
- Fix: L382 add "4.8 introduced ros2_control". Cut L391 and L397 (Resource Manager, return_type::ERROR) to "For the curious", keeping "Each pass of this real-time loop reads states from hardware, updates the controllers, and writes commands back to hardware.[9]".

### 19. robotics-8-1.html:338, 8-2.html:292-342, 8-4.html:333 · master/slave vs main/sub-device for the same thing
- 8-1 L338: "Its main device is the only node in a segment allowed to send an EtherCAT frame. ... Each sub-device reads its own data without stopping the frame."
- 8-2 L292: "That one frame leaves the master controller, passes straight through every slave device in turn"; 8-2 L339 "slave nodes", "EtherCAT Slave Controller"; 8-4 L333 "FSoE master and an FSoE slave"; glossary EtherCAT: "through each slave device".
- Problem: a reader meets "main device/sub-device" in 8.1 and "master/slave" in 8.2 and 8.4 with no statement they are the same; the glossary uses "slave".
- Fix: in 8-1 L338 write "main device (also called the master)" and "sub-device (also called a slave)"; use one pair afterwards. (Naming policy is Gerald's call; the EtherCAT Technology Group now says main/sub-device.)

### 20. robotics-6-3.html:450-452 · two dense bullets
- L450: "However, that encoder cannot see the mechanical play (“backlash”) between gear teeth. ... add a second encoder on the output (load) shaft, as dual-loop servo systems do. The motor encoder helps keep the loop stable, while the load encoder gives the accuracy. Industry sources warn that using only the output encoder for feedback can make the loop harder to stabilize, because the backlash then sits inside the loop.[17]"
- L452: "Industrial encoders reduce noise further by using differential (RS-422 line-driver) outputs.[18] These differential drivers send each channel together with its inverse, so that noise picked up equally on both wires cancels at the receiver.[18]"
- Problem: "dual-loop servo", "the loop" (control loop is only introduced in 6-4), "RS-422 line-driver", "differential" in one bullet each; 130-word bullet at L450.
- Fix: split L450 into "problem / remedy"; move the last two sentences ("harder to stabilize ... inside the loop") to a "For the curious" box; for L452 keep the second sentence (it explains the idea) and drop "(RS-422 line-driver)" into the box. The control loop is explained in 6.4, so add "(see 6.4)" to "stable".

---------------------------------------------------------------------------

## THE REST, BY LESSON

### 6-1 Arduino for Robotics
- L224 "Motor switching, quadrature encoder counting, and ultrasonic echo measurements cannot tolerate long scheduling delays." quadrature (explained in 6.3), "scheduling delays" unexplained. Fix: "(Lesson 6.3 explains quadrature encoders)" and "scheduling delays (the computer pausing your code to do other work)" (same idea as L221).
- L221 "a time-critical thread can be held up by other work" "thread", "kernel", "real-time OS" undefined here; glossary has "real-time kernel". Fix: "thread (one stream of work)". Low.
- L333/L350 "sketches" used at L333 ("upload sketches") and L350, defined only at L455 ("called a “sketch”"). Move "(a sketch is an Arduino program)" to the first use.
- L355 "When you set a digital pin with pinMode(pin, INPUT)" pinMode never says what it does until L470 code comment; key term. Fix: "pinMode(pin, mode) tells the board whether a pin is an input or an output".
- L473 "only interrupts, incoming serial data and running PWM outputs carry on" interrupt undefined here (6.3 defines it; earlier chapters mention it in passing). Fix: "(an interrupt is a signal that pauses your code for a moment; Lesson 6.3)".
- L379 "datasheets for motor drivers such as the L298 require diodes" and 6-5 L224 "what limits its datasheet lists": datasheet is never defined (not in glossary). Fix at first use: "datasheet (the maker's specification sheet)".
- L393-394 driver bullets: "full-bridge", "saturation voltage drop" (L399), "fast-recovery diodes", "regenerative diodes", "thermal shutdown circuit", "low-voltage detection circuit". Move the TB6612FNG's three protection features into the curious box (L397) and keep "runs cooler, needs no heatsink".
- L440 "metallic lithium builds up (plates) on the anode, one of its two electrodes" and ±50 mV tolerance: battery chemistry in the safety list. Hard-to-read safety bullet; suggest adding "For the curious" for the plating sentence only; the voltage limits themselves stay (safety text exact).
- L437 "thermal runaway" is explained ("overheats out of control") but "Battery University lists a thermal runaway temperature of about 150 °C for lithium cobalt oxide" and "lithium cobalt oxide" are chemistry names; add "(the chemistry used in most hobby cells)" only if source [15] says so; otherwise leave.
- L402 "LD MOS structure (a laterally diffused MOSFET design ...)" and "MOSFET": expanded only in 6-2 L411. In the curious box, so low.
- L334: 36-word sentence (L337 "Remember the strict electrical ceiling: ... must never exceed 200 mA.") in a numbered step; fine but safety limit; leave.
- Dead popup: key term "LiPo battery" never appears as that phrase (body has "LiPo packs", "Lithium Polymer (LiPo) packs"). Fix: use "LiPo battery" in L436 or L447.
- Glossary: TB6612FNG popup ends with a copy of the H-bridge sentence ("This driver is an intermediate power stage that takes low-current control signals ...") which does not describe this chip.

### 6-2 Pulse Width Modulation
- L244 "A DC motor responds to the average of these fast pulses because its rotor’s inertia and its winding’s inductance smooth them out." inertia, inductance undefined. Fix: "because the motor is too heavy and sluggish to follow each pulse".
- L283 "Microcontrollers instead generate PWM with hardware timer/counter peripherals. Once configured, the timer’s output-compare hardware switches the pin by itself on every timer cycle." Fix: "...with built-in hardware timers. Once set up, a timer switches the pin on and off by itself, without your code".
- L289 "Timer0 also drives millis() and delay()" millis/delay explained in 6-1 L473-476: fine.
- L331 first appearance of key term "carrier frequency" is in a table cell (no popup, never explained in prose). Fix: add "The PWM frequency (the carrier frequency) is how many on/off cycles happen per second" at L238 where f = 1/T appears.
- L410 "Robot controllers add a dead zone compensation offset, mapping commands so that the smallest non-zero command jumps straight to the measured breakaway value." 36-word-ish, "breakaway value" undefined. Fix: "Robot controllers skip the dead zone: they map the smallest command to the first value that actually makes the shaft turn (found with the Try it test)".
- L391-399 "switching losses", "conduction (on-resistance) loss": the lesson explains switching loss; "on-resistance loss" undefined; fix with "(the heat made while a transistor is fully on)" only if ref [16] says so.
- L244-250 formulas: D, T, t_on, V_avg, V_cc all explained: OK. L397 curious formula: symbols not explained (t_rise etc.) but in the curious box.
- Dead popups: key terms "servo pulse timing", "acoustic whine" (body says "whine"), "flyback protection" (body says "Inductive Flyback Voltage Spikes"). Fix: use the phrase once in L385 / L411 / L360.

### 6-3 Encoders
- L236 EnDat unexpanded; SSI/BiSS expanded. Low (Harel-style names). L332 "I2C" first use, expanded only in 6.5 L277 (forward). Add "(a two-wire serial connection)".
- L280 "Same Sky uses PPR ..." Same Sky (a company) introduced at L337 only. Fix: "Encoder maker Same Sky uses ..." at L280.
- L286-: "resolution in edges per revolution is somewhat finer than the smallest positioning error you can accept" fine.
- L332/L336/L337 table: "Hall-effect or magnetoresistive sensor", "sinusoidal pattern modulates a high-frequency signal from a stationary transmitter ... changes in capacitance". Table cell; add one sentence before the table: "You only need the trade-off column on a first read."
- L379 "Variables shared with the main program must be declared volatile" volatile undefined. Add "(volatile tells the compiler the value can change at any time)" [general fact].
- L437-439 SSI/BiSS/EnDat: "RS-422", "twisted pairs", "Cyclic Redundancy Checks (CRC)" in a body bullet. Move RS-422 and MHz numbers into the curious box (L242).
- Dead popup: "quadrature decoding" phrase absent from body (body: "Quadrature" heading, "X4 Decoding"). Fix: use "quadrature decoding" in L263.
- Open-loop/closed-loop: L221-224 explains both well (4-6 already introduced open-loop): OK.

### 6-4 PID
- L230: 44-word sentence "The most widely used algorithm ... Åström and Murray state that more than 95% ..." fine but "Åström and Murray" unexplained. Fix: "the control textbook by Åström and Murray".
- L426 "rise time, steady-state error, overshoot and settling" undefined; add "rise time (how fast it gets there), overshoot (how far past the target it goes), settling (how long until it stays put)" [plain meanings; not in a lesson ref].
- L409-414 Cohen-Coon: "puts the controller in manual", "process gain", "dead time", "plant" (L414 "the plant as a FOPDT model") in the curious box: "plant" undefined; fix "the machine being controlled (the plant)". Also "self-regulating ... integrating ones such as tank level" (curious).
- L344 "[7][7]" duplicated citation (not jargon; flag for the ref tools).
- L449 "first-order low-pass filter ... \(\alpha\) attenuates high-frequency jitter" add "(a filter that smooths fast jitter)".
- L468 "Field-Oriented Control (FOC), an efficient technique that decouples torque and magnetic flux in brushless motors" and "PI-P" in body bullets. Move FOC to the curious box (L479) and say "the innermost loop controls motor current".
- L487 "mass matrix", "Coriolis and centrifugal effects" (curious box): fine; add "q is the list of joint angles".
- Dead popup: "cascaded control" (body: "nested loops", "cascade of nested loops"). Use the phrase at L465.

### 6-5 Sensors
- L224 "Sensors are transducers"; "datasheet" (see 6-1). L235 "motor current-sense shunts, thermistors" undefined; L236 "laser rangefinders ... LiDAR (Light Detection and Ranging)" fine.
- L256 "pulseIn()", "timeout" undefined; "If no echo arrives before its one-second default timeout, pulseIn() returns 0": add "(pulseIn() measures how long a pin stays HIGH)".
- L276 "\(V_{out} \propto 1/d\)" ∝ not explained: "(the voltage shrinks as distance grows)".
- L277/L300 I2C/SPI expansions fine here, but 6-1 uses them first.
- L289 "REP 145, a draft ROS Enhancement Proposal for IMU drivers" and "+1 g" fine; "specific force (acceleration minus gravity)" undefined: the next sentence ("When a robot sits still, the accelerometer reads gravity alone") explains it; reorder.
- L297 "Digital Motion Processor ... host microcontroller" ok.
- L434-437 "Algorithms such as the Kalman filter blend those two sources ..."; "ROS IMU messages carry a covariance matrix": add pointer "(Lesson 6.8 explains the Kalman filter and covariance)". Forward reference with no pointer.
- Table L421 "Dense 3D point clouds" before 7.4 explains point clouds; fine (optional chapter order), add "(point clouds: 7.4)". Low.
- Dead popup: "gyroscope drift" (body: "drift" and "Why a gyroscope slowly loses its heading (drift)"). Use the phrase at L310.

### 6-6 Odometry
- L330-338 "midpoint integration (second-order Runge-Kutta)" and L319 "Euler forward integration" are in the main text; "Runge-Kutta" unexplained (key-term popup says it too). Fix: keep "midpoint integration" and move "(second-order Runge-Kutta)" to the curious box (L347).
- L322-335 formulas: index k never explained in words ("[k+1]" = next step). Add "k is the step number".
- L240 "yaw increases as the robot turns counter-clockwise" yaw undefined (see 6-5 #5).
- L496 "improved odometric accuracy with respect to systematic errors by at least one order of magnitude" "order of magnitude" undefined (the next sentence gives 15 times). Fix: "at least ten times".
- L527 "Extended Kalman Filter (EKF) (ekf_node) or an Unscented Kalman Filter" two filters named before the L530 pointer "Sensor fusion is explored further in Lesson 6.8". Move the pointer before L527.
- L349 (curious) "pose exponential": fine.
- Dead popup: "non-systematic error" phrase appears only as "Non-Systematic Errors" in a table (no popup). Fix: use it in prose at L443/L446.

### 6-7 State machines
- L221 "Behavior-tree researchers Colledanchise and Ögren": behavior trees are explained 300 lines later (L539). Fix: "(behavior trees come in section 09)".
- L248 "normally high digital emergency stop push-button (pin 2)" and "analog floor reflectance sensors (A0 and A1)": hardware list; add "normally high means the pin reads HIGH until the button is pressed" (follows from the table's "pin LOW").
- L358 "An enum gives readable names to the four states ... uses a switch statement": enum and switch not taught earlier (2.x covers loops?). Fix: "An enum is a list of named values; a switch statement picks the code for the current state".
- L475 "Structured Text, Ladder Diagram, and Function Block Diagram" three PLC languages named only; 2.3 L219 compares ABB/UR/KUKA/FANUC not PLC languages; add "(you do not need them here)".
- L478-480 SFC qualifiers: "N (Non-stored) ... S (Set/Stored) ... R ... L ... D" and "CODESYS" in the main text. Move to the curious box (L489).
- L483 "an upstream machine starving it of product" unexplained idiom; fix "waiting for the previous machine to send parts".
- L535 "throws an exception": say "raises an error".
- L545-546 "a directed graph can have up to \(N(N-1)\) transitions ... \(\mathcal{O}(N^2)\)": big-O not explained. Fix: "so ten states can need up to 90 arrows, and the count grows roughly with the square of the number of states" (arithmetic from the same formula).
- L574 "A RoundRobin node then cycles through ...": RoundRobin undefined; fix "(RoundRobin tries one recovery after another)".
- Dead popup: "IEC 61131-3 SFC" (body uses "IEC 61131-3 ... Sequential Function Chart (SFC)" separated). Use the phrase once.

### 6-8 Kalman filter
- L252-258 history paragraph: "Dynamics Analysis Branch", "circumlunar", "square-root version", "small-word-size": tangential to a beginner; move to "For the curious" or trim.
- L320 "(variance is the square of the standard deviation ...)" standard deviation undefined; fine in context.
- L427 "robot_localization package offers similar limits expressed as Mahalanobis distances (which measure how many standard deviations away a measurement sits from a multivariate distribution)": 4 terms; move to a curious box.
- L439 sample-variance formula symbols (z_i, z-bar, N, sigma) not explained; add "N readings, z-bar their average".
- L466/L490 dot notation (\dot{x}, \ddot{x}) and "15-D vector", "roll, pitch, yaw" undefined (see #5 for yaw). Add "a dot means rate of change (speed), two dots acceleration".
- L494-496 "odom → base_link transform", "navsat_transform_node": fine for Ch4 readers.
- L534 "Fusion AHRS (Attitude and Heading Reference System, which computes three-dimensional orientation from sensors) library" fine; L537 formula: ω and θ_accel not defined (α is). Add "ω is the gyro's turn rate, θ_accel the tilt from the accelerometer".
- L540 "the value used in the CENG4480 example code" CENG4480 unexplained (a course code). Fix: "the value used in a university course example".
- Dead popups: "process noise (Q)" and "measurement noise (R)" (body: "Process noise (\(\mathbf{w}_k...", "Q covers physical disturbances"). The glossary popups never fire; use the full phrase "process noise Q" in L432 and L295.
- Glossary traps: "Kalman filter" popup says "linear dynamic system" and "optimal recursive data processing algorithm"; "predict step" says "covariance". Suggest the popups use the plain L267 wording: "a two-beat loop: predict where the robot is, then correct with a sensor reading".

### 6-9 Motion profiles
- L222 "In lessons 1.6 and 2.3 you wrote joint moves (MoveJ), linear moves (MoveL), and circular moves (MoveC), and chose a speed and a zone for each one." Imprecise: 1.6 (section 10) compares MoveJ/MoveL in a simulator and names the three move types (L530 of 1-6); zones are in 2.3. Fix: "met" for "wrote".
- L422 "forward kinematics that map joint angles to tool position", L503 "inverse kinematics at every step", L506 "degrees of freedom": 6-10 teaches FK/IK next lesson; the first two have no pointer. Add "(Lesson 6.10 explains forward and inverse kinematics)". Pointer would be forward, flagged as such.
- L246-257 "kinematics (s = ½at², v = at)", "integral of velocity": area-under-curve sentence is plain; ok.
- L348-354 "third-order (jerk-limited) trajectories", "theoretically infinite jerk" fine; L351 "excites vibration" ok.
- L428 "Cartesian space ... end-effector frame ... decoupled from the rotational motion" unexplained: "Cartesian space (ordinary x, y, z space, as opposed to joint angles)".
- L431 "moveP" never explained (L458 says "movep ... keeps the tool speed constant"); "a = 1.4 and v = 1.04" no units. Fix: add units or drop the numbers.
- L449 "finep (TRUE means a stop point), pzone_tcp (the TCP zone), pzone_ori (the zone for orientation) ... [FALSE, 0.3, 0.3, 0.3, 0.03, 0.3, 0.03]" ABB data-structure fields in the main text; move to curious box; main text keeps "fine = stop, z-number = how far from the point the robot starts to round the corner" (2.3 L280).
- L455 "event 50024" and L461 "LSPB (linear segments with parabolic blends)", "differentiable" in a quote: curious box candidates.
- L476-482 MoveIt: "kinematic motion planning framework", "joint_limits.yaml", "TOTG", "Ruckig smoothing step (AddRuckigTrajectorySmoothing) after AddTimeOptimalParameterization": add pointer "(MoveIt 2 was introduced in 4.8)".
- Dead popup: "blending (zone)" (body: "Rounding corners without stopping: zones and blend radii"). Use the phrase "blending (zone)" in L446 or L449.
- 6-9 L240 "In a rest-to-rest move" fine. Sentences L240 (46 words incl. symbols) ok.

### 6-10 Kinematics
- L346-348 atan/acos/quadrant explanation is good. L506? not applicable.
- L458 "determinant of J (written det J), which tells you whether the joints can move the tool in every direction": determinant not explained in plain words; fix "(det J is a single number computed from J; when it is 0 the arm has lost a direction of motion)". Same fact as L464-467.
- L446-449 "differentiate the FK equations with respect to time": calculus; fix "work out how each tool coordinate changes when a joint turns".
- L498 "4 × 4 homogeneous transforms", "6 × n Jacobian matrix"; L501 "Pieper's 1968 work", "Puma 560"; L507 "Levenberg–Marquardt": in the body, not the curious box; move L507 "damped methods" sentence and Pieper into the box.
- L515 (curious) "pseudoinverse ... minimum-norm" fine.
- L335 "(see ABB's robconf in lesson 2.3 (robotics-2-3.html))": correct (2-3 L284 names robconf).
- Dead popups: "workspace (work envelope)" (body: "The workspace is a ring"), "elbow-up / elbow-down" (body: "elbow up", "elbow down" separately), "numerical inverse kinematics" (body: "Numerical IK"). Use the exact phrase once each.

### 7-1 Cameras and optics
- L218 "In 2.8 ... you saw ... eye-in-hand versus eye-to-hand, intrinsic and hand-eye calibration": accurate.
- L328 formula AFOV = 2 × arctan(H / 2f): "arctan" (atan2 family) and "2/3″ sensor" notation unexplained; add "arctan turns a ratio into an angle; 2/3″ is a standard sensor size name". Sentence is 60+ words; split in three.
- L337 "Negative barrel distortion shifts points toward the optical center, while positive pincushion distortion shifts points away from the center." "negative/positive" never explained and then "bow outward" L337 for barrel: confusing pair. Fix: delete "Negative ... positive" or say "barrel: edges bow outward; pincushion: corners are pulled outward".
- L354 "each full stop increases the f-number by approximately 1.414": "stop" unexplained. Fix: "a stop is one standard step on the f-number scale".
- L386-389 "proprietary protocols and drivers", "vendor lock-in": fine.
- 7-2 L218 says 7-1 taught "pixel pitch": 7-1 text has no "pixel pitch" (it says "pixel size"). Fix 7-2 L218 to "pixel size".
- Dead/odd: none.

### 7-2 Lighting
- L224 "Non-uniform lighting harms signal-to-noise ratios and makes image thresholding tasks more difficult.[1]": "thresholding" is taught in 7.3 (forward); add "(Lesson 7.3 explains thresholding)". Same sentence repeats in 7-3 L257 (fine there).
- L276 "which edge detection and blob analysis can pick out easily": blob analysis taught in 7.3 L319; add pointer.
- L270 "angle of incidence", "surface topography", "point-source" in one sentence; L307 "brightfield illumination" unexplained (used again in 7-5 L318).
- L322 "dynamic range": add "(the range from darkest to brightest the camera can record)" (7-1 L241 mentions dynamic range without defining it; one fix for both).
- L316 "optical train", "fold the lighting path onto the imaging path": curious-box material (relates to L325).
- Dead popup: "diffuse dome light" body has "diffuse dome lights" (plural allowed) — actually matched; script flagged earlier only on strict match. OK.

### 7-3 Image processing
- L222 code constants "cv.COLOR_BGR2GRAY", "cv.cvtColor", "BGR": BGR expanded once; "OpenCV" expanded (Open Source Computer Vision Library) — OK for Ch2-8 readers (2.8 mentions OpenCV).
- L228 "binary mask", "color segmentation", "array elements": explained by the next sentence; OK.
- L265 "converts an 8-bit grayscale image into a 1-bit binary image": add "(each pixel becomes black or white)".
- L299-302 "connected components", "bounding box", "statistics matrix": fine in context.
- L305 "contour extraction ... must be white foreground": fine.
- L330 circularity formula in words: OK ("four times pi times area divided by the square of the perimeter"); perimeter unexplained but obvious.
- L376 "match matrix of size (W-w+1, H-h+1)", "TM_SQDIFF": curious-box material; formula symbols W,H,w,h are explained ("image of size WxH, template wxh").
- Check-your-understanding items (L431-433) repeat the unexplained code names; fine.

### 7-4 3D vision
- L222 "triangulation (measuring angles from two viewpoints)" is explained; "radar waves" fine.
- L233 formula: "disparity equals baseline B times focal length f divided by depth Z": symbols explained in words; units: Try it (L416) uses f in pixels and baseline in mm; add "(f measured in pixels here)".
- L245 "depth map" undefined; add "(a picture where each pixel holds a distance)".
- L248 "Searching across more disparity steps": fine.
- L314 "flood fill algorithm" undefined; fix "(like the paint-bucket tool: keep spreading to touching neighbours)" (that's the same fact as the next sentence).
- L334 "computer-aided design (CAD) model matching or geometry matching ... six degrees of freedom (6-DoF) pose (X, Y, Z, Roll, Pitch, Yaw)": yaw/roll/pitch undefined (see #5), "pose" known. Add "(three positions and three rotation angles)".
- L294 "setModelType specifies geometric shapes like SACMODEL_PLANE while setDistanceThreshold defines ...": code names in prose; the curious box (L274) has the PCL parameter details; move this sentence there.
- L403 "kinematic concepts introduced in 2.8": 2.8 introduces hand-eye calibration and frames, not "kinematic concepts"; fix to "frames and calibration concepts".

### 7-5 Inspection
- L241-244 "smallest required tolerance", "optical sampling", "object space": tolerance undefined in Ch7 (it is "mechanical tolerances" at L309). Add "(tolerance: how much a size may differ from the ideal)".
- L384 "ISO/IEC 15416 for linear barcodes and ISO/IEC 15415 for two-dimensional (2D) symbols", "Optical verifiers", "manufacturing execution systems" (L381): standard numbers and MES in body; move numbers into the curious box (L396).
- L387 "Data Matrix ECC 200 is the only Data Matrix version that uses Reed-Solomon error correction. It can find damaged spots and rebuild corrupted data (codewords).[11] Its solid L-shaped border (finder pattern)": ECC unexpanded, Reed-Solomon, codewords, finder pattern. Fix: "Data Matrix ECC 200 (ECC = error correction code) can rebuild a partly damaged code. Its solid L-shaped border lets the reader find the symbol." Reed-Solomon and codewords to the curious box.
- L390-393 "symbology", "QR" unexpanded, "bounding quadrangles" (curious). Add "(Quick Response)" only if wanted.
- L329 "rectilinear", "coefficients": fine with parenthetical.
- Dead popups: "barrel distortion" / "pincushion distortion" appear in 7-5 only as "(barrel)" and "(pincushion)" at L326. Add the full phrases at L326 ("barrel distortion ... pincushion distortion").
- L233 cross-ref to "Lesson 5.5 AI in Robotics: Uses and Limits": correct.

### 7-6 ROS 2 camera nodes
- L231 "turns serialized message buffers into multidimensional arrays": fix "turns the message bytes into an array of numbers".
- L252 byte arithmetic is plain and good.
- L292 "discoverable transport plugins", "JPEG- or PNG-compressed" (JPEG, PNG unexpanded: fine, but "plugins").
- L295 "(race conditions)": a timing mismatch is not exactly a race condition; leave but explain "(a race condition: two things arrive in an unlucky order)".
- L309 "Bayer data" undefined; add "(the raw colour pattern many sensors produce)" [general fact, check ref [6]].
- L246 "TF2 transform library" glossary entry exists (tf2): fine for Ch3-4 readers.
- L218 pointer "Lesson 4.6 ... you wrote a Python node with the rclpy client library, built it with colcon": correct.

### 8-1 From wires to networks
- L221 "optical isolators", "solid-state switches", "polarity": defined by context; low.
- L270 "DeviceNet, PROFIBUS DP and CANopen" listed without explanation (and again at 8-4 L289 "DeviceNet"). Fix: "(three older serial fieldbuses; you only need to recognise the names)".
- L278 "managed and unmanaged switches", "data collisions": add one gloss (8-6 L266 explains managed vs unmanaged; add pointer "(8.6 explains managed switches)").
- L284 "Open Platform Communications Unified Architecture (OPC UA)": taught in 8.5; add "(Lesson 8.5)".
- L335 "PROFINET is the protocol looked after by PROFIBUS & PROFINET International (PI)... parallel TCP/IP communication, large configuration limits, and high speed among its value-added functions ... topology views make documentation uncomplicated": PROFINET itself is never described here; the sentence lists marketing features. Fix: "PROFINET is an industrial Ethernet protocol that runs standard office traffic and fast control traffic on one cable (Lesson 8.2). It is looked after by PI."
- L341 "Modbus is published by the Modbus Organization as several documents ... Transport Layer Security (TLS)": Modbus is never described in plain words; add "Modbus is an older, simple request-and-reply protocol; 8.3 shows it in use."
- L338 "datagrams", "jitter", "asynchronous", "distributed-clock": in the paragraph about EtherCAT (also the master/slave issue #19).
- L311/L324 "Rockwell Automation recommends ... 50 or fewer nodes": fine.
- Dead popup: "cyclic communication" (body has "cyclic and acyclic communication", "cyclically"). Fix: use the exact phrase in L292 ("Cyclic communication transfers ...").

### 8-2 Industrial Ethernet protocols
- L218/L221/L227: the intro repeats 8-1 L327-341, which already introduces the same four protocols. Not a jargon error but 8.1 §07 and 8.2 duplicate; consider a pointer "(8.1 listed them; here we see how each works)".
- L224 "determinism, meaning data packets must arrive within a defined, predictable time interval": good; "packets", "overhead" (L227 "protocol overhead") undefined.
- L235 ODVA described but not expanded; L238 "Producer/Consumer", L241 polling, L247 "scanner/adapter", L250 CIP object model (see #11).
- L273 "bypasses the TCP/IP layers": layers unexplained. Fix: "skips the normal TCP/IP software stages, which saves time".
- L276 "scheduled switching and hardware application-specific integrated circuits (ASICs)": fine, but "IRT" detail could be curious.
- L342 "distributed clocks", "propagation delay", "cartesian gantry": curious-box candidates.
- L358 "serial de facto standard since 1979": "de facto" fine.
- L398 "General Station Description Markup Language (GSDML)" with XML: fine; ISO 15745 is in the curious box (good).
- Dead popup: "implicit messaging": body has "Implicit messages". Use "implicit messaging" once in L244.

### 8-3 Lab: robot to PLC
- L221 "EtherNet/IP Class 1 implicit I/O messaging ... Class 3 explicit messaging": Class 1/Class 3 unexplained. Fix: "Class 1 (the cyclic implicit kind) ... Class 3 (the explicit, on-demand kind)" [check ref [1] supports the mapping, else say "Class 1 ... Class 3 are the two connection types EtherNet/IP offers".]
- L255-292 bits: "bit", "least significant bit", "16-bit register" used with little introduction; the worked example (L283-289) is plain. Add "(a bit is one on/off value)" at L255 (course never defines bit: grep shows no definition).
- L307 "socket framing", "TCP socket", "network port", "host Internet Protocol (IP) address": add "(socket framing is how Modbus messages are wrapped for TCP; you can ignore it)".
- L327 "stand-in server", "localhost", "port 5020": defined by context.
- L395 "decimal notation": see #12.

### 8-4 Safety networks
- L245 "Checksum (CRC)": CRC never expanded; L277 "a 3- or 4-byte CRC, a checksum that shows whether the data was damaged". Fix: "Checksum (CRC, cyclic redundancy check)" at L245 and say what a checksum is: "a short number calculated from the message; if one bit changes the number no longer matches" [NEW FACT? it is the general meaning; ref [3] (Phoenix Contact) may support; check `ref_claims.py 8-4 3`].
- L241 "telegrams (messages)": good; L246 "Watchdog: a timer that is triggered with each new telegram": good.
- L249 "substitute value “0”": plain enough but the quote is long (37 words). Safety text: hard to read; suggest add "(so a broken cable looks like a pressed emergency stop)" which is already implied by the sentence.
- L280 "F_WD_Time ... authenticity of the connection": vendor manual quote in the body; move to the curious box (L283).
- L289 "DeviceNet"; L295 "reception timers", "queuing, retries and routing"; L298 "Connection Reaction Time Limit (CRTL)", "consuming device"; L301 "production identifier"; L304-307 "Safety Network Number", "Safety Validator object"; L310 "ping requests and ping responses"; L320 "Safety_Open request. A Type 1 request ... A Type 2 request ...": 8 CIP Safety internals (two key terms among them) in the body. Move L298-L320 to a "For the curious" box; keep the three checks (CRC, time stamp, address) as the body.
- L350-353 "E-Stop by system: 0 asserts the system emergency stop; 1 clears it. Safeguard stop: 0 asserts a safeguard stop; 1 does nothing. ... Reduced: 0 activates the reduced safety limits": "asserts" is jargon (the glossary has "assertion" in a different, software sense); safety text, so no rewording, only add "(asserts = triggers)". L356 is the good explanation.
- L339 "8-kHz closed loop executes a complete safety cycle every 125 microseconds": fine.
- Glossary trap: "PROFIsafe" popup says "SIL 3 under IEC 61508 and PL e category 4 under ISO 13849" (jargon); "F-device" popup is correct.

### 8-5 Plant floor to IT
- L276 "4.8 kBaud, 38.4 kBaud, and 230.4 kBaud": kBaud undefined; add "(thousand signal changes per second)".
- L279 "IODD ... compressed ZIP file": fine.
- L296 "Classic OPC was based on DCOM and linked to Windows": DCOM unexpanded; low (drop DCOM).
- L299-305 "binary protocol", "object-oriented information model", "address space graph", "Variable nodes ... Method nodes": the RobotArm example at L305 is good; "address space graph" can go.
- L314 "message-oriented middleware", "many-to-many", "observers": middleware has a glossary entry in Ch4; "observers" means subscribers.
- L351 "TCP ports 1883 and 8883 are registered with IANA for non-TLS and TLS MQTT communication respectively": IANA and TLS unexpanded (TLS was expanded in 8-1 L341 only); port unexplained (see #12). Fix: "TLS (the encryption layer used by secure websites)" [NEW FACT: general; ref [6] may say]. Move port numbers to the curious box.
- L403 "MQTT streams enterprise telemetry": "telemetry" unexplained; "readings sent from a distance".
- L348 "Quality of Service (QoS)": MQTT QoS and ROS 2 QoS (4-2) are different; the glossary popup says so, the body does not. Add "(this is MQTT's own QoS; ROS 2 has a similar idea, Lesson 4.2)". Check 4-2 covers QoS: it does (4-2 L324 "QoS").
- #18 above for ros2_control.

### 8-6 Network security and lab
- L243 "buffer subnet called a demilitarized zone (DMZ)": subnet undefined; "It is a physical and logical subnet that acts as an intermediary so connected devices avoid direct exposure to untrusted networks.[2]" (copy of the glossary). Fix: drop that sentence and keep the "secure pickup counter" analogy.
- L252 "hardened intermediary authentication jump boxes in the DMZ using multifactor authentication": 36-word quote with "hardened", "multifactor authentication" undefined; keep the plain sentence before it ("a jump box is a computer in the DMZ that a remote user must log in to...") and put the quote in the curious box.
- L283-286 "bounded latency, low packet delay variation": explained by L287 "packets arrive within a known time limit".
- L299 (curious) "Layer 2", "profile of IEEE 1588": the key term "IEEE 802.1AS" never appears in the body outside the curious box (dead popup) and its popup reads "Layer 2 timing and synchronization standard"; Layer 2 undefined anywhere in Ch8.
- L309-312 "loopback interface", "Npcap", "dissector", "Decode As": explained inline: good. "port number" see #12.
- L318-321 mbtcp vs modbus: two names, no word on why: "the protocol name is mbtcp ... the Modbus dissector uses the protocol field name modbus". Add "Wireshark offers both names; the lab uses mbtcp to find the frames and modbus.* to look inside them" (check the lab's step 5 filter L345-347).
- L344 "re-dissects": fine in the sentence.
- L345 explains hexadecimal (see #12; should move earlier).
- Dead popup: "IEEE 802.1AS" (see above).

---------------------------------------------------------------------------

## Dead glossary popups (key term not found as a phrase in a plain paragraph of its lesson)
6-1 LiPo battery; 6-2 servo pulse timing, acoustic whine, flyback protection; 6-3 quadrature decoding; 6-4 cascaded control; 6-5 gyroscope drift; 6-6 non-systematic error (table only); 6-7 IEC 61131-3 SFC; 6-8 process noise (Q), measurement noise (R); 6-9 blending (zone); 6-10 workspace (work envelope), elbow-up / elbow-down, numerical inverse kinematics; 7-5 barrel distortion, pincushion distortion (only parenthetical "(barrel)"/"(pincushion)"); 8-1 cyclic communication; 8-2 implicit messaging (body uses "Implicit messages", plural "messages" does not match "messaging"); 8-6 IEEE 802.1AS (curious box only). Fix in each: use the exact phrase once in a normal paragraph, or change the key term spelling in course-data.js and the glossary.

## Real body sentences over 35 words
- 8-4:359 (53 words) "The status message from the robot back to the PLC reports which stop the robot is in (category 0, 1 or 2), whether it stopped because of a safety limit violation or an internal safety fault, and whether an emergency stop came from the PLC or from the robot's own teach pendant button." Split into three bullets (no new facts).
- 6-8:473 (42) UKF "In their words, ... sigma points ..." see #14.
- 6-9:476 (43) MoveIt quote plus explanation: split after the quote.
- 6-3:428 (36) "Six-axis industrial robot arms use absolute multi-turn encoders ... without dangerous homing movements through the cell." Split at "because".
- 6-4:230 (44) "The most widely used algorithm ... Åström and Murray ..." split.
- 7-1:328 (about 65 incl. formulas) three formulas in one paragraph: split into three sentences.
- 6-7:350 and 6-4:414 are in "For the curious" boxes; 6-1:439 (36) acceptable.
- 6-10:441/467 flagged by script are lists of coordinates (not prose).

## Observations to pass on
- Ch7 and Ch8 are self-contained relative to Ch6 (no link, no reuse of Ch6 terms). The only Ch7 to Ch6 overlap is that 6-5 L421 previews "point clouds" and 7-4 teaches them.
- Ch6 is the heaviest in unexplained maths notation (6-4, 6-5, 6-6, 6-8, 6-9 all have formula symbols that are glossed only in curious boxes or only after use). If only one lesson gets a rewrite, make it 6-8 (see #1 and #14).
- The four "For the curious" boxes already in 8-2, 8-4 and 8-6 show the right pattern; 8-4 L298-320, 8-2 L250 and 8-6 L272 should follow it.
