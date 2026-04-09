# Roadmap: Pro Shop Training Sim

## Overview

Four phases driven by hard technical dependencies. Phase 1 locks in the two architectural decisions that invalidate all later work if wrong: how Three.js loads (vendored, import map) and how guide content is delivered (inlined JS, no fetch). Phase 2 gives the player a body — WASD, mouse-look, collision — inside a recognizable Pro Shop floor plan. Phase 3 wires all ten interactive stations to real guide content and completes the full interaction loop. Phase 4 adds the polish that makes the experience feel professional: loading screen, proximity highlighting, and cross-browser validation.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Scaffold** - Vendor Three.js locally, inline guide content as JS, confirm everything works from file:// before writing any game logic
- [ ] **Phase 2: Movement & World** - Player walks inside a recognizable Pro Shop layout with WASD + mouse-look, cannot clip through walls, pointer lock lifecycle correct
- [x] **Phase 3: Stations & Interaction** - All ten interactive stations placed and wired to real guide content; full E-to-open, ESC-to-close loop works (completed 2026-04-09)
- [ ] **Phase 4: Polish & Validation** - Loading screen, proximity highlights, cross-browser testing; experience is ready for staff use

## Phase Details

### Phase 1: Scaffold
**Goal**: The technical foundation is proven on file:// before any game logic is written
**Depends on**: Nothing (first phase)
**Requirements**: DEL-01, DEL-02, CON-01
**Success Criteria** (what must be TRUE):
  1. Opening index.html in Chrome, Firefox, and Edge with no server shows a running Three.js canvas (even if just a black screen) — no console errors about failed imports or CORS
  2. The vendored Three.js files load via import map with no CDN requests (verifiable in DevTools Network tab with internet disabled)
  3. The guide content from proshop-guide (8).html is embedded as a JS string and DOMParser can return a non-empty HTML fragment for each of the ten station sections
  4. Window resize and HiDPI pixel ratio are handled — no blurry or distorted canvas on resize
**Plans**: 1 plan
Plans:
- [x] 01-01-PLAN.md — Build scripts, vendor bundle, guide embedding, index.html with Three.js canvas + resize + content verification
**UI hint**: yes

### Phase 2: Movement & World
**Goal**: The player inhabits a recognizable, correctly-scaled Pro Shop and can walk around without clipping
**Depends on**: Phase 1
**Requirements**: ENV-01, ENV-02, ENV-03, ENV-04, MOV-01, MOV-02, MOV-03
**Success Criteria** (what must be TRUE):
  1. Player can walk through the main room and back room using WASD and look around freely with mouse — pointer lock engages on canvas click
  2. The room geometry is recognizable as the Pro Shop layout: front counter, glass display case, staff desk, lock cabinet, policy boards in main room; equipment shelves, washer/dryer, lost & found area in back room
  3. A walkable door opening connects the two rooms — player can move between them without jumping or teleporting
  4. Player cannot walk through any wall, counter, or major fixture — collisions stop movement at the surface
  5. ESC releases pointer lock; clicking the canvas re-engages it — no stuck states, no console errors
**Plans**: 1 plan
Plans:
- [ ] 02-01-PLAN.md — World geometry, WASD movement, pointer lock, AABB collision
**UI hint**: yes

### Phase 3: Stations & Interaction
**Goal**: Every interactive station opens the correct guide content and the full interaction loop is complete
**Depends on**: Phase 2
**Requirements**: STN-01, STN-02, STN-03, STN-04, STN-05, STN-06, STN-07, STN-08, STN-09, STN-10, CON-02, CON-03, CON-04, MOV-04, MOV-05
**Success Criteria** (what must be TRUE):
  1. "Press E to interact" prompt appears on screen when the player faces and approaches any of the ten stations, and disappears when the player moves away or turns away
  2. Pressing E opens a scrollable info panel showing the complete procedure text from the guide — content matches the authoritative source, not placeholder text
  3. Each station opens its own correct section: Fusion POS opens the Fusion section, lock cabinet opens Locks & Lockers, payment terminal opens Payments, each checklist board opens its own checklist, scheduling board opens Scheduling, policy board opens Policies & FAQs, equipment shelves open Rentals & Equipment, fee area opens Fees & Abandoned Items
  4. While a panel is open, the player can scroll and click within the panel — mouse is not captured by pointer lock during reading
  5. ESC and the visible close button both close the panel; after closing, a "Click to resume" overlay appears and clicking it re-engages pointer lock and resumes movement
**Plans**: 1 plan
Plans:
- [ ] 02-01-PLAN.md — World geometry, WASD movement, pointer lock, AABB collision
**UI hint**: yes

### Phase 4: Polish & Validation
**Goal**: The experience is visually polished, immediately understandable to a first-time user, and confirmed working across all target browsers
**Depends on**: Phase 3
**Requirements**: *(All 25 v1 requirements delivered by Phases 1-3; Phase 4 validates and polishes the complete system)*
**Success Criteria** (what must be TRUE):
  1. A loading/intro screen appears before the game starts, showing control instructions (WASD to move, mouse to look, E to interact, ESC to close panel) — player knows what to do without asking
  2. Interactive stations visually indicate they are interactable when the player is in proximity (highlight, outline, or label) — player can discover stations without being told their exact locations
  3. The game runs at stable 60 FPS on a mid-range laptop in all three target browsers (Chrome, Firefox, Edge) with no frame drops during movement or panel transitions
  4. The full experience — open index.html, walk around, interact with all ten stations, read content — completes without errors or stuck states when tested from a local file path with no internet connection
**Plans**: 1 plan
Plans:
- [ ] 02-01-PLAN.md — World geometry, WASD movement, pointer lock, AABB collision
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Scaffold | 1/1 | Complete | 2026-03-26 |
| 2. Movement & World | 0/TBD | Not started | - |
| 3. Stations & Interaction | 1/1 | Complete   | 2026-04-09 |
| 4. Polish & Validation | 0/TBD | Not started | - |
