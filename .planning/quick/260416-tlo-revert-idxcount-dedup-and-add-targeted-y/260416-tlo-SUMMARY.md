---
phase: quick
plan: 260416-tlo
subsystem: world-rendering
tags: [dedup, counter-top, patch, world.js]
dependency_graph:
  requires: []
  provides: [reverted-dedup, counter-top-y2642-patches]
  affects: [src/world.js]
tech_stack:
  added: []
  patterns: [manual-patch-plane, bbox-only-dedup]
key_files:
  modified: [src/world.js]
decisions:
  - "Reverted idxCount discriminator from checkDuplicate — bbox+material dedup is sufficient; idxCount had unintended side-effects"
  - "Manual addPlane patches are surgical: only restore the two specific missing counter-top faces without touching dedup logic"
metrics:
  duration: ~5 min
  completed: "2026-04-17T04:21:03Z"
  tasks: 1
  files: 1
---

# Quick Task 260416-tlo: Revert idxCount Dedup and Add Targeted Y=2.642 Counter-Top Patches Summary

**One-liner:** Reverted bbox-only dedup in checkDuplicate (removed idxCount discriminator added in 260416-t98) and added two surgical addPlane('y', 2.642) patches to restore the counter-top faces near (10.57, 2.72, -38.11).

## What Was Done

Edited `src/world.js` with four targeted changes:

1. Removed `idxCount` parameter from `checkDuplicate` function signature (line ~110)
2. Deleted the `if (idxCount !== r.idxCount) continue;` guard from the inner dedup loop (line ~119)
3. Removed `idxCount: idxCount` from the `renderedBoxes.push()` object literal (line ~128)
4. Removed `idxAcc.count` argument from the `checkDuplicate` call site (line ~234)
5. Added two `addPlane('y', 2.642, ...)` calls after the existing cabinet patch lines — one wide pane (8.638–10.378 in X, -38.419 to -37.945 in Z) and one narrow strip (10.378–10.672 in X, -48.631 to -37.945 in Z)

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | 54da7d0 | fix(260416-tlo): revert idxCount dedup and add Y=2.642 counter-top patches |

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- `grep -c "idxCount" src/world.js` returns 0 (grep exits 1 for no matches)
- `grep -c "addPlane.'y', 2.642" src/world.js` returns 2
- Visual confirmation (open index.html, navigate to ~(10.57, 2.72, -38.11)) required by user

## Known Stubs

None.

## Self-Check: PASSED

- `src/world.js` modified and staged: confirmed
- Commit 54da7d0 exists: confirmed
- `idxCount` occurrence count: 0
- `addPlane('y', 2.642, ...)` count: 2
