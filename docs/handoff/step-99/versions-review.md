# Step 99, ticket V review (Opus, 2026-12-07)

`version-claims.json`: 383 sentences with a release, version, edition or dated figure, pulled from every lesson by script. Gemini (`versions.json`): 239 not time-sensitive, 134 current, 8 outdated, 2 unsure. Opus re-fetched every "outdated" source. The 134 "current" verdicts were not re-checked.

## Confirmed: worth a change (Gerald decides)
| Lesson | Claim | Now | Source |
|---|---|---|---|
| 5-5 (table, line ~325) | Gemini Robotics: "first model March 2025, version 1.5 (and ER 1.5) September 2025" | Gemini Robotics 2, "our most advanced vision-language-action model (VLA)", post dated July 30, 2026 | deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots |

## Confirmed newer, but no change suggested
- 8-3 and 11-4 pin `pymodbus==3.16.1`; PyPI's latest is 3.16.3 (uploaded 2026-12-04). The pin is deliberate: the labs were run with 3.16.1. Change it only with a re-run.
- 4-6 "Ubuntu 26.04 ships Python 3.14.3": packages.ubuntu.com now lists 3.14.4-1ubuntu0.2 for resolute (security and updates). Still true of the release itself.

## Rejected (Gemini was wrong or the source is gone)
- 4-8 MoveIt "2.15.2" in Lyrical: the changelog has 2.15.3, but `ros/rosdistro` `lyrical/distribution.yaml` still releases `2.15.2-1`. The lesson is right.
- 1-3 cobot share: Gemini's "66,000 units, 11%" quote is not on its URL (it now redirects to the IFR Global Robotics Award 2027 page). Step 83 found no newer cobot figure either.
- 5-5 "no UR or FANUC LLM assistant as of October 2026": Gemini's FANUC press-release URL returns 404, and the sentence is dated.
- 11-1 "The current PolyScope 5 release is 5.24": UR's PolyScope 5 product page (the cited source) still says "PolyScope version 5.24 is available to download". Gemini cites a 5.26.3 release note that could not be opened (script-rendered page). Re-check later.

## Unsure (Gemini)
- 5-x IFR application split for 2024/2025: only in the paid World Robotics tables.
- 5-5 LLM error rates on vendor robot languages: no benchmark found.

## Applied (Gerald: "update to latest", 2026-12-07)
- 5-5: the Gemini Robotics row adds "version 2 July 2026" (new ref 15, the DeepMind post; `checks-5-5.json`).
- 4-6: "Ubuntu 26.04 shipped with Python 3.14.3.[2] Its updates now install Python 3.14.4.[3]" (new ref 3, packages.ubuntu.com; `checks-4-6.json`).
- 8-3 and 11-4: `pymodbus==3.16.3`. The 8.3 lab (`fake_ur_server.py`, `client.py` and the exception example, copied from the page) was run in a fresh venv with 3.16.3 on Python 3.14.4: both outputs match the page character for character. 3.16.1 and 3.16.3 both print v4 deprecation warnings for `ModbusDeviceContext` and `ModbusServerContext` when the server starts; the page does not mention them (unchanged, pre-existing).
- Not changed: 11-1 PolyScope 5.24 (Gemini's 5.26 release-note URL is a 404; UR's product page still says 5.24), 4-8 MoveIt 2.15.2 (still the Lyrical release), 5-5 Isaac GR00T N1.7 (still the newest GitHub release, 2026-04-18). **Step 100 correction:** PolyScope 5.26 LTS is out (release notes, 5.26.3 on 27 Oct 2026); 11-1 fixed, see step-100/versions-recheck.md.
