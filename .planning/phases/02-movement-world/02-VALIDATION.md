---
phase: 2
slug: movement-world
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-26
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser verification (browser-only project, no automated test runner) |
| **Config file** | none |
| **Quick run command** | Open `index.html` in Chrome, walk around with WASD |
| **Full suite command** | Manual checklist: WASD, mouse-look, collision, ESC, door opening |
| **Estimated runtime** | ~5 minutes manual |

---

## Sampling Rate

- **After every task commit:** Open `index.html` in Chrome, verify no console errors, test changed behavior
- **After every plan wave:** Run full manual checklist below
- **Before `/gsd:verify-work`:** Full manual checklist must pass in Chrome and Firefox
- **Max feedback latency:** ~5 minutes

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 2-01-01 | 01 | 1 | ENV-01, ENV-02 | manual | Open index.html — room geometry visible, two rooms present | ❌ W0 | ⬜ pending |
| 2-01-02 | 01 | 1 | MOV-01, MOV-02 | manual | WASD moves player, mouse rotates view, pointer lock engages on click | ❌ W0 | ⬜ pending |
| 2-01-03 | 01 | 1 | MOV-03 | manual | Walk into wall — player stops. Walk through door gap — player passes through | ❌ W0 | ⬜ pending |
| 2-01-04 | 01 | 1 | ENV-03, ENV-04 | manual | Walk from main room through door opening to back room — no teleporting | ❌ W0 | ⬜ pending |
| 2-01-05 | 01 | 1 | MOV-01 | manual | Press ESC — pointer lock releases. Click canvas — re-engages. No stuck state | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — no automated test framework needed. All verification is manual browser interaction.

*Existing infrastructure covers all phase requirements via manual browser checks.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Room geometry visible and recognizable | ENV-01, ENV-02 | Requires visual inspection | Open index.html, confirm two rooms with furniture visible from default spawn point |
| WASD movement works | MOV-01 | Requires keyboard input | Click canvas to lock pointer, press W/A/S/D, confirm movement in expected direction |
| Mouse-look works | MOV-02 | Requires mouse input | After pointer lock, move mouse — confirm camera rotates smoothly |
| Pointer lock on click / ESC to release | MOV-01 | Requires pointer lock API | Click canvas → pointer disappears (locked). Press ESC → pointer returns. Click again → re-locks |
| No stuck states | MOV-01 | Edge case: rapid lock/unlock | Press ESC and click rapidly 5 times — confirm no frozen state |
| Collision stops movement at walls | MOV-03 | Requires walking into surfaces | Walk toward wall — player should stop at surface, not pass through |
| Door opening walkable | ENV-03 | Requires navigation | Walk from main room toward back room door gap — confirm player passes through |
| Back room accessible | ENV-03, ENV-04 | Requires navigation | Walk into back room, confirm equipment shelves / washer-dryer / lost-found visible |
| No clipping through fixtures | MOV-03 | Requires navigation | Walk into front counter, lock cabinet — confirm player cannot pass through |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 300s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
