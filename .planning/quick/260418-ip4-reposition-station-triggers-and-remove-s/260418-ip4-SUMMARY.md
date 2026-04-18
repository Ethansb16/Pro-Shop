---
phase: quick
plan: 260418-ip4
subsystem: stations
tags: [stations, trigger-volumes, proximity-detection]
dependency_graph:
  requires: []
  provides: [8-repositioned-station-triggers]
  affects: [src/main.js via window.STATIONS and window.getNearbyStation]
tech_stack:
  added: []
  patterns: [Box3.containsPoint proximity detection]
key_files:
  modified: [src/stations.js]
  created: []
decisions:
  - "Removed scheduling-board and policy-board — no matching in-world fixtures at those locations"
  - "All 8 trigger boxes use player-walked coordinates ±1.5m X/Z, Y 0–3.0"
metrics:
  duration: ~5 min
  completed: 2026-04-18
---

# Quick 260418-ip4: Reposition Station Triggers and Remove Stale Entries Summary

**One-liner:** Removed scheduling-board and policy-board stations; repositioned all 8 remaining trigger Box3 volumes to player-walked real-world coordinates (±1.5m X/Z, Y 0–3.0).

## What Was Done

Edited `src/stations.js` to:

1. **Deleted** `scheduling-board` and `policy-board` entries from `window.STATIONS` (array reduced from 10 to 8).
2. **Replaced** all 8 remaining station trigger `Box3` min/max coordinates with values derived from actual player-walked positions in the GLB model:

| Station | Center (X, Z) | Min | Max |
|---|---|---|---|
| fusion-pos | (3.838, -15.181) | (2.338, 0, -16.681) | (5.338, 3.0, -13.681) |
| lock-cabinet | (5.671, 15.001) | (4.171, 0, 13.501) | (7.171, 3.0, 16.501) |
| payment-terminal | (4.058, -12.258) | (2.558, 0, -13.758) | (5.558, 3.0, -10.758) |
| opening-checklist | (2.873, -5.092) | (1.373, 0, -6.592) | (4.373, 3.0, -3.592) |
| midday-checklist | (2.840, -3.094) | (1.340, 0, -4.594) | (4.340, 3.0, -1.594) |
| closing-checklist | (2.750, -1.181) | (1.250, 0, -2.681) | (4.250, 3.0, 0.319) |
| equipment-shelves | (1.235, -6.658) | (-0.265, 0, -8.158) | (2.735, 3.0, -5.158) |
| lost-found | (9.099, 15.144) | (7.599, 0, 13.644) | (10.599, 3.0, 16.644) |

3. `getNearbyStation` function and `console.log` left unchanged (uses `.length` — no hardcoded count).

## Verification

```
IDs: ['fusion-pos','lock-cabinet','payment-terminal','opening-checklist',
      'midday-checklist','closing-checklist','equipment-shelves','lost-found']
PASS: 8 stations, removed entries gone, spot-check coords OK
```

## Commits

| Task | Name | Commit | Files |
|---|---|---|---|
| 1 | Remove 2 stations and reposition 8 trigger boxes | b939f69 | src/stations.js |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

- `src/stations.js` exists and contains exactly 8 station entries
- Commit b939f69 verified via `git log`
- No scheduling-board or policy-board entries present
- All 8 new coordinates present in file
