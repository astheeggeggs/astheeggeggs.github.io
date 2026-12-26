# Direction A, PAINTED: design notes

**The place: FOLIO-ON-INK**, the town where the world's papers are made, on one working day. You take off at breakfast and arrive at the press hall as the lamps go on.
One thing ties the stage together: a **ribbon of paper** two houses wide. It is born white at the paper mill, runs the length of the town on trestles, and you follow it north. On the way it is ruled, set, printed and covered in red corrections. It is your manuscript's road to the typesetter.

| seconds | where | landmarks | light |
|---|---|---|---|
| 0-10 | Acceptance Field | mown airstrip with ACCEPTED rolled into the grass, windsock, book-roofed hangars, ground crew waving | early, green-gold |
| 10-22 | the Pulp Woods | plantation in rows, log river, sawmill, loggers | morning |
| 22-32 | the Paper Mill | saw-tooth roofs, chimneys, round pulp vats being stirred, the great rollers where the ribbon starts | noon |
| 32-46 | the Town | roofs that are open books laid face down, market square, inkwell fountain with a quill, library with a clock | afternoon, warm |
| 46-56 | the Ink Harbour | indigo ink, four tank farms (cyan, magenta, yellow, black, all muted), barges, a pencil for a lighthouse | sinking sun |
| 56-60 | the Type Foundry | lead letters as big as houses stacked in yards, glowing gutters, cranes | dusk |
| 60 on, loops | the Press Hall | iron floor, cylinders turning, the ribbon multiplied and racing, catwalks, lamps | lamps, cool iron |

Depths: ground strip (36 px/s) · things in the air over it, with their shadows (carrier pigeons, paper planes, the mail balloon, smoke) · low cloud · high cloud past the ship. Living things on the ground: people, trams, barges, smoke, stirring vats, lamps, rollers.

**View.** The ground is seen from above and a little from the south, so houses have fronts. Aircraft are seen from above.
**Light.** One sun, upper left, warm; shadows fall to the lower right and are blue-violet. Every material is a ramp of 7-9 tones chosen by hand, hue turning cool downwards and warm upwards. Dither only on large ground.
**Order of brightness.** World: no tone above about 60 %, no hot pink, no sky blue. Aircraft: full range, dark violet outline, lighter outline on the lit side. Bullets: near-black rim, saturated ring, white core, always on top.

**The cast: the fleet of House Style**, red lacquer, brass and ivory; working people in absurd machines.
- **You**: Duncan the box man (blond, glasses, grey suit, red tie over the shoulder) seen from above, lying on his back on a rolled manuscript: face, glasses and tie to the reader; two blue quills for wings, an ink bottle for a rocket. With power come two ink-pot escorts.
- **Red pen**: a fountain pen with a nib for a nose, a pocket clip for a fin and a propeller on its cap. Comes at you nib first.
- **Staple**: a bent chrome midge with bee wings and one cross red eye.
- **Author query**: a brass periscope in the shape of a question mark; the dot is its engine, the eye at the tip looks at you.
- **Tracked changes**: a green and a red clamp, all jaw and hydraulics; they open to fire.
- **Comment bubble**: a yellow blimp shaped like a speech balloon with somebody's comments painted on it; a clerk shouts from the basket below.
- **Supplementary material**: a parcel under two rotors, with a tag saying what is in it.
- **THE TYPESETTER**: a typewriter the size of a street. Ivory keys are its teeth, the type hammers its throat, the carriage steps and rings, the paper takes your queries down letter by letter while it shoots, a type-case wing with a fan at each side, a gun at each end where the volleys leave, the operator in a green eyeshade on top. After the phase break the front is gone: gears, molten lead, missing teeth, smoke.

**Fire.** Fireballs that boil, darken and rise as violet smoke, throwing out paper scraps, keys and springs. **The bomb** is a rubber stamp the size of the sky: it comes down and prints ACCEPTED on everything.
**Cabinet.** The compositor's bench: a type case in dark wood and brass, score on a numbering machine, bottles of ink for the weapons, who is talking in an engraved frame above a slip of paper.
**Stage 2, the night mail.** When the typesetter is gone the hall's floor speeds up and you leave through its front doors (sign NIGHT MAIL) over the edge of the clouds: a moonlit cloud sea, the lit town and the water far below, gantries of the print works passing. Nothing there is lighter than L* 31 but the scraps of cloud at the sides. `night.mjs`; the sky is the last 960 rows of the ground picture.
- **The charge**: a sack of money with its own wings and a scowl. **The paywall**: bricks on two fans, a padlock with opinions. **The embargo satellite**: gold foil, blue panels, a clock that is not for you. **The galley proof**: a page pegged to a flying rail, corrected in red by three people.
- **Higher than the clouds** (`sky.mjs`, second picture, `marks()` in the skin): each comes by once, at its own distance (`sg`): a beacon whose light goes round over the clouds · the viaduct with the night train, somebody reading in every window · the mail airship, going its own way · a rock with a village of book-roofed houses. They step back with the ground when much is in the air. Without the second picture the sky is empty.
- **THE IMPACT FACTOR** (`night.mjs`, `impact.mjs`): a wheel of 12 teeth with a face and its number to three decimals, six journals round it, in a harness: a counter-wheel of 24 teeth behind it, two red pressure engines whose rams push it round, laurels, a plate TO 3 DECIMALS, a rosette with its quartile. It hangs in front of a **dial** as wide as the sky; the hand is what is left of it.
- It breaks where it is hit, behind the explosion: 1 whole, Q1 · 2 the left engine is open and smokes, laurels gone on that side, plate cracked, the wheel bitten and cracked: it only rocks to and fro, Q3 · 3 the right engine is off, the arch parted, the plate hangs by a screw, the wheel is in six red-hot pieces, every other tooth gone, and spins, Q4. Dying: harness, counter-wheel and dial fall past you one after the other. Without the second picture: the unhurt wheel, steel then red.
**The end of loop 2, THE READING ROOM** (`room.mjs`). During the second WARNING you fly up the steps of a columned front (lintel PEER REVIEW, red runner) into a hall without an end: shelves, green lamps nobody sits at, heaps of the unread, a statue of ANON, cats. When it is over you leave through the far wall, sign TENURE, into the morning: pink cloud over violet, the only bright sky in the game, and it stays behind the ending.
- **PEER REVIEW, the Chair** (`peer.mjs`): a porcelain mask with a black bar over its eyes, brass lips INSERT PAPER / DOUBLE BLIND, shredder drums for a throat, a beard of shredded manuscripts, a mortarboard, a gown with bundles nobody opened, white gloves with a brass eye in each palm. All that leaves the middle leaves the mouth; the needles leave the palms: open hand = outer place, thumb down = inner place.
- Phases: 1 whole · 2 cracked, the hands come in · 3 half the mask gone, behind it the committee, hooded, barred, holding up X, ? and 2; the beams leave the mouth · 4 little more than nose and lips · 5 the gown is gone: the BLACK BOX turns, sealed, between two loose gloves; when it opens, REVIEWER 2 at his desk. Death: the gloves drop, the box bursts, he stands in a storm of pages before the fire, and leaves by parachute, holding up NO.
- White is a bullet's colour, so in the room mask and floor step back further than elsewhere when much is in the air (`dusk`).
- Beams: laid row by row, whole pixels; dashes while they aim, then white heart and pink as wide as it kills.
- **The second picture** (`last.webp`: boss, room, morning) is asked for once the first two are in use. Until it is there: the unhurt mask or the shut box out of the first atlas, over the night sky.
**Small windows**: side columns under 226 units get the same bench stacked in one column (`slim`). **The page's own parts** (buttons, ending) are dressed by a `<style>` of the skin's, on ruled paper with a rubber stamp.
**Looking at it**: `play.mjs` (no browser; `read` measures how bullets stand out, and every run counts what falls back to today's drawing; `control` proves the counter), `scenes.mjs` (loop 2, last boss, endings, small windows), `chrome.mjs` (the same in Chrome; `fps`), `sheet.mjs`, `lookp.mjs`.
**Bullets first.** White heart, saturated ring, near-black rim; over fire, the beam or a boss a second dark line. The more of them there are, the further the ground steps back. Frames' feet are rounded up, so a bullet is drawn at `Math.floor(x) + 1`: the white heart lies on the point that kills. The name of a stage is a banner towed under everything that flies, never over a bullet; your shots fly over what they hit. **The point that can be hit** (Shift, laser): dark disc, gold ring that beats, a white heart the size of the point.
**Two pixels in the last row** of every picture name the build; `ready()` refuses a picture that is not of it.
