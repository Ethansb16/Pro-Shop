# Requirements: Pro Shop Training Sim

**Defined:** 2026-03-26
**Core Value:** Staff can learn every Pro Shop policy and procedure by exploring the actual space they work in, not by reading a document.

## v1 Requirements

### Environment

- [ ] **ENV-01**: Player can walk through a first-person 3D main room matching the real Pro Shop layout (front counter, glass display case, staff workstation, lock cabinet, policy boards)
- [ ] **ENV-02**: Player can walk through a connected back room (equipment storage, washer/dryer, bolt cutters, lost & found area)
- [ ] **ENV-03**: A walkable door connects the main room and back room
- [ ] **ENV-04**: All major furniture and fixtures are visually represented (dark counter, glass display case, staff desk, filing cabinets, wall-mounted TV, cube shelves, tall gray cabinet)

### Movement & Controls

- [ ] **MOV-01**: Player moves with WASD keys in first-person perspective
- [ ] **MOV-02**: Player looks around with mouse (pointer lock engaged on click)
- [ ] **MOV-03**: Player cannot walk through walls or furniture (collision detection)
- [x] **MOV-04**: A "Press E to interact" prompt appears on screen when the player is near an interactive station
- [x] **MOV-05**: Pressing ESC closes any open info panel and/or releases pointer lock

### Content System

- [x] **CON-01**: Guide content from `proshop-guide (8).html` is embedded in the game at build time (no server or fetch calls required)
- [x] **CON-02**: Each interactive station opens a scrollable full-content info panel showing the complete procedure text from the guide
- [x] **CON-03**: Info panel closes on ESC key or a visible close button
- [x] **CON-04**: Player mouse/scroll works correctly while info panel is open (pointer lock released during panel)

### Interactive Stations — Main Room

- [x] **STN-01**: Fusion POS computer (at staff desk) → opens full Fusion section: Login & Exit, Setting Up "Out" Page, Checking Out Equipment, Checking In Equipment, Making Sales, Reprinting a Receipt, Inventory
- [x] **STN-02**: Lock cabinet → opens full Locks & Lockers section: Rental Lock Procedure, Day Use Lock Cutting (own lock), Day Use Lock Cutting (someone else's lock), Bolt Cutter Safety & Operation
- [x] **STN-03**: Payment terminal area → opens full Payments section: Credit/Debit Cards, Found Cash & Security
- [x] **STN-04**: Opening checklist board → opens full Opening Checklist
- [x] **STN-05**: Mid-day checklist board → opens full Mid-Day Checklist
- [x] **STN-06**: Closing checklist board → opens full Closing Checklist
- [x] **STN-07**: Scheduling board → opens full Scheduling section: Trade Board Rules, Posting to Trade Board, Picking Up / Trading a Shift
- [x] **STN-08**: Policy & FAQ board → opens full Policies & FAQs section: Power Outage Protocol and all other FAQs

### Interactive Stations — Back Room

- [x] **STN-09**: Equipment storage shelves → opens full Rentals & Equipment section: Damaged Equipment, Hand Wraps, Racquetball/Squash/Wallyball Courts, Washer/Dryer
- [x] **STN-10**: Fee / lost & found area → opens full Fees, Lost & Abandoned Items section: Late Fee (Opener), Pick-Up Fee (Closer), Paying Fees, Blocking Checkout, Abandoned Items

### Delivery

- [x] **DEL-01**: Game runs by opening a single `index.html` file in Chrome, Firefox, or Edge — no server, no install, no internet connection required
- [x] **DEL-02**: Three.js and all dependencies are vendored locally (not loaded from CDN at runtime)

## v2 Requirements

### Enhancement

- **ENH-01**: Progress tracking — highlight stations the player has already visited
- **ENH-02**: Minimap showing room layout and visited/unvisited stations
- **ENH-03**: Object highlight glow when player is in interaction range (requires EffectComposer)
- **ENH-04**: Ambient sound or background audio
- **ENH-05**: Shift Tracker integration — game shows which checklist applies to current time of day

### Content Expansion

- **EXP-01**: Quiz mode — after reading a procedure, player can answer questions to test recall
- **EXP-02**: Animated demonstration of key procedures (e.g., bolt cutter operation)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Quizzes / assessments | Pure exploration is the goal; quizzes add complexity and change the experience from discovery to testing |
| Progress tracking / login | No session state needed; staff explore freely without accounts |
| NPCs | Objects surfacing content directly is simpler and sufficient |
| Multiplayer | Single-user local experience |
| Mobile / touchscreen | Pointer lock API and WASD require desktop; mobile would require full redesign |
| Server or network dependency | Must work offline as a local file |
| 3D model imports (GLTF/OBJ) | fetch() is blocked on file:// protocol in Chrome; all geometry built procedurally |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DEL-01 | Phase 1 | Complete (2026-03-26) |
| DEL-02 | Phase 1 | Complete (2026-03-26) |
| CON-01 | Phase 1 | Complete (2026-03-26) |
| ENV-01 | Phase 2 | Pending |
| ENV-02 | Phase 2 | Pending |
| ENV-03 | Phase 2 | Pending |
| ENV-04 | Phase 2 | Pending |
| MOV-01 | Phase 2 | Pending |
| MOV-02 | Phase 2 | Pending |
| MOV-03 | Phase 2 | Pending |
| MOV-04 | Phase 3 | Complete |
| MOV-05 | Phase 3 | Complete |
| CON-02 | Phase 3 | Complete |
| CON-03 | Phase 3 | Complete |
| CON-04 | Phase 3 | Complete |
| STN-01 | Phase 3 | Complete |
| STN-02 | Phase 3 | Complete |
| STN-03 | Phase 3 | Complete |
| STN-04 | Phase 3 | Complete |
| STN-05 | Phase 3 | Complete |
| STN-06 | Phase 3 | Complete |
| STN-07 | Phase 3 | Complete |
| STN-08 | Phase 3 | Complete |
| STN-09 | Phase 3 | Complete |
| STN-10 | Phase 3 | Complete |

**Coverage:**
- v1 requirements: 25 total
- Mapped to phases: 25
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-26*
*Last updated: 2026-03-26 after roadmap creation*
