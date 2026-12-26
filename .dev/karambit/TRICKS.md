# How to write a trick

The rules are in CONTRACT.md. The engine is `assets/js/karambit.js`; all tricks are in `assets/js/karambit-tricks.js` (three `push` sections: the first ten, half A, half B, joined 12-26). Read two or three (`twotailed`, `salami`, `followup`) beside this page.
Try a new one in **`.dev/karambit/try.js`**: the test bench loads it after the site's tricks, the site does not know about it. A key that is taken twice: `test.mjs map` says so. When it is good, move it into the tricks file and delete `try.js`.

## A whole file, with one trick
```js
(window.KarambitTricks = window.KarambitTricks || []).push(function (K) {
  'use strict';                                                     // ES5: var, function; no arrow functions, let, const or template strings
  var B = K.B;
  var props = {
    a_mug: function () { return B.mesh([B.cyl(0.09, 0.1, 0.2, 10, 0xe9eef8), B.box(0.03, 0.12, 0.03, 0xe9eef8, 0.14, 0, 0)]); }
  };
  var sounds = {
    a_plop: function (X) { return { use: 'something falls into tea', len: 0.1, level: 0.48, mix: -29, vary: 0, gate: 0.05, poly: 2, variants: 2,
      make: function (c) { var s = X.tone(c, 0.08, 'sin', X.env([0, 500, 0.06, 200], true)); X.amp(c, s, X.perc(0.002, 0.02)); X.add(c, s, 0, 1); } }; }
  };
  var tricks = [
    { key: 'KeyY', id: 'a_example', name: 'EXAMPLE', dur: 1.4,
      props: { a_mug: [0, 1.4] },                                   // on the stage from 0 to 1.4 s
      rows: [                                                       // [time, what is reached at that time, how]
        [0.2, { pre: 'open', hy: 0.1 }, 'out'],                     // the hand opens and rises, 0 to 0.2 s
        [1.0, {}],                                                  // nothing moves until 1.0 s
        [1.1, { pre: 'fist' }, 'snap']                              // it closes, 1.0 to 1.1 s. The way home is made by the engine
      ],
      lanes: [[                                                     // the mug has its own rhythm
        [0, { 'a_mug.x': 0.6, 'a_mug.y': -0.8 }], [0.3, { 'a_mug.y': 0 }, 'back'], [1.0, {}], [1.4, { 'a_mug.y': -1 }, 'in']
      ]],
      fly: [[0.25, 1.0, { h: 0.5, turns: 1, axis: 'z' }]],          // thrown at 0.25, caught at 1.0; toss and catch are heard by themselves
      ev: [[0.4, 'a_plop']] }
  ];
  return { props: props, sounds: sounds, tricks: tricks };
});
```
**Names of props, sounds and ids are one list for all tricks** (`a_`, `b_` are the two halves' prefixes; take `c_` for new ones). `test.mjs map` reports what is there twice.

## Where things are
The **stage** hangs from the camera. Origin: the left hand at rest. x right, y up, z towards the player. Degrees; `spin` in turns. Units are the hand's:
- hand 0.22 wide, about 0.4 high with straight fingers; knife 0.62 to 0.75 long; at rest its blade ends at about x 0.6
- picture at 16:9: x from about -0.8 to +2.2, bottom edge at about y -0.42; crosshair at about (0.71, 0.345); the paper hand at about x 1.4
- the forearm comes from below on the left. A prop there is hidden by it: keep the hand on the left (hx 0 to -0.4) and the prop to the right of it (x 0.2 to 0.6, y -0.1 to 0.15). Things come in from y -1 and leave to y -1.1
- narrow windows and phones see less on the left; nothing that matters left of x -0.5

## Channels
| | |
|---|---|
| `hx hy hz` | place of the hand |
| `hrx` | negative: fingers tip away from him, into the picture (-90: pointing at the fight) |
| `hry` | twist of the forearm: 0 he sees his palm, 180 the back of his hand |
| `hrz` | lean in the picture, + is to the left |
| `f1 f2 f3 f4` | index to little finger: 0 straight, 1 closed |
| `th`, `sp` | thumb 0 out, 1 over the fingers; fingers spread 0..1 |
| `kx ky kz krx kry krz` | the knife, relative to what carries it. `krx: 180` turns the hook down |
| `spin` | turns round the ring |
| `pv` | what these angles turn about: 0 ring, 0.5 middle, 1 tip |
| `ks`, `gl` | size of the knife; the glint along the edge, 0..1 |
| `'prop.x'` `y z rx ry rz s` | a prop |

At rest: hrx -30, hry 24, hrz -14, f1 .62, f2 .86, f3 .9, f4 .94, th .72, everything else 0.
`pre:` puts in a whole hand, single channels beside it win: `idle fist open cup point`, `away` (index finger points at the fight: a spin is a full disc), `up` (points at the sky: a spin is a rotor), `tray` (flat, palm up), `thumb` (thumbs up).

## Rows
- `[t, {..}, ease]`: these channels move from the row before (in the same list) to arrive at `t`. A channel that is not named stays where it is. `{}` is a hold. One channel with its own ease: `hy: [0.2, 'bounce']`.
- `lanes: [[rows], [rows]]`: more lists, each with its own "row before". A channel belongs in one list only. `on` belongs in `rows`.
- The end: during the last `back` seconds (default 0.26) all goes home by itself. End your last row at `dur - back` or before. An angle goes home the shorter way, `spin` to a whole turn.
- Eases: `lin in in3 out out3 io` | `snap` (there at once, settles) | `back` (a tenth too far) | `anti` (draws back first) | `spring` (rings) | `bounce` | `hold` (steps at the end).
- **Weight**: a small move against the direction first (0.08 to 0.14 s), the move itself with `in` or `io`, then `snap` or `back`. Hand first, knife after it. A catch dips the hand by itself.

## What carries the knife: `on`
`grip` (default) | `ring` (on the index finger) | `f2 f3 f4` (the ring on that finger) | `tip` (balances on the index finger tip) | `palm` | `right` (at the paper hand) | `free` (kx ky kz are stage coordinates).
An `on` row changes the carrier at its time and sets the k-channels to 0 unless it names them. The engine blends over the change (about 0.1 s); keep the two places close or use a throw.
**Throws**: `fly: [[t0, t1, { h: height, x: sideways bulge, z, turns, axis: 'x'|'y'|'z'|[x,y,z], ease, to: carrier (default grip), quiet: true }]]`, from wherever it is at t0 to where `to` is at t1.

## Everything else in a trick
- `key: 'KeyR'` or a list. `name`: capitals, at most 28 letters. `dur`: 0.9 to 3 s, flair 1 to 1.8. `pace: 1.1`: the whole trick a tenth faster, its times stay as written. `back`. `quiet: true`: no whirr of its own (it is made from the speed of the ring). `auto: false`: never starts by itself.
- `out: ['wheel', 2.2]`: how a trick with a prop ends: at that time the ring turns once more while the card falls. Kinds `whirl wheel rotor toss over roll flip`; neighbours should differ. A third number `['toss', 2.45, 1.3]`: from 1.3 s on the ring turns slowly on the finger while the card is looked at (`outx`: where the hand is then, default -0.34). Rows after that time are dropped, `dur` is made long enough, `back` is 0.18.
- `fit: [size, up]`: the whole trick held smaller and higher, so that its lettering is above his warning (11 to 17 % of the height) and his bar (3 to 8 %). `read.mjs` measures it; while somebody talks in the box the engine does more by itself.
- `bare: true`: no streaks behind a fast blade.
- `ev: [[t, 'sound' or 'glint', { rate, gain, pan, delay }]]`. `toss catch snap clack thud tick` also nudge the hand; `snap` gives a glint.
- `props: ['a_mug']` (all the time) | `{ a_mug: [t0, t1] }` | `{ a_mug: { t: [t0, t1], on: 'stage'|'hand'|'knife'|'right', fade: 0.09 } }`.
- `fn: function (p, t, k, dt)`: every frame after the rows; change the pose `p.hx += ..`, move parts of props. It must depend on `t` only (not add up from frame to frame), make no objects, use no Math.random.
  `k`: `u(t, a, b, ease)` 0..1 through a..b | `bump(t, a, b)` up and down again | `wave(t, hz, phase)` | `clamp lerp E` | `rnd()` our own random numbers | `mem.n` one number, 0 at the start | `prop('a_mug')` → `.o` the object, `.part` its userData | `point(v, out)` a point of the knife (`k.TIP`) on the stage | `play(name, o) kick(x, y) glint() say(a, b, secs)` | `knife hand stage right`.
- **Flicks** (keys of the fight): `flick: true`, `dur` 0.25 to 0.42, no name. One small movement; it must read while he is running and not tire after the hundredth time. No props, hardly any sound.

## Building props
- Parts: `B.box(w, h, d, colour, x, y, z, rx, ry, rz)` | `B.cyl(r below, r above, h, sides, colour, x, y, z, rx, ry, rz, colour of the lids)`, stands along y | `B.flat([x, y, x, y ..] convex, anticlockwise, thickness, colour, x, y, z, rx, ry, rz)` | `B.text('REJECT', height, colour, x, y, z, ..)`; `B.width('REJECT', height)` is how wide it gets.
- `B.mesh(part or [parts], { glow: true })` one mesh; `B.group(meshes ..)` for what moves apart: put the parts in `userData` (`g.userData = { lid: lid }` → `k.prop(n).part.lid`), and if a trick leaves them changed, `userData.reset = function (o) {..}`.
- `K.blade` the parts of the real knife, for copies of it (never build a second kind). `K.hands(skin, cuff, right)`: somebody else's hand (part.f[0..3], part.th). `K.palette.hand / sleeve / cuff`: his own colours. `K.shade(colour, 0.8)`. `K.RAMP`: the blade's colours. `K.THREE`.
- As many boxes as you like in one mesh; few meshes. No materials or lights of your own. Colours light enough for the red sky: nothing below about 0x502020. Letters at least 0.09 high, or nobody reads them.

## Sounds
There are: `draw snap catch toss whirr tick clack clatter slice paper tear peel crunch spoon scratch pop boing ding whoosh rotor slide thud clap pour`. Take these where they fit, with another `rate`. A new one as in the example; helpers of `X` in `.dev/sfx-contract.md`. `mix` -25 to -31 dB, no tone above 2 kHz. Then
`node .dev/karambit/sound.cjs` (no Chrome; `--wav dir` to write them out): every line without `!`.

## Looking at it (one Chrome at a time; the wrapper waits its turn)
```
export QUEST_GPU=1
.dev/with-chrome.sh node .dev/karambit/strip.mjs KeyY                 one trick, by key or id  -> .dev/tmp/karambit/strips/<id>.jpg
.dev/with-chrome.sh node .dev/karambit/strip.mjs Digit1 Digit2 F5     several in one run; or a group: letters row mods top pad flicks all
   --n 16 frames  --cols 4  --w 380  --from 0.4 --to 0.9 a part of it, closer  --full the whole picture
   --q "clears=12" Snake's glove, "clears=20" the Chief's  --bfg  --phone
.dev/with-chrome.sh node .dev/karambit/test.mjs map                   every key and its trick, what is free, doubles, names that are too long
.dev/with-chrome.sh node .dev/karambit/read.mjs [ids]                 how low the lettering is, and what stands in front of his warning: LOW
.dev/with-chrome.sh node .dev/karambit/stills.mjs <dir>/ "name|clears=5|KeyL|1.4|3"      whole pictures from real fights
.dev/with-chrome.sh node .dev/karambit/twins.mjs                      which tricks look most alike (measured on the picture; two jokes that are the same you must find yourself)
.dev/with-chrome.sh node .dev/karambit/test.mjs keys|mash|speed       after a change; all parts are named at the top of test.mjs
.dev/karambit/sheet.sh                                                a strip of every key -> shots/sheet.png
.dev/with-chrome.sh node .dev/karambit/movie.mjs                      sixteen seconds of play -> shots/tricks.webp
```
A run has 170 s and takes about 1.5 s for each trick. If it says that the knife was put away, the fault stands beside it.
strip.mjs prints how much of the picture is covered (limit 15 %) and for how long the crosshair is (limit 0.3 s at a time); `TOO BIG` or `CROSSHAIR` means change it. The streaks do not count.

**Done** is a trick whose joke somebody sees in the strip without having read its name. Common faults: the prop is behind the arm; the knife is seen edge-on (turn hry or krx); all moves at once; it ends before the point has been made (hold it for 0.3 s); it looks like the one next to it.

## Taste
Half of yours real flair, half silly, mixed over the keyboard, so that neighbours differ. Dry academic humour; the name is half of the joke. Nobody is hurt: no blood, no threats, nothing at throat or wrist, not his own fingers either. Nothing copied from a game.
Flair must differ in what one **sees**: plane of the spin (disc, rotor, towards him), finger, direction, speed, number of turns, place in the picture, one long throw or three small ones.
A joke once: no P value, sign or punch line that another trick has. Where it suits, the key gives the joke: Digit1 one turn, Digit5 P < 0.05, Digit0 the null result, Backspace takes the trick back, Escape finds no way out, F1 asks for help, Slash, Tab, CapsLock, Delete, Home, End.

## The keys
None is free: `KEYS.md` is the list for people, `test.mjs map` prints it from the code. 100 keys, 95 tricks (F14 to F18 share with PrintScreen, ScrollLock, Pause, Insert and ContextMenu), and 13 flicks for the keys of the fight. A key nobody has heard of (the extra ones of Japanese keyboards) borrows a trick, always the same one.
PrintScreen acts on its way up: Windows reports nothing else.
