// node sheet.mjs <out> <scale> <perRow> name name ...: pictures of play/ side by side (crop=x,y,w,h)
import { png, unpng } from './px.mjs'; import { readFileSync, writeFileSync } from 'node:fs';
const T = new URL('../../tmp/shmup32/a/', import.meta.url).pathname; let [out, k, n, ...l] = process.argv.slice(2); k = +k; n = +n; let cr = null; if (l[0].startsWith('crop=')) cr = l.shift().slice(5).split(',').map(Number);
const I = l.map(f => unpng(readFileSync(T + 'play/' + f + '.png'))), [cx, cy, w, h] = cr || [0, 0, I[0].w, I[0].h], g = 4, W = Math.min(n, l.length) * (w * k + g), H = Math.ceil(l.length / n) * (h * k + g), D = Buffer.alloc(W * H * 4, 255);
I.forEach((im, q) => { const X = q % n * (w * k + g), Y = (q / n | 0) * (h * k + g); for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) { const s = ((cy + y / k | 0) * im.w + (cx + x / k | 0)) * 4, d = ((Y + y) * W + X + x) * 4; for (let c = 0; c < 4; c++) D[d + c] = im.data[s + c]; } });
writeFileSync(T + out + '.png', png(W, H, D)); console.log(T + out + '.png', W, H);
