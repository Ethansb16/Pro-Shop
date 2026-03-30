---
phase: 3
slug: stations-interaction
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-30
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser verification (browser-only project, no automated test runner) |
| **Config file** | none |
| **Quick run command** | Open `index.html` in Chrome, walk to any station and press E |
| **Full suite command** | Manual checklist: proximity prompt, panel open/close, scroll, all 10 stations, ESC, click-to-resume |
| **Estimated runtime** | ~10 minutes manual |

---

## Sampling Rate

- **After every task commit:** Open `index.html` in Chrome, verify no console errors, test changed behavior
- **After every plan wave:** Run full manual checklist below
- **Before `/gsd:verify-work`:** Full manual checklist must pass in Chrome and Firefox
- **Max feedback latency:** ~10 minutes

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 3-01-01 | 01 | 1 | STN-01..STN-10 | manual | Walk to each station — trigger Box3 visible in console log | ❌ W0 | ⬜ pending |
| 3-01-02 | 01 | 1 | MOV-04 | manual | Walk within 2m of station — "Press E to interact" HUD appears; walk away — disappears | ❌ W0 | ⬜ pending |
| 3-01-03 | 01 | 1 | CON-02 | manual | Press E at station — panel opens with correct section content (not placeholder) | ❌ W0 | ⬜ pending |
| 3-01-04 | 01 | 1 | CON-03, CON-04 | manual | Each of the 10 stations opens its unique section (verify tab IDs in panel title/content) | ❌ W0 | ⬜ pending |
| 3-01-05 | 01 | 1 | MOV-05 | manual | While panel open: mouse cursor visible, can scroll text, pointer lock is released | ❌ W0 | ⬜ pending |
| 3-01-06 | 01 | 1 | MOV-05 | manual | Press ESC while panel open — panel closes, "Click to resume" overlay appears | ❌ W0 | ⬜ pending |
| 3-01-07 | 01 | 1 | MOV-05 | manual | Click close button (×) in panel — same result as ESC close | ❌ W0 | ⬜ pending |
| 3-01-08 | 01 | 1 | MOV-05 | manual | After panel close: click canvas — pointer lock re-engages, WASD movement resumes | ❌ W0 | ⬜ pending |
| 3-01-09 | 01 | 1 | STN-01..STN-10 | manual | Walk to all 10 stations — each shows correct content section | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — no automated test framework needed. All verification is manual browser interaction.

*Existing infrastructure covers all phase requirements via manual browser checks.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Proximity HUD appears/disappears | MOV-04 | Requires player movement | Walk toward station within 2m — confirm "Press E" label appears. Walk away — confirm it disappears |
| Panel opens with correct content | CON-02 | Requires E keypress + visual inspection | Press E at each station. Confirm panel shows real guide text, not placeholder |
| Correct section per station | CON-03, CON-04 | Requires navigating to all 10 | Visit each station; verify tab title matches expected section (Fusion, Rentals, Locks, etc.) |
| Panel scroll works | MOV-05 | Requires mouse scroll input | While panel open, scroll mouse wheel — content scrolls. Click within panel — no pointer lock |
| ESC closes panel | MOV-05 | Requires keyboard + state check | Press ESC while panel open — panel disappears, overlay shows. ESC while exploring — no panel effect |
| Close button closes panel | MOV-05 | Requires clicking UI element | Click × button — same close behavior as ESC |
| Click-to-resume re-locks | MOV-05 | Requires pointer lock API | After panel close, click canvas — confirm mouse disappears (pointer locked), WASD works |
| No stuck states | MOV-04, MOV-05 | Edge case: rapid open/close | Open panel, close, immediately open another — no frozen state |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 300s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
