// The way into the endgame, without a browser: quest.js's own begin, reckoning, startEndgame, bossFit, enterCave and leaveCave, cut out of the file and run on a made-up clock.
//   node .dev/newyear/test/boss/host.cjs          exit 1 if a line is wrong. The last three runs are controls: the same questions with the waiting, or the spare boss, taken out must go wrong
const fs = require('fs'), path = require('path'), SRC = fs.readFileSync(path.join(__dirname, '../../../../assets/js/quest.js'), 'utf8'); let bad = 0;
function run(o) {
  let src = SRC; if (o.no) { const [a, z] = o.no; if (src.split(a).length !== 2) throw new Error('quest.js has moved: ' + a); src = src.replace(a, z); }
  const cut = n => { const i = src.indexOf('  function ' + n + '('); if (i < 0) throw new Error('no ' + n); let d = 0; for (let k = src.indexOf('{', i); ; k++) { if (src[k] === '{') d++; if (src[k] === '}' && !--d) return src.slice(i, k + 1); } };
  let now = 0, q = [], log = []; const L = s => log.push((now / 1000).toFixed(1) + ' ' + s), later = (f, ms) => { q.push([now + ms, f]); };
  const adv = to => { for (;;) { q.sort((a, b) => a[0] - b[0]); if (!q.length || q[0][0] > to) break; const e = q.shift(); now = e[0]; e[1](); } now = to; };
  const code = `var usualBoss=null,running=false,mgsOn=false,mgsTried=true,start={hidden:false},el={focus(){}},MQ=false,graceT=0,MQ_GRACE=0,camYaw=0,MQ_YAW=0,endgame=false,over=false,pendingEndgame=false,dialogOpen=false,driving=false,fest=null,W=null,BADDIES=[],markers=[],caveOn=false,caveTaken=false,MAX_HITS=5,CHEAT=true,fireHeld=false,keys={},diveT=-1,PLACES=new Array(8),player={},pstate={},hats=null,SFX_WARM=[],fpCue=0,musicWanted=true,toastT=0,toastNext=null;
    ${['begin', 'reckoning', 'startEndgame', 'bossFit', 'enterCave', 'leaveCave'].map(cut).join('\n')}\nreturn {begin,startEndgame,enterCave,leaveCave,bossFit,cave:function(){return caveOn},boss:function(){return boss}};`;
  const boss = (name, extra) => Object.assign({ start() { L(name + ' starts' + (H.cave() ? ' UNDER THE CAVE' : '')); if (this.bad) this.failed = true; }, stop() { L(name + ' stops'); } }, extra), usual = boss('usual'), his = boss('his', { bad: o.unfit });
  const ny = o.ny ? { active: false, fight: false, coming: () => now < o.arrives * 1000 && now < 20000, boss() { if (now < o.arrives * 1000) return null; this.fight = true; return his; }, unfit() { this.fight = false; L('the night goes'); } } : null;
  const names = { ny, setTimeout: later, boss: usual, PARAMS: { warp: o.warp ? { level: 'boss' } : null, endgame: !!o.hook }, ssSet() {}, countFound: () => o.facts, music() {}, nyCue: () => false, blip() {}, showToast: s => L('"' + s + '"'), toast: {}, launchShmup() {}, enterFP() {}, fpKit: () => null, api: { setWeapon() {}, teleport() {} }, cave: { start() { L('cave'); }, stop() {} }, setHud() {}, root: { classList: { add() {}, remove() {} } }, document: {}, diveEnd() {}, drawHearts() {}, mgsStart: () => false, applyDread() {}, console: { error() {} } };
  const H = new Function(...Object.keys(names), code)(...Object.values(names)); H.begin(); (o.script || []).forEach(([t, f]) => q.push([t * 1000, () => H[f]({ hearts: 0 })])); adv(40000);
  const got = log.filter(s => !/"/.test(s)).join(', '), fine = o.want.test(got) && (!o.not || !o.not.test(got)); if (!fine) bad++; console.log(fine ? 'ok  ' : 'FAIL', o.name + ':', got);
}
const dive = [[3, 'enterCave'], [30, 'leaveCave']], WAIT = ['else if (ny && ny.coming && ny.coming()) setTimeout(reckoning, 150);', ''], CAVE = ['if (caveOn || diveT >= 0) setTimeout(reckoning, 2000); else if', 'if'];
run({ name: 'all facts held, his file at 1 s', ny: true, arrives: 1, facts: 8, want: /^3\.5 his starts$/ });
run({ name: 'all facts held, his file at 6 s', ny: true, arrives: 6, facts: 8, want: /^6\.\d his starts$/ });
run({ name: 'all facts held, his file never', ny: true, arrives: 1e6, facts: 8, want: /^20\.\d usual starts$/ });
run({ name: '?endgame=1, his file at 6 s', ny: true, arrives: 6, facts: 0, hook: true, want: /^6\.\d his starts$/ });
run({ name: 'level select, file at 6 s, a dive from 3 to 30', ny: true, arrives: 6, facts: 0, warp: true, script: dive, want: /^3\.0 cave, 3[0-2]\.\d his starts$/ });
run({ name: 'an ordinary day, all facts, a dive from 3 to 30', ny: false, facts: 8, script: dive, want: /^3\.0 cave, 3[0-2]\.\d usual starts$/ });
run({ name: 'an ordinary day, all facts', ny: false, facts: 8, want: /^3\.5 usual starts$/ });
run({ name: 'he cannot be built', ny: true, arrives: 1, facts: 8, unfit: true, want: /^3\.5 his starts, 3\.5 his stops, 3\.5 the night goes, 3\.5 usual starts$/ });
run({ name: 'CONTROL, no waiting for his file', ny: true, arrives: 6, facts: 8, no: WAIT, want: /^3\.5 usual starts$/ });
run({ name: 'CONTROL, no thought of the cave', ny: false, facts: 8, script: dive, no: CAVE, want: /UNDER THE CAVE/ });
run({ name: 'CONTROL, no spare boss', ny: true, arrives: 1, facts: 8, unfit: true, no: ['    bossFit();\n  }\n', '  }\n'], want: /^3\.5 his starts$/ });
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
