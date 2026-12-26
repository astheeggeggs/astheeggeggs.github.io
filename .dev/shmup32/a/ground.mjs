// The whole way, from the airstrip to the press hall: node ground.mjs → .dev/tmp/shmup32/a/ground.png, ground.json (what lives where)
import * as K from './world.mjs'; import * as T from './town.mjs'; import { png } from './px.mjs'; import { writeFileSync, existsSync } from 'node:fs';
const O = new URL('../../tmp/shmup32/a/', import.meta.url).pathname, t = Date.now(), s = new K.Strip(0, K.HT);
const W = existsSync(new URL('./ways.mjs', import.meta.url)) ? await import('./ways.mjs') : null;
if (W) W.all(s); else { s.ground(T.townGround); T.townThings(s); K.ribbon(s, 0, 2500, K.txtA); }
/* under it the night sky of stage 2, 960 rows that come round */
const N = await import('./night.mjs'), sk = N.sky(), a = s.i.rgba(K.grade(s)), b = sk.rgba((c, x, y, r) => K.hush(r === K.LAMP ? c.map(q => q * .62) : c, 31));
writeFileSync(O + 'ground0.png', png(s.i.w, s.i.h + sk.h, Buffer.concat([a, b]))); writeFileSync(O + 'ground.json', JSON.stringify({ h: K.HT, loop0: K.LOOP0, loop: K.LOOP, sky: sk.h, spots: s.spots })); console.log('ground', Date.now() - t, 'ms', s.spots.length, 'living things');
