# The usual town on New Year's Day: the contract

Duncan, 24 December 2026, after playing GRANT THEFT AUTHOR: "This is fantastic - can you also have the town in the same style with fireworks going off if you select that at the main menu?"

So: THE USUAL TOWN on the New Year title opens the real, playable town (all of its game: facts, reviewers, fountain, Warthog, endgame), looking like
Vice-Chancellor City, with a proper fireworks display. It must be the same place, still recognisable and still playable, seen through the level's eyes:
neon and art deco, wet streets that reflect, palms, a burning violet-magenta sky, bloom, a filmic grade. NOT a pink-tinted version of the old one.
Look at `shots/play/04-first-view.png`, `03-nine-reviewers.png`, `06-chase.png`, `10d-the-plaza.png` (the target) and `.dev/tmp/newyear/town/before/*.png` (today).

**The hour.** The sun has just gone: a hot band of orange and magenta along the horizon in the west (the side of `ctx.sunAt`), violet above, deep indigo at the zenith with the first stars. Darker
than the level, so that neon and fireworks carry, but a player must see the ground, the reviewers and the doors at a glance. A little warm low key light still comes from the sun side, with long soft shadows.

## Files. Each owner writes only its own; the hooks are in already
| File | Global | Owner |
|---|---|---|
| `assets/js/newyear/picture.js` | `NYPicture(T, ctx)` | the picture |
| `assets/js/newyear/dress.js` | `NYDress(T, ctx)` | the set |
| `assets/js/newyear/fireworks.js` | `NYFireworks(T, ctx)` | the fireworks |
| `assets/js/newyear/shirts.js` | `NYShirts(T, ctx)` | the people |
| `assets/js/newyear.js`, `quest.js` | hooks (coordinator, then the integrator) | see "THE TOWN'S SUNDAY BEST" in newyear.js |

Each returns `{ steps: [fn, ..], update(st), quality(q), off() }`, all optional, plus: picture `draw(scene, camera) -> bool`; fireworks `light = { color: T.Color, k: 0..1, pos: T.Vector3 }`, `lift(pitch)` -> metres
the camera looks higher. `steps` run one a tick behind the title, each under about 60 ms if it can be (a step may return a promise). `T` is the page's own three.js r160: **never patch `T.ShaderChunk` or anything global**;
use `onBeforeCompile`, own shaders, or swapped materials. `st = { t, dt, camera, player, dread, endgame, running, quality }`. `off()` puts back everything the part changed.
`ctx` = what quest.js passes to `ny.dusk({...})` (scene, places, colliders, collide, mx, npcs, lake, clouds, ground, fading, hemi, sun, day, dusk, sunAt, camera, player, view, placeAt, baddies, cloudGroups, winMats,
lampMat, markers, props, fountain) plus renderer, audio(), musicWanted(), root, reduced, touch, men [{mesh, i, kind}], base (what dusk() built: g, sky, bm ...), parts (the other parts that are up), shown().
`dusk()` in newyear.js is what stands there without the parts. dress.js may hide or replace its sky, palms and banner, but palms stay on the same spots: **no collider may be added, moved or removed** (the walking map is already made).

**Between the parts**
- Things that should glow under bloom: set colours above 1 (HDR) on MeshBasicMaterial with `toneMapped` as it is, or emissiveIntensity > 1. Mark them `userData.nyGlow = true`, so that the picture can keep them sensible and, if there is no picture (phones), they simply look bright.
- Wet ground, lake and road reflection belong to picture.js (it owns the reflection method); dress.js marks ground-like meshes `userData.nyWet = 0..1` (1 a puddly road, .4 paving, 0 grass, lake 1.5) before its last step. picture.js builds first but must read the marks lazily (on first draw).
- picture.js asks `ctx.parts.fireworks.light` each frame for the flash on the town. fireworks.js itself may move at most one existing light's colour/intensity (`ctx.hemi`, additive and put back), and adds no light: adding lights recompiles everything.
- Fireworks are ordinary additive points in the scene, so they reflect and bloom with everything else.
- dread (0 to 1 over 240 s of play) already turns `day` colours towards `dusk`, a red night. All parts follow it gracefully: the neon flickers and starts to fail, the grade goes red-black, the fireworks thin out and stop by about 0.75. The endgame (first person, boss) starts at any dread:
  dusk() already puts the old town back for it. From `st.endgame` on: no fireworks, no dressing that hides the boss, and the picture must neither slow it nor hide anything (the simplest honest choice, plain rendering after a short fade, is allowed).
- MASTER QUEST mirrors x (`ctx.mx`). It must look right there too (text not mirrored).

## Rules
- Original only: no Rockstar/GTA assets, lettering, wording, logo, radar or star layout; no real brands. Jokes are academic, short, and few. No song lyrics. **No spoilers.**
- Box people stay box people. The pixel font stays for the usual game's own signs, labels, pills and toasts. The game's labels, markers and prompts must stay legible.
- Synthesised sound only, quiet behind the music, silent when `ctx.musicWanted()` is false or the page is hidden or the town is not running.
- Photosensitivity: no full-screen flash; the town's overall brightness must not swing more than about 10% from fireworks, nor more than three times a second. `ctx.reduced`: fewer rockets, no camera lift animation, no neon flicker.
- ES5 IIFE, `window.NYX = function (T, ctx) {...}`, header comment with the interface, nothing global besides, nothing thrown per frame, no per-frame allocation in quantity. Everything seeded or tolerant of any order.
- Speed: this laptop (Iris Plus, 1280x720 window) must hold **50 fps or better** in the dressed town at `quality 2`, dpr 1, and stay playable at dpr 2. `renderer.domElement` is css x min(dpr,2) x 0.9: at dpr 2 draw at a lower inner resolution. The town today is 350 to 1000 draw calls: merge and instance what you add (aim at under 60 more), and consider merging what you replace.
- Phones (`ctx.touch`, small screen): shell decides; each part must run at quality 0, picture may refuse (`draw` returns false).
- Never write into `_site/`. Do not commit. Scratch in `.dev/tmp/newyear/town/<owner>/`. Do not touch `.dev/HANDOVER.md`.
- **One Chrome at a time**: every run through `.dev/with-chrome.sh` (lock, 170 s). `QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/town.mjs OUTDIR views extra dpr` takes pictures from fixed places with working copies served
  (`extra` e.g. `nyparts=picture,dress`; views: start street east brava lake skyline south reviewer night all). Others are queueing: ask for the two or three views you need, not all.
- Look at your own pictures and judge them hard, next to the target. If it still looks like the low-poly town with a filter, it is not finished. Report what is untested. Any fps comes with an empty control near 60 (`pmset -g batt` first), else GPU ms only.
