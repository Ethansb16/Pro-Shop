---
phase: 1
slug: scaffold
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-26
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser verification (no automated test runner — this is a browser-only project with no build pipeline) |
| **Config file** | none |
| **Quick run command** | Open `index.html` in Chrome, check DevTools console for errors |
| **Full suite command** | Open in Chrome, Firefox, Edge — verify Network tab shows no CDN requests |
| **Estimated runtime** | ~2 minutes manual |

---

## Sampling Rate

- **After every task commit:** Open `index.html` in Chrome, verify no console errors
- **After every plan wave:** Open in all three browsers, run full manual checklist
- **Before `/gsd:verify-work`:** Full manual suite must pass
- **Max feedback latency:** ~2 minutes

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 1 | DEL-02 | manual | Open index.html, DevTools Network tab, confirm no CDN requests | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 1 | DEL-01 | manual | Open index.html in Chrome/Firefox/Edge — confirm Three.js canvas renders | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 1 | CON-01 | manual | Open DevTools console, run `window.__GUIDE_CONTENT__` — confirm non-empty string | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 1 | CON-01 | manual | Run `node scripts/extract-guide.js` — confirm 10 station keys present in output | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None — no automated test framework needed. This phase is a browser scaffold with manual verification only.
- `scripts/extract-guide.js` — Node.js build script created as part of CON-01 task; serves as the "test" for guide extraction

*Existing infrastructure covers all phase requirements via manual browser checks.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Three.js canvas renders in Chrome with no errors | DEL-01 | Browser rendering cannot be automated without a test harness (Playwright etc.) which violates no-install constraint | Open `index.html` in Chrome, confirm canvas visible, DevTools console clean |
| No CDN requests at runtime | DEL-02 | Requires Network tab inspection | Open in Chrome with internet disabled (or throttled), confirm no failed requests |
| Guide content available as JS string | CON-01 | Requires runtime JS inspection | Open DevTools console, type `typeof window.__GUIDE_CONTENT__` — expect `"string"` |
| DOMParser returns non-empty fragments for all 10 stations | CON-01 | Requires runtime JS execution | Run test snippet in console verifying each of the 10 tab IDs parses non-empty |
| Window resize / HiDPI handled | DEL-01 | Requires physical resize action | Resize browser window, confirm canvas fills and is not blurry |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
