# Step 76 research: unreachable refs re-checked (2026-11-29, Opus)

Source texts were fetched with `scripts/fetch_text.py` into the session scratchpad (not committed); the quotes below are copied from them. The checks are imported from `chk-<lesson>.json` in this folder.

## Resolvable
1. 1-1 ref 28 Gat, "On Three-Layer Architectures" (book chapter; registry key book:1-1:...).
   Author's copy: https://www.flownet.com/gat/papers/tla.pdf (gat.txt, gat-raw.txt via pdftotext -raw).
   - "The three-layer architecture consists of three components: a reactive feedback control mechanism, a reactive plan execution mechanism, and a mechanism for performing time-consuming deliberative computations."
   - "In ATLANTIS these layers are called the controller, the sequencer, and the deliberator."
   - "The controller consists of one or more threads of computation that implement one or more feedback control loops, tightly coupling sensors to actuators."
   - "The sequencer's job is to select which primitive Behavior (i.e. which transfer function) the controller should use at a given time"
   - "The deliberator is the locus of time-consuming computations. Usually this means such things as planning and other exponential search-based algorithms"
   - "because planning is time-consuming, the world may change during the planning process in a way that invalidates the resulting plan."
   - "extracting information from the world-as-its-own-model requires using sensors, which are unreliable and subject to occlusions."
   Header: "(Appears in Artificial Intelligence and Mobile Robots, David Kortenkamp, R. Peter Bonnasso, and Robin Murphy, eds., AAAI Press.)"
   -> verified; add "Author's copy" link to the References entry.

2. 1-7 ref 5 ISO/TC 299 project page for ISO 10218-2 (committee.iso.org; archived copy isoc.txt does NOT carry the lifecycle list).
   The claim is the scope of ISO 10218-2:2025 on iso.org/standard/73934.html (archived 2025 copy, iso10218-2.txt):
   - "It addresses the integration, commissioning, operation, maintenance, and decommissioning of robots within industrial settings"
   - abstract: "— the design, integration, commissioning, operation, maintenance, decommissioning and disposal;"
   - title "ISO 10218-2:2025 Robotics — Safety requirements — Part 2: Industrial robot applications and robot cells"
   -> fixed: cite the standard's page (iso.org/standard/73934.html), checked via web.archive.org copy (iso.org itself is behind a bot check).

3. 2-2 ref 9 ABB Palletizing PowerPac operating manual 3HAC042340-001. Old library.e.abb.com URL is dead.
   Stable ABB Library link (same pattern as SafeMove in step 74):
   https://search.abb.com/library/Download.aspx?DocumentID=3HAC042340-001&LanguageCode=en&DocumentPartId=&Action=Launch
   -> PDF, 400 pages, "3HAC042340-001 Revision: V", (c) 2012-2026 (abbpal-full.txt).
   - "PzPP allows you to make the configuration and simulation for a palletizing application and process."
   - "The Palletizing PowerPac (PzPP) is a RobotStudio solution for offline programming and simulation of Palletizing application."
   - "The way the products are packed is solved by using optimal layer layouts, and a variety of layouts to build stability in the complete stack."
   - "Further common practice to stabilize the stack and protect the products is to use slip sheets between the layers."
   - 'End-of-line' does not appear: the 2-2 table row label "End-of-line palletizing" is the lesson's category -> narrow to "Palletizing" or keep with note.
   -> fixed (new link, Revision V).

4. 6-1 ref 2 ATmega328P (microchip.com refuses automated clients). Same datasheet, Atmel-42735B-ATmega328/P_Datasheet_Complete-11/2016,
   from SparkFun's mirror https://cdn.sparkfun.com/assets/c/a/8/e/4/Atmel-42735-8-bit-AVR-Microcontroller-ATmega328-328P_Datasheet.pdf (atmega2.txt):
   - "The ATmega328/P provides the following features: 32Kbytes of In-System Programmable Flash with Read-While-Write capabilities, 1Kbytes EEPROM, 2Kbytes SRAM, 23 general purpose I/O lines"
   - "By combining an 8-bit RISC CPU with In-System Self-Programmable Flash on a monolithic chip, the Atmel ATmega328/P is a powerful microcontroller"
   -> verified (keep the Microchip link; note the mirror).

5. 6-8 ref 3 Kalman 1960 (DOI/ASME paywall). John Lukesh's 2002 transcription of the March 1960 paper
   (the copy UNC hosted with ASME permission), at https://www.cs.yale.edu/homes/yry/readings/general/Kalman1960.pdf (kalman5.txt):
   - "Transactions of the ASME–Journal of Basic Engineering, 82 (Series D): 35-45. Copyright © 1960 by ASME"
   - "re-examined using the Bode-Shannon representation of random processes and the “state transition” method of analysis of dynamic systems."
   - "The formulation and methods of solution of the problem apply without modification to stationary and nonstationary statistics"
   - "integral equation in the practically important special case of stationary statistics and rational spectra." (two-column text interleaved; phrase intact in its column)
   - "(1) The optimal filter is specified by its impulse response." "(2) Numerical determination of the optimal impulse response is often quite involved and poorly suited to machine computation."
   - "In his pioneering work, Wiener [1] showed that problems (i) and (ii) lead to the so-called Wiener-Hopf integral equation"
   -> verified for the Kalman/Wiener sentences; "classic tool for sensor fusion in robotics" is not in a 1960 paper (check what else that sentence cites).

## Tried, not resolved
- Harel 1987: Weizmann scan has no text layer (needs OCR; no tesseract here); Edinburgh copy gone (410).
- R.U.R.: Project Gutenberg down for maintenance (retry: https://www.gutenberg.org/cache/epub/59112/pg59112.txt).
- Borenstein 1997: DTIC copy https://apps.dtic.mil/sti/tr/pdf/ADA422844.pdf (site under maintenance, retry); deepblue behind a bot check.
- OECD 2018 brief, ISO 8373 OBP, iso.org: Cloudflare. UOW: 403. ROS diamondback API (Wayback anonymous-access block).
