# New Year's Day: GRANT THEFT AUTHOR, Vice-Chancellor City

A short playable level that opens instead of the usual title on **1 January, 06:00 to midnight** by the visitor's clock.
Built, played through and tested on this laptop in Chrome. Level and dressed town: commit 21e012a, on `rebuild-with-game`. **Sound effects and the boss (25 December) are not committed. Not tried on a real phone, in Safari, in Firefox or on Windows.**

To play it now: restart Jekyll (it runs with `--no-watch`, so it still serves the old files), then `http://127.0.0.1:4321/?newyear=1`.

## What happens (about 90 s of play, 2 minutes with the opening and the ending)

1. Title picture with the realistic nine; any key loads the city behind it (3 to 6 s here).
2. The nine box reviewers walk at you; the wind takes their five reports.
3. On foot: collect the reports. One needs a jump, two are guarded, one runs away. F or a click rebuts.
4. The car: three times round the block. LIMITATION blocks stand in the road, more each lap; the arrows go round them.
5. Reviewer 2 drops into the passenger seat, the ramp, the sea, ACCEPTED*.
6. The usual town, dressed: dusk, wet ground, neon, palms, bunting, beach shirts and fireworks. Reviewers leave you alone for the first 15 s, whichever way you came in.

7. The eighth fact brings THE VICE-CHANCELLOR, in that town, at night: motorcade, helicopter, golden parachute, then the usual rocket to the shooter. Contract, numbers and what was measured: `BOSS.md`.

**THE USUAL TOWN on the title opens that same dressed town at once**, without the level. If its parts are still being built the title shows progress, for 12 s at most, then goes in anyway.
A part that stands still for 8 s, a file or a step, is left out and the rest go on (the sounds 2 s, the night 3 s). The old town changes into the new one in one stroke, when every part is ready, so it is never half dressed.
The fireworks have a big finale about every two minutes, stop as the town darkens with dread, and their sound follows the music button. The rules, the buildings and what blocks you are unchanged.

Losing every heart is DESK REJECTED: any key goes on from the last stage, with reports kept. Esc or SKIP leaves for the usual town at any time.
Phones, and machines it is too much for, get the title picture, one line of apology and the dressed town in a plainer form: dress, shirts and fireworks, without the wet ground and the film look.
No WebGL 2, or drawing without a graphics card: the plain town. If the frame rate falls the town lowers its quality in steps, and last of all drops the film look; the game itself never stops.

## Files

| File | What it is | Compressed |
|---|---|---|
| `assets/js/newyear.js` | date rule, title, loader, the way out, the dressed town. The only one loaded on other days | 20 KB |
| `assets/js/newyear/world.js` | the city, light, sky, sea | 70 KB |
| `assets/js/newyear/people.js` | the box people | 27 KB |
| `assets/js/newyear/street.js` | the rules: walking, reviewers, drive, jump, on-screen text, sounds | 45 KB |
| `assets/js/newyear/tune.js` | the music | 11 KB |
| `assets/newyear/title.webp` | the title picture | 222 KB |
| `assets/js/newyear/picture.js` | the town's picture: light, sky glow, wet ground, haze, final colour | 18 KB |
| `assets/js/newyear/dress.js` | fronts, palms, bunting, lamps, paving, sky, skyline. **Generated**: edit `.dev/newyear/dress/`, then `python3 .dev/newyear/dress/build.py` | 45 KB |
| `assets/js/newyear/fireworks.js` | the fireworks and their sound | 18 KB |
| `assets/js/newyear/shirts.js` | the shirts and hats; needs `people.js` beside it | 5 KB |
| `assets/js/newyear/sounds.js` | the level's sound effects and the car's engine. Missing: the plain tones it had | 16 KB |
| `assets/js/newyear/townsounds.js` | the dressed town's sound effects. Missing: the usual town's beeps | 12 KB |
| `assets/js/newyear/boss.js` | THE VICE-CHANCELLOR. Missing or broken: the year-round boss in the plain town | 60 KB |
| `assets/js/newyear/night.js` | the city at night for the fight, and what it offers the boss. Missing: as above | 9 KB |
| `assets/js/newyear/bosstune.js` | his music. Missing: the year-round boss's | 13 KB |
| `quest.js`, `festive.js`, `_layouts/default.html` | small edits: start it, stop drawing the town meanwhile, give up 1 January from 06:00 | |

If any of these is missing, broken or never arrives, the usual game opens. The interfaces are in `.dev/newyear-contract.md` and at the head of each file.
`index.html`, `main.js`, `world.js`, `people.js` in this folder are the first prototype, kept as it was.

## Looking at one part

`?newyear=1` (on) or `?newyear=0` (off), and with it `&nystage=title|town|a|b|c|jump|end`, `&nygod=1` (no hearts lost), `&nyquality=0..2`, `&nyslow=0` (never give up for slowness).
a and b are on foot, c is the walk to the car.

## Tests, all in `.dev/newyear/test/`

From the repo root, with Jekyll up on port 4321. Working copies are served over it, so no restart is needed for tests.
Browser tests go one at a time: `QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/NAME`.

| Test | Checks |
|---|---|
| `node .dev/newyear/test/rules.cjs .dev/newyear/test/r-*.js` (no browser) | the rules with scripted players. `r-balance` how hard it is, `r-drivers` silly driving, `r-limitations` the blocks, `r-edges` standing still, losing and Esc everywhere, `r-held-keys`, `r-hiding` nowhere to hide, `r-walkable` nowhere to get stuck. Set `STREET=` to test another `street.js` |
| `play.mjs shots` | the whole level with real keys, dying once; retakes every picture in `shots/play/` |
| `play.mjs time` | the whole level, with frame times and an empty scene as control |
| `play.mjs skip`, `play.mjs twice` | Esc out, and in again |
| `failures.mjs 1`, `2`, `3` | every file missing, broken or hanging; the way out of the title |
| `dates.mjs` | ten dates and times |
| `compare.sh` | on ordinary days the game is identical to commit 52d27f5; old against old is the control. The moving reviewers are lined up over 60 samples either way |
| `regress.mjs`, or `regress.mjs '&newyear=1&nystage=town'` | the usual game, then the same in the dressed town, on the working copies |
| `.dev/regress.mjs` | the usual game **as Jekyll last built it**, so restart Jekyll first. It looks for the boss card once, after 2.5 s at three times the speed, and can miss it; the one above looks from the start |
| `page.mjs`, `phone.mjs`, `tablet.mjs up` or `flat` | keys while scrolled away, a hidden tab, a pretend phone, a pretend tablet |
| `town-enter.mjs button`, `keys`, `level`, `card`, `parts`, `hang`, `slow`, `lost`, `cave`, `sorry` | every way into the dressed town, each part missing or broken, a slow machine, a lost graphics context, cave, fight and shoot-em-up and back, phones. `hang` stalls each part in turn (`WHAT=dress` for one, `WHAT=dress,night` for some; all of them about 140 s, near the lock's 170 on a busy laptop); `button` compares its longest stop with the usual town's |
| `boss.mjs win`, `lose`, `year`, `dark`, `faults`, `unfit`, `other`, `arms`, `see`, `film`, `mix`; `sim` and `boss/host.cjs` need no browser | the Vice-Chancellor, from the eighth fact to the shooter. See the head of the file and `BOSS.md` |
| `town-play.mjs walk`, `car`, `hats`, `lost`, `build`, `end`, `loop2`, `time` | the dressed town with real keys: Warthog, MASTER QUEST, endgame |
| `town.mjs OUT all` | pictures from fixed places |
| `town-load.mjs` | plain and dressed town in turn: is it the town or a busy machine? |
| `town-film.mjs stills` or `film`, then `town-film.sh` | retakes `shots/town/` |
| `sound.mjs` | every new sound by itself, a minute of street, drive and town against the music, and what the running town and level play when, footsteps against the drawn feet included. See `SOUND.md` |
| `memory.mjs`, `gpu.mjs b` or `c` | memory over three entries; cost of one frame |
| `film.mjs`, then `film.sh` | the moving picture (needs ImageMagick) |

## Measured, 24 December, this laptop on mains power (Iris Plus, 1280x720 window)

- **57 to 60 frames a second in play**, two full runs; the empty scene, as control, 60.1 and 59.4. That is the screen's limit, so spare speed does not show.
  First run: 60 in every stage, slowest frame while playing 29 ms. Second run, minutes later and rougher all over (the usual town too, 46): drive 57, one frame of 137 ms, opening 41.
  Cause not established; probably the laptop was busy [assumption]. The level is drawn at full size (1178x664) but for part of that opening (1120x630).
- One frame costs 13 to 14 ms at full quality on foot and driving, of which about 5 ms is there with nothing drawn. At 60 a second there are 16.7, so a slower laptop will drop below 60; the level then lowers its own quality.
- Loading 3.4 to 8.6 s. The loading screen stops moving for 0.3 to 0.7 s at a time (1.7 s once).
- Memory: 26 MB before, 65 inside, 29 after. A second and third entry add nothing lasting.
- Difficulty, 60 scripted games: all finished; usually 86 to 107 s, 6 to 9 hearts lost of the many given back, no rejection (one clumsy game had six and took 262 s).
  Holding W alone through the drive finishes, with six crashes and one heart left. It used to finish without a scratch.
- Ordinary days: scene, title, reviewers and colours identical to 52d27f5 on 23 December (no skin), 25 December, 31 October and 1 January at 05:30.
  (At Halloween the control's colours did not line up with themselves in this run, though the new copy did match the old.)

### The dressed town, same day and laptop

- **Frames a second, final version, full quality, quiet laptop (load 5 to 7): 60 at seven places and in the finale at normal sharpness; 51 to 60 on a double-density screen.** The empty scene, as control, 60.
  With other programs busy (load 9 to 18) it was 31 to 51, the version before the review's changes 31 to 50 in turn with it, and the usual town 32 to 33: that is the machine. An empty scene stays at 60 throughout and does not show it.
  With a statistics job filling the processor (load 150 to 290) the dressed town ran at 25 and the plain one at 21 to 24, so that is the machine. An empty page stays at 60 throughout and does not show it.
- One frame on the graphics card: 7 to 9 ms, and about 2 more every other frame for the reflections; the same before and after the review's changes.
- Phone-sized, plainer form: 11 to 16 ms a frame against 13 to 30 for the old town, because it draws far fewer separate things. On this laptop's graphics, not a phone's.
- Way in: 2.4 to 4.3 s after an early click, 0.2 s once it is ready. The first whole picture is drawn behind the title and holds the page 0.7 to 1.2 s (2 s once), as it did before the review's changes. After that the longest stop was 39 to 294 ms; the usual town's 46 to 134.
- What blocks you: 171 colliders and the same walkable cells before and after, mirrored town too. Memory level over four visits; about 0.25 MB a round through the level.
- Fireworks and flashing: at most 2 swings of over 10% in a second (limit 3; a planted 6 a second was counted as 6). In the finale the ground stays within 9% either way, but **the whole picture with the sky in it ranges from -13 to +25%** (reduced motion -5 to +19%), over the 10% that was asked for. Signs failing as the town goes dark: 3 swings a second, 4 once on the lower part of a nearly black picture.
- Ordinary days: scene, text, light and title identical to 52d27f5 on four dates. The moving reviewers and their colours matched on all four too, lined up in time (in the Halloween run the control's colours did not line up with themselves).

## Weak or untested

- The last rule in `assets/css/swank.css` (a phone on its side) works on every day, not only on 1 January; tried in Chrome's phone emulation only.
- **Nobody has heard the sound effects** (25 December, uncommitted): levels, clicks and timing are measured, not what they sound like. Files to listen to are named in `SOUND.md`. Frame rate and loading time with and without them could not be compared on a busy laptop.
- The dressed town: nobody has listened to the fireworks or judged the finale's brightness by eye. The boss fight was played only by scripts. Everything under "no person has played it" holds here too.
- With 1 to 9 games finished, the hats sit on the plain grey jacket, not a beach shirt.

- **No person has played it.** The scripted players know where everything is. Whether it is fun, too easy or too hard is a guess until you try.
- Real phones, real tablets, Safari, Firefox, Windows. The hidden-tab test only tells the page it is hidden.
- Lettering in the level's text uses Mac book fonts, with Georgia and Times as the fallback; the neon and title are drawn in code.
- Following the arrows, scripted drivers still clip one or two limitations a game. A person sees the block and should do better [assumption].
- Holding S, W with the handbrake, or W with full right lock never finishes the drive; the car is put back on the road each time.
- The names are close to the originals on purpose. No artwork, logo, wording or music is taken. **Whether the two names are too close is your call.**
- The nine on the title are the realistic ones, and the level's are boxes: the joke is the cut between them.

## Pictures

`shots/town/`: the dressed town (title, start, street, lake, skyline, sunset, reviewer, night, finale) and `fireworks.webp`, six seconds of the finale.

`shots/play/`: 01 to 13 in order of play, `strip.jpg` all of them together, `14-drive-and-jump.webp` a moving picture (opens in any browser) and `14-drive-and-jump.jpg` the same as a sheet.
The other pictures in `shots/` are of the prototype.
