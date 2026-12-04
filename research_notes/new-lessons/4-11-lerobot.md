## L1
L1 | https://arxiv.org/abs/2404.19456 | primary | Imitation Learning, behavior cloning, teacher demonstrations | April 2024
L1 | https://huggingface.co/docs/lerobot/il_robots | primary | Imitation Learning, lerobot-record, lerobot-train | date not shown
L1 | https://rail.eecs.berkeley.edu/deeprlcourse/ | secondary | Imitation Learning, Behavior Cloning, DAgger | date not shown
L1 | https://doi.org/10.1016/j.robot.2008.10.024 | primary | robot learning from demonstration, Argall, Robotics and Autonomous Systems | 2009

## L2
L2 | https://github.com/huggingface/lerobot | primary | PyTorch, Apache-2.0, Hugging Face, 2024 | 2024
L2 | https://huggingface.co/docs/lerobot/index | primary | LeRobot, PyTorch, LeRobotDataset, policies | date not shown
L2 | https://huggingface.co/blog/lerobot-release-v040 | primary | LeRobot v0.4.0, lerobot-edit-dataset, Hugging Face | October 2025
L2 | https://huggingface.co/blog/lerobot/lerobot-release-v070 | primary | LeRobot v0.7.0, lerobot-policy-server, Physical AI | November 2026

## L3
L3 | https://huggingface.co/docs/lerobot/lerobot_dataset | primary | LeRobotDataset, Parquet, MP4, StreamingLeRobotDataset | date not shown
L3 | https://huggingface.co/lerobot?type=dataset | primary | lerobot, LeRobotDataset, dataset | date not shown
L3 | https://huggingface.co/blog/lerobot-community-datasets | primary | LeRobot Community Datasets, ImageNet, Hugging Face Hub | May 2025

## L4
L4 | https://huggingface.co/docs/lerobot/policies | primary | PreTrainedPolicy, ACT, SmolVLA, openpi | date not shown
L4 | https://huggingface.co/docs/lerobot/act | primary | ACT, Action Chunking, lerobot-train | date not shown
L4 | https://arxiv.org/abs/2304.13705 | primary | ALOHA, Action Chunking, Zhao, Fine-Grained Bimanual | April 23, 2023
L4 | https://huggingface.co/docs/lerobot/diffusion | primary | Diffusion, lerobot, policy | date not shown
L4 | https://arxiv.org/abs/2303.04137 | primary | Diffusion Policy, Chi, Visuomotor, Langevin | March 7, 2023
L4 | https://huggingface.co/docs/lerobot/pi0 | primary | pi0, Physical Intelligence, flow | date not shown
L4 | https://arxiv.org/abs/2410.24164 | primary | Physical Intelligence, Flow Model, PaliGemma, 50 Hz | October 31, 2024
L4 | https://huggingface.co/docs/lerobot/smolvla | primary | SmolVLA, 450M, smolvla_base | date not shown
L4 | https://arxiv.org/abs/2506.01844 | primary | SmolVLA, Shukor, asynchronous inference, single GPU | June 2, 2025

## L5
L5 | https://github.com/TheRobotStudio/SO-ARM100 | primary | SO-100, SO-101, STS3215, $123, $232 | date not shown
L5 | https://huggingface.co/docs/lerobot/so101 | primary | SO-101, Feetech, so101_follower, so101_leader | date not shown
L5 | https://github.com/jess-moss/koch-v1-1 | primary | Koch v1.1, Dynamixel, XL330, leader | date not shown
L5 | https://huggingface.co/docs/lerobot/koch | primary | koch_follower, koch_leader, Dynamixel, Koch | date not shown

## L6
L6 | https://huggingface.co/docs/lerobot/il_robots | primary | lerobot-record, lerobot-train, policy.path, episodes | date not shown
L6 | https://huggingface.co/docs/lerobot/so101 | primary | lerobot-calibrate, so101_follower, so101_leader, STS3215 | date not shown
L6 | https://huggingface.co/docs/lerobot/koch | primary | lerobot-calibrate, koch_follower, koch_leader, Dynamixel | date not shown
L6 | https://huggingface.co/docs/lerobot/installation | primary | pip install lerobot, conda, python=3.12, feetech | date not shown

## L7
L7 | https://huggingface.co/docs/lerobot/il_robots | primary | 50, lighting, lerobot-record, camera | date not shown
L7 | https://arxiv.org/abs/2304.13705 | primary | 10 minutes, 80-90%, demonstrations, ALOHA | April 23, 2023
L7 | https://arxiv.org/abs/1011.0686 | primary | DAgger, sequential prediction, i.i.d., imitation learning | November 2010
L7 | https://www.iso.org/standard/73933.html | primary | ISO 10218-1:2025, safety requirements, industrial robots | February 2025
L7 | https://www.iso.org/standard/73934.html | primary | ISO 10218-2:2025, robot applications, robot cells | February 2025
L7 | https://webstore.iec.ch/publication/88219 | primary | ISO/IEC TR 5469, Artificial intelligence, Functional safety | January 2024
L7 | https://arxiv.org/abs/2407.02231 | primary | ISO 10218, IEC 61508, Deep Reinforcement Learning, Cobots | July 2, 2024

## L8
L8 | https://huggingface.co/docs/lerobot/third_party_robots | primary | lerobot_robot_, lerobot-robot-rosetta, ROS 2, Zenoh | date not shown
L8 | https://github.com/huggingface/lerobot/issues/4368 | primary | RFC: ROS 2 integration strategy, rosbag2, JointState | August 7, 2026

## Could not find
L8 | Only one official documentation page (`third_party_robots`) mentions ROS 2 via third-party plugins (`lerobot-robot-rosetta`, `lerobot_robot_ros2_zenoh`); the second link is an open repository RFC (`#4368`) rather than finalized documentation.

## Conflicts
L5 | `https://github.com/TheRobotStudio/SO-ARM100` lists SO-100/SO-101 hardware at ~$121-$123 USD (~128 EUR) per arm and ~$232-$244 USD (~244 EUR) per leader-follower pair, whereas `https://huggingface.co/docs/lerobot/so101` / regional sourcing notes cite ~114 EUR per arm excluding filament.
L7 | `https://huggingface.co/docs/lerobot/il_robots` starts with 50 episodes (`--dataset.num_episodes=50`), whereas `https://arxiv.org/abs/2304.13705` reports ~10 minutes of demonstrations per task (exact episode count varies by task and scene variation).
