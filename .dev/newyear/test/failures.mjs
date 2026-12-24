process.env.QUEST_GPU='1'; import { open, S } from './lib.mjs';
const b = await open(); const J=async e=>JSON.parse(await b.ev(`JSON.stringify(${e})`)); const part=process.argv[2]||'1';
let bad=0; const ck=(ok,n,d)=>{ if(!ok)bad++; console.log((ok?'PASS ':'FAIL ')+n+(ok&&!d?'':'   '+JSON.stringify(d))); };
const st="{run:__q.running,phase:__q.ny?__q.ny.phase:'null',why:__q.ny&&__q.ny.why,say:window.__say&&__say.slice(-3),now:Math.round(performance.now()),left:document.querySelectorAll('.ny-level,.ny-title').length,toast:document.querySelector('.q-toast').hidden?'':document.querySelector('.q-toast').textContent,cls:document.getElementById('quest').className,three:THREE===__q.api.THREE}";
const good=s=>s.run&&s.left===0&&s.cls==='quest'&&s.three;
const all={world:'stub',people:'stub',street:'stub',tune:'stub'};
b.patch['assets/js/newyear.js']=s=>s.replace('var QUIET = 24','var QUIET = 3');   // the watchdog, hurried
try {
  if(part==='1'){
  for(const [f,m] of [['world','404'],['people','404'],['street','404'],['world','throw'],['people','throw'],['street','throw'],['world','ctor'],['people','ctor'],['street','ctor'],['world','hang'],['street','hang'],['three','hang']]){
    b.mode={...all,[f]:m}; await b.page('newyear=1'); await b.sleep(150); await b.tap('Enter'); const ok=await b.waitFor('__q.running',14000,150); await b.sleep(300); const s=await J(st); ck(ok&&good(s)&&!s.toast, f+' '+m+' -> the town, quietly', s); }
  } else {
  if(part==='2'){
  b.mode={...all,tune:'404',title:'404'}; await b.page('newyear=1'); await b.sleep(300); await b.clip(S+'noimage.png'); await b.tap('KeyX'); ck(await b.waitFor("__q.ny.phase==='play'",9000,150),'no tune and no picture: the level still opens',await J(st)); ck(await b.ev("Riff.style")==='title','  on the title theme');
  b.mode={...all,three:'throw'}; await b.page('newyear=1'); await b.sleep(150); await b.tap('KeyX'); ck(await b.waitFor("__q.ny.phase==='play'",9000,150)&&await b.ev('THREE===__q.api.THREE'),'three.js unreadable by fetch: the script tag, window.THREE put back',await J(st));
  b.mode={...all,newyear:'404'}; await b.page('newyear=1'); await b.sleep(300); ck(await b.ev('!__q.ny&&!__q.fest&&__q.intro.active'),'newyear.js missing: the usual title');
  b.mode={...all,newyear:'ctor'}; await b.page('newyear=1'); await b.sleep(300); ck(await b.ev('!__q.ny&&!__q.fest&&__q.intro.active'),'newyear.js throwing: the usual title',b.real());
  b.mode=all; await b.page('newyear=1'); await b.ev('__stubms=400;1'); await b.tap('KeyX'); await b.sleep(900); await b.ev("document.querySelector('.ny-town').click();1"); await b.waitFor("document.querySelector('#quest .q-start').hidden&&__q.ny.phase==='off'",20000,100); await b.sleep(300); var s=await J(st); ck(s.run&&s.left===0&&!await b.ev('__q.intro.active'),'THE USUAL TOWN while loading: the town',s); await b.sleep(2500); ck((await J('{l:document.querySelectorAll(".ny-level").length,w:window.__w||0,p:window.__p||0}')).l===0,'  and nothing turns up later', await J('{l:document.querySelectorAll(".ny-level").length,w:window.__w||0,p:window.__p||0}'));
  await b.startGame(); ck(await b.ev('__q.running'),'  and it starts');
  await b.page('newyear=1'); for(const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA']) await b.tap(k,30); await b.sleep(200); ck(await b.ev("__q.intro.active&&__q.intro.phase")==='select','the code: the usual level select',await b.ev('__q.intro.phase'));
  await b.page('newyear=1'); await b.tap('Escape'); await b.sleep(150); ck(await b.ev('__q.intro.active&&__q.intro.phase')==='attract','Esc: the usual title');
  }
  b.mode=all;
  await b.page('newyear=1'); await b.ev("document.querySelector('.ny-town').focus();1"); await b.send('Input.dispatchKeyEvent',{type:'keyDown',code:'Enter',key:'Enter',text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13}); await b.keyUp('Enter'); await b.waitFor("document.querySelector('#quest .q-start').hidden&&__q.ny.phase==='off'",20000,100); await b.sleep(300); s=await J(st); ck(s.run&&!await b.ev('__q.intro.active'),'Enter on the button: the town',s);
  await b.page('newyear=1'); await b.tap('KeyX'); var s; await b.waitFor("__q.ny.phase==='play'",20000,100); await b.ev('window.__boom=1;1'); await b.sleep(400); s=await J(st); ck(good(s),'the level throws in mid-frame: the town',s);
  await b.page('newyear=1'); await b.tap('KeyX'); await b.waitFor("__q.ny.phase==='play'",20000,100); await b.ev("__q.ny._().L.r.getContext().getExtension('WEBGL_lose_context').loseContext();1"); await b.sleep(500); s=await J(st); ck(good(s)&&s.why==='context lost','context lost: the town',s);
  await b.page('newyear=1'); await b.tap('KeyX'); await b.waitFor("__q.ny.phase==='play'",20000,100); await b.tap('KeyM'); await b.sleep(150); ck(await b.ev('Riff.playing')===false,'M: music off'); await b.tap('Escape'); await b.waitFor("document.querySelector('#quest .q-start').hidden&&__q.ny.phase==='off'",20000,100); await b.sleep(500); s=await J(st); ck(good(s)&&!await b.ev('Riff.playing'),'Esc in the level: the town, music still off',s);
  }
} finally { await b.done(); } console.log(bad?bad+' FAILED':'all passed');
