# Pro Shop Training Sim

## What This Is

A first-person 3D browser game that replicates the Cal Poly Rec Center Pro Shop. Staff walk through a virtual version of the real space, approach workstations and equipment, and press E to open a full-content info panel covering the relevant policy or procedure. The entire game runs locally — open `index.html` in a browser, no installation required.

## Core Value

Staff can learn every Pro Shop policy and procedure by exploring the actual space they work in, not by reading a document.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] First-person 3D environment built with Three.js, matching the real Pro Shop floor plan
- [ ] WASD + mouse look movement controls with pointer lock
- [ ] "Press E to interact" prompt appears when near an interactive object
- [ ] Info panel displays full procedure content (sourced from `proshop-guide (8).html`) when triggered
- [ ] Interactive station: Fusion POS computer — Login, setting up "Out" page, check out, check in, sales, reprinting receipts, inventory
- [ ] Interactive station: Rental equipment shelves — damaged equipment, hand wraps, racquetball/squash/wallyball courts, washer/dryer
- [ ] Interactive station: Lock & locker area — rental lock procedure, day-use lock cutting (own vs. someone else's), bolt cutter safety
- [ ] Interactive station: Fee/lost items area — late fees, pick-up fees, blocking checkout, abandoned items
- [ ] Interactive station: Payment terminal — credit/debit card procedure, found cash & security
- [ ] Interactive station: Opening checklist board
- [ ] Interactive station: Mid-day checklist board
- [ ] Interactive station: Closing checklist board
- [ ] Interactive station: Scheduling board — trade board rules, posting shifts, picking up/trading
- [ ] Interactive station: Policy & FAQ board — power outage protocol and other FAQs
- [ ] Runs entirely in a desktop browser from a local `index.html` file (Chrome, Firefox, Edge)

### Out of Scope

- Quizzes or assessments — pure exploration, no testing
- Progress tracking or completion state — stateless, no login required
- NPCs or character dialogue — content surfaces through objects only
- Multiplayer — single-user local experience
- Mobile / touchscreen support — desktop browser only
- Any server, backend, or network dependency — fully offline

## Context

- Content source: `proshop-guide (8).html` in the project root contains all staff guide content — this is the authoritative source for every info panel
- Layout source: User will provide a floor plan of the actual Pro Shop for the 3D environment to match
- Audience: New and existing Pro Shop staff at Cal Poly Rec Center who need to learn day-to-day operations
- The HTML guide already has a "Quiz Myself" section and shift tracker — these are out of scope for the game but confirm the depth of content available

## Constraints

- **Tech Stack**: HTML/JS/CSS + Three.js — no build toolchain required, must open directly as a file
- **Content Source**: All panel text must come from `proshop-guide (8).html` — no invented procedures
- **Layout**: Environment must reflect the real Pro Shop floor plan (to be provided by user before building)
- **Compatibility**: Must run in modern desktop browsers without plugins or extensions
- **Offline**: Zero network dependencies — fonts, assets, and content all bundled locally

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| First-person 3D over top-down 2D | More immersive — staff will recognize the real space they work in | — Pending |
| Three.js over native game engine | No install required, runs in any browser, no build pipeline needed | — Pending |
| No NPCs | Simpler to build; content surfaced directly through interactive objects is sufficient | — Pending |
| No quizzes | Game is discovery-focused — staff explore at their own pace | — Pending |
| Full guide content in panels (not summaries) | Staff need the complete procedure, not a simplified version | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-26 after initialization*
