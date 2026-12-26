# Direction B, RENDERED: design notes

**One line.** The accepted manuscript, a gilded paper rocket with a box man in a grey suit on its back, flies at blue hour over THE GREAT WORKS: a printing machine the size of a country, still running, lit from inside.

## The world: THE GREAT WORKS (stage 1, COPYEDITING)
Seen from high above, tilted a little so that walls and faces show. The sun is almost down, far off on the upper left: a thin warm edge on everything that sticks up. The rest is blue shade, and the light comes from below: lamps, furnaces, ink.
Three depths behind the craft, one in front: the PIT (slow, hazy, huge slow wheels), the WORKS (the painted strip, one piece, never repeated until the boss), CLOUDS over it (two layers, each throwing its shadow), and now and then a dark girder or cloud that passes over the craft's heads.

| stage time | what is below |
|---|---|
| 0 - 9 s | THE GATE. Cloud tops, gold on one side. A gilded ring gate on a floating pier with runway lamps: the manuscript is accepted. The first towers come up through the cloud |
| 9 - 24 s | SORTS CITY. A city of lead type: every tower is a piece of type, its letter standing on the roof; streets full of small lamps and carts, low roofs, wires, a round square with a gilded & |
| 24 - 38 s | THE INK CANALS. Three canals (blue, magenta, yellow, all kept dark) from round tanks through locks, pipes and pump houses to a basin where they run black |
| 38 - 54 s | THE WEB. Printing cylinders as wide as the screen; white paper runs from one to the next with the lines already on it; gear trains at both sides turn |
| 54 s - the end | THE FOUNDRY SHAFT. The floor opens: a deep well between two walls of machinery, lead glowing in channels, catwalks. It repeats, quietly and darkly, for as long as THE TYPESETTER lasts |

## Stage 2, PRODUCTION: the night side of the Works
The ship runs on up the shaft (while STAGE 1 CLEAR stands it gathers speed so that the next beam of the shaft is the foot of the second strip: no cut, no fade) and out over its dam. Night: moonlight cold and steep from the upper left, all warmth from lamps.

| stage time | what is below |
|---|---|
| 0 - 12 s | THE DAM. The top of the shaft, two domed towers, three sluices, water falling into the foundry and turning to steam |
| 9 - 28 s | GALLEY HARBOUR. Black water; galleys, rowed, whose sails are marked-up galley proofs and whose cargo is type; warehouses; skiffs with lanterns; THE LOUPE, a magnifying glass the size of a square, lying on a sheet: ERRORS |
| 27 - 47 s | THE MINT. Four walls, four gates, four padlocks: behind the first a queue of authors, behind the second the strong room's door, then domes, then the takings in heaps. A trickle of coins runs uphill |
| 46 - 67 s | THE EMBARGO FIELDS. Snow. Papers in ice caskets, row on row, each with a red stripe; a clock in the ground that runs backwards; dishes, a launch pad, search towers |
| 67 s - the end | THE CALCULATOR. Where the impact factor is worked out: registers whose drums only count upwards, a keyboard with ERR in red, a pair of scales, Q4 to Q1 set in the floor. It repeats for THE IMPACT FACTOR (1920 pixels) |
| PEER REVIEW | THE CHAMBER, seen from straight above, turning slowly: ring on ring of benches, a green lamp at each place, and nobody has a face |
| outro, ending | morning over the harbour (first loop); in the second the chamber dissolves in warm light and you fly on over the Mint and the snow, and stay above the fields for the ending |

| who | as a machine |
|---|---|
| fee | a gold pound coin in a red winged ring, jet behind, spinning about its axis |
| paywall | a flying brick wall with a padlock and five barrels, a rotor at each end; under 55% bricks are gone and the works show |
| embargo satellite | a brass drum with a dish, one solar wing, one wing with hazard stripes; its ring of ports turns with its fire |
| galley proof | a small galley, three pairs of red oars, the sail a corrected proof, a gilded ram; under 55% the sail is torn |

They come apart: walls, padlock, wings, bow and stern turn, shrink and darken as they fall; over the harbour they splash (`WKOF`, `wrecks` in `night.part.js`).
**The bomb** is a printer's flower: twelve folded pen nibs, red enamel and gold, round a seal of red wax with a pilcrow; two of them turn against each other over the sky (`bloom`, `bheart` in `models.h`). On the panel it is the same flower, small.
The two last talkers' portraits are put together from the bosses' own pictures (`faces.sh`).

**Pictures that come late.** Stage 1 needs fx, lit, ui, spr, sky, strip, pit. The rest (`LATE`: spr2, strip2, hall; `BOSSFILES`) is asked for 1.5 s into a game and taken in one step a paint. If something is missing, the shaft goes on, older craft stand in (`STAND`), a rough machine stands in for each boss (`bossPlain`). A picture that comes in mid-fight is never faded in over what flies: only the ground fades (`fade`, right after `ground()`), a boss changes behind an explosion. Try it: `MISS=strip2,spr2 node soft.mjs ..`.

**Never over a bullet.** The name of a stage (`nameCard`) is drawn by `world()` under everything that flies. The boss's name and life (`bossBar`) are the only thing on top, one strip along the upper edge. Our ship's staples and the like get a dark line of their own.

**Why the last bosses belong to it.** The same sun from the upper left and cold rim, the same red enamel, blue steel and gold as THE TYPESETTER, the same fire, smoke and falling pieces, a soft shadow down and to the right. THE IMPACT FACTOR hangs over the floor of the machine that works it out, so that floor is kept two steps darker than the other places (`AIR2`, the last two rows) and its numbers never compete with bullets. PEER REVIEW is the one white thing in the picture, in a brown hall. PHASE BREAK is written in white, because it stands on fire.

**Bosses 2 and 3** are `bosses.h`, `bosses.cpp`, `bosses.sh`, `bosses.pack.mjs`, `bosses.part.js`. The skin calls `bossTick(v)`, `bossShade(c, e)`, `bossFall(c)`, `bossImpact(c, e, v)`, `bossPeer(c, e, v)`, `bossBeams(c, v)`; `IM[BOSS0 + k]` is file k of `BOSSFILES`. `pack.mjs` compresses their two sheets from `.dev/tmp/shmup32/b-bosses/out/`: after `bosses.pack.mjs` always run `faces.sh`, then `pack.mjs`.

## The cast: jewel-like machines, all lit by the one sun from the upper left, with a cold blue edge at the lower right
| who | as a machine |
|---|---|
| the ship | a rolled manuscript with gold bands, ribbon and seal, a pen nib for a nose, white enamel wings, two engines; the hero on his back on it, face to us as in his portrait: blond hair at the top, blue glasses, red tie blowing back. Five banks |
| its options | brass inkwells, square shoulders, 20 x 28; the weapon's colour only in a drop of 5 pixels (orange for red, so that nothing of ours is pink), one more pair with power |
| red pen | a lacquered ballpoint rocket, gold clip and band, chrome fins, turning about its axis |
| staple | a chrome staple with a blue eye, flapping its two legs |
| query | a gold question mark with an amber tube in it, its dot a lantern in a turning ring |
| tracked change | a tall bracket of gunmetal and enamel, green left hand, red right hand, with a turbine at its waist |
| comment bubble | a speech bubble as a yellow armoured airship, three glass domes that light in turn: somebody is typing |
| supplementary material | a cardboard crate with brass corners under two rotors, the pickup's colour in its window |
| THE TYPESETTER | half the screen: a typewriter grown into a battleship. Paper in a sliding carriage, keys that strike, a type basket round one furnace eye, a turret at each end, gear trains. It breaks: phase 2, the left turret and arm come off and fall, cover gone, furnace open; under 35% the right turret is a stump and the plates burn; dying, it tears in two along a crooked line, the carriage slides off, the halves sink |

## One key a place
gate rose and gold · city deep blue with amber windows · canals navy with cyan, magenta, ochre · web bottle green lamps on cream paper · foundry red-brown and black. Set in `world.cpp` (`light()`), and in the haze of `skin.js` (`AIRS`). Each place is rendered in its own light, `join.mjs` lays the pieces over each other. The city has no wall at its foot: it dissolves into the cloud (`S.fade`).
The foundry repeats after 2560 pixels: two different pieces, so that 40 seconds go by before a repeat.

## Colour and reading order
1. their bullets: white core, saturated pink or blue, a dark line round it. All collars are laid down first (`bdim`, `bnk`), all bullets after. With more than 70 bullets fire, beam and flashes step back (`crowd`). Nothing else in the picture is pink or bright blue at that size
2. the ship, white and gold
3. their craft: red, yellow, chrome, gold; full contrast
4. fire: orange to brown smoke, always under the bullets
5. the world: indigo, slate, teal, dim brass. Never lighter than a mid tone, its lamps small and amber

## Light
Sun warm from the upper left and high; sky fill blue-violet; a cold rim from the lower right; lamps in the models light their own plates. Explosions, muzzle flashes, the laser and the bomb lay additive light on the world and on nearby craft. Every craft throws a soft shadow down and to the right, on to the Works.

## How it is made
`rt.h` is a path tracer in one file of C++ (no libraries but zlib); `kit.h` materials, studio, our own slab-serif letters; `models.h` the craft; `world.cpp` the strip, the pit; `fire.cpp` explosions, smoke and clouds as volumes; `pack.mjs` atlases and frame table; `skin.js` the drawing code. `build.sh` makes everything.
`rec.mjs` takes stills and films. `prefers-reduced-motion`: our shots at half strength, no muzzle flash, a still engine flame, no shaking, hits tint and do not blink.
`night.h`, `night.cpp`: stage 2, cast and places. `bakeall.sh 2.5 night` renders the second strip and the hall (some 5 minutes with 3 threads), `bake raw 2.5 'fee,paywall,..'` its craft, `join.mjs .. night` lays the pieces over each other.
Sizes: all of `assets/shmup32/b/` under 2.5 MB; the switches are `SQ`, `SQ2` (strips), `BQ` (bosses) and the table `Q` in `pack.mjs`. `../speed.mjs look=b` measures real frames beside today's look. Every picture is asked for with a hash of its content behind the ?, put in by `pack.mjs`: a new build is a new name.
`shmup.js` never draws anything in this look: `view.old` is not called and no layer returns false. Three checks after a change:
- `../whole.mjs <out> look=b loop=1|2` (Chrome): the bot plays a whole game without a jump, stage 1 to the ending and on into the next game; it counts every fallback to today's drawing and saves a picture every few seconds. `late=9000`, `gone` (404), `calm`, `phone`, `from=boss|tlb`. Control: `skin=.dev/shmup32/example.js` must be counted.
- `../soak.mjs look=b` (no browser, 1 minute): each boss phase for 20 minutes with nobody shooting. It exists because an angle that only grew once gave a picture number below zero after 128 s of the red phase, and the look was dropped: reduce an angle first (`TAU - a % TAU`), never add "enough" turns.
- `node ../hook-test.mjs looks only=b`: the simulation is the same.
`build.sh` works from an empty `.dev/tmp/shmup32/`; only `soft.mjs`'s letters need the font in `.dev/tmp/shmup32/b/font/`, and it goes on without.
