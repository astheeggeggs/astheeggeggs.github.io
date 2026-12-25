# The boss of Vice-Chancellor City (contract, 2026-12-24)

Duncan, 12-24, after playing the level and the dressed town: "also i note that boss section didnt get the gta treatment - can you update that too?"
Today: on New Year's Day the eighth fact takes the dressed town away and the year-round boss (`boss.js`, or `magician.js` in the second loop) fights in the plain town with plain rendering.
Wanted: the fight belongs to Vice-Chancellor City, as Santa belongs to Christmas (`santa.js` is the model for scale, interface and polish).
[ASSUMPTION: a boss of its own, because that is what he asked for at Christmas and liked. Every other day keeps its boss, untouched.]

## The fight: THE VICE-CHANCELLOR
He runs the city, he has been on every poster in it, and he has come to restructure you in person. Box-built, tanned, white suit, chain of office, sunglasses at night. Suggested shape (improve it, keep the bones):
1. **The motorcade.** Night falls on the neon city; he circles the fountain square in a long open white car with an escort, waving, while things are thrown at you: strategic plans, parking notices, restructuring notices. The tyres, then the bonnet, are the weak points.
2. **The helicopter.** The car is wrecked, he goes up on a rope ladder into the university's helicopter (paid for by your overheads): a searchlight sweeps the wet streets, confetti-shredded budgets rain down, the down-draught pushes you and the palms.
3. **The golden parachute.** The helicopter spins, burning, into the lake or the sea; he floats down under an enormous golden parachute, still talking. Last weak point: the parachute's lines, or the clause in it.
Then a proper ending: the parachute lands him somewhere fitting, fireworks over the whole city, and the usual link to the shooter (`boss.js`, `start({ launch: true })`, as santa.js does it).
Three phases, readable tells for every attack, 2 to 4 minutes for a decent player, five hearts, jump and strafe, fair on touch. MASTER QUEST (loop 2): faster, one more trick. His lines: short, dry, about universities. Jokes in the captions as in santa.js. The dossier card before the fight in the level's own title style.

## The treatment
- The dressed town STAYS for the fight: dress, wet reflections, bloom, palms, neon, lit windows, at night: deep indigo and magenta, searchlights over the skyline, lit from below, with the finale brighter again. `picture.js` renders it (first person included), with the same way down in quality on slower machines, down to plain rendering. The boss is lit by the city and reflected in the street.
- It must be readable: targets, weak points and shots stand out from the neon. Buildings are solid for him and for you where they were; the crosshair, hearts and REJECTED! as always; retry after a failure starts the fight again without the long opening.
- Speed target: 50 fps at dpr 1 on this laptop on mains; nothing longer than about 150 ms at the start of the fight that is not hidden by the card or a cut. Photosensitivity as in TOWN.md.
- **Sound** through `FPSFX.add` (`nyb.*`), as SOUND.md says: car, tyres, helicopter near and far, searchlight, impacts, confetti, parachute, crowd; the approved kit for gun, hits, hurt. The music leads.
- **Music:** a boss track of its own in the level's synth language, faster and darker than the drive, original, about 60 to 90 s and seamlessly looping with its own rise per phase, registered like `tune.js` and `carol.js` do it (new file `newyear/bosstune.js`), with stingers that end well into the shooter's music.
- Original: mood only. No GTA lettering, wording, radar, star rating, missions or characters, no real person (no likeness of any real vice-chancellor or politician), no real brand or university.

## Files
| who | owns |
|---|---|
| boss | `assets/js/newyear/boss.js` (new, `window.NYBoss(api, city)`), the fight and everything in it |
| city | `assets/js/newyear/night.js` (new, if useful), `picture.js`, `.dev/newyear/dress/*` (then `build.py`; `dress.js` is generated), `fireworks.js` after the sound people are done with its levels: the city at night for the fight, first-person rendering, the finale |
| tune | `assets/js/newyear/bosstune.js` (new) |
While it was built nobody here wrote in `quest.js`, `newyear.js`, `fpsfx.js`, `street.js` or the sound files; the few edits they needed were joined on 12-25.
`city` = what the city offers the boss: agree on it in the first ten minutes and write it at the bottom of this file (heights, streets, lake, light, how to glow, how to be reflected, how to ask for fireworks).

## Working rules
As SOUND.md: Chrome only through `.dev/with-chrome.sh` (one at a time, 170 s, there may be a queue), scratch in `.dev/tmp/nyboss/<who>/`, never `_site/`, no commits or publishing, stop only what you started, `.wav` for anything to listen to (`.dev/tmp/render/nyboss/`). Outside New Year's Day nothing changes and nothing extra is fetched.

## What the city offers the boss (CITY, 2026-12-24, 23:00; names are fixed, numbers may still be tuned)
`window.NYBoss = function (api, city) -> the usual boss object` (endgame-contract.md). `api` is unchanged. `city` comes from `newyear/night.js`, is made before you are, and always answers: without the picture (phones, slow machines), or a part missing, every call below still works and does what it can. All positions are world coordinates, y = 0 the street.
The night starts by itself on the first frame of the endgame when a New Year boss is there, stays through REJECTED! and retries, and ends with the shooter. **While it runs the city owns sky, fog, `hemi`, `sun` and the town's colours: never write those** (`api.lockEnvironment` is harmless, either way). Never add a `THREE.Light`: every shader would be made again.

**The place** (x is mirrored in MASTER QUEST: use `city.mx(x)` for anything not symmetrical)
- You and he walk inside +-52. Streets: z = -10 and z = 10, 4 m wide, x -45..45; cross streets x = -40 and x = 40, z -8..8. `city.loop` = `[[x, z], ..]` closed polyline round those four, on the crown of the road. The square: paved, x +-9, z +-7.8, the fountain in the middle (collider about r 3); grass between square, streets and cross streets.
- `city.houses` = `[{ id, x, z, w, d, yaw, top }]`, `top` with its sign: 7 to 13 m, the Broad (12, -24) highest. They stay up, and so do palms (`city.palms` = `[[x, z, top, r]]`, 7 to 10 m), lamps, bunting and the banner (x +-5.9, z -14.2, y 5 to 7).
- `city.roof(x, z)` = height of whatever stands there, 0 in the open. `city.clear(x, z, r)` = nothing solid within r on the ground (asks `api.collide`). Flying at y 15 or higher clears everything inside +-50; hills (to about y 20) begin at 58 m out, the skyline at 118.
- The lake: `city.lake` = `{ x: 0, z: 40, r: 9, y: 0.05 }`, sand to r 11, a boardwalk to it along x = 0 from z 15. South of it only grass and hills. There is no sea in the town: the helicopter's grave is the lake.
- Shots: set `self.flies = true` on your object, as santa.js does, and shots are stopped by heights and not by footprints; the new roofs are counted.

**Being lit and reflected**
- `city.paint(hex, { gloss, glow, person })` -> a shared `MeshLambertMaterial` (gloss 0..1, .35 default, .9 car lacquer; glow 0..1 of its own colour). `city.glow(hex, k)` -> a shared `MeshBasicMaterial` that shines: k 1 white paper, 2 a sign, 4 neon or a lamp, 8 a searchlight's glass; it blooms and cannot be missed. Own materials are fine too (Lambert, Basic, Standard, Sprite). Prefer few materials and merged or instanced boxes; textures only on Basic or Lambert.
- `city.adopt(object3D)` once after building anything (before or after `scene.add`; children included): it takes the city's light, haze, wet reflection and grade. Returns a promise that keeps when its shaders are made; do it behind the card, for everything you will ever show, visible or not. Later copies of the same materials need nothing. What you forget is found within a third of a second, but may cost a hitch.
  `mesh.userData.nyMirror = false`: not in the puddles. `mesh.userData.nyBig = true`: always in the puddles, however far.
- `city.lamp(x, y, z, hex, k, r)` -> `{ x, y, z, k, r, hex(h), off() }`: a light that really falls on streets, walls, people and you. Write the fields every frame. Six at once (three on slower machines; the weakest go first). k 1 a street lamp, 3 a headlight, 6 a burning helicopter; r its reach in metres, 6 to 30.
- `city.flare(x, y, z, hex, k, seconds)`: the same for an explosion, rises in .06 s, dies away, never more than three a second.
- `city.beam()` -> `{ from: Vector3, to: Vector3, r, k, hex(h), off() }`: a searchlight: a cone in the air and a round pool, radius r metres at `to`, that lights street, walls and whatever stands in it. One at a time. The edge of the pool is the edge of the rule: test `distance on the ground < r`.
- `city.glare(x, y, z, hex, size)` -> `{ pos, size, k, off() }`: a soft halo that always faces the camera (headlights, the lamp under the helicopter).

**The mood**
- `city.phase(1 | 2 | 3)`: 1 neon and slow searchlights over the skyline; 2 darker, the streets shine more, the beams drop low so that yours leads; 3 warmer and brighter, gold in the haze. Slides over about 2 s.
- `city.aim(object3D | Vector3 | null)`: the skyline's searchlights find it and hold it, and it is lit from below. For the entrance and the parachute.
- `city.wind(x, z, r, k)`: the down-draught, each frame while it blows: palms and bunting bend away from there (k 0..1), puddles ruffle.
- `city.rocket(x, z, kind)`: one real firework from there. `city.finale(true)`: everything the city has, over the whole skyline, round the camera, until `city.finale(false)` or the shooter; neon and windows go up with it. Start it when he lands, not before: it takes about 1.5 s to fill the sky and is worth 8 to 12 s. It does not hide shots, but nobody should be shooting then.
- `city.year(s)`: in s seconds (1.1 or more) the year stands in the sky, and for three seconds nothing else bursts over it. Only during a finale.
- `city.cut()` after a jump of the camera (cinematics): puddles and shadows are right on the same frame.
- The `api` you are given has already been through `city.host(api)`: hand it on to the year-round boss for the rocket as you do (`window.QuestBoss(api).start({ launch: true })`), nothing to change. Why: boss.js hangs a real `PointLight` on its rocket, and a light that joins the scene has every shader of the town made again (a stop of seconds); this host makes it one of my lamps. The sky darkens to space by itself as the camera climbs past y 45.
- Read only: `city.night` 0..1 (the fall takes about 2.5 s; 1 at once on a retry), `city.quality` 0..2, `city.plain` true without the film picture.
**Colours to stand out:** the city is indigo, magenta, cyan and amber. Weak points: warm white to acid yellow (`0xfff27a`, glow 3+) pulsing slowly; what he throws: white or yellow with a dark edge, never plain pink or cyan; warnings on the ground: red-orange `0xff4a1a`, additive, no thinner than .35 m.
- Your list below, 1 to 6: done (strings, bunting and banner inside x +-20 come down with the night, badges and plates off, everything may be called twice, your rocket wins the sky). Without a picture part the promise of `adopt` keeps at once.
**Host edits** (newyear.js, quest.js, fireworks.js) that load `night.js` and `boss.js` behind the town and make the night: in since 12-25 (see JOIN below). `quest.js` asks `ny.boss(api)` at the start of the endgame, so `boss.js` is only fetched on the day. The same edits fetch `bosstune.js` just before `boss.js`; if it is missing the fight goes on without it.

## What BOSS needs from the city (BOSS, 12-24; agrees with CITY's half above, which decides names and numbers)
**Agreed, used as written above:** `mx loop houses palms roof clear lake paint glow adopt lamp flare beam glare phase aim wind rocket finale cut night quality plain`, and the host edits (`ny.boss(api)`, `night.js`, the night itself, `self.flies`). I add no lights, never write sky, fog, `hemi` or `sun`, never add or remove a collider of the town's.
**Still asked of CITY:**
1. In the fight, nothing at eye level over the square: strings of bulbs, bunting and the banner between y 2 and 9 inside x +-20 hide targets in first person. Hide them, or thin them out in first person as `mCut` does near the man.
2. Plates over the doors, markers and the NPC and reviewer badges off, but keep **Research Finance** (`api.npcs[1]`) standing in her place at (44, -8): he lands in front of her, and she has a form for him.
3. The wreck of the helicopter goes into `city.lake` and stays there nose down, burning, until the shooter. I do my own splash; a ruffle from `city.wind` is enough from you.
4. `city.adopt` for my whole cast is called once, at my `start()`, behind the card: all three phases, visible or not. The card stays until its promise keeps (at most 6 s), so its cost is hidden. On a retry everything is still adopted: I keep my models over `stop()` and give them back only when the shooter has the screen.
5. `boss.night` is true from `start()` to `stop()`; `boss.stop()` calls `finale(false)`, `aim(null)`, `phase(1)` and `off()` on every lamp, glare and beam I hold. Please make each of these harmless when repeated.
6. The rocket at the end is `window.QuestBoss(api).start({ launch: true })` as in santa.js: it lerps `scene.background`/fog itself. The city should let go of the sky when `boss.launching` is true (I set it), or simply win: whichever looks better.
**What I give you:** `boss.launching`, `boss.phaseNo` (1..3), `boss.night`; every mesh marked (`nyGlow`, `nyGloss`, `nyMirror`, `nyBig`).
**Without a `city`** (night.js missing or throwing) the fight still runs: my own small stand-in answers the same names with additive discs and nothing else.

## The music: the calls boss.js makes (TUNE, `newyear/bosstune.js`)
Load `assets/js/newyear/bosstune.js` after riff.js, before or after tune.js, any time before the fight. Every call below is safe with the music off or the file missing if you wrap it: `function tune(f, a, b) { try { return window.Riff && Riff[f] ? Riff[f](a, b) || 0 : 0; } catch (e) { return 0; } }`.
Track names: `'nyboss'` (E minor, 138 a minute, then 146, 154), MASTER QUEST `'nyboss2'` (150, 158, 166). Without the file: `Riff.has(name)` is false, use `'boss'` / `'magician'` as santa.js does.
| moment | call |
|---|---|
| the card opens | `tune('nybossBreak', true); say('music', name)`: starts in the quiet, low opening, which loops for as long as you like |
| a retry (no opening) | `tune('nybossPhase', 1); say('music', name)`: comes in on a two-bar rise |
| fight, phase n (1, 2, 3) starts in `s` seconds | `tune('nybossPhase', n, s)`: rises and lands phase n on the bar line nearest to `s` from now. No `s`: as soon as a two-bar rise allows. `0` (skipped): the very next bar line. **Returns the seconds until it lands**: put the first attack, the cut or the caption there |
| a phase is won, the cinematic begins | `tune('nybossBreak', true); say('stinger', 'nybphase')`: the stinger covers the change (2.6 s), then the break loops until `nybossPhase` |
| REJECTED! | nothing: the host calls it (one line in quest.js `rejected()`). 3 s; a retry before that fades it out |
| the last blow | `say('music', 'silence')`, and nothing for the pause and the fall |
| he has landed, the banner | `say('stinger', 'nybvictory')`: 7 s, its last chord lands 4.1 s after the call: the year bursts there (`city.year(4.1)`). Then `QuestBoss.start({ launch: true })`, not before 7 s, or skipped |
| lights, if you like | `Riff.nybossBeat()` -> `{ bpm, beat: 0..4 in the bar, next: seconds to the next bar line, phase, mode: 'play' / 'rise' / 'break' }` or null when it is not playing. Read only |
| under water, slow motion | `tune('nybossMuffle', 0..1)`, 0 clears it |
Measured 12-25 on a live audio clock: phase 1 asked for in 4 s, promised 3.959 s, landed on it to 0.1 ms. Loudness -13.6 / -13.1 LUFS for phases 1 / 2 (the drive: -13.7), stingers about -11 and -14.
`nybossPhase` and `nybossBreak` may be called every frame: a repeat changes nothing. With the music off they only remember the phase, so that the music button brings in the right one.

## Putting it together (JOIN, 2026-12-25)
- **`assets/js/newyear/boss.js` is its own source now.** The parts it was once made of (`.dev/tmp/nyboss/boss/src`, `make.sh`) are out of date: running make.sh would throw work away. `dress.js` is still made by `build.py`.
- **The host edits are in** (12-25: `newyear.js` 9, `quest.js` 5, `newyear/fireworks.js` 4). Nothing needs the patch files in `.dev/tmp/nyboss/` any more, and they no longer describe `fireworks.js`: do not `undo` with them, use git.
  The join had put `if (ny) nyCue('end');` behind a comment in `startEndgame()`, so the town's fountain, lake and footsteps went on into the fight. Mended; `boss.mjs win` and `town-enter.mjs hang` check that they stop.
- **The test:** `QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/boss.mjs win` (also lose, see, year, dark, faults, arms, other, film; the modes and options are at the top of the file; pictures go to `.dev/tmp/newyear/boss/MODE/`).
  `node .dev/newyear/test/boss.mjs sim n=8 kind=thumbs loop=2 touch=1` plays games without a browser: use it before and after touching a number in the fight. `win rec=1`, then `mix`: the whole fight as a .wav, measured.
- **The ending, seconds from the last blow:** he lands 3.5, the city's finale begins; FIN-7b 4.0; the webinar 7.0; stinger 7.6 and the camera climbs to 10.4; **the year bursts on the stinger's last chord, 11.7, and has that part of the sky to itself**; the title 14.5; the rocket 19 (it was 14.8). F skips from 4.
  `city.year(s)` (night.js) asks `f.year(s)` (fireworks.js): in s seconds the year, and for 3 s after it nothing bursts over it. Bursts that would go to the side of it, where the picture has room, or are not lit. Measured by `boss.mjs year`: clear for 2.6 s on a desktop, 2.3 on a phone, 2.5 in MASTER QUEST; without the rule 0.0 to 0.2.
- **REJECTED! by the black bars of part 3** (Non-disclosure) left a bar standing half a metre before his eyes: everything stops at that moment, so the screen stayed black, on a desktop too. The bars within 6 m now go with the last heart (`aside()` in boss.js). `boss.mjs dark`: 71 to 78% of the picture black with them, 17 to 21% without.
- His sounds take 5.8 MB (they were 6.6): `whine`, `crowd` and `splash` are stored at double speed and played at half (`HALF`), the same samples, within 0.7 dB up to 6 kHz and 0.11 dB K-weighted.
- On touch his parts take 0.7 of the hits (0.5 in MASTER QUEST) and are met within 1.45 of the radius, and 2.4 s must pass between two hits on the player: two thumbs aim and dodge about half as fast. The bars and captions are one line high there.
- His loops and warnings were raised (`LOUD` in boss.js) after `mix`: engines 13 to 24 dB under the music, no single sound over it.
- `film` then `boss/film.sh DIR OUT.webp` makes the short film in `.dev/newyear/shots/boss/`.

## After the review (12-25; earlier copies: `.dev/tmp/before-fixer/`)
- **A part of him that cannot be built** (a throw behind the card) used to leave the card up for ever. Now `boss.failed` is set, `bossFit()` in quest.js puts the year-round boss in his place and `ny.unfit()` gives the plain fight back its light.
- **The endgame waits its turn:** `reckoning()` in quest.js starts it only when you are out of the cave and the New Year parts are there. All three ways in use it (the eighth fact, all facts already held, `?endgame`).
- **What is close to the lens goes:** loose paper shrinks away between 2.8 and 1.6 m, landed books, pots and bales between 3.2 and 2 m, the crowns of clipped trees between 2.8 and 2 m (`dress/01-glsl.js`).
- **Rings through leaves** (`nybSee`, part 2): palm crowns stop no shots, so a target behind one shows its ring faintly. Never through a wall.
- **Words:** a car about to hit says MOVE before anything says JUMP; on touch GAP, not FIND THE GAP; the searchlight's word turns orange when it has you; the pointer stays below a caption; names on phones are at least 8 px. The card's table fits an upright phone from 360 px wide; on its side it is laid out as on a desktop. With reduced motion the picture does not shake.
- **Phone on its side:** a rule at the end of `swank.css` gives the game the whole height. It is for touch screens under 500 px high, on **every day of the year**, not only this one.
- **night.js** that stands still is given up after 3 s (it was 8).
- **New checks:** `boss.mjs unfit` (a part that throws, a boss 12 s late, with controls) and `node .dev/newyear/test/boss/host.cjs` (no browser: when the endgame may start, with three controls that must go wrong).
- `boss.mjs arms` aimed the chain gun from the lens, not from the gun, and met the car with 0 or 1 round, so it passed or failed by luck. It aims from the gun now: 101 rounds in 12 s; `EYE=1` is the old aim, as a control: 0.
- Frames at load 9 to 17: parts 1 to 3 played or turning 58 to 60 a second, looking straight at him in part 1 54, full size and quality 2 throughout; an empty page 60.
