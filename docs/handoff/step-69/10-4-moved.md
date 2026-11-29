# Step 69: moved and reworded passages in robotics-10-4.html

01. Actions: asking for a long task | Added plain-first opener with warehouse/factory autonomous mobile robot example; expanded AMR, ROS 2, BT, and XML on first use; explained asynchronous and preemptible in plain words; added plain explanation after the CLI command; kept table and CLI code block byte-for-byte | [1], [2], [3]
01. Actions: asking for a long task | Moved synchronous service thread-blocking and preemption details into `<details class="deeper">` | [1]
02. Behavior trees: how Nav2 makes decisions | Renamed heading from "02. Behavior trees: architecture and node semantics"; added plain-first opener before FSMs and BehaviorTree.CPP V4; expanded Hz on first prose use; split long sentences across status codes, four node categories, and Blackboard | [4], [5], [6]
02. Behavior trees: how Nav2 makes decisions | Moved `O(N^2)` transition complexity and "spaghetti code" scaling detail into `<details class="deeper">` | [4], [5]
03. Walking through Nav2's default behavior tree | Renamed heading from "03. Concrete Nav2 Behavior Tree walkthrough"; added plain-first opener; expanded rad on first use; split walkthrough steps into shorter sentences; kept default XML behavior tree block byte-for-byte | [5], [6]
04. Lifecycle nodes: starting and stopping in order | Added plain-first opener before lifecycle terms; expanded OS on first use; split state bullets and lifecycle manager prose into shorter sentences; added plain explanation after CLI output; kept SVG diagram, CLI code block, and the bond/runaway-robots safety sentence word-for-word | [1]
04. Lifecycle nodes: starting and stopping in order | Moved REP 124 standard reference (expanded as ROS Enhancement Proposal 124) into `<details class="deeper">` | [1]
05. Where to go next | Added plain-first opener; split long sentences around Nav2's five architectural headings, DCO sign-off, and colcon tests | [7]
