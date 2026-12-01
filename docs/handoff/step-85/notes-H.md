# Step 85 Notes: Ticket H (Lessons 6-6, 6-7, 6-9, 6-10, 7-1, 7-2, 7-4, 7-5, 7-6)

## Changes
- 6-6 | In ROS, coordinate frames are right-handed | (none) -> (Here yaw means the heading angle in the plane.) | robotics-6-6.html L236 (The angle theta is the heading angle in radians) and robotics-6-5.html L316 (heading (yaw angle psi))
- 6-6 | The d\theta / 2 term points each step | (none) -> (In these equations, k counts loop steps, so theta[k] is the current angle and x[k+1], y[k+1], and theta[k+1] are the next step's updated values.) | robotics-6-6.html L319-336, L354 (updating the pose every 20 milliseconds)
- 6-6 | A better method is midpoint integration | midpoint integration (second-order Runge-Kutta) -> midpoint integration (whose textbook name is noted in the curious box below) | robotics-6-6.html L348 (curious box already names second-order Runge-Kutta)
- 6-6 | Over time, the heading angle theta keeps accumulating | the standard atan2 function: -> the standard atan2 function (which returns the angle of a point, explained in 6.10 Kinematics of a 2-Link Arm): | glossary-data.js ("atan2") and robotics-6-10.html h1, section 06
- 6-6 | In practice, the gyroscope is combined with wheel odometry | (none) -> (Both filters are introduced in 6.8 Intro to Kalman Filters.) | robotics-6-8.html h1 and section 07
- 6-6 | ROS names the trade-off directly | Lesson 6.8. -> 6.8 Intro to Kalman Filters. (linked) | robotics-6-8.html h1
- 6-7 | As your robot gains new skills | (none) -> (Behavior trees are an alternative way to structure robot tasks, introduced in section 09.) | robotics-6-7.html L540, L552
- 6-7 | The listing below is the lesson's own implementation | An enum gives ... a switch statement to run only the active state -> An enum (a named list of mode labels) gives ... a switch statement (a multi-way branch matching the current state) to run only the active state | robotics-6-7.html L232 (operating mode), L360 (enum State), L415-449 (switch (state))
- 6-7 | For factory controllers, the international standard IEC 61131-3 | (none) -> (You do not need those first three PLC languages here; this section focuses on SFC.) | robotics-6-7.html L475-481
- 6-7 | Action Blocks and Qualifiers: Small labels | when to run. -> when to run (on a first read, you can skim the five letter codes below). | robotics-6-7.html L480
- 6-7 | For packaging machinery, the PackML state model | (none) -> (Here "starving it of product" simply means waiting for the previous machine on the line to send parts.) | robotics-6-7.html L483 and jargon-ch6-8.md L214
- 6-7 | Between those four primary states sit six transition states | (none) -> (Here "throws an exception" means raises an error.) | robotics-6-7.html L535 (returns an error or throws an exception) and glossary-data.js ("assertion")
- 6-7 | Adding a new behavior can mean editing transitions | Adding a new behavior -> (Here O(N^2) means the transition count grows roughly with the square of the number of states N—so 10 states can need up to 90 arrows.) Adding a new behavior | robotics-6-7.html L543 (grows quadratically, N(N-1))
- 6-7 | The tree below is the lesson's simplified sketch | (none) -> (Here RoundRobin tries one recovery action after another in turn.) | robotics-6-7.html L574 (cycles through... retrying navigation after each)
- 6-9 | This lesson connects the motion commands you already know | In lessons 1.6 and 2.3 you wrote -> In lessons 1.6 Robot Anatomy and Coordinate Frames and 2.3 Common Programming Languages you met | robotics-1-6.html h1 and section 10, robotics-2-3.html h1
- 6-9 | In joint interpolation (MoveJ), each joint moves | forward kinematics that map -> forward kinematics (6.10 Kinematics of a 2-Link Arm) that map | robotics-6-10.html h1 and section 02
- 6-9 | In linear interpolation (MoveL), the tool center point | Cartesian space. -> Cartesian space (3D X, Y, Z coordinates). | robotics-1-6.html L429 (x, y, z, the position of the TCP), L466 (Cartesian space)
- 6-9 | Corke's ctraj does the same job | (none) -> (Here a is tool acceleration in m/s^2 and v is tool speed in m/s; moveP keeps the tool speed constant for processes such as dispensing, covered in section 07.) | robotics-6-9.html L431 (Tool speed [m/s], Tool acceleration [m/s^2]) and L458 (movep, which keeps the tool speed constant)
- 6-9 | If a robot used a full rest-to-rest profile | Lesson 2.3 -> Lesson 2.3 Common Programming Languages (linked); blending (zones) -> blending (zone) | robotics-2-3.html h1 and assets/js/course-data.js L120 ("blending (zone)")
- 6-9 | In short, fine stops at the point | In ABB RAPID, -> In short, fine stops at the point, while a z-number (such as z0 or z50) sets how far from the point the robot starts to round the corner (see 1.6 Robot Anatomy and Coordinate Frames and 2.3 Common Programming Languages); you can skim the individual fields below on a first read. In ABB RAPID, | robotics-1-6.html L550 and robotics-2-3.html
- 6-9 | The MoveIt tutorial puts it plainly | (none) -> (Lesson 4.8 Moving an Arm with MoveIt 2 introduced MoveIt 2.) | robotics-4-8.html h1
- 6-9 | The difference comes down to what each command asks for | (none) -> (Lesson 6.10 Kinematics of a 2-Link Arm works through forward and inverse kinematics.) | robotics-6-10.html h1 and sections 02, 04
- 6-10 | So the reachable workspace (work envelope) | reachable workspace -> reachable workspace (work envelope) | assets/js/course-data.js L121 ("workspace (work envelope)")
- 6-10 | For this target, Solution A is the "elbow down" posture | "elbow up", matching -> "elbow up" (together, the two elbow-up / elbow-down choices), matching | assets/js/course-data.js L121 ("elbow-up / elbow-down")
- 6-10 | To build it, take the time rates of change | differentiate the FK equations with respect to time. -> take the time rates of change (differentiate with respect to time) of the FK equations. | robotics-6-10.html L446 (table of rates... tool speed into joint speeds)
- 6-10 | Next, check the determinant of J (written det J) | every direction. -> every direction (when det J hits zero, the robot is at a singularity and loses a direction of motion). | robotics-6-10.html L467-469 and glossary-data.js ("Jacobian")
- 6-10 | Each joint on an industrial arm adds a 3D rotation | (none) -> (These transforms extend the coordinate frames from 1.6 Robot Anatomy and Coordinate Frames into 3D.) | robotics-1-6.html h1 and section 08, robotics-6-10.html L495, L498
- 6-10 | Numerical IK has two main weaknesses | damped methods such as Levenberg–Marquardt. -> damped methods near singularities (named in the curious box below). (moved Levenberg–Marquardt sentence to the curious box) | robotics-6-10.html L507
- 7-1 | In plain words: Larger pixels hold more charge | (replaced reverted diff-H paragraph) -> Larger pixels hold more charge and have less noise, while packing smaller pixels onto a compact sensor gives higher resolution at the cost of lower contrast on fine black-and-white bars (spatial frequencies, explained next). | robotics-7-1.html L235, L241, L247, L253
- 7-1 | A sensor alone cannot form a sharp picture | onto a conjugate point on the sensor plane. -> to a matching point on the sensor plane. | robotics-7-1.html L322 (from each object point)
- 7-1 | For a fixed focal length lens, three formulas | (none) -> (Here arctan turns a ratio into an angle, and 2/3" below is the sensor format name for an 8.8 mm wide sensor.) | robotics-6-10.html L346 and robotics-7-1.html L328, L331
- 7-1 | Lens distortion follows predictable geometric patterns | (none) -> (Here "negative" and "positive" refer to whether magnification decreases or increases toward the edges, which makes straight outlines bow outward for barrel distortion or pull corners outward for pincushion distortion.) | glossary-data.js ("barrel distortion", "pincushion distortion") and robotics-7-1.html L340
- 7-1 | Standard iris markings follow from two links | each full stop increases -> each full stop (one standard step that cuts the aperture area in half) increases | robotics-7-1.html L356-361
- 7-1 | The f-number setting puts light throughput | higher f-number, such as ... reduces the diameter of blur circles -> higher f-number (making the lens opening smaller), such as ... shrinks how wide out-of-focus points spread on the sensor (reducing the diameter of blur circles) | robotics-7-1.html L322, L351, L357, L364, L384
- 7-2 | In 7.1 Industrial Cameras and Optics, you learned | pixel pitch -> pixel size | robotics-7-1.html section 02 ("Pixel size, resolution, and image detail")
- 7-2 | Uneven light across a scene also hurts software checks | (none) -> (7.3 Image Processing Basics covers thresholding.) | robotics-7-3.html h1 and section 03
- 7-2 | Darkfield lighting produces high contrast for surface flaws | edge detection and blob analysis can -> edge detection and blob analysis (covered in 7.3 Image Processing Basics) can | robotics-7-3.html h1 and sections 05-06
- 7-2 | This on-axis geometry creates brightfield illumination | flat reflective objects. -> flat reflective objects (where shiny flat areas bounce light straight back to look bright against dark marks). | robotics-7-2.html L307
- 7-2 | For very high-precision jobs, the beamsplitter sits inside | (none) -> (That puts the beamsplitter inside the lens assembly itself.) | robotics-7-2.html L316
- 7-2 | Using a beamsplitter comes with a cost | lowers overall dynamic range and washes out faint details -> lowers overall dynamic range (keeping black areas from looking truly black and washing out faint details) | robotics-7-2.html L322
- 7-4 | Structured light and stereo vision qualify | (none) -> (In plain words, geometry-based 3D sensors compute distance using a fixed spacing built into the sensor, rather than guessing from a single 2D photo.) | robotics-7-4.html L222, L225
- 7-4 | Disparity and depth are linked by simple geometry | (none) -> (Here f is measured in pixels, and baseline and depth use the same length unit so their units cancel out.) | robotics-7-4.html L416
- 7-4 | To build a depth map (a pixel-by-pixel distance image | To build a depth map, -> To build a depth map (a pixel-by-pixel distance image computed from those shifts), | robotics-7-4.html L230, L236, L245
- 7-4 | The C++ snippet below shows how to configure this search | (none) -> (In plain words, those calls tell PCL to fit a flat plane using RANSAC.) | robotics-7-4.html L291, L302-303
- 7-4 | PCL groups nearby points using Euclidean cluster extraction | (none) -> (That simply means starting at one point and spreading outward to touching neighbors, as the next sentence describes.) | robotics-7-4.html L314
- 7-4 | Vision guidance systems use 3D point clouds | (X, Y, Z, Roll, Pitch, Yaw) to the robot controller. -> (X, Y, Z, Roll, Pitch, Yaw) (three positions and three rotation angles, introduced in 1.6 Robot Anatomy and Coordinate Frames) to the robot controller. | glossary-data.js ("degree of freedom") and robotics-1-6.html h1, L419
- 7-4 | The final stage links directly to the calibration | kinematic concepts -> calibration and coordinate-frame concepts | robotics-2-8.html sections 04-06
- 7-5 | Compact industrial parts often lack room | (none) -> (On a first read, the key takeaway is that Data Matrix ECC 200 can still be read when partly scratched or damaged.) | glossary-data.js ("Data Matrix ECC 200") and robotics-7-5.html L387
- 7-6 | Image processing node: Subscribes to the raw image topic | serialized message buffers into ... OpenCV filters -> serialized message buffers (packed byte streams sent over a topic, shown in section 02) into ... Open Source Computer Vision Library (OpenCV) filters | robotics-7-6.html L237, L252, L309; robotics-2-8.html L264; robotics-7-3.html L222
- 7-6 | In plain words: On a first read, skim the matrix layouts | (replaced reverted diff-H paragraph) -> In CameraInfo, D lists how the lens bends light, and K maps 3D points to image pixels using focal length and optical center. Only K matters for the pinhole example below; R and P are for stereo and unwarped (rectified) images, and you can treat them as given. | robotics-7-6.html L266-280, robotics-7-1.html L340, and glossary-data.js ("camera matrix")

## Reverted
- 6-7 | For stopping in an emergency | on pin 2 (meaning the pin reads HIGH until the button is pressed, when it drops to LOW, as in the table and code below). -> (pin 2). | Rule 2: reworded and added words inside an emergency-stop sentence
- 7-1 | In plain words: Bigger pixels hold more electrical charge | inserted diff-H plain-words paragraph -> (removed and replaced) | Rule 1: added unsourced definition of crosstalk ("let signals leak into neighboring pixels") and changed "lower contrast" to "blur"
- 7-5 | When you pick a camera and lens for a gauging station | tolerance (allowed measurement margin)? -> tolerance? | Rule 1: "allowed measurement margin" is not in any lesson or glossary entry
- 7-6 | In plain words: On a first read, skim the matrix layouts | inserted diff-H plain-words paragraph -> (removed and replaced) | Rule 4: dropped qualifier "typically" on R ("leaves the alignment matrix R as an unchanged identity matrix") and left "identity matrix" unexplained

## Skipped (already fixed)
- 6-6 | L443 "non-systematic error" dead popup (already matched in prose via plural "non-systematic errors")
- 6-7 | L475 "IEC 61131-3 SFC" dead popup (already present verbatim in prose)
- 6-9 | L476 43-word sentence (already split into four sentences under 30 words)
- 6-10 | L504 "numerical inverse kinematics" dead popup (already present verbatim in prose)
- 7-1 | L331 (was L328) 65-word three-formula sentence (already split into three sentences)
- 7-2 | L338 "diffuse dome light" dead popup (already matched via plural "diffuse dome lights")
- 7-5 | L326 "barrel distortion" and "pincushion distortion" dead popups (already present verbatim at L326)
- 7-6 | L295 "discoverable transport plugins" and L298 "(race conditions)" (already explained inline as "timing mismatches (race conditions)" and by the following sentences on runtime plugin discovery)
- 6-7 (L480), 6-9 (L449, L455, L461), 6-10 (L501), 7-2 (L316), 7-4 (L294), 7-5 (L384, L387) | cited details kept in place so first-use `<sup>` citation order stays valid without touching References

## Needs a source
- 6-6 | In Borenstein and Feng's experiments | "order of magnitude" (no lesson or glossary defines it as a factor of ten, and sentence is cited [11])
- 7-1 | Resolution is tied to the size of each pixel | "crosstalk", "sensor formats", "signal-to-noise ratios", and "dynamic range" (not defined in Ch7 or glossary)
- 7-2 | Glancing illumination applies point-source light | "point-source" (not defined in lesson or glossary)
- 7-4 | Structured light and stereo vision qualify | "Structured light" (how structured light works is not explained in 2.8, Ch7, or glossary)
- 7-5 | When you pick a camera and lens for a gauging station | "tolerance" (part/gauging tolerance definition not in lessons or glossary)
- 7-5 | A robot cell scans identification marks | "manufacturing execution systems" (not defined in lessons or glossary)
- 7-5 | Data Matrix ECC 200 is the only Data Matrix version | "ECC", "Reed-Solomon", and "QR" expansion (not defined in lessons or glossary)
- 7-6 | Intrinsic camera matrix K: The 3x3 intrinsic camera matrix K | "focal lengths in pixels" conversion from mm (not in 7-6 or glossary)
- 7-6 | Camera hardware might send RGB, BGR, or Bayer data | "Bayer data" (not defined in Ch7 or glossary)

## Safety: for Opus
- 6-7 | For stopping in an emergency | "For stopping in an emergency, it has a normally high digital emergency stop push-button (pin 2)." — Ticket A's gloss of "normally high" inside this emergency-stop sentence was reverted under Rule 2; decide whether to add a non-safety lead-in or leave exact.

## Summary
- Checked all 35 hunks in `diff-H.txt` across `robotics-6-6.html`, `robotics-6-7.html`, `robotics-6-9.html`, `robotics-6-10.html`, `robotics-7-1.html`, `robotics-7-2.html`, `robotics-7-4.html`, `robotics-7-5.html`, and `robotics-7-6.html`.
- Kept 31 compliant hunks from `diff-H.txt` and reverted 4 rule-breaking hunks (6-7 L248 safety-sentence edit, 7-1 L243 unsourced crosstalk gloss, 7-5 L241 unsourced tolerance gloss, 7-6 L276 dropped qualifier "typically").
- Fixed remaining open audit entries in `jargon-ch6-8.md` that had course/glossary sources: atan2 and Runge-Kutta placement in 6-6; SFC cue, PackML starving, exception, O(N^2), RoundRobin in 6-7; moveP, blending (zone), zonedata lead-in in 6-9; workspace/elbow dead popups and Levenberg–Marquardt move in 6-10; plain-words pixels, conjugate point, arctan/2/3", negative/positive distortion, stopping down in 7-1; 3D geometry and flood fill in 7-4; ECC 200 takeaway in 7-5; OpenCV expansion and compliant CameraInfo plain-words box in 7-6.
- Kept cited sentences in place where moving them to `<details>` would reorder first-use `<sup>` citations, and preserved all `<pre>` code/output blocks byte-for-byte.
- Logged 9 unsourced terms under Needs a source and 1 safety-sentence item (6-7 L248) under Safety: for Opus in `docs/handoff/step-85/notes-H.md`.
