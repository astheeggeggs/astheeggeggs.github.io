# New Year's Day level: contract (2026-12-23)

Duncan's decisions, final: **box people** in the realistic city; **a short playable street**, then the usual town; it starts at **06:00 on 1 January**
(visitor's clock), when the New Year's Eve fireworks end. Read `.dev/newyear/PLAN.md` (state, measurements, weaknesses) and look at
`.dev/newyear/shots/compare.png` and `title.png` first. `.dev/newyear/` is the prototype: keep it working and unchanged (it is the reference).

## The player's experience (about 2 to 4 minutes)
1. **Title** (replaces the usual title sequence that day): a still of the REALISTIC reviewers walking up the street, slowly pushed in on, with the
   GRANT THEFT AUTHOR sign lettering, VICE-CHANCELLOR CITY, "Press any key to resubmit". The still is the only place the realistic people appear: the joke is
   the cut to box people when the game starts. A small secondary choice, THE USUAL TOWN, goes to the normal title sequence (Konami code and all).
2. **Loading**: the city takes seconds to build. Build in small steps behind the title artwork with the deadpan progress lines
   ("Inviting reviewer 4 of 9"). Never a frozen page for more than about 300 ms at a time if it can be helped.
3. **The street**. Third person, camera behind him, facing west into the low sun. HUD from the prototype (manuscript status, Figure 1 scatter plot as the radar).
   Short on-screen task lines, like a mission game, all academic:
   a. **Five overdue reports** have blown down the street; pick them up (HUD: n of 5 reports in). Two are guarded, one needs a jump or a detour.
   b. **Reviewers** walk, notice, chase. F rebuts (rolled-up manuscript or thrown paper, as in the game), they are knocked about comically and get up. Contact costs a
      revision (heart). The **wanted level is significance stars**: n.s., *, **, ***: rebutting raises it, time out of sight lowers it, more stars = more and faster reviewers.
   c. With five reports a marked **car** opens ("BORROWED UNDER OPEN ACCESS"). Drive west, weaving through reviewers, cones and parked cars, to a ramp at the sea wall.
   d. **The jump**: slow motion, the car across the sun, confetti. End card in the sign lettering: ACCEPTED* (* pending formatting), a short stat list, then the usual town.
   Lose all hearts: slow motion, colour drains, DESK REJECTED, any key retries from the last stage (a, b or c), never from the start.
   Fun and readable first. Forgiving. Nobody should be able to get stuck. Esc or a small SKIP leaves for the town at any time.
4. **The usual town** afterwards, begun exactly as `begin()` always has, dressed lightly for the day: sunset light, box palms, the HAPPY NEW YEAR* banner. Also what
   phones, weak machines and browsers without WebGL2 get, straight from the title still.

## Files
| File | Owner | What |
|---|---|---|
| `assets/js/newyear/world.js` | world | `NYWorld(THREE, renderer, opts)`: the city |
| `assets/js/newyear/people.js` | people | `NYPeople(THREE, { env, ... })`: BOX people only; everything only the real style uses is deleted |
| `assets/js/newyear/street.js` | game | `NYStreet(ctx)`: rules, camera, input, HUD, cards, sounds |
| `assets/js/newyear/tune.js` | tune | Riff plug-in, track name `newyear` |
| `assets/js/newyear.js` | shell | `QuestNewYear(api)`: date gate, title, loader, fallback, dusk town. Small: it loads on every visit, every day; the others load ONLY when needed |
| `quest.js`, `festive.js`, `_layouts/default.html`, `assets/css/swank.css` | shell | minimal edits; outside the day the site must behave exactly as at commit 52d27f5 |
Nobody edits another owner's file while the build phase runs; ask for what you need by writing it in your returned `problems`. Work on a scratch copy and move it into place
only when it loads, because the others are testing against it.

## Interfaces
```
NYWorld(THREE, renderer, opts) -> prototype api, plus
  buildAsync? : if building can be split, NYWorld.build(THREE, renderer, opts, onStep(label, k01)) -> Promise(world); keep the sync form working
  colliders   : [{x0,x1,z0,z1,h, kind}] axis-aligned, everything solid on the main street, plaza and beach road (buildings, cars, lamps, palms, fountain, sign, furniture, sea wall)
  ground(x,z) : height underfoot (road 0, kerb .15, ramp, sand), including the ramp
  bounds      : {x0,x1,z0,z1} where a person may walk; the car's lane: x from about 12 to the ramp, z -14..-6 on the street
  ramp        : {x, z, w, len, h, yaw} at the west end, over the sea wall, dressed (planks, traffic cones, a sign)
  hero car    : makeCar() -> { group, wheels[], setLights(on), size } an open-topped unbranded car, separate from the merged traffic, one parked by the kerb near x 6..10
  splash(x,z), confettiBurst(x,y,z,n)   cheap effects
  setQuality(0..2), dispose()           dispose frees every GPU resource it made
NYPeople(THREE, opts) -> { palmer(), reviewer(i 0..8), npc(i 0..1), dispose() } each { group, info, lod(camera, force), pose(s) } with
  s = { walk, speed (0 stand, 1 walk, 2 run), t, look, act, k }   act: undefined | 'jump' | 'throw' | 'swat' | 'hit' (knocked back, k 0..1) | 'down' | 'getup' | 'sit' (driving; steer -1..1) | 'cheer' | 'carry'; k is progress 0..1
  soles as in the prototype's main.js (contact shadows)
NYStreet(ctx) -> { start(), update(dt), render(), resize(w,h), stop(), active, debug }
  ctx = { THREE, renderer, host (element to put overlays in), world, people, audio() -> AudioContext, music(name), sfx (host's synth kit or null), musicOn(), touch (bool), skin, hearts, onDone(result), onSkip(), reduced (prefers-reduced-motion), test }
  It adds its own key/pointer listeners on start() and removes every one on stop(). Keys: WASD/arrows, Space jump (handbrake in the car), F or click rebut / get in, drag or Q/E looks round, R nothing. Touch: its own small pad when ctx.touch.
QuestNewYear(api) -> { on, title: same shape as QuestIntro's object as quest.js uses it, active, play({onDone}), dusk(), ... }
```
- **Second copy of three.js**: `world.js` patches `THREE.ShaderChunk`, which would repaint the usual town. The shell loads three.min.js a second time (same CDN address the page uses) into a
  private variable, restores `window.THREE`, and hands the private one to the three modules. No module may touch the global `THREE`. The level has its own renderer and canvas; on leaving,
  everything is disposed, the context is released and the town's renderer is as it was. The town renders nothing while the level is up.
- **Date**: `on` from 06:00 on 1 January to midnight. `festive.js` keeps 24 Dec to 1 Jan 05:59 (its New Year's Eve already ends at 06:00). Exactly one is on at any moment.
  `?newyear=1|0` forces it; `?newyear=1` beats festive and Halloween. Test hooks: `?newyear=1&nystage=a|b|c|jump|end|title|town`, `&nygod=1`, `&nyquality=0..2`, `&nyslow=0` (never fall back for slowness).
  The `?endgame ?shmup ?cave` hooks and level-select warps skip the level.
- **Saved runs**: the level neither reads nor writes `quest.*` progress. The page works if any of the new files is missing or throws: log nothing alarming, go to the usual title and town.
- `prefers-reduced-motion`: no camera shake, no slow push-in.

## Rules that always hold
- Original only: mood of a sunset crime-game city, never Rockstar/GTA assets, logo, lettering style, music, names, characters, UI layout (no round radar, no five-pointed-star wanted level, no
  WASTED / BUSTED / MISSION PASSED wording). No real brands, no real person's likeness. No song lyrics.
- Cartoon knockabout only: no blood, no weapons beyond paper. Reviewers always get up.
- ES5 IIFE style of the house, header comment stating the interface, sounds synthesised in code, `dt` sub-stepped, nothing throws into the host.
- Pixel font for the usual game's parts; the city's own lettering for the level. No spoilers in page copy.
- Fonts: signs must look right without Mac fonts. Test by blocking the Mac families (rename them in the font stack in a test build).
- Performance target on this 2020 Intel laptop (Iris Plus), 1280x720 window, playing with reviewers on screen: **30 fps**, never under 24. Prototype today: box 26 to 31.
- Never write into `_site/`. Do not commit. Do not touch `.dev/HANDOVER.md` (the coordinator does). Scratch goes in `.dev/tmp/newyear/<owner>/`.
- **One Chrome at a time, always**: every run through `.dev/with-chrome.sh` (lock, 170 s limit), closed afterwards. Keep each run short, others are queueing. No long sleeps inside a run.
- Jekyll is up at 127.0.0.1:4321 with `--no-watch`: it serves `_site`, so new or changed files are NOT there until a restart. Serve working copies by interception, as
  `.dev/tmp/festive/lib.mjs` does (copy it; add `js/newyear/*.js`, `newyear.js` and new images; swap the page's HTML for the layout change), or open test pages from file://.
- Look at your own screenshots, and judge them hard. Report honestly what was not tested.

## Amendments during the build (binding; the integrator must check that each one is done, and do it if not)
1. **world.js** (asked by the game author): the standing traffic car at x -23.5, z -10.3 must leave the main street, or move to x -14, z -7.5: with the one at x -31, z -7.5 there is only 3 m
   to change lane and the drive cannot pass at speed. `colliders` must match.
2. **The drive goes three times round the block** (changed 24 Dec: this is what street.js does): west along main street, down the beach road, east along the south street, home across the plaza at
   x 9.5 (between the benches, keep x 7.9..11.1 clear), MAJOR REVISIONS, MINOR REVISIONS, ONE FURTHER POINT, then main street once more and the ramp. The cross street at x 46..56 stays open and dressed
   but is not driven. The south street and the plaza are seen at speed: they must look finished.
3. **newyear.js**: `NYStreet(ctx)` returns `steps`, a list of [label, fn] (finding the author, inviting reviewer 1..9, warming shaders). After the city is built, run them one per tick with the labels as
   progress lines, then `start()`. `start()` runs whatever is left, so skipping them only costs a freeze.
4. `ctx.people` is the `NYPeople(...)` factory object, not people already made.
5. **world.js**: `var ground = add(gg, mGround, ...)` (the mesh) shadows `function ground(x, z)`, so `api.ground` was the mesh and calling it threw. Rename the mesh; `api.ground(x, z)` must return
   a height. `street.js` guards against this with its own copy of the heights: once the real one works, use it and delete the copy, so that there is one source of truth.
6. **Timing runs**: check `pmset -g batt` first. On 23 Dec at about 23:55 the laptop was on battery at 8% and requestAnimationFrame was held at 30 a second with nothing drawn, so frame rates from
   then are not valid. Any frame rate reported must come with its empty-scene control near 60; otherwise report GPU milliseconds only and say that the fps target is unproven.
7. **After the critics** (24 Dec): LIMITATION blocks stand on the road, a different set each lap, and cost a heart; the arrows go round them and holding W alone hits them. Each lap gives a heart back.
   Reviewers go round a parked car or a hedge to get at somebody behind it. People between the lens and the author are dithered (`person.fade`). `onTown(line, how)`: how is 'played', 'sorry' or ''.
   Tests that last are in `.dev/newyear/test/`; what exists is described in `.dev/newyear/PLAN.md`.
