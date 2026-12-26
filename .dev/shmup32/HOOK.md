# The drawing hook of the shooter (`assets/js/shmup.js`, block "skins")

The shooter has three looks: `0` today's drawing (in shmup.js itself), `a` = `shmup32a.js`, `b` = `shmup32b.js`, both **from beside shmup.js**. Every game (`start()`) is played in one of them from its first frame to its last. A complete small skin: `example.js` here. Look at yours with `shots.mjs`, prove you did no harm with `hook-test.mjs`.

## Which look, and when it is fetched
- **The pick**: a third each, never the same twice running for one visitor, with a random source of its own (`crypto`, not `Math.random`). `?shmup32=0|a|b` forces one; a forced game is neither remembered nor held against the look. Where the browser asks to save data: always `0` (unless forced). A continue keeps the look.
- **`self.prepare()`** on the shooter picks and fetches; quest.js calls it once, at the end of `startEndgame()`, where every boss fight begins; `start()` calls it too. Call it as often as you like. Before that nothing is fetched. During the fight only the file runs, i.e. `Shmup32(view)`, which starts fetching the pictures; `ready()` is not asked until the shooter opens, so nothing is baked in the middle of a fight.
- **The wait**: `start()` asks `ready()`, up to 8 times or 12 ms a frame. Until it says true nothing of the game moves: no step, no music, none of its random numbers, keys do nothing. The screen is white (the boss's flash) for 0.3 s, black at 0.8 s with one line of text, so baking of a few tenths of a second is not seen. A hole of more than a second between two frames (hidden tab, closed lid) is not counted as waiting. After 4 s, or at once if the look has failed, the whole game is played in `0`; what is still coming is kept for the next game. **A look never comes on in the middle of a game.**
- **Two looks on one page**: each keeps its own skin object, view and field canvas. `window.Shmup32` is taken and cleared as each file arrives (possibly while another look is being played: do not assume that you are on screen when you are called).
- **Memory**: localStorage `quest.shmup.looks` = `{"last":"a","slow":{"b":1798229889587}}`; without localStorage as long as the page lives. A look that was slow (see Dropped, and Slow) is not picked on that device for 30 days; one that is broken or throws, not again on that page; a file that did not come is asked for again next time.
- `__qs.skin()` (with `?shmupdbg=1`) → `{name: the pick, look: what draws now ('' while it waits), on, dead, why, forced, waiting, waitedMs, next, scale, paints, slow, noted, avgMs, maxMs, dropped}`. Without the test hooks: `.qs-ov[data-skin]`, absent for `0`.
- **Tests that compare pictures must force a look.** `lib.mjs` adds `&shmup32=0` to every query that has no `shmup32=` (`pick: true` leaves the choice to the game). `pick-test.mjs` proves all of the above.

## A skin
The file defines one global and nothing else. ES5.

```js
window.Shmup32 = function (v) {                 // called once, as soon as the file is there, often long before the shooter opens: v.G and v.screen mean nothing yet. v: the view, always the same object
  return {
    scale: 1,                                   // field canvas: 1 = 360 x 480, 2 = 720 x 960
    fit: 'sharp',                               // field → screen: 'near' (as today, uneven pixels at 1.36x), 'sharp' (even pixels at any size), 'smooth'. Default: 'near' for 1, 'smooth' for 2. May change at any time
    ready:  function () { return done; },       // asked while the shooter's opening waits, several times a frame, until it returns true: atlas loaded and baked? A piece of the baking (under 10 ms) at each asking. Asked again at every later game: then true at once
    tick:   function (v) {},                    // once a paint, before the layers: events, particles, animation
    world:  function (c, v) {},                 // the field
    over:   function (c, v) {},                 // what is written over the field
    panels: function (c, v) {},                 // wide screens: everything outside the field
    narrow: function (c, v) {},                 // phones: everything outside the field
    flash:  function (c, v) {},                 // the white flash of a bomb or a boss's end; asked only while v.G.flash > 0
    stop:   function () {}                      // the shooter closes (it may start again: the next event 'on' says so)
  };
};
```
All are optional. **A layer that is absent or returns exactly `false` is drawn as today**, each on its own and every frame anew (example: `world` returns false when `v.G.stage > 1`). Today's drawing is 360 x 480 blown up in whole steps, so it fits under or over yours.

| layer | `c` | must do | today it holds |
|---|---|---|---|
| `world` | the field, `360*scale` x `480*scale`, **not cleared** | paint every pixel; do its own screen shake (`v.G.shake`) | background, medals, pickups, enemies, shots, laser, ship, particles, rings, bomb, enemy beams, bullets, score texts |
| `over` | the same canvas, after `world` | | boss bar, WARNING, stage card, on phones the HUD (score, chain, lives, bombs, weapon, taunt), continue, game over, paused. All of it or none |
| `panels` / `narrow` | the whole screen canvas in device pixels, filled with #080a14 | leave the rectangle `v.screen.x, y, fw, fh` alone: the field is laid over it afterwards; draw its own border round the field (today's is drawn only with today's panels) | the two side panels / on tall phones the talk strip under the field |
| `flash` | the screen canvas, after the field | cover the field's rectangle, no more than 3 a second, softer if `v.calm` | white at `alpha = G.flash` |

The white wipe at the very start (0.8 s) and the wait before it are always today's. `c` comes with the identity transform, alpha 1, source-over, smoothing off, textBaseline top; it is saved before and restored after you: keep your own save / restore in balance. The HTML buttons (BOMB, pause, EXIT) stay HTML; their places are in `v.screen`; while a skin is on, `.qs-ov` has the attribute `data-skin="a"`, so a `<style>` of yours can dress them (looks only, not size or place).

**Files:** `v.base` is the folder of shmup.js, ending in `/`; an atlas is `v.base + '../shmup32/a/atlas.webp'`. Never write a path from the root and never read `location.search`: the site also ships as a bundle with other paths. Start fetching inside `Shmup32()`, not when the file loads.

## What you cannot do, and what drops you
- **The game does not notice you.** You are called after the simulation's steps, never within one, and get copies refreshed before each paint: writing into them changes nothing. `Math.random` is a generator of your own while you are called. In callbacks of your own (an image's onload, a timer) use `v.rand()`: there `Math.random` is the game's.
- Do not touch the page's DOM, `window.__qs`, keys or sound; that is not policed, it is just not a skin's business.
- **Dropped, with today's look from that same frame on**, and one `console.warn('shmup: skin a dropped: ..')`: the file is missing or broken; no object returned; anything throws (so: throw in `ready` if the atlas fails: then the game is played in `0` without waiting out the 4 s); far too slow: more than 32 ms (`DROPMS`) of script in most of 90 frames. **Slow**, over 16 ms (`SLOWMS`) in most of 90 frames: it stays to the end of that game (no change of look in the middle of play for a machine that is merely busy), is noted (`noted`), said once on the console, and not picked there for 30 days. `?shmup32slow=1` switches both off, for slow test machines. Not `ready` in time is not a fault: it is only not in this game.
- Paints and steps are not one to one: at 120 Hz some paints have `v.dt` 0, on a slow machine 2 or more steps pass between two. Animate with `v.t` / `v.dt`. While paused there is one paint and then none.

## The view
Units: field units, 360 x 480, origin top left, y down, seconds, angles in radians (0 = right, PI/2 = down).

- `W, H` 360, 480 · `scale` · `font` (`'"Press Start 2P", monospace'`; sharp at multiples of 8 px) · `n` paints since on · `t` seconds of play since the start · `dt` since the last paint · `now` real seconds · `calm` reduced motion · `loop` 1 or 2 · `mult` score multiplier · `stageName` · `credit` · `legend` (key help, 6 strings)
- `G`, the state: `mode` 'play' | 'continue' | 'gameover' | 'outro' | 'ending', `stage` 1-2, **`st` stage time in s (stands still at a boss)**, `hold` (true at a boss), `scroll` (+9 a second, 0.4x at WARNING, 4x flying off; never stands still: use it, or `t`, for the ground), `score, hi, lives, bombs` (0-6), `chain, gauge` (0-1, chain time left), `maxChain, cites, kills, continues, weapon` 0 red 1 blue 2 green, `level` 1-4, `speed` 0-3, `rank`, `paused, wipe, flash, shake` (0-1.2, fading 1.6 a second), `cardT` (counts down from `cardDur`), `cardTitle, cardSub`, `warnT` (counts down from 4.4), `warnKind` 1 | 2, `contT` (the count is ceil - 1), `who, say, sayLines` (wrapped at 34), `sayT` (from 5.5), `sayN` (letters typed so far), `endT, tlb, girderOn, girderY, girderSide`
- `P`, the ship: `x, y`; `bank` -1 left .. 1 right, eased; `inv` > 0 cannot be hit (blinks); `dead` > 0 not there; `laser` beam on; `top` where the red beam ends (-10: goes off the top); `flame`; `bombT` counts down 1.9 → 0, `bombX, bombY` where it was let off; `holdT, shotT, cd`. **Hit point: 2 units round x, y** (plus the bullet's own radius). Shown today while `laser` or `keys.focus`
- `keys` `l r u d fire focus touch`
- `bullets` (enemy fire): `n` 800, `live`, arrays `on, x, y, vx, vy, type, rot`. `on[i]` is 0 or 1; look at all n. `type` even = pink, odd = blue; 0, 1 small round (hit radius 2.2, drawn 9 wide today), 2, 3 big round (4.2, 15 wide), 4, 5 needles (1.9, 15 long), `rot` 0-15 the needle's direction in sixteenths of a turn. `hit[type]` the radii
- `medals`: `n` 320, `on, x, y, vx, vy, pull` (1 = flying to the ship) · `shots` (yours): `n` 140, `on, x, y, vx, vy, kind` 0 red 1 blue 2 green
- `enemies[0..63]`: only `on` is kept up while off. `i` the slot, **`id` a serial number, new for each enemy: keep your own per-enemy state by `i` and start afresh when `id` changes**; `type`; `x, y`; `hw, hh` half the hit box; `hp, mhp`; `t` age; `flash` > 0 just hit; `path` ('down fall sine dive arcR arcL hover drift'); `ty` hover height; `stay` when it leaves; `vx`; `drop` what is in the box; `ft, ft2, ft3, ft4` seconds to its next volleys (≤ 0: now; recoil and wind-up from these); `a` spin or attack time; `n, x0`; bosses: `boss, phase, lt` > 0 resting and invulnerable after a phase break (from 1.8), `dying` > 0 counts down to its end, `snd, a2, fired, shut`; `def` name, hp, score, phases, taunts (frozen; also as `types[type]`)
- `boss`, `target` (what the panel names): one of `enemies` or null · `pickups[0..7]`: `on, kind` 'W' (colour changes: `floor(t / 1.1) % 3` is the weapon it would give), 'P', 'S', 'B', '1'; `x, y, t` · `texts[0..19]`: `on, s, x, y, life` (0.9 → 0)`, col` · `rings[0..13]`: `on, x, y, r, life, ml, col` (the shock waves of today) · `sparks`: `n` 420, `life, max, x, y, vx, vy, col, size` (`sparkCols[col]`), `stars`: `n` 120, `x, y, depth` 0-2
- `locks` blue laser: `n` enemies held, `i[k]` their slots (0: two short stray arcs) · `beams` loop 2's last boss: `a0, a1, lethal, alpha, x, y`
- `weapons[w]` `{name, col}` · `rand()` 0-1, `rnd(a, b)`, `mk(w, h)` a canvas, `fmt(n)` 1,234, `wrap(text, letters)` → lines
- `cover(e, k, o)` places journal cover k (0-5) of THE IMPACT FACTOR into o.x, o.y
- `old(c, 'enemy', i)` / `old(c, 'beams')` draws today's enemy or boss in slot i, or the beams, on your canvas: `c.save(); c.scale(v.scale, v.scale); v.old(c, 'enemy', e.i); c.restore()`. For stage 2 under your own sky
- `screen` (canvas pixels): `w, h, dpr, x, y, fw, fh` the field's rectangle, `u` its scale, `narrow`, `band` height left under it, `bandSay` (the talk goes there), `bandChars`, and the buttons `bomb, pause, exit` `{x, y, w, h, on}`. In a 1280 x 900 window: canvas 1178 x 663, field 488 x 651, panels 345 wide

## Events
`v.events[0 .. v.nEvents-1]`: what happened since the last paint, oldest first, read them in `tick`. The records are reused: copy what you keep. Up to 1024; `__qs.sim(20)` can lose the oldest, and brings old news: skip what has `v.t - e.t` over a second. Fields: `type, t, x, y, a, b, n, s, s2`.

| type | when | a, b, n | s, s2 |
|---|---|---|---|
| `on` | first paint, and after a restart: forget everything | | |
| `shot` | a volley leaves the ship | weapon, level | |
| `hit` | a shot lands: kind 0-2 the shot's colour; 10 red, 11 blue, 12 green laser (some 20-40 a second while it burns) | kind, enemy slot | |
| `deflect` | a shot hits a boss that cannot be hurt now | slot | type |
| `fire` | enemy bullets leave a muzzle at x, y | angle of the first, bullet type, how many | |
| `spawn` / `boss` | an enemy / a boss appears | slot, id | type |
| `kill` | an ordinary enemy destroyed | size 1-3, slot, score | type ('bracketR' for the red one), what it drops |
| `boom` | an explosion where today's is: with every `kill`, and many round a dying boss | size 1-4, 1 = one of several at once | |
| `phase` | boss: a phase ends (the picture of it breaking) | the new phase, slot | type |
| `bossBreak` | boss: last hit, it starts dying | seconds until the end (2.6 THE TYPESETTER), slot | type |
| `bossDead` | boss: the final explosion | half width, slot | type |
| `cancel` | the screen's bullets vanish | how many, 1 = into medals (they are new in `medals`, where the bullets were) | |
| `bomb`, `bombEnd` | | bombs left | |
| `drop`, `pickup` | a pickup appears / is taken | slot / weapon, level after it | kind, text shown |
| `medal` | a citation is taken | points, total | |
| `dead`, `respawn` | the ship is lost / back | lives left | |
| `extend`, `chainLost` | | lives / the chain lost | |
| `say`, `card` | a message, a card (stage, MID-BOSS, STAGE CLEAR) | card: seconds | who, text / title, subtitle |
| `warning`, `stage` | | seconds, kind / the stage begun | |

## Stage 1, for the painter
| type | hit box | hp | what it does |
|---|---|---|---|
| `pen` | 8 x 18 | 3 | sine and dive; one aimed bullet from y + 8 |
| `staple` | 14 x 8 | 2 | crosses in an arc in files of 6-8; every third shoots |
| `query` | 12 x 16 | 10 | hovers 6.5 s; fans of 3 every 1.5 s |
| `bracket` | 10 x 20 | 16 | pairs, the red right-hand one has `a2 === -1`; rings of 10 every 2 s |
| `bubble` | 28 x 22 | 60 | hovers; two-armed spiral every 0.14 s along `a`, a fan of 5 needles every 2.5 s |
| `box` | 20 x 16 | 12 | carries `drop`; does not shoot |
| `typesetter` | 140 x 68 | 1500, 1700 | below |

Times (`G.st`): pens 3.5, staples 8, box 11.5, queries 13, message 15, brackets 20, bubble 27, bubbles 44 and 45, PRODUCTION's message 57, boss 60, clear card 61.5, stage 2 at 66 (st stands at 60 until it is dead; the whole stage is about 100 s).

THE TYPESETTER (156 x 88 today, centre `x, y`, rests at y 84, sways 62 either side of the middle; comes in 42 units a second). Phase 0, a cycle `c = e.a % 6.6`: until 3.2 needle fans every 0.52 s from the two ends in turn, x -72 when `e.fired` is odd, +72 when even, y + 34; from 3.2 to 6.2 the carriage return (`e.snd` true): a broken line swept from y + 20, five bullets of every eight, direction `PI * (0.14 + 0.72 * (0.5 - 0.5 * cos((c - 3.2) / 3 * 2 PI)))`; then a breath. Phase break: `e.lt` 1.8 → 0, nothing hurts it. Phase 1: every 1.5 s a curtain across the whole width at y + 40 with a 60-wide gap at `e.a2` (moves at each curtain, marked by a green ring), every 2.4 s three aimed needles from y + 26, every 3.3 s a ring of 8 big ones from y + 10. Death: `e.dying` 2.6 → 0, explosions every 0.09 s.

## Tools (nobody needs the site on port 4321 for the first two)
- `QUEST_GPU=1 .dev/with-chrome.sh node .dev/shmup32/shots.mjs a` : all moments, contact sheets, and speed if there is time (else run `shots.mjs a speed`). A run may take 170 s and there is a queue: it stops after 120 s and names what is left, the word `more` does the rest. `shots.mjs list` the names; `only=mid-dense,laser`, `set=weapons`, `today` (no skin, same moments), `calm`, `dpr=2`, `speed`. It works from the files in `assets/`, or from any file: `shots.mjs path/to/try.js`. Output in `.dev/tmp/shmup32/shots/<skin>/`.
- `node .dev/shmup32/hook-test.mjs` after any change to shmup.js: no browser, some 5 minutes on a quiet laptop (parts: `same`, `skin`, `looks` = the two real files, `fail`; `run=2,5` some runs only). `node .dev/shmup32/pick-test.mjs`, 15 s, for the pick, the fetching and the wait. `QUEST_GPU=1 .dev/with-chrome.sh node .dev/shmup32/hook-test.mjs pixels` in Chrome (without the graphics card it reads back blank pictures: then its controls fail), `site` on the real page.
- For either look, `[QUEST_GPU=1 .dev/with-chrome.sh] node .dev/shmup32/..`: `whole.mjs <out> look=a|b loop=1|2` a whole game by the bot, every fallback and error counted, pictures kept (`late=9000`, `gone`, `calm`, `phone`, `from=boss|tlb`, `seed=`; control: `skin=.dev/shmup32/example.js`); `soak.mjs look=a|b` (no browser) each boss phase for 20 minutes; `speed.mjs look=a|b [dpr=2]` real frames beside today's look. `bash .dev/shmup32/pictures.sh [a|b]`: 52 numbered pictures of every scene and the contact sheet (`shots/<a|b>/final/`, `sheet.png`).
- By hand: `/?shmup=1&shmup32=a`, with `&shmupstage=mid`, `&shmupgod=1`, `&shmupdbg=1` (`__qs.bot(true)`, `.give('W', 2)`, `.phase(1)`, `.sim(5)`, `.pos(x, y)`, `.skin()`).

## If you change shmup.js
Today's drawing takes a few numbers from `Math.random` between the simulation's own (shake, beams, arcs, a dying boss's tremble), through `dr()`. Under a skin `drawRandoms()` counts what it would have taken and throws as many away. Add a random number to today's drawing and it belongs in both; hook-test.mjs tells you if you forget.
