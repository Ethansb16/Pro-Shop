---
phase: quick
plan: 260423-mv6
subsystem: missions
tags: [mission, opening-procedure, waypoints]
dependency_graph:
  requires: []
  provides: [opening-procedure-step-5]
  affects: [src/missions.js]
tech_stack:
  added: []
  patterns: [mission-step-array-append]
key_files:
  created: []
  modified:
    - src/missions.js
decisions:
  - Appended step 5 after existing step 4 with trailing comma; kept 8-space indent consistent with prior steps
metrics:
  duration: ~3 min
  completed_date: "2026-04-23"
---

# Quick Task 260423-mv6: Add Step 5 to Opening Procedure Mission Summary

**One-liner:** Added step 5 (collect-ipads-towels) with 9 waypoints to the Opening Procedure mission covering iPad/lost-and-found collection and towel restocking.

## What Was Done

Extended `MISSIONS['opening-procedure'].steps` in `src/missions.js` by appending a new step object after the existing `turn-on-computer` step (step 4). The new step guides staff through collecting fitness class iPads, lost and found items, refilling hand towels, and emptying the dirty towel bin at the front desk.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add step 5 to Opening Procedure mission | 9e7faea | src/missions.js |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- src/missions.js: modified (step 5 appended)
- Commit 9e7faea: confirmed present
- Verification: `has_step5=true total_steps=5`
