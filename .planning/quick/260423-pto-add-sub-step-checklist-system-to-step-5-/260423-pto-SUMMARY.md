---
phase: quick
plan: 260423-pto
subsystem: missions
tags: [missions, sub-steps, checklist, glow-spheres, opening-procedure]
dependency_graph:
  requires: []
  provides: [sub-step-checklist-system]
  affects: [src/missions.js, src/main.js]
tech_stack:
  added: []
  patterns: [dual-mode F-key handler, shared window array for cross-file glow mesh access]
key_files:
  modified:
    - src/missions.js
    - src/main.js
decisions:
  - Use dual-mode completeMissionStep (sub-step vs normal) gated on activeSubSteps !== null
  - Show skip prompt for sub-step steps even though they have no waypoints
  - _allSubStepsDone flag requires a second F press after all complete (prevents accidental advance)
metrics:
  duration: ~15 min
  completed_date: "2026-04-24T01:40:10Z"
  tasks: 2
  files: 2
---

# Quick Task 260423-pto Summary

**One-liner:** Sub-step checklist system for step 5 — 6 green glow spheres at individual task locations, F-key check-off, grab-valuable locked behind grab-key, all-done banner, X-skip completes all at once.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Add sub-step data, state, DOM, and helpers to missions.js | 832e600 | src/missions.js |
| 2 | Add sub-step glow pulse animation to main.js | 2a7bcbd | src/main.js |

## What Was Built

### src/missions.js

- **Step 5 data**: Replaced `waypoints` array with `subSteps` array of 6 entries, each with `id`, `label`, `glowPoint` (x/y/z), and optionally `requiresPrev: true` (grab-valuable).
- **State**: Added `activeSubSteps`, `_allSubStepsDone`, `subStepGlowMeshes`, and exposed `window._missionSubStepGlowMeshes`.
- **DOM**: Added `checklistEl` (`#mission-checklist`) fixed below instruction bar at `top:70px`.
- **Helpers**:
  - `renderChecklist()` — builds HTML with green checkmark (done), red X dimmed (locked), white circle (available), plus N/M count.
  - `_addSubStepGlow(sub)` — creates green (0x00ff88) sphere at sub.glowPoint, pushes to subStepGlowMeshes.
  - `_removeSubStepGlow(sub)` — finds mesh by position match (0.01 tolerance), removes + disposes.
  - `initSubSteps(step)` — deep-copies subSteps into activeSubSteps with `done:false`, adds glows for all non-requiresPrev entries, renders checklist, hides stepPromptEl.
  - `clearSubSteps()` — removes all glow meshes, clears array, nulls activeSubSteps, hides checklistEl.
- **beginStep**: Calls `initSubSteps` after `createGlowMeshes`; shows skip prompt for sub-step steps.
- **completeMissionStep**: Dual-mode — sub-step mode finds nearest incomplete unlocked sub-step within 3m, marks done, removes glow, unlocks next requiresPrev, re-renders checklist; second F press after all done advances; normal mode unchanged.
- **skipMissionStep**: Dual-mode — sub-step mode marks all done via `clearSubSteps()` and advances; normal mode unchanged.
- **endMission**: Calls `clearSubSteps()` as first line.

### src/main.js

- Added pulse block for `window._missionSubStepGlowMeshes` at `0.005` frequency (vs `0.003` for main step glows) — visually distinct green pulse.

## Deviations from Plan

### Auto-added: skip prompt visibility for sub-step steps

**Found during:** Task 1
**Issue:** Plan did not explicitly address skipPromptEl visibility for sub-step steps (which have no waypoints). The existing `beginStep` logic hides skipPromptEl when there are no waypoints, so X-skip would be invisible.
**Fix:** Added `else if (step.subSteps && step.subSteps.length)` branch to show skipPromptEl for sub-step steps.
**Files modified:** src/missions.js
**Commit:** 832e600

## Known Stubs

None.

## Self-Check: PASSED
