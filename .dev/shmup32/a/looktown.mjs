import * as K from './world.mjs'; import * as T from './town.mjs'; import { sheet } from './px.mjs';
const t = Date.now(), s = new K.Strip(1280, 1760); s.ground(T.townGround); T.townThings(s); K.ribbon(s, 1200, 1800, K.txtA); const g = K.grade(s); s.i.rgba0 = s.i.rgba; s.i.data = s.i.rgba(g); sheet('../../tmp/shmup32/a/town.png', [s.i], 3, { w: 1200 }); console.log(Date.now() - t);
