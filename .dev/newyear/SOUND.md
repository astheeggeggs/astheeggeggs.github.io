# Sound effects for Vice-Chancellor City (contract, 2026-12-24)

Duncan, 12-24: "can you add sound effects throughout?" and then "regarding sount effects - i was more referring to the new gta stuff."
So: the New Year level (title screen to decision card) and the town while it is dressed for New Year's Day. **Nothing else in the game changes its sound**: ordinary days, Christmas, Halloween, fights, shooter, cave stay exactly as they are. (The Vice-Chancellor's fight has its own sounds, `nyb.*`, and its own music: `BOSS.md`.)

## Where things stand
- APPROVED by Duncan, do not change a sample or a level: the 58 names of `fpsfx.js`, the shooter's bank, all music, chants, voices (`speak`).
- The level has about 20 one-line tones (`SND` in `newyear/street.js`), a two-oscillator engine and a noise murmur. The dressed town has only the usual town's faint `blip()` beeps plus the fireworks.

## The engine: one, already there
`FPSFX.add(name, def)` registers a sound on the shared engine and bus (cache, gates, polyphony, panning by `pos`, loops with a `ttl` watchdog, limiter). `FPSFX.lib` has the synthesis helpers. Read the header of `fpsfx.js`,
its def fields and `.dev/sfx-contract.md`. In quest.js `sfx(name, o)` / `sfxAt(p, o)` play; other modules get `api.sfx`, `kit` or `audio()`. No second engine, no samples, no files, no downloads. ES5, never throws into the host, works (silently or with today's blips) if fpsfx.js is missing.
Names: the level `ny.*` (newyear/sounds.js), the dressed town `nyt.*` (newyear/townsounds.js), which may also use `ny.*` sounds that both share (wet steps, neon, palms).

## Files (one owner each; read the others, never edit them; ask in your report instead)
| who | owns |
|---|---|
| level | `assets/js/newyear/sounds.js` (new), `assets/js/newyear/street.js`, `assets/js/newyear.js` (title screen, loading; the town parts block only for the one line that loads townsounds.js) |
| town | `assets/js/newyear/townsounds.js` (new), `assets/js/quest.js` (small hooks, every one behind `if (ny ..)` so that other days run the same code), `assets/js/newyear/fireworks.js` (levels only) |
`fpsfx.js` belongs to the coordinator. `riff*.js`, `carol.js`, `tune.js`, chants: nobody.

## Sound of it
- **Dressed town:** the level's foley, a little lighter and funnier, tuned sounds in the score's key (riff.js). Not DOOM. Footsteps by surface (grass, wet paving, wet road, boards by the lake) with 4+ variants and small pitch spread; jump, land; talk opens and closes; a fact found (a real little reward); a rebuttal landing and the reviewer going down; being caught;
  a reviewer noticing (short, positioned, not a nag); doors and links; dive into the fountain; toasts; fountain water, lake and a light outdoor bed as positioned loops, which thin out as dread rises and give way to something uneasy.
- **New Year level:** film foley: heels on wet paving, cloth, paper, a proper car (start, idle, load, gear feel, tyres, wet spray, kerbs, scrapes), glass and cardboard, the crowd, surf, palms in the wind, neon buzz near signs, a passing radio, the long jump, the splash, the stamp on the decision.
- Our own sounds only: nothing that imitates a recognisable sound or jingle from GTA or any other game or film, no real brand's sound mark.
- Jokes welcome where they are short. No spoken words.

## Rules
1. **Music leads.** K-weighted, 400 ms windows (`.dev/tmp/mixmeter/`): everything routine together at least 9 dB under the music in the median window and 4 dB in the 90th percentile; a one-off at most 2 dB over the music's level. Footsteps and beds sit lowest: noticed when they stop, not when they play.
2. **The music button.** Off means the game goes quiet unless something happens: loops, beds and footsteps follow `musicWanted()`; one-shots that answer an action play as they do today.
3. Loops use `ttl` and are fed per frame, so they die when the frames stop (hidden tab, pause, another stage, dialog where fitting). Nothing carries over into a fight, the shooter, the cave or the level, or back. No sound before the first key or click, and none on a page nobody is playing.
4. No nagging: the same sound never repeats unvaried; frequent sounds are short, soft and dull rather than bright; rate gates on anything a crowd can trigger. Nothing piercing (no sustained tone over 2 kHz), no sudden loud onset at the start.
5. Same rules, timing, physics, pictures and frame rate as now: a sound is the only difference. Warm the buffers in idle time (behind titles and cards), never in play: no block over about 12 ms per tick and a sound budget under 6 MB of buffers per section (the town: 5.9 MB; the level's 9.1 MB are all its parts together, from the title to the sea, made once and kept for the page).
6. Snake skin stealth, MASTER QUEST, touch and reduced motion included. Quiet sneaking under the box is a feature.
7. Prove it: no agent can listen. For every sound: rendered peak, K-weighted level, length, spectral centroid, no clicks at the edges or loop seam (with a planted click as the positive control and silence as the negative one); in the game, a log of every play with the event that caused it. Say plainly that nobody has heard it.

## Working rules
- Headless Chrome only through `.dev/with-chrome.sh <cmd>` (one at a time, 170 s). `QUEST_GPU=1` for the real card. Put scratch in `.dev/tmp/nysound/<who>/`. Never write in `_site/`; the tests in `.dev/newyear/test/` serve the working copies (see lib.mjs), Jekyll on 4321 serves an older build.
- Render offline in Node first (`FPSFX.render` needs no browser): fast, exact, no lock.
- Do not commit, push, publish, restart Jekyll, change settings or stop programs that you did not start.
- Audition files: `.wav` only, in `.dev/tmp/render/sfx-newyear/`; never delete a `.wav` that is there.

## Built (2026-12-25; uncommitted; **nobody has heard any of it**)

- `sounds.js`: 64 `ny.*` sounds, the live car engine, the desk `street.js` plays through. `townsounds.js`: 35 `nyt.*`, footsteps on his own walk cycle, seven loops, the music button. Names and levels: `.dev/sfx-contract.md`.
- The town's sounds end for good when a fight begins, by `nyCue('end')` in quest.js `startEndgame()`. In the Vice-Chancellor's fight that call is the only thing that ends them: the town's parts are not told of an endgame then.
- `fpsfx.js`: a sound from `FPSFX.add` that exists at another sample rate is used as it is. In Chrome at 44.1 kHz: 80 buffers made behind the title, 0 more in play.
- Footsteps in the level come from the same sum as the drawn legs (`footfall()` in `street.js`, called by `pose()`): change `stride()` in people.js and they follow. Only the two reviewers nearest to him are heard walking.
- A reviewer noticing him: "hm?" at most every 2.5 s, 14 s for the same one; the others click a pen (`ny.pen`). None in the drive.
- The level's sounds are made on a thread of their own, from the first key until all are there, also while he plays.
- A fault in the per-frame sound code ends the sound desk, not the level. The town waits 2 s for a missing `townsounds.js`, not 8.
- `ny.*` levels: `LV` in `sounds.js`; the old `calibrate.mjs` would undo a dozen set by hand. What the last round changed was set by `.dev/tmp/nysound/fix/cal.mjs`.
- With the music off the car's engine is silent too, because rule 2 says loops are. If Duncan wants it to count as an answer to the pedal: `drive()` in the desk of `sounds.js`.

Effects minus music in the same 400 ms window, dB, from recorded games played again through the real bus:

| | steady, median (-9) | steady, 90% (-4) | everything together | loudest event (+2) |
|---|---|---|---|---|
| street, 64 s | -14.8 | -8.5 | -12.4 / -5.6 | -1.8 |
| drive, 57 s | -10.7 | -9.2 | -10.2 / -7.6 | -5.6 |
| jump and sea, 15 s | -17.7 | -13.2 | -16.0 / -5.6 | -2.5, the splash |
| dressed town, 76 s, with fireworks | -14.6 | -11.5 | -13.8 / -9.6 | -3.1, a door and its fact |
| the same at dread 0.6, 75 s | -15.2 | -12.4 | -14.6 / -10.2 | -4.1 |

The title has only events, the loudest at -10.1; its first key press starts the tune, so that one was not set against it. Controls: the steady part 15.6 dB up breaks the rule in all of them, an empty log renders silence.
Feet seen against steps heard in the running level: 46 and 51 in ten seconds, 3 ms apart in the median, 19 in the 90th percentile; half a step late (the control) is noticed. While he runs every foot seen has its step within 60 ms; 0 to 15% of the steps have no foot, because the test does not see a leg that is held out as he turns.

**Test**: `QUEST_GPU=1 .dev/with-chrome.sh node .dev/newyear/test/sound.mjs`, 83 s (or `alone`, `live`, `mix <part>` one by one on a very busy laptop, because the lock allows 170 s). First run after the music changes: longer, it renders the tunes once. Run again after the boss's review (12-25): all ok in 57 s; no sound, level or tune was changed by it. The boss's own sounds (`nyb.*`) are in `BOSS.md`.
The mix uses `test/sound/logs/`; if the game starts to play other sounds, `test/sound/record.mjs street|drive|town|town6` writes them again. `test/sound/audition.mjs` makes the files below; raise `V` in it when sounds change.

**To listen to**, `.dev/tmp/render/sfx-newyear/`, the ones with `-v2`: `1-street-v2.wav`, `2-drive-jump-splash-v2.wav`, `3-town-v2.wav`, all three as in play; `4-every-new-sound-v2.wav` (184 s, every version of every sound, 1.2 times its level in the game) with `4-every-new-sound-v2.txt` saying which is when; `5-the-engine-v2.wav`. The files without `-v2` are older sounds.
