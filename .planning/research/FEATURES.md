# Feature Landscape

**Domain:** Browser-based first-person 3D training simulation
**Project:** Pro Shop Training Sim — Cal Poly Rec Center
**Researched:** 2026-03-26
**Confidence:** HIGH for core interaction patterns (well-established genre); MEDIUM for
             UX refinements (derived from training knowledge of Three.js games and
             instructional design conventions; web search unavailable to verify current
             community standards)

---

## Table Stakes

Features users expect in this genre. Missing any of these and the experience feels
broken or incomplete before they even reach the content.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| WASD movement | Universal FPS control scheme — deviation causes immediate frustration | Low | Already in PROJECT.md requirements |
| Mouse-look with pointer lock | Expected in any first-person browser game; without it the camera feels broken | Low | Pointer Lock API is well-supported in modern desktop browsers. Click-to-engage pattern required |
| Collision detection against walls and objects | Without it users walk through walls and the spatial learning breaks down | Medium | Axis-aligned bounding box (AABB) is sufficient for a rectilinear Pro Shop floor plan; full physics engine is overkill |
| Interaction prompt ("Press E") near objects | Universal convention from games (Minecraft, walking sims, training sims); users won't discover interactions without it | Low | Proximity check + HUD label; must disappear when user moves away |
| Info panel that opens/closes | The entire value delivery mechanism — must be readable and dismissible | Medium | ESC or a visible close button; panel must pause movement so user can read without camera drift |
| Identifiable interactive objects | Users must be able to see which objects are interactable before approaching | Low | Visual affordance: highlight on hover/proximity (outline, glow, or material color shift) |
| Stable frame rate at 60fps | Choppy rendering makes FPS navigation nauseating | Medium | Achievable with Three.js if geometry is kept simple; no PBR materials needed |
| Cross-browser compatibility (Chrome, Firefox, Edge) | Stated constraint; a single browser failure excludes users | Low | WebGL 1.0/2.0 support is universal in modern desktop browsers; avoid cutting-edge WebGPU APIs |
| Zero-install, open-from-file operation | Stated constraint; any server dependency breaks the use case | Low | Requires all assets inlined or bundled relative to index.html; no CDN calls |
| Readable typography in the info panel | Content is dense (multi-step procedures, tables, checklists); poor type makes it unusable | Low | The existing proshop-guide.html already has a solid type system that can be referenced |
| Keyboard shortcut to close panel (ESC) | Universal modal/overlay convention | Low | Frees mouse hand; expected |
| Visible crosshair or aim indicator | Even non-combat FPS games use a center indicator for spatial orientation | Low | CSS overlay, not a Three.js object |

---

## Differentiators

Features that are not expected by default but elevate the experience beyond a flat
document. For this specific project these are meaningful but should not block the MVP.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Accurate floor plan geometry | Staff recognize the real space they work in — spatial memory reinforces procedural memory | Medium | Requires user-provided floor plan; walls, counters, shelves as recognizable landmarks |
| Object labels in 3D space (floating nameplate above stations) | Reduces navigation confusion for first-time users; helps orient before interaction | Low | Three.js CSS2DRenderer or a canvas-drawn sprite; toggle on/off |
| Mini-map or location indicator | In a realistic floor plan, users can get spatially lost; a simple top-down HUD overlay dramatically reduces this | Medium | Canvas 2D overlay; dot = player position, rectangles = rooms |
| Ambient sound (background audio) | Subtle gym/Pro Shop ambient audio reinforces the "you're really there" feeling | Low | One looping audio file; no complex audio engine needed. Must be opt-in or auto-mute since this runs locally (no user preference persistence) |
| Smooth panel entrance animation | Makes the transition from exploration to reading feel polished rather than abrupt | Low | CSS transition; 200-300ms slide-up or fade-in |
| Tab/section navigation inside info panels | The guide content has distinct sections (procedures, tables, checklists); tabs let staff jump to what they need rather than scrolling through everything | Medium | HTML within the panel; requires extracting and structuring content from the guide source |
| Visual "you've visited this" state on objects | Even without a quiz or grade, a subtle visited indicator (checkmark icon, slightly different material) helps staff track what they've read | Low | Session-only (no persistence required); reset on page reload aligns with the stateless constraint |
| Loading screen with instructions overlay | First-time users need 10 seconds of orientation: WASD to move, mouse to look, E to interact | Low | Displayed before pointer lock is acquired; dismissed on click |
| Escape hatch: unlock pointer without closing app | Users need to alt-tab, copy text from the panel, etc. without losing the game state | Low | ESC releases pointer lock; re-click canvas to re-engage. Requires careful state management so panel content persists |
| Visible station names on the HUD when near | A "Station: Fusion POS" label in the corner when inside proximity range gives context before the panel opens | Low | Complementary to the interaction prompt |

---

## Anti-Features

Features to deliberately NOT build. These are explicit from PROJECT.md or are
patterns common in educational games that would add complexity without value for
this specific use case.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Quiz or assessment system | Explicitly out of scope per PROJECT.md; adds complexity and shifts tone from exploration to testing | Let the content speak for itself; staff re-read at their own pace |
| Progress tracking / completion state | Explicitly out of scope; requires login or localStorage persistence; adds complexity for zero stated benefit (staff can just re-explore) | Session-only visited state (see differentiators) is sufficient and stateless |
| NPCs or character dialogue | Explicitly out of scope; adds animation rig, dialogue scripting, voice or text trees — all non-trivial; content surfaces directly from objects | Objects surface content; no intermediary character needed |
| Multiplayer | Explicitly out of scope; requires a server, websockets, or WebRTC — violates the offline constraint entirely | Single-user is the correct model for this use case |
| Mobile / touchscreen controls | Explicitly out of scope; virtual joystick + touch-look is a known UX disaster in first-person views; adds significant complexity | Desktop browser only |
| Backend, API, or CDN dependencies | Explicitly out of scope; any network call creates a failure point for offline/local use | Bundle everything in the repo |
| Physics engine (gravity, jumping, object interaction) | Overkill for a flat-floor walkthrough; Three.js + simple AABB collision is sufficient | Flat movement plane; collision as boundary boxes |
| Animated character model (player body) | First-person view means body is invisible; adding it adds geometry, animation, and no value | Keep camera as implicit player |
| Photorealistic rendering (PBR materials, dynamic shadows, reflections) | Performance cost is significant; this runs on staff laptops of unknown spec; visual fidelity is not the value proposition | Simple diffuse materials + static lighting (ambient + directional) |
| Cutscenes or scripted sequences | Breaks the self-paced exploration flow; staff time is limited | Exploration is always user-controlled |
| Inventory or item pickup system | No gameplay mechanic calls for it; adds complexity for zero procedural value | Interactive prompt + panel is the complete interaction model |
| Onboarding tutorial level (separate from real environment) | Extra content to build and maintain; a loading screen with instructions + floating labels is sufficient | Loading overlay with controls summary |
| Procedural or randomized environment | The entire value is that the environment matches the real Pro Shop exactly | Author the environment manually from the real floor plan |
| Save states or resume points | Stateless is a feature here — staff open, browse, close. Session state is ephemeral by design | No save needed; panels reopen on demand |

---

## Feature Dependencies

```
Pointer Lock API
  └── WASD movement (requires lock to be active)
  └── Mouse-look (requires lock to be active)
  └── Loading screen / instructions (shown before lock acquired)
  └── Escape hatch (ESC releases lock; re-click to re-engage)

3D Environment (walls, floor, objects)
  └── Collision detection (requires geometry bounds)
  └── Interactive object highlighting (requires objects to exist)
  └── Proximity detection for "Press E" prompt (requires objects placed)
  └── Object labels / 3D name tags (requires objects placed)
  └── Mini-map (requires floor plan geometry)

Proximity detection
  └── "Press E" interaction prompt (depends on proximity)
  └── Info panel open trigger (E key fires only when in range)
  └── Visited state on object (set when panel is opened)
  └── HUD station name label (depends on proximity)

Info panel
  └── Content sourced from proshop-guide (8).html (dependency: content extraction)
  └── Tab/section navigation (depends on panel existing)
  └── Smooth entrance animation (depends on panel existing)
  └── ESC to close (depends on panel existing)
  └── Escape hatch (ESC behavior must be coordinated: close panel first, then release pointer lock if panel already closed)
```

---

## MVP Recommendation

The minimum viable experience delivers the core value proposition — staff walk the
virtual space and read procedures — with no roughness that would cause abandonment.

**Build first (MVP blockers):**
1. Pointer lock + WASD + mouse-look — without this nothing else matters
2. Flat 3D environment matching floor plan (even a draft version) — spatial recognition is the core differentiator
3. Collision detection against room boundaries — walls must feel solid
4. At least two interactive stations with proximity prompt + info panel — validates the whole loop
5. Loading screen with control instructions — first-time users will stall without it
6. Info panel rendering the real guide content (not placeholder text) — validates content pipeline

**Build in the same phase (MVP completers):**
- All 10 interactive stations (per PROJECT.md requirements)
- Interactive object highlighting (proximity glow or outline)
- ESC closes panel / releases pointer lock coordination

**Defer to post-MVP validation:**
- Mini-map — useful but not necessary for a small single-floor space
- Tab navigation inside panels — useful for long content sections; add if user testing shows scroll fatigue
- Ambient sound — nice-to-have; add if tone feels sterile
- Visited state on objects — lightweight; easy to add but not a day-one need
- Floating 3D station nameplate labels — helpful but the HUD prompt covers the need

**Never build (confirmed out of scope):**
- Quizzes, progress tracking, NPCs, multiplayer, mobile, any server dependency

---

## Content Pipeline Note

The info panels draw from `proshop-guide (8).html`, which contains structured HTML
with accordions, numbered step lists, tables, checklists, and phone scripts. This
creates a concrete build task: extract the correct section from the guide HTML for
each of the 10 stations and render it inside the in-game panel. Options are:

1. **Inline extraction at build time** — copy the relevant HTML fragment per station into a JS data structure. Simple, fully offline, no DOM parsing at runtime. Recommended.
2. **Runtime DOM parse of the guide file** — load the HTML, querySelector the section, inject into panel. Works but requires the guide file to be co-located and consistently structured.
3. **Manual rewrite into panel-optimized HTML** — highest effort but maximum control over readability at small panel widths. Likely unnecessary given the existing guide is already well-formatted.

This is a dependency for the info panel feature: content extraction strategy must be
decided before stations can be considered "complete."

---

## Sources

- PROJECT.md (primary authority for scope and constraints) — HIGH confidence
- `proshop-guide (8).html` (content structure analysis) — HIGH confidence
- First-person browser game UX conventions (Three.js ecosystem and walking-simulator
  genre patterns from training knowledge) — MEDIUM confidence; web search unavailable
  to verify current community standards
- Instructional design conventions for training simulations — MEDIUM confidence
