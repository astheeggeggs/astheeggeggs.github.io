// node lookp.mjs <name> [scale] fn:args fn:args .. → .dev/tmp/shmup32/a/<name>.png: pictures of peer.mjs / room.mjs side by side
import { sheet } from './px.mjs'; import * as B from './peer.mjs'; import { existsSync } from 'node:fs';
const RM = existsSync(new URL('./room.mjs', import.meta.url)) ? await import('./room.mjs') : {}, O = new URL('../../tmp/shmup32/a/', import.meta.url).pathname, [name, sc, ...l] = process.argv.slice(2), T = Date.now();
sheet(O + name + '.png', l.flatMap(s => { const [f, a] = s.split(':'); return (B[f] || RM[f])(...(a ? a.split(',').map(v => isNaN(+v) ? v : +v) : [])); }), +sc, { w: 1700, bg: [40, 40, 62] }); console.log(O + name + '.png', Date.now() - T, 'ms');
