#!/usr/bin/env python3
"""The whole site as a claude.ai artifact: one index.html (all four pages, switched by the hash) plus its own files.
Usage: python3 .dev/bundle-site.py [SRC=_site] [OUT=.dev/tmp/artifact-site]   then publish OUT with publish_files, same slug, base_version from get_artifact.
Differences from the site: internal links are hashes; the season comes from the bar at the top (or #new-years-day, #christmas, #halloween, #ordinary), because
an artifact gets no query string: location.search is replaced by window.__qs in the scripts. The files are otherwise as they are."""
import re, pathlib, shutil, sys, os
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '_site'; OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / '.dev/tmp/artifact-site'
if OUT.exists():
    assert (OUT / '.bundle').exists(), 'not a folder of mine: %s' % OUT
    shutil.rmtree(OUT)
OUT.mkdir(parents=True); (OUT / '.bundle').write_text('made by bundle-site.py\n')
shutil.copytree(SRC / 'assets', OUT / 'assets')
# the shooter fetches two of its three looks by itself (shmup.js: BASE, v.base): nothing in the page names them, so say it here if the build forgot them
looks = [n for n in 'ab' if "newLook('%s')" % n in (OUT / 'assets/js/shmup.js').read_text()]
for n in looks:
    f = OUT / 'assets/js' / ('shmup32%s.js' % n); assert f.exists(), 'the build has no %s' % f.name
    assert any((OUT / 'assets/shmup32' / n).glob('*')), 'the build has no pictures for look ' + n   # whether they are all there: bundle-site-test.mjs shooter
def main(p):
    h = (SRC / p / 'index.html').read_text(); return h[h.index('<main'):h.index('</main>')].split('>', 1)[1]
def links(h):
    h = re.sub(r'href="/(research|publications|code)/"', r'href="#\1"', h); h = h.replace('href="/"', 'href="#home"').replace('src="/assets/', 'src="assets/')
    left = re.findall(r'(?:href|src)="/[^"]*"', h); assert not left, left[:5]; return h
home = (SRC / 'index.html').read_text()
header = home[home.index('<header'):home.index('</header>') + 9]; footer = home[home.index('<footer'):home.index('</footer>') + 9]
script = home[home.rindex('<script>'):home.rindex('</script>') + 9]
assert script.count("document.querySelectorAll('.pub')") == 1
script = script.replace("document.querySelectorAll('.pub')", "document.querySelectorAll('[data-page=publications] .pub')")
fonts = re.search(r'<link href="https://fonts.googleapis.com/[^>]*>', home).group(0)
js = [s for s in re.findall(r'<script src="/(assets/js/[^"]+)"[^>]*></script>', home)]
for f in OUT.glob('assets/js/**/*.js'):
    s = f.read_text(); s = s.replace('window.location.search', 'window.__qs').replace('location.search', 'window.__qs')
    if f.name == 'quest.js':
        s, n = re.subn(r"'/(publications|research|code)/'", r"'#\1'", s); assert n >= 3, n
    bad = re.findall(r"['\"]/(?:publications|research|code|assets)/[^'\"]*['\"]", s); bad = [b for b in bad if 'BASE' not in b and b not in ("'/assets/js/'", "'/assets/js/newyear/shirts.js'")]; assert not bad, (f.name, bad)
    f.write_text(s)
pages = '\n'.join('<main class="page-content" data-page="%s" aria-label="%s"%s>%s</main>' % (n, n, '' if n == 'home' else ' hidden', links(main('' if n == 'home' else n))) for n in ('home', 'research', 'publications', 'code'))
out = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Palmer's Progress</title>
<meta name="claude:search" content="A researcher's personal website whose home page is a playable 3D arcade game in box-figure pixel style: run around a small town, dodge peer reviewers, and read signs. Buttons at the top switch between seasonal versions, including a sunset-city New Year's Day level. Also has research, publications and code pages on a dark background.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
%s
<link rel="stylesheet" href="assets/css/swank.css">
<style>
:root{color-scheme:dark}[data-page][hidden]{display:none}
.season{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;justify-content:center;padding:.5rem 1rem;font:500 .8rem/1.3 var(--mono);color:#0b0c10;background:#fcd34d}
.season button{font:inherit;color:inherit;background:none;border:1px solid rgba(11,12,16,.45);padding:.45rem .75rem;cursor:pointer}
.season button[aria-pressed=true]{background:#0b0c10;color:#fcd34d}.season button:focus-visible{outline:2px solid #0b0c10;outline-offset:2px}
</style>
<script>
/* which day it is: the bar at the top, or the link's #name; kept for this tab, because the game reloads the page */
(function(){
  var Q={'new-years-day':'?newyear=1',christmas:'?newyear=0&festive=1',halloween:'?newyear=0&festive=0&halloween=1',ordinary:'?newyear=0&festive=0&halloween=0'},d=null,h=location.hash.slice(1);
  if(Q[h])d=h;else try{d=sessionStorage.getItem('season')}catch(e){}
  if(!Q[d])d='new-years-day';
  try{sessionStorage.setItem('season',d)}catch(e){}
  window.__season=d;window.__seasons=Q;window.__qs=Q[d];
})();
</script>
</head>
<body>
<div class="progress" id="progress"></div>
<div class="season" role="group" aria-label="Which day the game is set on">
<span>Today is</span>
<button type="button" data-season="new-years-day">New Year's Day</button><button type="button" data-season="christmas">Christmas</button><button type="button" data-season="halloween">Halloween</button><button type="button" data-season="ordinary">an ordinary day</button>
</div>
%s
%s
%s
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script>
%s
<script>
(function(){
  var pages=[].slice.call(document.querySelectorAll('[data-page]')),was=null;
  function route(){
    var h=location.hash.slice(1),p=pages.some(function(m){return m.dataset.page===h})?h:'home',at;
    pages.forEach(function(m){m.hidden=m.dataset.page!==p});
    document.querySelectorAll('.site-nav a').forEach(function(a){a.classList.toggle('is-active',a.getAttribute('href')==='#'+p)});
    if(p!==was||h===p){at=p==='home'&&h&&h!=='home'?document.getElementById(h):null;if(at)at.scrollIntoView();else if(was!==null||h===p)window.scrollTo(0,0)}
    if(p==='home'&&was&&was!=='home')window.dispatchEvent(new Event('resize'));
    was=p;
  }
  window.addEventListener('hashchange',function(){var h=location.hash.slice(1);if(window.__seasons[h]&&h!==window.__season){location.reload();return}route()});route();
  document.querySelectorAll('[data-season]').forEach(function(b){
    b.setAttribute('aria-pressed',String(b.dataset.season===window.__season));
    b.addEventListener('click',function(){
      if(b.dataset.season===window.__season)return;
      try{sessionStorage.setItem('season',b.dataset.season)}catch(e){}
      var same=location.hash==='#'+b.dataset.season;location.hash=b.dataset.season;if(same)location.reload();
    });
  });
})();
</script>
%s
</body>
</html>
''' % (fonts, links(header), pages, links(footer), '\n'.join('<script src="%s"%s></script>' % (s, '' if s.endswith('/riff.js') else ' defer') for s in js), script)
(OUT / 'index.html').write_text(out)
files = sorted(str(p.relative_to(OUT)) for p in OUT.rglob('*') if p.is_file() and p.name != '.bundle' and not p.name.startswith('.'))
print(len(files), 'files,', sum((OUT / f).stat().st_size for f in files) // 1024, 'KB'); print('\n'.join(files))
