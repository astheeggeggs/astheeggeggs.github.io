# All three looks, picked at random (contract, 2026-12-25)

Duncan was shown the two drafts and asked: "Could we maybe randomise between all three?" = today's look (call it `0`), PAINTED (`a`) and RENDERED (`b`). So both drafts become whole, and each game of the shooter gets one of the three.
Read first: `CONTRACT.md` (art direction, limits, working rules: all still hold), `HOOK.md` (the interface), `a/DESIGN.md`, `b/DESIGN.md`. Backups from before this job: `.dev/tmp/before-all3/`.

## 1. A look lasts a whole game
- Every scene of both loops must be in the look: stage 1, stage 2, THE IMPACT FACTOR (both loops: its beams etc.), PEER REVIEW (all five phases, hands, cube, beams, its long death), WARNING cards of both kinds, continue, game over, the outro and the ending screens, narrow and wide. No layer may return false in a and b when this is done, and `v.old` is not called any more.
- Missing: in `a` only PEER REVIEW and whatever goes with it (check loop 2 and the ending too). In `b` all of stage 2, its four enemies, THE IMPACT FACTOR, PEER REVIEW, its beams, the ending.
- PEER REVIEW is today a flat-shaded polygon face with two hands and a cube. Who it is, where it is hit, where its bullets and beams start and the jokes stay. How it looks is that direction's own invention, at the level of THE TYPESETTER in the same look: it is the last boss of the whole site and must be the best picture in it. Face: no real person, no caricature of any people or faith; a faceless committee, a mask, a machine of papers.. your choice.
- Sizes: `assets/shmup32/a/` ≤ 1.7 MB, `assets/shmup32/b/` ≤ 2.5 MB, and what only stage 2 or the last bosses need may be fetched while stage 1 is played (never a wait or a drop if it is late: hold a plausible simpler picture of your own look).

## 2. The pick (`assets/js/shmup.js`, block "skins")
- One of `0 a b` at random, a third each, **per game** (each `start()`), but never the same twice running for one visitor (kept in localStorage in try/catch; the first is a plain third each). A continue keeps the look. The pick uses its own random source at a moment that cannot disturb the game's sequence.
- `?shmup32=a|b|0` forces one. `__qs.skin()` tells which.
- **Never a change of look in the middle of play**, except when a skin breaks or is far too slow. So the pick is made and fetched early: `self.prepare()` on the shooter, called from quest.js when a boss fight begins (one guarded line where all bosses pass), and from `start()` if nobody called it. If the pick is not ready when the shooter opens, wait behind the opening (black, today's font, one small dry line) for at most about 4 seconds, simulation and music not started; then play that whole game in look `0`. The fetch goes on for the next time.
- Two different looks may be played one after another without a reload: each file defines the same global `Shmup32`; take it and clear it as each arrives.
- A look dropped for slowness on this device is not picked again there (localStorage, with a way back: after 30 days).
- Look `0` is today's game, command for command: `hook-test.mjs` must still prove it (with `?shmup32=0`), and the simulation must be the same in all three.
- Save-Data (`navigator.connection.saveData`) → always `0`. Otherwise nothing is fetched until a boss fight or the shooter begins.
- The shared copy: `.dev/bundle-site.py` must carry the new files (its query is `window.__qs`, paths come from `v.base`), `.dev/bundle-site-test.mjs` gets a mode `shooter` that sees each look come up in the bundle.
- `.dev/regress.mjs` and other tests that open the shooter must be steady: give them a forced look where they compare pictures.

## 3. Who writes what (stay inside)
| who | files |
|---|---|
| picker | `assets/js/shmup.js`, `assets/js/quest.js` (one or two lines), `.dev/bundle-site.py`, `.dev/bundle-site-test.mjs`, `.dev/shmup32/{HOOK.md,hook-test.mjs,lib.mjs,pick-test.mjs}`, `.dev/regress.mjs` |
| a | `.dev/shmup32/a/`, made from it: `assets/js/shmup32a.js`, `assets/shmup32/a/` |
| b-night | `.dev/shmup32/b/`, except the two next; made from it: `assets/js/shmup32b.js`, `assets/shmup32/b/` |
| b-bosses | `.dev/shmup32/b/bosses.h`, `.dev/shmup32/b/bosses.part.js`, `.dev/shmup32/b/bosses*` and its own atlas file; to try them build into `.dev/tmp/shmup32/b-bosses/`, never into the assets |

## 4. Working rules (besides CONTRACT.md's)
- The site's quest.js, newyear files and fpsfx.js are committed and pushed (3f1dd40): nothing else in them changes. No git commands that write, no pushes, no publishing.
- The laptop is Duncan's and in use: renders with `nice` and at most 3 threads per person; one Chrome at a time through `.dev/with-chrome.sh`. Split long jobs. Stop only what you started. Do not touch the servers on 4321 and 4322; `.dev/tmp/shmup-preview/` is refreshed by the lead.
- Frame times are only to be believed while nobody renders: `uptime` first, say what the load was.
- Keep pictures of what you made in `.dev/shmup32/shots/<a|b>/`, numbered on.

## 5. State (2026-12-26)
Both looks are whole, reviewed (engineering, fairness, art) and mended; nothing is committed. What the reviews changed in this contract:
- "Far too slow" (section 2) is now two things: over 32 ms of script in most of 90 frames, the game goes on in today's look at once; over 16 ms, the look stays to the end of that game and is not picked on that device for 30 days. Being hidden or asleep does not count as waiting.
- Nothing of a look may lie over a bullet: the stage banners of both looks are drawn under everything that flies.
- `a`: THE IMPACT FACTOR has a harness and breaks phase by phase, stage 2 has places in its sky (`impact.mjs`, `sky.mjs`), the point that can be hit is marked. `b`: the bomb is no skull any more, the second loop ends over the snow.
Checks: `hook-test.mjs`, `pick-test.mjs`, `whole.mjs`, `soak.mjs`, `speed.mjs` (all described at the end of `HOOK.md`). Pictures: `shots/a/`, `shots/b/`, all scenes at a glance in `shots/<a|b>/sheet.png`.
