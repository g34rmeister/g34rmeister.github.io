# Step 69 / T-73a: moved and reworded passages in robotics-6-3.html

01. How encoders track a robot's motion | Reworded heading; added plain-first opener with mobile robot example; split long sentences around open-loop configuration and closed-loop feedback | [1], [2]
02. Two kinds of encoders: incremental and absolute | Reworded heading; added plain-first opener; split semicolon in Incremental bullet; expanded SSI, BiSS, and PWM on first use; kept single-turn vs multi-turn in main text | [1], [3], [4], [5], [6]
02. Two kinds of encoders: incremental and absolute | Moved SSI standard word lengths (13-bit single-turn, 25-bit multi-turn) and optical Gray code details into `<details class="deeper">` | [6], [7]
03. Telling direction and resolution with quadrature | Reworded heading; added plain-first opener; split long sentences in Forward/Reverse, X1/X2/X4, and datasheet terminology paragraphs; expanded LPR on first use | [2], [3], [4], [5], [8]
03. Telling direction and resolution with quadrature | Moved X4 binary state cycle (00 -> 10 -> 11 -> 01 -> 00) and uneven-edge speed jitter detail into `<details class="deeper">` | [3], [5]
04. Try it yourself: quadrature encoder simulator | Reworded heading; added plain-first opener before the encoder widget | (none)
05. How encoders sense movement | Reworded heading; added plain-first opener; expanded LED on first use; split long sentences inside the comparison table cells | [9], [10]
06. Turning encoder counts into distance and speed | Reworded heading; added plain-first opener explaining raw ticks; split long intro sentences before the three math callouts | (none)
07. Reading fast encoders with microcontroller interrupts | Reworded heading; added plain-first opener; expanded RPM and DC on first use; split polling and ISR sentences around the unchanged code block; kept Uno pin 2/3 limit in main text | [11]
07. Reading fast encoders with microcontroller interrupts | Moved assembly ISR, Uno R3 ATmega328P register-level pin-change interrupt, 16-entry X4 state table, hardware quadrature counter, and ESP32 16-bit pulse counter into `<details class="deeper">` | [8], [12], [13], [14], [15]
08. Why industrial robot arms need absolute encoders | Reworded heading; added plain-first opener before exact US Digital quote and six-axis arm safety wording; split BiSS and EnDat sentences | [1], [6], [16]
09. Three common encoder problems and how to avoid them | Reworded heading; added plain-first opener; split long sentences in Gearbox Backlash, Processor Interrupt Saturation, and EMI bullets | [6], [11], [17], [18]
