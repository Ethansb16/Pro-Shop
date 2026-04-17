---
phase: quick
plan: 260416-tlo
type: execute
wave: 1
depends_on: []
files_modified: [src/world.js]
autonomous: true
requirements: []
must_haves:
  truths:
    - "checkDuplicate no longer uses idxCount — dedup matches only on bounding box and material"
    - "Two counter-top patch planes at Y=2.642 are visible near position (10.57, 2.72, -38.11)"
  artifacts:
    - path: "src/world.js"
      provides: "Reverted dedup + manual counter-top patches"
      contains: "addPlane('y', 2.642"
  key_links: []
---

<objective>
Revert the idxCount discriminator added in commit 0546f12 / quick task 260416-t98, restoring the original bbox-only deduplication. Then add two targeted manual patch planes at Y=2.642 that cover the specific counter-top geometry lost to dedup (primitives 727/730 which share bbox with 726 but contain unique faces).

Purpose: The idxCount approach may have unintended side-effects elsewhere. Manual patches are surgical and only restore the two visible missing panes.
Output: Updated src/world.js with reverted dedup and two new addPlane calls.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/world.js
</context>

<tasks>

<task type="auto">
  <name>Task 1: Revert idxCount from checkDuplicate and add Y=2.642 counter-top patches</name>
  <files>src/world.js</files>
  <action>
Make four edits in src/world.js:

1. **Line 110** — Remove `idxCount` parameter from checkDuplicate signature:
   `function checkDuplicate(bb, matIdx, mesh, idxCount)` becomes `function checkDuplicate(bb, matIdx, mesh)`

2. **Line 119** — Delete the line `if (idxCount !== r.idxCount) continue;` entirely from the inner for-loop.

3. **Line 128** — Remove `idxCount: idxCount` from the renderedBoxes.push object literal:
   `renderedBoxes.push({ cx: cx, cy: cy, cz: cz, sx: sx, sy: sy, sz: sz, mesh: mesh, score: matScore(matIdx), idxCount: idxCount });`
   becomes
   `renderedBoxes.push({ cx: cx, cy: cy, cz: cz, sx: sx, sy: sy, sz: sz, mesh: mesh, score: matScore(matIdx) });`

4. **Line 234** — Remove `idxAcc.count` from the call site:
   `if (bb && checkDuplicate(bb, prim.material, mesh, idxAcc.count)) continue;`
   becomes
   `if (bb && checkDuplicate(bb, prim.material, mesh)) continue;`

5. **After the existing cabinet patch lines (after line 306)** — Add two counter-top patch planes:
   ```js
   // Counter top at Y=2.642 — two panes missing near (10.57, _, -38.11)
   // Prim 727/730 Y=2.642 faces deduped against prim 726 (same bbox, different geometry)
   addPlane('y', 2.642, 8.638, 10.378, -38.419, -37.945);   // wide pane (tris 0+1 of prim 727)
   addPlane('y', 2.642, 10.378, 10.672, -48.631, -37.945);  // narrow strip (tris 2-6 of prim 727)
   ```
  </action>
  <verify>
    <automated>node -e "var fs=require('fs'); var s=fs.readFileSync('src/world.js','utf8'); var ok=true; if(s.includes('idxCount')){console.log('FAIL: idxCount still present');ok=false;} if(!s.includes(\"addPlane('y', 2.642, 8.638\")){console.log('FAIL: wide pane patch missing');ok=false;} if(!s.includes(\"addPlane('y', 2.642, 10.378\")){console.log('FAIL: narrow strip patch missing');ok=false;} if(ok) console.log('PASS: all checks OK'); process.exit(ok?0:1);"</automated>
  </verify>
  <done>checkDuplicate has no idxCount references anywhere in world.js. Two addPlane('y', 2.642, ...) calls present in the MANUAL PATCHES section.</done>
</task>

</tasks>

<verification>
- `grep -c idxCount src/world.js` returns 0
- `grep -c "addPlane('y', 2.642" src/world.js` returns 2
- Open index.html, navigate to (10.57, 2.72, -38.11) and confirm counter-top surfaces are visible
</verification>

<success_criteria>
- idxCount fully reverted from checkDuplicate logic
- Two Y=2.642 counter-top patches render at the correct coordinates
- No other changes to world.js behavior
</success_criteria>

<output>
After completion, create `.planning/quick/260416-tlo-revert-idxcount-dedup-and-add-targeted-y/260416-tlo-SUMMARY.md`
</output>
