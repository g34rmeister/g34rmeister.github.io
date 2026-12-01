# Step 85 Ticket C Notes (5-4, 8-2 to 8-6)

## Changes
- 5-4 | Each pair of a task and a hazard | added plain reading note before S/E/A list clarifying S/E/A (Sec 03) vs S distance (Sec 05) vs S/F/P (Sec 07) | 5-4 Sec 03, 05, 07
- 5-4 | Interlocked doors. | added plain vocabulary note before L358 distinguishing door-mounted actuator from motor actuator in Sec 06 | 5-4 L358, L431; glossary `actuator`
- 5-4 | Next, the designer has to show | added plain reading note before L473 distinguishing Stop category (0/1/2) from circuit Category (B/1/2/3/4) | 5-4 Sec 06, Sec 07
- 8-2 | To make Ethernet deterministic | PROFINET -> PROFINET (Process Field Network); added 8.1 pointer; glossed protocol overhead (extra header data around the message) | 8-2 L267, L232, L247; 8-1 Sec 07
- 8-2 | A CIP network also manages | moved COS/RPI paragraph and L250 CIP Message Router / object class / instance / attribute sentences (with [2] citations intact) into Sec 02 curious box; glossed byte offset -> position (byte offset) and I/O payload -> I/O data (payload) | 8-2 L241, L247, L250
- 8-2 | For standard factory automation | Skipping the TCP/IP layers -> Skipping those normal TCP/IP software steps | 8-2 L273; glossary `PROFINET RT`
- 8-2 | Instead of trading separate packets | master controller -> master controller (called the main device in Lesson 8.1); slave device -> slave device (called a sub-device in Lesson 8.1) | 8-1 L338
- 8-2 | This design places the specialized | a PC -> a personal computer (PC) | 1-3 L297, 1-4 L432
- 8-2 | Coordinated multi-axis motion | cartesian gantry -> cartesian gantry (a three-axis linear robot; Lesson 1.3) | 1-3; glossary `Cartesian robot`
- 8-2 | Modbus TCP messages include | added plain sentence explaining port and port 502 after [8]-cited sentence | 1-4 L434
- 8-2 | Implicit messages are time-critical (Check your understanding) | split 37-word sentence at semicolon after Message Router object | 8-2 L414
- 8-3 | Universal Robots controllers support | expanded Class 3 explicit messaging explanation in second (uncited) sentence | 8-2 L244, L250
- 8-3 | In a robot cell, you often need | one 16-bit register -> one 16-bit register (each bit holds one on/off signal) | 8-3 L265, L268, L299
- 8-3 | Within a running robot program | added sentence after [6]-cited sentence clarifying Index 0 = value 1 and separating URScript bit list order from Modbus wire byte order | 8-3 L236, L286
- 8-3 | In pymodbus, you create | added sentence at end defining TCP socket and socket framing | 1-4 L434; glossary `TCP socket`, `ModbusTcpClient`
- 8-4 | PROFIsafe is a safety protocol | added plain reading note at top of Sec 03 to focus on checksum, safety address, and watchdog timer rather than memorizing standard numbers | 8-4 L271-277
- 8-4 | The connection between the FSoE master | added plain naming note linking master/slave to main device/sub-device in 8.1 | 8-1 L338
- 8-5 | Nodes represent objects, variables | into an address space graph -> into a linked hierarchy (called an address space graph) | 8-5 L302
- 8-5 | Client-server is not the only way | added plain sentence explaining middleware, many-to-many, and observers | 2-4; 8-5 L314; glossary `middleware`, `topic`
- 8-5 | Publishers and subscribers never connect | added sentence linking to 4.2 ROS 1 vs. ROS 2 to separate MQTT QoS from ROS 2 QoS | 4-2 Sec 04; glossary `Quality of Service`
- 8-5 | Underneath, MQTT needs a transport | added sentence expanding TLS (Lesson 8.1) and explaining port (Lesson 1.4) | 8-1 L341; 1-4 L434
- 8-5 | Chapter 4 introduced ROS 2 | added link to 4.8 Moving an Arm with MoveIt 2 for ros2_control | 4-8 `<h1>` and Sec 04
- 8-5 | The control loop runs / Controllers can fail | moved L391 (update/Resource Manager/read/write) and L397 (fallback controllers/return_type::ERROR) with [8][9] citations intact into new Sec 06 curious box | 8-5 L391, L397
- 8-5 | In short, each tool has its own job | enterprise telemetry -> enterprise telemetry (sensor readings and status updates sent to IT dashboards) | 8-5 L339, L342; glossary `MQTT`
- 8-6 | Between the factory control network | buffer subnet -> buffer subnet (a separate local group of network addresses; Lesson 1.4) | 1-4 L432
- 8-6 | What if a technician needs to connect | moved [2]-cited hardened/multifactor jump-box sentence into Sec 02 curious box, keeping plain jump-box sentence in body | 8-6 L252, L259
- 8-6 | To split that traffic | added plain gloss of broadcast domains after [2]-cited sentence | 8-6 L269
- 8-6 | A switch port normally serves one VLAN / Switch management traffic | kept plain access/trunk/dedicated management VLAN explanation in body; moved [2]-cited Dynamic Trunking Protocol / static access ports / prune VLAN 1 sentences into new Sec 03 curious box | 8-6 L272, L275
- 8-6 | Shared clock: | added (using the IEEE 802.1AS timing standard) so the IEEE 802.1AS glossary popup fires in a normal body item | 8-6 L299; glossary `IEEE 802.1AS`
- 8-6 | Wireshark picks a decoder | port number -> port number (the numbered service slot on a device; Lesson 1.4) | 1-4 L434
- 8-6 | In Wireshark, the Modbus dissector | added sentence explaining mbtcp (outer Modbus/TCP header) vs modbus.* (inner Modbus command fields) | 8-6 L318-321, L346, L351-353

## Skipped (already fixed)
- 8-2 | L244 `implicit messaging` dead glossary popup: exact phrase `implicit (implicit messaging)` is already present in a plain `<p>` at L244.

## Needs a source
- 8-2 | L235 `ODVA`: acronym not expanded anywhere in the course or glossary (also appears in 8-1 and 8-4).
- 8-2 | L373 `0x` / hexadecimal (base 16): not explained in 8-2, any earlier lesson, or glossary (hexadecimal is first named later in 8-6 L345).
- 8-3 | L245, L395 `0x` / hexadecimal (base 16): same gap as 8-2 L373.
- 8-4 | L263 `SIL` (Safety Integrity Level 3): what SIL means and how it compares to Performance Level is not in 8-4, earlier lessons, or glossary (audit notes candidate ref [2]).
- 8-5 | L276 `kBaud`: unit not defined in 8-5, earlier lessons, or glossary.
- 8-5 | L296 `DCOM`: acronym not expanded in 8-5, earlier lessons, or glossary.
- 8-5 | L319, L351 `IANA`: acronym not expanded in 8-5, earlier lessons, or glossary.
- 8-5 | L334 `VDMA`: acronym not expanded in 8-5, earlier lessons, or glossary.

## Safety: for Opus
- 5-4 | L225 `In the United States, the main robot safety standard`: `ANSI` is unexpanded inside a [1][2]-cited safety standard sentence.
- 5-4 | L241 `Step 2, safeguarding and complementary protective measures`: `interlock` glossary popup misses `interlocked doors` (matches later at L358), and `emergency stop` popup shows Category 0/1 from glossary; glossary/data outside `<article>`.
- 5-4 | L262-264 vs L459-461 `Severity (S)` / `Severity`: S1/S2/S3 (R15.306) and S1/S2 (ISO 13849-1) share the letter S with different meanings; added a non-safety reading note above L261.
- 5-4 | L358 `Interlocked doors. A door in the fence`: dense interlock paragraph (Type 3/4, coding, defeat, unexpanded `RFID`, and `actuator` meaning door target vs motor at L431); added a non-safety vocabulary note before L358.
- 5-4 | L364 `Robots do not stop instantly.`: guard locking, standstill monitor, and energy isolation (`Section 09` pointer suggested by audit).
- 5-4 | L381-387 `The values of K and C depend on`: ISO 13855 formula text (audit suggested glossing resolution `d`).
- 5-4 | L409 `For coarser curtains`: 39-word [18]-cited safety sentence with K/C/beam-height numbers.
- 5-4 | L413 `The current edition, ISO 13855:2024`: `D_DS` and `Z` unexpanded (needs refs [20][21]); `D_DS` visually collides with ROS 2 `DDS`.
- 5-4 | L425 `Every cell needs emergency stop buttons`: flagged by audit length check (41 words with quote; individual sentences are 25 words or fewer).
- 5-4 | L431 vs L473/L489 `Stop category 0` vs `Category (B, 1, 2, 3 or 4)`: added a non-safety reading note before L473.
- 5-4 | L473 `Next, the designer has to show`: enumeration says "The second" and "The third" after Category without "first"; safety sentence.
- 5-4 | L476 `In practice, door switches`: "stop demand" unexplained in safety sentence.
- 8-4 | L215 `Lesson 1.7 The Industrial Robot Cell kept safety signals`: `PLC` is unexpanded at first use in 8-4 inside a safety-wiring sentence.
- 8-4 | L245 `Checksum (CRC):`: `CRC` is unexpanded in 8-4 (`Cyclic Redundancy Checks (CRC)` appears in 6-3 L438) and checksum is undefined inside [3]-cited safety check.
- 8-4 | L249 `And when an error is found?`: 37-word quoted substitute value `"0"` safety sentence with [3].
- 8-4 | L263, L271, L274 `The cables may be ordinary` / `PROFIsafe is a safety protocol`: Top 20 #6; moving IEC/ISO numbers and `F-drives` sentence to a curious box and adding SIL explanation inside safety text left for Opus (added a non-safety reading note at top of Sec 03).
- 8-4 | L280 `Other makers describe the same two settings.`: `F_WD_Time` vendor manual quote with [5] suggested for L283 curious box.
- 8-4 | L289, L298-320 `In systems built on the Common Industrial Protocol` / `How old is too old?`: `DeviceNet` and CIP Safety internals (CRTL, production identifier, Safety Network Number, Safety Validator object, ping, Type 1/2 `Safety_Open`) suggested for a curious box.
- 8-4 | L333 `The connection between the FSoE master`: `master`/`slave` inside [10]-cited safety sentence (added non-safety naming note before L333).
- 8-4 | L350-353 `E-Stop by system:` / `Safeguard stop:`: `"asserts"` jargon inside [4]-cited PROFIsafe signal list.
- 8-4 | L359 `The status message from the robot`: 53-word [4]-cited safety status sentence (audit suggested splitting into three bullets).

## Summary
- Updated `robotics-5-4.html`, `robotics-8-2.html`, `robotics-8-3.html`, `robotics-8-4.html`, `robotics-8-5.html`, and `robotics-8-6.html` inside `<article>` only, with no shell commands or edits outside Ticket C files.
- In `5-4` and `8-4`, kept all safety sentences and citations byte-for-byte, added only non-safety reading/naming notes, and logged all safety-text items under `Safety: for Opus`.
- In `8-2`, `8-5`, and `8-6`, moved deep protocol/C++/`DTP`/jump-box internals intact (with citations) into `<details class="deeper">` boxes, fixed the `IEEE 802.1AS` dead popup in `8-6`, and split the >35-word Check-your-understanding sentence in `8-2`.
- Left `ODVA`, `0x`/hexadecimal (`8-2`, `8-3`), `SIL` (`8-4`), and `kBaud`/`DCOM`/`IANA`/`VDMA` (`8-5`) under `Needs a source` rather than adding unverified facts.
