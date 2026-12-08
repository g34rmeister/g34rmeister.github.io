# Step 99, ticket S review (Opus, 2026-12-07)

Gemini proposed 9 files (`screens.json`); `photos.py check` passed 7. None installed.

| File | Lesson | Why not |
|---|---|---|
| GitkGui.png | 3-3 | caption words not on Commons; 3.3 never names gitk |
| Git clone.png | 3-4 | the terminal shows a person's email address and a password prompt with the password |
| Icub full body.JPG | 4-1 | 4.1 does not mention iCub |
| Valkyrie-robot-4.jpg | 4-2 | 4.2 does not mention Valkyrie |
| Arduino nano.jpg, Arduino Nano on table.jpg | 4-2 | 4.2 does not mention the Arduino Nano |
| Raspberry Pi 4 Model B - Top.jpg | 4-6 | 4.6 does not mention a Raspberry Pi; caption words not on Commons |
| Logitech spacemouse 3D-IMG 8437-black.jpg | 4-11 | a 1990s serial-port museum piece, not the device LeRobot supports; would mislead a buyer |
| Meta Quest 3 front View.jpg | 4-11 | named once in a list of plugins; a product shot adds nothing to the section |

Gemini's finding, kept for the next run: Commons screenshots of Gazebo, Meld and Git GUIs at 760 px or wider carry only GPL or Apache licences, so they fail the licence rule. `photos.py` now accepts `"kind": "screenshot"` (PNG or JPEG) for a later round.
