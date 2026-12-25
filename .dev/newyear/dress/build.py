# dress.js is GENERATED from the pieces beside this file: edit those, then: python3 .dev/newyear/dress/build.py
import os
d=os.path.dirname(os.path.abspath(__file__)); os.chdir(d)
o=[open(f).read() for f in ['00.js','01-glsl.js','02-borrowed.js','03-gl.js','035-glass.js','04-buildings.js','05-ground.js','06-green.js','07-props.js','08-assemble.js']]
tail='''
    /* ------------------------------------------------------------ in the order it is built, one a tick behind the title */
    var tops = [], steps = [function () { hour(); bakeNoise(); }, skyStart]; for (var ti = 0; ti < TILES; ti++) steps.push(skyTile.bind(null, ti));
    steps.push(function () { buildDome(); drawSigns(); }, function () { materials(); drawPaint(); }); ctx.places.forEach(function (p) { steps.push(function () { raise(p); }); });
    steps.push(groundUp, palmStep.bind(null, 0), palmStep.bind(null, 1), palmStep.bind(null, 2), furnish, plant, function () { basin(); lagoon(); }, function () { tops = hills(); skyline(); }, finish, warm, compile);
    // a lost context takes the baked noise and sky with it: bake them again
    function again() { try { if (gone) return; bakeNoise(); skyStart(); for (var i = 0; i < TILES; i++) skyTile(i); } catch (e) {} } renderer.domElement.addEventListener('webglcontextrestored', again); undo.push(function () { renderer.domElement.removeEventListener('webglcontextrestored', again); });
    return { steps: steps, update: update, quality: quality, off: function () { down(); own.forEach(function (o) { try { o.dispose(); } catch (e) {} }); own.length = 0; }, field: uField, fieldAt: uFieldAt.value, sky: uSky, skyGLSL: SKYFN, sheen: uSheen, root: root, show: show, palms: tall, crown: function (id) { for (var i = 0; i < PARTS.length; i++) if (PARTS[i].p.id === id) return PARTS[i].C; return 0; }, materials: function () { return cuts; }, houses: function () { return PARTS.map(function (b) { return { p: b.p, top: b.C }; }); }, moon: MOON };
  };
})();
'''
open(os.path.join(d,'../../../assets/js/newyear/dress.js'),'w').write(''.join(o)+tail)
