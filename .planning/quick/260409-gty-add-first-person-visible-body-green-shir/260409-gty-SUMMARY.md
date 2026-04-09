---
quick_id: 260409-gty
status: complete
date: 2026-04-09
commits: [1d9aa04, c10d660]
---

# Quick Task 260409-gty: First-Person Body, Jump, Crouch

## What Was Built

All changes in `src/main.js`.

**First-person body (5 camera-child meshes):**
- Torso, left arm, right arm — `MeshLambertMaterial` green `#2d8a2d`
- Left leg, right leg — black `#111111`
- Positioned below camera; visible when looking ~45° down

**Jump (Space):**
- `velocityY`, `isOnGround`, `GRAVITY = -18 m/s²`, `JUMP_SPEED = 7 m/s`
- Replaces the old `camera.position.y = PLAYER_HEIGHT` lock with proper gravity integration
- Only fires when `isOnGround && controls.isLocked && !_panelOpen`

**Crouch (C):**
- Toggles `crouching` flag — lowers eye height from 1.7m → 1.0m
- Reduces movement speed to 60%
- Scales all body parts to 0.7 on Y axis when crouched
