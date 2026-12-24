/* =============================================================================
   WORLD.JS — VICE-CHANCELLOR CITY, New Year's Day: the realistic world of the
   New Year prototype, and its render pipeline. three.min.js r160 core only.
   window.NYWorld(THREE, renderer, opts) -> { scene, camera, env, sun, update,
   render, resize, places, spots, cams, info }.  1.8 units = a person, ground
   y = 0, streets at z = -10 and +10, plaza at the origin, sea past z = 36 and
   past x = -72, the sun going down at the west (-x) end of the street.

   How it gets its look, in order of importance:
   1  a volumetric cloud sky, ray-marched ONCE into a half-float panorama; it
      is the backdrop, the image-based light (PMREM), what the windows and the
      sea reflect, and the colour of the haze
   2  a true planar reflection of the town in the ground, smeared by a wetness
      and puddle mask (small mirror pass; the ground is one shader)
   3  a "light field": every neon tube, lamp and shop front is summed on the CPU
      into one small floor-plan texture, which a patched shader chunk adds to
      EVERY standard material (people.js included), so there are ~100 coloured
      lights at the price of three texture reads and no PointLights
   4  windows are ray-cast rooms (interior mapping) behind recessed glass
   5  HDR + MSAA target -> half-res AO, depth of field, bloom -> filmic grade
   Everything is made in code; randomness is seeded.

   opts: scale (render scale, 1), fast (temporal smoothing instead of 2x MSAA, plus adapt; taa=0 falls back to FXAA), adapt (drop resolution to 0.8 at worst to hold 30 fps), msaa.
   api extras: focus (metres, autofocus on the hero otherwise), dof, setScale(k), fx ('nomir nodof noao nobloom'), prof + times() (GPU ms per pass).
   Layers: 0 seen by camera, mirror and shadow; 1 camera only (small or detailed things); 2 mirror and shadow only (light cuts of palms and cars).
   Characters stay on layer 0. Put a detailed character on 1 and a light one on 2 to save two passes.
   ============================================================================= */
(function () {
  'use strict';
  window.NYWorld = function (THREE, renderer, opts) {
    opts = opts || {};
    var q = opts.q || function (k, d) { return d; };

    /* ------------------------------------------------------------ constants */
    var T_ = [performance.now()], TL = {}; function lap(n) { var t = performance.now(); TL[n] = Math.round(t - T_[0]); T_[0] = t; }
    var SEED = 20270101; function rnd() { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; }
    function rr(a, b) { return a + (b - a) * rnd(); } function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    var PI = Math.PI, HALF = THREE.HalfFloatType, LIN = THREE.LinearFilter, REP = THREE.RepeatWrapping;
    function dirOf(az, el) { az *= PI / 180; el *= PI / 180; return new THREE.Vector3(-Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); }
    var SUNV = dirOf(9, 5.2), SUNL = dirOf(20, 10.5);                           // the visible disc, and the light (a little higher, so shadows end somewhere)
    var SUNCOL = [11, 6.2, 3.1];
    var FX0 = -80, FZ0 = -52, FW = 180, FD = 104;                              // the floor plan the light field covers
    var NZ = -17.5, SZ = 17.5;                                                 // building lines
    function v3(v) { return 'vec3(' + [v.x, v.y, v.z].map(function (n) { return n.toFixed(5); }).join() + ')'; }
    function hex(h, k) { var c = new THREE.Color(h); k = k === undefined ? 1 : k; return [c.r * k, c.g * k, c.b * k]; }

    /* ------------------------------------------------------------ shared GLSL */
    var NOISE = [
      'float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
      'float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}',
      'vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}',
      'float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h12(a),h12(vec2(b.x,a.y)),f.x),mix(h12(vec2(a.x,b.y)),h12(b),f.x),f.y);}',
      'float fbm(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}',
      'float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}',
      'vec2 voro(vec2 p,float per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(mod(i+g,per));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}'
    ].join('\n');
    // panorama lookup: u = azimuth, v = sqrt(elevation), so the horizon gets the pixels
    var SKYFN = 'vec2 skyUv(vec3 d){return vec2(atan(d.z,d.x)*.1591549+.5,sqrt(max(asin(clamp(d.y,0.,1.)),0.)*.6366198)*.996+.002);}\n';
    // haze: thicker near the ground, warm toward the sun, violet away from it
    var HAZE = [
      'vec3 hazeCol(vec3 d){float m=dot(normalize(d.xz+1e-5),' + 'normalize(vec2(' + SUNV.x.toFixed(4) + ',' + SUNV.z.toFixed(4) + ')));float s=.5+.5*m;',
      ' vec3 c=mix(vec3(.14,.15,.24),vec3(.62,.30,.29),smoothstep(.15,.9,s));c+=vec3(1.25,.50,.17)*pow(s,14.);c+=vec3(1.6,.75,.28)*pow(max(dot(d,' + v3(SUNV) + '),0.),60.);return c*mix(1.,.62,smoothstep(0.,.35,d.y));}',
      'vec3 haze(vec3 col,vec3 rel,float camY){float D=length(rel);vec3 d=rel/max(D,1e-4);float a=camY/45.,b=(camY+rel.y)/45.;float h=abs(b-a)<1e-3?exp(-a):(exp(-a)-exp(-b))/(b-a);',
      ' return mix(col,hazeCol(d)*(1.+.05*(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)),1.-exp(-D*.0017*h));}\n'
    ].join('\n');

    /* ------------------------------------------------------------ patched three chunks: haze for every fogged material, light field for every lit one */
    var C = THREE.ShaderChunk, fieldTex = { value: null };
    if (!C.__ny) {
      C.__ny = true;
      C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif';
      C.fog_vertex = '#ifdef USE_FOG\nvFogP=mvPosition.xyz;\n#endif';
      C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogP;\n' + HAZE + '#endif';
      C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vFogP*mat3(viewMatrix),cameraPosition.y);\n#endif';
      C.lights_pars_begin = 'uniform sampler2D nyField;\nvec3 nyAmb(vec3 n){return mix(vec3(.085,.074,.09),mix(vec3(.20,.23,.38),vec3(.54,.33,.29),.5-.5*n.x),n.y*.5+.5);}\nvec3 nyFlat(vec3 wp){vec2 u=(wp.xz-vec2(' + FX0 + '.,' + FZ0 + '.))/vec2(' + FW + '.,' + FD + '.);return texture2D(nyField,u).rgb*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5)*exp(-max(wp.y-3.2,0.)*.32);}\nvec3 nyLight(vec3 wp,vec3 wn){vec2 u=(wp.xz-vec2(' + FX0 + '.,' + FZ0 + '.))/vec2(' + FW + '.,' + FD + '.);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);' +
        'const vec3 LW=vec3(.3,.5,.2);vec3 c=texture2D(nyField,u).rgb;float e=1.2;float l=dot(c,LW),lx=dot(texture2D(nyField,u+vec2(e/' + FW + '.,0.)).rgb,LW)-l,lz=dot(texture2D(nyField,u+vec2(0.,e/' + FD + '.)).rgb,LW)-l;' +
        'float g=length(vec2(lx,lz));vec3 L=normalize(vec3(lx,.45*g+.03*l+1e-4,lz));return c*(.35+1.1*clamp(dot(wn,L)*.7+.3,0.,1.))*exp(-max(wp.y-3.2,0.)*.32);}\n' + C.lights_pars_begin;
      // soft shadow edge from four taps on a disc turned per pixel (the grain hides it), not three's seventeen
      C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/#else\s*shadow = texture2DCompare\( shadowMap, shadowCoord.xy, shadowCoord.z \);/, '#else\n{float a_=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));shadow=0.;for(int i=0;i<4;i++){float r_=sqrt((float(i)+.5)/4.)*shadowRadius/shadowMapSize.x,t_=a_+float(i)*2.39996;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+r_*vec2(cos(t_),sin(t_)),shadowCoord.z)*.25;}}');
      C.lights_fragment_end = '#if defined( RE_IndirectDiffuse )\n{vec3 nw_=normalize(geometryNormal*mat3(viewMatrix)),wp_=cameraPosition-vViewPosition*mat3(viewMatrix);\n#ifdef LAMBERT\nirradiance+=nyAmb(nw_)*2.7+nyFlat(wp_)*(.72+.18*nw_.y);\n#else\nirradiance+=nyLight(wp_,nw_);\n#endif\n}\n#endif\n' + C.lights_fragment_end;
    }
    function giveField() { ['standard', 'physical', 'lambert', 'phong', 'toon'].forEach(function (k) { if (THREE.ShaderLib[k]) THREE.ShaderLib[k].uniforms.nyField = { value: fieldTex.value }; }); }

    /* ------------------------------------------------------------ GPU baking and full-screen passes */
    var fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    var fsScene = new THREE.Scene(), fsCam = new THREE.Camera(), fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
    function pass(frag, uniforms, extra) {
      return new THREE.ShaderMaterial(Object.assign({ uniforms: uniforms || {}, vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, fog: false }, extra || {}));
    }
    function draw(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
    function bake(frag, w, h, o) {
      o = o || {};
      var rt = new THREE.WebGLRenderTarget(w, h, { type: o.type || THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: o.mips === false ? LIN : THREE.LinearMipmapLinearFilter, magFilter: LIN, generateMipmaps: o.mips !== false, wrapS: REP, wrapT: o.clampT ? THREE.ClampToEdgeWrapping : REP, depthBuffer: false, anisotropy: o.mips === false ? 1 : 8 });
      var m = pass(NOISE + SKYFN + 'varying vec2 vUv;\n' + frag, o.u), n = o.tiles || 1;
      for (var i = 0; i < n; i++) { rt.scissorTest = n > 1; rt.scissor.set(Math.floor(w * i / n), 0, Math.ceil(w / n) + 1, h); if (n > 1) rt.texture.generateMipmaps = false; draw(m, rt); }
      rt.scissorTest = false; m.dispose(); renderer.setRenderTarget(null); return rt.texture;
    }
    // height function H(uv) -> rgb = tangent normal, a = height
    function bakeN(H, size, k) { return bake(H + '\nvoid main(){float e=1./' + size + '.;float h=H(vUv),x=H(vUv+vec2(e,0)),y=H(vUv+vec2(0,e));vec3 n=normalize(vec3((h-x)*' + k.toFixed(2) + ',(h-y)*' + k.toFixed(2) + ',1.));gl_FragColor=vec4(n*.5+.5,h);}', size, size); }

    renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
    var autoClear0 = renderer.autoClear; renderer.autoClear = true;

    /* ------------------------------------------------------------ the sky */
    var tSky = bake([
      'vec3 base(vec3 d){float m=dot(normalize(d.xz+1e-5),normalize(vec2(' + SUNV.x.toFixed(4) + ',' + SUNV.z.toFixed(4) + ')));float s=.5+.5*m,h=d.y;',
      ' vec3 w=vec3(1.75,.62,.20);w=mix(w,vec3(1.45,.44,.24),smoothstep(0.,.07,h));w=mix(w,vec3(.92,.27,.33),smoothstep(.05,.17,h));w=mix(w,vec3(.36,.175,.36),smoothstep(.13,.36,h));w=mix(w,vec3(.075,.125,.31),smoothstep(.27,.60,h));w=mix(w,vec3(.028,.060,.18),smoothstep(.6,1.,h));',
      ' vec3 e=vec3(.20,.16,.32);e=mix(e,vec3(.46,.22,.36),smoothstep(.01,.10,h));e=mix(e,vec3(.27,.21,.40),smoothstep(.09,.22,h));e=mix(e,vec3(.085,.135,.32),smoothstep(.2,.5,h));e=mix(e,vec3(.028,.060,.18),smoothstep(.45,1.,h));',
      ' vec3 c=mix(e,w,smoothstep(.05,1.,pow(s,1.25)));float a=acos(clamp(dot(d,' + v3(SUNV) + '),-1.,1.));',
      ' c+=vec3(2.6,1.15,.36)*exp(-a*7.)+vec3(4.,2.,.8)*exp(-a*26.);return c;}',
      'float dens(vec3 p,int oct){vec3 w=p*.8+vec3(3.1,0.,7.7);float cov=n3(vec3(p.xz*.075,1.7).xzy)*.62+n3(vec3(p.xz*.19,9.2).xzy)*.38;float s=0.,a=.5;for(int i=0;i<7;i++){if(i>=oct)break;s+=a*n3(w);w=w*2.17+vec3(1.7,.6,2.9);a*=.56;}s*=.90;',
      ' float hh=(p.y-1.5)/1.5;float prof=smoothstep(0.,.18,hh)*smoothstep(1.,.35,hh);return clamp((s*prof-mix(.63,.29,smoothstep(.40,.70,cov)))*5.,0.,1.);}',
      'void main(){float el=vUv.y*vUv.y*1.5707963,az=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));vec3 c=base(d);vec3 S=' + v3(SUNV) + ';float mu=dot(d,S);',
      // high cirrus: long torn streaks, lit from underneath
      ' if(d.y>.02){vec2 p=d.xz/(d.y+.045);p=vec2(p.x*.8+p.y*.5,p.y*1.5-p.x*.7);vec2 wv=vec2(fbm(p*.7+4.,256.),fbm(p*.7+31.,256.));float ci=fbm(p*vec2(.55,1.5)+wv*2.6,256.);ci=smoothstep(.44,.80,ci)*smoothstep(.02,.14,d.y);',
      '  vec3 cc=mix(vec3(.60,.22,.36),vec3(2.1,.72,.38),pow(.5+.5*mu,2.5));cc=mix(cc,vec3(.33,.25,.44),smoothstep(.3,.9,d.y));c=mix(c,cc,ci*.62);}',
      // the cumulus deck, ray-marched with a short march to the sun
      ' if(d.y>.012){float t0=1.5/(d.y+.012),t1=3./(d.y+.012);t1=min(t1,t0+16.);float T=1.;vec3 L=vec3(0.);float st=(t1-t0)/56.,t=t0+st*h12(gl_FragCoord.xy);',
      '  float ph=.55+1.9*pow(max(mu,0.),6.)+3.*pow(max(mu,0.),60.);vec3 SL=normalize(S+vec3(0.,.02,0.));',
      '  for(int i=0;i<56;i++){vec3 p=d*t;p.y=t*(d.y+.012);float k=dens(p,6);if(k>.003){float o=0.;for(int j=1;j<=5;j++){float s=float(j)*float(j)*.045;o+=dens(p+SL*s,4)*(.05+.06*float(j));}',
      '    float hh=clamp((p.y-1.5)/1.5,0.,1.);vec3 sun=mix(vec3(2.1,.62,.42),vec3(3.6,1.5,.52),pow(max(mu,0.),3.))*exp(-o*7.)*ph;vec3 amb=mix(vec3(.27,.125,.22),vec3(.125,.14,.30),hh)*(.6+.5*(.5+.5*mu));',
      '    float a=1.-exp(-k*st*5.5);vec3 far=base(normalize(vec3(d.x,max(d.y,.03),d.z)));vec3 col=mix(sun+amb,far,1.-exp(-t*.013));L+=T*a*col;T*=1.-a;if(T<.01)break;}t+=st;}',
      '  float f=smoothstep(.012,.05,d.y);c=mix(c,c*T+L,f);}',
      // low sea haze on the horizon
      ' c=mix(c,base(vec3(d.x,.0,d.z)),.55*exp(-d.y*38.));',
      ' gl_FragColor=vec4(min(c,vec3(24.)),1.);}'
    ].join('\n'), 4096, 1024, { type: HALF, mips: false, clampT: true, tiles: 16 });
    lap('sky'); var uSky = { value: tSky }, uT = { value: 0 };
    var skyMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: true, depthWrite: false, fog: false, uniforms: { tSky: uSky, uDisc: { value: 1 } },
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader: NOISE + SKYFN + HAZE + 'uniform sampler2D tSky;uniform float uDisc;varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=texture2D(tSky,skyUv(d)).rgb;float a=acos(clamp(dot(d,' + v3(SUNV) + '),-1.,1.));' +
        'c+=uDisc*vec3(85.,44.,17.)*smoothstep(.0076,.0056,a);vec2 g=vec2(atan(d.z,d.x)*160.,d.y*160.);float st=h12(floor(g));c+=uDisc*step(.9972,st)*smoothstep(.45,.05,length(fract(g)-.5))*smoothstep(.35,.8,d.y)*.35;if(d.y<0.)c=mix(c,hazeCol(d)*.5,smoothstep(0.,-.05,d.y));c*=1.+(h12(gl_FragCoord.xy)-.5)*.045;gl_FragColor=vec4(c,1.);}' });

    /* ------------------------------------------------------------ texture bakes */
    var tNoise = bake('void main(){vec2 p=vUv;float a=fbm(p*6.,6.),b=fbm(p*14.+3.,14.);vec2 v=voro(p*7.+.35*vec2(fbm(p*10.,10.),fbm(p*10.+5.,10.)),7.);gl_FragColor=vec4(a,b,h12(floor(p*512.)),smoothstep(0.,.05,v.y));}', 1024, 1024);
    var tAsph = bakeN('float H(vec2 u){vec2 a=voro(u*92.,92.),b=voro(u*150.+7.,150.);float g=vn(u*512.,512.);return clamp((1.-a.x)*.62*smoothstep(.02,.22,a.y)+(1.-b.x)*.3+.12*g+(fbm(u*8.,8.)-.5)*.35,0.,1.);}', 1024, 2.6);
    var tStuc = bakeN('float H(vec2 u){float a=fbm(u*22.,22.),b=fbm(u*vec2(60.,46.)+3.,vec2(60.,46.).x);return clamp(a*.55+b*.35+.12*vn(u*256.,256.),0.,1.);}'.replace('vec2(60.,46.)+3.,vec2(60.,46.).x', '60.+3.,60.'), 1024, 1.5);
    var tWave = bakeN('float H(vec2 u){float s=0.;vec2 p=u+.035*vec2(fbm(u*4.,4.),fbm(u*4.+2.,4.));s+=(1.-abs(2.*vn(p*vec2(7.,7.),7.)-1.))*.5;s+=(1.-abs(2.*vn(p*15.+3.,15.)-1.))*.27;s+=(1.-abs(2.*vn(p*33.+5.,33.)-1.))*.14;s+=vn(p*80.,80.)*.09;return s;}', 1024, 5.0);

    lap('textures');
    /* ------------------------------------------------------------ canvases: road paint, neon lettering, lit boards */
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function canTex(c, srgb) { var t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
    var DECO = '"Futura","Century Gothic","Avenir Next","Trebuchet MS",sans-serif', SCRIPT = '"Snell Roundhand","Savoye LET","Brush Script MT",cursive', COND = '"Avenir Next Condensed","Arial Narrow",sans-serif', DIDOT = '"Didot","Bodoni 72","Times New Roman",serif';
    // R = white paint, G = yellow paint, B = iron (manholes, drains), 90 m x 8 m
    var paint = (function () {
      var W = 4096, H = 364, K = W / 90, c = canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      function X(x) { return (x + 45) * K; }
      g.fillStyle = '#0f0'; g.fillRect(0, 5.02 * K, W, 0.11 * K); g.fillRect(0, 5.26 * K, W, 0.11 * K);
      g.fillStyle = '#f00'; for (var x = -44; x < 45; x += 5.4) if (Math.abs(x) > 5) { g.fillRect(X(x), 0.1 * K, 0.1 * K, 2.05 * K); } g.fillRect(0, 2.2 * K, W, 0.1 * K);
      g.clearRect(X(-2.6), 0, 5.2 * K, H); g.fillStyle = '#000'; g.globalCompositeOperation = 'source-over'; g.fillRect(X(-3.4), 0, 6.8 * K, H); g.globalCompositeOperation = 'lighter';
      g.fillStyle = '#f00'; for (var z = 0.35; z < 7.8; z += 0.95) g.fillRect(X(-1.7), z * K, 3.4 * K, 0.5 * K); g.fillRect(X(2.7), 2.3 * K, 0.35 * K, 2.6 * K); g.fillRect(X(-3.05), 5.4 * K, 0.35 * K, 2.5 * K);
      function word(s, x, z, sx) { g.save(); g.translate(X(x), z * K); g.rotate(-PI / 2); g.scale(1, sx || 2.6); g.font = '700 ' + (0.86 * K) + 'px ' + COND; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); }
      word('PEER', 8.9, 3.65); word('REVIEW', 5.9, 3.65); word('SLOW', -14, 3.65); word('MAJOR', 30, 3.65); word('REVISION', 27, 3.65, 2.4); word('NO ENTRY', -33, 3.65); word('W/O DOI', -36, 3.65);
      g.fillStyle = '#00f'; [[14.2, 4.45], [-9, 6.6], [-26, 3.4], [31, 6.4], [2.5, 6.9]].forEach(function (m) { g.beginPath(); g.arc(X(m[0]), m[1] * K, 0.36 * K, 0, 7); g.fill(); g.save(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#004'; g.lineWidth = 0.035 * K; for (var i = -3; i < 4; i++) { g.beginPath(); g.moveTo(X(m[0] + i * 0.09), (m[1] - 0.25) * K); g.lineTo(X(m[0] + i * 0.09), (m[1] + 0.25) * K); g.stroke(); } g.beginPath(); g.arc(X(m[0]), m[1] * K, 0.3 * K, 0, 7); g.stroke(); g.restore(); });
      var t = canTex(c); t.flipY = false; return t;
    })();
    // shelf-packed atlases: cell() returns { u0, v0, u1, v1, a (aspect) }
    function Atlas(W, H) { this.c = canvas(W, H); this.g = this.c.getContext('2d'); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, W, H); this.W = W; this.H = H; this.x = this.y = this.h = 0; this.tx = 0; }
    Atlas.prototype.cell = function (w, h, fn, tall) {                       // tall ones share the first shelf
      if (tall) { var ox = this.x, oy = this.y, oh = this.h; this.x = this.tx; this.y = 0; this.h = 0; var r = this.cell(w, h, fn); this.tx = this.x; this.x = ox; this.y = oy; this.h = oh; return r; }
      if (this.x + w > this.W) { this.x = 0; this.y += this.h + 4; this.h = 0; } if (this.y + h > this.H) console.error('atlas full');
      var g = this.g, x = this.x, y = this.y; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); this.x += w + 4; this.h = Math.max(this.h, h);
      return { u0: x / this.W, v0: 1 - (y + h) / this.H, u1: (x + w) / this.W, v1: 1 - y / this.H, a: w / h };
    };
    var neonA = new Atlas(4096, 2816), boardA = new Atlas(3072, 1536); neonA.y = 960;
    // glass tubing: wide soft halo, coloured tube, white-hot core
    function tube(g, s, x, y, col, lw, fill) {
      g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
      g.save(); g.shadowColor = col; g.strokeStyle = col; g.globalAlpha = 0.5; g.shadowBlur = lw * 9; g.lineWidth = lw * 0.9; g.strokeText(s, x, y); g.restore();
      g.strokeStyle = col; g.globalAlpha = 1; g.lineWidth = lw; if (fill) { g.fillStyle = col; g.globalAlpha = 0.28; g.fillText(s, x, y); g.globalAlpha = 1; } g.strokeText(s, x, y); g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = lw * 0.30; g.strokeText(s, x, y);
    }
    function neon(s, font, col, px, lw, ls) { var g = neonA.g; g.font = font.replace('$', px); g.letterSpacing = (ls || 0) + 'px'; var w = Math.ceil(g.measureText(s).width + px * 0.9); return neonA.cell(w, Math.ceil(px * 1.7), function (g, W, H) { g.font = font.replace('$', px); g.letterSpacing = (ls || 0) + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; tube(g, s, W / 2 + (ls || 0) / 2, H / 2, col, lw || px * 0.055); }); }
    // the big signs are bent from one tube per letter, as real ones are. Unit height, y down, [advance, path]; g is a Path2D
    var GL = (function () { var P = Math.PI, m = .56; function f(w, d) { return [w, d]; } return {
      A: f(.60, function (g) { g.moveTo(0, 1); g.lineTo(.30, 0); g.lineTo(.60, 1); g.moveTo(.11, .66); g.lineTo(.49, .66); }), B: f(.52, function (g) { g.moveTo(0, .47); g.lineTo(.26, .47); g.arc(.26, .735, .265, -P / 2, P / 2); g.lineTo(0, 1); g.lineTo(0, 0); g.lineTo(.24, 0); g.arc(.24, .235, .235, -P / 2, P / 2); }), C: f(.60, function (g) { g.arc(.32, .32, .32, -.35, P, true); g.lineTo(0, .68); g.arc(.32, .68, .32, P, .35, true); }),
      E: f(.46, function (g) { g.moveTo(.46, 0); g.lineTo(0, 0); g.lineTo(0, 1); g.lineTo(.46, 1); g.moveTo(0, .48); g.lineTo(.38, .48); }), H: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.56, 0); g.lineTo(.56, 1); g.moveTo(0, .48); g.lineTo(.56, .48); }), I: f(.02, function (g) { g.moveTo(.01, 0); g.lineTo(.01, 1); }),
      L: f(.44, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.lineTo(.44, 1); }), N: f(.58, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.58, 1); g.lineTo(.58, 0); }), O: f(.64, function (g) { g.arc(.32, .32, .32, P, 0); g.lineTo(.64, .68); g.arc(.32, .68, .32, 0, P); g.closePath(); }),
      P: f(.50, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.23, 0); g.arc(.23, .27, .27, -P / 2, P / 2); g.lineTo(0, .54); }), R: f(.52, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.23, 0); g.arc(.23, .265, .265, -P / 2, P / 2); g.lineTo(0, .53); g.moveTo(.24, .53); g.lineTo(.52, 1); }), T: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(.56, 0); g.moveTo(.28, 0); g.lineTo(.28, 1); }),
      U: f(.58, function (g) { g.moveTo(0, 0); g.lineTo(0, .71); g.arc(.29, .71, .29, P, 0, true); g.lineTo(.58, 0); }), V: f(.58, function (g) { g.moveTo(0, 0); g.lineTo(.29, 1); g.lineTo(.58, 0); }), Y: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(.28, .5); g.lineTo(.56, 0); g.moveTo(.28, .5); g.lineTo(.28, 1); }),
      '-': f(.26, function (g) { g.moveTo(0, .52); g.lineTo(.26, .52); }), '=': f(.42, function (g) { g.moveTo(0, .42); g.lineTo(.42, .42); g.moveTo(0, .66); g.lineTo(.42, .66); }), '1': f(.2, function (g) { g.moveTo(0, .2); g.lineTo(.2, 0); g.lineTo(.2, 1); }), n: f(.42, function (g) { g.moveTo(0, 1); g.lineTo(0, .36); g.moveTo(0, .57); g.arc(.21, .57, .21, P, 0); g.lineTo(.42, 1); }), ' ': f(.3, function () {}) }; })();
    function bent(g, P, px, col, lw) { // one glass tube: wide glow, coloured gas, white-hot middle
      g.save(); g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.shadowColor = col; [[.55, 1.1], [.22, .5]].forEach(function (k) { g.globalAlpha = .55; g.shadowBlur = px * k[0]; g.lineWidth = lw * k[1]; g.stroke(P); }); g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = lw; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = lw * .62; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.80)'; g.lineWidth = lw * .34; g.stroke(P); g.restore();
    }
    function glyph(P, ch, x, y, px) { var p = new Path2D(); GL[ch][1](p); P.addPath(p, new DOMMatrix([px, 0, 0, px, x, y])); }
    function neonV(s, font, col, px) { px *= .66; return neonA.cell(Math.ceil(px * 1.55), Math.ceil(px * 1.40 * s.length + px * .55), function (g, W) { var P = new Path2D(); for (var i = 0; i < s.length; i++) glyph(P, s[i], W / 2 - GL[s[i]][0] * px / 2, px * (.47 + i * 1.40), px); bent(g, P, px, col, px * .105); }, true); }
    function neonH(s, col, px, gap) { var w = 0; s.split('').forEach(function (c) { w += GL[c][0] + gap; }); w = (w - gap) * px; return neonA.cell(Math.ceil(w + px * 1.1), Math.ceil(px * 2), function (g) { var P = new Path2D(), x = px * .55; s.split('').forEach(function (c) { glyph(P, c, x, px * .5, px); x += (GL[c][0] + gap) * px; }); bent(g, P, px, col, px * .12); }); }
    function board(w, h, bg, lines, extra) {
      return boardA.cell(w, h, function (g, W, H) {
        var gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.62); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); if (extra) extra(g, W, H);
        lines.forEach(function (l) { g.font = l.f.replace('$', l.s * H); g.letterSpacing = (l.ls || 0) + 'px'; g.textAlign = l.al || 'center'; g.textBaseline = 'middle'; g.fillStyle = l.c; var m = g.measureText(l.t).width, k = Math.min(1, W * 0.93 / m); g.save(); g.translate((l.x === undefined ? 0.5 : l.x) * W, l.y * H); g.scale(k, 1); g.fillText(l.t, 0, 0); g.restore(); });
      });
    }

    /* ------------------------------------------------------------ geometry collectors: the city is a handful of merged meshes */
    function Geo() { this.p = []; this.n = []; this.c = []; this.u = []; this.d = []; this.x = []; }
    Geo.prototype.vert = function (p, n, c, u, d) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.u.push(u[0], u[1]); if (d) this.d.push(d[0], d[1], d[2], d[3]); return this.p.length / 3 - 1; };
    Geo.prototype.quad = function (a, b, c, d, n, col, uv, ex, col2) { // a b (bottom) c d (top), ccw from outside; n one normal or [na, nb]
      var na = n[0].length ? n[0] : n, nb = n[0].length ? n[1] : n, t = col2 || col, i = this.vert(a, na, col, uv[0], ex); this.vert(b, nb, col, uv[1], ex); this.vert(c, nb, t, uv[2], ex); this.vert(d, na, t, uv[3], ex); this.x.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    Geo.prototype.add = function (g, m, col) {
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, v = new THREE.Vector3(), b = this.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m), i;
      for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (K) this.c.push(K.getX(i) * col[0], K.getY(i) * col[1], K.getZ(i) * col[2]); else this.c.push(col[0], col[1], col[2]); }
      if (g.index) for (i = 0; i < g.index.count; i++) this.x.push(b + g.index.getX(i)); else for (i = 0; i < P.count; i++) this.x.push(b + i);
    };
    Geo.prototype.geometry = function () { var g = new THREE.BufferGeometry(), f = THREE.Float32BufferAttribute; g.setAttribute('position', new f(this.p, 3)); g.setAttribute('normal', new f(this.n, 3)); g.setAttribute('color', new f(this.c, 3)); g.setAttribute('uv', new f(this.u, 2)); if (this.d.length) g.setAttribute('aRoom', new f(this.d, 4)); g.setIndex(this.x); return g; };
    Geo.prototype.box = function (x, y, z, w, h, d, col, yaw, tint) { // y = bottom; uv in metres
      var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), self = this; w /= 2; d /= 2;
      function P(a, b, e) { return [x + a * c + e * s, y + b, z - a * s + e * c]; } function N(a, b, e) { return [a * c + e * s, b, -a * s + e * c]; }
      function f(A, B, D, E, n, W, H) { self.quad(A, B, D, E, n, col, [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], undefined, tint); }
      f(P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d), N(0, 0, 1), 2 * w, h); f(P(w, 0, -d), P(-w, 0, -d), P(-w, h, -d), P(w, h, -d), N(0, 0, -1), 2 * w, h);
      f(P(w, 0, d), P(w, 0, -d), P(w, h, -d), P(w, h, d), N(1, 0, 0), 2 * d, h); f(P(-w, 0, -d), P(-w, 0, d), P(-w, h, d), P(-w, h, -d), N(-1, 0, 0), 2 * d, h);
      f(P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d), N(0, 1, 0), 2 * w, 2 * d); f(P(-w, 0, -d), P(w, 0, -d), P(w, 0, d), P(-w, 0, d), N(0, -1, 0), 2 * w, 2 * d);
    };
    var wall = new Geo(), metal = new Geo(), trimG = new Geo(), glass = new Geo(), glow = new Geo(), tubes = new Geo(), letters = new Geo(), signG = new Geo(), boards = new Geo(), small = new Geo();
    var lights = [];                                                           // { x, y, z, c: [r, g, b], k: strength } -> the light field
    function light(x, y, z, c, k) { lights.push({ x: x, y: y, z: z, c: c, k: k }); }
    var M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
    function mat(x, y, z, ry, sx, sy, sz, rx, rz) { return new THREE.Matrix4().compose(V3.set(x, y, z), Q4.setFromEuler(E4.set(rx || 0, ry || 0, rz || 0, 'YXZ')), S3.set(sx || 1, sy || sx || 1, sz || sx || 1)); }

    /* ------------------------------------------------------------ signs */
    function panel(G, cell, cx, cy, cz, yaw, h, k) { // a flat quad carrying an atlas cell, h metres tall
      var w = h * cell.a / 2, c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c]; function P(a, b) { return [cx + a * c, cy + b, cz - a * s]; }
      G.quad(P(-w, -h / 2), P(w, -h / 2), P(w, h / 2), P(-w, h / 2), n, [k, k, k], [[cell.u0, cell.v0], [cell.u1, cell.v0], [cell.u1, cell.v1], [cell.u0, cell.v1]]); return w * 2;
    }
    function halo(cx, cy, cz, yaw, w, h, col, k) { // soft pool of coloured light on the wall behind a sign
      var c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c], N = 8; function P(a, b) { return [cx + a * w * c, cy + b * h, cz - a * w * s]; }
      function L(a, b) { var r = Math.min(1, Math.hypot(a, b) * 2), e = (1 - r) * (1 - r) * (1 + 2 * r) * k; return [col[0] * e, col[1] * e, col[2] * e]; }
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { var a0 = i / N - .5, a1 = a0 + 1 / N, b0 = j / N - .5, b1 = b0 + 1 / N, o = glow.p.length / 3; [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].forEach(function (q) { glow.vert(P(q[0], q[1]), n, L(q[0], q[1]), [0, 0]); }); glow.x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }
    var NEON = { pink: '#ff2f8e', cyan: '#19e3ff', amber: '#ff9a2b', violet: '#a45cff', green: '#3dffa2', red: '#ff3b30', white: '#ffe9d0', blue: '#3f7bff' };
    function nrgb(n) { return hex(NEON[n] || n); }

    /* ------------------------------------------------------------ art-deco buildings
       The plan is a closed path (rounded corners); every wall piece, ledge, tube and rail is a slab bent along it. */
    function Path(cx, front, yaw, w, d, r, dir) {
      var segs = [], S = 0, hw = w / 2, rf = r[0], rg = r[1], rb = 0.3;
      function line(x0, z0, x1, z1, tag) { var L = Math.hypot(x1 - x0, z1 - z0); segs.push({ s: S, L: L, tag: tag, at: function (t) { var k = t / L; return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, -(z1 - z0) / L, (x1 - x0) / L]; } }); S += L; }
      function arc(x, z, R, a0, a1, tag) { var L = R * Math.abs(a1 - a0); segs.push({ s: S, L: L, arc: true, R: R, tag: tag, at: function (t) { var a = a0 + (a1 - a0) * t / L; return [x + R * Math.cos(a), z + R * Math.sin(a), Math.cos(a), Math.sin(a)]; } }); S += L; }
      // local frame: x right, z toward the street, front at z = 0; walked left side -> front -> right side -> back. angles in the x-z plane
      line(-hw, -d + rb, -hw, -rf, 'left'); arc(-hw + rf, -rf, rf, PI, PI / 2, 'cl'); line(-hw + rf, 0, hw - rg, 0, 'front'); arc(hw - rg, -rg, rg, PI / 2, 0, 'cr'); line(hw, -rg, hw, -d + rb, 'right'); arc(hw - rb, -d + rb, rb, 0, -PI / 2, 'br'); line(hw - rb, -d, -hw + rb, -d, 'back'); arc(-hw + rb, -d + rb, rb, -PI / 2, -PI, 'bl');
      this.segs = segs; this.S = S; this.cx = cx; this.front = front; this.dir = dir; this.w = w; this.d = d;
    }
    Path.prototype.world = function (x, z, nx, nz) { var k = this.dir; return [this.cx + x * k, this.front + z * k, nx * k, nz * k]; };
    Path.prototype.at = function (s) { var g = this.segs, i = 0; while (i < g.length - 1 && s > g[i].s + g[i].L + 1e-6) i++; var a = g[i].at(Math.max(0, s - g[i].s)); return this.world(a[0], a[1], a[2], a[3]); };
    Path.prototype.stops = function (s0, s1) { var o = [s0]; this.segs.forEach(function (g) { var e = g.s + g.L; if (g.s > s0 + 1e-4 && g.s < s1 - 1e-4) o.push(g.s); if (g.arc) { var n = Math.max(2, Math.ceil(g.L / g.R / 0.2)); for (var i = 1; i < n; i++) { var s = g.s + g.L * i / n; if (s > s0 + 1e-4 && s < s1 - 1e-4) o.push(s); } } if (e > s0 + 1e-4 && e < s1 - 1e-4 && o[o.length - 1] < e - 1e-4) o.push(e); }); o.push(s1); return o; };
    Path.prototype.seg = function (tag) { return this.segs.filter(function (g) { return g.tag === tag; })[0]; };
    // a bent slab from s0..s1, y0..y1, o0..o1 (offset outward). f: which faces ('f' front, 't' top, 'b' bottom, 'e' ends, 'i' inside)
    Path.prototype.slab = function (G, s0, s1, y0, y1, o0, o1, col, f, under) {
      f = f || 'ftbe'; var st = this.stops(s0, s1), i, a, b, self = this; function P(q, o, y) { return [q[0] + q[2] * o, y, q[1] + q[3] * o]; }
      var dk = under || [col[0] * 0.62, col[1] * 0.62, col[2] * 0.62];
      for (i = 0; i < st.length - 1; i++) {
        a = self.at(st[i] + 1e-5); b = self.at(st[i + 1] - 1e-5); var u0 = st[i], u1 = st[i + 1], na = [a[2], 0, a[3]], nb = [b[2], 0, b[3]];
        if (f.indexOf('f') >= 0) G.quad(P(a, o1, y0), P(b, o1, y0), P(b, o1, y1), P(a, o1, y1), [na, nb], col, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
        if (f.indexOf('i') >= 0) G.quad(P(b, o0, y0), P(a, o0, y0), P(a, o0, y1), P(b, o0, y1), [[-nb[0], 0, -nb[2]], [-na[0], 0, -na[2]]], col, [[u1, y0], [u0, y0], [u0, y1], [u1, y1]]);
        if (f.indexOf('t') >= 0) G.quad(P(a, o1, y1), P(b, o1, y1), P(b, o0, y1), P(a, o0, y1), [0, 1, 0], col, [[u0, o1], [u1, o1], [u1, o0], [u0, o0]]);
        if (f.indexOf('b') >= 0) G.quad(P(a, o0, y0), P(b, o0, y0), P(b, o1, y0), P(a, o1, y0), [0, -1, 0], dk, [[u0, o0], [u1, o0], [u1, o1], [u0, o1]]);
      }
      if (f.indexOf('e') >= 0) { a = this.at(s0 + 1e-5); b = this.at(s1 - 1e-5); var ta = [-a[3], 0, a[2]], tb = [b[3], 0, -b[2]];
        G.quad(P(a, o0, y0), P(a, o1, y0), P(a, o1, y1), P(a, o0, y1), ta, col, [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]); G.quad(P(b, o1, y0), P(b, o0, y0), P(b, o0, y1), P(b, o1, y1), tb, col, [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]); }
    };
    // neon tube along the path, with its glow on the wall above and below
    Path.prototype.neon = function (s0, s1, y, o, name, k, wallO, reach) {
      var c = nrgb(name), hot = [c[0] * k * .72 + .2, c[1] * k * .72 + .2, c[2] * k * .72 + .2]; this.slab(tubes, s0, s1, y - .025, y + .025, o - .02, o + .03, hot, 'ftb', hot);
      reach = reach || 1.1; wallO = wallO === undefined ? .012 : wallO; var z = [0, 0, 0], g = [c[0] * .5, c[1] * .5, c[2] * .5], m = [c[0] * .17, c[1] * .17, c[2] * .17], self = this;
      var st = this.stops(s0, s1), te = Math.min(1.1, (s1 - s0) / 3); [s0 + te, s0 + te * .45, s1 - te * .45, s1 - te].forEach(function (x) { if (st.every(function (y) { return Math.abs(y - x) > .02; })) st.push(x); }); st.sort(function (a, b) { return a - b; });
      function fade(s) { var k = Math.max(0, Math.min(1, (s - s0) / te, (s1 - s) / te)); return k * k * (3 - 2 * k); }
      [[y, y + reach * .35, g, m], [y + reach * .35, y + reach, m, z], [y - reach * .35, y, m, g], [y - reach, y - reach * .35, z, m]].forEach(function (b) { for (var i = 0; i < st.length - 1; i++) { var o0 = glow.p.length / 3; [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].forEach(function (q) { var e = self.at(st[q[0]] + (q[0] === i ? 1e-5 : -1e-5)), f = fade(st[q[0]]), c = b[2 + q[1]]; glow.vert([e[0] + e[2] * wallO, b[q[1]], e[1] + e[3] * wallO], [e[2], 0, e[3]], [c[0] * f, c[1] * f, c[2] * f], [0, 0]); }); glow.x.push(o0, o0 + 1, o0 + 2, o0, o0 + 2, o0 + 3); } });
      for (var s = s0 + 1; s < s1; s += 2.5) { var p = this.at(s); light(p[0] + p[2] * (o + .4), y, p[1] + p[3] * (o + .4), c, k * .16); }
    };
    Path.prototype.window = function (s0, s1, y0, y1, type, frame, mull) {
      var st = this.stops(s0, s1), W = s1 - s0, H = y1 - y0, seed = rnd(), i; type = type || 0;
      for (i = 0; i < st.length - 1; i++) { var a = this.at(st[i] + 1e-5), b = this.at(st[i + 1] - 1e-5), o = -.27, u0 = st[i] - s0, u1 = st[i + 1] - s0; glass.quad([a[0] + a[2] * o, y0, a[1] + a[3] * o], [b[0] + b[2] * o, y0, b[1] + b[3] * o], [b[0] + b[2] * o, y1, b[1] + b[3] * o], [a[0] + a[2] * o, y1, a[1] + a[3] * o], [[a[2], 0, a[3]], [b[2], 0, b[3]]], [1, 1, 1], [[u0, 0], [u1, 0], [u1, H], [u0, H]], [W, H, seed, type]); }
      var f = .055, z0 = -.27, z1 = -.19; this.slab(trimG, s0, s0 + f, y0, y1, z0, z1, frame, 'fe'); this.slab(trimG, s1 - f, s1, y0, y1, z0, z1, frame, 'fe'); this.slab(trimG, s0, s1, y1 - f, y1, z0, z1, frame, 'fb'); this.slab(trimG, s0, s1, y0, y0 + f, z0, z1, frame, 'ft');
      for (i = 1; i < mull; i++) { var m = s0 + W * i / mull; this.slab(trimG, m - .022, m + .022, y0, y1, z0, z1 - .02, frame, 'fe'); } if (!type) this.slab(trimG, s0, s1, y0 + H * .68, y0 + H * .68 + .04, z0, z1 - .02, frame, 'ftb');
    };
    var places = [];
    function building(o) {
      var dir = o.z < 0 ? 1 : -1, P = new Path(o.x, dir > 0 ? NZ : SZ, 0, o.w, o.d, o.r || [0.3, 0.3], dir), S = P.S, G = o.g || 4.2, F = 3.25, n = o.floors, H = G + n * F + .25, base = .14, i, j;
      var col = hex(o.wall), trim = hex(o.trim), fr = hex(o.frame || 0xe8e4da, .9), front = P.seg('front'), cl = P.seg('cl'), cr = P.seg('cr'), FA = cl.s, FB = cr.s + cr.L, mid = front.s + front.L / 2 + (o.pyx || 0), pw = o.pylon || 0;
      function wins(sg) { var out = []; if (sg.arc) { if (sg.R > 1.2) out.push([sg.s + .12, sg.s + sg.L - .12, 1]); return out; } var L = sg.L - .7, k = Math.max(1, Math.round(L / (o.bay || 2.7))), b = L / k; for (var i = 0; i < k; i++) { var c = sg.s + .35 + b * (i + .5), hw = Math.min(b * .5 - .28, o.ww || .85); if (sg.tag === 'front' && pw && Math.abs(c - mid) < pw / 2 + hw + .1) continue; out.push([c - hw, c + hw, 0]); } return out; }
      function band(y0, y1, list, sill, head, type, fr2, mullOf, wc) {              // a storey: spandrel, piers, lintel, glass
        P.slab(wall, 0, S, y0, sill, -.36, 0, wc, 'ft'); P.slab(wall, 0, S, head, y1, -.36, 0, wc, 'fb'); var s = 0; list.forEach(function (w) { P.slab(wall, s, w[0], sill, head, -.36, 0, wc, 'fe'); P.window(w[0], w[1], sill, head, type, fr2, mullOf(w)); s = w[1]; }); P.slab(wall, s, S, sill, head, -.36, 0, wc, 'fe');
      }
      var all = []; P.segs.forEach(function (g) { all = all.concat(wins(g)); });
      // ground floor: shop fronts between columns on the street side, small windows elsewhere
      var shop = []; P.segs.forEach(function (g) { if (g.tag === 'front') { var k = Math.max(2, Math.round(g.L / 3.6)), b = g.L / k; for (var i = 0; i < k; i++) shop.push([g.s + b * i + .22, g.s + b * (i + 1) - .22]); } else if (g.arc && g.R > 1.2) shop.push([g.s + .1, g.s + g.L - .1]); else if (!g.arc && g.tag !== 'back') { var k2 = Math.round(g.L / 4); for (var j = 0; j < k2; j++) { var c = g.s + g.L * (j + .5) / k2; shop.push([c - .9, c + .9]); } } });
      var tc = hex(o.base || o.trim, .85); band(base, G, shop, base + .5, G - .95, 1, hex(0x2a2522), function (w) { return Math.max(1, Math.round((w[1] - w[0]) / 1.5)); }, tc);
      P.slab(wall, FA, FB, base, base + .5, 0, .06, hex(o.plinth || 0x3a3a44), 'ft');
      for (i = 0; i < n; i++) {
        var y = G + i * F; band(y, y + F, all, y + .85, y + 2.55, 0, fr, function (w) { return Math.max(2, Math.round((w[1] - w[0]) / .95)); }, i % 2 && o.wall2 ? hex(o.wall2) : col);
        all.forEach(function (w) { P.slab(wall, w[0] - .1, w[1] + .1, y + .77, y + .86, 0, .09, trim, 'ftbe'); });
        if (o.brow) { P.slab(wall, FA - (o.wrap || 0), FB + (o.wrap || 0), y + 2.68, y + 2.83, 0, o.brow, trim, 'ftbe'); if (o.browNeon && (i === n - 1 || o.browNeon.all)) P.neon(FA, FB, y + 2.755, o.brow + .02, o.browNeon.c, o.browNeon.k || 5, .012, 1.0); }
        if (o.stripe) for (j = 0; j < 3; j++) P.slab(wall, FA, FB, y + .16 + j * .17, y + .23 + j * .17, 0, .035, trim, 'ftbe');
        // balconies on the front bays
        if (o.balc) all.forEach(function (w, wi) { if (w[0] < front.s || w[1] > front.s + front.L || (o.balc.every && (wi + i) % o.balc.every)) return; var a = w[0] - .35, b = w[1] + .35, D = 1.15; P.slab(wall, a, b, y + .02, y + .17, 0, D, trim, 'ftbe');
          if (o.balc.solid) { P.slab(wall, a, b, y + .17, y + .95, D - .1, D, col, 'ftei'); P.slab(wall, a, a + .1, y + .17, y + .95, 0, D, col, 'fte'); P.slab(wall, b - .1, b, y + .17, y + .95, 0, D, col, 'fte'); P.slab(trimG, a, b, y + 1.05, y + 1.1, D - .08, D - .02, fr, 'ftbe'); }
          else { P.slab(trimG, a, b, y + 1.07, y + 1.12, D - .07, D - .01, fr, 'ftbei'); P.slab(trimG, a, b, y + .27, y + .3, D - .06, D - .02, fr, 'ftbe'); for (var s = a + .02; s < b; s += .15) P.slab(trimG, s, s + .022, y + .17, y + 1.07, D - .055, D - .033, fr, 'fe'); P.slab(trimG, a, a + .04, y + 1.07, y + 1.12, 0, D, fr, 'ftbe'); P.slab(trimG, b - .04, b, y + 1.07, y + 1.12, 0, D, fr, 'ftbe'); for (s = .12; s < D; s += .14) { P.slab(trimG, a, a + .022, y + .17, y + 1.07, s, s + .022, fr, 'fe'); P.slab(trimG, b - .022, b, y + .17, y + 1.07, s, s + .022, fr, 'fe'); } }
          if (rnd() < .4) small.add(bushGeo(), mat.apply(null, (function (p) { return [p[0] + p[2] * .75, y + .17, p[1] + p[3] * .75, rnd() * 6, .42]; })(P.at(a + .4 + rnd() * .5))), [1, 1, 1]); });
      }
      // parapet, cornice, roof
      P.slab(wall, 0, S, H - .25, H + .7, -.3, 0, col, 'fti'); P.slab(wall, 0, S, H + .7, H + .82, -.36, .08, trim, 'ftbi'); P.slab(wall, FA, FB, H - .12, H + .02, 0, .14, trim, 'ftbe');
      var c0 = wall.p.length / 3, st = P.stops(0, S), rc = hex(0x6b6660), ce = P.world(0, -o.d / 2, 0, 0); wall.vert([ce[0], H, ce[1]], [0, 1, 0], rc, [0, 0]); st.forEach(function (s) { var a = P.at(s); wall.vert([a[0] - a[2] * .3, H, a[1] - a[3] * .3], [0, 1, 0], rc, [a[0], a[1]]); }); for (i = 0; i < st.length - 1; i++) wall.x.push(c0, c0 + 1 + i, c0 + 2 + i); wall.x.push(c0, c0 + st.length, c0 + 1);
      for (i = 0; i < 5; i++) { var rx = o.x + rr(-.36, .36) * o.w, rz = P.front - dir * rr(.35, .85) * o.d, rw = rr(1, 2.2); wall.box(rx, H, rz, rw, rr(.7, 1.5), rr(1, 1.8), hex(pick([0x9a9a98, 0x77797c, 0xb5b0a6])), 0); metal.box(rx, H + .25, rz + dir * .92, rw * .8, .5, .05, hex(0x222222)); }
      if (o.tank) { metal.add(new THREE.CylinderGeometry(1.1, 1.1, 1.9, 20), mat(o.x + o.w * .25, H + 2.4, P.front - dir * o.d * .6), hex(0x8b7a66)); metal.add(new THREE.ConeGeometry(1.25, .7, 20), mat(o.x + o.w * .25, H + 3.7, P.front - dir * o.d * .6), hex(0x5c5148)); for (i = 0; i < 4; i++) metal.box(o.x + o.w * .25 + (i % 2 ? .7 : -.7), H, P.front - dir * o.d * .6 + (i < 2 ? .7 : -.7), .1, 1.5, .1, hex(0x44403c)); }
      // canopy over the pavement, neon edge, down-lights
      var cd = o.canopy === undefined ? 1.7 : o.canopy; if (cd) { P.slab(wall, FA + .1, FB - .1, G - .78, G - .5, 0, cd, trim, 'ftbe', hex(0xfff0d8, .75)); if (o.canNeon) P.neon(FA + .1, FB - .1, G - .64, cd + .02, o.canNeon, 5.5, .02, .8); for (var s = FA + 1; s < FB - .5; s += 1.9) { var p = P.at(s); P.slab(tubes, s - .09, s + .09, G - .80, G - .785, cd * .5, cd * .5 + .18, [7, 4.6, 2.4], 'b', [7, 4.6, 2.4]); light(p[0] + p[2] * 1.2, 2.9, p[1] + p[3] * 1.2, [1, .66, .36], .62); } }
      for (s = FA + 1.5; s < FB; s += 3) { p = P.at(s); light(p[0] + p[2] * .9, 1.7, p[1] + p[3] * .9, o.shopC || [1, .62, .34], .75); }
      // stepped pylon with its fins
      if (pw) { var px = o.x + dir * (o.pyx || 0), pz = P.front + dir * .12, ph = H + (o.pyH || 3); wall.box(px, G - .5, pz, pw, ph - G + .5, .95, hex(o.pyC || o.trim)); wall.box(px, G - .5, pz, pw * .62, ph - G + 1.1, 1.3, hex(o.pyC || o.trim)); wall.box(px, ph + .1, pz, pw * .3, .9, .7, hex(o.pyC || o.trim)); [-1, 1].forEach(function (sd) { wall.box(px + sd * (pw / 2 + .5), H - .3, pz - dir * .2, 1, (o.pyH || 3) * .45 + .3, .6, col); var c = nrgb(o.pyNeon || 'pink'), h = [c[0] * 2.8 + .12, c[1] * 2.8 + .12, c[2] * 2.8 + .12]; tubes.box(px + sd * pw * .4, G, pz + dir * .5, .05, ph - G - .3, .05, h); halo(px + sd * pw * .4, (G + ph) / 2, pz + dir * .482, dir > 0 ? 0 : PI, 1.1, ph - G + 1, c, .5); }); light(px, 5, P.front + dir * 1.6, nrgb(o.pyNeon || 'pink'), 1.1); }
      places.push({ id: o.id, name: o.name, x: o.x, z: P.front - dir * o.d / 2, yaw: dir > 0 ? 0 : PI, w: o.w, d: o.d, h: H });
      o.H = H; o.P = P; o.dir = dir; o.yaw = dir > 0 ? 0 : PI; o.front = P.front; return o;
    }

    /* ------------------------------------------------------------ foliage: every leaflet is geometry, so it silhouettes properly against the sky */
    var bushG; function bushGeo() {
      if (bushG) return bushG; var G = new Geo(); for (var i = 0; i < 200; i++) { var th = rnd() * 2 * PI, y = Math.pow(rnd(), .7), r = Math.sqrt(1 - y * y * .8) * rr(.6, 1), x = Math.cos(th) * r, z = Math.sin(th) * r, n = new THREE.Vector3(x, y * .9 + .25, z).normalize(), t = new THREE.Vector3(rr(-1, 1), rr(-.2, 1), rr(-1, 1)).cross(n).normalize(), b = new THREE.Vector3().crossVectors(n, t), l = rr(.12, .24), w = l * .46, d = (.35 + .65 * r) * rr(.7, 1.15), c = rnd() < .07 && r > .85 ? [.75, .06, .22] : [.045 * d, .105 * d, .03 * d], P = [x, y * .95, z], N = [n.x, n.y, n.z];
        function q(a, e, k) { return [P[0] + t.x * a + b.x * e + n.x * k, P[1] + t.y * a + b.y * e + n.y * k, P[2] + t.z * a + b.z * e + n.z * k]; } G.quad(q(0, -l, 0), q(w, 0, .02), q(0, l, .03), q(-w, 0, .02), N, c, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      return (bushG = G.geometry());
    }
    function palmGeo(o) {
      var G = new Geo(), H = o.h, N = o.far ? 3 : 12, R = o.far ? 5 : 9, i, j, ring = [], lean = o.lean, cx = function (t) { return lean * (t * t * .8 + .2 * Math.sin(t * 2.5)); };
      for (i = 0; i <= N * 3; i++) { var t = i / (N * 3), r = o.r * (1.05 - .42 * t + .7 * Math.exp(-t * 16)) * (1 + (i % 2 ? .05 : -.04)), k = .72 + .28 * (i % 2); for (j = 0; j <= R; j++) { var a = j / R * 2 * PI; ring.push(G.vert([cx(t) + r * Math.cos(a), t * H, r * Math.sin(a)], [Math.cos(a), .1, Math.sin(a)], [.215 * k, .18 * k, .15 * k], [j / R, -t])); } }
      for (i = 0; i < N * 3; i++) for (j = 0; j < R; j++) { var b = i * (R + 1) + j; G.x.push(b, b + R + 1, b + R + 2, b, b + R + 2, b + 1); }
      var top = new THREE.Vector3(lean, H, 0), F = o.fronds, UP = new THREE.Vector3(0, 1, 0);
      if (o.shaft) { G.add(new THREE.CylinderGeometry(o.r * .5, o.r * .78, 1.3, 9), mat(lean * .97, H + .1, 0), [.13, .22, .07]); top.y += .7; }
      for (i = 0; i < 7; i++) G.add(new THREE.SphereGeometry(.13, 7, 5), mat(top.x + .3 * Math.cos(i * 2.3), top.y - .28 - .1 * (i % 3), .3 * Math.sin(i * 2.3)), [.20, .15, .05]);
      for (i = 0; i < F; i++) {
        var fr = (i + .5) / F, az = i * 2.39996 + rr(-.2, .2), el = (1.32 - 1.75 * Math.pow(fr, .85)) + rr(-.08, .08), L = o.len * (.8 + .3 * Math.sin(fr * PI)) * rr(.92, 1.06), old = fr > .94, dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), p = top.clone().addScaledVector(dir, .12), M = o.leaf, prev = null, twist = rr(-.5, .5);
        for (j = 0; j <= M; j++) {
          t = j / M; var side = new THREE.Vector3().crossVectors(dir, UP); if (side.lengthSq() < .001) side.set(1, 0, 0); side.normalize().applyAxisAngle(dir, twist * t); var nup = new THREE.Vector3().crossVectors(side, dir).normalize(), rw = .035 * (1 - t) + .006, g = old ? [.12, .09, .045] : [.10 + .05 * t, .16 + .03 * t, .045];
          var A = p.clone().addScaledVector(side, -rw), B = p.clone().addScaledVector(side, rw), Nn = [nup.x, nup.y, nup.z]; if (prev) G.quad(prev[0].toArray(), prev[1].toArray(), B.toArray(), A.toArray(), Nn, g, [[t, 0], [t, 0], [t, 0], [t, 0]]); prev = [A, B];
          if (j > M * .13) { var ll = o.ll * Math.pow(Math.sin(PI * (.12 + .86 * t)), .7) * (t > .97 ? .6 : 1), w = o.lw || .047; [-1, 1].forEach(function (s) {
            var d = side.clone().multiplyScalar(s).addScaledVector(dir, .55 + .8 * t).addScaledVector(nup, .30 + rr(-.12, .12)).normalize(), droop = .42 + .25 * rnd(), l = ll * rr(.86, 1.06), b0 = p.clone(), m = b0.clone().addScaledVector(d, l * .55), e = m.clone().addScaledVector(d, l * .45); m.y -= droop * l * .14; e.y -= droop * l * .62;
            var wd = dir.clone().multiplyScalar(w), ln = new THREE.Vector3().crossVectors(d, dir).multiplyScalar(-s).normalize().lerp(new THREE.Vector3(Math.cos(az) * .4, .8, Math.sin(az) * .4), .35).normalize(), v = rr(.75, 1.2), c = old ? [.10 * v, .078 * v, .042 * v] : [.05 * v, .10 * v, .026 * v], c2 = old ? c : [.10 * v, .135 * v, .032 * v], LN = [ln.x, ln.y, ln.z], o0 = G.vert(b0.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(b0.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(e.toArray(), LN, c2, [t, 1]); G.x.push(o0, o0 + 1, o0 + 3, o0, o0 + 3, o0 + 2, o0 + 2, o0 + 3, o0 + 4); }); }
          p.addScaledVector(dir, L / M); dir.y -= (o.grav * (1.1 - .35 * el) + t * .035) * (24 / M); dir.normalize();
        }
      }
      return G.geometry();
    }

    /* ------------------------------------------------------------ cars: no make, no model. Body and glasshouse are lofted sections */
    function carGeo(o) {
      var body = new Geo(), dark = new Geo(), NS, NV = o.lo ? 6 : 11, i, j, L = o.L, wr = .335, ax = [-L / 2 + .86, L / 2 - .82];
      function lerpT(t, x) { for (var i = 0; i < t.length - 1; i++) if (x <= t[i + 1][0]) { var k = (x - t[i][0]) / (t[i + 1][0] - t[i][0]); k = k * k * (3 - 2 * k); return t[i][1] + (t[i + 1][1] - t[i][1]) * k; } return t[t.length - 1][1]; }
      function grid(G, fn, nu, nv, col) { var b = G.p.length / 3, P = []; for (var i = 0; i <= nu; i++) for (var j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv)); for (i = 0; i <= nu; i++) for (j = 0; j <= nv; j++) { var a = P[Math.min(nu, i + 1) * (nv + 1) + j], c = P[Math.max(0, i - 1) * (nv + 1) + j], d = P[i * (nv + 1) + Math.min(nv, j + 1)], e = P[i * (nv + 1) + Math.max(0, j - 1)], n = new THREE.Vector3(a[0] - c[0], a[1] - c[1], a[2] - c[2]).cross(new THREE.Vector3(d[0] - e[0], d[1] - e[1], d[2] - e[2])).normalize(), p = P[i * (nv + 1) + j]; if (n.lengthSq() < .5) n.set(Math.sign(p[0]), .05, 0); G.vert(p, [n.x, n.y, n.z], col, [i, j]); } for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { var k = b + i * (nv + 1) + j; G.x.push(k, k + nv + 1, k + nv + 2, k, k + nv + 2, k + 1); } fixN(G, b); }
      function fixN(G, b) { for (var i = b; i < G.p.length / 3; i++) { if (Math.abs(G.p[i * 3]) > L / 2 - .002) { G.n[i * 3] = Math.sign(G.p[i * 3]); G.n[i * 3 + 1] = .12; G.n[i * 3 + 2] = 0; continue; } var y = G.p[i * 3 + 1], z = G.p[i * 3 + 2], d = G.n[i * 3 + 2] * z + G.n[i * 3 + 1] * (y - .55); if (d < 0) { G.n[i * 3] *= -1; G.n[i * 3 + 1] *= -1; G.n[i * 3 + 2] *= -1; } } var A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), p = G.p; for (var t = G.x.length - 3; t >= 0 && G.x[t] >= b; t -= 3) { var a = G.x[t], e = G.x[t + 1], f = G.x[t + 2]; A.set(p[e * 3] - p[a * 3], p[e * 3 + 1] - p[a * 3 + 1], p[e * 3 + 2] - p[a * 3 + 2]); B.set(p[f * 3] - p[a * 3], p[f * 3 + 1] - p[a * 3 + 1], p[f * 3 + 2] - p[a * 3 + 2]); D.set(G.n[a * 3] + G.n[e * 3] + G.n[f * 3], G.n[a * 3 + 1] + G.n[e * 3 + 1] + G.n[f * 3 + 1], G.n[a * 3 + 2] + G.n[e * 3 + 2] + G.n[f * 3 + 2]); if (A.cross(B).dot(D) < 0) { G.x[t + 1] = f; G.x[t + 2] = e; } } }
      var hood = [[-L / 2, .60], [-L / 2 + .12, .70], [-L / 2 + .9, .80], [o.cowl, .92], [o.deck, .95], [L / 2 - .15, .90], [L / 2, .74]];
      function wid(x) { var e = Math.abs(x) / (L / 2); return .90 * (1 - .20 * Math.pow(e, 7)) * (1 - .05 * e * e); }
      function bot(x) { var y = .20; ax.forEach(function (a) { var r = wr + .055, d = r * r - (x - a) * (x - a); if (d > 0) y = Math.max(y, .335 + Math.sqrt(d)); }); return y; }
      var ST = [], sx, ra = wr + .055; for (i = 0; i <= (o.lo ? 10 : 26); i++) { sx = -L / 2 + L * i / (o.lo ? 10 : 26); if (!ax.some(function (a) { return Math.abs(sx - a) < ra + .03; })) ST.push(sx); } ax.forEach(function (a) { ST.push(a - ra - .012, a + ra + .012); var nk = o.lo ? 6 : 12; for (var k = 0; k <= nk; k++) ST.push(a - ra * .9999 * Math.cos(k / nk * PI)); }); ST.push(-L / 2 + .03, -L / 2 + .09, L / 2 - .03, L / 2 - .09); ST.sort(function (a, b) { return a - b; }); ST.unshift(-L / 2 - .001); ST.push(L / 2 + .001); NS = ST.length - 1;
      function sec(side) { return function (u, v) { var x = ST[Math.round(u * NS)], cap = Math.abs(x) > L / 2 ? 0 : 1, en = Math.max(0, 1 - (L / 2 - Math.abs(x)) / .14), w = wid(x) * (1 - .10 * en * en), t = lerpT(hood, x), b = Math.min(bot(x) + .05 * en * en, t - .1), sh = t - .10, y, z; if (v < .62) { var k = v / .62; y = b + (sh - b) * k; z = w * (.955 + .055 * Math.sin(PI * Math.min(1, (y - .15) / .72)) - .03 * Math.pow(k, 4)) + (Math.abs(k - .72) < .06 ? .012 : 0); } else { k = (v - .62) / .38; var a = k * PI / 2; y = sh + .10 * Math.sin(Math.min(1, k * 2.2) * PI / 2) + .03 * k; z = w * .98 * (1 - Math.pow(k, 2.1)); } return [x, y, side * z * cap]; }; }
      grid(body, function (u, v) { return sec(1)(u, 1 - v); }, NS, NV, [1, 1, 1]); grid(body, sec(-1), NS, NV, [1, 1, 1]);
      var roof = [[o.cowl, .90], [o.cowl + o.rake, 1.33], [o.cowl + o.rake + .5, 1.40], [o.roofEnd, 1.35], [o.deck, .93]];
      function cab(side) { return function (u, v) { var x = o.cowl + (o.deck - o.cowl) * u, t = lerpT(roof, x), k = (t - .9) / .5, w0 = .82, w1 = .60, y, z; if (v < .7) { var a = v / .7; y = .88 + (t - .06 - .88) * a; z = w0 + (w1 - w0) * a * Math.max(.0, k) + .03 * Math.sin(a * PI); } else { a = (v - .7) / .3; y = t - .06 + .06 * Math.sin(a * PI / 2); z = (w0 + (w1 - w0) * Math.max(0, k)) * (1 - a * a); } return [x, y, side * z]; }; }
      grid(dark, function (u, v) { return cab(1)(u, 1 - v); }, o.lo ? 12 : 30, o.lo ? 5 : 10, [.012, .014, .018]); grid(dark, cab(-1), o.lo ? 12 : 30, o.lo ? 5 : 10, [.012, .014, .018]);
      // painted roof skin and pillars, just proud of the glass
      function skin(u0, u1, v0, v1, nu, nv) { [1, -1].forEach(function (s) { grid(body, function (u, v) { var p = cab(s)(u0 + (u1 - u0) * u, s > 0 ? v1 + (v0 - v1) * v : v0 + (v1 - v0) * v); return [p[0], p[1] + .012, p[2] + s * .008]; }, nu, nv, [1, 1, 1]); }); }
      var U = function (x) { return (x - o.cowl) / (o.deck - o.cowl); }; skin(U(o.cowl + o.rake + .02), U(o.roofEnd - .02), .66, 1, 12, 6); skin(U(o.cowl + .0), U(o.cowl + o.rake + .1), .60, .70, 8, 2); skin(U(o.roofEnd - .25), .985, .0, .70, 8, 6); skin(U((o.cowl + o.rake + o.roofEnd) / 2 - .02), U((o.cowl + o.rake + o.roofEnd) / 2 + .05), .0, .68, 1, 6);
      ax.forEach(function (a) { [-1, 1].forEach(function (s) { var z = s * .80; if (o.lo) { dark.add(new THREE.CylinderGeometry(wr, wr, .2, 14), mat(a, wr, z, 0, 1, 1, 1, PI / 2), [.03, .03, .032]); return; } var T = new THREE.TorusGeometry(wr - .085, .092, 7, 20); dark.add(T, mat(a, wr - .003, z), [.014, .014, .015]); dark.add(new THREE.CylinderGeometry(wr - .1, wr - .1, .16, 22), mat(a, wr, z - s * .02, 0, 1, 1, 1, PI / 2), [.02, .02, .022]); for (var k = 0; k < 10; k++) { var an = k / 10 * 2 * PI; dark.add(new THREE.BoxGeometry(.19, .032, .025), mat(a + Math.cos(an) * .125, wr + Math.sin(an) * .125, z + s * .068, 0, 1, 1, 1, 0, an), [.5, .5, .52]); } dark.add(new THREE.TorusGeometry(wr - .115, .014, 4, 20), mat(a, wr, z + s * .075), [.6, .6, .62]); dark.add(new THREE.CylinderGeometry(.05, .05, .03, 10), mat(a, wr, z + s * .075, 0, 1, 1, 1, PI / 2), [.5, .5, .5]); dark.add(new THREE.CylinderGeometry(wr + .05, wr + .05, .5, 20, 1, true), mat(a, wr, s * .52, 0, 1, 1, 1, PI / 2), [.006, .006, .007]); }); });
      dark.box(0, .17, 0, L * .84, .12, 1.36, [.01, .01, .01]); dark.box(-L / 2 - .005, .30, 0, .03, .14, 1.0, [.012, .012, .014]); dark.box(-L / 2 - .004, .555, 0, .035, .075, .62, [.012, .012, .014]); [-1, 1].forEach(function (s) { dark.box(0, .20, s * .845, ax[1] - ax[0] - .82, .07, .05, [.015, .015, .016]); }); dark.box(L / 2 + .004, .28, 0, .04, .12, 1.2, [.012, .012, .014]); dark.box(L / 2 + .01, .46, 0, .03, .11, .46, [.6, .58, .5]);
      [-1, 1].forEach(function (s) { body.add(new THREE.SphereGeometry(.1, 10, 8), mat(o.cowl + .44, 1.0, s * .97, 0, .75, .62, 1.05), [1, 1, 1]); dark.box(.02, .70, s * .922, .15, .022, .03, [.5, .5, .5]); dark.box(L * .17, .70, s * .915, .15, .022, .03, [.5, .5, .5]); });
      return { body: body.geometry(), dark: dark.geometry(), L: L };
    }

    /* ============================================================ THE TOWN */
    var F$ = '600 $px ' + DECO, SC$ = '400 $px ' + SCRIPT, CD$ = '700 $px ' + COND, DI$ = '400 $px ' + DIDOT;
    var B = [
      building({ id: 'warwick', name: 'TENURE COURT MOTEL', x: -34, z: -1, w: 15, d: 11, floors: 3, wall: 0xe9b7a0, trim: 0xf6efe2, base: 0xd98f7d, r: [.3, 2.2], brow: .65, browNeon: { c: 'amber', k: 4.5 }, canNeon: 'amber', stripe: true, tank: true, shopC: [1, .5, .3] }),
      building({ id: 'stats', name: 'THE H-INDEX HOTEL', x: -12, z: -1, w: 16, d: 13, floors: 4, wall: 0xf3efe6, trim: 0x7fc9c4, base: 0xeae4d6, r: [2.4, 2.4], brow: .7, wrap: 3, browNeon: { c: 'cyan', k: 5, all: true }, pylon: 2.6, pyH: 3.4, pyNeon: 'pink', pyC: 0xf6d9d6, canNeon: 'pink', shopC: [1, .55, .5] }),
      building({ id: 'boston', name: 'THE GRAND NULL', x: 12, z: -1, w: 17, d: 13, floors: 5, wall: 0xf0a8b0, trim: 0xfaf1e6, base: 0xe08a98, r: [2.0, .3], brow: .5, balc: { every: 2, solid: false }, pylon: 2.2, pyH: 3, pyNeon: 'violet', browNeon: { c: 'violet', k: 5 }, canNeon: 'cyan', shopC: [.55, .5, 1] }),
      building({ id: 'bdi', name: 'BIG DATA LOUNGE', x: 36, z: -1, w: 15, d: 12, floors: 4, wall: 0xa9d8cf, trim: 0xf7f2e8, base: 0x7bb7ae, r: [2.2, .3], brow: .6, stripe: true, browNeon: { c: 'green', k: 4.5 }, canNeon: 'green', shopC: [.5, 1, .75] }),
      building({ id: 'brava', name: 'REJECTION BEACH CLUB', x: -30, z: 1, w: 15, d: 11, floors: 3, wall: 0xc9b6e4, trim: 0xf6efe6, base: 0xa892cc, r: [.3, 2.2], brow: .6, balc: { every: 2, solid: true }, browNeon: { c: 'violet', k: 4.5 }, canNeon: 'violet', shopC: [.8, .5, 1] }),
      building({ id: 'library', name: 'THE PLENARY PICTURE HOUSE', x: -6, z: 1, w: 16, d: 12, floors: 3, wall: 0xf4dfae, trim: 0xd9654f, base: 0xc9574a, r: [.3, .3], brow: .45, pylon: 3, pyH: 4, pyNeon: 'red', pyC: 0xd9654f, canNeon: 'amber', canopy: 2.6, shopC: [1, .5, .3], tank: true }),
      building({ id: 'server', name: 'THE COLD ROOM', x: 18, z: 1, w: 14, d: 11, floors: 3, wall: 0x9fc6e2, trim: 0xf4f1ea, base: 0x6d9cc0, r: [2.0, .3], brow: .6, stripe: true, browNeon: { c: 'blue', k: 5 }, canNeon: 'cyan', shopC: [.4, .8, 1] }),
      building({ id: 'post', name: 'POST OFFICE & POSTDOC EXCHANGE', x: 36, z: 1, w: 12, d: 10, floors: 2, wall: 0xf2c0b4, trim: 0xf8f3ea, base: 0xd98a7c, r: [2.0, .3], brow: .55, browNeon: { c: 'pink', k: 4.5 }, canNeon: 'pink', shopC: [1, .5, .6] })
    ];
    function by(id) { return B.filter(function (b) { return b.id === id; })[0]; }
    function onFront(b, cell, dx, y, h, k, off, colName, noHalo) { var z = b.front + b.dir * (off || .1), x = b.x + dx * b.dir, w = panel(letters, cell, x, y, z, b.yaw, h, k); if (y > b.H + .9) [-.22, .22].forEach(function (k2) { metal.box(x, y + h * k2, z - b.dir * .05, w * .9, .05, .05, hex(0x2a2830)); }); if (!noHalo) halo(x, y, b.front + b.dir * .015, b.yaw, w * 1.3, h * 2.6, nrgb(colName), .45); light(x, Math.min(y, 5), z + b.dir * 1.5, nrgb(colName), k * .28); }
    // the colour a blade throws on its own wall, bent round the corner with it
    function washed(b, dx, cy, w, h, col, k) {
      var P = b.P, a = P.seg('cl').s, e = P.seg('cr'), best = 1e9, sc = 0, N = 14, M = 8, i, j; for (var s = a; s < e.s + e.L; s += .05) { var q = P.at(s), d = Math.abs((q[0] - b.x) * b.dir - dx); if (d < best) { best = d; sc = s; } }
      function L(u, v) { var r = Math.min(1, Math.hypot(u, v) * 2), f = (1 - r) * (1 - r) * (1 + 2 * r) * k; return [col[0] * f, col[1] * f, col[2] * f]; }
      for (i = 0; i < N; i++) for (j = 0; j < M; j++) { var o = glow.p.length / 3; [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (c) { var u = c[0] / N - .5, v = c[1] / M - .5, p = P.at(sc + u * w); glow.vert([p[0] + p[2] * .02, cy + v * h, p[1] + p[3] * .02], [p[2], 0, p[3]], L(u, v), [0, 0]); }); glow.x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }
    // blade signs stand out from the wall and read along the street
    function blade(b, dx, y0, cell, h, colName, box) {
      var x = b.x + dx * b.dir, w = h * cell.a, z = b.front + b.dir * (.45 + w / 2), y = y0 + h / 2; metal.box(x, y0 - .12, z, .26, h + .24, w + .2, hex(box || 0x1b1830)); [0.2, .8].forEach(function (k) { metal.box(x, y0 + h * k, b.front + b.dir * .25, .08, .08, .7, hex(0x222222)); });
      [PI / 2, -PI / 2].forEach(function (yw) { panel(letters, cell, x + (yw > 0 ? .145 : -.145), y, z, yw, h, 3.2); }); var c = nrgb(colName), t = [c[0] * 2.7 + .12, c[1] * 2.7 + .12, c[2] * 2.7 + .12];
      [-1, 1].forEach(function (s) { [-1, 1].forEach(function (e) { tubes.box(x + s * .15, y0 - .06, z + e * (w / 2 + .04), .035, h + .12, .035, t); }); tubes.box(x + s * .15, y0 + h + .05, z, .035, .035, w + .1, t); tubes.box(x + s * .15, y0 - .09, z, .035, .035, w + .1, t); });
      light(x + 1, 4, z, c, 2.0); light(x - 1, 4, z, c, 2.0); washed(b, dx, y, 6.0, h * 1.6, c, .34);
    }
    light(5.2, 2.2, -10.6, [1, .62, .52], 5.0);                                  // hotel light falling on the faces of whoever comes up the street
    (function signs() {
      var b = by('stats'); onFront(b, neon('The h-index', SC$, NEON.pink, 190, 11), 0, b.H - 1.0 + 1.6, 1.9, 4.2, 1.0, 'pink'); blade(b, 6.9, 5.2, neonV('HOTEL', F$, NEON.cyan, 150), 6.2, 'cyan'); onFront(b, neon('NO SELF-CITATION IN THE POOL', F$, NEON.cyan, 74, 4, 6), 0, 4.05, .62, 3.6, 1.76, 'cyan', true);
      b = by('boston'); onFront(b, neon('THE GRAND NULL', F$, NEON.violet, 150, 8, 14), -4.6, b.H - .55 + 1.9, 1.7, 4.2, .2, 'violet'); blade(b, -7.6, 4.5, neonV('NULL', F$, NEON.violet, 150), 2.9, 'violet'); onFront(b, neon('we fail to reject anyone', SC$, NEON.cyan, 110, 6), 2.6, 4.12, .95, 3.6, 1.76, 'cyan', true);
      b = by('warwick'); blade(b, 6.2, 4.8, neonV('TENURE', F$, NEON.amber, 130), 6.0, 'amber', 0x2a1420); onFront(b, neon('MOTEL', F$, NEON.amber, 150, 9, 16), -2, b.H + 1.75, 1.7, 4, .1, 'amber', true); onFront(b, neon('NO VACANCY UNTIL SOMEONE DIES', F$, NEON.red, 70, 4, 4), -1, 4.05, .6, 3.6, 1.76, 'red', true);
      b = by('bdi'); onFront(b, neon('BIG DATA LOUNGE', F$, NEON.green, 130, 7, 10), 0, b.H + 1.6, 1.5, 4, .1, 'green', true); blade(b, -5, 4.8, neonV('n = 1', F$, NEON.green, 140), 4.6, 'green'); onFront(b, neon('bottomless n, small effects', SC$, NEON.pink, 105, 6), 0, 4.1, .9, 3.4, 1.76, 'pink', true);
      b = by('brava'); onFront(b, neon('Rejection Beach Club', SC$, NEON.pink, 170, 10), 0, b.H + 1.55, 1.7, 4, .1, 'pink', true); blade(b, -5.5, 4.8, neonV('CLUB', F$, NEON.violet, 150), 4.4, 'violet'); 
      b = by('library'); blade(b, 6.3, 5, neonV('PLENARY', F$, NEON.red, 130), 6.4, 'red', 0x2a1014); panel(boards, board(1500, 330, ['#fff3cf', '#f3d489'], [{ t: 'NOW SHOWING', s: .17, y: .15, c: '#b3202a', f: CD$, ls: 18 }, { t: 'MINOR REVISIONS 4', s: .36, y: .46, c: '#17151c', f: CD$, ls: 6 }, { t: 'THIS TIME IT\'S MAJOR', s: .24, y: .81, c: '#17151c', f: CD$, ls: 6 }]), b.x, 4.45, b.front + b.dir * 2.64, b.yaw, 1.5, 1.9);
      b = by('server'); onFront(b, neon('THE COLD ROOM', F$, NEON.blue, 140, 8, 14), 0, b.H + 1.6, 1.6, 4.4, .1, 'blue', true); blade(b, 5.6, 4.8, neonV('OPEN', F$, NEON.cyan, 150), 4.4, 'cyan');
      b = by('post'); onFront(b, neon('Postdoc Exchange', SC$, NEON.pink, 160, 9), 0, b.H + 1.5, 1.6, 4, .1, 'pink', true); onFront(b, neon('PAWN & SIGNIFICANCE   STARS BOUGHT ***', F$, NEON.amber, 74, 4, 3), 0, 4.05, .6, 3.4, 1.76, 'amber', true);
      // rooftop billboards
      function bill(b, dx, dz, yaw, cell, h) { var x = b.x + dx, z = b.front - b.dir * dz, y = b.H + 1.6 + h / 2, w = h * cell.a, c = Math.cos(yaw), s = Math.sin(yaw); metal.box(x - s * .14, y - h / 2 - .12, z - c * .14, w + .24, h + .24, .2, hex(0x25222a), yaw); panel(boards, cell, x, y, z, yaw, h, 1.35); for (var i = -2; i <= 2; i++) metal.box(x + c * i * w / 5 - s * .35, b.H, z - s * i * w / 5 - c * .35, .12, 1.7 + h * .5, .12, hex(0x2b2b2b), yaw); }
      bill(by('warwick'), 1, 5, 1.12, board(1100, 480, ['#ffd23c', '#f0a51e'], [{ t: 'REJECTED?', s: .34, y: .27, c: '#1a1422', f: CD$ }, { t: 'You may be entitled to resubmit.', s: .125, y: .56, c: '#1a1422', f: F$ }, { t: 'CALL NOW   0800 APPEALS', s: .15, y: .80, c: '#b3141f', f: CD$, ls: 5 }]), 3.6);
      bill(by('bdi'), -1, 6, .9, board(1100, 480, ['#ff6fa6', '#8c2f9c'], [{ t: 'OPEN ACCESS', s: .28, y: .30, c: '#fff6e8', f: DI$, ls: 6 }, { t: 'the beach is free. the towel is \u00a32,900.', s: .115, y: .62, c: '#fff6e8', f: F$ }, { t: 'VICE-CHANCELLOR CITY TOURISM', s: .075, y: .86, c: '#ffd9e8', f: F$, ls: 6 }]), 3.6);
      bill(by('server'), -1, 6, PI * .62, board(1100, 480, ['#1fb7b4', '#0b4a6b'], [{ t: 'p = 0.051', s: .34, y: .32, c: '#fffbe9', f: DI$, ls: 4 }, { t: 'TRENDING TOWARD SIGNIFICANCE SINCE 1925', s: .095, y: .64, c: '#fffbe9', f: CD$, ls: 5 }, { t: 'a public health message', s: .075, y: .85, c: '#cdeff0', f: F$ }]), 3.4);
    })();
    // the city sign, on the median, facing up the street
    (function () {
      var x = -8.6, z = -1.7, yaw = 1.75, c = Math.cos(yaw), s = Math.sin(yaw); function at(a, o) { return [x + a * c + o * s, z - a * s + o * c]; }
      var p = at(0, 0); signG.box(p[0], .1, p[1], 6.6, .8, .9, hex(0xf3ece0), yaw); signG.box(p[0], .9, p[1], 6.6, 2.1, .4, hex(0x0f2a33), yaw); signG.box(p[0], 3.0, p[1], 5.2, .28, .46, hex(0xf6efe4), yaw); signG.box(p[0], 3.28, p[1], 3.8, .28, .46, hex(0xf3b2ba), yaw); signG.box(p[0], 3.56, p[1], 2.2, .28, .46, hex(0xf6efe4), yaw);
      var a = at(0, .24), t = neon('Welcome to', SC$, NEON.white, 110, 6); panel(letters, t, a[0], 2.68, a[1], yaw, .72, 3.2); panel(letters, neonH('VICE-CHANCELLOR', '#ffdfae', 96, .20), a[0], 2.13, a[1], yaw, .92, 3.4); panel(letters, neonH('CITY', NEON.cyan, 96, .62), a[0], 1.55, a[1], yaw, .84, 3.6); panel(letters, neon('twinned with Administration', F$, NEON.white, 60, 3, 2), a[0], 1.08, a[1], yaw, .42, 2.4);
      halo(a[0] - s * .02, 1.9, a[1] - c * .02, yaw, 7, 2.6, [1, .72, .42], .35); light(x + 1.8 * s, 1.6, z + 1.8 * c, [1, .75, .5], 2.0);
      var e = at(3.32, .22), f = at(-3.32, .22), h = [1.2, 4.6, 5]; tubes.box(e[0], .92, e[1], .05, 2.05, .05, h, yaw); tubes.box(f[0], .92, f[1], .05, 2.05, .05, h, yaw);
    })();

    /* ------------------------------------------------------------ kerbs, pavements, median. kind: 0 road 1 pavement 2 plaza 3 grass 4 sand */
    var gp = [], gk = [], gx = []; function plate(x0, z0, x1, z1, y, kind, y2) { var i = gp.length / 3; y2 = y2 === undefined ? y : y2; gp.push(x0, y, z0, x1, y, z0, x1, y2, z1, x0, y2, z1); for (var k = 0; k < 4; k++) gk.push(kind); gx.push(i, i + 3, i + 2, i, i + 2, i + 1); }
    var K = .14, PX = 16;
    plate(-50, -14, 90, -6, 0, 0); plate(-50, 6, 90, 14, 0, 0); plate(-58, -190, -50, 32, 0, 0);                             // streets and the beach road
    plate(-50, -31, 90, -14, K, 1); plate(-50, -39, 260, -31, 0, 0); plate(-50, -190, 260, -39, K, 1); plate(90, -31, 260, 30, K, 1);
    plate(-50, 14, 90, 30, K, 1); plate(-PX, -6, PX, 6, K, 2); plate(-46, -6, -PX, 6, K, 3); plate(PX, -6, 46, 6, K, 3); plate(-50, -6, -46, 6, 0, 0); plate(46, -6, 90, 6, K, 1);
    plate(-62, -190, -58, 34, K, 1); plate(-62, 30, 260, 34, K, 1);                                                          // promenades
    plate(-62, 34, 260, 48, .05, 4, -1.3); plate(-76, -190, -62, 34, .05, 4); plate(-76, 34, -62, 48, .05, 4);
    (function () { for (var i = 0; i < gp.length / 3; i++) if (gk[i] === 4 && gp[i * 3] < -73) gp[i * 3 + 1] = -1.3; gp[gp.length - 3 * 2 + 1] = -1.3; })();                       // the beach falls away under the water
    function kerb(x0, z0, x1, z1) { var w = x1 - x0, d = z1 - z0; wall.box((x0 + x1) / 2, -.05, (z0 + z1) / 2, Math.max(w, .16), K + .055, Math.max(d, .16), hex(0x8d877e)); }
    kerb(-50, -14, 90, -14); kerb(-50, 14, 90, 14); kerb(-46, -6, 90, -6); kerb(-46, 6, 90, 6); kerb(-46, -6, -46, 6); kerb(-50, -31, -50, -14); kerb(-50, 14, -50, 30); kerb(-58, -190, -58, 30); kerb(-50, -31, 90, -31); kerb(-50, -39, 260, -39);
    // low sea wall, scalloped like a promenade
    wall.box(-62, K, -78, .45, .75, 224, hex(0xe9dfd0)); wall.box(-62, K + .75, -78, .6, .1, 224, hex(0xf7efe2)); wall.box(100, K, 34, 320, .75, .45, hex(0xe9dfd0)); wall.box(100, K + .75, 34, 320, .1, .6, hex(0xf7efe2));

    /* ------------------------------------------------------------ fountain: a normal distribution in bronze over uplit water */
    (function () {
      function lathe(pts) { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 48); }
      wall.add(lathe([[2.9, 0], [2.9, .12], [2.7, .16], [2.7, .52], [2.85, .56], [2.85, .66], [2.4, .66], [2.38, .3]]), mat(0, K, 0), hex(0xe6d8c6)); wall.add(lathe([[.01, .3], [.42, .3], [.3, .6], [.24, 1.0], [1.0, 1.16], [1.06, 1.26], [.98, 1.27], [.9, 1.2], [.01, 1.18]]), mat(0, K, 0), hex(0xe6d8c6));
      var pts = [], bell = mat(0, K + 1.72, 0, 1.25), bz = hex(0xc07f45), c1 = Math.cos(1.25), s1 = Math.sin(1.25), i, x; function gs(x) { return 2.0 * Math.exp(-x * x * 1.25); }
      for (i = 0; i <= 60; i++) { x = -2.2 + 4.4 * i / 60; pts.push(new THREE.Vector3(x, gs(x) + .13, 0)); } metal.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .045, 8), bell, bz); tubes.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .016, 5), mat(0, K + 1.72, 0, 1.25).multiply(new THREE.Matrix4().makeTranslation(0, .055, 0)), [4.2, 1.9, .55]);
      metal.box(0, K + 1.64, 0, 4.5, .1, .34, bz, 1.25); for (i = -6; i <= 6; i++) { x = i * .34; metal.box(x * c1, K + 1.74, -x * s1, .27, Math.max(.05, gs(x) * (1 + .12 * Math.sin(i * 5.1)) - .06), .22, bz, 1.25); } wall.add(new THREE.CylinderGeometry(.14, .22, .6, 16), mat(0, K + 1.4, 0), hex(0xe6d8c6));
      tubes.add(new THREE.TorusGeometry(2.36, .03, 6, 60), mat(0, K + .33, 0, 0, 1, 1, 1, PI / 2), [.7, 3.8, 4.4]); light(0, 1.2, 0, [.5, .75, .9], .8);
    })();
    var jets = new Geo(); (function () { for (var i = 0; i < 16; i++) { var a = i / 16 * 2 * PI, p = []; for (var j = 0; j <= 10; j++) { var t = j / 10; p.push(new THREE.Vector3(Math.cos(a) * (2.25 - 1.35 * t), K + .4 + 2.3 * t * (1 - t) * 1.2 + .75 * t, Math.sin(a) * (2.25 - 1.35 * t))); } jets.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, .022, 5), M4.identity(), [.55, .95, 1.05]); } })();

    /* ------------------------------------------------------------ street furniture */
    function lamp(x, z, dirs) { // twin-globe deco standard
      metal.add(new THREE.CylinderGeometry(.055, .085, 4.6, 10), mat(x, K + 2.3, z), hex(0x1d3b3a)); metal.add(new THREE.CylinderGeometry(.14, .2, .7, 10), mat(x, K + .35, z), hex(0x1d3b3a)); metal.box(x, K + 4.35, z, .06, .06, 1.3, hex(0x1d3b3a)); [-1, 1].forEach(function (s) { tubes.add(new THREE.SphereGeometry(.2, 16, 12), mat(x, K + 4.68, z + s * .6), [5.2, 3.3, 1.75]); metal.add(new THREE.CylinderGeometry(.1, .06, .14, 8), mat(x, K + 4.46, z + s * .6), hex(0x1d3b3a)); }); light(x, 4.4, z, [1, .64, .34], 2.6);
    }
    [-40, -28, -16.6, 16.6, 28, 40].forEach(function (x) { lamp(x, -5.4); lamp(x, 5.4); }); [-46, -22, 1, 24, 48].forEach(function (x) { lamp(x, -14.7); lamp(x, 14.7); }); for (var li = -120; li < 30; li += 24) lamp(-60, li);
    function bench(x, z, yaw) { for (var i = 0; i < 4; i++) metal.box(x + Math.sin(yaw) * (i * .13 - .2), K + .44, z + Math.cos(yaw) * (i * .13 - .2), 1.8, .04, .1, hex(0x7a4a2c), yaw); for (i = 0; i < 3; i++) metal.box(x - Math.sin(yaw) * .28, K + .58 + i * .14, z - Math.cos(yaw) * .28, 1.8, .1, .035, hex(0x7a4a2c), yaw); [-.75, .75].forEach(function (a) { metal.box(x + Math.cos(yaw) * a, K, z - Math.sin(yaw) * a, .06, .45, .5, hex(0x222222), yaw); metal.box(x + Math.cos(yaw) * a - Math.sin(yaw) * .3, K, z - Math.sin(yaw) * a - Math.cos(yaw) * .3, .06, .98, .05, hex(0x222222), yaw); }); }
    bench(-6, -4.6, 0); bench(6, 4.6, PI); bench(7, -4.4, 0); bench(-7, 4.4, PI); bench(12, -4.6, 0);
    function parasol(x, z, col) { metal.add(new THREE.CylinderGeometry(.025, .025, 2.4, 6), mat(x, K + 1.2, z), hex(0xdddddd)); var g = new THREE.ConeGeometry(1.25, .5, 8, 1, true); wall.add(g, mat(x, K + 2.35, z, .4), hex(col)); small.add(new THREE.CylinderGeometry(.42, .42, .03, 18), mat(x, K + .74, z), hex(0xf2ede4)); small.add(new THREE.CylinderGeometry(.03, .2, .74, 8), mat(x, K + .37, z), hex(0x333333)); var CH = hex(0x3f7f7c, .8); [0, 2.1, 4.2].forEach(function (a) { var cx = x + Math.cos(a) * .72, cz = z + Math.sin(a) * .72; small.box(cx, K + .43, cz, .4, .03, .4, CH, -a); [.12, .24, .36].forEach(function (h) { small.box(cx + Math.cos(a) * (.2 + h * .12), K + .43 + h, cz + Math.sin(a) * (.2 + h * .12), .02, .07, .38, CH, -a); }); [-.18, .18].forEach(function (o) { small.box(cx + Math.cos(a) * .22 - Math.sin(a) * o, K + .43, cz + Math.sin(a) * .22 + Math.cos(a) * o, .025, .44, .025, CH, -a); }); [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { small.box(cx + i * .16, K, cz + j * .16, .025, .44, .025, hex(0x999999)); }); }); }); }
    [[-8, -15.6, 0xf08aa0], [-11.6, -15.7, 0xf4efe4], [-15.2, -15.6, 0xf08aa0], [8, -15.6, 0x6fc3c0], [32, -15.6, 0x8ed8c0], [36, -15.7, 0xf4efe4], [-27, 15.6, 0xb79be0], [15, 15.6, 0x7fb4dc]].forEach(function (p) { parasol(p[0], p[1], p[2]); });
    // PREPRINT BEACH: lifeguard hut, loungers, parasols
    (function beach() {
      var x = -66.5, z = -7.2, i; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { wall.box(x + p[0] * .95, -.9, z + p[1] * .95, .16, 2.4, .16, hex(0xf4efe4)); }); wall.box(x, 1.45, z, 2.9, .14, 2.9, hex(0xf4efe4)); wall.box(x, 1.59, z, 1.8, 1.7, 1.8, hex(0xf2879c)); wall.box(x + .02, 1.59, z, 1.84, .5, 1.84, hex(0x7fd0c8)); wall.add(new THREE.ConeGeometry(1.75, .75, 4), mat(x, 3.66, z, PI / 4), hex(0xf6e7a8)); metal.box(x + .92, 2.3, z, .04, .7, 1.1, hex(0x15202a));
      for (i = -1; i <= 1; i += 2) { metal.box(x, 2.35, z + i * 1.4, 2.8, .05, .05, hex(0xf4efe4)); metal.box(x + i * 1.4, 2.35, z, .05, .05, 2.8, hex(0xf4efe4)); [-1.4, 0, 1.4].forEach(function (a) { metal.box(x + a, 1.6, z + i * 1.4, .05, .8, .05, hex(0xf4efe4)); }); }
      panel(boards, board(760, 220, ['#fdf3df', '#f3dcb4'], [{ t: 'PREPRINT BEACH', s: .40, y: .34, c: '#c2185b', f: CD$, ls: 6 }, { t: 'no lifeguard, no peer review', s: .2, y: .76, c: '#17333a', f: F$ }]), x + 1.5, 4.5, z, PI / 2, .85, .8); metal.box(x + 1.42, 3.4, z - 1, .06, 1.5, .06, hex(0x333333)); metal.box(x + 1.42, 3.4, z + 1, .06, 1.5, .06, hex(0x333333));
      for (i = 0; i < 26; i++) { var w = i < 14, bx = w ? -65.2 + (i % 2) * 1.6 : -40 + (i - 14) * 7.5, bz = w ? -34 + i * 4.2 + (i > 5 ? 6 : 0) : 36.4, a = w ? PI / 2 : 0, y = -.18; if (w && Math.abs(bz - z) < 3) continue; small.box(bx, y + .3, bz, .62, .06, 1.5, hex(0xf4efe4), a); small.box(bx + (w ? .85 : 0), y + .33, bz - (w ? 0 : .85), .62, .5, .06, hex(pick([0xf08aa0, 0x7fd0c8, 0xf4efe4])), a); if (i % 3 === 0) { metal.add(new THREE.CylinderGeometry(.025, .025, 2.3, 6), mat(bx + .7, y + 1.1, bz + .8), hex(0xeeeeee)); wall.add(new THREE.ConeGeometry(1.2, .42, 10, 1, true), mat(bx + .7, y + 2.25, bz + .8, 0, 1, 1, 1, .1), hex(pick([0xf08aa0, 0xf6e7a8, 0x7fd0c8, 0xb79be0]))); } }
    })();
    // bins, planters, hydrants
    [[-20, -14.8], [3, -14.8], [22, 14.8], [-3, 14.8]].forEach(function (p) { small.add(new THREE.CylinderGeometry(.27, .24, .85, 14), mat(p[0], K + .42, p[1]), hex(0x2f5d5a)); small.add(new THREE.CylinderGeometry(.3, .3, .07, 14), mat(p[0], K + .88, p[1]), hex(0x20302f)); });
    var bushes = []; [-30, 30].forEach(function (c) { for (var x = c - 13; x < c + 13; x += 1.1) [-5.15, 5.15].forEach(function (z) { if (Math.abs(x + 40) < .6 || Math.abs(x - 40) < .6 || Math.abs(Math.abs(x) - 28) < .6) return; bushes.push([x + rr(-.1, .1), K - .1, z + rr(-.1, .1), rr(.6, .78)]); }); }); for (var bi = 0; bi < 34; bi++) bushes.push([(rnd() < .5 ? -1 : 1) * rr(19, 44), K - .05, rr(-3.6, 3.6), rr(.5, 1.25)]); [-13, 13].forEach(function (x) { [-3.4, 3.4].forEach(function (z) { wall.add(new THREE.CylinderGeometry(1.25, 1.1, .6, 24), mat(x, K + .3, z), hex(0xe9dccb)); for (var i = 0; i < 5; i++) bushes.push([x + rr(-.6, .6), K + .5, z + rr(-.6, .6), rr(.55, .8)]); }); });
    [-23, -1, 24].forEach(function (x) { for (var i = 0; i < 7; i++) { bushes.push([x + rr(-2.4, 2.4), K - .05, NZ - rr(.5, 9), rr(.7, 1.4)]); bushes.push([x + rr(-2.4, 2.4) + 4, K - .05, SZ + rr(.5, 9), rr(.7, 1.4)]); } });

    /* ------------------------------------------------------------ new year's leftovers: banner, bunting, bulbs, balloons, bottles */
    function sag(a, b, d, n, fn) { for (var i = 0; i <= n; i++) { var t = i / n; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - d * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, t, i); } }
    var CONF = [0xff4f8b, 0x25d0e6, 0xffc93c, 0xf4f0ff, 0x9b6bff, 0x4be3a0, 0xff7a3d];
    function wire(a, b, d) { var p = []; sag(a, b, d, 14, function (x, y, z) { p.push(new THREE.Vector3(x, y, z)); }); metal.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, .012, 4), M4.identity(), hex(0x111111)); }
    function bulbs(a, b, d, n) { wire(a, b, d); sag(a, b, d, n, function (x, y, z, t, i) { if (i && i < n) tubes.add(new THREE.SphereGeometry(.05, 7, 5), mat(x, y - .07, z), [6, 3.6, 1.5]); }); for (var i = 1; i < 4; i++) light(a[0] + (b[0] - a[0]) * i / 4, 4.6, a[2] + (b[2] - a[2]) * i / 4, [1, .62, .3], .45); }
    function bunting(a, b, d, n) { wire(a, b, d); sag(a, b, d, n, function (x, y, z, t, i) { var c = hex(CONF[i % 7], .8), dx = (b[0] - a[0]) / n * .4, dz = (b[2] - a[2]) / n * .4, L = Math.hypot(dx, dz), N = [dz / L, 0, -dx / L], o = small.vert([x - dx, y, z - dz], N, c, [0, 0]); small.vert([x + dx, y, z + dz], N, c, [1, 0]); small.vert([x + rr(-.05, .05), y - .36, z + rr(-.05, .05)], N, c, [0, 1]); small.x.push(o, o + 1, o + 2); }); }
    bulbs([-16.6, 4.7, -5.4], [-22, 4.7, -14.7], .7, 16); bulbs([-28, 4.7, -5.4], [-22, 4.7, -14.7], .7, 18); bulbs([16.6, 4.7, -5.4], [24, 4.7, -14.7], .7, 18); bulbs([-16.6, 4.7, -5.4], [-16.6, 4.7, 5.4], .8, 18); bulbs([16.6, 4.7, -5.4], [16.6, 4.7, 5.4], .8, 18); bulbs([-40, 4.7, -5.4], [-46, 4.7, -14.7], .7, 16); bunting([-16.6, 4.4, 5.4], [1, 4.4, 14.7], .7, 34); bunting([1, 4.4, -14.7], [-16.6, 4.4, -5.4], .8, 34); bunting([28, 4.5, -5.4], [24, 4.5, -14.7], .5, 18); bunting([28, 4.5, -5.4], [48, 4.5, -14.7], .8, 34);
    (function banner() { var c = board(1700, 200, ['#fbf4e6', '#efe2cc'], [{ t: 'HAPPY NEW YEAR*', s: .56, y: .42, c: '#c2185b', f: F$, ls: 16 }, { t: '* not significant after correction for multiple years', s: .15, y: .85, c: '#2a2438', f: F$, ls: 2 }]), a = [-9.5, 6.0, -5.4], b = [-9.5, 6.0, -16.4], n = 20, W = 8.6, H = W / c.a; metal.add(new THREE.CylinderGeometry(.05, .07, 6.3, 8), mat(a[0], 3.1, a[2]), hex(0x2a2a2a)); wire(a, b, .3);
      for (var i = 0; i < n; i++) { var P = [], U = []; [i / n, (i + 1) / n].forEach(function (t) { var z = -6.6 - W * t, y = 5.98 - .32 * 4 * t * (1 - t), x = -9.5 + .12 * Math.sin(t * 9); P.push([x, y - H, z + 0], [x, y, z]); U.push([c.u0 + (c.u1 - c.u0) * t, c.v0], [c.u0 + (c.u1 - c.u0) * t, c.v1]); }); boards.quad(P[0], P[2], P[3], P[1], [1, 0, 0], [.62, .55, .60], [U[0], U[2], U[3], U[1]]); } })();
    function balloonsAt(x, y, z, n) { for (var i = 0; i < n; i++) { var c = hex(pick(CONF)), bx = x + rr(-.35, .35), by_ = y + rr(-.2, .5), bz = z + rr(-.35, .35); metal.add(new THREE.SphereGeometry(.17, 18, 14), mat(bx, by_, bz, 0, 1, 1.2, 1), c); wire([bx, by_ - .2, bz], [x, y - 1.3, z], 0); } }
    balloonsAt(16.6, 3.2, -5.4, 7); balloonsAt(1, 3.1, -14.7, 7); balloonsAt(-16.6, 3.2, -5.4, 6); balloonsAt(-22, 3.1, -14.7, 7); balloonsAt(24, 3.2, -14.7, 8);
    for (var bo = 0; bo < 16; bo++) { var bx = rr(-20, 26), bz = rnd() < .7 ? -rr(12.2, 13.8) : -rr(6.2, 8), by0 = bz < -14 || bz > -6 ? K : 0; metal.add(new THREE.LatheGeometry([[0, 0], [.045, .005], [.046, .19], [.016, .26], [.016, .32], [0, .32]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 12), mat(bx, by0 + .045, bz, rnd() * 6, 1, 1, 1, 0, PI / 2), hex(0x0f3d20)); }

    lap('town');
    /* ------------------------------------------------------------ materials */
    var scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 1, 1000);
    // CPU light field: irradiance from every registered light, on a floor plan. Called last, when every lamp is registered; materials pick it up when they first compile
    function buildField() {
      var W = 360, H = 208, d = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat; var acc = new Float32Array(W * H * 3);
      lights.forEach(function (l) { var R = 17, x0 = Math.max(0, Math.floor((l.x - R - FX0) / FW * W)), x1 = Math.min(W - 1, Math.ceil((l.x + R - FX0) / FW * W)), z0 = Math.max(0, Math.floor((l.z - R - FZ0) / FD * H)), z1 = Math.min(H - 1, Math.ceil((l.z + R - FZ0) / FD * H)), y = Math.max(1.2, l.y); for (var j = z0; j <= z1; j++) for (var i = x0; i <= x1; i++) { var dx = FX0 + (i + .5) / W * FW - l.x, dz = FZ0 + (j + .5) / H * FD - l.z, r2 = dx * dx + dz * dz, e = l.k * 9 * y / Math.pow(r2 + y * y, 1.5) * Math.max(0, 1 - r2 / (R * R)), o = (j * W + i) * 3; acc[o] += l.c[0] * e; acc[o + 1] += l.c[1] * e; acc[o + 2] += l.c[2] * e; } });
      for (var i = 0; i < W * H; i++) { for (var k = 0; k < 3; k++) d[i * 4 + k] = h(Math.min(acc[i * 3 + k], 60)); d[i * 4 + 3] = h(1); }
      var t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, HALF); t.minFilter = t.magFilter = LIN; t.needsUpdate = true; fieldTex.value = t; giveField();
    }
    // environment light, from the sky plus a dark street with a little neon in it
    var pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), eSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat); eSky.frustumCulled = false; eSky.renderOrder = 10; es.add(eSky);
    (function () { function b(x, y, z, w, h, d, c) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), fog: false })); m.position.set(x, y, z); es.add(m); } b(0, -1.5, 0, 80, .2, 80, [.10, .065, .085]); b(0, 1.2, -14, 34, 5, 1, [.34, .19, .18]); b(-4, 2.2, -13.4, 6, .5, .2, [4, .8, 2]); b(8, 2.6, -13.4, 6, .3, .2, [.5, 3, 4]); b(2, .3, -13.4, 26, 1.1, .2, [1.5, .85, .5]); b(8, 1.6, 17, 40, 4, 1, [.20, .12, .16]); b(4, .4, 16.4, 26, 1, .2, [1.2, .7, .5]); })();
    skyMat.uniforms.uDisc.value = 0; var env = pm.fromScene(es, 0, .1, 200).texture; skyMat.uniforms.uDisc.value = 1; scene.environment = env; pm.dispose();

    // The town is Lambert plus an analytic sky ambient (nyAmb, fitted by eye to env) plus its own explicit reflections: two thirds of the cost of the full PBR path here was reflections nobody could see. People keep MeshStandardMaterial and env
    function std(o, hook, pbr) { var m = pbr ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial(o); if (hook) { m.onBeforeCompile = function (s) { hook(s); }; m.customProgramCacheKey = function () { return hook.key || (hook.key = 'ny' + Math.random()); }; } return m; }
    var WP = 'vec3 wP=cameraPosition-vViewPosition*mat3(viewMatrix);';
    var mWall = std({ vertexColors: true, normalMap: tStuc, normalScale: new THREE.Vector2(.55, .55) }, function (s) {
      s.uniforms.tNoise = { value: tNoise }; s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvNormalMapUv=uv*.45;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise;').replace('#include <color_fragment>', '#include <color_fragment>\n' + WP +
        'vec4 a_=texture2D(tNoise,vNormalMapUv*.31),b_=texture2D(tNoise,vec2(vNormalMapUv.x*.62,vNormalMapUv.y*.05));float rain=smoothstep(.45,.75,b_.g)*.20*smoothstep(.35,.6,a_.r);float low=smoothstep(1.6,.1,wP.y)*(.35+.4*a_.g);' +
        'diffuseColor.rgb*=(.80+.36*a_.r)*(1.-rain*(.5+.8*a_.r))*(1.-.75*low);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.78,.66),smoothstep(.5,.75,a_.g)*.5);');
    });
    function coat(k0, sel, extra) { return function (s) { s.uniforms.tSky = uSky; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSky;\n' + SKYFN).replace('#include <opaque_fragment>', '{vec3 wn=normalize(normal*mat3(viewMatrix)),wv=normalize(-vViewPosition*mat3(viewMatrix)),rf=reflect(wv,wn);float F=' + k0 + '+(1.-' + k0 + ')*pow(1.-max(dot(-wv,wn),0.),4.);vec3 e=texture2D(tSky,skyUv(vec3(rf.x,max(rf.y,.004),rf.z))).rgb;float gnd=smoothstep(.10,-.02,rf.y);e=mix(e,vec3(.05,.038,.06)+nyFlat(cameraPosition-vViewPosition*mat3(viewMatrix)+rf*2.5)*.03,gnd);float pl=' + (sel || '0.') + ';outgoingLight=outgoingLight*(1.-F)+min(e,vec3(9.))*F*(1.-pl);' + (extra || '') + '}\n#include <opaque_fragment>'); }; }
    var mMetal = std({ vertexColors: true, side: THREE.DoubleSide }, coat('.10'));
    var mSmall = std({ vertexColors: true, side: THREE.DoubleSide });
    var mGlow = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    var mTube = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    var mLet = new THREE.MeshBasicMaterial({ vertexColors: true, map: canTex(neonA.c, true), blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    mLet.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat m_=max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b));gl_FragColor=vec4(outgoingLight,smoothstep(.25,.7,m_)*.92);'); };
    var mBoard = new THREE.MeshBasicMaterial({ vertexColors: true, map: canTex(boardA.c, true), side: THREE.DoubleSide });
    function add(geo, m, o) { o = o || {}; var k = new THREE.Mesh(geo.geometry ? geo.geometry() : geo, m); k.name = o.name || ''; k.castShadow = !!o.cast; k.receiveShadow = !!o.recv; k.matrixAutoUpdate = false; if (o.main) k.layers.set(1); if (o.order) k.renderOrder = o.order; k.frustumCulled = o.cull !== undefined ? o.cull : false; scene.add(k); return k; }

    // windows: a ray-cast room behind each pane, plus the sky in the glass
    var mGlass = new THREE.ShaderMaterial({ fog: false, uniforms: { tSky: uSky, tNoise: { value: tNoise } },
      vertexShader: 'attribute vec4 aRoom;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;void main(){vR=aRoom;vU=uv;vN=normal;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + SKYFN + HAZE + 'uniform sampler2D tSky,tNoise;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;\n' + [
        'void main(){vec3 N=normalize(vN),T=vec3(N.z,0.,-N.x),V=normalize(vP-cameraPosition);float sd=vR.z,shop=step(.5,vR.w);vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));',
        ' float pad=mix(.7,.25,shop);vec3 R=vec3(vR.x+pad*2.,mix(2.75,3.4,shop),mix(4.2,6.5,shop)),p=vec3(vU.x+pad,vU.y+mix(.82,.45,shop),0.);',
        ' vec3 tt=(mix(vec3(0.),R,step(0.,d))-p)/d;float t=min(tt.x,min(tt.y,tt.z));vec3 h=p+d*t;vec3 r=vec3(h12(vec2(sd*91.7,3.)),h12(vec2(sd*37.1,7.)),h12(vec2(sd*11.3,13.)));',
        ' float lit=shop>.5?1.:step(.50,r.x);vec3 lc=r.y<.62?vec3(1.,.60,.28):(r.y<.80?vec3(1.,.42,.40):(r.y<.92?vec3(.35,.62,1.):vec3(.8,.35,1.)));if(shop>.5)lc=mix(vec3(1.,.62,.32),lc,.35);',
        ' vec3 lamp=vec3(R.x*.5,R.y-.35,R.z*.55);float ld=length(h-lamp);vec3 alb=mix(vec3(.62,.52,.44),vec3(.40,.50,.52),r.z);',
        ' float side=step(tt.x,t+1e-4);if(shop>.5&&side>.5){alb=mix(vec3(.30,.17,.11),vec3(.42,.30,.30),r.z);alb*=.7+.3*step(.06,fract(h.z*.9));alb=mix(alb,vec3(.09,.05,.035)*(.7+.5*step(.12,fract(h.z*2.7))),step(h.y,1.15));vec2 fq=vec2(fract(h.z*.62)-.5,h.y-1.95);float fr=step(abs(fq.x),.33)*step(abs(fq.y),.36),pi=step(abs(fq.x),.29)*step(abs(fq.y),.32);float ps=h12(vec2(floor(h.z*.62),sd*50.));alb=mix(alb,vec3(.03),fr);vec3 pa=mix(vec3(.55,.42,.30),vec3(.10,.17,.20),step(.5,ps)),pb=mix(vec3(.45,.10,.10),vec3(.55,.33,.12),step(.5,fract(ps*7.)));alb=mix(alb,mix(pa,pb,fract(ps*23.)<.4?step(length(fq-vec2(0.,(ps-.5)*.2)),.1+.14*fract(ps*13.)):fract(ps*23.)<.7?step(fq.y+.25*sin(fq.x*9.+ps*9.)*fract(ps*5.),(ps-.5)*.3):step(.5,fract(fq.x*(3.+4.*ps)+ps*fq.y*6.))),pi);} if(tt.z<=t+1e-4){vec2 w=h.xy;float pic=step(abs(w.x-R.x*(.3+.4*r.y)),.42)*step(abs(w.y-1.65),.3);alb=mix(alb,vec3(.10,.13,.2)+.3*vec3(r.z,r.x,r.y),pic);float sofa=step(w.y,.82-.12*step(.5,fract(w.x*1.1+r.x)))*step(.4,w.x)*step(w.x,R.x-.4);alb=mix(alb,vec3(.10,.05,.06),sofa);',
        '  if(shop>.5){float sh=fract(w.y/.42);vec2 bt=vec2(floor(w.x/.11),floor(w.y/.42));float hb=h12(bt+sd*70.);float bot=step(sh,.35+.5*hb)*step(.12,sh)*step(.18,fract(w.x/.11))*step(1.1,w.y)*step(w.y,2.9);vec3 bc=hb<.45?vec3(.75,.30,.05):hb<.7?vec3(.10,.34,.13):hb<.88?vec3(.62,.55,.42):vec3(.55,.08,.10);bc*=.35+1.3*smoothstep(.5,0.,abs(fract(w.x/.11)-.6));float back=.5+.9*exp(-sh*2.2);alb=mix(alb*.40*back*vec3(1.2,.8,.55),bc*back,bot*.9);alb=mix(alb,vec3(.05,.03,.025),step(sh,.07)*step(1.1,w.y)*step(w.y,2.9));alb=mix(alb,vec3(.09,.05,.04),step(w.y,1.08));}}',
        ' else if(tt.y<=t+1e-4){alb=d.y>0.?vec3(.8,.76,.7):vec3(.20,.12,.08)*(.7+.6*step(.5,fract(h.x*3.)));}else{alb*=.8;}',
        ' vec3 c=alb*lc*(3.4/(1.+ld*ld*.8)+.22)*mix(.7+.7*r.z,1.05,shop);if(d.y>0.&&tt.y<=t+1e-4){vec2 q=h.xz-lamp.xz;c+=lc*4.5*smoothstep(.24,.18,length(shop>.5?(fract(h.xz/1.3)-.5)*1.3:q));}',
        ' if(shop>.5){for(int k=0;k<2;k++){float zl=k==0?4.4:2.1;float tl=zl/d.z;if(tl<t){vec3 q=p+d*tl;float ix=floor(q.x/1.05),jr=h12(vec2(ix,sd*31.+float(k)*7.));float fx=fract(q.x/1.05)*1.05-.52+(jr-.5)*.3,y=q.y-(jr-.5)*.16;float hd=length(vec2(fx,(y-1.42)*.86))-.105,bd=max(abs(fx)-.21+max(0.,y-1.12)*.55,y-1.27);float ar=max(abs(abs(fx)-.2-.05*jr)-.045,abs(y-.98)-.24);float un=min(min(hd,bd),ar);float ps=smoothstep(.02,-.02,un)*step(.42,jr);float tb=step(abs(y-.74),.025)*step(abs(fx),.45)*step(jr,.42)+step(abs(fx),.03)*step(y,.74)*step(jr,.42);float pd=step(length(vec2(fx,(q.y-2.35)*1.25)),.13)*step(fract(jr*7.),.6);vec3 pc=mix(vec3(.05,.03,.035),.10+.12*cos(6.28*(jr*5.+vec3(0.,.3,.6))),.35)*lc*(.30+.9*smoothstep(.2,1.5,y));c=mix(c,pc,max(ps,tb));c=mix(c,lc*5.,pd);}}} c*=lit;if(lit<.5)c=alb*vec3(.012,.012,.022);',
        ' if(shop<.5){float cw=.10+.38*r.y;float x=vU.x/vR.x;float cu=max(step(x,cw),step(1.-cw*.8,x));float bl=step(1.-.55*step(.72,r.z)*r.x,vU.y/vR.y);float fold=.62+.38*sin(vU.x*46.+3.*sin(vU.y*2.));vec3 cc=mix(vec3(.65,.58,.5),vec3(.6,.35,.35),r.x)*fold;c=mix(c,cc*(lit*lc*.62+vec3(.03,.026,.045)),max(cu,bl)*.95);}',
        ' vec2 wob=texture2D(tNoise,vP.xy*.05+vP.z*.05+sd).rg-.5;vec3 Nw=normalize(N+T*(wob.x*.05+(r.x-.5)*.018)+vec3(0.,wob.y*.04+(r.y-.5)*.012,0.));vec3 rf=reflect(V,Nw);float F=.045+.955*pow(1.-max(dot(-V,Nw),0.),5.);',
        ' vec3 e=texture2D(tSky,skyUv(vec3(rf.x,abs(rf.y),rf.z))).rgb;float opp=smoothstep(.34,.18,rf.y)*smoothstep(.55,.95,abs(N.z)*abs(rf.z)*1.4);e=mix(e,vec3(.07,.05,.085),opp);e=mix(e,vec3(.06,.045,.06),smoothstep(.0,-.08,rf.y));e+=vec3(60.,27.,9.)*pow(max(dot(rf,' + v3(SUNL) + '),0.),900.);',
        ' F=clamp(F*1.35+.05,0.,1.);c=c*(1.-F)+min(e,vec3(26.))*F;gl_FragColor=vec4(haze(c,vP-cameraPosition,cameraPosition.y),1.);}'].join('\n') });

    /* ------------------------------------------------------------ the ground: one shader, one true reflection */
    var RW = 640, RH = 360, mirRT = new THREE.WebGLRenderTarget(RW, RH, { type: HALF, minFilter: THREE.LinearMipmapLinearFilter, magFilter: LIN, generateMipmaps: true }), uMir = { value: mirRT.texture }, uMirM = { value: new THREE.Matrix4() };
    var mGround = std({ color: 0xffffff }, function (s) {
      s.uniforms.tNoise = { value: tNoise }; s.uniforms.tAsph = { value: tAsph }; s.uniforms.tPaint = { value: paint }; s.uniforms.tMir = uMir; s.uniforms.uMirM = uMirM;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind;varying float vKind;varying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind=aKind;vGW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNoise,tAsph,tPaint,tMir;uniform mat4 uMirM;varying float vKind;varying vec3 vGW;\nfloat gR,gWet,gPud;vec3 gN;')
        .replace('#include <map_fragment>', [
          'vec2 g=vGW.xz;vec4 n1=texture2D(tNoise,g*.019+.13),n2=texture2D(tNoise,g*.11),n3=texture2D(tNoise,g*.47),as=texture2D(tAsph,g*1.15);vec3 A;gPud=0.;gWet=1.;gN=vec3(0.,1.,0.);float dc=length(vViewPosition),near=smoothstep(26.,3.,dc);',
          'if(vKind<.5){float zz=abs(g.y)-10.;float band=step(abs(zz),4.02)*step(abs(g.x),45.);',                                                        // asphalt
          ' float k=as.a;A=1.75*mix(vec3(.020,.020,.023),vec3(.090,.086,.084),smoothstep(.25,.95,k)*(.55+.45*near)+.12)*(.62+.75*n1.g);float patch_=smoothstep(.50,.515,texture2D(tNoise,floor(g*vec2(.22,.5))*.137).r);A*=mix(1.,.66,patch_*.8);',
          ' float cr=1.-texture2D(tNoise,g*.035+.4).a;cr*=smoothstep(.40,.62,n1.r);A*=1.-.75*cr;',
          ' vec4 pt=texture2D(tPaint,vec2((g.x+45.)/90.,((g.y>0.?g.y-10.:g.y+10.)+4.)/8.));float wear=smoothstep(.30,.52,n2.r*.6+n3.g*.45-.10*k+.08);vec3 pm=smoothstep(.35,.65,pt.rgb)*band;',
          ' A=mix(A,vec3(.55,.53,.50)*(.6+.5*k),pm.r*wear*.92);A=mix(A,vec3(.62,.36,.05)*(.6+.5*k),pm.g*wear*.92);A=mix(A,vec3(.07,.062,.058),pm.b);',
          ' float gut=smoothstep(3.1,3.95,abs(zz))*band*.16;gPud=smoothstep(.580,.625,n1.r*.72+n2.r*.34-.03+gut-.03*k);float film=smoothstep(.36,.66,n1.g*.6+n2.g*.45+gut);gR=mix(.46,.20,film);gR=mix(gR,.13,pm.r*.4);gR=mix(gR,.015,gPud);gWet=mix(.42,.95,film);',
          ' vec3 an=as.rgb*2.-1.;gN=normalize(vec3(an.x,1.6,-an.y));gN=normalize(mix(gN,vec3(0.,1.,0.),max(gPud,.35+.45*film)));A*=mix(1.,.50,max(gPud,film*.75));}',
          'else if(vKind<2.5){vec2 c=vKind<1.5?g/vec2(1.5,1.5):g/1.2;if(vKind>1.5)c=mat2(.7071,-.7071,.7071,.7071)*c;vec2 f=abs(fract(c)-.5),id=floor(c);float jw=(fwidth(c.x)+fwidth(c.y))*.7;float j=smoothstep(.489-jw,.497,max(f.x,f.y))*min(1.,.03/(jw+.012));float r=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5);',     // pavement and plaza
          ' A=vKind<1.5?vec3(.30,.265,.25):mix(vec3(.46,.40,.36),vec3(.42,.21,.19),step(.5,fract((id.x+id.y)*.5+.25)));if(vKind>1.5){float R=length(g);float ring=step(3.4,R)*step(R,4.4)+step(5.0,R)*step(R,5.25);A=mix(A,vec3(.10,.26,.26),ring);}',
          ' A*=(.70+.35*r)*(.6+.55*n2.g+.2*n3.r)*(.82+.3*as.a);A*=1.-.6*j;A=mix(A,A*vec3(.6,.55,.5),smoothstep(.55,.7,n1.g));gPud=smoothstep(.60,.66,n1.r*.72+n2.r*.34)*(vKind<1.5?.8:1.);float film=smoothstep(.25,.6,n2.g*.5+n1.r*.5);gR=mix(.42,vKind<1.5?.24:.13,film);gR=mix(gR,.02,gPud);gWet=mix(.5,.95,film);A*=mix(1.,.62,max(film*.7,gPud));',
          ' vec3 an=as.rgb*2.-1.;gN=normalize(vec3(an.x*.35,1.8,-an.y*.35));gN=mix(gN,vec3(0.,1.,0.),gPud);gR+=j*.3;}',
          'else if(vKind<3.5){float b=texture2D(tNoise,g*vec2(1.9,1.3)).g;A=mix(vec3(.022,.045,.012),vec3(.075,.115,.028),b*.7+n3.g*.5-.1)*(.6+.7*n1.r);A=mix(A,vec3(.11,.085,.05),smoothstep(.62,.74,n2.g)*.6);gR=.9;gWet=0.;vec3 an=texture2D(tAsph,g*1.4).rgb*2.-1.;gN=normalize(vec3(an.x*1.4,1.,an.y*1.4));}',
          'else{float sh=max(vGW.z-36.6,-64.6-vGW.x)+(n1.r-.5)*2.2;float wet=smoothstep(1.2,3.4,sh);A=vec3(.50,.385,.27)*(.78+.24*n2.g+.14*n3.g);float ft=smoothstep(.52,.62,n3.r)*(1.-wet);A*=1.-.10*ft;A=mix(A,A*.36,wet);gR=mix(.95,.10,wet);gWet=wet;gN=normalize(vec3((n3.r-.5)*.30*(1.-wet)+(n2.r-.5)*.22,1.,(n3.g-.5)*.30*(1.-wet)));}',
          'diffuseColor.rgb=A;'].join('\n'))
        .replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*gN);')
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', [
          'vec3 outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;{vec3 L_=' + v3(SUNL) + ',V_=normalize(cameraPosition-vGW),H_=normalize(L_+V_);float sh_=clamp(reflectedLight.directDiffuse.r/max(1e-5,diffuseColor.r*' + (SUNCOL[0] / Math.PI).toFixed(4) + '*max(dot(gN,L_),.02)),0.,1.),a2=pow(clamp(gR*1.15,.16,.6),4.),nh=clamp(dot(gN,H_),0.,1.),dd=nh*nh*(a2-1.)+1.;float sp_=a2/(3.1416*dd*dd)*(.04+.96*pow(1.-max(dot(V_,H_),0.),5.))/max(4.*V_.y+.25,.3)*gWet;outgoingLight+=sh_*min(sp_*.8,.26)*vec3(' + SUNCOL.map(function (x) { return x.toFixed(2); }).join() + ')*(1.-.6*gPud);}',
          'if(gWet>.01){vec4 mc=uMirM*vec4(vGW,1.);vec2 mu=mc.xy/mc.w;vec3 vn=mat3(viewMatrix)*(gN-vec3(0.,1.,0.));mu+=vn.xy*vec2(.10,.22)*(1.-gPud);',
          ' float rip=(n3.r-.5)*.006*gPud;mu+=rip;float sp=gR*gR*.75+.003;float ld=clamp(log2(1.+gR*gR*90.),0.,5.);vec3 m=vec3(0.);float ws=0.;float jt=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;',
          ' for(int i=-2;i<=2;i++){float f=(float(i)+jt*.5)/2.2;float w=exp(-f*f*1.6);vec2 o=vec2(f*sp*.10*float(i&1),f*sp);m+=min(texture2D(tMir,clamp(mu+o,.002,.998),ld-.5).rgb,vec3(14.))*w;ws+=w;}m/=ws;',
          ' float nv=clamp(dot(normalize(vViewPosition),normalize(mat3(viewMatrix)*mix(gN,vec3(0.,1.,0.),.7))),0.,1.);float F=.028+.972*pow(1.-nv,mix(5.,4.2,gPud));F*=mix(1./(1.+3.5*gR*gR*4.),1.,gPud);outgoingLight=outgoingLight*(1.-F*gWet)+m*F*gWet*1.05;}'].join('\n'));
    });
    var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('aKind', new THREE.Float32BufferAttribute(gk, 1)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(gp.map(function (_, i) { return i % 3 === 1 ? 1 : 0; }), 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(gp.length / 3 * 2), 2)); gg.setIndex(gx);
    var ground = add(gg, mGround, { recv: true, main: true, name: 'ground', order: 3 });

    /* ------------------------------------------------------------ the sea */
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShaderMaterial({ uniforms: { tSky: uSky, tWave: { value: tWave }, tNoise: { value: tNoise }, uT: uT },
      vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: NOISE + SKYFN + HAZE + 'uniform sampler2D tSky,tWave,tNoise;uniform float uT;varying vec3 vP;\n' + [
        'void main(){vec3 rel=vP-cameraPosition;float D=length(rel);vec3 V=rel/D;vec2 p=vP.xz;float sh=max(p.y-39.6,-67.6-p.x);',
        ' vec2 a=texture2D(tWave,p*.011+uT*vec2(.006,.004)).xy-.5,b=texture2D(tWave,p*.041+uT*vec2(-.011,.013)).yx-.5,c=texture2D(tWave,p*.17+uT*vec2(.03,-.022)).xy-.5,e=texture2D(tWave,p*.0021+uT*.0012).xy-.5;',
        ' float calm=smoothstep(0.,26.,sh)*.7+.3;vec2 n=(a*.9+b*.75+c*.6*exp(-D*.012)+e*.8)*calm*mix(.62,.30,smoothstep(60.,900.,D));vec3 N=normalize(vec3(n.x,1.,n.y));vec3 R=reflect(V,N);R.y=abs(R.y)+.012;R=normalize(R);',
        ' float nv=max(dot(-V,N),0.);float F=.02+.98*pow(1.-nv,5.);F=min(F,.86);vec3 sky=texture2D(tSky,skyUv(R)).rgb;vec3 body=mix(vec3(.012,.05,.062),vec3(.004,.014,.028),smoothstep(0.,40.,sh));vec3 col=mix(body,min(sky,vec3(5.)),F);',
        ' float sd=max(dot(R,' + v3(SUNV) + '),0.);float gl=pow(sd,mix(1400.,260.,smoothstep(20.,700.,D)));vec2 q=p*mix(.9,.05,smoothstep(20.,500.,D));float sp=texture2D(tNoise,q*.23+uT*.021).b*texture2D(tNoise,q*.19-uT*.017).b;sp=smoothstep(.35,.75,sp);col+=vec3(26.,11.5,3.8)*gl*(.18+2.2*sp);',
        ' float nz=texture2D(tNoise,p*.035).r;float w1=sh+nz*3.4+sin(uT*.35)*.5;float fo=0.;for(int i=0;i<3;i++){float c0=.6+float(i)*2.6+.35*sin(uT*.5+float(i)*2.);float wd=mix(.9,.35,float(i)*.5);fo+=smoothstep(wd,.0,abs(w1-1.2-c0-1.6*(texture2D(tNoise,p*.011+float(i)*.37).g-.5)))*(1.-.34*float(i))*smoothstep(.38,.62,texture2D(tNoise,p*.013+float(i)*.21+uT*.002).r+(i==0?.3:0.));}fo*=smoothstep(.36,.70,texture2D(tNoise,p*.27+uT*.01).g*.6+texture2D(tNoise,p*.9-uT*.02).g*.45);',
        ' col=mix(col,vec3(.62,.44,.47),clamp(fo,0.,1.)*.8);gl_FragColor=vec4(haze(col,rel*vec3(1.,1.,1.)*min(1.,2600./D),cameraPosition.y),1.);}'].join('\n') })); sea.rotation.x = -PI / 2; sea.position.set(-500, -.55, 400); sea.frustumCulled = false; sea.renderOrder = 5; sea.layers.set(1); sea.name = 'sea'; scene.add(sea);

    var dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), skyMat); dome.frustumCulled = false; dome.renderOrder = 10; dome.name = 'sky'; scene.add(dome);

    add(wall, mWall, { cast: true, recv: true, name: 'wall' }); add(signG, mWall, { recv: true, name: 'wall' }); /* casts nothing: its shadow would fall on the crowd */ add(metal, mMetal, { cast: true, recv: true, name: 'metal' }); add(trimG, mMetal, { recv: true, main: true, name: 'trim' }); add(glass, mGlass, { name: 'glass' }); add(tubes, mTube); add(boards, mBoard); add(glow, mGlow, { order: 20, name: 'glow' }); add(letters, mLet, { order: 21, name: 'glow' }); add(small, mSmall, { recv: true, cast: true, main: true, name: 'small' }); add(jets, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false, fog: false }), { order: 22, main: true });
    var pool = add(new THREE.CircleGeometry(2.4, 40).rotateX(-PI / 2).translate(0, K + .5, 0), std({ color: 0x0c5560, roughness: .08, metalness: 0, emissive: 0x0f8f9c, emissiveIntensity: .55, normalMap: tWave, normalScale: new THREE.Vector2(.35, .35) }, null, true), {});

    /* ------------------------------------------------------------ mid-ground city and the skyline: boxes with a facade shader */
    var mTower = new THREE.ShaderMaterial({ uniforms: { tNoise: { value: tNoise }, tSky: uSky }, vertexShader: 'attribute vec3 aDim;attribute vec3 aCol;attribute vec3 aS;varying vec3 vP,vN,vL,vC,vS,vDm;void main(){vDm=aDim;vC=aCol;vS=aS;vN=normal;vL=(position+vec3(0.,.5,0.))*aDim;vec4 w=instanceMatrix*vec4(position*aDim,1.);w.y+=aDim.y*.5;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: NOISE + SKYFN + HAZE + 'uniform sampler2D tNoise,tSky;varying vec3 vP,vN,vL,vC,vS,vDm;\n' + [
        'void main(){vec3 N=normalize(vN),V=normalize(vP-cameraPosition);vec3 S=' + v3(SUNL) + ';vec3 alb=vC;float wall_=step(abs(N.y),.5);vec3 em=vec3(0.);float gl=0.;',
        ' float u=abs(N.x)>.5?vL.z+vDm.z*.5:vL.x+vDm.x*.5,W=abs(N.x)>.5?vDm.z:vDm.x,v=vL.y;float cw=2.4+vS.x*1.6,fh=3.3;vec2 c=vec2(u/cw,v/fh),f=fract(c),id=floor(c);float px=fwidth(c.x)+fwidth(c.y);float k=smoothstep(.9,.25,px);',
        ' float ww=mix(.27,.45,vS.y);float mul=step(.035,abs(f.x-.5))*step(.03,abs(f.y-.62));float win=step(abs(f.x-.5),ww)*step(.26,f.y)*step(f.y,.80);float area=ww*2.*.54;float rn=h12(id+vS.x*977.+N.xz*31.);float lit=step(1.-vS.z,rn);vec3 lc=mix(vec3(1.,.60,.28),mix(vec3(1.,.45,.55),vec3(.55,.75,1.),step(.6,fract(rn*17.))),step(.7,fract(rn*7.)));',
        ' float edge=smoothstep(.26,.36,f.y);win*=mul;area*=.88;win=mix(area,win,k)*wall_*step(1.,v)*step(v,vDm.y-1.4);float band=mix(.9,mix(.62,1.08,smoothstep(.0,.12,f.y)),k);alb*=mix(1.,band,wall_);float bal=step(.55,vS.y)*step(abs(f.x-.5),.47)*step(f.y,.24)*wall_*step(3.4,v)*k;alb=mix(alb,alb*(.72+.5*step(.12,fract(u*5.))),bal);',
        ' vec4 n=texture2D(tNoise,vec2(u,v)*.03);alb*=.75+.45*n.r;vec3 amb=mix(vec3(.085,.08,.115),vec3(.25,.23,.35),N.y*.5+.5)+vec3(.42,.17,.13)*max(-N.x,0.)*.9;vec3 L=alb*(amb*1.25+vec3(' + SUNCOL.map(function (x) { return (x * .318).toFixed(3); }).join() + ')*max(dot(N,S),0.)*smoothstep(3.,16.,vP.y));',
        ' vec3 rf=reflect(V,N);vec3 e=texture2D(tSky,skyUv(vec3(rf.x,abs(rf.y)+.03,rf.z))).rgb;float F=.10+.9*pow(1.-max(dot(-V,N),0.),5.);vec3 g=vec3(.02,.02,.032)+e*(F*.8+.07);g*=.75+.5*fract(rn*53.);g+=lc*mix(vS.z*.9,lit*(.25+.9*fract(rn*29.)*fract(rn*29.))*mix(1.,edge,.5),k);L=mix(L,g,win);',
        ' L+=vec3(.5,.26,.16)*alb*exp(-vP.y*.22)*1.1;if(N.y>.5)L=alb*vec3(.20,.15,.25)*1.3;float top=step(vDm.y-.7,v)*step(v,vDm.y-.45)*wall_*step(.72,fract(vS.x*13.));L+=top*3.2*(fract(vS.x*31.)<.5?vec3(1.,.12,.45):vec3(.1,.8,1.));gl_FragColor=vec4(haze(L,vP-cameraPosition,cameraPosition.y),1.);}'].join('\n') });
    (function city() {
      var L = [], PAL = [0xf0b9b0, 0xf3e3c4, 0xb9dcd6, 0xcbbfe2, 0xf5efe5, 0xbcd4e6, 0xe8a79c]; function T(x, z, w, h, d, lit, col) { L.push([x, z, w, h, d, lit === undefined ? .3 : lit, hex(col || pick(PAL), .8)]); if (h > 18 && rnd() < .7) L.push([x, z, w * .6, h + rr(3, 9), d * .6, .4, L[L.length - 1][6]]); }
      for (var x = -42; x < 120; x += rr(13, 17)) { T(x, -48 + rr(-1, 1), rr(10, 14), rr(12, 26), 12); T(x + 3, -66 + rr(-2, 2), rr(10, 14), rr(16, 38), 13); T(x - 2, -88 + rr(-4, 4), rr(11, 16), rr(18, 52), 14); if (rnd() < .8) T(x, -118 + rr(-8, 8), rr(12, 18), rr(24, 70), 15); }
      for (var z = -24; z < 34; z += 15) { if (Math.abs(z) > 14) T(62 + rr(-1, 1), z, 13, rr(12, 20), 12); } T(100, -22, 15, 26, 13); T(82, -23, 14, 17, 12); T(80, 22, 14, 15, 12); T(99, 21, 16, 34, 13); for (x = 118; x < 260; x += 19) { T(x, rr(-26, 22), 15, rr(18, 60), 14); T(x, -44 - rr(0, 60), 15, rr(24, 80), 14); }
      // the business district across the bay, in the haze: thin near the sun, thick to the north
      for (var i = 0; i < 120; i++) { var a = -7 - 95 * Math.pow(rnd(), 1.15), R = rr(520, 900), s = Math.min(1, (-a - 5) / 22), h = rr(22, 60) + 110 * s * Math.pow(rnd(), 2.2), A = a * PI / 180; T(-Math.cos(A) * R, Math.sin(A) * R, rr(18, 34), h, rr(18, 30), .5, pick([0x8d93a5, 0xa79aa8, 0x77809a])); } for (i = 0; i < 16; i++) { A = rr(12, 34) * PI / 180; T(-Math.cos(A) * 1500, Math.sin(A) * 1500, rr(20, 60), rr(8, 34), 30, .4, 0x8d93a5); }
      var g = new THREE.BoxGeometry(1, 1, 1), n = L.length, m = new THREE.InstancedMesh(g, mTower, n), dm = new Float32Array(n * 3), cl = new Float32Array(n * 3), s3 = new Float32Array(n * 3); L.forEach(function (t, i) { m.setMatrixAt(i, M4.makeTranslation(t[0], 0, t[1])); dm.set([t[2], t[3], t[4]], i * 3); cl.set(t[6], i * 3); s3.set([rnd(), rnd(), t[5]], i * 3); }); g.setAttribute('aDim', new THREE.InstancedBufferAttribute(dm, 3)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(cl, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s3, 3)); m.frustumCulled = false; m.name = 'tower'; m.renderOrder = 4; scene.add(m);
      // spits of land under the skyline, and a causeway
      var isl = new Geo(); for (i = 0; i < 26; i++) { A = (-8 - i * 4.2) * PI / 180; isl.box(-Math.cos(A) * 640, -.6, Math.sin(A) * 640, 70, 2.6, 70, [.03, .035, .03], A); } for (i = 0; i < 34; i++) { isl.box(-150 - i * 15, 5.5 + 2.5 * Math.sin(i / 34 * PI), -95 - i * 1.5, 15.4, .8, 6, [.2, .18, .2]); isl.box(-150 - i * 15, -1, -95 - i * 1.5, 1.2, 7.5, 4.5, [.2, .18, .2]); } add(isl, mSmall);
    })();

    lap('materials');
    /* ------------------------------------------------------------ palms */
    var PO = [{ h: 9.5, r: .155, lean: .9, fronds: 26, leaf: 23, len: 3.7, ll: .95, grav: .047 }, { h: 12.5, r: .185, lean: .25, fronds: 24, leaf: 23, len: 3.9, ll: 1.0, grav: .052, shaft: true }, { h: 7.4, r: .15, lean: 1.6, fronds: 26, leaf: 22, len: 3.5, ll: .9, grav: .047 }], PL = PO.map(palmGeo), PF = PO.map(function (o) { return palmGeo(Object.assign({}, o, { leaf: 11, fronds: Math.round(o.fronds * .8), lw: .088, far: true })); }), PM = PO.map(function (o) { return palmGeo(Object.assign({}, o, { leaf: 15, fronds: Math.round(o.fronds * .85), lw: .068, far: true })); });
    var uShM = { value: null }, uShX = { value: new THREE.Matrix4() };
    function foliage(sway, leafTest) {
      return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: { uT: uT, tSh: uShM, uShX: uShX, nyField: { value: fieldTex.value }, tSky: uSky },
        vertexShader: '#include <packing>\nuniform float uT;uniform sampler2D tSh,nyField,tSky;uniform mat4 uShX;varying vec3 vC,vT;varying vec2 vHz;varying vec3 vRel;\nfloat h1(float n){return fract(sin(n)*43758.5);}\n' +
          'void main(){vec3 p=position;mat4 I=mat4(1.);\n#ifdef USE_INSTANCING\nI=instanceMatrix;\n#endif\nfloat ph=I[3].x*.7+I[3].z*.4;' + sway + 'vec4 w=I*vec4(p,1.);vec3 n=normalize(mat3(I)*normal);float leaf=' + leafTest + ';vec3 V=normalize(cameraPosition-w.xyz);if(leaf>.5&&dot(n,V)<0.)n=-n;vec3 S=' + v3(SUNL) + ';' +
          'vec4 sc=uShX*vec4(w.xyz+S*.25,1.);sc.xyz/=sc.w;float sh=1.;if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.&&sc.z<1.)sh=step(sc.z-.002,unpackRGBAToDepth(texture2D(tSh,sc.xy)));if(leaf>.5)sh=mix(.35,1.,sh);' +
          'float nl=dot(n,S);vec3 sun=vec3(' + SUNCOL.map(function (x) { return (x / Math.PI).toFixed(3); }).join() + ')*sh;vec3 amb=mix(vec3(.08,.07,.085),mix(vec3(.19,.22,.36),vec3(.50,.31,.27),.5-.5*n.x),n.y*.5+.5);' +
          'vec2 fu=(w.xz-vec2(' + FX0 + '.,' + FZ0 + '.))/vec2(' + FW + '.,' + FD + '.);vec3 fd=vec3(0.);if(fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.)fd=texture2D(nyField,fu).rgb*exp(-max(w.y-3.2,0.)*.30)*.32;' +
          'float bk=pow(max(dot(-V,S),0.),3.);vC=color*(sun*max(nl,0.)+amb*1.15+fd+(1.-leaf)*vec3(1.9,1.05,.5)*exp(-position.y*.8)*.55);vC+=leaf*color*vec3(1.1,1.15,.45)*sun*max(-nl*.5+.5,0.)*(.09+.5*bk);vec3 hv=normalize(S+V);vC+=leaf*sun*.045*pow(max(dot(n,hv),0.),18.);vRel=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: HAZE + 'varying vec3 vC,vRel;void main(){gl_FragColor=vec4(haze(vC,vRel,cameraPosition.y),1.);}' });
    }
    var mPalm = foliage('float hh=max(p.y-3.,0.);p.x+=hh*hh*.0016*sin(uT*.9+ph)+max(uv.y,0.)*uv.x*.10*sin(uT*2.3+ph+p.z*2.);p.y+=max(uv.y,0.)*uv.x*.08*sin(uT*2.9+ph*1.3+p.x*2.);', 'step(.99,uv.y)*step(5.,position.y)'), mBush = foliage('p.x+=.012*sin(uT*2.+p.y*9.+ph);', '1.');
    var palms = [[], [], []]; function palm(x, z, k, s) { palms[k === undefined ? Math.floor(rnd() * 3) : k].push([x, K, z, rnd() * 6.28, (s || 1) * rr(.92, 1.08)]); }
    [-43, -36.5, -31, -25, -20.5, 19.5, 25, 31, 37, 43].forEach(function (x, i) { palm(x, -3.6 + rr(-.3, .3), i % 3); palm(x + 2.5, 3.6 + rr(-.3, .3), (i + 1) % 3); }); palm(-13, -3.4, 0); palm(-13, 3.4, 2); palm(13, 3.4, 0); palm(13, -3.4, 2, .9);
    [-23, 1, 24.6, 46].forEach(function (x) { palm(x - 1.4, NZ + .5, 1, .95); palm(x + 1.2, NZ - 5, 0); palm(x + 3, SZ + 3, 1); }); [-46, -46.5].forEach(function (x, i) { palm(x, i ? 16 : -16, 1); }); for (var pz = -110; pz < 32; pz += 11) palm(-60.2, pz + rr(-1, 1), Math.floor(rnd() * 2)); for (var px = -44; px < 70; px += 12) palm(px + rr(-1, 1), 32.4, Math.floor(rnd() * 2)); [[-20, -42], [0, -41.5], [20, -42], [40, -41.5], [52, -16], [52, 16], [58, -5], [58, 5], [70, -5], [70, 5]].forEach(function (p) { palm(p[0], p[1]); });
    // full fronds close to the camera, a middle cut beyond it, a sparse broad-leaved one for the mirror and the shadows (street palms only)
    var palmSet = palms.map(function (l, i) { function im(g, n, layer) { var m = new THREE.InstancedMesh(g, mPalm, n); m.name = 'palm'; m.layers.set(layer); m.castShadow = layer === 2; m.frustumCulled = false; scene.add(m); return m; }
      var N = l.filter(function (p) { return p[0] > -62 && p[0] < 32 && Math.abs(p[2]) < 21; }), low = im(PF[i], N.length, 2); N.forEach(function (p, j) { low.setMatrixAt(j, mat(p[0], p[1], p[2], p[3], p[4])); }); return { l: l.map(function (p) { return { x: p[0], z: p[2], m: mat(p[0], p[1], p[2], p[3], p[4]) }; }), hi: im(PL[i], l.length, 1), mid: im(PM[i], l.length, 1) }; });
    var fr_ = new THREE.Frustum(), ball_ = new THREE.Sphere(new THREE.Vector3(), 7), lastCam = new THREE.Matrix4(), lastHide = null;
    function sortPalms(cam) {
      M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (M4.equals(lastCam) && lastHide === api.hide) return; lastHide = api.hide; lastCam.copy(M4); fr_.setFromProjectionMatrix(M4); var cx = cam.position.x, cz = cam.position.z, R = opts.palmR || 17;
      palmSet.forEach(function (s) { var a = 0, b = 0; s.l.forEach(function (p) { ball_.center.set(p.x, 7, p.z); if (!fr_.intersectsSphere(ball_)) return; if (Math.hypot(p.x - cx, p.z - cz) < R) s.hi.setMatrixAt(a++, p.m); else s.mid.setMatrixAt(b++, p.m); }); s.hi.count = a; s.mid.count = b; s.hi.visible = a > 0 && api.hide !== 'palm'; s.mid.visible = b > 0 && api.hide !== 'palm'; s.hi.instanceMatrix.needsUpdate = s.mid.instanceMatrix.needsUpdate = true; });
    }
    (function () { var g = bushGeo(), m = new THREE.InstancedMesh(g, mBush, bushes.length); m.name = 'bush'; bushes.forEach(function (b, i) { m.setMatrixAt(i, mat(b[0], b[1], b[2], i * 1.7, b[3], b[3] * .95, b[3])); }); m.layers.set(1); m.frustumCulled = false; scene.add(m); })();

    lap('palms');
    /* ------------------------------------------------------------ cars */
    var CO = [{ L: 4.5, cowl: -.95, rake: .85, roofEnd: .75, deck: 1.62 }, { L: 4.3, cowl: -.75, rake: .95, roofEnd: .95, deck: 1.72 }], CH = CO.map(carGeo), CL = CO.map(function (o) { return carGeo(Object.assign({ lo: true }, o)); }), carA = CH[0], carB = CH[1];
    var pc = coat('.10', '0.', 'outgoingLight=outgoingLight*.62+min(e,vec3(5.))*diffuseColor.rgb*.85*(1.-F);float gp=0.;vec3 q=vCar;float w_=.006+fwidth(q.x)*.6;float side=step(.35,abs(vCarN.z));gp=max(gp,side*step(.24,q.y)*step(q.y,.90)*(smoothstep(w_,0.,abs(q.x+.62+.10*(q.y-.5)))+smoothstep(w_,0.,abs(q.x-.55-.16*(q.y-.4)))));float wy=.006+fwidth(q.y)*.6;gp=max(gp,side*step(-.62,q.x)*step(q.x,.55)*smoothstep(wy,0.,abs(q.y-.245)));float wz=.006+fwidth(q.z)*.6;gp=max(gp,(1.-side)*step(.55,q.y)*step(q.x,-1.0)*smoothstep(wz,0.,abs(abs(q.z)-.60)));gp=max(gp,step(q.y,.90)*step(abs(q.z),.62)*step(1.8,q.x)*smoothstep(wy,0.,abs(q.y-.76)));outgoingLight*=1.-.86*clamp(gp,0.,1.);'), mPaint = std({ vertexColors: false }, function (s) { pc(s); s.vertexShader = 'varying vec3 vCar,vCarN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar=position;vCarN=normal;'); s.fragmentShader = 'varying vec3 vCar,vCarN;\n' + s.fragmentShader; }), mCar = std({ vertexColors: true }, coat('.05', '1.-min(1.,step(1.2,vColor.b/vColor.r)+step(.3,vColor.r))'));
    (function () {
      // [x, z, heading (0 = nose at -x), colour, kind, lights: 0 off 1 on]
      var L = [[21.5, -12.75, 0, 0x0f6f73, 0, 0], [-7.4, -12.75, 0, 0xf0ead8, 0, 0], [-14, -12.8, 0, 0x26324f, 1, 0], [-27, -12.75, 0, 0xc98a92, 0, 0], [-32.8, -12.8, 0, 0x1c1c20, 1, 0], [33, -12.75, 0, 0xd9d9dc, 1, 0], [39, -12.8, 0, 0x7d2a46, 0, 0], [-23.5, -10.3, 0, 0x1d1f26, 1, 1], [-31, -7.5, PI, 0xd8d4cc, 0, 1], [-41, -7.6, PI, 0x8a2433, 1, 1], [33, -7.5, PI, 0x223a44, 0, 1],
        [-26, 12.8, PI, 0x7fc3bd, 0, 0], [-19, 12.75, PI, 0x222228, 1, 0], [4, 12.8, PI, 0xe9e2d0, 1, 0], [11, 12.75, PI, 0xa8492f, 0, 0], [27, 12.8, PI, 0x31517c, 1, 0], [-8, 8.1, PI, 0x3a3f49, 1, 1], [22, 10.4, 0, 0xb9a8d6, 0, 1], [-54.2, -20, PI / 2, 0xefe7da, 0, 1], [-52, 8, -PI / 2, 0x303642, 1, 1]];
      // full detail near the main street for the camera (layer 1), a light cut for the mirror and the shadows (layer 2) and for everything far off (layer 0)
      [0, 1].forEach(function (k) { var A = L.filter(function (c) { return c[4] === k; }), N = A.filter(function (c) { return c[1] < 0 && c[0] > -36 && c[0] < 36; }), F = A.filter(function (c) { return N.indexOf(c) < 0; }); [[CH[k], N, 1], [CL[k], N, 2], [CL[k], F, 0]].forEach(function (t) { var S = t[1], a = new THREE.InstancedMesh(t[0].body, mPaint, S.length), b = new THREE.InstancedMesh(t[0].dark, mCar, S.length); S.forEach(function (c, i) { var m = mat(c[0], 0, c[1], c[2]); a.setMatrixAt(i, m); b.setMatrixAt(i, m); a.setColorAt(i, new THREE.Color(c[3])); }); [a, b].forEach(function (m) { m.name = 'car'; m.layers.set(t[2]); m.castShadow = t[2] !== 1; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }); }); });
      var G = new Geo(); L.forEach(function (c) { var l = c[4] ? carB.L : carA.L, m = mat(c[0], 0, c[1], c[2]), on = c[5], g = new Geo(); [-1, 1].forEach(function (s) { g.add(new THREE.SphereGeometry(.1, 10, 8), mat(-l / 2 + .02, .60, s * .47, 0, .42, .50, 1.55), on ? [16, 13, 9] : [.42, .43, .46]); g.box(l / 2 + .004, .625, s * .42, .06, .10, .40, on ? [4.6, .13, .08] : [.32, .012, .012]); }); G.add(g.geometry(), m, [1, 1, 1]); if (on) { var c1 = Math.cos(c[2]), s1 = Math.sin(c[2]); light(c[0] - c1 * (l / 2 + 2.5), 1.2, c[1] + s1 * (l / 2 + 2.5), [1, .85, .62], 1.5); light(c[0] + c1 * (l / 2 + 1), 1.2, c[1] - s1 * (l / 2 + 1), [1, .06, .04], .8); } }); add(G, mTube);
    })();

    /* ------------------------------------------------------------ confetti and streamers */
    (function () {
      var N = 3000, g = new THREE.PlaneGeometry(.046, .03), m = new THREE.InstancedMesh(g, std({ side: THREE.DoubleSide }), N), c = new THREE.Color(), hot = [[14, -9, 6], [0, -10, 5], [-9, -9, 6], [6, -15, 4], [-3, -4, 5], [24, -10, 6], [0, 10, 7], [-18, -10, 6]];
      for (var i = 0; i < N; i++) { var h = pick(hot), a = rnd() * 6.28, r = h[2] * Math.sqrt(-2 * Math.log(1 - rnd() * .97)) * .6, x = h[0] + Math.cos(a) * r * 1.5, z = h[1] + Math.sin(a) * r * .75, az = Math.abs(z), y = (az > 6 && az < 14 ? 0 : K) + .006 + rnd() * .008; if (az > 5.9 && az < 6.1) z += .3; m.setMatrixAt(i, mat(x, y, z, rnd() * 6.28, rr(.7, 1.3), 1, rr(.7, 1.3), -PI / 2 + rr(-.35, .35) * (rnd() < .3 ? 2 : .5), rr(-.2, .2))); var wetk = rnd(); if (wetk < .38 && az > 6) { z = Math.sign(z) * (rnd() < .5 ? 13.86 - Math.pow(rnd(), 2) * 1.1 : 6.14 + Math.pow(rnd(), 2) * 1.0); m.setMatrixAt(i, mat(x, .008, z, rnd() * 6.28, 1, 1, 1, -PI / 2)); } m.setColorAt(i, c.setHex(CONF[i % 7]).multiplyScalar(wetk < .38 ? .22 : .62)); }
      m.receiveShadow = true; m.layers.set(1); m.frustumCulled = false; scene.add(m);
      var G = new Geo(); for (i = 0; i < 70; i++) { var hh = pick(hot), sx = hh[0] + rr(-6, 6), sz = hh[1] + rr(-2.6, 2.6), an = rnd() * 6.28, col = hex(pick(CONF), .62), prev = null, w = .013; for (var j = 0; j < 26; j++) { an += .34 + .3 * Math.sin(j * .35 + i); sx += Math.cos(an) * .075; sz += Math.sin(an) * .075; var yb = (Math.abs(sz) > 6 && Math.abs(sz) < 14 ? 0 : K) + .008, up = .035 * Math.abs(Math.sin(j * .55 + i)), nx = -Math.sin(an) * w, nz = Math.cos(an) * w, q2 = [[sx - nx, yb + up, sz - nz], [sx + nx, yb + up * .35, sz + nz]]; if (prev) G.quad(prev[0], prev[1], q2[1], q2[0], [0, 1, 0], col, [[0, 0], [0, 0], [0, 0], [0, 0]]); prev = q2; } } add(G, mSmall, { recv: true, main: true });
      // still falling
      var n = 420, f = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, .03), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n); f.material.onBeforeCompile = function (s) { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', 'float id=float(gl_InstanceID);float a1=uT*(1.6+fract(id*.37)*2.)+id,a2=uT*(1.1+fract(id*.71))+id*2.;vec3 transformed=position;transformed.yz=mat2(cos(a1),-sin(a1),sin(a1),cos(a1))*transformed.yz;transformed.xz=mat2(cos(a2),-sin(a2),sin(a2),cos(a2))*transformed.xz;float yy=mod(instanceMatrix[3].y-uT*(.35+.25*fract(id*.13)),9.);transformed+=vec3(.35*sin(uT*.8+id),yy-instanceMatrix[3].y,.35*cos(uT*.7+id*1.7));'); };
      for (i = 0; i < n; i++) { f.setMatrixAt(i, M4.makeTranslation(rr(-26, 30), rr(0, 9), rr(-16, 5))); f.setColorAt(i, c.setHex(CONF[i % 7]).multiplyScalar(.75)); } f.layers.set(1); f.frustumCulled = false; scene.add(f);
    })();
    lap('cars'); buildField(); lap('field');
    /* ------------------------------------------------------------ sun, camera */
    var sun = new THREE.DirectionalLight(new THREE.Color(SUNCOL[0], SUNCOL[1], SUNCOL[2]), 1); sun.position.copy(SUNL).multiplyScalar(140).add(new THREE.Vector3(-4, 4, -1)); sun.target.position.set(-4, 4, -1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -36; sc.right = 36; sc.top = 20; sc.bottom = -17; sc.near = 20; sc.far = 260; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
    var camera = new THREE.PerspectiveCamera(50, 16 / 9, .1, 6000); camera.layers.enable(1);
    var mir = new THREE.PerspectiveCamera(), shCam = new THREE.PerspectiveCamera(1, 1, .1, .2);                 // shCam: looks at nothing; rendering with it only refreshes the shadow map (layers 0 and 2 cast)
    shCam.layers.enable(2);

    /* ------------------------------------------------------------ post */
    var W = 1280, H = 720, rt = {}, uRes = { value: new THREE.Vector2() }, uProj = { value: new THREE.Vector4() }, uPx = { value: new THREE.Vector2() };
    function makeRT(w, h, o) { var r = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: HALF, depthBuffer: false, minFilter: LIN, magFilter: LIN, generateMipmaps: false }, o || {})); if (!o || !o.type) small11(r.texture); return r; }
    function small11(t) { if (q('fmt', '11') === '11') { t.format = 'RGB'; t.internalFormat = 'R11F_G11F_B10F'; } return t; }                      // half the bandwidth of RGBA16F; the sky and the haze are dithered to hide its short mantissa
    var DEP = 'uniform sampler2D tDep;uniform vec4 uProj;float lz(vec2 u){float d=texture2D(tDep,u).r*2.-1.;return uProj.w/(uProj.z+d);}vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uProj.xy*z,-z);}';   // view-space position from depth
    var mDown = pass('uniform sampler2D tA;uniform vec2 uPx;uniform float uFirst;varying vec2 vUv;vec3 s(vec2 o){vec3 c=texture2D(tA,vUv+o*uPx).rgb;return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.06):c;}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}', { tA: { value: null }, uPx: uPx, uFirst: { value: 0 } });
    var mUp = pass('uniform sampler2D tA,tB;uniform vec2 uPx;uniform float uK;varying vec2 vUv;void main(){vec3 c=texture2D(tA,vUv).rgb*.25;c+=(texture2D(tA,vUv+uPx).rgb+texture2D(tA,vUv-uPx).rgb+texture2D(tA,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(tA,vUv+uPx*vec2(-1.,1.)).rgb)*.1875;gl_FragColor=vec4(mix(texture2D(tB,vUv).rgb,c,uK),1.);}', { tA: { value: null }, tB: { value: null }, uPx: uPx, uK: { value: .6 } });
    var mAO = pass(DEP + 'uniform vec2 uRes;varying vec2 vUv;void main(){vec3 P=vp(vUv);if(-P.z>90.){gl_FragColor=vec4(1.);return;}vec2 e=1./uRes;vec3 a=vp(vUv+vec2(e.x,0.))-P,b=P-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-P,d=P-vp(vUv-vec2(0.,e.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));' +
      'float n=fract(52.9829189*fract(dot(floor(mod(gl_FragCoord.xy,4.)),vec2(.06711056,.00583715))*16.));float an=n*6.2831,r=clamp(.9/(-P.z)/uProj.y*.5,.004,.16),o=0.;for(int i=0;i<9;i++){float f=(float(i)+.5+n*.5)/9.;float t=an+float(i)*2.39996;vec2 u=vUv+vec2(cos(t)*uProj.y/uProj.x,sin(t))*r*f;vec3 D=vp(u)-P;float l=length(D);o+=max(dot(N,D)/l-.12,0.)*smoothstep(1.7,.35,l);}gl_FragColor=vec4(vec3(clamp(1.-o/9.*2.3,0.,1.)),1.);}', { tDep: { value: null }, uProj: uProj, uRes: uRes });
    /* temporal smoothing, the fast mode's anti-aliasing (taa=0: FXAA alone): each frame is drawn a fraction of a pixel off, and one tenth of it is blended into the frames before,
       which are looked up where that point was last frame (from depth, so the camera may move) and clamped to what the neighbours show now. api.movers (the people's heads) carry their pixels with them and refresh faster, or faces smear when they walk */
    var VP = new THREE.Matrix4(), VP0 = new THREE.Matrix4(), MEN = [], GO = []; for (var mi = 0; mi < 14; mi++) { MEN.push(new THREE.Vector4(999, 999, 0, 0)); GO.push(new THREE.Vector3()); }
    var mTaa = pass('uniform sampler2D tA,tHist,tDep;uniform mat4 uIV,uV0;uniform vec4 uMen[14];uniform vec3 uGo[14];uniform vec2 uRes;uniform float uNew;varying vec2 vUv;vec3 cp(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}' +
      'vec3 cr(vec2 u){vec2 s=u*uRes,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w3=f*f*(-.5+.5*f),w2=1.-w0-w1-w3,w=w1+w2,m=(c+w2/w)/uRes,a=(c-1.)/uRes,b=(c+2.)/uRes;vec4 t=vec4(cp(texture2D(tHist,m).rgb),1.)*w.x*w.y;t+=vec4(cp(texture2D(tHist,vec2(m.x,a.y)).rgb),1.)*w.x*w0.y+vec4(cp(texture2D(tHist,vec2(a.x,m.y)).rgb),1.)*w0.x*w.y+vec4(cp(texture2D(tHist,vec2(b.x,m.y)).rgb),1.)*w3.x*w.y+vec4(cp(texture2D(tHist,vec2(m.x,b.y)).rgb),1.)*w.x*w3.y;return max(t.rgb/t.a,0.);}' +      // the past, looked up with a sharp (Catmull-Rom) filter: a plain one blurs a little more every frame the camera moves
      'void main(){vec2 e=1./uRes,q=vUv;vec3 c=cp(texture2D(tA,vUv).rgb),m=c,v=c*c;float d=texture2D(tDep,vUv).r;' +
      'for(int i=0;i<4;i++){vec2 u=vUv+(i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.))*e;vec3 t=cp(texture2D(tA,u).rgb);m+=t;v+=t*t;float z=texture2D(tDep,u).r;if(z<d){d=z;q=u;}}m/=5.;v=sqrt(max(v/5.-m*m,0.))*1.4+.002;' +
      'vec4 w=uIV*vec4(vec3(q,d)*2.-1.,1.);w/=w.w;float k=.1;if(w.y>.03&&w.y<3.6){float n=.6;vec3 go=vec3(0.);for(int i=0;i<14;i++){vec2 g=w.xz-uMen[i].xy;float l=dot(g,g);if(l<n){n=l;go=uGo[i];k=.25;}}w.xyz-=go;}vec4 h=uV0*w;vec2 o=h.xy/h.w*.5+.5+(vUv-q);if(uNew>.5||o.x<0.||o.y<0.||o.x>1.||o.y>1.)k=1.;k=max(k,.22*smoothstep(.2,1.5,length((o-vUv)*uRes)));vec3 p=clamp(length((o-vUv)*uRes)<.05?cp(texture2D(tHist,vUv).rgb):cr(o),m-v,m+v);p=min(mix(p,c,k),.985);gl_FragColor=vec4(p/(1.-max(p.r,max(p.g,p.b))),1.);}',
      { tA: { value: null }, tHist: { value: null }, tDep: { value: null }, uIV: { value: new THREE.Matrix4() }, uV0: { value: VP0 }, uMen: { value: MEN }, uGo: { value: GO }, uRes: uRes, uNew: { value: 1 } });
    var TAA = opts.fast && q('taa', '1') === '1' && !+q('msaa', 0), JX = [.5, .25, .75, .125, .625, .375, .875, .0625], JY = [.333, .667, .111, .444, .778, .222, .556, .889];
    // depth of field: a gather on the half-size image, circle of confusion from a real lens
    var uLens = { value: new THREE.Vector2(4, 0) }, COC = 'uniform vec2 uLens;float coc(float z){return clamp(uLens.y*(z-uLens.x)/z,-1.,1.);}';   // x focus distance, y blur (fraction of 0.02 h) at infinity
    var mPre = pass(DEP + 'uniform sampler2D tA;varying vec2 vUv;void main(){gl_FragColor=vec4(min(texture2D(tA,vUv).rgb,vec3(60.)),min(lz(vUv),4000.));}', { tA: { value: null }, tDep: { value: null }, uProj: uProj });
    var mDof = pass(COC + 'uniform sampler2D tA;uniform float uAsp;varying vec2 vUv;void main(){vec4 q0=texture2D(tA,vUv);float z0=q0.a,c0=abs(coc(z0));vec3 s=q0.rgb;float w=1.;float R=.020;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;for(int i=1;i<26;i++){float r=sqrt(float(i)/26.),t=float(i)*2.39996+j;vec2 u=vUv+vec2(cos(t)/uAsp,sin(t))*r*R*max(c0,.12);vec4 tp=texture2D(tA,u);float z=tp.a,c=abs(coc(z));float k=z<z0-.4?smoothstep(r*.5,r,c/max(c0,.05)):1.;k*=smoothstep(.03,.2,c)+.02;vec3 q=tp.rgb;float l=max(q.r,max(q.g,q.b));k*=1.+min(l,8.)*.35;s+=q*k;w+=k;}gl_FragColor=vec4(s/w,c0);}', { tA: { value: null }, tDep: { value: null }, uProj: uProj, uLens: uLens, uAsp: { value: 1.77 } });
    var mGrade = pass(DEP + COC + [
      'uniform float uFxaa;uniform sampler2D tA,tBloom,tAO,tDof;uniform float uT,uAsp,uDof,uExp;uniform vec2 uHalf;uniform vec3 uSunS;varying vec2 vUv;',
      'vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}',
      'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
      // edge smoothing for the fast mode (no MSAA): blur along the edge, judged on compressed luminance so neon does not dominate
      'float lu(vec3 c){float l=dot(c,vec3(.3,.59,.11));return l/(1.+l);}vec3 cm(vec2 u){vec3 c=texture2D(tA,u).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}vec3 fxaa(vec2 u){vec2 p=uHalf*.5;float a=lu(texture2D(tA,u-p).rgb),b=lu(texture2D(tA,u+p*vec2(1.,-1.)).rgb),c=lu(texture2D(tA,u+p*vec2(-1.,1.)).rgb),e=lu(texture2D(tA,u+p).rgb);vec3 m=texture2D(tA,u).rgb;float lm=lu(m),mn=min(lm,min(min(a,b),min(c,e))),mx=max(lm,max(max(a,b),max(c,e)));if(mx-mn<max(.02,mx*.10))return m;',
      ' vec2 d=vec2(-((a+b)-(c+e)),(a+c)-(b+e));float r=1./(min(abs(d.x),abs(d.y))+max((a+b+c+e)*.03,.004));d=clamp(d*r,-6.,6.)*p;vec3 A=.5*(cm(u-d*.1667)+cm(u+d*.1667)),B=A*.5+.25*(cm(u-d*.5)+cm(u+d*.5));A/=max(1.-max(A.r,max(A.g,A.b)),.01);B/=max(1.-max(B.r,max(B.g,B.b)),.01);float l=lu(B);return l<mn||l>mx?A:B;}',
      'float fo(vec2 u){return smoothstep(.06,.22,abs(coc(lz(u))));}',   // how far out of focus; averaged over a cross below, or a silhouette against the blur is a staircase
      'void main(){vec2 u=vUv,d=u-.5;vec3 c=uFxaa>.5?fxaa(u):vec3(texture2D(tA,u-d*.0016).r,texture2D(tA,u).g,texture2D(tA,u+d*.0016).b);',
      // a lone pixel far brighter than all four neighbours is a sliver of sun on an edge, not a thing: bring it down to them
      ' {vec2 p=uHalf*.5;vec3 m=max(max(texture2D(tA,u+vec2(p.x,0.)).rgb,texture2D(tA,u-vec2(p.x,0.)).rgb),max(texture2D(tA,u+vec2(0.,p.y)).rgb,texture2D(tA,u-vec2(0.,p.y)).rgb));c=min(c,m*1.1+.01);}',
      ' float ao=0.;ao+=texture2D(tAO,u+vec2(-.75,-.75)*uHalf*1.33).r;ao+=texture2D(tAO,u+vec2(1.25,-.75)*uHalf*1.33).r;ao+=texture2D(tAO,u+vec2(-.75,1.25)*uHalf*1.33).r;ao+=texture2D(tAO,u+vec2(1.25,1.25)*uHalf*1.33).r;ao*=.25;float lum=dot(c,vec3(.25,.6,.15));c*=mix(vec3(1.),mix(vec3(ao*.92,ao*.94,ao),vec3(1.),.1),1.-smoothstep(1.2,3.,lum));',
      ' if(uDof>.5){vec4 f=.25*(texture2D(tDof,u+uHalf*vec2(.75,.25))+texture2D(tDof,u+uHalf*vec2(-.25,.75))+texture2D(tDof,u+uHalf*vec2(-.75,-.25))+texture2D(tDof,u+uHalf*vec2(.25,-.75)));vec2 p=uHalf*.5;float k=(2.*fo(u)+fo(u+vec2(p.x,0.))+fo(u-vec2(p.x,0.))+fo(u+vec2(0.,p.y))+fo(u-vec2(0.,p.y)))/6.;c=mix(c,f.rgb,k);}',
      ' vec3 b=texture2D(tBloom,u).rgb;c=mix(c,b,.08)+b*.015;',
      ' if(uSunS.z>0.){vec3 g=vec3(0.);vec2 s=(uSunS.xy-u)/12.;vec2 p=u+s*h(gl_FragCoord.xy+fract(uT)*91.);for(int i=0;i<10;i++){g+=max(texture2D(tBloom,clamp(p,.001,.999)).rgb-.8,0.);p+=s;}c+=g*.1*uSunS.z*.055*vec3(1.,.72,.5);}',
      ' c*=uExp;float v=dot(d*vec2(uAsp*.62,1.),d*vec2(uAsp*.62,1.));c*=1.-.62*v;c=aces(c*1.32);c=pow(c,vec3(1.10));',
      ' float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c+vec3(.002,.004,.012)*(1.-l),c*vec3(1.02,1.,.965),smoothstep(.0,.8,l));c=clamp(c,0.,1.);',                     // blue blacks, warm whites
      ' c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(uT*7.)*311.)-.5)*(.030-.018*l);gl_FragColor=vec4(c,1.);}'].join('\n'),
      { tA: { value: null }, tBloom: { value: null }, tAO: { value: null }, tDof: { value: null }, tDep: { value: null }, uProj: uProj, uLens: uLens, uT: uT, uAsp: { value: 1.77 }, uDof: { value: 0 }, uExp: { value: +q('exp', 1) }, uHalf: { value: new THREE.Vector2() }, uFxaa: { value: 0 }, uSunS: { value: new THREE.Vector3() } });
    var samples = +q('msaa', opts.msaa !== undefined ? opts.msaa : opts.fast ? 0 : 2); mGrade.uniforms.uFxaa.value = samples || TAA ? 0 : 1; if (opts.fast) opts.adapt = q('adapt', '1') === '1';
    function resize(w, h) {
      var k = (opts.scale || 1) * gov.s; size0 = [w, h]; W = Math.max(2, Math.round(w * k)); H = Math.max(2, Math.round(h * k)); Object.keys(rt).forEach(function (k) { [].concat(rt[k]).forEach(function (r) { r.dispose(); }); }); rt = {};
      rt.main = makeRT(W, H, { depthBuffer: true, samples: samples }); rt.main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); rt.hist = TAA ? [0, 1].map(function () { return makeRT(W, H, q('hist', '') ? { type: HALF } : null); }) : []; mTaa.uniforms.uNew.value = 1; rt.tiny = makeRT(1, 1, { depthBuffer: true }); rt.ao = makeRT(W / 2, H / 2, { type: THREE.UnsignedByteType }); rt.pre = makeRT(W / 2, H / 2, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.dof = makeRT(W / 2, H / 2, { type: THREE.HalfFloatType }); rt.down = []; rt.up = []; for (var i = 0; i < 6; i++) { rt.down.push(makeRT(W >> (i + 1), H >> (i + 1))); if (i < 5) rt.up.push(makeRT(W >> (i + 1), H >> (i + 1))); }
      camera.aspect = w / h; camera.updateProjectionMatrix(); uRes.value.set(W, H); mGrade.uniforms.uHalf.value.set(2 / W, 2 / H); mGrade.uniforms.uAsp.value = mDof.uniforms.uAsp.value = w / h;
    }

    /* ------------------------------------------------------------ per frame */
    var P0 = new THREE.Vector3(), T0 = new THREE.Vector3(), R0 = new THREE.Matrix4(), plane = new THREE.Plane(), cq = new THREE.Vector4(), cp = new THREE.Vector4(), stats = {}, frame = 0;
    function mirror() { // the camera reflected in y = 0, clipped at the ground
      camera.updateMatrixWorld(); P0.setFromMatrixPosition(camera.matrixWorld); R0.extractRotation(camera.matrixWorld); T0.set(0, 0, -1).applyMatrix4(R0).add(P0); mir.position.set(P0.x, -P0.y, P0.z); mir.up.set(0, 1, 0).applyMatrix4(R0); mir.up.y *= -1; mir.up.negate(); mir.up.set(0, 1, 0).applyMatrix4(R0).reflect(new THREE.Vector3(0, 1, 0)); mir.lookAt(T0.x, -T0.y, T0.z); mir.near = camera.near; mir.far = camera.far; mir.updateMatrixWorld(); mir.projectionMatrix.copy(camera.projectionMatrix); mir.layers.set(0); mir.layers.enable(2);
      uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
      plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .0, 0)).applyMatrix4(mir.matrixWorldInverse); cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); var m = mir.projectionMatrix.elements; cq.x = (Math.sign(cp.x) + m[8]) / m[0]; cq.y = (Math.sign(cp.y) + m[9]) / m[5]; cq.z = -1; cq.w = (1 + m[10]) / m[14]; cp.multiplyScalar(2 / cp.dot(cq)); m[2] = cp.x; m[6] = cp.y; m[10] = cp.z + 1 - .003; m[14] = cp.w; mir.projectionMatrixInverse.copy(mir.projectionMatrix).invert();
      if (sun.shadow.map) { uShM.value = sun.shadow.map.texture; uShX.value.copy(sun.shadow.matrix); }
      renderer.setRenderTarget(mirRT); renderer.clear(); renderer.render(scene, mir);
    }
    var gl = renderer.getContext(), tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'), cur = null, log = []; function mark(n) { if (!api.prof || !tq) return; if (cur) gl.endQuery(tq.TIME_ELAPSED_EXT); cur = null; if (n) { cur = { n: n, q: gl.createQuery() }; gl.beginQuery(tq.TIME_ELAPSED_EXT, cur.q); log.push(cur); } }
    function times() { var o = {}, k = {}; log.forEach(function (e) { if (gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) { o[e.n] = (o[e.n] || 0) + gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6; k[e.n] = (k[e.n] || 0) + 1; } }); Object.keys(o).forEach(function (n) { o[n] = +(o[n] / k[n]).toFixed(2); }); log = []; return o; }
    var flatM = new THREE.MeshBasicMaterial({ color: 0x884444 });
    function render() {
      renderer.info.reset(); frame++;
      // the reflection and the shadow map are redrawn on alternate frames. The ground looks the reflection up with the matrix it was drawn with, so a moving camera stays right
      var doMir = frame < 4 || (frame & 1), doSh = frame < 4 || !(frame & (opts.fast ? 3 : 1));   // fast: shadows one frame in four, only the people move
      if (doSh && api.fx.indexOf('noshadow') < 0) { mark('shadow'); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt.tiny); shCam.position.copy(camera.position); renderer.render(scene, shCam); }
      if (doMir && api.fx.indexOf('nomir') < 0) { mark('mirror'); mirror(); } stats.mirTris = renderer.info.render.triangles;
      mark('main'); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); sortPalms(camera); scene.overrideMaterial = api.fx.indexOf('flat') >= 0 ? flatM : null; renderer.setRenderTarget(rt.main); var e = camera.projectionMatrix.elements, e8 = e[8], e9 = e[9], shot = rt.main.texture;
      if (TAA) { VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); e[8] += (JX[frame & 7] - .5) * 2 / W; e[9] += (JY[frame & 7] - .5) * 2 / H; }
      renderer.render(scene, camera); e[8] = e8; e[9] = e9; scene.overrideMaterial = null; stats.tris = renderer.info.render.triangles; stats.calls = renderer.info.render.calls;
      var dep = rt.main.depthTexture; uProj.value.set(1 / e[0], 1 / e[5], e[10], e[14]); uProj.value.z = e[10]; mAO.uniforms.tDep.value = mGrade.uniforms.tDep.value = dep;
      if (TAA) { mark('taa'); var u = mTaa.uniforms, A = rt.hist[frame & 1]; u.tA.value = shot; u.tDep.value = dep; u.tHist.value = rt.hist[1 - (frame & 1)].texture; u.uIV.value.copy(VP).invert(); MEN.forEach(function (v, i) { var g = api.movers && api.movers[i]; if (!g || !g.visible) { v.set(999, 999, 0, 0); return; } var p = g.matrixWorld.elements; GO[i].set(p[12] - v.x, p[13] - v.z, p[14] - v.y); if (GO[i].length() > .6) GO[i].set(0, 0, 0); v.set(p[12], p[14], p[13], 0); }); draw(mTaa, A); VP0.copy(VP); u.uNew.value = 0; shot = A.texture; }
      mark('ao'); if (api.fx.indexOf('noao') < 0) draw(mAO, rt.ao);
      var lazy = opts.fast && doSh && frame > 8, i;   // the shadow frame is the long one: it keeps the bloom of the frame before (the first halving stays, the lens blur reads it), which is what lets it fit 33 ms
      mark('bloom'); if (api.fx.indexOf('nobloom') < 0) { for (i = 0; i < (lazy ? camera.fov < 42 ? 1 : 0 : 6); i++) { mDown.uniforms.tA.value = i ? rt.down[i - 1].texture : shot; mDown.uniforms.uFirst.value = i ? 0 : 1; uPx.value.set(1 / (W >> i), 1 / (H >> i)); draw(mDown, rt.down[i]); }
      for (i = lazy ? -1 : 4; i >= 0; i--) { mUp.uniforms.tA.value = i === 4 ? rt.down[5].texture : rt.up[i + 1].texture; mUp.uniforms.tB.value = rt.down[i].texture; mUp.uniforms.uK.value = .62; uPx.value.set(1 / (W >> (i + 2)), 1 / (H >> (i + 2))); draw(mUp, rt.up[i]); } }
      // autofocus on the hero when he is in shot and near; longer lenses blur more
      var hx = spots.hero.x - camera.position.x, hz = spots.hero.z - camera.position.z; camera.getWorldDirection(T0); var hd = hx * T0.x + (1.4 - camera.position.y) * T0.y + hz * T0.z, f = api.focus || (hd > .8 && hd < 9 ? hd : 14), mm = 12 / Math.tan(camera.fov * PI / 360) / 1000, A = mm * mm / (1.8 * Math.max(.3, f - mm)) / .024; uLens.value.set(f, api.dof === undefined ? A / .020 : api.dof); var dofOn = camera.fov < 42 && api.fx.indexOf('nodof') < 0; mark('dof'); if (dofOn) { mPre.uniforms.tA.value = rt.down[0].texture; mPre.uniforms.tDep.value = dep; draw(mPre, rt.pre); mDof.uniforms.tA.value = rt.pre.texture; draw(mDof, rt.dof); }
      T0.copy(SUNV).multiplyScalar(1000).add(camera.position).project(camera); var vis = T0.z < 1 && Math.abs(T0.x) < 1.35 && Math.abs(T0.y) < 1.35 ? 1 - Math.max(0, Math.max(Math.abs(T0.x), Math.abs(T0.y)) - 1) / .35 : 0; mGrade.uniforms.uSunS.value.set(T0.x * .5 + .5, T0.y * .5 + .5, vis);
      u = mGrade.uniforms; u.tA.value = shot; u.tBloom.value = rt.up[0].texture; u.tAO.value = rt.ao.texture; u.tDof.value = rt.dof.texture; u.uDof.value = dofOn ? 1 : 0; mark('grade'); draw(mGrade, null); mark(null);
    }
    // opts.adapt: hold 30 fps by trading resolution (1 -> 0.8) when the machine is busy; looks once every 45 frames
    var low = TAA ? .8 : .85, gov = { s: 1, t: 0, n: 0 }, size0 = [1280, 720];
    function update(dt, t) { uT.value = t; if (!opts.adapt) return; var now = performance.now(); if (gov.n === 0) gov.t = now; if (++gov.n < 46) return; var ms = (now - gov.t) / 45, s = gov.s; gov.n = 0; if (ms > 35 && s > low) s = Math.max(low, s - .05); else if (ms < 26 && s < 1) s = Math.min(1, s + .05); if (s !== gov.s) { gov.s = s; resize(size0[0], size0[1]); } }

    var spots = { hero: { x: 12.5, z: -9.6, yaw: -PI / 2 }, crowd: [], npcs: [{ x: 10.6, z: -6.3, yaw: -2.2 }, { x: 17.5, z: -12.0, yaw: -1.2 }] };
    [[.5, -9.4], [-1.2, -8.0], [-1.0, -10.9], [-3.4, -9.5], [-3.6, -7.3], [-4.0, -11.4], [-6.2, -8.6], [-6.6, -10.4], [-8.8, -9.5]].forEach(function (p) { spots.crowd.push({ x: p[0], z: p[1], yaw: PI / 2 + (rnd() - .5) * .3 }); });
    var cams = { street: { p: [16.4, 1.62, -8.35], t: [-20, 2.9, -9.9], fov: 50 }, close: { p: [10.55, 1.52, -11.05], t: [12.62, 1.40, -9.42], fov: 34 }, crowd: { p: [6.4, 1.15, -8.2], t: [-6, 1.75, -9.9], fov: 46 }, low: { p: [20, .7, -7.6], t: [-10, 3.2, -12], fov: 40 }, beach: { p: [-46, 3, -9], t: [-90, 2.4, -5], fov: 50 }, wide: { p: [56, 24, 12], t: [-18, 0, -4], fov: 48 } };
    var api = { setScale: function (k) { opts.scale = k; resize(size0[0], size0[1]); }, times: times, fx: q('fx', ''), renderer: renderer, scene: scene, camera: camera, env: env, sun: sun, update: update, render: render, resize: resize, places: places, spots: spots, cams: cams, info: function () { return { triangles: stats.tris, mirrorTriangles: stats.mirTris, drawCalls: stats.calls, size: W + 'x' + H, lights: lights.length, build: TL }; } };
    resize(1280, 720); void autoClear0; void ground; void pool; return api;
  };
})();
