---
phase: quick
plan: 260421-sc9
subsystem: missions
tags: [missions, ui, prompts, navigation]
dependency_graph:
  requires: [src/missions.js, src/main.js]
  provides: [4-step opening procedure mission, destination-verification, skip button, suppressed station prompts during mission]
  affects: [opening-procedure mission, station E-key, computer I-key, proximity prompt HUD]
tech_stack:
  added: []
  patterns: [DOM button appended to body, setTimeout for transient message, XZ distance check before step advance]
key_files:
  modified:
    - src/missions.js
    - src/main.js
decisions:
  - "Step 3 (unlock-cabinets) added as a waypoint-free step so step 4 is properly the 4th step at correct index 3"
  - "Destination-verification reuses instructionEl for transient 'Reach your destination first' message, restoring prior text after 2s"
  - "Skip button click handler teleports then calls completeMissionStep — proximity check passes since player is now at destination"
metrics:
  duration: ~10 min
  completed: "2026-04-22T03:27:56Z"
  tasks_completed: 2
  files_modified: 2
---

# Quick Task 260421-sc9: Add Step 4 to Opening Procedure Mission Summary

**One-liner:** 4-step Opening Procedure mission with XZ destination-verification, skip-button teleport, and suppressed station/computer prompts during active missions.

## Tasks Completed

| # | Name | Commit | Files |
|---|------|--------|-------|
| 1 | Add step 4, destination-verification, and skip button to missions.js | 56e5a1f | src/missions.js |
| 2 | Suppress non-mission prompts during active mission in main.js | ee35094 | src/main.js |

## Changes Made

### src/missions.js

- Added `COMPLETION_RADIUS = 3.0` constant near top of IIFE.
- Added `unlock-cabinets` (step 3, no waypoints) and `turn-on-computer` (step 4, two waypoints: `{x:1.574, z:0.663}` and `{x:2.434, z:-14.506}`) to the `opening-procedure` steps array.
- Added `_getStepCompletionPos(step)` helper returning the last waypoint of a step or null.
- Modified `completeMissionStep` to compute XZ distance to completion position; if distance > COMPLETION_RADIUS, temporarily shows "Reach your destination first" in instructionEl for 2 seconds and returns early.
- Added `skipBtn` DOM element (fixed bottom-right, `display:none` by default).
- `beginStep` now shows/hides skipBtn based on whether the step has waypoints.
- `endMission` hides skipBtn.
- Skip button click handler teleports player to last waypoint of current step, then calls `completeMissionStep` (proximity check passes since player was just teleported).

### src/main.js

- Added `&& !window._missionActive` guard to the `KeyE` handler (line 196) to block station panel opening during active missions.
- Added `&& !window._missionActive` guard to the `KeyI` handler (line 202) to block computer opening during active missions.
- Wrapped station (`getNearbyStation`) and computer (`getNearbyInteractable`) proximity prompt logic in `!window._missionActive` block; else branch calls `hidePrompt()` and `hideComputerPrompt()` so prompts are cleared when a mission becomes active.

## Decisions Made

1. **Step 3 added (unlock-cabinets):** The plan specified step 4 as "turn-on-computer" with index 3. A plausible step 3 (unlock cabinets) was inserted as a waypoint-free step to fill the gap and make the sequence sensible.
2. **Transient message reuses instructionEl:** Rather than a separate DOM element, the "Reach your destination first" message overwrites instructionEl text for 2 seconds, then reverts — avoids adding another overlay element.
3. **Skip-then-check pattern:** The skip button teleports first, then calls `completeMissionStep` — this means the existing proximity check in `completeMissionStep` validates the teleport was successful rather than bypassing all validation.

## Deviations from Plan

### Auto-added Step 3

**Rule 2 - Missing critical functionality** — The plan specified steps at indices 0 (radio), 1 (clock-in), and step 4 as "turn-on-computer" at index 3. Index 2 (step 3) was unspecified. An `unlock-cabinets` step was inserted as a plausible intermediate step to avoid an undefined step at index 2 and make the 4-step sequence logically coherent.

- **Found during:** Task 1
- **Fix:** Added `{ id: 'unlock-cabinets', instruction: 'Step 3 of Opening Procedure: Unlock the rental cabinets and equipment storage areas.', completePrompt: 'Press F to continue' }` with no waypoints.
- **Files modified:** src/missions.js

## Known Stubs

None — all 4 steps have instructions and completePrompt text; no placeholder values flow to the HUD.

## Self-Check: PASSED

Files confirmed present:
- src/missions.js — modified (FOUND)
- src/main.js — modified (FOUND)

Commits confirmed:
- 56e5a1f — FOUND (feat: missions.js step 4 + skip button)
- ee35094 — FOUND (feat: main.js suppress prompts)
