# The shooter in 32 bits (contract for a DRAFT, 2026-12-24)

Duncan: "I wonder if youre able to draft an update to the shmup section. It all feels a little '8 bit' - can you update to a more detailed '32 bit' version (the level of detail I'm hoping for is more like gigawing or gunbird 2)."
Pictures of today: `.dev/tmp/shmup32/before/`. Tiny flat sprites (the ship is 17 x 25 pixels), 1-pixel particles, an empty starfield with blurred blobs, line-art rings for explosions.

What makes those arcade games (1998-2000) look rich, and what the draft must therefore have:
- **A place.** A painted world scrolls under you, full of detail and landmarks, in three or more depths, changing as the stage goes on; things on the ground live (lights, traffic, smoke, water, moving machines); clouds and shadows pass between you and it. Craft throw shadows on it.
- **Machines and people with volume.** Every sprite is shaded from one light, with ramps of 6 to 12 tones, coloured shadows, highlights, panel lines, insignia, and moving parts (rotors, flaps, hatches, blinking lamps, recoil); 3 to 8 frames of banking and animation; bosses fill half the screen, are built of parts that move, and break in stages (smoke, exposed insides).
- **Fire.** Explosions are animated fireballs turning to smoke, with debris, flash, shock wave and light on what is near; big ones roll for a second or more. Muzzle flashes, engine flames, hit sparks, glints, shells.
- **Ornate, readable bullets** with a bright core and a coloured rim, animated, always on top and always legible: the densest pattern must be easier to read than today, never harder. Medals spin and shine.
- **Colour.** Rich and saturated but organised: background a step darker, cooler or less contrasted than what can kill you.
- **A cabinet to match:** the side panels, portraits of who is speaking, bars, stage card, WARNING.

## Two directions, both playable, so that he can choose
| | `?shmup32=a` PAINTED | `?shmup32=b` RENDERED |
|---|---|---|
| in the spirit of | a 1998 painted-pixel shooter: characterful, warm, funny machines, dark outlines, dithering used sparingly, hand-placed pixels | a 1999 pre-rendered shooter: jewel-like lit metal, ornate gold, deep skies, huge glowing effects |
| pixels | true arcade pixels: the field stays 360 x 480, every pixel deliberate | twice as fine: the field is 720 x 960 |
| how | painted by code: form shading, ramps, edge light, selective outlines, texture | modelled and lit offline (a small renderer of your own or three.js in headless Chrome), many angles and frames, then reduced to sprites |
| files | `assets/js/shmup32a.js`, `assets/shmup32/a/`, sources `.dev/shmup32/a/` | `assets/js/shmup32b.js`, `assets/shmup32/b/`, sources `.dev/shmup32/b/` |

**Scope of the draft:** all of stage 1 as it is played today (loop 1): the ship, its options and three weapons at every level, laser, bomb, every enemy of stage 1, bullets, pickups, medals, explosions, THE TYPESETTER (whole fight and death), the world below from the first second to the end of the stage, side panels, stage card, messages with portraits, narrow phone layout. Beyond stage 1 the present look carries on; that is fine for a draft.
Without the parameter nothing changes for anyone: same pixels, no extra downloads.

## What must stay
- The game: rules, positions, hit areas, patterns, timing, score, bot, test hooks, sound and music (he approved the Yamaha sound), touch, pause, sizes. A skin only draws. Sprites may be much bigger than today, but where the craft can be hit must be clear.
- The jokes and the fiction: the accepted manuscript is flown through the publication pipeline, stage 1 COPYEDITING. Enemies stay who they are (red pens, staples, queries, brackets, comment bubbles, boxes ..) but become machines or creatures worthy of an arcade board. The hero stays Duncan's box man (blond, glasses, grey suit) riding a rolled manuscript, recognisably; people stay box-built. The pixel font stays (Press Start 2P).
- The world: your invention, one that belongs to publishing seen from above (press halls, paper mills, ink canals, library canyons, orbital print works ..). The two directions should not be the same place painted twice.
- **Original art only.** Nothing traced, copied or reconstructed from Giga Wing, Gunbird or any other game: no ship, character, boss, bullet set, medal, logo or layout of theirs. The references are for the level of detail. No downloads, no stock, no real brands or logos (journals and publishers included).

## Technique
- All pictures come from code in `.dev/shmup32/<a|b>/`, baked into webp or png atlases (lossless where pixels matter) under 1.5 MB per direction, fetched only when the shooter with that skin is about to start; until they are there, or if they fail, today's look plays. One command rebuilds them.
- 60 fps with a full screen (250 bullets, a boss, big explosions) on this laptop: under 5 ms of script a frame, no allocation in the loop, no `filter`, no per-frame `getImageData`; prerender rotations and tints. Canvas 2D unless you can show that something else is safer.
- ES5, never throws into the game; reduced motion: no shaking, softer flashes. No full-screen flash faster than 3 a second.
- Look at your own pictures at the size he sees (the field is about 460 x 610 css pixels in a 1280 x 900 window) AND enlarged, beside `before/`. Judge them as an art director of that arcade studio would. If it looks like programmer art, gradients on rectangles, or clip art, it is not done.

## Working rules
- Headless Chrome only through `.dev/with-chrome.sh <cmd>` (one at a time for everybody, 170 s, there may be a queue: put much into one run; `QUEST_GPU=1` for the real card). Scratch in `.dev/tmp/shmup32/<who>/`. Never write in `_site/`. Port 4321 serves an older build: serve the working copies yourself as `.dev/newyear/test/lib.mjs` does, or take a small static server of your own.
- Other people are working on the New Year level (`quest.js`, `newyear*`, `fpsfx.js`): leave those files alone. No commits, pushes, publishing, settings; stop only what you started.
