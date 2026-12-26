/* =============================================================================
   QUEST.JS — "Palmer's Progress", a 64-bit adventure in the N64 sense.
   Three.js third-person world. WASD / arrows to run, Space to jump, F to talk,
   drag to orbit the camera, Esc closes a sign. Touch pad on mobile.
   The longer you play, the less pleasant it gets. That is intentional.
   The eighth fact starts the endgame: first person, a boss, and the shared first-person sound kit (fpsfx.js).
   Finish it and the ending offers a second loop, MASTER QUEST: the same town
   mirrored left to right, nine faster reviewers who have read version 1 (never
   quite as fast as he is, and they give him a few seconds' start), dread that
   comes sooner, three hearts, no markers over the buildings (a building's door
   and roof sign turn green once it has been read), its own score, a green cap
   from Hyrule on his head, and a different boss at the end of it.
   LOOP / MQ / mx() below decide all that.
   ============================================================================= */
(function () {
  'use strict';
  var root = document.getElementById('quest');
  if (!root || typeof THREE === 'undefined') return;

  var view = root.querySelector('.q-view');
  var hudFound = root.querySelector('[data-hud="found"]');
  var hudTotal = root.querySelector('[data-hud="total"]');
  var dlg = root.querySelector('.q-dialog');
  var dlgTitle = dlg.querySelector('.q-dialog__title');
  var dlgBody = dlg.querySelector('.q-dialog__body');
  var dlgLink = dlg.querySelector('.q-dialog__link');
  var dlgHint = dlg.querySelector('.q-dialog__hint');
  var start = root.querySelector('.q-start');
  var prompt = root.querySelector('.q-prompt');
  var toast = root.querySelector('.q-toast');

  /* ------------------------------------------------------------ which loop
     ?loop=2 for one session, else localStorage quest.loop (set by api.startLoop2() from the shooter's first ending).
     Decided before the town exists, because in MASTER QUEST the town is built mirrored: mx() flips every x that is
     placed below (buildings, people, desks, props), so colliders, doors, signs and the reviewers' map all follow. */
  function qp(name, dflt) { var m = location.search.match(new RegExp('[?&]' + name + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : dflt; }
  var LOOP = 1; try { LOOP = parseInt(qp('loop') || localStorage.getItem('quest.loop') || '1', 10); } catch (e) { LOOP = 1; } if (LOOP !== 2) LOOP = 1;
  // The level select (the Konami code on the title sequence, intro.js). sessionStorage only, so it dies with the tab:
  //   quest.cheat = '1'   fifty hearts and fifty ships, for the warped run only: a page load with no warp pending drops it
  //   quest.warp  = {loop, level}   a warp into the OTHER loop has to rebuild the town, so it is left here across a reload.
  //                 It overrides LOOP for this page load only (quest.loop, the saved progress, is never written by a
  //                 warp) and is used up when the game begins.
  // A cheat session neither reads nor writes quest.found / quest.cave: its town starts fresh and the real run is untouched.
  var CHEAT = false, WARP = null;
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { if (v === null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function warpOf(w) {                                              // a clean {loop, level}, or null for anything else
    if (!w || typeof w !== 'object') return null;
    var lp = +w.loop === 2 ? 2 : +w.loop === 1 ? 1 : 0, lv = String(w.level);
    return lp && (lv === 'town' || lv === 'boss' || lv === 'shmup') ? { loop: lp, level: lv } : null;
  }
  try { WARP = warpOf(JSON.parse(ssGet('quest.warp') || 'null')); } catch (e) { WARP = null; }
  if (WARP) { LOOP = WARP.loop; CHEAT = true; ssSet('quest.cheat', '1'); }
  else if (ssGet('quest.cheat') !== null) ssSet('quest.cheat', null);   // the cheat lasts for the warped run, not for the tab
  var MQ = LOOP === 2;
  function mx(x) { return MQ ? -x : x; }

  /* ------------------------------------------------------------ content */
  var PLACES = [
    { id: 'warwick', short: 'WARWICK', x: -34, z: -19.5, w: 9, d: 7, h: 5, wall: 0xb8503f, roof: 0x7a2e24,
      title: 'Warwick, ca. the beginning',
      text: 'An integrated master’s in Mathematics and Statistics at the University of Warwick. Learned that the interesting part of a model is the bit that’s wrong.' },
    { id: 'stats', short: 'STATS DEPT', x: -12, z: -22, w: 11, d: 8, h: 6, wall: 0xd9c39a, roof: 0x6b5a3c,
      title: 'DPhil in Statistics, Oxford',
      text: 'Supervised by Dame Angela McLean and Gil McVean. Built Bayesian models of how HIV-1 escapes the immune system and reverts, within and between hosts, then scaled them to enormous sequence databases.',
      link: { href: 'https://doi.org/10.1038/s41467-019-10724-w', label: 'Nature Communications, 2019' } },
    { id: 'boston', short: 'BROAD / MGH', x: 12, z: -24, w: 13, d: 9, h: 9, wall: 0x5c6b85, roof: 0x2f3a4f,
      title: 'Postdoc, Boston',
      text: 'With Ben Neale and Nick Patterson at the Analytic and Translational Genetics Unit and the Broad Institute. Led the bipolar disorder exome study that named AKAP11, and scanned the whole UK Biobank for genetic dominance.',
      link: { href: 'https://doi.org/10.1038/s41588-022-01034-x', label: 'AKAP11 paper, Nature Genetics' } },
    { id: 'bdi', short: 'BIG DATA INST.', x: 36, z: -22, w: 12, d: 8, h: 7, wall: 0x7fb7c9, roof: 0x2b5c6b,
      title: 'Big Data Institute, now',
      text: 'SMARTbiomed Senior Research Fellow, jointly at the BDI and the Department of Statistics. Co-lead of the (gen)omics theme. Previously a postdoc here with Cecilia Lindgren on infertility, adiposity and compound heterozygosity.',
      link: { href: 'https://www.stats.ox.ac.uk/people/dr-duncan-palmer', label: 'Oxford profile' } },
    { id: 'brava', short: 'BRaVa HQ', x: -30, z: 21, w: 12, d: 8, h: 8, wall: 0xa78bfa, roof: 0x4c3a8f,
      title: 'Biobank Rare-Variant Consortium',
      text: 'Co-lead of BRaVa: sixteen biobanks and cohorts, over 1.2 million sequenced people, one shared protocol. A third of the gene-level hits are invisible in any single biobank. That is the whole point.',
      link: { href: 'https://brava-genetics.github.io/BRaVa/', label: 'brava-genetics.github.io' } },
    { id: 'library', short: 'LIBRARY', x: -6, z: 20, w: 11, d: 9, h: 7, wall: 0xc99a6b, roof: 0x5a3a22,
      title: 'The Library',
      text: 'Papers in Nature, Science, Cell, Nature Genetics and friends. Thirty-eight of them are shelved here, filterable by theme. Google Scholar keeps the rest, and the citation count.',
      link: { href: '/publications/', label: 'Browse the publications', internal: true } },
    { id: 'server', short: 'SERVER ROOM', x: 18, z: 20, w: 9, d: 8, h: 6, wall: 0x3b4252, roof: 0x1f2430,
      title: 'Server Room',
      text: 'The BRaVa pipelines, UKBB_ldsc, a PHESANT fork and mcqueen, the HIV code. It hums. Somewhere a Hail job is still running.',
      link: { href: '/code/', label: 'See the code', internal: true } },
    { id: 'post', short: 'POST OFFICE', x: 36, z: 18, w: 8, d: 6, h: 5, wall: 0xe3625b, roof: 0x8f2f2a,
      title: 'Post Office',
      text: 'Letters reach Duncan at duncan.palmer@stats.ox.ac.uk. Students, postdocs and collaborators especially welcome.',
      link: { href: 'mailto:duncan.palmer@stats.ox.ac.uk', label: 'Send an email' } }
  ];
  var NPCS = [
    { x: -18, z: 2, color: 0x34d399, title: 'A lost postdoc', voice: { base: 430, wave: 'square', spread: 0.45 },
      text: '"Is this the way to the Big Data Institute? I have a Hail job that has been running since 2021."' },
    { x: 44, z: -8, color: 0x1f2430, tie: 0xfcd34d, title: 'Research Finance', voice: { base: 105, wave: 'sawtooth', spread: 0.18 },
      text: '"All your grant money are belong to us. Please complete form FIN-7b in triplicate to request your own overheads back."' }
  ];
  // Baddies: peer reviewers. They roam, they chase, they demand corrections.
  var DEMANDS = [
    'Reviewer 1: "The authors should repeat the entire analysis in a second, unrelated cohort."',
    'Reviewer 2: "Minor comment: please rewrite sections 2 through 6."',
    'Reviewer 3: "I am not convinced. Please add 40 supplementary figures."',
    'Reviewer 2: "Have the authors considered a completely different study design?"',
    'Reviewer 4: "This is out of scope. Also, cite my paper. Twice."',
    'Reviewer 1: "The p-value on page 12 has too many decimal places."',
    'Reviewer 3: "Please provide the raw data, the code, and a blood sample."',
    'Editor: "We have secured a fifth reviewer. They have concerns."'
  ];
  var BADDIES = [
    { x: -20, z: -6 }, { x: 22, z: -4 }, { x: -14, z: 30 }, { x: 30, z: 30 }, { x: 8, z: 12 }, { x: -44, z: 4 }
  ];
  // MASTER QUEST: the same reviewers, having read version 1, plus three more desks; then the whole town flips.
  var DEMANDS2 = [
    'Reviewer 2: "I reviewed this last time. It has not improved."',
    'Reviewer 1: "The authors have addressed none of my concerns, including the ones I did not raise."',
    'Reviewer 3: "Please repeat the analysis in a cohort that does not yet exist."',
    'Reviewer 5: "I was not a reviewer on the first submission. I have concerns about it anyway."',
    'Reviewer 2: "The response to reviewers is longer than the manuscript. Please shorten both."',
    'Reviewer 4: "Minor comment: the entire premise."',
    'Reviewer 6: "Cite my paper. I am aware that you did. Cite it again."',
    'Reviewer 7: "The p-value is now too small. I do not believe it."',
    'Reviewer 8: "I have read Supplementary Note 4. It has not helped."',
    'Reviewer 9: "Reject. I will explain my reasons in my review of the resubmission."',
    'Editor: "We have secured nine reviewers. They have met."'
  ];
  if (MQ) { DEMANDS = DEMANDS2; BADDIES.push({ x: 0, z: -34 }, { x: 46, z: 10 }, { x: -36, z: 36 }); }
  PLACES.forEach(function (p) { p.x = mx(p.x); }); NPCS.forEach(function (n) { n.x = mx(n.x); }); BADDIES.forEach(function (b) { b.x = mx(b.x); });
  // Every building is turned to face the fountain at the origin: its door (the +z face of the model) looks down the
  // line to the centre of town. p.yaw is the group's rotation.y; local (lx, lz) sits at the world point below.
  // The turned footprint swings its corners out: the rows nearest the roads (warwick, bdi, brava) sit 1.5-5 units
  // further out than they did unturned, so every corner, plinth and eave clears the kerbs at z = +-12.2 and the lamps.
  PLACES.forEach(function (p) { p.yaw = Math.atan2(-p.x, -p.z); });
  function placeAt(p, lx, lz) { var s = Math.sin(p.yaw), c = Math.cos(p.yaw); return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c }; }

  /* ------------------------------------------------------------ rng */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rnd = mulberry32(20130696);

  /* ------------------------------------------------------------ scene */
  var WORLD = 52;                                   // half-extent
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8ec9ff);
  scene.fog = new THREE.Fog(0x8ec9ff, 55, 120);

  var camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 300);
  var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('tabindex', '0');
  view.appendChild(renderer.domElement);

  var RETRO = 0.9;                                   // render scale: N64 chic
  function resize() {
    var w = view.clientWidth, h = view.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * RETRO);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  var hemi = new THREE.HemisphereLight(0xbfe4ff, 0x3a7a3a, 0.85); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff2d0, 1.1);
  sun.position.set(40, 60, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70; sun.shadow.camera.right = 70; sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
  sun.shadow.camera.near = 10; sun.shadow.camera.far = 160; sun.shadow.bias = -0.0015;
  scene.add(sun);

  var flat = function (c) { return new THREE.MeshLambertMaterial({ color: c }); };
  // dread: 0 at PRESS START, 1 when the world is fully wrong. DREAD_TIME is the 240 s of play it takes to reach 1, the
  // same in both loops (so 0.7 at 168 s), and at SURGE_AT the score pushes its tempo up a notch (Riff.takeover). The sky,
  // lights, reviewers and music all follow it; the camera does not. First person waits for the eighth fact (startEndgame).
  var dread = parseFloat((location.search.match(/[?&]dread=([\d.]+)/) || [0, 0])[1]) || 0, DREAD_TIME = 240, SURGE_AT = 0.7, surged = false;
  var DAY = { sky: new THREE.Color(0x8ec9ff), hemiSky: new THREE.Color(0xbfe4ff), hemiGround: new THREE.Color(0x3a7a3a), sun: new THREE.Color(0xfff2d0) };
  var DUSK = { sky: new THREE.Color(0x2a0a1e), hemiSky: new THREE.Color(0x5a1a2a), hemiGround: new THREE.Color(0x140a0a), sun: new THREE.Color(0xff3b2a) };
  var fading = [];   // { mat, from, to }
  function fade(mat, to) { fading.push({ mat: mat, from: mat.color.clone(), to: new THREE.Color(to) }); return mat; }

  // ground
  var groundGeo = new THREE.PlaneGeometry(WORLD * 2 + 40, WORLD * 2 + 40, 140, 140);
  (function () {
    var pos = groundGeo.attributes.position, col = [];
    for (var i = 0; i < pos.count; i++) {
      var gx = pos.getX(i), gz = -pos.getY(i);
      var edge = Math.max(0, Math.max(Math.abs(gx), Math.abs(gz)) - WORLD + 2) / 14;   // only rise near the border
      var h = edge * (2 + Math.sin(gx * 0.21) * Math.cos(gz * 0.17) * 1.5) * edge;
      pos.setZ(i, h);
      var v = 0.9 + Math.sin(gx * 0.9) * Math.cos(gz * 0.7) * 0.06;
      col.push(0.25 * v, 0.6 * v, 0.36 * v);
    }
    groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    groundGeo.computeVertexNormals();
  })();
  var groundMat = fade(new THREE.MeshLambertMaterial({ vertexColors: true }), 0x6a3a44);
  var ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // patchy grass
  for (var i = 0; i < 90; i++) {
    var g = new THREE.Mesh(new THREE.CircleGeometry(2 + rnd() * 5, 7), flat(rnd() < 0.5 ? 0x3a8f54 : 0x47a664));
    g.rotation.x = -Math.PI / 2; g.position.set(mx((rnd() * 2 - 1) * WORLD), 0.01, (rnd() * 2 - 1) * WORLD); g.receiveShadow = true; scene.add(g);
  }

  // roads
  function road(x, z, w, d) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flat(0xcbb47e));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true; scene.add(m);
  }
  road(0, -10, 90, 4); road(0, 10, 90, 4); road(0, 0, 4, 24); road(mx(-40), 0, 4, 24); road(mx(40), 0, 4, 24);
  function kerb(x, z, w, d) { var k = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), flat(0xb8b09a)); k.position.set(x, 0.06, z); k.receiveShadow = true; k.castShadow = true; scene.add(k); }
  [-12.2, -7.8, 7.8, 12.2].forEach(function (z) { kerb(0, z, 90, 0.35); });
  var bushGeo = new THREE.IcosahedronGeometry(0.7, 2), bushMat = fade(flat(0x2f8f4e), 0x2a1a10);

  // lake
  var lakeMat = fade(new THREE.MeshLambertMaterial({ color: 0x3c86e6, transparent: true, opacity: 0.9 }), 0x4a0a14);
  var lake = new THREE.Mesh(new THREE.CircleGeometry(9, 12), lakeMat);
  lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.03, 40); scene.add(lake);
  var sand = new THREE.Mesh(new THREE.RingGeometry(9, 11, 12), flat(0xe5d59a));
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.015, 40); sand.receiveShadow = true; scene.add(sand);

  var colliders = [];  // {x,z,hw,hd[,yaw]} boxes (yaw = rotation.y, so the test is done in the box's own frame), or {x,z,r}
  colliders.push({ x: 0, z: 40, r: 11, water: 9 });   // water: the radius of the water itself (the sand ring runs to 11). The Warthog is amphibious: it ignores this collider (collide(x, z, r, true)) and wallows inside r 9; everyone on foot is kept off as before
  var PROPS = [];      // soft dressing with no collider ({x, z, r, kind, mesh|group}: bushes, flowers): only the Warthog looks at it (smashes bushes, flattens flowers)

  // hills at the border (not colliders; HILLS lets the Warthog's chase camera keep out of them: x, z and the radius at its height)
  var HILLS = [];
  for (i = 0; i < 40; i++) {
    var a = (i / 40) * Math.PI * 2, R = WORLD + 12 + rnd() * 8, hr = 9 + rnd() * 9;
    var hill = new THREE.Mesh(new THREE.IcosahedronGeometry(hr, 2), flat(rnd() < .5 ? 0x2f7d4a : 0x35895a));
    hill.scale.y = 0.6 + rnd() * 0.6; hill.position.set(mx(Math.cos(a) * R), -2, Math.sin(a) * R); hill.castShadow = true; scene.add(hill);
    HILLS.push({ x: hill.position.x, z: hill.position.z, r: Math.sqrt(Math.max(0, hr * hr - Math.pow(8.5 / hill.scale.y, 2))) + 1.5 });
  }

  // trees
  var trunkGeo = new THREE.CylinderGeometry(0.22, 0.42, 1.6, 10);
  var pineGeo = [new THREE.ConeGeometry(1.7, 2.2, 12), new THREE.ConeGeometry(1.35, 1.9, 12), new THREE.ConeGeometry(0.95, 1.6, 12)];
  var puffGeo = new THREE.IcosahedronGeometry(1, 2);
  var trunkMat = flat(0x5a3a22), leafMats = [fade(flat(0x1f5e34), 0x2a1a12), fade(flat(0x2a7a44), 0x3a2416), fade(flat(0x3b9556), 0x4a2a18), fade(flat(0x4aa862), 0x3a2010)];
  function tree(x, z) {
    var t = new THREE.Group();
    var trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.position.y = 0.8; trunk.castShadow = true; t.add(trunk);
    var mat = leafMats[Math.floor(rnd() * leafMats.length)];
    if (rnd() < 0.5) {
      pineGeo.forEach(function (g, k) { var leaf = new THREE.Mesh(g, mat); leaf.position.y = 2.0 + k * 1.0; leaf.castShadow = true; t.add(leaf); });
    } else {
      for (var k = 0; k < 5; k++) {
        var puff = new THREE.Mesh(puffGeo, k ? mat : leafMats[(leafMats.indexOf(mat) + 1) % leafMats.length]);
        var r = k ? 0.75 + rnd() * 0.45 : 1.25;
        puff.scale.set(r, r * 0.85, r); puff.position.set(k ? (rnd() - .5) * 1.6 : 0, 2.6 + (k ? (rnd() - .5) * 0.8 : 0.2), k ? (rnd() - .5) * 1.6 : 0);
        puff.castShadow = true; t.add(puff);
      }
    }
    var s = 0.8 + rnd() * 0.7; t.scale.set(s, s, s);
    t.position.set(x, 0, z); t.rotation.y = rnd() * 6.28; scene.add(t);
    colliders.push({ x: x, z: z, r: 0.6 * s });
  }
  function blocked(x, z, pad) {
    if (Math.abs(x) < 3 && Math.abs(z) < 14) return true;
    if (Math.abs(z + 10) < 3 || Math.abs(z - 10) < 3) return true;
    if (Math.abs(Math.abs(x) - 40) < 3 && Math.abs(z) < 14) return true;
    if (Math.hypot(x, z - 40) < 13) return true;
    for (var k = 0; k < PLACES.length; k++) {   // in the building's own frame: 3 units extra along its door axis
      var p = PLACES[k], dx = x - p.x, dz = z - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < p.w / 2 + pad && Math.abs(lz) < p.d / 2 + pad + 3) return true;
    }
    for (k = 0; k < NPCS.length; k++) if (Math.hypot(x - NPCS[k].x, z - NPCS[k].z) < 3) return true;
    if (Math.hypot(x, z) < 5) return true;
    return false;
  }
  for (i = 0; i < 170; i++) {
    var tx = mx((rnd() * 2 - 1) * WORLD), tz = (rnd() * 2 - 1) * WORLD;
    if (!blocked(tx, tz, 2.5)) tree(tx, tz);
  }
  // flowers
  var flowerGeo = new THREE.SphereGeometry(0.18, 8, 6), stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5);
  var flowerMats = [fade(flat(0xf5e663), 0x3a2a10), fade(flat(0xf78fb3), 0x3a1018), fade(flat(0xffffff), 0x2a2020), fade(flat(0x8ad4ff), 0x1a1a2a), fade(flat(0xfb7185), 0x3a0a10)];
  var stemMat = flat(0x2f7d4a);
  for (i = 0; i < 260; i++) {
    tx = mx((rnd() * 2 - 1) * WORLD); tz = (rnd() * 2 - 1) * WORLD;
    if (blocked(tx, tz, 1)) continue;
    var fl = new THREE.Group();
    var st = new THREE.Mesh(stemGeo, stemMat); st.position.y = 0.2; fl.add(st);
    var f = new THREE.Mesh(flowerGeo, flowerMats[i % 5]); f.position.y = 0.42; fl.add(f);
    fl.position.set(tx, 0, tz); fl.rotation.y = rnd(); scene.add(fl); PROPS.push({ x: tx, z: tz, r: 0.2, kind: 'flower', group: fl });
  }
  // rocks
  var rockGeo = new THREE.DodecahedronGeometry(0.6, 1), rockMat = flat(0x8b8f9a);
  for (i = 0; i < 40; i++) {
    tx = mx((rnd() * 2 - 1) * WORLD); tz = (rnd() * 2 - 1) * WORLD;
    if (blocked(tx, tz, 1.5)) continue;
    var rk = new THREE.Mesh(rockGeo, rockMat); var rs = 0.5 + rnd(); rk.scale.set(rs, rs * 0.6, rs); rk.position.set(tx, 0.1, tz); rk.rotation.set(rnd(), rnd(), rnd()); rk.castShadow = true; scene.add(rk);
    colliders.push({ x: tx, z: tz, r: 0.6 * rs, h: 0.8 });
  }
  // lamp posts along the roads
  var postGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8), lampGeo = new THREE.SphereGeometry(0.28, 12, 10);
  var postMat = flat(0x2b303c), lampMat = new THREE.MeshLambertMaterial({ color: 0xfff1b0, emissive: 0xffd77a, emissiveIntensity: 0.8 });
  var lampEm0 = lampMat.emissive.clone(), lampEm1 = new THREE.Color(0xff2a1a);
  function lamp(x, z) {
    var g = new THREE.Group();
    var po = new THREE.Mesh(postGeo, postMat); po.position.y = 1.6; po.castShadow = true; g.add(po);
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), postMat); arm.position.set(mx(0.3), 3.1, 0); g.add(arm);
    var la = new THREE.Mesh(lampGeo, lampMat); la.position.set(mx(0.62), 3.0, 0); g.add(la);
    g.position.set(x, 0, z); scene.add(g); colliders.push({ x: x, z: z, r: 0.25, prop: { group: g, kind: 'lamp' } });   // prop: the Warthog can smash it
  }
  function inPlace(x, z, pad) {                      // inside some building's turned collider, with a margin
    for (var k = 0; k < PLACES.length; k++) {
      var p = PLACES[k], dx = x - p.x, dz = z - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      if (Math.abs(dx * c - dz * s) < p.w / 2 + 0.4 + pad && Math.abs(dx * s + dz * c) < p.d / 2 + 0.4 + pad) return true;
    }
    return false;
  }
  for (i = -36; i <= 36; i += 12) { if (!inPlace(mx(i), -13, 0.8)) lamp(mx(i), -13); if (!inPlace(mx(i), 13, 0.8)) lamp(mx(i), 13); }
  // benches
  var benchSeat = new THREE.BoxGeometry(1.8, 0.1, 0.5), benchLeg = new THREE.BoxGeometry(0.1, 0.45, 0.45), woodMat = flat(0x8a5a2b);
  function bench(x, z, rot) {
    var g = new THREE.Group();
    var seat = new THREE.Mesh(benchSeat, woodMat); seat.position.y = 0.5; seat.castShadow = true; g.add(seat);
    var back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), woodMat); back.position.set(0, 0.78, -0.22); g.add(back);
    [-0.8, 0.8].forEach(function (lx) { var l = new THREE.Mesh(benchLeg, postMat); l.position.set(lx, 0.25, 0); g.add(l); });
    g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); colliders.push({ x: x, z: z, r: 0.9, h: 1.1, prop: { group: g, kind: 'bench' } });
  }
  bench(mx(-6), -7, 0); bench(mx(6), -7, 0); bench(mx(-6), 7, Math.PI); bench(mx(6), 7, Math.PI);
  // fountain at the crossroads
  var fountain = { group: new THREE.Group(), collider: { x: 0, z: 0, r: 3.0 } };
  scene.add(fountain.group);
  (function () {
    var scene = fountain.group;   // everything below lands in the group, so the whole fountain can be removed at once
    var basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.6, 24), flat(0xb8bcc8)); basin.position.set(0, 0.3, 0); basin.castShadow = true; basin.receiveShadow = true; scene.add(basin);
    var water = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.1, 24), new THREE.MeshLambertMaterial({ color: 0x4a9be8, transparent: true, opacity: 0.85 })); water.position.set(0, 0.62, 0); scene.add(water);
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 1.6, 12), flat(0xb8bcc8)); col.position.set(0, 1.2, 0); col.castShadow = true; scene.add(col);
    var top = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), flat(0xd6dae6)); top.position.set(0, 2.1, 0); top.castShadow = true; scene.add(top);
    var drops = new THREE.Group();
    for (var k = 0; k < 14; k++) { var d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshLambertMaterial({ color: 0x9fd0ff })); d.userData.k = k; drops.add(d); }
    scene.add(drops); window.__fountain = drops;
    colliders.push(fountain.collider);
  })();
  // clouds
  var cloudMat = fade(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }), 0x2a1018), clouds = [];
  for (i = 0; i < 14; i++) {
    var cg = new THREE.Group();
    for (var k = 0; k < 5; k++) { var cp = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 2.5, 10, 8), cloudMat); cp.position.set((rnd() - .5) * 8, (rnd() - .5) * 1.5, (rnd() - .5) * 4); cg.add(cp); }
    cg.position.set(mx((rnd() * 2 - 1) * 90), 28 + rnd() * 10, (rnd() * 2 - 1) * 90); cg.userData.v = 0.4 + rnd() * 0.6; scene.add(cg); clouds.push(cg);
  }

  /* ------------------------------------------------------------ signs */
  function labelTex(text, bg, fg) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var x = c.getContext('2d');
    x.fillStyle = '#1a1d26'; x.fillRect(0, 0, 512, 96);
    x.fillStyle = bg; x.fillRect(6, 6, 500, 84);
    x.fillStyle = fg; x.font = 'bold 40px "Press Start 2P", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 256, 52);
    var tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  }
  function labelSprite(text, bg, fg) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(text, bg, fg), depthTest: true }));
    sp.scale.set(8, 1.5, 1);
    return sp;
  }

  /* ------------------------------------------------------------ buildings */
  var markers = [], winMats = [];
  PLACES.forEach(function (p) {
    var grp = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), flat(p.wall));
    body.position.y = p.h / 2; body.castShadow = true; body.receiveShadow = true; grp.add(body);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(p.w, p.d) * 0.78, p.h * 0.45, 4), flat(p.roof));
    roof.position.y = p.h + p.h * 0.225; roof.rotation.y = Math.PI / 4; roof.castShadow = true; grp.add(roof);
    var eave = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.8, 0.25, p.d + 0.8), flat(p.roof)); eave.position.y = p.h + 0.1; eave.castShadow = true; grp.add(eave);
    var chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), flat(0x6b5a4a)); chimney.position.set(mx(p.w * 0.3), p.h + 1.0, -p.d * 0.2); chimney.castShadow = true; grp.add(chimney);
    // plinth and steps
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.6, 0.3, p.d + 0.6), flat(0x9aa0ad)); plinth.position.y = 0.15; plinth.receiveShadow = true; grp.add(plinth);
    var steps = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.2), flat(0xb8bcc8)); steps.position.set(0, 0.1, p.d / 2 + 0.8); steps.receiveShadow = true; grp.add(steps);
    // door with frame, on the +z face (the face turned to the fountain, see p.yaw)
    var frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.7, 0.35), flat(0xf4f6fb)); frame.position.set(0, 1.35, p.d / 2 + 0.05); grp.add(frame);
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.3), flat(0x1a1d26)); door.position.set(0, 1.2, p.d / 2 + 0.12); grp.add(door);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), flat(0xfcd34d)); knob.position.set(mx(0.55), 1.2, p.d / 2 + 0.3); grp.add(knob);
    // windows
    var winMat = new THREE.MeshLambertMaterial({ color: 0xffe9a8, emissive: 0xffd77a, emissiveIntensity: 0.5 }); winMats.push(winMat);
    for (var wx = -p.w / 2 + 1.5; wx <= p.w / 2 - 1.5; wx += 2.2) {
      if (Math.abs(wx) < 1.6) continue;
      for (var wy = 1.8; wy < p.h - 1; wy += 2.4) {
        var wf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.45, 0.14), flat(0xf4f6fb)); wf.position.set(wx, wy, p.d / 2 + 0.04); grp.add(wf);
        var win = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 0.2), winMat); win.position.set(wx, wy, p.d / 2 + 0.05); grp.add(win);
        var bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.05), flat(0x2b303c)); bar1.position.set(wx, wy, p.d / 2 + 0.18); grp.add(bar1);
        var sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.3), flat(0xd6dae6)); sill.position.set(wx, wy - 0.7, p.d / 2 + 0.12); grp.add(sill);
      }
    }
    var sign = labelSprite(p.short, '#f1d7b0', '#1a1d26'); sign.position.set(0, p.h + p.h * 0.45 + 1.4, 0); grp.add(sign);
    grp.position.set(p.x, 0, p.z); grp.rotation.y = p.yaw; scene.add(grp);
    p.group = grp; p.sign = sign; p.doorMesh = door; p.collider = { x: p.x, z: p.z, hw: p.w / 2 + 0.4, hd: p.d / 2 + 0.4, yaw: p.yaw, h: p.h }; p.bushes = [];
    colliders.push(p.collider);
    p.door = placeAt(p, 0, p.d / 2 + 1.6);
    [-1, 1].forEach(function (sd) { var bsh = new THREE.Mesh(bushGeo, bushMat), at = placeAt(p, sd * 1.9, p.d / 2 + 0.6); bsh.position.set(at.x, 0.45, at.z); bsh.scale.set(1, 0.8, 1); bsh.castShadow = true; scene.add(bsh); p.bushes.push(bsh); PROPS.push({ x: at.x, z: at.z, r: 0.7, kind: 'bush', mesh: bsh }); });
    // marker (MASTER QUEST hides them: the signs stay, so the player has to read the town)
    var mk = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0xfcd34d, emissive: 0xfcd34d, emissiveIntensity: 0.5 }));
    var mkAt = placeAt(p, 0, p.d / 2 + 0.6); mk.position.set(mkAt.x, 3.6, mkAt.z); mk.castShadow = true; mk.visible = !MQ; scene.add(mk);
    p.marker = mk; markers.push(mk);
  });

  /* ------------------------------------------------------------ people */
  function boxMan(o) {
    var g = new THREE.Group();
    var skin = flat(0xf6d3b0), suit = flat(o.suit || 0x6f7787), dark = flat(0x2b303c), hairM = flat(o.hair || 0xf2d16b);
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.5), suit); body.position.y = 1.35; body.castShadow = true; g.add(body);
    var shirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 0.08), flat(0xf4f6fb)); shirt.position.set(0, 1.38, 0.27); g.add(shirt);
    var tie = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.05), flat(o.tie || 0xc9a1c9)); tie.position.set(0, 1.35, 0.33); g.add(tie);
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), skin); head.position.y = 2.35; head.castShadow = true; g.add(head);
    var hair = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.88), hairM); hair.position.y = 2.68; g.add(hair);
    var hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 0.25), hairM); hairBack.position.set(0, 2.45, -0.34); g.add(hairBack);
    if (o.glasses !== false) {
      var lens = new THREE.BoxGeometry(0.26, 0.2, 0.06), lensMat = flat(0x1f2430);
      var l1 = new THREE.Mesh(lens, lensMat); l1.position.set(-0.19, 2.36, 0.42); g.add(l1);
      var l2 = new THREE.Mesh(lens, lensMat); l2.position.set(0.19, 2.36, 0.42); g.add(l2);
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), lensMat); bridge.position.set(0, 2.38, 0.42); g.add(bridge);
    }
    if (o.angry) {
      [-0.19, 0.19].forEach(function (ex, i) { var b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.06), flat(0x2b1a10)); b.position.set(ex, 2.5, 0.43); b.rotation.z = i ? 0.35 : -0.35; g.add(b); });
    }
    var armGeo = new THREE.BoxGeometry(0.26, 1.0, 0.26), legGeo = new THREE.BoxGeometry(0.34, 0.9, 0.34);
    var la = new THREE.Mesh(armGeo, suit), ra = new THREE.Mesh(armGeo, suit);
    la.position.set(-0.6, 1.4, 0); ra.position.set(0.6, 1.4, 0); la.castShadow = ra.castShadow = true;
    var ll = new THREE.Mesh(legGeo, dark), rl = new THREE.Mesh(legGeo, dark);
    ll.position.set(-0.22, 0.45, 0); rl.position.set(0.22, 0.45, 0); ll.castShadow = rl.castShadow = true;
    [la, ra].forEach(function (m) { m.geometry.translate(0, -0.45, 0); m.position.y += 0.45; });
    [ll, rl].forEach(function (m) { m.geometry.translate(0, -0.4, 0); m.position.y += 0.4; });
    g.add(la); g.add(ra); g.add(ll); g.add(rl);
    g.userData = { la: la, ra: ra, ll: ll, rl: rl };
    return g;
  }
  var rig = boxMan;
  function pose(char, m) {
    var u = char.userData, sp = m.speed || 0;
    if (m.air) { u.la.rotation.x = -2.4; u.ra.rotation.x = -2.4; u.ll.rotation.x = 0.5; u.rl.rotation.x = -0.4; return; }
    if (sp > 0.05) { var sw = Math.sin(m.walk) * 0.9 * Math.min(1, sp * 1.5); u.la.rotation.x = -sw; u.ra.rotation.x = sw; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; }
    else { u.la.rotation.x *= 0.8; u.ra.rotation.x *= 0.8; u.ll.rotation.x *= 0.8; u.rl.rotation.x *= 0.8; }
  }
  scene.add(camera);
  var weapon = new THREE.Group(); camera.add(weapon); weapon.visible = false;
  // Two weapons live in the same group and take turns: the crumpled rebuttal, and the thing the emeritus
  // professor keeps in the rubble. api.setWeapon({kind}) swaps them; WPOSE holds each one's hold and recoil.
  var wPaper = new THREE.Group(), wBfg = new THREE.Group();
  weapon.add(wPaper); weapon.add(wBfg); wBfg.visible = false;
  var bfgGlowMat = null, bfgHalo = null, bfgLamp = null;
  var armMats = [];                                   // [material, 'hand' | 'sleeve' | 'cuff']: the first-person arm, recoloured under a skin (hats.palette)
  var WPOSE = {
    paper: { x: 0.3, y: -0.16, z: -0.62, s: 0.42, rx: 0, ry: 0, ky: 0.07, kz: 0.15, krot: 0.6, bob: 1, tight: 0 },
    // The BFG is only ever seen from one angle - stood in the rubble, pitched up at the badge - and at the old
    // +0.11 rad it presented its top rail and read as a pale olive board. Nose well up and canted across the
    // view instead: the barrel runs up out of the bottom-right corner and ends in the muzzle block, which is
    // the thing the eye lands on.
    bfg:   { x: 0.20, y: -0.28, z: -0.84, s: 0.215, rx: 0.44, ry: 0.28, ky: 0.06, kz: 0.24, krot: 0.8, bob: 0.5, tight: 1 }
  };
  (function () {
    var lit = function (c) { return new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.45 }); };
    var hand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), lit(0xf6d3b0)); hand.position.set(0, -0.08, 0.05); wPaper.add(hand);
    armMats.push([hand.material, 'hand']);
    var sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.35), lit(0x6f7787)); sleeve.position.set(0, -0.12, 0.32); wPaper.add(sleeve);
    armMats.push([sleeve.material, 'sleeve']);
    var paper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.02), lit(0xf4f6fb)); paper.position.set(0.02, 0.2, -0.1); paper.rotation.x = -0.25; wPaper.add(paper); wPaper.userData.paper = paper;
    for (var k = 0; k < 6; k++) { var ln = new THREE.Mesh(new THREE.BoxGeometry(0.22 - (k % 2) * 0.06, 0.02, 0.005), lit(k ? 0x9aa3b8 : 0xb91c1c)); ln.position.set(0.0, 0.15 - k * 0.055, 0.013); paper.add(ln); }
    weapon.scale.set(0.42, 0.42, 0.42);
    weapon.position.set(0.3, -0.16, -0.62);
  })();
  // THE BFG: a green-grey box cannon, both hands on it, a wide muzzle and an aperture that lights up as it winds.
  (function () {
    // held up against a first-person view, a Lambert box is whatever the sky happens to be: self-lit, like the
    // paper ball, so the thing reads the same in a red dread sky as it does in space.
    var lit = function (c) { var m = new THREE.MeshLambertMaterial({ color: c }); m.emissive = new THREE.Color(c); m.emissiveIntensity = 0.62; return m; };
    function box(w, h, d, mat, x, y, z, p) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (p || wBfg).add(m); return m; }
    var shell = lit(0x7c8c6e), shell2 = lit(0x566349), trim = lit(0xa9b69f), dark = lit(0x2b3327);
    var skin = lit(0xf6d3b0), cuff = lit(0x6f7787), copper = lit(0xc08a46);
    armMats.push([skin, 'hand']); armMats.push([cuff, 'cuff']);
    box(0.78, 0.6, 1.9, shell, 0, -0.04, -0.1);                                   // receiver
    box(0.9, 0.16, 1.2, shell2, 0, 0.28, -0.22);                                  // hump along the top
    // Ribs, not stripes. At y 0.3 the vents were buried inside the hump, which is why the whole top of the gun
    // came out as one unbroken pale board from the only angle anybody looks at it. They stand proud of it now.
    var v; for (v = 0; v < 5; v++) box(1.04, 0.16, 0.1, dark, 0, 0.38, -0.62 + v * 0.2);   // vents
    for (v = -1; v <= 1; v += 2) { box(0.1, 0.5, 0.86, shell2, v * 0.46, -0.02, -0.28); box(0.14, 0.14, 1.1, copper, v * 0.44, 0.16, 0.18); }  // fins and cooling pipes
    box(1.12, 0.92, 0.5, shell, 0, -0.02, -1.22);                                 // the muzzle block: deliberately too big
    box(1.2, 0.14, 0.56, trim, 0, 0.44, -1.22); box(1.2, 0.14, 0.56, trim, 0, -0.48, -1.22);
    for (v = -1; v <= 1; v += 2) box(0.16, 0.7, 0.56, trim, v * 0.56, -0.02, -1.22);
    box(0.62, 0.62, 0.1, dark, 0, -0.02, -1.44);                                  // aperture recess
    // one shared glow material: the muzzle aperture (which the player never sees), a strip down the vents and
    // the core at the back of the receiver (which he sees the whole time). All three brighten as it winds up.
    bfgGlowMat = new THREE.MeshBasicMaterial({ color: 0x2f6b3f, fog: false });
    box(0.46, 0.46, 0.06, bfgGlowMat, 0, -0.02, -1.49);
    // The business end, stacked so it reads from BEHIND - the only place the man holding it stands. Nearest
    // him a pale lip, then a glowing collar a finger's width proud of it, then the muzzle block itself: a
    // bright rim, a green rim, and a fat block, which is what a cannon looks like from the wrong end.
    box(1.24, 1.04, 0.07, trim, 0, -0.02, -1.0);
    box(1.34, 1.14, 0.06, bfgGlowMat, 0, -0.02, -0.93);
    box(0.3, 0.1, 1.06, bfgGlowMat, 0, 0.44, -0.22);                              // the lit seam down the spine
    box(0.36, 0.36, 0.06, bfgGlowMat, 0, -0.04, 1.29);                            // the core, facing the player
    bfgHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ color: 0x5cff8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    bfgHalo.position.set(0, -0.02, -0.86); wBfg.add(bfgHalo);   // behind the collar, where it can be seen
    box(0.5, 0.52, 0.44, shell2, 0, -0.04, 0.96); box(0.42, 0.42, 0.16, copper, 0, -0.04, 1.22);   // battery pack at the back
    box(0.26, 0.42, 0.3, dark, 0.02, -0.5, 0.42);                                 // pistol grip
    box(0.22, 0.2, 0.28, skin, 0.02, -0.72, 0.42); box(0.26, 0.24, 0.34, cuff, 0.02, -0.78, 0.7);        // right hand on the grip
    wBfg.userData.left = [box(0.24, 0.22, 0.3, skin, -0.48, -0.42, -0.62), box(0.28, 0.26, 0.36, cuff, -0.56, -0.5, -0.36)];    // left hand under the barrel
    box(0.2, 0.3, 0.26, dark, -0.48, -0.24, -0.62);                               // the foregrip it is holding
    bfgLamp = new THREE.PointLight(0x4dff8a, 0, 6, 2); bfgLamp.position.set(0, -0.02, -1.7); wBfg.add(bfgLamp);
  })();
  var shotGeo = new THREE.IcosahedronGeometry(0.13, 0), shotMat = new THREE.MeshLambertMaterial({ color: 0xf4f6fb, emissive: 0xf4f6fb, emissiveIntensity: 0.5 });
  // the plasma ball: fat, slow, expensive-looking. One shared geometry/material set, three meshes per shot.
  var bfgGeo = new THREE.IcosahedronGeometry(0.5, 1), bfgMat = new THREE.MeshBasicMaterial({ color: 0xcaffd8, fog: false });
  var bfgSkinGeo = new THREE.IcosahedronGeometry(0.72, 1), bfgSkinMat = new THREE.MeshBasicMaterial({ color: 0x3dff7a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  var bfgAuraGeo = new THREE.IcosahedronGeometry(1.0, 0), bfgAuraMat = new THREE.MeshBasicMaterial({ color: 0x18d95a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  // One PointLight for every plasma ball there will ever be. A light per shot swung the scene's light count
  // between one and four, and three.js recompiles every material the first time it sees each count, so the
  // opening shots of the fight each cost a stutter. This one is made once, when the gun arrives, and follows
  // whichever ball is newest.
  var plasmaLamp = null;
  function plasmaLight() {
    if (!plasmaLamp) { plasmaLamp = new THREE.PointLight(0x3dff7a, 0, 30, 1.8); plasmaLamp.position.set(0, -60, 0); scene.add(plasmaLamp); }
    return plasmaLamp;
  }
  var sparkGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2), sparkMat = new THREE.MeshBasicMaterial({ color: 0x7dff9e, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  var sparks = [], sparkPool = [], SPARK_CAP = 70;
  var player = boxMan({});
  player.position.set(0, 0, 4);
  scene.add(player);
  // MASTER QUEST: he has been here before, so he dresses for it. A green cap from Hyrule: a band over the hair, a
  // crown, then three shrinking boxes and a tip, each hung off the end of the last so the whole thing flops back
  // and down off his head. It streams out behind when he runs and flips over when he jumps (capFlop, in update).
  // Loop 1 never builds it. In first person the camera ends up inside his head, so it goes before the lens reaches it.
  var cap = null;
  if (MQ) (function () {
    var green = flat(0x43a047), deep = flat(0x2e7d32);
    function box(w, h, d, mat, x, y, z, parent) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
    var base = new THREE.Group(); base.position.set(0, 2.84, 0); player.add(base);          // the top of his hair
    box(0.94, 0.18, 0.84, deep, 0, 0.05, -0.06, base);                                      // band: the fringe still shows in front
    box(0.8, 0.2, 0.66, green, 0, 0.22, -0.12, base);                                       // crown
    var joints = [], parent = base, LEN = [0.44, 0.38, 0.32, 0.24], SIZE = [[0.66, 0.24], [0.5, 0.2], [0.36, 0.16], [0.2, 0.12]];
    var REST = [0.12, -0.42, -0.5, -0.45], LEAN = [0, 0.3, 0.22, 0.14];                     // radians about x (+ lifts, - droops), and a lean to his left
    for (var k = 0; k < 4; k++) {
      var j = new THREE.Group();
      if (k) j.position.set(0, 0, -LEN[k - 1] + 0.04); else j.position.set(0, 0.24, -0.34);
      j.rotation.x = REST[k]; j.rotation.y = LEAN[k]; parent.add(j);
      box(SIZE[k][0], SIZE[k][1], LEN[k], k % 2 ? deep : green, 0, 0, -LEN[k] / 2, j);
      joints.push(j); parent = j;
    }
    cap = { base: base, joints: joints, rest: REST, share: [0.35, 0.8, 0.9, 0.7], at: new THREE.Vector3() };
  })();
  // HATS (hats.js, optional): one more hat for every honest loop-1 clear (quest.clears, kept by shmup.js), a tower of
  // up to nine; ten clears and twenty change the man himself. In Master Quest the tower stands on the green cap.
  // ?clears=N overrides the count for one page load (test hook). No module, or a throw: the plain man, as before.
  var CLEARS = 0, hats = null, hatLift = 0;
  try { CLEARS = parseInt(localStorage.getItem('quest.clears'), 10) || 0; } catch (e) { CLEARS = 0; }
  if (/^\d+$/.test(qp('clears', ''))) CLEARS = parseInt(qp('clears', '0'), 10);
  if (CLEARS > 0) try {
    hats = window.QuestHats ? window.QuestHats({ THREE: THREE, flat: flat }) : null;
    if (hats) {
      hats.apply(player, CLEARS, MQ ? { baseY: 3.18, mq: true } : {});
      if (MQ && cap && hats.skin() === 'chief') { cap.base.position.y = 2.93; hats.apply(player, CLEARS, { baseY: 3.27, mq: true }); }   // the cap sits on the helmet
      var hatPal = hats.palette();
      if (hatPal) armMats.forEach(function (a) { var c = hatPal[a[1]]; if (typeof c === 'number') { a[0].color.setHex(c); if (a[0].emissive) a[0].emissive.setHex(c); } });
      hatLift = hats.height() > 3 ? hats.height() * 0.18 : 0;      // a tall tower: look a little higher so a jump keeps it in frame
      if (!isFinite(hatLift)) hatLift = 0;
    }
  } catch (e) { hats = null; hatLift = 0; }
  var hatAt = new THREE.Vector3();
  // NEW YEAR'S DAY (newyear.js, optional): from 06:00 on 1 Jan to midnight by the visitor's clock (?newyear=1 / 0 forces it) the
  // page opens on GRANT THEFT AUTHOR, a level of its own with its own title, renderer and copy of three.js; nyStart (by the
  // title sequence) hands it the start overlay and gets back either the usual title or begin(). While it has the screen
  // (ny.active) this file neither moves nor draws the town, which is the usual one at dusk: sunset colours, a low sun (SUNAT, the
  // sun's place relative to the man), palms and a banner. Any other day, no module, or a throw: ny stays null and nothing is touched.
  var ny = null, SUNAT = [40, 60, 20];
  try {
    ny = window.QuestNewYear ? window.QuestNewYear({ THREE: THREE, root: root, renderer: renderer, audio: audio, kit: fpKit, music: music, musicWanted: function () { return musicWanted; }, musicBtn: root.querySelector('[data-music]'),
      hearts: function () { return MAX_HITS; }, skin: function () { try { return hats && hats.skin() || 'palmer'; } catch (e) { return 'palmer'; } } }) : null;
    if (!ny || !ny.on) ny = null;
    else ny.dusk({ scene: scene, places: PLACES, colliders: colliders, collide: collide, mx: mx, npcs: NPCS, lake: lakeMat, clouds: cloudMat, ground: groundMat, fading: fading, hemi: hemi, sun: sun, day: DAY, sunAt: SUNAT,
      camera: camera, player: player, view: view, placeAt: placeAt, baddies: BADDIES, cloudGroups: clouds, winMats: winMats, lampMat: lampMat, markers: markers, props: PROPS, fountain: fountain, dusk: DUSK, state: nyState });
  } catch (e) { ny = null; }
  // What that town sounds like is newyear/townsounds.js. nyCue tells it that something happened and is true if it has made a sound of it; without the file,
  // before it is ready and from the endgame on it is false and the blips are what they are. Every call stands behind `ny`. nyState: his walk, for the footsteps.
  var nyS = null;
  function nyState() { nyS = nyS || {}; nyS.p = pstate; nyS.driving = driving; nyS.dive = diveT >= 0; nyS.boxed = snBoxed; nyS.snake = SNAKE; return nyS; }
  function nyCue(ev, a, b) { try { var s = window.NYTownSounds && window.NYTownSounds.on; return !!(s && s.cue(ev, a, b)); } catch (e) { return false; } }
  // CHRISTMAS (festive.js, optional): 24 Dec to 05:59 on 1 Jan in the visitor's own calendar (?festive=1 / 0 forces it) the town is
  // under snow and everybody dresses for it. F throws a snowball instead of rebutting, whatever skin he has earned: at a
  // reviewer in front of him, or just ahead. A hit is the same rebut() underneath, then b.ko holds the man for the length of
  // the pratfall. The plain man gets a jumper (and a hat, if he is bareheaded); santa.js is the boss of both loops. Outside
  // those days, no module, or a throw: fest stays null and nothing is touched.
  var fest = null, FEST_LINES = ['SNOWBALLED!', 'YIPPEE-KI-YAY, REVIEWER', 'YOUR COMMENTS HAVE BEEN PUT ON ICE', 'I AM TOO OLD FOR THIS REVISION', 'NOW I HAVE A RESPONSE LETTER. HO HO HO', 'COMMENTS, ACTUALLY',
    'KEEP THE TRACKED CHANGES, YOU FILTHY REVIEWER', 'NEVER FEED A REVIEWER AFTER MIDNIGHT', 'A COLD RECEPTION FOR THE REVIEWER', 'REVISE HARD', 'REVISE HARDER', 'REVISE HARD WITH A VENGEANCE', 'THE NIGHTMARE BEFORE SUBMISSION', 'LETHAL REBUTTAL', 'IT IS A WONDERFUL LIMITATION', 'RESPONSE TO REVIEWERS THROWN'];
  if (!ny) try { fest = window.QuestFestive ? window.QuestFestive({ THREE: THREE, scene: scene, audio: audio, view: view, showToast: showToast, musicWanted: function () { return musicWanted; }, blip: function () { blip(880, 0.08); }, height: function () { return renderer.domElement.height; } }) : null; if (!fest || !fest.on) fest = null; } catch (e) { fest = null; }
  if (fest) try {
    var fxSkin = 'palmer'; if (hats) try { fxSkin = hats.skin() || 'palmer'; } catch (e) { fxSkin = 'palmer'; }
    if (fxSkin === 'palmer' && fest.dress(player, { hat: !MQ && CLEARS === 0 })) { var fxPal = fest.palette(); armMats.forEach(function (a) { var c = fxPal[a[1]]; if (typeof c === 'number') { a[0].color.setHex(c); if (a[0].emissive) a[0].emissive.setHex(c); } }); }
    fest.arm(wPaper.userData.paper);
    fest.decorate({ scene: scene, player: player, camera: camera, places: PLACES, placeAt: placeAt, colliders: colliders, collide: collide, mx: mx, npcs: NPCS, lake: lakeMat, fading: fading, hemi: hemi, sun: sun, day: DAY });
  } catch (e) { console.error(e); }
  // HALLOWEEN (halloween.js, optional): 30 Oct to 1 Nov in the visitor's own calendar (?halloween=1 / 0 forces it) the
  // reviewers come in costume, the town dresses up, and the plain man is a Ghostbuster who traps reviewers instead of
  // rebutting them (the same rebut underneath: rebut(), then hween holds him in b.ko for the show). An earned skin wins
  // and keeps the ordinary rebut. Outside those days, no module, or a throw: hween stays null and nothing is touched.
  var hween = null, hwTrap = false;
  if (!fest && !ny) try { hween = window.QuestHalloween ? window.QuestHalloween({ THREE: THREE, scene: scene, sfx: sfx }) : null; if (!hween || !hween.on) hween = null; } catch (e) { hween = null; }
  if (hween) try {
    var hwSkin = 'palmer'; if (hats) try { hwSkin = hats.skin() || 'palmer'; } catch (e) { hwSkin = 'palmer'; }
    if (hwSkin === 'palmer') hwTrap = !!hween.dress(player);
    hween.decorate({ scene: scene, places: PLACES, placeAt: placeAt, fountain: fountain.group, collide: collide, mx: mx });
  } catch (e) { hwTrap = false; }
  // SNAKE MODE (hats.js, ten clears: the Solid Snake skin). Decided once here, after apply(): the reviewers patrol set
  // routes with cones of vision instead of hunting (see "SNAKE MODE" under reviewer navigation). Any other skin, no
  // hats.js, or a throw: SNAKE stays false and the reviewers behave exactly as before.
  var SNAKE = false; try { SNAKE = !!(hats && hats.skin() === 'snake'); } catch (e) { SNAKE = false; }
  // The routes, in the unmirrored town (mx() flips them for MASTER QUEST): along the streets, over the open ground
  // between the rows and round the fountain square; a third element marks a corner he pauses at to look round. One per
  // reviewer in desk order (loop 1 the first six). Every point was checked against the colliders of both towns.
  // cone half-angle (rad), how often the eyes are asked, seconds out of sight before "?", how far a colleague hears the
  // alert, seconds facing the box before he gets curious, the patrol pace (initialised here: snakeRig runs with the reviewers)
  var SN_HALF = 0.70, SN_LOOK = 0.15, SN_LOST = 4, SN_HEAR = 10, SN_SUS = 3, SN_SUSD = 2, SN_PACE = 2.6;
  var snBoxed = false, snBoxedWas = false, snWarm = false, snTex = {};
  // the "!" and "?" are drawn on demand; once the pixel font has loaded they are drawn again (the first could be the fallback face)
  if (SNAKE) try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { try { snakeRefont(); } catch (e) {} }); } catch (e) {}
  var SN_ROUTES = [
    [[-20, -10], [-38, -10, 1], [-40, 2, 1], [-38, -10]],              // 1: the west end of the north road, up to the west road
    [[22, -10], [38, -10, 1], [40, 2, 1], [38, -10]],                  // 2: the east end, up to the east road
    [[-14, 30], [-26, 34, 1], [-18, 15, 1]],                           // 3: between BRaVa and the Library
    [[44, 30], [44, 10, 1], [28, 10, 1], [44, 10]],                    // 4: behind the Post Office and along the south road
    [[8, 12], [-8, 12, 1], [-8, -5.5], [8, -5.5, 1]],                  // 5: round the fountain square, anticlockwise: his first circuit looks away from the spawn
    [[-44, 4], [-40, -9, 1], [-40, 10, 1]],                            // 6: the west road
    [[5, -35], [28, -35, 1], [16, -31, 1]],                            // 7 (MQ): behind the north row
    [[42, 12], [42, -4, 1], [50, -12, 1], [42, -4]],                   // 8 (MQ): the east road and the corner past Research Finance
    [[-36, 36], [-22, 40, 1], [-44, 34, 1]]                            // 9 (MQ): the south-west corner
  ];
  function capFlop(dt) {
    var run = Math.min(1, pstate.speed / 9), k = Math.min(1, dt * 9), sw = Math.sin(pstate.walkT) * run, i, j;
    var lift = run * 0.42 - (pstate.air ? pstate.vy * 0.035 : 0);        // running: out behind him; going up: it lags and flops; coming down: it rises
    lift = Math.max(-0.6, Math.min(0.9, lift));
    for (i = 0; i < cap.joints.length; i++) { j = cap.joints[i]; j.rotation.x += (cap.rest[i] + lift * cap.share[i] - j.rotation.x) * k; }
    cap.joints[0].rotation.y += (sw * 0.22 - cap.joints[0].rotation.y) * k;                // swings with his stride
    cap.joints[2].rotation.z += (-sw * 0.16 - cap.joints[2].rotation.z) * k;
  }
  var pstate = { yaw: 0, speed: 0, walkT: 0, y: 0, vy: 0, air: false, land: 0 };

  NPCS.forEach(function (n, i) {
    var m = rig({ suit: n.color, hair: 0x2b303c, glasses: false, tie: n.tie || 0xffffff, spiky: false, satchel: false });
    m.position.set(n.x, 0, n.z); m.rotation.y = rnd() * 6.28; m.scale.set(0.85, 0.85, 0.85); scene.add(m);
    if (fest) try { fest.npc(m, i); } catch (e) {}
    if (ny) ny.npc(m, i);
    n.mesh = m; colliders.push({ x: n.x, z: n.z, r: 0.8, h: 2.8 });
  });

  BADDIES.forEach(function (b, i) {
    var m = rig({ suit: 0xb91c1c, hair: 0x4a2a1a, glasses: true, tie: 0x111111, angry: true, spiky: false, satchel: false });
    m.position.set(b.x, 0, b.z); m.scale.set(0.95, 0.95, 0.95); scene.add(m);
    var badge = labelSprite('REVIEWER ' + (i + 1), '#b91c1c', '#fff'); badge.scale.set(2.2, 0.42, 1); badge.position.y = 3.3; m.add(badge);
    if (hween) try { hween.reviewer(m, i); } catch (e) {}
    if (fest) try { fest.reviewer(m, i); } catch (e) {}
    if (ny) ny.reviewer(m, i);
    b.mesh = m; b.yaw = rnd() * 6.28; b.wander = 0; b.flee = 0; b.cool = 0; b.walkT = 0; b.home = { x: b.x, z: b.z };
    // navigation state (see "reviewer navigation"): smoothed heading, plan/waypoint, approach slot, stuck detector, escape, homing
    b.head = b.yaw; b.mode = 0; b.plan = i * 0.03; b.wx = b.x; b.wz = b.z; b.chase = false; b.slot = 0; b.slotOn = false; b.fleeA = 0;
    b.side = i % 2 ? 1 : -1; b.stuckT = 0; b.stuckN = 0; b.sx = b.x; b.sz = b.z; b.careful = 0; b.probe = 0;
    b.esc = 0; b.ex = b.x; b.ez = b.z; b.goHome = false; b.homeSerial = -1; b.moved = 0;   // b.homeField is allocated with the other nav arrays, below
    if (SNAKE) snakeRig(b, i);
  });

  /* ------------------------------------------------------------ state */
  var found = {};
  var revisions = 0, rebuttals = 0;
  var hudRev = root.querySelector('[data-hud="revisions"]');
  if (!CHEAT) { try { found = JSON.parse(localStorage.getItem('quest.found') || '{}') || {}; } catch (e) { found = {}; } }
  hudTotal.textContent = PLACES.length;
  if (MQ) {
    // The gold pill: this is the second loop, and the town knows it. Anyone here has finished the game once and knows
    // the keys, so the pill takes the keys pill's place. It stays only while the HUD still fits on one row: the moment
    // anything would wrap (a phone, a narrow window, the hearts arriving in first person, double-digit counters) mqFit()
    // swaps it for a gold MQ sticker on the FACTS pill's corner, out of the text flow. Toasts shrink to their text and
    // hang just below the HUD, however tall it has become; with the d-pad on screen they move right, clear of the pad,
    // in a smaller font. The fights place their own toasts (.qb-on / .qm-on), so these rules stand aside for them.
    root.classList.add('is-mq');
    var mqStyle = document.createElement('style');
    mqStyle.textContent = '.quest.is-mq .q-hud .q-keys{display:none}' +
      '.quest.is-mq .q-hud .q-loop{background:#fcd34d;color:#1a1d26;border-color:#1a1d26;text-shadow:none;white-space:nowrap}' +
      '.quest.is-mq .q-hud > .q-pill:first-child{position:relative}' +
      '.quest.is-mq .q-loop-tag{display:none;position:absolute;left:.55rem;top:-.62rem;font-size:.5rem;line-height:1;padding:.18rem .3rem;background:#fcd34d;color:#1a1d26;border:2px solid #1a1d26;box-shadow:2px 2px 0 #000;text-shadow:none}' +
      '.quest.is-mq-tight .q-hud .q-loop{display:none}.quest.is-mq-tight .q-loop-tag{display:block}' +
      '.quest.is-mq:not(.qm-on):not(.qb-on) .q-toast{top:var(--mq-toast-top,3.4rem);width:max-content;max-width:min(86%,44ch);text-align:center;line-height:1.6}' +
      // With the pad showing (the same breakpoint as the pad in swank.css) the HUD drops to the pixel font's native 8 px, so
      // FACTS takes two lines of a phone's 4:3 view rather than three, and a toast sits in the column between the pad
      // (.9rem + 3 x 44 px + gaps = 156 px) and the crosshair on one side and the edge on the other, above B and A.
      '@media (max-width:700px){.quest.is-mq .q-hud .q-pill{font-size:.5rem;padding:.4rem .55rem}.quest.is-mq .q-loop-tag{top:-.8rem}' +
      '.quest.is-mq:not(.qm-on):not(.qb-on) .q-toast{left:auto;right:.6rem;transform:none;max-width:min(100% - 11rem,50% - 1.5rem);font-size:.5rem;line-height:1.5;padding:.4rem .5rem}}';
    document.head.appendChild(mqStyle);
    var mqPill = document.createElement('span'); mqPill.className = 'q-pill q-loop'; mqPill.textContent = 'LOOP 2 \u00b7 MASTER QUEST';
    var mqHud = root.querySelector('.q-hud'), mqFirst = mqHud && mqHud.querySelector('.q-pill');
    if (mqHud) mqHud.insertBefore(mqPill, mqFirst ? mqFirst.nextSibling : null);
    if (mqFirst) { var mqTag = document.createElement('span'); mqTag.className = 'q-loop-tag'; mqTag.textContent = 'MQ'; mqFirst.insertBefore(mqTag, mqFirst.firstChild); }
    window.addEventListener('resize', function () {                // a wider window may have room again (a phone's URL bar
      if (!mqHud || mqHud.offsetWidth === mqW) return;                // changing only the height fires this too: nothing to redo)
      mqW = mqHud.offsetWidth; mqTight = false; root.classList.remove('is-mq-tight'); mqFit();
    });
  }
  // Asked a few times a second from update() and on every toast. Reads layout only (plus one class and one custom
  // property when they change). The HUD is display:none in the cave and the shooter: nothing to measure then.
  var mqTight = false, mqTop = -1, mqTick = 0, mqW = -1;
  function mqFit() {
    if (!MQ || !mqHud || !mqPill || !mqHud.offsetHeight) return;
    if (!mqTight && mqPill.offsetHeight && mqHud.offsetHeight > mqPill.offsetHeight + 4) { mqTight = true; root.classList.add('is-mq-tight'); }
    var top = mqHud.offsetTop + mqHud.offsetHeight + 6;
    if (top !== mqTop) { mqTop = top; root.style.setProperty('--mq-toast-top', top + 'px'); }
  }
  function countFound() { return PLACES.filter(function (p) { return found[p.id]; }).length; }
  function updateHud() {
    hudFound.textContent = countFound();
    PLACES.forEach(function (p) {
      p.marker.material.color.set(found[p.id] ? 0x34d399 : 0xfcd34d); p.marker.material.emissive.set(found[p.id] ? 0x34d399 : 0xfcd34d);
      // MASTER QUEST has no markers, so a building that has been read says so itself, in the found green: its door (seen
      // walking up to it) and its roof sign (seen across town, and in first person)
      if (MQ && found[p.id] && !p.signRead) {
        p.signRead = true; p.doorMesh.material.color.setHex(0x2fae7a);
        var old = p.sign.material.map; p.sign.material.map = labelTex(p.short, '#34d399', '#1a1d26'); if (old) old.dispose();
      }
    });
  }
  updateHud();

  var running = false, dialogOpen = false, typing = null, toastT = 0, clock = new THREE.Clock();
  var keys = {};
  var camYaw = 0, camPitch = ny ? 0.27 : fest && fest.nye ? 0.26 : 0.52, camDist = 14, dragging = false, lastPX = 0, lastPY = 0, dragMoved = 0;
  var HEARTS = MQ ? 3 : 5;                             // three in MASTER QUEST; ?maxhits= overrides, the fountain's prize adds on top
  var CHEAT_HEARTS = 50;                               // the level select's fifty lives
  var fp = false, fpBlend = 0, fpPitch = 0, fpCue = 0, fireCool = 0, shots = [], hits = 0, MAX_HITS = parseInt((location.search.match(/[?&]maxhits=(\d+)/) || [0, HEARTS])[1], 10) || HEARTS, over = false, overT = 0;
  var hurtEl = root.querySelector('.q-hurt'), overEl = root.querySelector('.q-over'), hudHits = root.querySelector('[data-hud="hits"]'), hudHitsWrap = root.querySelector('.q-hits');
  var cross = root.querySelector('.q-cross');
  // ---- endgame state + test hooks (?endgame=1 ?bosshp=5 ?skipintro=1 ?god=1 ?shmup=1 ?timescale=4 ?loop=2)
  var PARAMS = { endgame: qp('endgame') === '1', bossHp: parseInt(qp('bosshp', '100'), 10) || 100, skipIntro: qp('skipintro') === '1', god: qp('god') === '1', shmup: qp('shmup') === '1', cave: qp('cave') === '1', timescale: Math.max(0.1, Math.min(20, parseFloat(qp('timescale', '1')) || 1)), loop: LOOP, cheat: CHEAT, warp: WARP };
  if (CHEAT) MAX_HITS = CHEAT_HEARTS;
  var endgame = false, pendingEndgame = false, boss = null, shmup = null;
  // the fountain hides a secret level; its prize is extra hearts for the boss
  var cave = null, caveOn = false, caveTaken = false;
  // the way in is a dive (F at the rim): diveT runs the 0.7 s hop, then the splash, then cave.start; -1 on foot
  var diveT = -1, dive0x = 0, dive0z = 0, splashT = 0, camDip = 0;
  // THE WARTHOG (warthog.js): the Chief's ride, built only under the Chief skin (W stays null for everybody else)
  var W = null, driving = false, hbPulse = 0, keysText = '';
  // THE KARAMBIT (karambit.js): five clears and more have one in the left hand, in first person. It does nothing to anything (knife stays null for everybody else)
  var knife = null, KNF = { on: false, bfg: false, speed: 0, walkT: 0, yaw: 0, pitch: 0, aspect: 1.78, hurt: false };
  if (!CHEAT) try { var cvSave = JSON.parse(localStorage.getItem('quest.cave') || 'null'); if (cvSave && cvSave.hearts > 0) { caveTaken = true; MAX_HITS += cvSave.hearts | 0; } } catch (e) {}
  var fireRate = 0.32, shotSpeed = 30, shotGrav = 9, fireHeld = false, hurtCool = 0, envLocked = false, hudOn = true, shakeAmp = 0, shakeT = 0, shakeDur = 1;
  // MASTER QUEST fairness. The reviewers are quicker, but never quicker than he is (9 u/s): on open ground he can always
  // outrun any one of them. And after PRESS START they stay at their desks for a few seconds, so nobody is caught
  // while reading the toast (the nearest mirrored desk is 11 units from the spawn). Loop 1 has no grace and needs no
  // cap: its fastest reviewer tops out at 8.1 u/s at full dread (navReviewer).
  // The orbit camera starts at MQ_YAW, a little round to his right: at yaw 0 it sits against the mirrored Library's
  // eave, which then filled the lower half of the view.
  // Both loops: once a REVISIONS demand is closed nobody can catch him for CAUGHT_REST seconds (they still chase). The
  // reviewers stand about while it is open, so without it one already at his elbow caught him again the instant it
  // closed - at full dread in MASTER QUEST, before he could move in about a third of the catches.
  var MQ_TOP = 8.5, MQ_GRACE = 6, graceT = 0, MQ_YAW = -0.5, CAUGHT_REST = 1.5, restT = 0;

  /* ------------------------------------------------------------ input */
  var KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyQ: 'rotl', KeyE: 'rotr' };
  var ACT = { Enter: 1, KeyF: 1 };
  window.addEventListener('keydown', function (e) {
    if (!running || !visible || (shmup && shmup.active)) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (ACT[e.code]) { e.preventDefault(); if (!e.repeat) action(); if (fp) fireHeld = true; }
    if (e.code === 'Space') { e.preventDefault(); if (dialogOpen) action(); else if (driving) keys.hb = true; else jump(); }
    if (e.code === 'KeyE' && W && !e.repeat) { e.preventDefault(); carKey(); }   // the Warthog's door (in the endgame F fires)
    if (e.code === 'Escape' && dialogOpen) closeDialog();
    if (knife) knife.key(e.code, true, e);             // every key the fight has no use for
  });
  window.addEventListener('keyup', function (e) { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; if (ACT[e.code]) fireHeld = false; if (e.code === 'Space') keys.hb = false; if (knife) knife.key(e.code, false, e); });
  window.addEventListener('blur', function () { fireHeld = false; for (var k in keys) keys[k] = false; if (knife) knife.blur(); });
  function jump() {
    if (!running || dialogOpen || over || (endgame && boss && boss.active && boss.cinematic)) return;
    if (driving) { if (fp) carExit(); else hbPulse = 0.5; return; }   // in the car: B is the handbrake in town and the way out during the fight
    if (fp && carNear()) { carEnter(); return; }                        // ...and the way in on touch (A fires)
    if (pstate.air || diveT >= 0) return;
    pstate.vy = 9.5; pstate.air = true; jumpSfx(true);
  }

  root.querySelectorAll('[data-pad]').forEach(function (b) {
    var d = b.dataset.pad;
    function on(e) { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); if (d === 'act') { action(); if (fp) fireHeld = true; } else if (d === 'jump') jump(); else keys[d] = true; }
    function off(e) { e.preventDefault(); if (d === 'act') fireHeld = false; else if (d !== 'jump') keys[d] = false; }
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  });

  // drag to orbit
  var el = renderer.domElement;
  function locked() { return document.pointerLockElement === el; }
  el.addEventListener('pointerdown', function (e) {
    if (locked()) { if (running && !dialogOpen) { action(); fireHeld = true; } return; }
    if (fp && running && !dialogOpen && e.pointerType === 'mouse' && el.requestPointerLock) { try { el.requestPointerLock(); } catch (err) {} }
    dragging = true; dragMoved = 0; lastPX = e.clientX; lastPY = e.clientY; el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', function (e) {
    if (locked()) { camYaw -= e.movementX * 0.0025; fpPitch = Math.max(-1.2, Math.min(1.2, fpPitch - e.movementY * 0.0022)); return; }
    if (!dragging) return;
    var dx = e.clientX - lastPX, dy = e.clientY - lastPY; lastPX = e.clientX; lastPY = e.clientY; dragMoved += Math.abs(dx) + Math.abs(dy);
    if (fp) { camYaw -= dx * 0.005; fpPitch = Math.max(-1.2, Math.min(1.2, fpPitch - dy * 0.004)); }
    else { camYaw -= dx * 0.008; camPitch = Math.max(0.2, Math.min(1.2, camPitch + dy * 0.005)); }
  });
  el.addEventListener('pointerup', function () { fireHeld = false; if (dragging && dragMoved < 6 && running && !locked()) action(); dragging = false; });
  document.addEventListener('pointerlockchange', function () { root.classList.toggle('is-locked', locked()); });
  el.addEventListener('wheel', function (e) { if (!running) return; e.preventDefault(); camDist = Math.max(6, Math.min(24, camDist + e.deltaY * 0.01)); }, { passive: false });

  dlg.addEventListener('click', function (e) { if (e.target.tagName !== 'A') action(); });
  // the title sequence gets first refusal on the overlay: insert coin, skip the cinematic, then start
  function startPress() {
    if (ny && ny.active) { ny.click(); return; }
    if (intro && intro.active) { try { if (intro.click()) return; } catch (e) { console.error(e); } }
    begin();
  }
  start.addEventListener('click', startPress);
  start.addEventListener('keydown', function (e) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); startPress(); } });

  /* THE MGS3 HOMAGE (mgsintro.js). Snake's first PRESS START of a browser session (sessionStorage quest.mgsintro) is a
     long codec briefing on a transport plane and a HALO jump into the town; ?mgsintro=1 forces it (any skin, any
     session), ?mgsintro=0 never. Not for the ?endgame / ?shmup / ?cave hooks or a level-select warp to a fight. Until he
     lands, `running` stays false (no input, no dread, no reviewers) and loop() hands each frame to the module, which
     renders; when he lands it calls mgsEnd and begin() runs as it always has. A missing module or any failure falls
     through to the normal start. Any other skin and no hook: none of this runs. */
  var mgsi = null, mgsOn = false, mgsTried = false;
  function mgsStart() {
    mgsTried = true;
    var q = qp('mgsintro', '');
    if (q === '0' || !window.QuestMGSIntro) return false;
    if (PARAMS.endgame || PARAMS.shmup || PARAMS.cave || (PARAMS.warp && PARAMS.warp.level !== 'town')) return false;
    if (q !== '1' && !(SNAKE && ssGet('quest.mgsintro') !== '1')) return false;
    try {
      var skin = 'palmer'; if (hats) try { skin = hats.skin() || 'palmer'; } catch (e) { skin = 'palmer'; }
      mgsi = window.QuestMGSIntro(ny ? Object.create(api, { renderer: { value: { render: function (s, c) { if (s !== scene || !ny.draw(s, c)) renderer.render(s, c); } } } }) : api); mgsOn = true;   // on New Year's Day the town below him has its own picture
      var ok = mgsi.play({ onDone: mgsEnd, orbit: mgsOrbit, skin: skin, hats: function (dt, st) { if (hats) try { hats.update(dt, st); } catch (e) {} } });
      if (!ok || !mgsi.active) { mgsOn = false; mgsi = null; return false; }
      start.hidden = true; blip(440, .06); ssSet('quest.mgsintro', '1');
      return true;
    } catch (e) { mgsOn = false; mgsi = null; return false; }
  }
  function mgsEnd() { if (!mgsOn) return; mgsOn = false; mgsi = null; begin(); }
  function mgsFrame(dt) {
    try { mgsi.update(dt); } catch (e) { mgsAbort(); return; }
    if (mgsOn && !(mgsi && mgsi.active)) mgsAbort();
  }
  function mgsAbort() { try { if (mgsi) mgsi.skip(); } catch (e) {} if (mgsOn) { mgsOn = false; mgsi = null; begin(); } }
  function mgsOrbit() {                                // where update() puts the third-person camera once he is running
    var y = MQ ? MQ_YAW : camYaw, px = player.position.x, pz = player.position.z;
    return { x: px + Math.sin(y) * Math.cos(camPitch) * camDist, y: 1.5 + Math.sin(camPitch) * camDist, z: pz + Math.cos(y) * Math.cos(camPitch) * camDist, lx: px, ly: 1.6 + hatLift + skyLift(), lz: pz };
  }
  function begin() {
    if (running || mgsOn || (ny && ny.active)) return;
    if (!mgsTried && mgsStart()) return;
    running = true; start.hidden = true; if (ny) el.focus({ preventScroll: true }); else el.focus(); if (!(ny && nyCue('arrive'))) blip(440, .06);
    music('quest');
    if (MQ) { graceT = MQ_GRACE; camYaw = MQ_YAW; showToast('MASTER QUEST. THE TOWN IS MIRRORED.', 3.5, ['THE REVIEWERS HAVE READ VERSION 1.', 3.5]); }
    if (ny) graceT = Math.max(graceT, 15);                    // New Year's Day opens with fireworks: nobody is caught while he looks up
    var lvl = PARAMS.warp ? PARAMS.warp.level : '';          // a level-select warp is used up here; it wins over the query-string hooks
    ssSet('quest.warp', null);
    if (lvl === 'town') return;
    if (PARAMS.cave && !lvl) { setTimeout(enterCave, 300); return; }
    if (PARAMS.shmup || lvl === 'shmup') { setTimeout(launchShmup, 300); return; }
    if (PARAMS.endgame || lvl === 'boss') { setTimeout(reckoning, 300); return; }
    // a returning player who already holds every fact goes straight to the reckoning
    if (countFound() === PLACES.length) { showToast('ALL FACTS FOUND. SOMETHING IS COMING.'); setTimeout(reckoning, 3500); }
  }
  // the endgame, as soon as it can be: not while he is down the fountain, and on New Year's Day when the city is dressed and its boss is there (or is not coming)
  function reckoning() {
    if (endgame || over) return;
    if (caveOn || diveT >= 0) setTimeout(reckoning, 2000); else if (ny && ny.coming && ny.coming()) setTimeout(reckoning, 150); else startEndgame();
  }
  var musicWanted = true;
  var musicBtn = root.querySelector('[data-music]');
  if (musicBtn && window.Riff) { Riff.bind(musicBtn, 'quest'); musicBtn.addEventListener('click', function () { musicWanted = Riff.playing; }); if (LOOP === 2 && Riff.has && Riff.has('quest2') && Riff.cue) Riff.cue('quest2'); }

  /* ------------------------------------------------------------ audio
     Two voices. The third-person town keeps its own: a tiny square-wave blip for jumps, doors and rebuttals, and the
     Banjo-style syllables (speak). Everything in first person - the paper-ball gun, the BFG, being hit, each heart,
     REJECTED!, resubmitting, the gun readied at the end of the swoop into his head, and his jumps - comes from the
     shared kit in fpsfx.js (window.FPSFX: DOOM crossed with THE HOUSE OF THE DEAD; every name is in
     .dev/sfx-contract.md), bound to this same context. The boss modules bind the very same kit through api.audio(), so
     quest.js tags its plays 'quest' and sets the listener (the camera) that positioned plays pan from. Without fpsfx.js
     those sounds are simply not there (a first-person jump falls back to the town's blips). */
  var AC = null, FPK = null, SFX_GROUP = 'quest';
  function audio() { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return AC; }
  function fpKit() {
    if (!FPK && window.FPSFX) { try { FPK = window.FPSFX.kit(audio()); FPK.setListener(camera); } catch (e) { FPK = null; } }
    return FPK;
  }
  function sfx(name, o) {
    var k = fpKit(); if (!k) return null;
    o = o || {}; o.group = SFX_GROUP;
    try { var h = k.play(name, o); return h && h.ok ? h : null; } catch (e) { return null; }
  }
  function sfxAt(p, o) { o = o || {}; o.pos = { x: p.x, y: p.y, z: p.z }; return o; }   // from a place in the town, panned from the camera
  // A jump in first person is the fight's one dodge, and the town's blips sit ~20 dB under the fight mix, so there it is a
  // swish of air going up and a footfall coming down (the editor's giant step pitched up to a man's). Offline, over the
  // fight music, they lift their own bands by 7-14 dB (the gun: 23-25; the blips: under 1). gate 0: the boss's orbs
  // (whoosh) and footsteps (stomp) share the names and must not swallow his.
  var JUMP_SFX = { up: ['whoosh', 5, 0.45], down: ['stomp', 6, 0.5] };
  function jumpSfx(up) {
    var j = JUMP_SFX[up ? 'up' : 'down'];
    if (fp && sfx(j[0], { pitch: j[1], gain: j[2], gate: 0 })) return;
    if (ny && nyCue(up ? 'jump' : 'land')) return;
    if (up) { blip(520, .07); setTimeout(function () { blip(780, .06); }, 50); } else blip(200, .05);
  }
  // rendered while the dossier card is up (startEndgame), in the order they are first needed, so no shot waits on a render
  var SFX_WARM = ['reload', 'gun', 'whoosh', 'stomp', 'player.pain', 'heart.lost', 'hit.flesh', 'player.death'];
  function blip(freq, dur) {
    try {
      var ac = audio(), o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = freq;
      g.gain.value = .035; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) {}
  }

  /* ------------------------------------------------------------ voices */
  var SIGN_VOICE = { base: 250, wave: 'triangle', spread: 0.25 }, BADDIE_VOICE = { base: 125, wave: 'sawtooth', spread: 0.5 };
  function speak(voice, ch) {
    if (!/[a-z]/i.test(ch)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var vowel = /[aeiou]/i.test(ch), o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
      var freq = voice.base * (1 + (Math.random() - 0.5) * voice.spread) * (vowel ? 1.25 : 0.95);
      o.type = voice.wave; o.frequency.setValueAtTime(freq, AC.currentTime); o.frequency.exponentialRampToValueAtTime(freq * (vowel ? 0.8 : 1.15), AC.currentTime + 0.07);
      lp.type = 'lowpass'; lp.frequency.value = 1400;
      g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(vowel ? 0.38 : 0.22, AC.currentTime + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.11);
      lp.frequency.value = 2200;
      o.connect(lp); lp.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.13);
    } catch (e) {}
  }

  /* ------------------------------------------------------------ dialog */
  function nearbyTarget() {
    if (endgame || driving || diveT >= 0) return null;
    var px = player.position.x, pz = player.position.z;
    for (var i = 0; i < PLACES.length; i++) { var p = PLACES[i]; if (Math.hypot(px - p.door.x, pz - p.door.z) < 2.6) return { kind: 'place', obj: p }; }
    for (i = 0; i < NPCS.length; i++) { var n = NPCS[i]; if (Math.hypot(px - n.x, pz - n.z) < 2.4) return { kind: 'npc', obj: n }; }
    if (SNAKE && snBoxed) return null;                  // furniture does not rebut: under the box there is no F: REBUT
    for (i = 0; i < BADDIES.length; i++) { var b = BADDIES[i]; if (b.flee <= 0 && !(b.ko > 0) && Math.hypot(px - b.mesh.position.x, pz - b.mesh.position.z) < 3.2) return { kind: 'baddie', obj: b }; }
    return null;
  }
  function openDialog(target) {
    var o = target.obj; if (noticeT) { clearTimeout(noticeT); noticeT = null; }
    dialogOpen = true; dlg.hidden = false;
    dlgTitle.textContent = o.title; dlgBody.textContent = ''; dlgLink.hidden = true; dlgHint.textContent = '';
    if (o.link) {
      dlgLink.href = o.link.href; dlgLink.textContent = o.link.label + ' →';
      if (!o.link.internal && o.link.href.indexOf('mailto:') !== 0) { dlgLink.target = '_blank'; dlgLink.rel = 'noopener'; }
      else { dlgLink.removeAttribute('target'); dlgLink.removeAttribute('rel'); }
    }
    var text = o.text, i = 0, voice = o.voice || (target.kind === 'place' ? SIGN_VOICE : BADDIE_VOICE); if (!(ny && nyCue('open', target))) blip(660, .05);
    typing = setInterval(function () {
      i += 1; dlgBody.textContent = text.slice(0, i);
      if (i % 2 === 0) speak(voice, text[i - 1] || '');
      if (i >= text.length) finishTyping(o);
    }, 28);
    if (target.kind === 'npc' && o.mesh) { o.mesh.lookAt(player.position.x, 0, player.position.z); }
    if (target.kind === 'place' && !found[o.id]) {
      found[o.id] = true;
      if (!CHEAT) { try { localStorage.setItem('quest.found', JSON.stringify(found)); } catch (e) {} }
      updateHud(); showToast('FACT FOUND  ' + countFound() + '/' + PLACES.length); if (ny) nyCue('fact', countFound(), PLACES.length);
      if (countFound() === PLACES.length) pendingEndgame = true;
    }
  }
  function finishTyping(o) {
    if (typing) { clearInterval(typing); typing = null; }
    dlgBody.textContent = o.text; if (o.link) dlgLink.hidden = false;
    dlgHint.textContent = 'F / SPACE / TAP TO CLOSE';
  }
  var current = null;
  var noticeT = null;
  function notice(o) {
    // same box, but it does not stop you: types out, then clears itself
    if (typing) { clearInterval(typing); typing = null; }
    if (noticeT) { clearTimeout(noticeT); noticeT = null; }
    dialogOpen = false; dlg.hidden = false; dlgTitle.textContent = o.title; dlgBody.textContent = ''; dlgLink.hidden = true; dlgHint.textContent = '';
    var text = o.text, i = 0;
    typing = setInterval(function () {
      i += 1; dlgBody.textContent = text.slice(0, i);
      if (i % 2 === 0) speak(o.voice || BADDIE_VOICE, text[i - 1] || '');
      if (i >= text.length) { clearInterval(typing); typing = null; noticeT = setTimeout(function () { if (!dialogOpen) dlg.hidden = true; }, 2600); }
    }, 24);
  }
  function closeDialog() { dialogOpen = false; dlg.hidden = true; if (typing) { clearInterval(typing); typing = null; } if (!(ny && nyCue('close', current))) blip(330, .05); if (pendingEndgame && !endgame) { pendingEndgame = false; reckoning(); } }
  function action() {
    if (!running) { startPress(); return; }
    if (dialogOpen) { if (typing && current) { finishTyping(current); if (ny) nyCue('page'); } else closeDialog(); return; }
    if (driving) { if (fp) fire(); else carExit(); return; }   // in the Warthog: F is the chain gun in the fight, the door in town
    if (diveT >= 0) return;
    if (fp) { fire(); return; }                        // first person is the endgame: nobody left to talk to, so F fires (E is the car's door)
    var t = nearbyTarget();                            // the same order as the prompt: a target first, then the car, then the fountain
    if (fest && !(t && t.kind !== 'baddie')) {         // Christmas: nobody to talk to, so F throws (the car and the fountain first, unless a reviewer is on top of him)
      var sb = SNAKE && snBoxed ? null : fest.pick(BADDIES, player, pstate.yaw, 15, snowClear);
      if (!(sb && nearMan(sb, 5))) { if (carNear()) { carEnter(); return; } if (fountainNear()) { startDive(); return; } }
      if (SNAKE && snBoxed) return;
      if (sb) pstate.yaw = Math.atan2(sb.mesh.position.x - player.position.x, sb.mesh.position.z - player.position.z);
      fest.throwBall(player, sb, pstate.yaw);
      return;
    }
    if (t && t.kind === 'baddie') {
      rebut(t.obj);
      if (hwTrap) try {                                // Halloween: the same rebut, then the trap holds him still for the show
        var hk = hween.capture(t.obj); if (hk > 0) { t.obj.ko = hk; pstate.yaw = Math.atan2(t.obj.mesh.position.x - player.position.x, t.obj.mesh.position.z - player.position.z); }
      } catch (e) {}
      return;
    }
    if (t) { current = t.obj; openDialog(t); return; }
    if (carNear()) { carEnter(); return; }                      // the Chief's ride (in town; E in the fight)
    if (fountainNear()) startDive();
  }
  var padMQ = null;
  function padShown() {                                // the d-pad is on screen (swank.css shows it under the same query): B is the door then
    if (!padMQ) { try { padMQ = window.matchMedia ? window.matchMedia('(hover: none), (max-width: 700px)') : { matches: false }; } catch (e) { padMQ = { matches: false }; } }
    return !!padMQ.matches;
  }
  function carKey() {                                  // E: the Warthog's door, both ways, whenever F has another job (the fight) or as well
    if (!running || dialogOpen || over || diveT >= 0) return;
    if (driving) carExit(); else if (carNear()) carEnter();   // E is the car's own key: a sign or a colleague in reach does not take it
  }
  /* ------------------------------------------------------------ first person + rebuttal fire
     First person, the hearts, the crosshair and REJECTED! belong to the endgame: startEndgame() is the only way in and
     nothing leads back out. The swoop into his head (fpBlend, 1.2 s) waits until the boss's dossier card has closed, so
     the player sees it happen, and it starts from the orbit view he last saw (update). The gun fires, and the crosshair
     and the how-to-fire toast appear, only once it has landed behind his eyes. */
  var fwd = new THREE.Vector3();
  function viewDir() { return fwd.set(-Math.sin(camYaw) * Math.cos(fpPitch), Math.sin(fpPitch), -Math.cos(camYaw) * Math.cos(fpPitch)); }
  var swoopYaw = 0, keysPill = root.querySelector('.q-keys');
  if (hwTrap && keysPill) keysPill.textContent = keysPill.textContent.replace('REBUT', 'TRAP');   // the Ghostbuster traps, he does not rebut
  if (hwTrap) try {                                    // and the hint line under the game box says so too (text nodes only, the <kbd> keys stay)
    var kbdHint = document.querySelector('.q-kbd'), hn = kbdHint ? kbdHint.childNodes : [];
    for (var hk = 0; hk < hn.length; hk++) if (hn[hk].nodeType === 3 && hn[hk].nodeValue.indexOf('talk or rebut') >= 0) hn[hk].nodeValue = hn[hk].nodeValue.replace('talk or rebut', 'talk or trap');
  } catch (e) {}
  if (fest) try {                                      // the keys pill and the hint under the game say what F does this week
    if (keysPill) keysPill.textContent = keysPill.textContent.replace('REBUT', 'SNOWBALL');
    var fxCopy = document.querySelectorAll('main p, p');
    for (var fc = 0; fc < fxCopy.length; fc++) if (!fxCopy[fc].children.length && fxCopy[fc].textContent.indexOf('Press F to rebut') >= 0) fxCopy[fc].textContent = fxCopy[fc].textContent.replace('Press F to rebut', 'Press F to throw a snowball');
    var fxHint = document.querySelector('.q-kbd'), fxn = fxHint ? fxHint.childNodes : [];
    for (var fk = 0; fk < fxn.length; fk++) if (fxn[fk].nodeType === 3) fxn[fk].nodeValue = fxn[fk].nodeValue.replace('talk or rebut', 'talk or throw a snowball');
  } catch (e) {}
  function enterFP() {
    fp = true; fpPitch = 0; swoopYaw = camYaw; camYaw = pstate.yaw + Math.PI;   // look where he was facing; the swoop leaves from the orbit he had
    fpCue = 1;                                               // the gun is readied as the swoop starts and the toast waits for its end (update)
    hits = 0; if (hudHitsWrap) hudHitsWrap.hidden = false; drawHearts();
    if (keysPill) keysPill.textContent = 'WASD MOVE · SPACE JUMP · F / CLICK FIRE · MOUSE AIM';   // loop 1's keys pill (MASTER QUEST hides it)
  }
  // The card's close already has its sound, the boss module's (the editor's omen, the Magician's wind and click), so the
  // swoop adds none of its own there: the gun is readied (HotD's chk-chk) as the hand comes into view. The blend takes
  // 1.2 s and the weapon shows at its end, so FP_READY lands just before it. The toast waits for the landing, names the
  // input the player actually has, and stays until his first shot (or 6 s).
  var FP_READY = 1.1, FP_TEACH = '', fpTeach = false;
  function takeKnife() {                               // built behind the dossier card, so that nothing is made or compiled during the fight
    if (CLEARS < 5 || knife || !window.QuestKarambit) return;
    var pal = {}; armMats.forEach(function (a) { pal[a[1]] = a[0].color.getHex(); });
    try { knife = window.QuestKarambit({ THREE: THREE, camera: camera, renderer: renderer, root: root, audio: audio, palette: pal, weapon: weapon, fore: wBfg.userData.left, neon: !!ny }); } catch (e) { console.error(e); knife = null; }
  }
  function knifeFrame(dt, cine) {
    KNF.on = fpBlend >= 1 && !cine && hudOn && !driving && !dialogOpen && !over; KNF.bfg = weaponKind === 'bfg'; KNF.speed = pstate.speed; KNF.walkT = pstate.walkT;
    KNF.yaw = camYaw; KNF.pitch = fpPitch; KNF.aspect = camera.aspect || 1.78; KNF.hurt = hurtCool > 0; knife.update(dt, KNF);
  }
  function fpLanded() {
    if (cross) cross.hidden = !hudOn;
    if (knife) knife.draw(false);
    if (fpCue !== 2) return;
    fpCue = 0; fpTeach = true;
    var touch = !!(window.matchMedia && window.matchMedia('(hover: none), (max-width: 700px)').matches);   // the touch pad's breakpoint (swank.css)
    FP_TEACH = touch ? 'FIRST PERSON. A TO RETURN FIRE.' : 'FIRST PERSON. F OR CLICK TO RETURN FIRE.';
    showToast(FP_TEACH, 6);
  }
  function fpTaught() { fpTeach = false; if (!toast.hidden && toast.textContent === FP_TEACH && toastT > 0.8) toastT = 0.8; }
  /* ---- the BFG: kind switching, the wind-up, and the plasma ball -------------------------------- */
  var weaponKind = 'paper', bfgCharge = -1, bfgHum = null, paperBallistics = null, BFG_WIND = 0.3;
  // the BFG's sounds, rendered the moment it is handed over (a few ms), so the first wind-up is never a cold render
  var BFG_SFX = [{ name: 'bfg.charge', dur: BFG_WIND }, 'bfg.fire', 'bfg.blast'];
  function bfgCancel() { bfgCharge = -1; if (bfgHum) { bfgHum.stop(0.04); bfgHum = null; } }   // a wind-up that will not fire goes quiet with it
  function setWeaponKind(kind) {
    kind = kind === 'bfg' ? 'bfg' : 'paper';
    bfgCancel();                          // any weapon call cancels a half-finished wind-up
    if (kind === weaponKind) return;
    // remember the ballistics the paper ball was using, so kind:'paper' puts everything back exactly
    if (kind === 'bfg') paperBallistics = { rate: fireRate, speed: shotSpeed, gravity: shotGrav };
    else if (paperBallistics) { fireRate = paperBallistics.rate; shotSpeed = paperBallistics.speed; shotGrav = paperBallistics.gravity; paperBallistics = null; }
    weaponKind = kind; weapon.userData.recoil = 0;
    if (kind === 'bfg') { plasmaLight(); var k = fpKit(); if (k) k.warm(BFG_SFX); } else if (plasmaLamp) plasmaLamp.intensity = 0;
    wPaper.visible = kind === 'paper'; wBfg.visible = kind === 'bfg';
    if (bfgHalo) bfgHalo.material.opacity = 0;
    if (bfgLamp) bfgLamp.intensity = 0;
    if (bfgGlowMat) bfgGlowMat.color.setHex(0x2f6b3f);
  }
  function bfgSpark(x, y, z, sp, life) {
    var s = sparkPool.pop();
    if (!s) { if (sparks.length >= SPARK_CAP) return; s = { m: new THREE.Mesh(sparkGeo, sparkMat) }; }
    s.m.position.set(x, y, z); s.m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    s.vx = (Math.random() - 0.5) * sp; s.vy = (Math.random() - 0.5) * sp; s.vz = (Math.random() - 0.5) * sp;
    s.life = s.max = life; s.s0 = 0.4 + Math.random() * 0.7;
    s.m.scale.setScalar(s.s0); if (!s.m.parent) scene.add(s.m); sparks.push(s);
  }
  function bfgBurst(x, y, z, n, sp, life) { for (var i = 0; i < n; i++) bfgSpark(x, y, z, sp, life); }
  function sparkStep(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i]; s.life -= dt;
      if (s.life <= 0) { scene.remove(s.m); sparks.splice(i, 1); sparkPool.push(s); continue; }
      s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt;
      s.m.rotation.x += dt * 5; s.m.rotation.y += dt * 4;
      s.m.scale.setScalar(Math.max(0.001, s.s0 * (s.life / s.max)));
    }
  }
  function fireBfg() {
    fireCool = fireRate; weapon.userData.recoil = 1;
    var d = viewDir().clone(), m = new THREE.Mesh(bfgGeo, bfgMat);
    m.position.copy(camera.position).add(d.clone().multiplyScalar(2.4)).add(new THREE.Vector3(0, -0.28, 0));
    m.add(new THREE.Mesh(bfgSkinGeo, bfgSkinMat)); m.add(new THREE.Mesh(bfgAuraGeo, bfgAuraMat));
    plasmaLight();
    scene.add(m);
    shots.push({ m: m, v: d.multiplyScalar(shotSpeed), life: 3.6, spin: 1.5, prev: m.position.clone(), bfg: true, trail: 0 });
    bfgBurst(m.position.x, m.position.y, m.position.z, 8, 7, 0.35);
    sfx('bfg.fire');
    shakeAmp = 0.42; shakeT = shakeDur = 0.22;
  }
  function fire() {
    // nothing behind the dossier card (F and the A pad reach here during its first second, before it takes them) and
    // nothing while the swoop is still flying in with no gun on screen: the chk-chk says when it is ready
    if (!fp || fpBlend < 1 || dialogOpen || over || !hudOn || (endgame && boss && boss.active && boss.cinematic)) return;
    if (driving) { if (W) W.trigger(); if (fpTeach) fpTaught(); return; }   // the chain gun: twelve a second while held, no cooldown of ours
    if (fireCool > 0) return;
    if (fpTeach) fpTaught();
    if (weaponKind === 'bfg') {                       // heavy, deliberate: it winds up first and goes off by itself
      if (bfgCharge < 0) { bfgCharge = 0; bfgHum = sfx('bfg.charge', { dur: BFG_WIND }); }   // baked to the wind-up: it peaks as the ball leaves
      return;
    }
    fireCool = fireRate; weapon.userData.recoil = 1;
    var d = viewDir().clone(), m = new THREE.Mesh(shotGeo, shotMat);
    m.position.copy(camera.position).add(d.clone().multiplyScalar(0.9)).add(new THREE.Vector3(0.15, -0.15, 0));
    m.castShadow = true; scene.add(m);
    shots.push({ m: m, v: d.multiplyScalar(shotSpeed), life: 2.2, spin: Math.random() * 6, prev: m.position.clone() });
    sfx('gun');                                       // three variants, never the same twice running, each ±0.7 semitone: a held trigger does not drone
  }
  function updateShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) {
      var sh = shots[i], m = sh.m;
      sh.prev.copy(m.position);
      sh.v.y -= shotGrav * dt; m.position.addScaledVector(sh.v, dt); m.rotation.x += dt * 12; m.rotation.z += dt * 9; sh.life -= dt;
      // the editor is down, or the blast-off has the screen: a plasma ball must not go on glowing through it (nor bang)
      var gone = !!(boss && boss.active && (boss.ended || boss.cinematic)), quiet = gone;
      // the boss module applies its own damage and feedback, sounds included: a ball it takes bursts in its sound, not ours
      if (!gone && boss && boss.active) { try { if (boss.hitTest(m.position, sh.prev, sh.bfg ? 'bfg' : 'paper')) gone = quiet = true; } catch (err) { console.error(err); } }
      gone = gone || sh.life <= 0 || m.position.y < 0.05 || (boss && boss.active && boss.flies ? solid(m.position.x, m.position.y, m.position.z) : collide(m.position.x, m.position.z, 0.05));
      if (!gone && sh.bfg) {                     // the plasma ball trails sparks and lights what it passes
        sh.trail += dt;
        while (sh.trail > 0.035) { sh.trail -= 0.035; bfgSpark(m.position.x + (Math.random() - 0.5) * 0.5, m.position.y + (Math.random() - 0.5) * 0.5, m.position.z + (Math.random() - 0.5) * 0.5, 2.5, 0.45); }
        var grow = Math.min(1, (3.6 - sh.life) / 0.14);      // swells out of the muzzle instead of filling the view
        m.scale.setScalar((0.3 + 0.7 * grow) * (1 + Math.sin(sh.life * 26) * 0.07));
      }
      if (!gone) for (var k = 0; k < NPCS.length; k++) { var n = NPCS[k]; if (Math.hypot(m.position.x - n.x, m.position.z - n.z) < 1.0 && m.position.y < 3.2) { showToast('THAT WAS A COLLEAGUE'); sfx('hit.flesh', sfxAt(m.position, { gain: 0.6 })); gone = true; break; } }
      if (gone) {
        if (sh.bfg) { bfgBurst(m.position.x, m.position.y, m.position.z, 12, 11, 0.5); if (!quiet) sfx('bfg.blast', sfxAt(m.position, { ref: 14 })); }
        scene.remove(m); shots.splice(i, 1);
      }
    }
    // the shared plasma light rides the newest ball in flight, and goes out when there is none
    if (plasmaLamp) {
      var newest = null;
      for (var q = shots.length - 1; q >= 0; q--) if (shots[q].bfg) { newest = shots[q]; break; }
      if (newest) { plasmaLamp.position.copy(newest.m.position); plasmaLamp.intensity = 3.6 + Math.sin(newest.life * 40) * 0.8; }
      else plasmaLamp.intensity = 0;
    }
    sparkStep(dt);
    if (fireCool > 0) fireCool -= dt;
    // the BFG wind-up: F starts it, it goes off on its own a beat later whether or not you are still holding
    if (bfgCharge >= 0) {
      if (weaponKind !== 'bfg' || over || !fp || !hudOn || dialogOpen) bfgCancel();
      else { bfgCharge += dt; if (bfgCharge >= BFG_WIND) { bfgCharge = -1; bfgHum = null; fireBfg(); } }
    }
    // weapon bob + recoil
    var r = weapon.userData.recoil || 0; if (r > 0) weapon.userData.recoil = r = Math.max(0, r - dt * (weaponKind === 'bfg' ? 2.6 : 5));
    var W = WPOSE[weaponKind] || WPOSE.paper, sway = Math.min(1, pstate.speed / 9) * W.bob;
    var tight = W.tight && (camera.aspect || 1.78) < 1.5 ? 1 : 0;   // a 4:3 phone view: hold the BFG smaller and further off
    weapon.scale.setScalar(W.s * (tight ? 0.8 : 1));
    weapon.position.set(W.x + Math.sin(pstate.walkT) * 0.02 * sway, W.y + Math.abs(Math.cos(pstate.walkT)) * 0.025 * sway + r * W.ky, W.z - tight * 0.1 + r * W.kz);
    weapon.rotation.set(W.rx - r * W.krot, W.ry, 0);
    if (weaponKind === 'bfg') {                              // the core and the vents brighten through the wind-up
      var ch = bfgCharge >= 0 ? Math.min(1, bfgCharge / BFG_WIND) : Math.max(0, r - 0.55) * 2.2;
      // it idles lit, not dark: the collar round the muzzle block is the one piece of the aperture the man
      // holding it can see, and at the old floor it read as paint rather than as something switched on
      var g2 = Math.max(0.38 + 0.09 * Math.sin(clock.elapsedTime * 3), ch);
      if (bfgGlowMat) bfgGlowMat.color.setRGB(0.18 + 0.8 * g2 * g2, 0.35 + 0.65 * g2, 0.22 + 0.5 * g2 * g2);
      if (bfgHalo) { bfgHalo.material.opacity = 0.3 + 0.7 * ch; bfgHalo.scale.setScalar(0.95 + ch * 0.85); }
      if (bfgLamp) bfgLamp.intensity = 0.35 + 5 * ch;
    }
  }
  function nearMan(b, r) { return Math.hypot(player.position.x - b.mesh.position.x, player.position.z - b.mesh.position.z) < r; }
  function snowClear(b) {                              // nothing in the way at head height, by the test the ball itself is stopped with
    var p = player.position, q = b.mesh.position, d = Math.hypot(q.x - p.x, q.z - p.z);
    for (var s = 0.4; s < d - 0.6; s += 0.4) if (solid(p.x + (q.x - p.x) * s / d, 2, p.z + (q.z - p.z) * s / d)) return false;
    return true;
  }
  function snowHit(b, secs) { b.ko = secs; b.chase = false; rebut(b); }        // a snowball landed (festive.js)
  function snowNpc() { showToast('THAT WAS A COLLEAGUE'); blip(200, .08); }
  function rebut(b) {
    b.flee = 7; b.cool = 2; rebuttals++;
    showToast(fest ? FEST_LINES[(rebuttals - 1) % FEST_LINES.length] : ['REBUTTED!', 'RESPONSE TO REVIEWERS SENT', 'SEE SUPPLEMENTARY NOTE 4', 'WE THANK THE REVIEWER'][rebuttals & 3]);
    if (ny && nyCue('rebut', b)) return;
    blip(880, .08); setTimeout(function () { blip(1174, .1); }, 90);
  }
  function caught(b) {
    if (driving || diveT >= 0) return;                   // nobody opens a dialogue on a moving car, or mid-hop
    b.cool = 5; b.flee = 2.5; revisions++; restT = CAUGHT_REST;
    if (hudRev) hudRev.textContent = revisions;
    current = { text: DEMANDS[Math.floor(Math.random() * DEMANDS.length)], title: 'REVISIONS REQUESTED (' + revisions + ')', voice: BADDIE_VOICE };
    openDialog({ kind: 'baddie', obj: current });
    // knockback
    var dx = player.position.x - b.mesh.position.x, dz = player.position.z - b.mesh.position.z, l = Math.hypot(dx, dz) || 1;
    var nx = player.position.x + dx / l * 2.5, nz = player.position.z + dz / l * 2.5;
    if (!collide(nx, nz, 0.5)) player.position.set(nx, 0, nz);
    if (ny && nyCue('caught', b)) return;
    blip(160, .18); setTimeout(function () { blip(120, .25); }, 150);
  }
  // One place for taking damage in first person: red flash, a heart, and REJECTED! at zero. The sound is DOOM's pain
  // grunt, then HotD's damage sting (the heart going) 0.15 s behind it. Started together the sting buried the grunt: the
  // pair's band-by-time fingerprint sat 4.1-4.9 dB from the sting's alone, and 9.5-9.9 dB with the offset. The hit that
  // takes the last heart is the death scream alone.
  function hurt(n) {
    if (over || hurtCool > 0 || !fp) return false;
    hurtCool = 0.9;
    if (hurtEl) { hurtEl.hidden = false; hurtEl.style.transition = 'none'; hurtEl.style.opacity = 1; setTimeout(function () { hurtEl.style.transition = 'opacity .6s ease-out'; hurtEl.style.opacity = 0; }, 90); }
    if (PARAMS.god) { sfx('player.pain'); return true; }
    hits = Math.min(MAX_HITS, hits + (n || 1)); drawHearts();
    if (hits >= MAX_HITS) rejected();
    else { sfx('player.pain'); sfx('heart.lost', { delay: 0.15 }); }
    return true;
  }
  function drawHearts() {
    if (!hudHits) return;
    if (MAX_HITS > 12) { hudHits.textContent = (hits >= MAX_HITS ? '♡' : '♥') + 'x' + (MAX_HITS - hits); return; }   // fifty glyphs fit no HUD: a count
    hudHits.textContent = Array(MAX_HITS - hits + 1).join('♥') + Array(hits + 1).join('♡');
  }
  function rejected() {
    over = true; overT = 0; dialogOpen = true; dlg.hidden = true; prompt.hidden = true; if (cross) cross.hidden = true; toast.hidden = true;
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
    root.classList.add('is-over'); if (overEl) overEl.hidden = false;
    if (window.Riff) Riff.stop(); fireHeld = false; bfgCancel(); if (knife) knife.setVisible(false);
    if (ny && musicWanted && window.Riff && /^nyboss/.test(Riff.style || '')) api.stinger('nybrejected');           // the Vice-Chancellor's (newyear/bosstune.js)
    // everything stops, every module's sounds too (the fight is frozen behind this screen), then the scream and the fall
    var k = fpKit(); if (k) k.stopAll(0.08);
    sfx('player.death');
  }
  // REJECTED! needs hearts, hearts need first person, and first person is the endgame: resubmitting is always a boss retry
  if (overEl) overEl.addEventListener('click', function () { if (over && overT > 1.2) retryBoss(); });
  window.addEventListener('keydown', function (e) { if (over && overT > 1.2 && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF')) { e.preventDefault(); retryBoss(); } });
  /* ------------------------------------------------------------ reviewer navigation
     The reviewers used to run straight at the player and wedge themselves against the first wall they met.
     - navCell  : a 1-unit grid over the playable square (0 wide open, 1 walkable, 2 blocked), stamped from the
                  collider list (a fraction of a millisecond) the first frame anybody walks, and again whenever
                  colliders.length changes (the boss flattens the town).
     - navField : ONE shared flood-fill distance field from the player's cell (8-connected, no corner cutting,
                  5/7 step costs), refreshed at most ~3x a second and only when somebody cannot see him.
                  Each reviewer also owns a static field that leads home. One flood is in flight at a time and it
                  is poured a few thousand cells per frame, so no single frame ever carries a whole one.
     - behaviour: clear line of sight -> run straight, at a personal approach slot so they fan out and flank;
                  otherwise follow the field downhill, string-pulled to the farthest cell they can see. Wall sliding,
                  a stuck detector and separation. They walk only in third person: they leave when the endgame starts.
     Nobody got faster. They merely read the map. */
  var NAV_R = 0.5, NAV_NEAR = 0.5 + 0.7072, NAV_N = 2 * (WORLD + 5), NAV_MIN = -(WORLD + 5), NAV_CELLS = NAV_N * NAV_N, NAV_INF = 65535, NAV_EVERY = 0.33;
  var navCell = new Uint8Array(NAV_CELLS), navField = new Uint16Array(NAV_CELLS), navBack = new Uint16Array(NAV_CELLS), navQueue = new Int32Array(NAV_CELLS), navInQ = new Uint8Array(NAV_CELLS);
  var NAV_OFF = [1, -1, NAV_N, -NAV_N, NAV_N + 1, NAV_N - 1, -NAV_N + 1, -NAV_N - 1];           // four straight neighbours, then four diagonal
  var NAV_OX = [0, 0, 0, 0, 1, -1, 1, -1], NAV_OZ = [0, 0, 0, 0, NAV_N, NAV_N, -NAV_N, -NAV_N];   // the two cells a diagonal step squeezes between
  var navBuiltFor = -1, navSerial = 0, navT = 0, navFieldAt = -1e9, navFieldCell = -1, navFieldSerial = -1, navSlotAt = -1e9;
  var navQHead = 0, navQTail = 0, navQCount = 0, navJob = 0, navJobB = null, navBackCell = -1, navPath = new Int32Array(16), navBudget = 0;   // navJob: 0 nothing flooding, 1 the shared player field into navBack, 2 navJobB's field home
  var navWx = 0, navWz = 0, navPvx = 0, navPvz = 0, navLastPx = 0, navLastPz = 0;
  var navOrder = BADDIES.map(function () { return 0; }), navBear = BADDIES.map(function () { return 0; });
  BADDIES.forEach(function (b) { b.homeField = new Uint16Array(NAV_CELLS); });   // 26 KB each, once: never a new field in the middle of a frame

  function navTurn(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }   // signed shortest way round from b to a
  function navIdx(x, z) {
    var i = Math.floor(x - NAV_MIN), j = Math.floor(z - NAV_MIN);
    if (i < 0) i = 0; else if (i >= NAV_N) i = NAV_N - 1;
    if (j < 0) j = 0; else if (j >= NAV_N) j = NAV_N - 1;
    return j * NAV_N + i;
  }
  // collide() for a reviewer-sized body, skipping the collider loop wherever the grid already knows the answer
  function navHit(x, z) { return navCell[navIdx(x, z)] === 0 ? false : collide(x, z, NAV_R); }
  function navLos(ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.5), i;
    for (i = 1; i <= n; i++) if (navHit(ax + dx * i / n, az + dz * i / n)) return false;
    return true;
  }
  // the same question asked of the map alone (array lookups, no collide()): centre line plus both shoulders once clear of the start
  function navGridLos(ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.ceil(l / 0.5), i, x, z, ox, oz;
    if (l < 1e-6) return true;
    ox = -dz / l * 0.4; oz = dx / l * 0.4;
    for (i = 1; i <= n; i++) {
      x = ax + dx * i / n; z = az + dz * i / n;
      if (navCell[navIdx(x, z)] === 2) return false;
      if (i > 2 && (navCell[navIdx(x + ox, z + oz)] === 2 || navCell[navIdx(x - ox, z - oz)] === 2)) return false;
    }
    return true;
  }
  // Stamp the obstacles into the grid rather than interrogating the grid about the obstacles: each collider writes
  // only the cells it can reach, so the fill is O(colliders) and costs a fraction of a millisecond. Cell by cell it
  // says exactly what asking collide() at the cell centre would have said:
  //   2 = a reviewer standing in the middle of it is inside something (radius 0.55)
  //   1 = he fits, but something is within NAV_NEAR, so some corner of the cell is not clear
  //   0 = nothing can touch him anywhere in the cell (NAV_NEAR = body radius + half a cell diagonal), so navHit()
  //       may answer from the grid alone without walking the collider list.
  function navBuild() {
    var k, i, j, i0, i1, j0, j1, c, hw, hd, ex, ez, s, cs, dx, dz, wx, wz, dd, r0, r1, row, v;
    navCell.fill(0);
    for (k = 0; k < colliders.length; k++) {
      c = colliders[k];
      hw = c.r !== undefined ? c.r : c.hw; hd = c.r !== undefined ? c.r : c.hd;
      s = c.yaw ? Math.sin(c.yaw) : 0; cs = c.yaw ? Math.cos(c.yaw) : 1;
      ex = hw * Math.abs(cs) + hd * Math.abs(s); ez = hw * Math.abs(s) + hd * Math.abs(cs);   // the turned box's world-axis extents
      i0 = Math.max(1, Math.floor(c.x - ex - NAV_NEAR - NAV_MIN - 0.5)); i1 = Math.min(NAV_N - 2, Math.ceil(c.x + ex + NAV_NEAR - NAV_MIN - 0.5));
      j0 = Math.max(1, Math.floor(c.z - ez - NAV_NEAR - NAV_MIN - 0.5)); j1 = Math.min(NAV_N - 2, Math.ceil(c.z + ez + NAV_NEAR - NAV_MIN - 0.5));
      if (c.r !== undefined) {
        r0 = (c.r + 0.55) * (c.r + 0.55); r1 = (c.r + NAV_NEAR) * (c.r + NAV_NEAR);
        for (j = j0; j <= j1; j++) {
          row = j * NAV_N; dz = NAV_MIN + j + 0.5 - c.z; dz *= dz;
          for (i = i0; i <= i1; i++) {
            dx = NAV_MIN + i + 0.5 - c.x; dd = dx * dx + dz;
            if (dd < r1) { v = dd < r0 ? 2 : 1; if (v > navCell[row + i]) navCell[row + i] = v; }
          }
        }
      } else {
        for (j = j0; j <= j1; j++) {
          row = j * NAV_N; wz = NAV_MIN + j + 0.5 - c.z;
          if (!c.yaw && Math.abs(wz) >= hd + NAV_NEAR) continue;
          for (i = i0; i <= i1; i++) {
            wx = NAV_MIN + i + 0.5 - c.x;
            dx = Math.abs(wx * cs - wz * s); dz = Math.abs(wx * s + wz * cs);   // into the box's own frame (identity when unturned)
            v = dx < hw + 0.55 && dz < hd + 0.55 ? 2 : dx < hw + NAV_NEAR && dz < hd + NAV_NEAR ? 1 : 0;
            if (v > navCell[row + i]) navCell[row + i] = v;
          }
        }
      }
    }
    for (i = 0; i < NAV_N; i++) navCell[i] = navCell[NAV_CELLS - 1 - i] = navCell[i * NAV_N] = navCell[i * NAV_N + NAV_N - 1] = 2;   // outside the world (collide() rejects |x| > WORLD + 4): also a solid rim, so the flood needs no bounds checks
    navBuiltFor = colliders.length; navSerial++; navJob = 0; navJobB = null;                   // any flood in flight was of the old town
    BADDIES.forEach(function (b) {                     // a desk inside a tree is no desk at all (Reviewer 1 had one)
      if (collide(b.home.x, b.home.z, 0.6) && navNearest(b.home.x, b.home.z, true)) { b.home.x = navWx; b.home.z = navWz; }
    });
  }
  // -> navWx/navWz: centre of the closest open cell (wide: one with elbow room)
  function navNearest(x, z, wide) {
    var ci = Math.floor(x - NAV_MIN), cj = Math.floor(z - NAV_MIN), R, i, j, c, ex, ez, d, best;
    for (R = 3; R <= 12; R += 9) {
      best = 1e9;
      for (j = cj - R; j <= cj + R; j++) for (i = ci - R; i <= ci + R; i++) {
        if (i < 1 || j < 1 || i > NAV_N - 2 || j > NAV_N - 2) continue;
        c = navCell[j * NAV_N + i]; if (c === 2 || (wide && c === 1)) continue;
        ex = NAV_MIN + i + 0.5 - x; ez = NAV_MIN + j + 0.5 - z; d = ex * ex + ez * ez;
        if (d < best) { best = d; navWx = x + ex; navWz = z + ez; }
      }
      if (best < 1e9) return true;
    }
    return false;
  }
  // breadth-first flood from a point: FIFO queue, straight steps cost 5, diagonal 7, +2 for brushing past an obstacle.
  // Seed, then run: the player's field is flooded into a back buffer a few thousand cells a frame and swapped in when done.
  function navFloodSeed(field, sx, sz) {
    var ci = Math.floor(sx - NAV_MIN), cj = Math.floor(sz - NAV_MIN), R, i, j, c;
    field.fill(NAV_INF); navInQ.fill(0); navQHead = navQTail = navQCount = 0;
    for (R = 0; R <= 3 && !navQCount; R++)             // pressed against a wall the grid calls blocked? start from the open cells around instead
      for (j = cj - R; j <= cj + R; j++) for (i = ci - R; i <= ci + R; i++) {
        if (i < 1 || j < 1 || i > NAV_N - 2 || j > NAV_N - 2) continue;
        c = j * NAV_N + i; if (navCell[c] === 2) continue;
        field[c] = Math.round(5 * Math.hypot(NAV_MIN + i + 0.5 - sx, NAV_MIN + j + 0.5 - sz));
        navInQ[c] = 1; navQueue[navQTail++] = c; navQCount++;
      }
  }
  function navFloodRun(field, budget) {                // true once the queue has drained
    var head = navQHead, tail = navQTail, count = navQCount, c, k, n, d, nd;
    while (count && budget-- > 0) {
      c = navQueue[head]; head = head + 1 === NAV_CELLS ? 0 : head + 1; count--; navInQ[c] = 0; d = field[c];
      for (k = 0; k < 8; k++) {
        n = c + NAV_OFF[k];
        if (navCell[n] === 2 || (k > 3 && (navCell[c + NAV_OX[k]] === 2 || navCell[c + NAV_OZ[k]] === 2))) continue;   // no cutting corners
        nd = d + (k > 3 ? 7 : 5) + (navCell[n] ? 2 : 0);
        if (nd < field[n]) { field[n] = nd; if (!navInQ[n]) { navInQ[n] = 1; navQueue[tail] = n; tail = tail + 1 === NAV_CELLS ? 0 : tail + 1; count++; } }
      }
    }
    navQHead = head; navQTail = tail; navQCount = count;
    return count === 0;
  }
  function navFieldSwap() { var f = navField; navField = navBack; navBack = f; navFieldCell = navBackCell; navFieldAt = navT; navFieldSerial = navSerial; navJob = 0; navJobB = null; }
  // one flood at a time (they share the queue), a slice of it per frame. -> true the step it drains.
  function navJobRun(budget) {
    var f = navJob === 1 ? navBack : navJob === 2 && navJobB ? navJobB.homeField : null;
    if (!f) { navJob = 0; navJobB = null; return false; }
    if (!navFloodRun(f, budget)) return false;
    if (navJob === 1) navFieldSwap();
    else { navJobB.homeSerial = navSerial; navJob = 0; navJobB = null; }
    return true;
  }
  function navPlayerField(px, pz) {                    // shared by all six; about 3 floods a second at most, none while he stands still
    var c = navIdx(px, pz), stale = navFieldSerial !== navSerial;
    if (navJob) { if (!stale || navJob === 1) return; navJob = 0; navJobB = null; }   // a map this old is nobody's friend: the chase comes before somebody's walk home
    if (!stale && (c === navFieldCell || navT - navFieldAt < NAV_EVERY)) return;
    navFloodSeed(navBack, px, pz); navBackCell = c; navJob = 1;
  }
  // a reviewer walking home is under no time pressure, so his field queues behind the player's on the same budget
  // instead of flooding 13,000 cells mid-frame. -> true when it is ready; until then he simply heads for his desk.
  function navHomeField(b) {
    if (b.homeSerial === navSerial) return true;
    if (!navJob) { navFloodSeed(b.homeField, b.home.x, b.home.z); navJob = 2; navJobB = b; }
    return false;
  }
  // walk a field downhill from (x, z) and keep the farthest cell still in plain sight -> navWx/navWz.
  // The pulling is done on the map (cheap); only the chosen corner is confirmed with real collide() sampling.
  function navDescend(x, z, field, steps) {
    var c = navIdx(x, z), k, n, s, best, bd, len = 0, pick;
    if (navCell[c] === 2 || field[c] === NAV_INF) {    // hugging something: first step onto the best open cell next door
      best = -1; bd = NAV_INF;
      for (k = 0; k < 8; k++) { n = c + NAV_OFF[k]; if (n >= 0 && n < NAV_CELLS && navCell[n] !== 2 && field[n] < bd) { bd = field[n]; best = n; } }
      if (best < 0) return false;
      c = best; navPath[len++] = c;
    }
    for (s = len; s < steps; s++) {
      best = -1; bd = field[c];
      for (k = 0; k < 8; k++) {
        n = c + NAV_OFF[k];
        if (navCell[n] === 2 || field[n] >= bd || (k > 3 && (navCell[c + NAV_OX[k]] === 2 || navCell[c + NAV_OZ[k]] === 2))) continue;
        bd = field[n]; best = n;
      }
      if (best < 0) break;
      if (len && !navGridLos(x, z, NAV_MIN + best % NAV_N + 0.5, NAV_MIN + Math.floor(best / NAV_N) + 0.5)) break;
      c = best; navPath[len++] = c;
    }
    if (!len) return false;
    pick = len - 1;                                      // farthest corner; if the real check disagrees try halfway, else just the cell next door
    for (k = 0; k < 2 && pick > 0; k++) {
      n = navPath[pick];
      if (navLos(x, z, NAV_MIN + n % NAV_N + 0.5, NAV_MIN + Math.floor(n / NAV_N) + 0.5)) break;
      pick = k ? 0 : pick >> 1;
    }
    n = navPath[pick]; navWx = NAV_MIN + n % NAV_N + 0.5; navWz = NAV_MIN + Math.floor(n / NAV_N) + 0.5;
    return true;
  }
  // one movement step with wall sliding: whole move, else whichever axis is open, else lean the heading round the obstacle
  function navStep(b, ang, dist) {
    var p = b.mesh.position, s = Math.sin(ang), c = Math.cos(ang), nx = p.x + s * dist, nz = p.z + c * dist, k, a, tx, tz, okx, okz;
    if (dist <= 0) return true;
    if (!navHit(nx, nz)) { p.x = nx; p.z = nz; return true; }
    okx = Math.abs(s) > 0.2 && !collide(nx, p.z, NAV_R); okz = Math.abs(c) > 0.2 && !collide(p.x, nz, NAV_R);
    if (okx && (!okz || Math.abs(s) >= Math.abs(c))) { p.x = nx; return true; }
    if (okz) { p.z = nz; return true; }
    for (k = 1; k <= 5; k++) {                         // keep to one side so it does not dither in front of a tree
      a = ang + b.side * k * 0.5; tx = p.x + Math.sin(a) * dist; tz = p.z + Math.cos(a) * dist;
      if (!collide(tx, tz, NAV_R)) { p.x = tx; p.z = tz; return true; }
      a = ang - b.side * k * 0.5; tx = p.x + Math.sin(a) * dist; tz = p.z + Math.cos(a) * dist;
      if (!collide(tx, tz, NAV_R)) { b.side = -b.side; p.x = tx; p.z = tz; return true; }
    }
    return false;
  }
  // approach slots: keep the chasers' order round the player, spread them evenly, rotate the ring to disturb them least
  function navSlots(px, pz) {
    var n = 0, i, j, k, b, a, sx = 0, sz = 0, step;
    for (i = 0; i < BADDIES.length; i++) {
      b = BADDIES[i]; b.slotOn = false;
      if (b.flee <= 0 && b.chase) { navBear[i] = Math.atan2(b.mesh.position.x - px, b.mesh.position.z - pz); navOrder[n++] = i; }
    }
    if (n < 2) return;
    for (i = 1; i < n; i++) { k = navOrder[i]; for (j = i - 1; j >= 0 && navBear[navOrder[j]] > navBear[k]; j--) navOrder[j + 1] = navOrder[j]; navOrder[j + 1] = k; }
    step = 6.2832 / n;
    for (i = 0; i < n; i++) { a = navBear[navOrder[i]] - i * step; sx += Math.sin(a); sz += Math.cos(a); }
    a = Math.atan2(sx, sz);
    for (i = 0; i < n; i++) { b = BADDIES[navOrder[i]]; b.slot = a + i * step; b.slotOn = true; }
  }
  // -> navWx/navWz: where this reviewer wants to be: a little ahead of where he is running, out on its own spoke, closing in as it nears
  // (MASTER QUEST: further ahead of him and further out, so the ring closes from the sides rather than from behind)
  function navSlotPoint(b, px, pz, d) {
    var lead = Math.min(1, d / 14) * (MQ ? 1.15 : 0.8), R = b.slotOn ? Math.min(MQ ? 7 : 5.5, Math.max(0, (d - 3) * (MQ ? 0.7 : 0.55))) : 0;
    navWx = px + navPvx * lead + Math.sin(b.slot) * R; navWz = pz + navPvz * lead + Math.cos(b.slot) * R;
  }
  function navPlan(b, i, px, pz, d) {
    var p = b.mesh.position;
    b.plan = 0.14 + (i % 3) * 0.03;
    if (b.careful <= 0 || d < 4) {                     // (careful = was stuck a moment ago: trust the map, not the eyes)
      if (d > 3 && b.careful <= 0) { navSlotPoint(b, px, pz, d); if (navLos(p.x, p.z, navWx, navWz)) { b.mode = 1; return; } }
      if (navLos(p.x, p.z, px, pz)) { b.mode = 2; return; }
    }
    navPlayerField(px, pz);
    if (navFieldSerial === navSerial && navDescend(p.x, p.z, navField, b.careful > 0 ? 1 : 12)) { b.mode = 3; b.wx = navWx; b.wz = navWz; return; }
    b.mode = 2;                                        // no way through on the map (or the map is still filling, or already on top of him): go straight and slide
  }
  // running away: the open heading that gains the most distance-by-foot from him, with a little momentum
  function navFleeYaw(b, px, pz) {
    var p = b.mesh.position, away = Math.atan2(p.x - px, p.z - pz), best = away, bs = -1e9, k, a, c1, c2, f, s, ready;
    navPlayerField(px, pz);
    ready = navFieldSerial === navSerial;              // no field yet: judge the headings on open ground and momentum alone
    for (k = 0; k < 12; k++) {
      a = away + k * 0.5236; c1 = navIdx(p.x + Math.sin(a) * 1.6, p.z + Math.cos(a) * 1.6);
      if (navCell[c1] === 2) continue;
      c2 = navIdx(p.x + Math.sin(a) * 3.2, p.z + Math.cos(a) * 3.2);
      f = !ready ? 0 : navCell[c2] !== 2 && navField[c2] !== NAV_INF ? navField[c2] : navField[c1] !== NAV_INF ? navField[c1] - 8 : 0;
      s = f / 5 + 2 * Math.cos(a - away) + 1.2 * Math.cos(a - b.head);
      if (s > bs) { bs = s; best = a; }
    }
    return best;
  }
  function navOpenYaw(x, z) {                          // a random heading with some room in front of it
    var k, a = 0;
    for (k = 0; k < 8; k++) {
      a = rnd() * 6.283;
      if (navCell[navIdx(x + Math.sin(a) * 1.4, z + Math.cos(a) * 1.4)] !== 2 && navCell[navIdx(x + Math.sin(a) * 2.8, z + Math.cos(a) * 2.8)] !== 2) break;
    }
    return a;
  }
  function navReviewer(b, i, h) {
    if (SNAKE) return navSnake(b, i, h);               // SNAKE MODE: patrols and cones of vision (below); everything from here on is untouched
    var m = b.mesh, p = m.position, px = player.position.x, pz = player.position.z;
    var dx = px - p.x, dz = pz - p.z, d = Math.hypot(dx, dz), range = (14 + 10 * dread) * (MQ ? 1.3 : 1);
    var speed = 0, want = b.head, face = b.head, raw = false, turn = MQ ? 11 : 9, cap, k, o, rx, rz, rl, q, f, sx = 0, sz = 0, vx, vz, ox = p.x, oz = p.z;
    if (b.flee > 0) b.flee -= h; if (b.cool > 0) b.cool -= h;
    if (b.careful > 0) b.careful -= h; if (b.probe > 0) b.probe -= h;
    b.plan -= h;
    var think = b.plan <= 0 && navBudget > 0, fleeing = b.flee > 0, chasing = !fleeing && !dialogOpen && graceT <= 0 && d < range + (b.chase ? (MQ ? 8 : 4) : 0);   // once on the scent they give up a little later than they notice
    b.chase = chasing;
    // standing inside something solid (a bad desk, or the world changed underfoot): walk out to the nearest open cell
    if (think && b.esc <= 0 && navCell[navIdx(p.x, p.z)] !== 0 && collide(p.x, p.z, 0.45) && navNearest(p.x, p.z, false)) { b.esc = 1.5; b.ex = navWx; b.ez = navWz; }

    if (b.esc > 0) {
      b.esc -= h; rl = Math.hypot(b.ex - p.x, b.ez - p.z); speed = 5; b.mode = 0;
      if (rl < 0.15) { b.esc = 0; speed = 0; }
      else { want = Math.atan2(b.ex - p.x, b.ez - p.z); b.head = want; raw = collide(p.x, p.z, 0.45); if (think) b.plan = 0.2; }
    } else if (fleeing) {
      speed = 7; turn = 14;
      if (think) { navBudget--; b.mode = 4; b.plan = 0.2; b.fleeA = navFleeYaw(b, px, pz); }
      else if (b.mode !== 4) { b.mode = 4; b.plan = 0; b.fleeA = Math.atan2(p.x - px, p.z - pz); }   // no thinking time this step: straight away from him, and ask the map on the next one
      want = b.fleeA;
    } else if (chasing) {
      // loop 1: 4.6-5.4 rising to 6.9-8.1 at full dread. MASTER QUEST: 5.75-6.75 rising to 7.5-8.5, never past MQ_TOP
      speed = d < 1.2 ? 0 : MQ ? Math.min(MQ_TOP, (4.6 + (i % 3) * 0.4) * 1.25 * (1 + 0.3 * dread)) : (4.6 + (i % 3) * 0.4) * (1 + 0.5 * dread);
      if (d < 1.7 && b.cool <= 0 && restT <= 0 && pstate.y < 1.2) caught(b);
      if (think) { navBudget--; navPlan(b, i, px, pz, d); } else if (b.mode < 1 || b.mode > 3) { b.mode = 2; b.plan = 0; }   // no thinking time left this frame: go straight for now
      if (b.mode === 1) { navSlotPoint(b, px, pz, d); want = Math.atan2(navWx - p.x, navWz - p.z); }
      else if (b.mode === 2) want = Math.atan2(dx, dz);
      else { want = Math.atan2(b.wx - p.x, b.wz - p.z); if (Math.hypot(b.wx - p.x, b.wz - p.z) < 0.45) b.plan = 0; }
      if (speed === 0) face = Math.atan2(dx, dz);
    } else {
      speed = 1.8; b.wander -= h; if (think && b.plan < 0) b.plan = 0.25;
      rl = Math.hypot(b.home.x - p.x, b.home.z - p.z);
      if (b.goHome ? rl < 10 : rl > 16) { b.goHome = !b.goHome; b.plan = 0; think = navBudget > 0; }
      if (b.goHome) {                                  // strayed: walk home by the map rather than into the back of the Library
        if (think) {
          navBudget--; b.mode = 5; b.plan = 0.4; b.wx = b.home.x; b.wz = b.home.z;
          if (!navLos(p.x, p.z, b.wx, b.wz)) {
            if (navHomeField(b)) { if (navDescend(p.x, p.z, b.homeField, b.careful > 0 ? 1 : 10)) { b.wx = navWx; b.wz = navWz; } }
            else b.plan = 0.15;                        // his field is still flooding: head for the desk and ask again shortly
          }
        } else if (b.mode !== 5) { b.mode = 5; b.plan = 0; b.wx = b.home.x; b.wz = b.home.z; }
        want = Math.atan2(b.wx - p.x, b.wz - p.z); if (Math.hypot(b.wx - p.x, b.wz - p.z) < 0.45) b.plan = 0;
      } else {
        if (b.mode !== 6) { b.mode = 6; b.yaw = b.head; }
        if (b.wander <= 0) { b.wander = 2 + rnd() * 3; b.yaw = navOpenYaw(p.x, p.z); }
        else if (b.probe <= 0 && navCell[navIdx(p.x + Math.sin(b.yaw) * 1.4, p.z + Math.cos(b.yaw) * 1.4)] === 2) { b.probe = 0.6; b.yaw = navOpenYaw(p.x, p.z); }   // wall ahead: turn before walking into it
        want = b.yaw;
      }
    }

    cap = speed > 0 ? speed : chasing ? 2 : 0;         // standing next to him they may still shuffle apart
    if (cap > 0) {
      if (raw) { q = Math.min(rl, speed * h) / rl; p.x += (b.ex - p.x) * q; p.z += (b.ez - p.z) * q; }
      else {
        for (k = 0; k < BADDIES.length; k++) {         // separation: lean away from colleagues, never stack
          o = BADDIES[k]; if (o === b) continue;
          rx = p.x - o.mesh.position.x; rz = p.z - o.mesh.position.z; rl = Math.hypot(rx, rz);
          if (rl < 1.6) { if (rl < 0.01) { rx = i > k ? 1 : -1; rz = 0.3; rl = 1.044; } q = (1.6 - rl) / (1.6 * rl); sx += rx * q; sz += rz * q; }
        }
        f = navTurn(want, b.head); q = turn * h; b.head += f > q ? q : f < -q ? -q : f;
        f = Math.abs(navTurn(want, b.head)); f = f > 1 ? 0.45 : f > 0.5 ? 1 - (f - 0.5) * 1.1 : 1;      // brake into a sharp turn rather than orbit the waypoint
        vx = Math.sin(b.head) * speed * f + sx * 7; vz = Math.cos(b.head) * speed * f + sz * 7; q = Math.hypot(vx, vz);
        if (q > cap) { vx *= cap / q; vz *= cap / q; q = cap; }                                          // never faster than the rules allow
        if (q > 0.01 && !navStep(b, Math.atan2(vx, vz), q * h) && b.plan > 0.05) b.plan = 0.05;         // walked into something: think again, soon
      }
      q = Math.hypot(p.x - ox, p.z - oz); b.moved += q; b.walkT += q * 1.6;
    }
    if (speed > 0) face = b.head;
    m.rotation.y += navTurn(face, m.rotation.y) * Math.min(1, h * 10);

    // stuck detector: wants to move, has not covered 0.3 units in a second -> go by the map; twice running -> shuffle to open ground
    if (speed > 0 && !(chasing && d < 2.5)) {
      b.stuckT += h;
      if (b.stuckT >= 1) {
        if (Math.hypot(p.x - b.sx, p.z - b.sz) < 0.3) {
          b.stuckN++; b.side = -b.side; b.plan = 0; b.careful = 2.5; b.wander = 0;
          if (b.stuckN > 1 && b.esc <= 0 && navNearest(p.x, p.z, true)) { b.esc = 1.2; b.ex = navWx; b.ez = navWz; }
        } else b.stuckN = 0;
        b.stuckT = 0; b.sx = p.x; b.sz = p.z;
      }
    } else { b.stuckT = 0; b.stuckN = 0; b.sx = p.x; b.sz = p.z; }
  }
  function updateBaddies(dt) {
    if (!(dt > 0)) return;
    if (navBuiltFor !== colliders.length) navBuild();   // lazily: nobody is walking anywhere on a frame that lasts no time, and a visitor who never starts the game never pays for a map
    var px = player.position.x, pz = player.position.z, n, s, k, b, m, v;
    navT += dt;
    // where he is heading, for cutting him off (teleports and knockbacks are not running)
    v = Math.hypot(px - navLastPx, pz - navLastPz) / dt; k = Math.min(1, dt * 6);
    if (v < 12) { navPvx += ((px - navLastPx) / dt - navPvx) * k; navPvz += ((pz - navLastPz) / dt - navPvz) * k; } else { navPvx = 0; navPvz = 0; }
    navLastPx = px; navLastPz = pz;
    if (navT - navSlotAt >= NAV_EVERY) { navSlotAt = navT; navSlots(px, pz); }
    if (navJob) navJobRun(Math.max(3500, dt * 210000));   // ~0.2 ms of flood a frame, whoever it belongs to: done within four
    n = Math.max(1, Math.min(30, Math.ceil(dt * 18))); navBudget = 2 * n;                     // at most two reviewers re-plan per step: no thundering herd   // big frames (timescale, tab switches) are sub-stepped: under half a unit a step, nothing tunnels
    // THE WARTHOG: a reviewer under the chassis at speed is launched (warthog.js tumbles him), counted as a rebuttal, and
    // lies flat for b.ko seconds before he gets up and flees as after any rebuttal. Nothing else about them changes.
    if (W && driving && Math.abs(W.speed) > 4) for (k = 0; k < BADDIES.length; k++) { b = BADDIES[k]; if (!(b.ko > 0) && b.mesh.visible && W.inside(b.mesh.position.x, b.mesh.position.z, 0.3)) runOver(b); }
    for (k = 0; k < BADDIES.length; k++) {
      b = BADDIES[k]; m = b.mesh;
      if (hween && !endgame && !(b.ko > 0) && !(b.flee > 0) && !m.visible) m.visible = true;   // Halloween safety net: a trapped reviewer always comes back
      if (b.ko > 0) {
        b.ko -= dt;
        if (b.ko <= 0) { b.ko = 0; if (W) W.stand(m); b.flee = 7; b.cool = 2; b.mode = 0; b.plan = 0; b.stuckT = 0; b.stuckN = 0; }
        continue;
      }
      b.moved = 0;
      for (s = 0; s < n; s++) navReviewer(b, k, dt / n);
      v = b.moved / dt;                                  // animate what the legs actually did, so a blocked reviewer does not moonwalk
      pose(m, { walk: b.walkT, speed: v / 7 });
      m.position.y = v > 0.35 ? Math.abs(Math.sin(b.walkT)) * 0.06 : 0;
    }
    if (SNAKE) snakeFrame(dt);
  }
  /* ------------------------------------------------------------ SNAKE MODE (SNAKE: the Solid Snake skin, ten clears)
     Metal Gear Solid in the town. The reviewers walk fixed routes (SN_ROUTES) with the nav machinery above and look
     down a cone of vision, 80 degrees wide and 12-14 units long (a little more with dread), that buildings, trees and
     lamps block (navLos); the cone is drawn on the ground in the suit red so the mechanic can be read. In the cone with
     a clear line and not under his box: "!", the alert sting, the chase exactly as before, and colleagues within ten
     units join without a sting (they heard). Out of sight for four seconds: "?", the lost cue, a walk to where he was
     last seen, a look round, back to the nearest point of the route. Under the box he is furniture: nobody can see him,
     though a reviewer who stands facing the box for three seconds gets curious ("?") and comes over for a look, and
     never catches him there. A reviewer within 3.2 units of the box as it drops still finishes his catch (the box is no
     escape from a catch in progress). Dread, the speeds, the grace period, CAUGHT_REST and fleeing are the old rules.
     b.sn: 0 patrol, 1 alerted (chasing), 2 lost him (walking to the last seen point), 3 looking round, 4 curious (box). */
  function snakeTex(ch) {
    if (snTex[ch]) return snTex[ch];
    var c = document.createElement('canvas'); c.width = 96; c.height = 96;
    var x = c.getContext('2d'); x.font = 'bold 76px "Press Start 2P", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#1a1d26'; [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, 4], [-4, 4], [4, -4]].forEach(function (o) { x.fillText(ch, 48 + o[0], 54 + o[1]); });
    x.fillStyle = ch === '!' ? '#ff2a2a' : '#ffe27a'; x.fillText(ch, 48, 54);
    var tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter;
    snTex[ch] = tex; return tex;
  }
  function snakeRig(b, i) {
    var R = SN_ROUTES[i % SN_ROUTES.length], k;
    b.route = []; for (k = 0; k < R.length; k++) b.route.push({ x: mx(R[k][0]), z: R[k][1], pause: !!R[k][2] });
    b.sn = 0; b.wi = 0; b.pause = 0; b.look = b.yaw; b.see = i * 0.02; b.lostT = 0; b.lsx = b.x; b.lsz = b.z; b.sus = 0; b.susCool = 0;
    b.gx = 1e9; b.gz = 1e9; b.gt = 0; b.boxCatch = false; b.markT = 9; b.range = 13; b.routeSerial = -1;
    var cone = new THREE.Group();
    var fan = new THREE.Mesh(new THREE.CircleGeometry(1, 14, -Math.PI / 2 - SN_HALF, SN_HALF * 2), new THREE.MeshBasicMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    fan.rotation.x = -Math.PI / 2; fan.position.y = 0.07; cone.add(fan);            // the arc is centred on +z, where yaw 0 walks
    cone.position.set(b.x, 0, b.z); cone.scale.set(b.range, 1, b.range); scene.add(cone); b.cone = cone; b.fan = fan;
    var mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: true, fog: false }));   // unfogged: a red that reads at any dread; the map comes with the first mark
    mark.scale.set(0.9, 0.9, 1); mark.position.y = 4.1; mark.visible = false; b.mesh.add(mark); b.mark = mark; b.markCh = '';
  }
  function snakeMark(b, ch) { b.markCh = ch; b.mark.material.map = snakeTex(ch); b.mark.material.needsUpdate = true; b.markT = 0; }
  function snakeRefont() {                           // the font arrived: throw the cached glyphs away and redraw any mark that is up
    var k, b; for (k in snTex) if (snTex.hasOwnProperty(k)) snTex[k].dispose(); snTex = {};
    for (k = 0; k < BADDIES.length; k++) { b = BADDIES[k]; if (b.mark && b.markCh) { b.mark.material.map = snakeTex(b.markCh); b.mark.material.needsUpdate = true; } }
  }
  function snakeSees(b, px, pz, d) {                   // inside the cone, with a clear line to him
    var p = b.mesh.position;
    if (d > b.range) return false;
    if (d > 0.3 && Math.abs(navTurn(Math.atan2(px - p.x, pz - p.z), b.look)) > SN_HALF) return false;
    return eyeLos(p.x, p.z, px, pz);
  }
  function eyeLos(ax, az, bx, bz) {                   // navLos for the eyes: a frozen lake (Christmas) is nothing to see over
    if (!fest) return navLos(ax, az, bx, bz);
    var dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.5), i, x, z;
    for (i = 1; i <= n; i++) { x = ax + dx * i / n; z = az + dz * i / n; if (navCell[navIdx(x, z)] !== 0 && footing(x, z, NAV_R)) return false; }
    return true;
  }
  function snakeAlert(b, px, pz, heard) {
    b.sn = 1; b.lostT = 0; b.lsx = px; b.lsz = pz; b.sus = 0; b.plan = 0; b.pause = 0; snakeMark(b, '!');
    if (!heard) sfx('alert', sfxAt(b.mesh.position));
  }
  function snakeLost(b, ch, gx, gz, sn) { b.sn = sn; b.gt = 0; b.plan = 0; b.lsx = gx; b.lsz = gz; b.wx = gx; b.wz = gz; snakeMark(b, ch); sfx('lost', sfxAt(b.mesh.position)); }
  function snakeNearest(b) {
    var p = b.mesh.position, k, d, best = 0, bd = 1e9;
    for (k = 0; k < b.route.length; k++) { d = Math.hypot(b.route[k].x - p.x, b.route[k].z - p.z); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  // a reviewer's own field flooded from any point (his home field's buffer; one flood at a time, queued like the walk home)
  function navGoalField(b, gx, gz) {
    if (b.homeSerial === navSerial && b.gx === gx && b.gz === gz) return true;
    if (!navJob) { navFloodSeed(b.homeField, gx, gz); b.gx = gx; b.gz = gz; b.homeSerial = -1; navJob = 2; navJobB = b; }
    return false;
  }
  // -> the heading to a goal: straight if he can see it, else downhill on his field (string-pulled), else straight and slide
  function snakeGoal(b, gx, gz, think) {
    var p = b.mesh.position;
    if (think) {
      navBudget--; b.plan = 0.25;
      if (navLos(p.x, p.z, gx, gz)) { b.wx = gx; b.wz = gz; }
      else if (navGoalField(b, gx, gz)) { if (navDescend(p.x, p.z, b.homeField, b.careful > 0 ? 1 : 10)) { b.wx = navWx; b.wz = navWz; } else { b.wx = gx; b.wz = gz; } }
      else { b.wx = gx; b.wz = gz; b.plan = 0.15; }
    }
    if (Math.hypot(b.wx - p.x, b.wz - p.z) < 0.45) b.plan = 0;
    return Math.atan2(b.wx - p.x, b.wz - p.z);
  }
  function navSnake(b, i, h) {
    var m = b.mesh, p = m.position, px = player.position.x, pz = player.position.z;
    var dx = px - p.x, dz = pz - p.z, d = Math.hypot(dx, dz), wp;
    var speed = 0, want = b.head, face = b.head, raw = false, turn = MQ ? 11 : 9, cap, k, o, rx, rz, rl, q, f, sx = 0, sz = 0, vx, vz, ox = p.x, oz = p.z, sweep = 0, seen, tx, tz, td;
    if (b.flee > 0) { b.flee -= h; if (b.flee <= 0 && b.sn === 1) { b.sn = 0; b.wi = snakeNearest(b); } }   // rebutted and run: back to the route
    if (b.cool > 0) b.cool -= h; if (b.careful > 0) b.careful -= h; if (b.probe > 0) b.probe -= h; if (b.susCool > 0) b.susCool -= h;
    b.plan -= h; b.markT += h;
    var think = b.plan <= 0 && navBudget > 0, fleeing = b.flee > 0, busy = dialogOpen || graceT > 0;
    if (b.routeSerial !== navSerial) {                 // a route point inside a tree is no corner at all: the nearest open cell (the map is built by now)
      b.routeSerial = navSerial;
      for (k = 0; k < b.route.length; k++) { wp = b.route[k]; if (collide(wp.x, wp.z, 0.6) && navNearest(wp.x, wp.z, true)) { wp.x = navWx; wp.z = navWz; } }
    }
    // the eyes, every SN_LOOK seconds (the clock only runs while he is free, so the reviewers' ticks keep their stagger after a
    // dialogue). Under the box he is furniture.
    if (!fleeing && !busy) b.see -= h;
    if (b.see <= 0 && !fleeing && !busy) {
      b.see += SN_LOOK;
      seen = !snBoxed && snakeSees(b, px, pz, d);
      if (seen) {
        b.lsx = px; b.lsz = pz; b.lostT = 0;
        if (b.sn !== 1) {
          snakeAlert(b, px, pz, false);
          for (k = 0; k < BADDIES.length; k++) { o = BADDIES[k]; if (o !== b && o.sn !== 1 && o.flee <= 0 && Math.hypot(o.mesh.position.x - p.x, o.mesh.position.z - p.z) < SN_HEAR) snakeAlert(o, px, pz, true); }
        }
      } else if (b.sn === 1) {
        b.lostT += SN_LOOK;
        if (b.lostT >= SN_LOST) snakeLost(b, '?', b.lsx, b.lsz, 2);
      } else if (b.sn === 0 && snBoxed && b.susCool <= 0 && d < SN_SUSD && Math.abs(navTurn(Math.atan2(dx, dz), b.look)) < 0.35 && eyeLos(p.x, p.z, px, pz)) {
        b.sus += SN_LOOK;                              // a box in the middle of his view that was not there before
        if (b.sus >= SN_SUS) { b.sus = 0; b.susCool = 12; snakeLost(b, '?', px, pz, 4); }
      } else if (b.sus > 0) b.sus = Math.max(0, b.sus - SN_LOOK);
    }
    var chasing = !fleeing && !busy && b.sn === 1;
    b.chase = chasing;
    // standing inside something solid (a bad desk, or the world changed underfoot): walk out to the nearest open cell
    if (think && b.esc <= 0 && navCell[navIdx(p.x, p.z)] !== 0 && collide(p.x, p.z, 0.45) && navNearest(p.x, p.z, false)) { b.esc = 1.5; b.ex = navWx; b.ez = navWz; }

    if (b.esc > 0) {
      b.esc -= h; rl = Math.hypot(b.ex - p.x, b.ez - p.z); speed = 5; b.mode = 0;
      if (rl < 0.15) { b.esc = 0; speed = 0; }
      else { want = Math.atan2(b.ex - p.x, b.ez - p.z); b.head = want; raw = collide(p.x, p.z, 0.45); if (think) b.plan = 0.2; }
    } else if (fleeing) {
      speed = 7; turn = 14;
      if (think) { navBudget--; b.mode = 4; b.plan = 0.2; b.fleeA = navFleeYaw(b, px, pz); }
      else if (b.mode !== 4) { b.mode = 4; b.plan = 0; b.fleeA = Math.atan2(p.x - px, p.z - pz); }
      want = b.fleeA;
    } else if (chasing) {                              // the chase as before (navReviewer), bar the box rule on the catch and the
      // target: out of sight (lostT running) he runs to where he last saw him, not to the man himself, so a corner shakes him
      if (b.lostT > 0) { tx = b.lsx; tz = b.lsz; td = Math.hypot(tx - p.x, tz - p.z); } else { tx = px; tz = pz; td = d; }
      speed = td < 1.2 ? 0 : MQ ? Math.min(MQ_TOP, (4.6 + (i % 3) * 0.4) * 1.25 * (1 + 0.3 * dread)) : (4.6 + (i % 3) * 0.4) * (1 + 0.5 * dread);
      if (d < 1.7 && b.cool <= 0 && restT <= 0 && pstate.y < 1.2 && (!snBoxed || b.boxCatch)) caught(b);
      if (think) { navBudget--; navPlan(b, i, tx, tz, td); } else if (b.mode < 1 || b.mode > 3) { b.mode = 2; b.plan = 0; }
      if (b.mode === 1) { navSlotPoint(b, tx, tz, td); want = Math.atan2(navWx - p.x, navWz - p.z); }
      else if (b.mode === 2) want = Math.atan2(tx - p.x, tz - p.z);
      else { want = Math.atan2(b.wx - p.x, b.wz - p.z); if (Math.hypot(b.wx - p.x, b.wz - p.z) < 0.45) b.plan = 0; }
      if (speed === 0) face = Math.atan2(tx - p.x, tz - p.z);
    } else if (busy && b.sn === 1) {                   // the REVISIONS dialogue, or the grace: an alerted reviewer stands and watches
      speed = 0; face = Math.atan2(dx, dz); b.mode = 0;
    } else if (b.sn === 2 || b.sn === 4) {             // to where he was last seen (2), or over to the box (4)
      b.gt += h; b.mode = 7; rl = Math.hypot(b.lsx - p.x, b.lsz - p.z);
      if (rl < (b.sn === 4 ? 1.6 : 1.0) || b.gt > 8) { b.sn = 3; b.pause = 2.6; b.plan = 0; }
      else { speed = b.sn === 4 ? 2.2 : 3.6; want = snakeGoal(b, b.lsx, b.lsz, think); }
    } else if (b.sn === 3) {                           // a look round, then back to the route at its nearest point
      b.pause -= h; sweep = Math.sin(b.pause * 2.4) * 0.9; b.mode = 0;
      if (b.pause <= 0) { b.sn = 0; b.wi = snakeNearest(b); b.plan = 0; }
    } else {                                           // the patrol
      wp = b.route[b.wi]; b.mode = 7;
      if (b.pause > 0) { b.pause -= h; sweep = Math.sin(b.pause * 2.4) * 0.9; if (b.pause <= 0) { b.wi = (b.wi + 1) % b.route.length; b.plan = 0; } }
      else if (Math.hypot(wp.x - p.x, wp.z - p.z) < 0.7) { if (wp.pause) b.pause = 2.2 + (i % 3) * 0.4; else b.wi = (b.wi + 1) % b.route.length; b.plan = 0; }
      else { speed = SN_PACE; want = snakeGoal(b, wp.x, wp.z, think); }
    }

    cap = speed > 0 ? speed : chasing ? 2 : 0;         // standing next to him they may still shuffle apart
    if (cap > 0) {
      if (raw) { q = Math.min(rl, speed * h) / rl; p.x += (b.ex - p.x) * q; p.z += (b.ez - p.z) * q; }
      else {
        for (k = 0; k < BADDIES.length; k++) {         // separation: lean away from colleagues, never stack
          o = BADDIES[k]; if (o === b) continue;
          rx = p.x - o.mesh.position.x; rz = p.z - o.mesh.position.z; rl = Math.hypot(rx, rz);
          if (rl < 1.6) { if (rl < 0.01) { rx = i > k ? 1 : -1; rz = 0.3; rl = 1.044; } q = (1.6 - rl) / (1.6 * rl); sx += rx * q; sz += rz * q; }
        }
        f = navTurn(want, b.head); q = turn * h; b.head += f > q ? q : f < -q ? -q : f;
        f = Math.abs(navTurn(want, b.head)); f = f > 1 ? 0.45 : f > 0.5 ? 1 - (f - 0.5) * 1.1 : 1;
        vx = Math.sin(b.head) * speed * f + sx * 7; vz = Math.cos(b.head) * speed * f + sz * 7; q = Math.hypot(vx, vz);
        if (q > cap) { vx *= cap / q; vz *= cap / q; q = cap; }
        if (q > 0.01 && !navStep(b, Math.atan2(vx, vz), q * h) && b.plan > 0.05) b.plan = 0.05;
      }
      q = Math.hypot(p.x - ox, p.z - oz); b.moved += q; b.walkT += q * 1.6;
    }
    if (speed > 0) face = b.head; else if (sweep) face = b.head + sweep;   // standing at a corner he turns to look left and right
    m.rotation.y += navTurn(face, m.rotation.y) * Math.min(1, h * 10);
    b.look = m.rotation.y;                             // the cone follows his face, not his feet

    // stuck detector, as before: wants to move, has not covered 0.3 units in a second -> go by the map; twice running -> shuffle to open ground
    if (speed > 0 && !(chasing && d < 2.5)) {
      b.stuckT += h;
      if (b.stuckT >= 1) {
        if (Math.hypot(p.x - b.sx, p.z - b.sz) < 0.3) {
          b.stuckN++; b.side = -b.side; b.plan = 0; b.careful = 2.5;
          if (b.stuckN > 1 && b.esc <= 0 && navNearest(p.x, p.z, true)) { b.esc = 1.2; b.ex = navWx; b.ez = navWz; }
        } else b.stuckN = 0;
        b.stuckT = 0; b.sx = p.x; b.sz = p.z;
      }
    } else { b.stuckT = 0; b.stuckN = 0; b.sx = p.x; b.sz = p.z; }
  }
  // once a frame, after the reviewers have moved: the box (and who was close enough as it dropped), the cones, the marks
  function snakeFrame(dt) {
    var k, b, p, d, u, s;
    snBoxedWas = snBoxed; snBoxed = false; if (hats) try { snBoxed = !!hats.boxed(); } catch (e) { snBoxed = false; }
    if (!snWarm) { snWarm = true; var kit = fpKit(); if (kit && kit.warm) try { kit.warm(['alert', 'lost']); } catch (e) {} }
    for (k = 0; k < BADDIES.length; k++) {
      b = BADDIES[k]; p = b.mesh.position; d = Math.hypot(player.position.x - p.x, player.position.z - p.z);
      if (snBoxed && !snBoxedWas) b.boxCatch = b.sn === 1 && d < 3.2; else if (!snBoxed) b.boxCatch = false;
      b.range = (12.5 + 2.5 * dread) * (MQ ? 1.1 : 1);
      b.cone.visible = b.mesh.visible; b.cone.position.set(p.x, 0, p.z); b.cone.rotation.y = b.look; b.cone.scale.set(b.range, 1, b.range);
      b.fan.material.opacity = b.sn === 1 ? 0.38 : b.sn === 0 ? 0.22 + 0.12 * dread : 0.3;   // the patrol fan lifts with dread: on the red-lit ground 0.22 was lost
      if (b.markT < 1.5) {                             // the "!" / "?": pops in large, settles, one small hop
        u = Math.min(1, b.markT * 5); s = 0.9 * (1.35 - 0.35 * u);
        b.mark.visible = b.mesh.visible; b.mark.scale.set(s, s, 1); b.mark.position.y = 4.1 + Math.max(0, Math.sin(Math.min(b.markT * 7, Math.PI))) * 0.45;
      } else b.mark.visible = false;
    }
  }
  // showToast(msg, secs, then): then = [msg, secs] follows when this one runs out, unless another toast replaces it first
  var toastNext = null;
  function showToast(msg, secs, then) { if (MQ) mqFit(); toast.textContent = msg; toast.hidden = false; toastT = secs || 2.6; toastNext = then || null; if (ny) nyCue('toast'); }
  /* ------------------------------------------------------------ physics */
  function collide(x, z, r, car) {   // car: the Warthog asking (it drives over the water colliders)
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (car && c.water) continue;
      if (c.r !== undefined) { if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true; }
      else if (c.yaw) { var dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), cs = Math.cos(c.yaw); if (Math.abs(dx * cs - dz * s) < c.hw + r && Math.abs(dx * s + dz * cs) < c.hd + r) return true; }
      else if (Math.abs(x - c.x) < c.hw + r && Math.abs(z - c.z) < c.hd + r) return true;
    }
    return Math.abs(x) > WORLD + 4 || Math.abs(z) > WORLD + 4;
  }

  // collide() for a shot at something in the air (boss.flies): it goes over whatever is lower than it. A building is its walls
  // (c.h) and its pyramid roof; anything round without a height of its own is a tree, a lamp or a colleague.
  function solid(x, y, z) {
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (c.r !== undefined) { if (!c.water && y < (c.h || (c.r < 0.3 ? 3.4 : c.r < 1.2 ? 4.5 : 2.6)) && Math.hypot(x - c.x, z - c.z) < c.r + 0.05) return true; continue; }
      var dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw || 0), k = Math.cos(c.yaw || 0), u = Math.max(Math.abs(dx * k - dz * s) / c.hw, Math.abs(dx * s + dz * k) / c.hd);
      if (u < 1 && y < (c.h || 6) * (1 + 0.45 * (1 - u))) return true;
    }
    return Math.abs(x) > WORLD + 40 || Math.abs(z) > WORLD + 40;
  }

  function skyLift() { var k = Math.min(1, camDist / 14); return fest ? fest.lift(camPitch) * k * k : ny ? ny.lift(camPitch) * k * k : 0; }    // New Year's Eve: the view tips up to where the fireworks are, unless he has dragged it down
  // the man's own collide(): at Christmas the lake is frozen and he may walk out on it
  function footing(x, z, r) { return collide(x, z, r, !!(fest && fest.frozen())); }

  var tmp = new THREE.Vector3(), tmpC = new THREE.Color();
  function applyDread(t) {
    var d = dread, e = d;
    scene.background.lerpColors(DAY.sky, DUSK.sky, e); scene.fog.color.copy(scene.background);
    scene.fog.near = 55 - 35 * e; scene.fog.far = 120 - 70 * e;
    hemi.color.lerpColors(DAY.hemiSky, DUSK.hemiSky, e); hemi.groundColor.lerpColors(DAY.hemiGround, DUSK.hemiGround, e); hemi.intensity = 0.85 - 0.5 * e;
    sun.color.lerpColors(DAY.sun, DUSK.sun, e); sun.intensity = 1.1 - 0.45 * e;
    fading.forEach(function (f) { f.mat.color.lerpColors(f.from, f.to, e); });
    lampMat.emissive.lerpColors(lampEm0, lampEm1, e); lampMat.emissiveIntensity = 0.8 + e * (0.6 + Math.sin(t * 9) * 0.3);
    var flicker = e > 0.3 && Math.sin(t * 23 + Math.sin(t * 7) * 5) > 0.75 ? 0.05 : 1;
    winMats.forEach(function (m, i) { m.emissiveIntensity = (0.5 + e * 0.8) * ((i % 3 === 0) ? flicker : 1); m.emissive.setHex(e > 0.6 ? 0xff5a2a : 0xffd77a); });
    cloudMat.opacity = 0.92 - 0.3 * e;
    markers.forEach(function (m) { m.material.emissiveIntensity = 0.5 + e * (0.5 + Math.sin(t * 12) * 0.5); });
  }
  function update(dt) {
    if (MQ && !(mqTick++ & 7)) mqFit();
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) { if (toastNext && hudOn && !over) showToast(toastNext[0], toastNext[1]); else { toast.hidden = true; toastNext = null; } } }
    if (graceT > 0 && running) graceT -= dt;
    if (restT > 0 && !dialogOpen) restT -= dt;          // the rest after a catch starts when its demand is closed
    var t = clock.elapsedTime;
    if (running && dt > 0) {
      dread = Math.min(1, dread + dt / (endgame ? 4 : DREAD_TIME)); if (window.Riff) Riff.setDread(dread); if (!envLocked && !(ny && ny.fight)) applyDread(t);   // New Year's own fight has its own night (newyear/night.js)
      if (!surged && dread >= SURGE_AT) { surged = true; if (window.Riff) Riff.takeover(true); }
    }
    if (hurtCool > 0) hurtCool -= dt;
    if (over) {
      overT += dt;   // slow tilt to the ground, GTA style
      fpPitch = Math.max(-1.1, fpPitch - dt * 0.5); camera.position.y = Math.max(0.6, camera.position.y - dt * 0.9);
      camera.lookAt(camera.position.x - Math.sin(camYaw) * 3, camera.position.y - 1.5, camera.position.z - Math.cos(camYaw) * 3);
      camera.rotation.z += dt * 0.15;
      return;
    }
    // the boss module runs inside our clock; while it is `cinematic` it owns the camera and we stand still
    var bossOn = endgame && boss && boss.active, cine = false;
    if (bossOn) { try { boss.update(dt, t); } catch (err) { console.error(err); } if (boss.failed) bossFit(); cine = !!boss.cinematic; }
    if (fp) {
      if (!cine && fpBlend < 1) {                                                          // the swoop: never behind the dossier card
        if (fpCue === 1) { fpCue = 2; sfx('reload', { delay: FP_READY }); }
        fpBlend = Math.min(1, fpBlend + dt / 1.2); if (fpBlend >= 1) fpLanded();
      }
      updateShots(dt); player.visible = driving && !cine; weapon.visible = fpBlend >= 1 && !cine && hudOn && !driving; if (fireHeld && !cine) fire(); if (knife) knifeFrame(dt, cine);
    }
    markers.forEach(function (m, i) { m.rotation.y += dt * 2; m.position.y = 3.6 + Math.sin(t * 3 + i) * 0.25; });
    NPCS.forEach(function (n, i) { n.mesh.position.y = Math.abs(Math.sin(t * 4 + i)) * 0.12; });
    if (!endgame) updateBaddies(dt);
    if (cine) {
      clouds.forEach(function (c) { c.position.x += c.userData.v * dt; if (c.position.x > 110) c.position.x = -110; });
      prompt.hidden = true; pstate.speed = 0;
      return;
    }

    if (keys.rotl && !driving) camYaw += dt * 2; if (keys.rotr && !driving) camYaw -= dt * 2;

    if (W && !driving) W.update(dt, { hit: fp ? chainHit : null });   // tracers, spent links and a tumbling reviewer carry on without him
    var ix = 0, iz = 0;
    if (driving) driveFrame(dt, t);                    // the Warthog has him: it moves, he sits (below)
    else if (diveT >= 0) diveFrame(dt, t);             // the hop into the fountain
    else {
    if (!dialogOpen) {
      if (keys.up) iz -= 1; if (keys.down) iz += 1; if (keys.left) ix -= 1; if (keys.right) ix += 1;
    }
    var moving = ix !== 0 || iz !== 0, skating = false;
    if (fest && !endgame) { var kl = Math.hypot(ix, iz) || 1, ks = Math.sin(camYaw), kc = Math.cos(camYaw); skating = fest.skate(dt, { player: player, pstate: pstate, wx: (ix * kc + iz * ks) / kl, wz: (-ix * ks + iz * kc) / kl, collide: footing }); }   // on the ice (winter.js) he slides
    if (skating) { }
    else if (moving) {
      // camera-relative movement
      var len = Math.hypot(ix, iz); ix /= len; iz /= len;
      var s = Math.sin(camYaw), c = Math.cos(camYaw);
      var wx = ix * c + iz * s, wz = -ix * s + iz * c;
      var target = Math.atan2(wx, wz);
      var d = target - pstate.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      pstate.yaw += d * Math.min(1, dt * 14);
      pstate.speed = Math.min(9, pstate.speed + dt * 40);
      var step = pstate.speed * dt, nx = player.position.x + wx * step, nz = player.position.z + wz * step, slid = false, sa, sk, sx, sz;
      if (!footing(nx, nz, 0.5)) { player.position.x = nx; player.position.z = nz; slid = true; }
      else {
        // Blocked: slide. The buildings face the fountain, so most walls are diagonal and the old x-then-z split
        // stuck on them. Swing the heading away from the wall, nearest side first, and keep the tangent speed.
        for (sk = 1; sk <= 5 && !slid; sk++) for (sa = -1; sa <= 1 && !slid; sa += 2) {
          var ang = Math.atan2(wx, wz) + sa * sk * 0.2618, sp = step * Math.cos(sk * 0.2618);
          sx = player.position.x + Math.sin(ang) * sp; sz = player.position.z + Math.cos(ang) * sp;
          if (!footing(sx, sz, 0.5)) { player.position.x = sx; player.position.z = sz; slid = true; }
        }
      }
      if (!slid) {                                         // into a corner: the old axis split, which can still inch along one face
        if (!footing(nx, player.position.z, 0.5)) player.position.x = nx;
        if (!footing(player.position.x, nz, 0.5)) player.position.z = nz;
      }
    } else pstate.speed = Math.max(0, pstate.speed - dt * 50);
    player.rotation.y = pstate.yaw;

    // jump physics
    if (pstate.air) { pstate.vy -= 26 * dt; pstate.y += pstate.vy * dt; if (pstate.y <= 0) { pstate.y = 0; pstate.vy = 0; pstate.air = false; pstate.land = 0.18; jumpSfx(false); } }
    if (pstate.land > 0) pstate.land -= dt;
    if (pstate.speed > 0.5) pstate.walkT += dt * pstate.speed * 1.5;
    pose(player, { walk: pstate.walkT, speed: pstate.speed / 9, air: pstate.air, vy: pstate.vy, t: t });
    if (cap) capFlop(dt);
    if (hats) try { hats.update(dt, { speed: pstate.speed, air: pstate.air, vy: pstate.vy, yaw: pstate.yaw, moving: moving, t: t, box: running && !dialogOpen && !fp && !over && !endgame }); } catch (e) { hats = null; }
    player.position.y = pstate.air ? pstate.y : (pstate.speed > 0.5 ? Math.abs(Math.sin(pstate.walkT)) * 0.08 : 0);
    // landing squash
    if (fest) fest.skatePose(dt, { player: player, pstate: pstate, skating: skating });
    var sq = pstate.land > 0 ? Math.sin(pstate.land / 0.18 * Math.PI) * 0.18 : 0; player.scale.set(1 + sq, 1 - sq, 1 + sq);
    }
    // fountain drops (the dive throws them outward for a moment) + clouds
    if (splashT > 0) splashT -= dt;
    if (window.__fountain) window.__fountain.children.forEach(function (d) {
      var ang = d.userData.k / 14 * 6.283, ph;
      if (splashT > 0) { ph = 1 - splashT / 0.6; d.position.set(Math.cos(ang) * ph * 3.6, 0.7 + Math.sin(ph * 3.14) * 2.6 - ph * 0.5, Math.sin(ang) * ph * 3.6); return; }
      ph = (t * 1.6 + d.userData.k / 14) % 1; d.position.set(Math.cos(ang) * ph * 2.0, 2.3 + Math.sin(ph * 3.14) * 1.4 - ph * 1.2, Math.sin(ang) * ph * 2.0);
    });
    clouds.forEach(function (c) { c.position.x += c.userData.v * dt; if (c.position.x > 110) c.position.x = -110; });
    if (hween) try { hween.update(dt, { t: t, endgame: endgame }); } catch (e) {}
    if (fest) try { fest.update(dt, { baddies: BADDIES, npcs: NPCS, player: player, collide: collide, solid: solid, endgame: endgame, santa: !!(boss && boss.flies), onHit: snowHit, onNpc: snowNpc, run: Math.min(1, pstate.speed / 9), walk: pstate.walkT, air: pstate.air, driving: driving, car: driving && W ? { x: W.pos.x, z: W.pos.z, yaw: W.yaw } : null }); } catch (e) {}

    // camera. The swoop into first person (k 0 -> 1) leaves from the orbit view he last saw (swoopYaw, kept by enterFP)
    // and flies straight down that line of sight into his head - a line the player has just seen clear - turning from
    // looking at him to looking where he looks in its later part. He vanishes once the lens is within 2.2 units (closer,
    // his head or hair filled the view). The old swoop came straight in along the FINAL view instead, from an orbit he
    // had never seen: at a north-row door that was behind the building he had just read.
    var oy = fp ? swoopYaw : camYaw;
    var cx = player.position.x + Math.sin(oy) * Math.cos(camPitch) * camDist;
    var cz = player.position.z + Math.cos(oy) * Math.cos(camPitch) * camDist;
    var cy = 1.5 + Math.sin(camPitch) * camDist - camDip * 2.5;
    if (driving && W) {                                // the chase camera, or the view down the chain gun's barrels
      var wc = W.placeCamera(camera, dt, fp ? 'turret' : 'drive', camYaw, fpPitch); camYaw = wc.yaw; fpPitch = wc.pitch;
    } else if (!fp) {
      camera.position.lerp(tmp.set(cx, cy, cz), Math.min(1, dt * 6));
      camera.lookAt(player.position.x, 1.6 + hatLift + skyLift() + player.position.y * 0.5, player.position.z);
    } else {
      var k = fpBlend * fpBlend * (3 - 2 * fpBlend), dir = viewDir();
      var hx = player.position.x, hy = 2.25 + player.position.y, hz = player.position.z;
      camera.position.set(cx + (hx - cx) * k, cy + (hy - cy) * k, cz + (hz - cz) * k);
      if (fpBlend < 1) {
        var tt = Math.min(1, Math.max(0, (fpBlend - 0.35) / 0.65)), kt = tt * tt * (3 - 2 * tt);
        var ax = player.position.x - cx, ay = 1.6 - cy, az = player.position.z - cz, y0 = Math.atan2(-ax, -az), p0 = Math.asin(ay / (Math.hypot(ax, ay, az) || 1));
        var yv = y0 + navTurn(camYaw, y0) * kt, pv = p0 + (fpPitch - p0) * kt;
        camera.lookAt(camera.position.x - Math.sin(yv) * Math.cos(pv), camera.position.y + Math.sin(pv), camera.position.z - Math.cos(yv) * Math.cos(pv));
        player.visible = camera.position.distanceTo(tmp.set(hx, hy, hz)) > 2.2;
      } else camera.lookAt(hx + dir.x * 6, hy + dir.y * 6, hz + dir.z * 6);
      pstate.yaw = camYaw + Math.PI; player.rotation.y = pstate.yaw;
    }
    if (shakeT > 0) {
      shakeT -= dt; var sa = shakeAmp * Math.max(0, shakeT / shakeDur);
      camera.position.x += (Math.random() - 0.5) * sa; camera.position.y += (Math.random() - 0.5) * sa; camera.position.z += (Math.random() - 0.5) * sa;
      camera.rotation.z += (Math.random() - 0.5) * sa * 0.04;
    }

    // prompt: a target (sign, colleague, reviewer), else the Warthog, else the fountain's rim; none from the car or mid-hop
    var near = nearbyTarget(), ptxt = null, px2 = player.position.x, pz2 = player.position.z;   // nearbyTarget is null in the endgame and the car
    var ball = fest && running && !endgame && !driving && diveT < 0 && !(near && near.kind !== 'baddie') && !(SNAKE && snBoxed) ? fest.pick(BADDIES, player, pstate.yaw, 9, snowClear) : null;
    if (fest && near && near.kind === 'baddie') near = null;
    if (near) ptxt = near.kind === 'baddie' ? (hwTrap ? 'F: TRAP' : 'F: REBUT') : 'F: TALK';
    else if (ball && nearMan(ball, 5)) ptxt = 'F: SNOWBALL';
    else if (carNear()) { ptxt = fp ? (padShown() ? 'B: WARTHOG' : 'E: WARTHOG') : 'F: WARTHOG'; if (fp) { px2 = W.pos.x; pz2 = W.pos.z; } }
    else if (fountainNear()) ptxt = 'F: DIVE IN?';
    else if (ball) ptxt = 'F: SNOWBALL';
    prompt.hidden = !ptxt || dialogOpen || !hudOn;
    if (ptxt && !dialogOpen) {
      prompt.textContent = ptxt;
      tmp.set(px2, 3.4, pz2).project(camera);
      if (tmp.z > 1) prompt.hidden = true;             // behind the lens (the car behind him in the fight): the projection is a mirror, not a place
      else { prompt.style.left = (Math.max(6, Math.min(94, (tmp.x + 1) / 2 * 100))) + '%'; prompt.style.top = (Math.max(8, Math.min(90, (1 - tmp.y) / 2 * 100))) + '%'; }
    }
    sun.position.set(player.position.x + SUNAT[0], SUNAT[1], player.position.z + SUNAT[2]); sun.target.position.copy(player.position); sun.target.updateMatrixWorld();
    // the first-person camera swoops into his head from behind: the cap goes before the lens reaches it (asked of this frame's camera)
    if (cap) { cap.base.getWorldPosition(cap.at); cap.base.visible = camera.position.distanceTo(cap.at) > 1.9; }
    // behind the chain gun the driver sits under the lens: he (and his hats) go when it is within a few units of his head
    var hatD = camera.position.distanceTo(hatAt.set(player.position.x, player.position.y + 2.4, player.position.z)), showMan = hatD > 2.2;
    if (driving && fp && showMan && hatD < 6.5) {   // in the sights: his head within ~40 degrees of the gun's line (aiming over the cab)
      var vd = viewDir(); hatAt.sub(camera.position).normalize();
      showMan = hatAt.x * vd.x + hatAt.y * vd.y + hatAt.z * vd.z < 0.75;
    }
    if (driving && fp && player.visible) player.visible = showMan;
    if (hats) try { hats.setVisible(showMan); } catch (e) { hats = null; }
  }

  /* ------------------------------------------------------------ endgame: boss, then space */
  function safeSpot(x, z) {
    if (!collide(x, z, 0.6)) return { x: x, z: z };
    for (var r = 1; r < 30; r += 1) for (var a = 0; a < 12; a++) { var sx = x + Math.cos(a / 12 * 6.283) * r, sz = z + Math.sin(a / 12 * 6.283) * r; if (!collide(sx, sz, 0.6)) return { x: sx, z: sz }; }
    return { x: x, z: z };
  }
  function faceTo(x, y, z) {
    var dx = x - player.position.x, dy = y - (2.25 + player.position.y), dz = z - player.position.z;
    camYaw = Math.atan2(-dx, -dz); fpPitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz))));
  }
  function setHud(on) {
    hudOn = !!on; if (knife && !on) knife.setVisible(false);
    var hud = root.querySelector('.q-hud'); if (hud) hud.style.visibility = on ? '' : 'hidden';
    if (cross) cross.hidden = !on || !fp || fpBlend < 1; if (!on) { prompt.hidden = true; toast.hidden = true; if (!dialogOpen) dlg.hidden = true; }
  }
  function music(name) {
    var R = window.Riff; if (!R) return;
    try {
      if (name === 'silence') { R.stop(); return; }
      if (name === 'boss') { R.setDread(1); if (R.boss) R.boss(true); if (musicWanted && !R.playing) R.play('quest'); return; }
      if (name === 'quest' && LOOP === 2 && R.has && R.has('quest2')) name = 'quest2';          // the second loop has its own overworld score
      if ((fest || ny) && !musicWanted && R.cue && R.has && R.has(name)) R.cue(name);                    // Santa's track is not a boss layer: with the music off, remember it for when the pill is pressed
      if (name === 'space') { if (R.boss) R.boss(false); if (musicWanted) R.play('space'); return; }
      if (name === 'quest') { if (R.boss) R.boss(false); if (musicWanted) R.play('quest'); return; }
      if (name === 'cave') { if (R.boss) R.boss(false); if (musicWanted && R.play) R.play('cave'); return; }
      if (name === 'title') { if (R.boss) R.boss(false); if (musicWanted) { try { R.play('title'); } catch (e) { R.play('quest'); } } return; }
      if (R.has && R.has(name)) { if (R.boss) R.boss(false); if (musicWanted) R.play(name); return; }   // plug-in tracks from riff2.js: quest2, magician, space2, tlb
    } catch (e) { console.error(e); }
  }
  var api = {
    THREE: THREE, root: root, view: view, scene: scene, camera: camera, renderer: renderer,
    festive: !!fest, nye: !!(fest && fest.nye), newYear: !!(fest && fest.newYear),                                   // intro.js dresses the title screen by this
    WORLD: WORLD, EYE: 2.25, colliders: colliders, collide: collide, solid: solid, safeSpot: safeSpot,
    player: player, pstate: pstate,
    places: PLACES, fountain: fountain, npcs: NPCS,
    flat: flat, boxMan: boxMan, pose: pose, labelSprite: labelSprite,
    speak: speak, audio: audio,
    showToast: showToast, notice: notice,
    hurt: hurt, heal: function (n) { hits = Math.max(0, hits - (n || MAX_HITS)); drawHearts(); },
    hearts: function () { return MAX_HITS - hits; },
    teleport: function (x, z) { var p = safeSpot(x, z); player.position.set(p.x, 0, p.z); pstate.y = 0; pstate.vy = 0; pstate.air = false; pstate.speed = 0; },
    lookAt: faceTo, shake: function (amp, secs) { shakeAmp = amp; shakeT = shakeDur = secs || 0.5; },
    setHud: setHud, lockEnvironment: function (on) { envLocked = !!on; },
    // setWeapon({kind:'bfg'|'paper', rate, speed, gravity}). kind is applied first: 'bfg' stashes the ballistics
    // in force, 'paper' puts them back, and anything named in the same call then overrides.
    setWeapon: function (o) { o = o || {}; if (o.kind) setWeaponKind(o.kind); if (o.rate) fireRate = o.rate; if (o.speed) shotSpeed = o.speed; if (o.gravity !== undefined) shotGrav = o.gravity; },
    music: music, musicWanted: function () { return musicWanted; }, setMusicWanted: function (on) { musicWanted = !!on; if (!on && window.Riff) Riff.stop(); },
    stinger: function (name) { try { return !!(window.Riff && Riff.stinger && musicWanted && Riff.stinger(name)); } catch (e) { return false; } },   // true if it fired, so a caller can fall back
    isOver: function () { return over; },
    params: PARAMS,
    links: { publications: '/publications/', research: '/research/', code: '/code/', scholar: 'https://scholar.google.com/citations?user=-OiUY4kAAAAJ&hl=en', email: 'mailto:duncan.palmer@stats.ox.ac.uk' },
    onBossDefeated: function () { launchShmup(); },
    // the shooter's first ending offers the second loop: everything is re-earned, and the world remembers which loop it is on
    // (quest.clears, the count of honest loop-1 clears kept by shmup.js, survives both of these)
    // A level-select session never touches the saved run, so from one of those these two only reload: SECOND LOOP warps
    // to the Master Quest overworld (still a cheat run), PLAY AGAIN goes back to the saved game. 'Reset progress' is the wipe.
    startLoop2: function () {
      if (CHEAT) { if (ssSet('quest.warp', JSON.stringify({ loop: 2, level: 'town' }))) ssSet('quest.cheat', '1'); location.hash = '#play'; location.reload(); return; }
      ssSet('quest.warp', null); ssSet('quest.cheat', null); try { localStorage.setItem('quest.loop', '2'); localStorage.removeItem('quest.found'); localStorage.removeItem('quest.cave'); } catch (e) {} location.hash = '#play'; location.reload();
    },
    restart: function () { if (CHEAT) { ssSet('quest.warp', null); ssSet('quest.cheat', null); location.hash = '#play'; location.reload(); return; } wipeSave(); }
  };
  /* The level select chose a destination. This loop: begin there now, no reload. The other loop: the town has to be
     rebuilt mirrored (or unmirrored), so leave the warp in sessionStorage and reload; the page then opens on the title
     card and one PRESS START begins there. Either way the session becomes a cheat session: fifty hearts and ships, and
     nothing it does is read from or written to the saved run. */
  function wipeSave() { ssSet('quest.warp', null); ssSet('quest.cheat', null); try { localStorage.removeItem('quest.found'); localStorage.removeItem('quest.cave'); localStorage.removeItem('quest.loop'); } catch (e) {} location.hash = '#play'; location.reload(); }
  var warped = false;
  function onWarp(w) {
    w = warpOf(w);
    if (!w || warped || running) return;
    warped = true;
    ssSet('quest.cheat', '1');
    // In MASTER QUEST a building that has been read wears it on its door and sign, so a town with saved finds on show
    // cannot be handed over as fresh in place: rebuild it.
    var stale = w.level === 'town' && MQ && countFound() > 0;
    if (w.loop !== LOOP || stale) {
      if (ssSet('quest.warp', JSON.stringify(w)) && ssGet('quest.warp')) { location.hash = '#play'; location.reload(); return; }
      if (w.loop !== LOOP) { warped = false; return; }             // no sessionStorage: the other loop cannot be reached, stay on the menu
    }
    CHEAT = true; PARAMS.cheat = true; PARAMS.warp = w;
    found = {}; updateHud();                                       // the cheat session's own fresh town
    caveTaken = false; MAX_HITS = CHEAT_HEARTS; hits = 0; drawHearts();
    try { if (intro) intro.stop(); } catch (e) {}
    start.classList.remove('is-intro');
    begin();
  }
  // loop 2 fights a different boss module with the same interface (magician.js); it falls back to the editor if that file is missing
  // Christmas: santa.js is the boss of both loops, and the year-round one stands in if it is missing or throws
  if (fest && window.QuestSanta) try { boss = window.QuestSanta(api); } catch (e) { console.error(e); boss = null; }
  if (!boss) try { boss = (LOOP === 2 && window.QuestMagician) ? window.QuestMagician(api) : window.QuestBoss ? window.QuestBoss(api) : null; } catch (e) { console.error(e); boss = null; }
  try { shmup = window.QuestShmup ? window.QuestShmup(api) : null; } catch (e) { console.error(e); shmup = null; }
  try { cave = window.QuestCave ? window.QuestCave(api) : null; } catch (e) { console.error(e); cave = null; }
  /* ---- THE WARTHOG (warthog.js). Only the Chief (twenty clears) has one: for everybody else W is null and nothing
     below runs. Parked on the grass east of the fountain square (mirrored in MASTER QUEST), off the roads, the patrol
     routes and the editor's crater. F within reach climbs in; WASD drives, Space is the handbrake, F (town) or E
     gets out. Reviewers under the chassis at speed are run over (updateBaddies). In the fight F fires whatever he holds,
     so E is the door both ways: E near it climbs in, the camera goes behind the chain gun, the mouse aims it, F / click
     fires, E gets out. A sign, a colleague or a reviewer in reach comes before the car (the prompt says which). The car
     is not armour. */
  (function () {
    var chief = false; try { chief = !!(hats && hats.skin() === 'chief'); } catch (e) { chief = false; }
    if (!chief || !window.QuestWarthog) return;
    try {
      W = window.QuestWarthog({ THREE: THREE, scene: scene, flat: flat, collide: collide, colliders: colliders, safeSpot: safeSpot, sfx: sfx, shake: api.shake, WORLD: WORLD, hills: HILLS, props: PROPS, frozen: !!(fest && fest.frozen()) });
      if (!W.build({ x: mx(14), z: 2, yaw: mx(1.96) })) W = null;   // nosed east, down 30 clear units of grass: the first drive is a clean one
    } catch (e) { console.error(e); W = null; }
  })();
  function carNear() {
    if (!W || driving || !running || over || dialogOpen || diveT >= 0 || (SNAKE && snBoxed)) return false;
    if (endgame && !(boss && boss.active && !boss.cinematic && !boss.ended && fpBlend >= 1)) return false;   // during the fight only
    return Math.hypot(player.position.x - W.pos.x, player.position.z - W.pos.z) < 4.3;                        // ~3 units from the chassis edge
  }
  function setKeysText(txt) { if (!keysPill) return; if (!keysText) keysText = keysPill.textContent; keysPill.textContent = txt || keysText; }
  function carEnter() {
    if (!W || driving || !W.enter()) return;
    driving = true; pstate.air = false; pstate.y = 0; pstate.vy = 0; pstate.speed = 0; keys.hb = false; hbPulse = 0; fireHeld = false;   // the key that opened the door fires nothing
    W.seat(player); pstate.yaw = W.yaw;
    if (hats) try { hats.update(0, { box: false, speed: 0, yaw: pstate.yaw }); } catch (e) {}
    var k = fpKit(); if (k) k.warm(['engine', 'skid', 'bump', 'door', 'thud', 'splash'].concat(fp ? ['chaingun'] : []));
    setKeysText(fp ? 'WASD DRIVE · MOUSE AIM · F / CLICK FIRE · E GET OUT' : 'WASD DRIVE · SPACE HANDBRAKE · F / E GET OUT');
    showToast(fp ? 'THE CHAIN GUN. HOLD F.' : 'THE WARTHOG. MIND THE REVIEWERS.');
  }
  function carExit(quiet) {
    if (!W || !driving) return;
    var out = W.exit(); driving = false; keys.hb = false; hbPulse = 0; fireHeld = false;
    if (out) player.position.set(out.x, 0, out.z);
    player.rotation.y = pstate.yaw = W.yaw; pstate.speed = 0; pstate.air = false; pstate.y = 0; pstate.vy = 0; player.scale.set(1, 1, 1);
    if (fp) { camYaw = pstate.yaw + Math.PI; swoopYaw = camYaw; } else camYaw = W.yaw + Math.PI;
    setKeysText(fp ? 'WASD MOVE · SPACE JUMP · F / CLICK FIRE · MOUSE AIM' : '');
    if (!quiet) showToast(fp ? 'ON FOOT. THE PAPER BALLS, THEN.' : 'ON FOOT.');
  }
  function runOver(b) {
    b.ko = 5.5; b.chase = false; rebuttals++;
    W.launch(b.mesh, W.speed);
    showToast(['REBUTTED!', 'RESPONSE TO REVIEWERS SENT', 'SEE SUPPLEMENTARY NOTE 4', 'WE THANK THE REVIEWER'][rebuttals & 3]);
  }
  // a tracer of the chain gun: the boss first (its own damage and feedback: 'chain' once the boss modules know the kind,
  // 'weak' | 'body' from the old test meanwhile), then the ground, a wall or the world's edge ('world': a spark, nothing more)
  var CHAIN = { kind: 'chain' };
  function chainHit(pos, prev) {
    if (boss && boss.active && !boss.ended && !boss.cinematic) { try { var r = boss.hitTest(pos, prev, CHAIN); if (r) return r; } catch (err) { console.error(err); } }
    return pos.y < 0.05 || (boss && boss.active && boss.flies ? solid(pos.x, pos.y, pos.z) : collide(pos.x, pos.z, 0.05)) ? 'world' : null;
  }
  function driveFrame(dt, t) {
    // the boss (pushPlayerOut) or a teleport moved the man in the seat: the car goes with him
    var at = W.seatAt(), dx = player.position.x - at.x, dz = player.position.z - at.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.25) W.shift(dx, dz);
    var ix = 0, iz = 0;
    if (!dialogOpen) { if (keys.up) iz -= 1; if (keys.down) iz += 1; if (keys.left) ix -= 1; if (keys.right) ix += 1; }
    if (hbPulse > 0) hbPulse -= dt;
    W.update(dt, { x: ix, y: -iz, hb: !!keys.hb || hbPulse > 0, turret: fp, aimYaw: camYaw, aimPitch: fpPitch, hit: fp ? chainHit : null });
    W.seat(player);
    pstate.speed = 0; pstate.yaw = W.yaw;
    if (hats) try { hats.update(dt, { speed: 0, air: false, vy: 0, yaw: W.yaw, moving: true, t: t, box: false }); } catch (e) { hats = null; }
  }
  /* ---- THE DIVE. The fountain no longer swallows anyone who touches it: within 2.5 units of its rim the prompt says
     F: DIVE IN?, and F is a scripted 0.7 s hop from where he stands up and into the basin, a splash of the fountain's own
     drops, the camera dipping after him, then the secret level with his skin (cave.js plays the flush-in). Not from
     inside Snake's box (furniture does not dive), not in the air, not in the endgame, and no reviewer can catch him
     mid-hop. ?cave=1 still goes straight in after PRESS START. leaveCave puts him back on the rim. */
  function fountainNear() {
    if (!cave || !running || caveOn || endgame || over || dialogOpen || driving || fp || diveT >= 0 || pstate.air || !fountain.group.parent || (SNAKE && snBoxed)) return false;
    return Math.hypot(player.position.x, player.position.z) < 3.0 + 2.5;
  }
  function startDive() {
    if (!fountainNear()) return;
    diveT = 0; dive0x = player.position.x; dive0z = player.position.z; pstate.speed = 0; pstate.air = false; pstate.vy = 0;
    prompt.hidden = true;
    var k = fpKit(); if (k) k.warm(['splash']);
    if (ny && nyCue('dive')) return;
    blip(520, .07); setTimeout(function () { blip(780, .06); }, 50);
  }
  function diveFrame(dt, t) {
    diveT += dt;
    var u = Math.min(1, diveT / 0.7);
    if (u < 1 || diveT - dt < 0.7) {
      player.position.x = dive0x * (1 - u); player.position.z = dive0z * (1 - u);
      player.position.y = pstate.y = 1.2 * u + Math.sin(u * Math.PI) * 2.4;
      pstate.yaw = Math.atan2(-dive0x, -dive0z); player.rotation.y = pstate.yaw;
      pose(player, { air: true });
      if (hats) try { hats.update(dt, { speed: 0, air: true, vy: 4 - 8 * u, yaw: pstate.yaw, moving: true, t: t, box: false }); } catch (e) { hats = null; }
    }
    camDip = Math.max(0, (u - 0.5) * 2);
    if (diveT >= 0.7 && diveT - dt < 0.7) {               // in: the splash, and he is under
      splashT = 0.6; player.visible = false;
      if (!sfx('splash')) blip(300, .12);
      if (ny) nyCue('splash');
    }
    if (diveT >= 1.05) {
      if (cave && !caveOn) enterCave();
      if (!caveOn) { diveEnd(); api.teleport(0, 7); showToast('THE BASIN IS SHALLOWER THAN IT LOOKS.'); }
    }
  }
  function diveEnd() { diveT = -1; camDip = 0; player.visible = true; pstate.y = 0; pstate.vy = 0; pstate.air = false; player.position.y = 0; }

  /* ---- the title sequence lives inside the start overlay: attract, then a scored cinematic, then PRESS START.
     The overlay is empty markup: intro.js draws everything. Without it (file missing or start() failing) the overlay
     shows one PRESS START line, written here, so the game can still be entered. ---- */
  var intro = null;
  try { intro = window.QuestIntro ? window.QuestIntro(api) : null; } catch (e) { console.error(e); intro = null; }
  function usualTitle() {
    if (start && !intro) start.textContent = '\u25B6 PRESS START';
    if (intro && start) {
      start.classList.add('is-intro');
      try {
        intro.start({
          host: start,
          onScore: function (name) { try { music(name === 'title' ? 'title' : name); } catch (e) {} },
          onDone: function () { try { intro.stop(); } catch (e) {} start.classList.remove('is-intro'); begin(); },
          onWarp: function (w) { try { onWarp(w); } catch (e) { console.error(e); } },
          warp: WARP
        });
      } catch (e) { console.error(e); }
      if (!intro || !intro.active) {                             // fall back to the plain overlay
        if (intro && intro.startError) console.error('QuestIntro failed to start: ' + intro.startError);
        try { if (intro) intro.stop(); } catch (e2) {}
        intro = null;
        start.textContent = '\u25B6 PRESS START';
        start.classList.remove('is-intro');
      }
    }
  }
  // New Year's Day opens on newyear.js's own title instead; it comes back here for the usual one, or straight into the town
  function nyStart() {
    if (!ny || !start || !ny.wants(PARAMS, WARP)) return false;
    try {
      start.classList.add('is-intro');
      ny.start({
        host: start,
        onTitle: function (select) { usualTitle(); if (select && intro && intro._setPhase) try { intro._setPhase('select'); } catch (e) {} },
        onTown: function (line, how, then) {                 // straight from a finale, or into the fireworks: nobody should be caught before he has looked round
          start.classList.remove('is-intro'); begin(); if (!running) return; if (how === 'played') line = '1 JANUARY. THE OFFICE IS SHUT. THE REVIEWERS ARE NOT.';
          if (line && countFound() < PLACES.length) showToast(line, 4, MQ ? ['MASTER QUEST. THE TOWN IS MIRRORED.', 3.5] : then ? [then, 3.5] : null);
        }
      });
    } catch (e) { try { ny.stop(); } catch (e2) {} start.classList.remove('is-intro'); }
    return ny.active;
  }
  if (!nyStart()) usualTitle();

  function startEndgame() {
    if (endgame) return;
    endgame = true; pendingEndgame = false;
    usualBoss = boss; if (ny && ny.boss) try { boss = ny.boss(api) || boss; } catch (e) { console.error(e); }                          // New Year's Day has a boss of its own, if everything of his is there
    if (ny && ny.fight) { toast.hidden = true; toastT = 0; toastNext = null; }                                       // one can see through his card
    if (ny) nyCue('end');                                                                                          // the town's own sounds stop here, for good
    if (dialogOpen) { dialogOpen = false; dlg.hidden = true; if (typing) { clearInterval(typing); typing = null; } }
    if (driving) carExit(true);
    if (fest) fest.skatePose(0, { player: player, pstate: pstate, skating: false });   // off the ice, if that is where it found him
    enterFP(); takeKnife();                            // the only way into first person
    var k = fpKit(); if (k) k.warm(SFX_WARM);
    BADDIES.forEach(function (b) { b.mesh.visible = false; if (b.cone) b.cone.visible = false; });   // the ordinary reviewers know when to leave (and updateBaddies stops)
    markers.forEach(function (m) { m.visible = false; });
    api.setWeapon({ rate: 0.13, speed: 70, gravity: 2.5 });                        // a hundred hits needs a faster arm
    if (!boss) { fpCue = 0; showToast('YOU FOUND EVERYTHING. (THE BOSS IS MISSING.)'); return; }
    try { boss.start({ hp: PARAMS.bossHp, skipIntro: PARAMS.skipIntro }); } catch (e) { console.error(e); }
    bossFit();
    if (shmup && shmup.prepare) try { shmup.prepare(); } catch (e) { console.error(e); }                               // which of its looks the shooter will have, and the pictures of it: there is a whole fight to fetch them in
  }
  // New Year's boss is built behind his card. If that fails he says so, and the year-round one takes over, card and all
  var usualBoss = null;
  function bossFit() {
    if (!boss || !boss.failed || !usualBoss || usualBoss === boss) return;
    try { boss.stop(); } catch (e) {}
    boss = usualBoss; if (ny && ny.unfit) ny.unfit(); applyDread(0);              // the light of the usual evening again, before he takes it as his own
    try { boss.start({ hp: PARAMS.bossHp, skipIntro: PARAMS.skipIntro }); } catch (e) { console.error(e); }
  }
  function retryBoss() {
    over = false; root.classList.remove('is-over'); if (overEl) overEl.hidden = true;
    dialogOpen = false; dlg.hidden = true; hits = 0; drawHearts(); hurtCool = 1.5; fireHeld = false;
    shots.forEach(function (sh) { scene.remove(sh.m); }); shots.length = 0;
    if (driving) carExit(true); if (W) W.clearShots();   // REJECTED! in the Warthog: he resubmits on foot, beside it
    if (knife) knife.draw(true);
    camera.rotation.z = 0; setHud(true);
    if (boss) { try { boss.stop(); boss.start({ hp: PARAMS.bossHp, skipIntro: true, retry: true }); } catch (e) { console.error(e); } }
    // the scream's fall may not have landed yet: cut it, then ready the gun again (HotD's continue). The boss module's
    // restart makes its own sound on this same tick, so that is the confirm: a ui.confirm here only made a chord of it.
    var k = fpKit(); if (k) k.stopAll(0.05, SFX_GROUP);
    sfx('reload', { delay: 0.2 });
    showToast(boss && boss.again ? boss.again : boss && boss.flies ? 'RESUBMITTED. THE GUEST EDITOR IS WAITING.' : MQ && window.QuestMagician ? 'RESUBMITTED. SENT BACK TO REVIEWER 2.' : 'RESUBMITTED. THE EDITOR IS WAITING.');
  }
  function launchShmup() {
    if (!shmup) { showToast('SPACE IS CLOSED TODAY.'); return; }
    if (ny) nyCue('hush');
    if (boss && boss.active) { try { boss.stop(); } catch (e) {} }
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
    if (driving) carExit(true); if (W) W.clearShots();   // the engine loop and the tracers do not follow him into space
    fireHeld = false; for (var k in keys) keys[k] = false;
    setHud(false); root.classList.add('is-space'); if (knife) { knife.dispose(); knife = null; }
    try { shmup.start({ loop: LOOP }); } catch (e) { console.error(e); }
  }
  function enterCave() {
    if (!cave || caveOn || endgame || over) return;
    caveOn = true; if (ny) nyCue('hush');
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
    fireHeld = false; for (var ck in keys) keys[ck] = false;
    setHud(false); root.classList.add('is-space');
    var skin = 'palmer'; if (hats) try { skin = hats.skin() || 'palmer'; } catch (e) { skin = 'palmer'; }
    try { cave.start({ onDone: leaveCave, skin: skin, transition: true }); } catch (e) { console.error(e); caveOn = false; setHud(true); root.classList.remove('is-space'); diveEnd(); }
  }
  function leaveCave(res) {
    if (!caveOn) return;
    caveOn = false;
    try { cave.stop(); } catch (e) {}
    root.classList.remove('is-space'); setHud(true);
    diveEnd();
    api.teleport(0, 7);                                   // climbs out onto the rim (the hop in needs F, so he is not flushed straight back)
    var got = res && res.hearts ? res.hearts | 0 : 0; if (ny) nyCue('climb', got > 0 && !caveTaken);
    if (got > 0 && !caveTaken) {
      caveTaken = true; MAX_HITS += got; drawHearts();   // banked: the hearts themselves show up with first person, at the boss
      if (!CHEAT) { try { localStorage.setItem('quest.cave', JSON.stringify({ hearts: got, credits: res.credits | 0 })); } catch (e) {} }
      showToast('CLOUD COMPUTE SECURED  ·  +' + got + (got > 1 ? ' HEARTS' : ' HEART'));
    } else if (!caveTaken) {
      showToast('THE UNDERSPEND WAS CLAWED BACK.');
    }
    try { music('quest'); } catch (e) {}
  }

  var resetLink = document.querySelector('[data-quest-reset]');
  if (resetLink) resetLink.addEventListener('click', function (e) { e.preventDefault(); wipeSave(); });

  var visible = true, vframe = 0, rendered = 0;
  function checkVisible() {
    vframe++;
    var r = root.getBoundingClientRect();
    visible = r.bottom > 0 && r.top < (window.innerHeight || 800);
  }

  function loop() {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, clock.getDelta()) * PARAMS.timescale;
    checkVisible();
    if ((shmup && shmup.active) || (cave && cave.active)) return;   // a 2D overlay has the screen; stop paying for WebGL
    if (ny && ny.active && ny.frame(visible)) return;  // the New Year's level (or its title) has it: that pauses itself when it is out of sight
    if (!visible && rendered++ > 2) return;
    if (ny) ny.sky(camera, player, dread, endgame, dt, running && !over);
    if (fest) try { fest.sky(clock.elapsedTime, camera, dread, !!(boss && boss.active && boss.night), { running: running && !over, endgame: endgame }); } catch (e) {}
    if (mgsOn) { mgsFrame(dt); return; }              // the MGS3 homage has the world (and renders it) until he lands
    if (running) update(dt); else { camYaw += dt * 0.15; update(0); }
    if (!(ny && ny.draw(scene, camera))) renderer.render(scene, camera);   // New Year's Day has a picture of its own (newyear/picture.js), if this machine is up to it
  }
  resize();
  camera.position.set(0, 8, 18);
  loop();
})();
