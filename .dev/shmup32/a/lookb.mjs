import { sheet, Img } from './px.mjs'; import * as B from './boss.mjs';
const O = new URL('../../tmp/shmup32/a/', import.meta.url).pathname, w = process.argv[2] || '0';
if (w === 'parts') sheet(O + 'bossparts.png', [B.carriage(0), B.carriage(1), B.gun(0), B.gun(2), ...'QWE'.split('').map(c => B.key(c, 0)), B.key('R', 1), B.gear(13, 10, 0), B.gear(8, 8, 1), B.spool(0), B.fan(0), B.operator(0), B.operator(2), B.operator(3), B.plate(0), B.plate(1)], 5); else sheet(O + 'boss' + w + '.png', [B.body(+w)], 5);
