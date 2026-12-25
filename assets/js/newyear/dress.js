/* =============================================================================
   newyear/dress.js: the usual town dressed as Vice-Chancellor City. window.NYDress = function (T, ctx) -> part.

     part = { steps: [fn, ..], update(st), quality(0..2), off(),       as .dev/newyear/TOWN.md has it
              field: { value: texture }, fieldAt: Vector4,             the light of every lamp and tube on a plan of the town: rgb at ((x, z) - xy) * zw
              sky: { value: texture }, skyGLSL,                        the evening as a panorama (linear, half float); vec2 nySkyUv(vec3 dir)
              sheen: { value: 0..1 },                                  a cheap reflection of the sky in my own wet meshes; 0 as soon as there is a picture part, which has a real one
              show(),                                                  the old town steps aside and this one stands there: when every part is ready, or at the first update()
              palms: [[x, z, top, radius], ..], crown(id),             what stands in the sky's way: the palms, and how high a house and its sign reach
              materials()                                              those I put on a house while it stands between the camera and the man
              houses()                                                 [{ p, top }]: the eight, and how high each reaches

   Nothing solid is added, moved or taken away. Everything of the old town that I replace is only hidden, and what the Warthog can smash
   (lamps, benches, bushes, flowers) is dressed inside its own group, so that it flies with it. On the first frame of a year-round endgame the old
   town is put back whole. When the city has a boss of its own (st.fight) it stays, and ctx.parts.night turns it to night: more windows lit, stronger neon, another sky (baked with the first);
   nothing is cut open or thinned out for the camera then, because the camera is the man. Marks: userData.nyGlow on what glows (HDR colours), userData.nyWet = 0..1.5 on ground, paving, road and lake.
   userData.nyShade = 1: a mesh that is there for the shadow map only (it writes neither colour nor depth).
   ============================================================================= */
(function () {
  'use strict';
  window.NYDress = function (T, ctx) {
    var PI = Math.PI, scene = ctx.scene, mx = ctx.mx, MQ = mx(1) < 0, renderer = ctx.renderer, day = ctx.day, base = ctx.base || {};
    var SEED = 20270101; function rnd() { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; }
    function rr(a, b) { return a + (b - a) * rnd(); } function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    function hex(h, k) { var c = new T.Color(h); k = k === undefined ? 1 : k; return [c.r * k, c.g * k, c.b * k]; }
    var root = new T.Group(); root.name = 'nyDress';
    var hidden = [], undo = [], own = [], up = false, gone = false, qual = ctx.touch ? 0 : 2;          // own: everything with a dispose()
    function hide(o) { if (o && o.visible && hidden.indexOf(o) < 0) hidden.push(o); }          // they go together, in finish()
    function keep(o) { own.push(o); return o; }
    var uField = { value: null }, uFieldAt = { value: new T.Vector4(-64, -64, 1 / 128, 1 / 128) }, uPow = { value: 1 }, uNoise = { value: null }, uSky = { value: null }, uT = { value: 0 }, uDread = { value: 0 }, uNight = { value: 0 }, uWind = { value: new T.Vector4(0, 0, 1, 0) }, uDay = { value: null }, uDark = { value: null }, uFogC = { value: scene.fog.color }, uSheen = { value: 1 },
      uMan = { value: new T.Vector3() }, uCutR = { value: 3.1 }, uHills = { value: [0, 0, 0, 0].map(function () { return new T.Vector4(1e6, 0, 0, 0); }) }, tall = [];
    var sun0 = new T.Vector3(ctx.sunAt[0], 0, ctx.sunAt[2]).normalize();                 // where the sun went down

    /* ------------------------------------------------------------ shared GLSL */
    function v3(v) { return 'vec3(' + [v.x, v.y, v.z].map(function (n) { return n.toFixed(5); }).join() + ')'; }
    var NOISE = [
      'float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
      'float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}',
      'vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}',
      'float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h12(a),h12(vec2(b.x,a.y)),f.x),mix(h12(vec2(a.x,b.y)),h12(b),f.x),f.y);}',
      'float fbm(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}',
      'vec2 voro(vec2 p,float per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(mod(i+g,per));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}', ''].join('\n');
    var SKYFN = 'vec2 nySkyUv(vec3 d){return vec2(atan(d.z,d.x)*.1591549+.5,sqrt(max(asin(clamp(d.y,0.,1.)),0.)*.6366198)*.996+.002);}\n';      // v = sqrt(elevation): the horizon gets the pixels
    // the light of every tube and lamp, on a plan of the town; it thins out with height
    var FIELD = 'uniform sampler2D nyField;uniform vec4 nyFieldAt;uniform float nyPow;vec3 nyLight(vec3 p){vec2 u=(p.xz-nyFieldAt.xy)*nyFieldAt.zw;return texture2D(nyField,u).rgb*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5)*exp(-max(p.y-3.4,0.)*.30)*nyPow;}\n';
    // between the camera and the man a building opens a round window, soft at its edge (NYCUT). A hill that hides him dissolves altogether, with what grows on it (NYHILL, uHills: x, z, radius, how far gone). A plant (or a lamp: NYLAMP, it goes completely) that stands
    // in that line, or right before the lens, thins out whole, from foot to crown, so that nothing is ever sawn off (NYWHOLE): it is worked out from where it stands
    var CUTV = '#ifdef NYCUT\nuniform vec3 uMan;varying vec4 vCut,vMan;varying vec2 vPrj;\n#endif\n#ifdef NYWHOLE\nuniform vec3 uMan;uniform vec4 uHills[4];uniform float uNight;varying float vWh;\n#endif\n', CUTV2 = '\n#ifdef NYCUT\nvCut=gl_Position;vMan=projectionMatrix*viewMatrix*vec4(uMan,1.);vPrj=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);\n#endif\n#ifdef NYWHOLE\n{vec4 o_=vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\no_=instanceMatrix*o_;\n#endif\no_=modelMatrix*o_;vec2 m_=uMan.xz-cameraPosition.xz,q_=o_.xz-cameraPosition.xz;float t_=dot(q_,m_)/max(dot(m_,m_),.01);' +
      'vWh=min(smoothstep(3.2,4.8,length(q_)),mix(\n#ifdef NYLAMP\n0.\n#else\n.11\n#endif\n,1.,max(smoothstep(1.2,2.2,length(q_-m_*clamp(t_,0.,1.))),smoothstep(.93,1.,t_))));if(o_.y>.3)for(int i=0;i<4;i++)if(distance(o_.xz,uHills[i].xy)<uHills[i].z)vWh*=1.-uHills[i].w;\n#ifdef NYLAMP\nvWh=max(vWh,uNight);\n#else\nvWh=max(vWh,uNight*(1.-mix(1.,.78,smoothstep(2.,2.8,length(q_)))*step(0.,uv.y)*step(.9,position.y)*step(position.y,4.6)*(1.-smoothstep(2.6,4.6,length(q_)))));\n#endif\n}\n#endif\n';      // in the fight (first person) nothing thins out but the crown of a clipped tree he stands right behind
    var CUTF = '#ifdef NYHILL\nuniform vec4 uHills[4];void nyCut(){float g_=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<4;i++)if(distance(vNyUv,uHills[i].xy)<.5&&g_<uHills[i].w)discard;}\n#else\n#ifdef NYWHOLE\nvarying float vWh;void nyCut(){if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>vWh)discard;}\n#else\n#ifdef NYCUT\nuniform float uCutR;varying vec4 vCut,vMan;varying vec2 vPrj;void nyCut(){if(vCut.w>vMan.w+.4)return;vec2 q=(vCut.xy/vCut.w-vMan.xy/vMan.w)/vPrj*vMan.w;\n#ifdef NYLEAF\nq*=1.9;\n#endif\nif(length(q)<uCutR*(.72+.28*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))))discard;}\n#else\nvoid nyCut(){}\n#endif\n#endif\n#endif\n';
    function uni(s) { s.uniforms.nyField = uField; s.uniforms.nyFieldAt = uFieldAt; s.uniforms.nyPow = uPow; s.uniforms.nyNoise = uNoise; s.uniforms.nySky = uSky; s.uniforms.uT = uT; s.uniforms.uDread = uDread; s.uniforms.uMan = uMan; s.uniforms.uCutR = uCutR; s.uniforms.uHills = uHills; s.uniforms.uNight = uNight; s.uniforms.uWind = uWind; s.uniforms.nySheen = uSheen; }
    var hookN = 0;
    // three's Lambert, plus the light field. frag: GLSL after the vertex colour (vNy: world position; diffuseColor); vert: GLSL that may move `transformed`; last: GLSL on outgoingLight
    function lit(o, frag, vert, last) {
      var m = keep(new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o))), key = 'nyd' + (++hookN);
      m.onBeforeCompile = function (s) {
        uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNy;varying vec2 vNyUv;uniform float uT;uniform vec4 uWind;\n' + CUTV).replace('#include <begin_vertex>', '#include <begin_vertex>\nvNyUv=uv;\n' + (vert || ''))
          .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvNy=(modelMatrix*w_).xyz;}' + CUTV2);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNy;varying vec2 vNyUv;uniform sampler2D nyNoise,nySky;uniform float uT,uDread,nySheen;\n' + NOISE + SKYFN + FIELD + CUTF).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nnyCut();')
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + (frag || '')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*nyLight(vNy);')
          .replace('#include <opaque_fragment>', (last || '') + '\n#include <opaque_fragment>');
      };
      m.customProgramCacheKey = function () { return key + (m.defines ? (m.defines.NYCUT ? 'c' : '') + (m.defines.NYWHOLE ? 'w' : '') + (m.defines.NYHILL ? 'h' : '') : ''); }; m.userData.lit = [o, frag, vert, last]; return m;
    }

    /* ------------------------------------------------------------ passes on the graphics card: noise and the evening */
    var fsGeo = keep(new T.BufferGeometry()); fsGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    var fsScene = new T.Scene(), fsCam = new T.Camera(), fsMesh = new T.Mesh(fsGeo); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
    function pass(frag, u) { return new T.ShaderMaterial({ uniforms: u || {}, vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); }
    function draw(m, target, layer) { var was = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; fsMesh.material = m; try { renderer.setRenderTarget(target, layer || 0); renderer.render(fsScene, fsCam); } finally { renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = sh; } }
    function bakeNoise() {                                                               // r, g: fbm; b: hash; a: crack lines
      var rt = keep(new T.WebGLRenderTarget(512, 512, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: 4 }));
      var m = pass(NOISE + 'varying vec2 vUv;void main(){vec2 p=vUv;float a=fbm(p*6.,6.),b=fbm(p*14.+3.,14.);vec2 v=voro(p*7.+.35*vec2(fbm(p*10.,10.),fbm(p*10.+5.,10.)),7.);gl_FragColor=vec4(a,b,h12(floor(p*512.)),smoothstep(0.,.05,v.y));}');
      draw(m, rt); m.dispose(); uNoise.value = rt.texture;
    }
    var SW = ctx.touch ? 1536 : 3072, SH = ctx.touch ? 384 : 768, TILES = 8, skyRT = null, skyM = null, lat = null;
    var BASE = ['vec3 base(vec3 d){float s=.5+.5*dot(normalize(d.xz+1e-5),vec2(' + sun0.x.toFixed(4) + ',' + sun0.z.toFixed(4) + ')),h=d.y;',
      // toward the place where the sun went: a hot band, then magenta, then violet
      ' vec3 w=vec3(1.55,.47,.13);w=mix(w,vec3(1.30,.30,.15),smoothstep(.02,.11,h));w=mix(w,vec3(.82,.13,.26),smoothstep(.09,.24,h));w=mix(w,vec3(.32,.07,.29),smoothstep(.20,.42,h));w=mix(w,vec3(.075,.05,.21),smoothstep(.36,.66,h));w=mix(w,vec3(.016,.022,.085),smoothstep(.6,1.,h));',
      // and away from it: the afterglow, rose over dusty violet
      ' vec3 e=vec3(.46,.20,.27);e=mix(e,vec3(.38,.115,.27),smoothstep(.02,.12,h));e=mix(e,vec3(.135,.070,.235),smoothstep(.10,.28,h));e=mix(e,vec3(.042,.042,.165),smoothstep(.24,.50,h));e=mix(e,vec3(.012,.018,.075),smoothstep(.46,1.,h));',
      ' vec3 c=mix(e,w,smoothstep(.12,.98,s));vec3 S=' + v3(sun0) + ';c+=vec3(1.9,.72,.16)*exp(-acos(clamp(dot(d,S),-1.,1.))*4.2);return c;}'].join('\n');
    function skyStart() {
      skyRT = keep(new T.WebGLRenderTarget(SW, SH, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping, depthBuffer: false }));
      lat = new T.WebGL3DRenderTarget(128, 128, 32, { depthBuffer: false }); Object.assign(lat.texture, { type: T.HalfFloatType, format: T.RedFormat, internalFormat: 'R16F', minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); lat.texture.wrapS = lat.texture.wrapT = lat.texture.wrapR = T.RepeatWrapping;
      var l3 = pass(NOISE + 'uniform float uY;void main(){gl_FragColor=vec4(h13(vec3(floor(gl_FragCoord.xy)-64.,uY).xzy),0.,0.,1.);}', { uY: { value: 0 } });
      for (var i = 0; i < 32; i++) { l3.uniforms.uY.value = i; draw(l3, lat, i); } l3.dispose();
      skyM = pass(NOISE + ['varying vec2 vUv;uniform highp sampler3D tN;float n3t(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(tN,(i+f+vec3(64.5,.5,64.5)).xzy/vec3(128.,128.,32.)).r;}', BASE,
        'float dens(vec3 p,int oct){vec3 w=p*.8+vec3(13.1,0.,2.7);float hh=(p.y-1.5)/1.5;float prof=smoothstep(0.,.18,hh)*smoothstep(1.,.35,hh);if(prof<.3)return 0.;float cov=n3t(vec3(p.xz*.075,1.7).xzy)*.62+n3t(vec3(p.xz*.19,9.2).xzy)*.38,th=mix(.66,.31,smoothstep(.42,.72,cov)),s=0.,a=.5;for(int i=0;i<7;i++){if(i>=oct)break;s+=a*n3t(w);if((s+a*1.27)*.9*prof<th)return 0.;w=w*2.17+vec3(1.7,.6,2.9);a*=.56;}s*=.90;return clamp((s*prof-th)*5.,0.,1.);}',
        'void main(){float el=vUv.y*vUv.y*1.5707963,az=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));vec3 c=base(d);vec3 S=' + v3(sun0) + ';float mu=dot(d,S);',
        // torn high cloud, lit from below the horizon
        ' if(d.y>.02){vec2 p=d.xz/(d.y+.045);p=vec2(p.x*.8+p.y*.5,p.y*1.5-p.x*.7);vec2 wv=vec2(fbm(p*.7+4.,256.),fbm(p*.7+31.,256.));float ci=fbm(p*vec2(.55,1.5)+wv*2.6,256.);ci=smoothstep(.42,.78,ci)*smoothstep(.02,.14,d.y);vec3 cc=mix(vec3(.30,.115,.27),vec3(1.25,.31,.22),pow(.5+.5*mu,2.2));cc=mix(cc,vec3(.17,.075,.25),smoothstep(.35,.85,d.y));c=mix(c,cc,ci*.66);}',
        // the deck: marched, with a short march toward the glow for its hot undersides
        ' if(d.y>.012){float t0=1.5/(d.y+.012),t1=min(3./(d.y+.012),t0+16.);float Tr=1.;vec3 L=vec3(0.);float st=(t1-t0)/44.,t=t0+st*h12(gl_FragCoord.xy);float ph=.62+1.5*pow(max(mu,0.),5.);vec3 SL=normalize(S+vec3(0.,-.16,0.));',
        '  for(int i=0;i<44;i++){vec3 p=d*t;p.y=t*(d.y+.012);float k=dens(p,6);if(k>.003){float o=0.;for(int j=1;j<=4;j++){float s=float(j)*float(j)*.05;o+=dens(p+SL*s,4)*(.06+.07*float(j));}float hh=clamp((p.y-1.5)/1.5,0.,1.);',
        '    vec3 sn=mix(vec3(.62,.21,.36),vec3(2.05,.52,.19),pow(max(mu*.5+.5,0.),3.))*exp(-o*6.)*ph*mix(1.25,.35,hh);vec3 amb=mix(vec3(.17,.055,.16),vec3(.05,.045,.15),hh);float a=1.-exp(-k*st*5.5);vec3 far=base(normalize(vec3(d.x,max(d.y,.03),d.z)));L+=Tr*a*mix(sn+amb,far,1.-exp(-t*.013));Tr*=1.-a;if(Tr<.01)break;}t+=st;}',
        '  c=mix(c,c*Tr+L,smoothstep(.012,.06,d.y));}', ' gl_FragColor=vec4(min(c,vec3(8.)),1.);}'].join('\n'), { tN: { value: lat.texture } });
    }
    function skyTile(i) { skyRT.scissorTest = true; skyRT.scissor.set(Math.floor(SW * i / TILES), 0, Math.ceil(SW / TILES) + 1, SH); draw(skyM, skyRT); if (i === TILES - 1) { skyRT.scissorTest = false; skyM.dispose(); lat.dispose(); skyM = lat = null; uSky.value = uDay.value = skyRT.texture; nightSky(); } }
    // the same evening some hours on, made out of the first: indigo overhead, magenta where the city shines up into the haze, and the same torn clouds lit from below by it. A moon stands opposite the place where the sun went
    var MOON = new T.Vector3(mx(46), 34, -36).normalize();
    function nightSky() {
      var m = pass([BASE, 'uniform sampler2D tSky;varying vec2 vUv;void main(){float el=vUv.y*vUv.y*1.5707963,az=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)),c=texture2D(tSky,vUv).rgb,b=base(d);const vec3 K=vec3(.3,.5,.2);float h=d.y,r=clamp(dot(c,K)/(dot(b,K)+.003),0.,2.6),cl=smoothstep(.10,.62,abs(r-1.));',
        ' vec3 n=mix(vec3(.30,.052,.22),vec3(.125,.026,.17),smoothstep(0.,.10,h));n=mix(n,vec3(.036,.016,.105),smoothstep(.06,.24,h));n=mix(n,vec3(.011,.012,.062),smoothstep(.18,.45,h));n=mix(n,vec3(.004,.006,.034),smoothstep(.4,.9,h));',
        ' vec3 u=mix(vec3(.42,.070,.25),vec3(.115,.030,.150),smoothstep(.04,.26,h));u=mix(u,vec3(.026,.021,.074),smoothstep(.22,.62,h));n=mix(n,u*(.22+.62*r),cl*.85*smoothstep(.0,.07,h));',
        ' vec3 S=' + v3(sun0) + ';n+=vec3(.26,.045,.05)*exp(-acos(clamp(dot(d,S),-1.,1.))*3.4);float q=acos(clamp(dot(d,' + v3(MOON) + '),-1.,1.));n+=vec3(.16,.17,.34)*(exp(-q*9.)*.8+exp(-q*3.)*.22)*(1.-.45*cl);gl_FragColor=vec4(n,cl);}'].join('\n'), { tSky: { value: skyRT.texture } });
      var rt = keep(new T.WebGLRenderTarget(ctx.touch ? 1024 : 2048, ctx.touch ? 256 : 512, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping, depthBuffer: false })); draw(m, rt); m.dispose(); uDark.value = rt.texture;
    }
    var dome = null;
    function buildDome() {
      var m = keep(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, transparent: true, uniforms: { tSky: uDay, tDark: uDark, uNight: uNight, uK: uDread, uFogC: uFogC, uT: uT }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: NOISE + SKYFN + 'uniform sampler2D tSky,tDark;uniform float uK,uT,uNight;uniform vec3 uFogC;varying vec3 vD;void main(){vec3 d=normalize(vD);vec2 su=nySkyUv(vec3(d.x,max(d.y,0.),d.z));vec3 c=texture2D(tSky,su).rgb*.84;float dark=smoothstep(.55,.12,max(c.r,c.g));if(uNight>0.){vec4 n=texture2D(tDark,su);c=mix(c,n.rgb,uNight);dark=mix(dark,(1.-.9*n.a)*smoothstep(.24,.05,n.r),uNight);vec3 M=' + v3(MOON) + ';float q=acos(clamp(dot(d,M),-1.,1.))/.034;if(q<1.2){vec3 X=normalize(cross(M,vec3(0.,1.,0.)));vec2 m=vec2(dot(d,X),dot(d,cross(X,M)))/.034;float mr=.16*smoothstep(.34,.1,length(m-vec2(-.28,.30)))+.14*smoothstep(.30,.1,length(m-vec2(.22,.18)))+.12*smoothstep(.40,.1,length(m-vec2(-.05,-.35)))+.10*smoothstep(.22,.08,length(m-vec2(.5,-.2)));c=mix(c,vec3(3.0,2.95,3.3)*(1.-1.35*mr)*(1.-.18*q*q)*(1.-.55*n.a),smoothstep(1.02,.95,q)*uNight);dark*=step(1.1,q);}}' +
          'vec2 g=vec2(atan(d.z,d.x)*150.*sqrt(max(1.-d.y*d.y,.02)),asin(clamp(d.y,-1.,1.))*150.);vec2 id=floor(g);float st=h12(id);vec2 o=h22(id)*.5+.25;float tw=.75+.25*sin(uT*(1.+3.*fract(st*91.))+st*400.);float sz=mix(.10,.26,pow(fract(st*517.),6.));c+=step(.986-.012*uNight,st)*smoothstep(sz,sz*.35,length(fract(g)-o))*smoothstep(.12,.55,d.y)*dark*tw*vec3(.95,.92,1.1)*(.35+1.1*pow(fract(st*517.),3.));' +
          'c=mix(c,uFogC,smoothstep(.0,-.05,d.y));if(uNight>0.)c=mix(c,vec3(.004,.004,.014)+vec3(.95,.95,1.1)*step(.975,st)*smoothstep(sz,sz*.35,length(fract(g)-o)),smoothstep(45.,150.,cameraPosition.y)*uNight);float r=smoothstep(.0,.8,uK);c=mix(c,vec3(c.r*.8+c.g*.25,c.g*.12+c.b*.02,c.b*.22)*(1.-.62*r)*vec3(.75,.6,.7),r);c*=1.+(h12(gl_FragCoord.xy)-.5)*.05;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      dome = new T.Mesh(keep(new T.SphereGeometry(236, 32, 20)), m); dome.name = 'nySky'; dome.userData.nySky = 1; dome.frustumCulled = false; dome.renderOrder = -10; root.add(dome);
    }

    /* ------------------------------------------------------------ canvases, fonts, geometry collectors (as in world.js) */
    function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    var probe = canvas(8, 8).getContext('2d'); function has(f) { return ['monospace', 'serif'].every(function (b) { probe.font = '40px ' + b; var w = probe.measureText('Rejected & Significant 0123').width; probe.font = '40px "' + f + '",' + b; return Math.abs(probe.measureText('Rejected & Significant 0123').width - w) > .5; }); }
    function first(l) { for (var i = 0; i < l.length; i++) if (has(l[i])) return l[i]; return null; }
    var fD = first(['Futura', 'Century Gothic', 'Avenir Next', 'URW Gothic', 'Montserrat', 'Trebuchet MS', 'Ubuntu', 'Verdana']), fS = first(['Snell Roundhand', 'Savoye LET', 'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', 'Dancing Script', 'Z003', 'URW Chancery L']), fC = first(['Avenir Next Condensed', 'Arial Narrow', 'Bahnschrift Condensed', 'Roboto Condensed', 'Liberation Sans Narrow', 'Ubuntu Condensed']), fT = first(['Didot', 'Bodoni 72', 'Bodoni MT', 'Constantia', 'Georgia', 'Times New Roman']);
    var CX = fC ? 1 : .80, DECO = (fD ? '"' + fD + '",' : '') + 'sans-serif', SCRIPT = fS ? '"' + fS + '"' : (fT ? '"' + fT + '",' : '') + 'serif', COND = (fC ? '"' + fC + '",' : '') + 'Arial,Helvetica,sans-serif', DIDOT = (fT ? '"' + fT + '",' : '') + 'serif', SCW = fS ? '400' : 'italic 400';
    function Atlas(W, H) { this.c = canvas(W, H); this.g = this.c.getContext('2d'); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, W, H); this.W = W; this.H = H; this.x = this.y = this.h = 0; this.tx = 0; }
    Atlas.prototype.cell = function (w, h, fn, tall) {                       // tall ones share the first shelf
      if (tall) { var ox = this.x, oy = this.y, oh = this.h; this.x = this.tx; this.y = 0; this.h = 0; var r = this.cell(w, h, fn); this.tx = this.x; this.x = ox; this.y = oy; this.h = oh; return r; }
      if (this.x + w > this.W) { this.x = 0; this.y += this.h + 4; this.h = 0; } if (this.y + h > this.H) console.error('atlas full');
      var g = this.g, x = this.x, y = this.y; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); this.x += w + 4; this.h = Math.max(this.h, h);
      return { u0: x / this.W, v0: 1 - (y + h) / this.H, u1: (x + w) / this.W, v1: 1 - y / this.H, a: w / h };
    };
    function bent(g, P, px, col, lw) { // one glass tube: wide glow, coloured gas, white-hot middle
      g.save(); g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.strokeStyle = col; g.shadowColor = col; [[.55, 1.1], [.22, .5]].forEach(function (k) { g.globalAlpha = .55; g.shadowBlur = px * k[0]; g.lineWidth = lw * k[1]; g.stroke(P); }); g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = lw; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = lw * .62; g.stroke(P); g.strokeStyle = 'rgba(255,255,255,.80)'; g.lineWidth = lw * .34; g.stroke(P); g.restore();
    }
    function glyph(P, ch, x, y, px) { var p = new Path2D(); GL[ch][1](p); P.addPath(p, new DOMMatrix([px, 0, 0, px, x, y])); }
    function neonV(s, font, col, px) { px *= .66; return atlas.cell(Math.ceil(px * 1.55), Math.ceil(px * 1.40 * s.length + px * .55), function (g, W) {  var P = new Path2D(); for (var i = 0; i < s.length; i++) glyph(P, s[i], W / 2 - GL[s[i]][0] * px / 2, px * (.47 + i * 1.40), px); bent(g, P, px, col, px * .105); }); }
    function neonH(s, col, px, gap) { var w = 0; s.split('').forEach(function (c) { w += GL[c][0] + gap; }); w = (w - gap) * px; return atlas.cell(Math.ceil(w + px * 1.1), Math.ceil(px * 2), function (g) { var P = new Path2D(), x = px * .55; s.split('').forEach(function (c) { glyph(P, c, x, px * .5, px); x += (GL[c][0] + gap) * px; }); bent(g, P, px, col, px * .12); }); }
    function Geo() { this.p = []; this.n = []; this.c = []; this.u = []; this.d = []; this.x = []; }
    Geo.prototype.vert = function (p, n, c, u, d) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.u.push(u[0], u[1]); if (d) this.d.push(d[0], d[1], d[2], d[3]); return this.p.length / 3 - 1; };
    Geo.prototype.quad = function (a, b, c, d, n, col, uv, ex, col2) { // a b (bottom) c d (top), ccw from outside; n one normal or [na, nb]
      var na = n[0].length ? n[0] : n, nb = n[0].length ? n[1] : n, t = col2 || col, i = this.vert(a, na, col, uv[0], ex); this.vert(b, nb, col, uv[1], ex); this.vert(c, nb, t, uv[2], ex); this.vert(d, na, t, uv[3], ex); this.x.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    Geo.prototype.add = function (g, m, col) {
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, v = new T.Vector3(), b = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m), i;
      for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (K) this.c.push(K.getX(i) * col[0], K.getY(i) * col[1], K.getZ(i) * col[2]); else this.c.push(col[0], col[1], col[2]); }
      if (g.index) for (i = 0; i < g.index.count; i++) this.x.push(b + g.index.getX(i)); else for (i = 0; i < P.count; i++) this.x.push(b + i);
    };
    Geo.prototype.geometry = function () { var g = new T.BufferGeometry(), f = T.Float32BufferAttribute; g.setAttribute('position', new f(this.p, 3)); g.setAttribute('normal', new f(this.n, 3)); g.setAttribute('color', new f(this.c, 3)); g.setAttribute('uv', new f(this.u, 2)); if (this.d.length) g.setAttribute('aRoom', new f(this.d, 4)); g.setIndex(this.x); return g; };
    Geo.prototype.box = function (x, y, z, w, h, d, col, yaw, tint) { // y = bottom; uv in metres
      var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), self = this; w /= 2; d /= 2;
      function P(a, b, e) { return [x + a * c + e * s, y + b, z - a * s + e * c]; } function N(a, b, e) { return [a * c + e * s, b, -a * s + e * c]; }
      function f(A, B, D, E, n, W, H) { self.quad(A, B, D, E, n, col, [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], undefined, tint); }
      f(P(-w, 0, d), P(w, 0, d), P(w, h, d), P(-w, h, d), N(0, 0, 1), 2 * w, h); f(P(w, 0, -d), P(-w, 0, -d), P(-w, h, -d), P(w, h, -d), N(0, 0, -1), 2 * w, h);
      f(P(w, 0, d), P(w, 0, -d), P(w, h, -d), P(w, h, d), N(1, 0, 0), 2 * d, h); f(P(-w, 0, -d), P(-w, 0, d), P(-w, h, d), P(-w, h, -d), N(-1, 0, 0), 2 * d, h);
      f(P(-w, h, d), P(w, h, d), P(w, h, -d), P(-w, h, -d), N(0, 1, 0), 2 * w, 2 * d); f(P(-w, 0, -d), P(w, 0, -d), P(w, 0, d), P(-w, 0, d), N(0, -1, 0), 2 * w, 2 * d);
    };
    var M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E4 = new T.Euler(), V3 = new T.Vector3(), S3 = new T.Vector3();
    var NEON; var wall = new Geo(), metal = new Geo(), trimG = new Geo(), glass = new Geo(), glow = new Geo(), tubes = new Geo(), letters = new Geo(), signG = new Geo(), boards = new Geo();
    function mat(x, y, z, ry, sx, sy, sz, rx, rz) { return new T.Matrix4().compose(V3.set(x, y, z), Q4.setFromEuler(E4.set(rx || 0, ry || 0, rz || 0, 'YXZ')), S3.set(sx || 1, sy || sx || 1, sz || sx || 1)); }
    function panel(G, cell, cx, cy, cz, yaw, h, k) { // a flat quad carrying an atlas cell, h metres tall
      var w = h * cell.a / 2, c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c]; function P(a, b) { return [cx + a * c, cy + b, cz - a * s]; }
      G.quad(P(-w, -h / 2), P(w, -h / 2), P(w, h / 2), P(-w, h / 2), n, [k, k, k], [[cell.u0, cell.v0], [cell.u1, cell.v0], [cell.u1, cell.v1], [cell.u0, cell.v1]]); return w * 2;
    }
    function halo(cx, cy, cz, yaw, w, h, col, k) { // soft pool of coloured light on the wall behind a sign
      var c = Math.cos(yaw), s = Math.sin(yaw), n = [s, 0, c], N = 8; function P(a, b) { return [cx + a * w * c, cy + b * h, cz - a * w * s]; }
      function L(a, b) { var r = Math.min(1, Math.hypot(a, b) * 2), e = (1 - r) * (1 - r) * (1 + 2 * r) * k; return [col[0] * e, col[1] * e, col[2] * e]; }
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { var a0 = i / N - .5, a1 = a0 + 1 / N, b0 = j / N - .5, b1 = b0 + 1 / N, o = glow.p.length / 3; [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].forEach(function (q) { glow.vert(P(q[0], q[1]), n, L(q[0], q[1]), [0, 0]); }); glow.x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    }

    function nrgb(n) { return hex(NEON[n] || n); }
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
      reach = reach || 1.1; wallO = wallO === undefined ? .012 : wallO; var z = [0, 0, 0], g = [c[0] * .30, c[1] * .30, c[2] * .30], m = [c[0] * .10, c[1] * .10, c[2] * .10], self = this;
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
    var bushG = {}; function bushGeo(leaves, big) {
      leaves = leaves || 200; big = big || 1; if (bushG[leaves]) return bushG[leaves]; var G = new Geo(); for (var i = 0; i < leaves; i++) { var th = rnd() * 2 * PI, y = Math.pow(rnd(), .7), r = Math.sqrt(1 - y * y * .8) * rr(.6, 1), x = Math.cos(th) * r, z = Math.sin(th) * r, n = new T.Vector3(x, y * .9 + .25, z).normalize(), t = new T.Vector3(rr(-1, 1), rr(-.2, 1), rr(-1, 1)).cross(n).normalize(), b = new T.Vector3().crossVectors(n, t), l = rr(.12, .24) * big, w = l * .46, d = (.35 + .65 * r) * rr(.7, 1.15), c = rnd() < .07 && r > .85 ? [.75, .06, .22] : [.045 * d, .105 * d, .03 * d], P = [x, y * .95, z], N = [n.x, n.y, n.z];
        function q(a, e, k) { return [P[0] + t.x * a + b.x * e + n.x * k, P[1] + t.y * a + b.y * e + n.y * k, P[2] + t.z * a + b.z * e + n.z * k]; } G.quad(q(0, -l, 0), q(w, 0, .02), q(0, l, .03), q(-w, 0, .02), N, c, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      return (bushG[leaves] = G.geometry());
    }
    function palmGeo(o) {
      var G = new Geo(), H = o.h, N = o.far ? 3 : 12, R = o.far ? 5 : 9, i, j, ring = [], lean = o.lean, cx = function (t) { return lean * (t * t * .8 + .2 * Math.sin(t * 2.5)); };
      for (i = 0; i <= N * 3; i++) { var t = i / (N * 3), r = o.r * (1.05 - .42 * t + .7 * Math.exp(-t * 16)) * (1 + (i % 2 ? .05 : -.04)), k = .72 + .28 * (i % 2); for (j = 0; j <= R; j++) { var a = j / R * 2 * PI; ring.push(G.vert([cx(t) + r * Math.cos(a), t * H, r * Math.sin(a)], [Math.cos(a), .1, Math.sin(a)], [.215 * k, .18 * k, .15 * k], [j / R, -t])); } }
      for (i = 0; i < N * 3; i++) for (j = 0; j < R; j++) { var b = i * (R + 1) + j; G.x.push(b, b + R + 1, b + R + 2, b, b + R + 2, b + 1); }
      var top = new T.Vector3(lean, H, 0), F = o.fronds, UP = new T.Vector3(0, 1, 0);
      if (o.shaft) { G.add(new T.CylinderGeometry(o.r * .5, o.r * .78, 1.3, 9), mat(lean * .97, H + .1, 0), [.13, .22, .07]); top.y += .7; }
      for (i = 0; i < (o.bare ? 0 : 7); i++) G.add(new T.SphereGeometry(.13, 7, 5), mat(top.x + .3 * Math.cos(i * 2.3), top.y - .28 - .1 * (i % 3), .3 * Math.sin(i * 2.3)), [.20, .15, .05]);
      for (i = 0; i < F; i++) {
        var fr = (i + .5) / F, az = i * 2.39996 + rr(-.2, .2), el = (1.32 - 1.75 * Math.pow(fr, .85)) + rr(-.08, .08), L = o.len * (.8 + .3 * Math.sin(fr * PI)) * rr(.92, 1.06), old = fr > .94, dir = new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), p = top.clone().addScaledVector(dir, .12), M = o.leaf, prev = null, twist = rr(-.5, .5);
        for (j = 0; j <= M; j++) {
          t = j / M; var side = new T.Vector3().crossVectors(dir, UP); if (side.lengthSq() < .001) side.set(1, 0, 0); side.normalize().applyAxisAngle(dir, twist * t); var nup = new T.Vector3().crossVectors(side, dir).normalize(), rw = .035 * (1 - t) + .006, g = old ? [.12, .09, .045] : [.10 + .05 * t, .16 + .03 * t, .045];
          var A = p.clone().addScaledVector(side, -rw), B = p.clone().addScaledVector(side, rw), Nn = [nup.x, nup.y, nup.z]; if (prev) G.quad(prev[0].toArray(), prev[1].toArray(), B.toArray(), A.toArray(), Nn, g, [[t, 0], [t, 0], [t, 0], [t, 0]]); prev = [A, B];
          if (j > M * .13) { var ll = o.ll * Math.pow(Math.sin(PI * (.12 + .86 * t)), .7) * (t > .97 ? .6 : 1), w = o.lw || .047; [-1, 1].forEach(function (s) {
            var d = side.clone().multiplyScalar(s).addScaledVector(dir, .55 + .8 * t).addScaledVector(nup, .30 + rr(-.12, .12)).normalize(), droop = .42 + .25 * rnd(), l = ll * rr(.86, 1.06), b0 = p.clone(), m = b0.clone().addScaledVector(d, l * .55), e = m.clone().addScaledVector(d, l * .45); m.y -= droop * l * .14; e.y -= droop * l * .62;
            var wd = dir.clone().multiplyScalar(w), ln = new T.Vector3().crossVectors(d, dir).multiplyScalar(-s).normalize().lerp(new T.Vector3(Math.cos(az) * .4, .8, Math.sin(az) * .4), .35).normalize(), v = rr(.75, 1.2), c = old ? [.10 * v, .078 * v, .042 * v] : [.05 * v, .10 * v, .026 * v], c2 = old ? c : [.10 * v, .135 * v, .032 * v], LN = [ln.x, ln.y, ln.z], o0 = G.vert(b0.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(b0.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().sub(wd).toArray(), LN, c, [t, 1]); G.vert(m.clone().add(wd).toArray(), LN, c, [t, 1]); G.vert(e.toArray(), LN, c2, [t, 1]); G.x.push(o0, o0 + 1, o0 + 3, o0, o0 + 3, o0 + 2, o0 + 2, o0 + 3, o0 + 4); }); }
          p.addScaledVector(dir, L / M); dir.y -= (o.grav * (1.1 - .35 * el) + t * .035) * (24 / M); dir.normalize();
        }
      }
      return G.geometry();
    }


    /* ------------------------------------------------------------ neon and lit boards: one atlas. The big letters are bent from one tube each, as real ones are; the small print is a stroked face */
    // the big signs are bent from one tube per letter, as real ones are. Unit height, y down, [advance, path]; g is a Path2D
    var GL = (function () { var P = Math.PI, m = .56; function f(w, d) { return [w, d]; } return {
      A: f(.60, function (g) { g.moveTo(0, 1); g.lineTo(.30, 0); g.lineTo(.60, 1); g.moveTo(.11, .66); g.lineTo(.49, .66); }), B: f(.52, function (g) { g.moveTo(0, .47); g.lineTo(.26, .47); g.arc(.26, .735, .265, -P / 2, P / 2); g.lineTo(0, 1); g.lineTo(0, 0); g.lineTo(.24, 0); g.arc(.24, .235, .235, -P / 2, P / 2); }), C: f(.60, function (g) { g.arc(.32, .32, .32, -.35, P, true); g.lineTo(0, .68); g.arc(.32, .68, .32, P, .35, true); }),
      E: f(.46, function (g) { g.moveTo(.46, 0); g.lineTo(0, 0); g.lineTo(0, 1); g.lineTo(.46, 1); g.moveTo(0, .48); g.lineTo(.38, .48); }), H: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.56, 0); g.lineTo(.56, 1); g.moveTo(0, .48); g.lineTo(.56, .48); }), I: f(.02, function (g) { g.moveTo(.01, 0); g.lineTo(.01, 1); }),
      L: f(.44, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.lineTo(.44, 1); }), N: f(.58, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.58, 1); g.lineTo(.58, 0); }), O: f(.64, function (g) { g.arc(.32, .32, .32, P, 0); g.lineTo(.64, .68); g.arc(.32, .68, .32, 0, P); g.closePath(); }),
      P: f(.50, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.23, 0); g.arc(.23, .27, .27, -P / 2, P / 2); g.lineTo(0, .54); }), R: f(.52, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.23, 0); g.arc(.23, .265, .265, -P / 2, P / 2); g.lineTo(0, .53); g.moveTo(.24, .53); g.lineTo(.52, 1); }), T: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(.56, 0); g.moveTo(.28, 0); g.lineTo(.28, 1); }),
      U: f(.58, function (g) { g.moveTo(0, 0); g.lineTo(0, .71); g.arc(.29, .71, .29, P, 0, true); g.lineTo(.58, 0); }), V: f(.58, function (g) { g.moveTo(0, 0); g.lineTo(.29, 1); g.lineTo(.58, 0); }), Y: f(.56, function (g) { g.moveTo(0, 0); g.lineTo(.28, .5); g.lineTo(.56, 0); g.moveTo(.28, .5); g.lineTo(.28, 1); }),
      S: f(.52, function (g) { g.arc(.26, .255, .245, -.45, P / 2, true); g.arc(.26, .745, .245, -P / 2, P - .45); }), W: f(.84, function (g) { g.moveTo(0, 0); g.lineTo(.2, 1); g.lineTo(.42, .22); g.lineTo(.64, 1); g.lineTo(.84, 0); }), K: f(.52, function (g) { g.moveTo(0, 0); g.lineTo(0, 1); g.moveTo(.5, 0); g.lineTo(.02, .56); g.moveTo(.17, .4); g.lineTo(.52, 1); }), D: f(.58, function (g) { g.moveTo(0, 0); g.lineTo(.18, 0); g.arc(.18, .4, .4, -P / 2, 0); g.lineTo(.58, .6); g.arc(.18, .6, .4, 0, P / 2); g.lineTo(0, 1); g.closePath(); }),
      G: f(.62, function (g) { g.arc(.32, .32, .32, -.35, P, true); g.lineTo(0, .68); g.arc(.32, .68, .32, P, 0, true); g.lineTo(.64, .54); g.lineTo(.36, .54); }), a: f(.46, function (g) { g.arc(.22, .77, .21, 0, 2 * P); g.moveTo(.44, .55); g.lineTo(.44, 1); }), M: f(.7, function (g) { g.moveTo(0, 1); g.lineTo(0, 0); g.lineTo(.35, .7); g.lineTo(.7, 0); g.lineTo(.7, 1); }),
      '-': f(.26, function (g) { g.moveTo(0, .52); g.lineTo(.26, .52); }), '=': f(.42, function (g) { g.moveTo(0, .42); g.lineTo(.42, .42); g.moveTo(0, .66); g.lineTo(.42, .66); }), '1': f(.2, function (g) { g.moveTo(0, .2); g.lineTo(.2, 0); g.lineTo(.2, 1); }), '<': f(.42, function (g) { g.moveTo(.42, .22); g.lineTo(0, .52); g.lineTo(.42, .82); }), '.': f(.02, function (g) { g.moveTo(.01, .97); g.lineTo(.01, 1); }), '0': f(.50, function (g) { g.arc(.25, .25, .25, P, 0); g.lineTo(.50, .75); g.arc(.25, .75, .25, 0, P); g.closePath(); }), '5': f(.48, function (g) { g.moveTo(.44, 0); g.lineTo(.05, 0); g.lineTo(.02, .44); g.arc(.22, .70, .28, -2.2, 2.4); }), n: f(.42, function (g) { g.moveTo(0, 1); g.lineTo(0, .36); g.moveTo(0, .57); g.arc(.21, .57, .21, P, 0); g.lineTo(.42, 1); }), ' ': f(.3, function () {}) }; })();
    var atlas = null, BV = .27, CELL = {}, mLetC = null;                                 // below v = BV the atlas is lit boards (opaque), above it neon (black is nothing)
    var NC = { pink: '#ff2f8e', cyan: '#19e3ff', amber: '#ff9a2b', violet: '#a45cff', green: '#3dffa2', red: '#ff3b30', white: '#ffe9d0', blue: '#3f7bff' }; NEON = NC;
    function small(s, col, px) {                                                         // a line of small neon in the deco face
      var g = atlas.g; g.font = '500 ' + px + 'px ' + DECO; g.letterSpacing = px * .09 + 'px'; var w = Math.min(2040, Math.ceil(g.measureText(s).width + px * .9));
      return atlas.cell(w, Math.ceil(px * 1.7), function (g, W, H) { g.font = '500 ' + px + 'px ' + DECO; g.letterSpacing = px * .09 + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; g.save(); g.shadowColor = g.strokeStyle = col; g.globalAlpha = .5; g.shadowBlur = px * .5; g.lineWidth = px * .06; g.strokeText(s, W / 2, H / 2); g.restore(); g.fillStyle = col; g.globalAlpha = .85; g.fillText(s, W / 2, H / 2); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText(s, W / 2, H / 2); });
    }
    function icon(w, h, col, lw, fn) { return atlas.cell(w, h, function (g, W, H) { var P = new Path2D(), k = H; fn(P, W / k, 1); var Q = new Path2D(); Q.addPath(P, new DOMMatrix([k, 0, 0, k, 0, 0])); bent(g, Q, H * .5, col, lw); }); }
    function marquee(w, h, lines) {                                                      // black letters on lit glass, with the rails they hang on
      return atlas.cell(w, h, function (g, W, H) {
        var gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * .6); gr.addColorStop(0, '#fff4dc'); gr.addColorStop(1, '#f2c98f'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(120,70,40,.35)';
        lines.forEach(function (l) { g.fillRect(0, (l.y + l.s * .5) * H, W, 2); });
        lines.forEach(function (l) { g.fillStyle = l.c || '#1c1418'; g.font = '700 ' + l.s * H + 'px ' + COND; g.letterSpacing = l.s * H * .06 + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; var m = g.measureText(l.t).width, k = Math.min(1, W * .92 / m); g.save(); g.translate(W / 2, (l.y + .02) * H); g.scale(k, 1); g.fillText(l.t, 0, 0); g.restore(); });
      });
    }
    function drawSigns() {
      atlas = new Atlas(2048, 2048); var A = CELL; var wc = atlas.cell(16, 16, function (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 16); }); A.white = [(wc.u0 + wc.u1) / 2, (wc.v0 + wc.v1) / 2];
      A.boston = neonV('BROAD', '', NC.cyan, 124); A.helix = HX();
      A.warwick = neonH('WARWICK', NC.cyan, 104, .26); A.stats = neonH('STATS', NC.amber, 104, .34); A.post = neonH('POST', NC.cyan, 104, .3);
      A.bdi = neonH('BIG DATA', NC.pink, 104, .27); A.brava = neonH('BRaVa', NC.pink, 104, .28);
      A.library = neonH('LIBRARY', NC.amber, 104, .28); A.server = neonH('SERVER', NC.green, 104, .28);
      A.cup = icon(210, 200, NC.amber, 10, function (P) { P.moveTo(.18, .42); P.lineTo(.18, .70); P.arc(.34, .70, .16, PI, PI / 2, true); P.lineTo(.56, .86); P.arc(.56, .70, .16, PI / 2, 0, true); P.lineTo(.72, .42); P.closePath(); P.moveTo(.72, .5); P.arc(.76, .6, .1, -PI / 2, PI / 2); P.lineTo(.72, .7); [.33, .45, .57].forEach(function (x) { P.moveTo(x, .32); P.bezierCurveTo(x - .06, .25, x + .06, .19, x, .1); }); });
      A.mail = icon(270, 200, NC.pink, 10, function (P) { P.rect(.14, .2, 1.05, .62); P.moveTo(.14, .2); P.lineTo(.665, .56); P.lineTo(1.19, .2); });
      A.bell = icon(420, 200, NC.pink, 9, function (P) { for (var i = 0; i <= 50; i++) { var x = i / 50, y = .84 - .68 * Math.exp(-Math.pow((x - .5) * 5.4, 2) / 2); P[i ? 'lineTo' : 'moveTo'](.15 + x * 1.8, y); } P.moveTo(.1, .9); P.lineTo(2.0, .9); P.moveTo(1.05, .24); P.lineTo(1.05, .82); });
      function HX() { return atlas.cell(230, 620, function (g, W, H) { [[0, NC.cyan], [PI, NC.pink]].forEach(function (q) { var P = new Path2D(); for (var i = 0; i <= 80; i++) { var t = i / 80; P[i ? 'lineTo' : 'moveTo'](W / 2 + Math.sin(t * PI * 4 + q[0]) * W * .32, H * (.06 + .88 * t)); } bent(g, P, 90, q[1], 9); }); var R = new Path2D(); for (var i = 1; i < 24; i++) { var t = i / 24, x = Math.sin(t * PI * 4) * W * .32; if (Math.abs(x) > 14) { R.moveTo(W / 2 - x * .8, H * (.06 + .88 * t)); R.lineTo(W / 2 + x * .8, H * (.06 + .88 * t)); } } bent(g, R, 40, NC.amber, 4); }); }
      A.tWarwick = small('COFFEE IN, THEOREMS OUT', NC.pink, 46); A.tBoston = small('ROOMS BY THE EXOME', NC.pink, 46); A.tBrava = small('VACANCIES: RARE VARIANTS ONLY', NC.cyan, 46);
      A.tLibrary = small('OPEN LATE, LIKE YOUR REVISIONS', NC.cyan, 46); A.tServer = small('IT HUMS', NC.pink, 60); A.tPost = small('REJECTIONS GO FIRST CLASS', NC.amber, 46); A.tBdi = small('NOW SHOWING', NC.cyan, 46);
      if (atlas.y + atlas.h > 2048 * (1 - BV) && window.console) console.warn('NYDress: neon atlas', atlas.y + atlas.h);
      atlas.x = 0; atlas.y = Math.ceil(2048 * (1 - BV)) + 6; atlas.h = 0;
      A.mStats = marquee(900, 200, [{ t: 'TONIGHT: TWO TAILS', s: .40, y: .30 }, { t: 'STANDARD ERROR ONLY', s: .30, y: .74, c: '#b3143f' }]); A.mBdi = marquee(1000, 200, [{ t: 'THE HAIL JOB', s: .42, y: .30 }, { t: 'STILL RUNNING', s: .32, y: .74, c: '#b3143f' }]);
      A.banner = atlas.cell(1390, 160, function (g, W, H) { g.fillStyle = '#d8c8b8'; g.fillRect(0, 0, W, H); for (var i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(120,70,60,.07)'; g.fillRect(i * W / 26, 0, W / 40, H); } g.fillStyle = '#d2205f'; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 6, W, 6); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + H * .54 + 'px ' + DECO; g.letterSpacing = '12px'; g.fillText('HAPPY NEW YEAR*', W / 2 + 6, H * .41); g.fillStyle = '#3a2440'; g.font = '500 ' + H * .145 + 'px ' + DECO; g.letterSpacing = '2px'; g.fillText('* not significant after correction for multiple years', W / 2, H * .82); });
      // painted on the back walls, years ago: a big word and a small one
      [['warwick', 'n = 1', 'WE WERE THERE', '#7a2f3a', '#f3dcb6'], ['stats', 'n = 30', 'CALL IT NORMAL', '#235a62', '#f6e3c0'], ['boston', 'THIS WALL', 'IS A CONTROL', '#e6d6bb', '#26407a'], ['bdi', 'BIGGER n', 'INQUIRE WITHIN', '#1f5560', '#ffd58a'], ['brava', 'SINGLETON', 'SEEN ONCE. PUBLISHED.', '#43246e', '#ffc4da'], ['library', 'SILENCE', 'PEER REVIEW IN PROGRESS', '#7b3a2c', '#f8dfb4'], ['server', 'DO NOT TOUCH', 'NOBODY KNOWS WHAT IT DOES', '#141d3c', '#7fe8c0'], ['post', 'FIGURE 1', 'A WALL', '#efe0c8', '#8f2f38']].forEach(function (m, k) {
        A['w_' + m[0]] = atlas.cell(320, 146, function (g, W, H) {
          g.fillStyle = m[3]; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = m[4]; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, H - 16); g.textAlign = 'center'; g.textBaseline = 'middle';
          function put(s, px, y, f, sp) { g.font = f + px + 'px ' + DECO; g.letterSpacing = px * sp + 'px'; var q = Math.min(1, W * .86 / g.measureText(s).width); g.save(); g.translate(W / 2 + px * sp * q / 2, y * H); g.scale(q, 1); g.fillText(s, 0, 0); g.restore(); } put(m[1], 62, .42, '700 ', .05); put(m[2], 20, .78, '500 ', .12); g.fillRect(W * .3, H * .655, W * .4, 2);
          for (var i = 0; i < 420; i++) { var a = (i * .61803 + k * .37) % 1, b = (i * .75488 + k * .11) % 1; g.fillStyle = i % 3 ? 'rgba(30,18,24,.16)' : 'rgba(255,235,215,.10)'; g.fillRect(a * W, b * H, 1 + i % 5, 1 + i % 3); } for (i = 0; i < 9; i++) { g.fillStyle = 'rgba(20,12,18,.10)'; g.fillRect(((i * .618 + k * .21) % 1) * W, 0, 2 + i % 7, H * (.35 + .6 * ((i * .37) % 1))); }      // flaked, and rained on
        }); });
      var t = keep(new T.CanvasTexture(atlas.c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; atlas.tex = t;
    }

    var GLASS = [
        'void main(){nyCut();vec3 N=normalize(vN),T=vec3(N.z,0.,-N.x),V=normalize(vP-cameraPosition);float sd=vR.z,shop=step(.5,vR.w),club=step(1.5,vR.w);vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02));',
        ' float pad=mix(.7,.25,shop);vec3 R=vec3(vR.x+pad*2.,mix(2.75,3.4,shop),mix(4.2,6.5,shop)),p=vec3(vU.x+pad,vU.y+mix(.82,.45,shop),0.);',
        ' vec3 tt=(mix(vec3(0.),R,step(0.,d))-p)/d;float t=min(tt.x,min(tt.y,tt.z));vec3 h=p+d*t;vec3 r=vec3(h12(vec2(sd*91.7,3.)),h12(vec2(sd*37.1,7.)),h12(vec2(sd*11.3,13.)));',
        ' float lit=shop>.5?1.:step(mix(mix(.34,.13,uNight),.80,uDread),r.x);if(uDread>.35)lit*=step(.12*uDread,abs(sin(uT*(1.2+2.6*r.y)+r.z*40.)));vec3 lc=r.y<.62?vec3(1.,.60,.28):(r.y<.80?vec3(1.,.42,.40):(r.y<.92?vec3(.35,.62,1.):vec3(.8,.35,1.)));if(shop>.5)lc=mix(vec3(1.,.60,.30),lc,.35);if(club>.5)lc=mix(vec3(.12,.75,1.),vec3(.75,.16,1.),smoothstep(-.4,.4,sin(h.x*1.7+r.x*9.+uT*.5)));lc=mix(lc,vec3(1.,.14,.05),smoothstep(.45,.85,uDread));',
        ' vec3 lamp=vec3(R.x*.5,R.y-.35,R.z*.55);float ld=length(h-lamp);vec3 alb=mix(vec3(.62,.52,.44),vec3(.40,.50,.52),r.z);',
        ' float side=step(tt.x,t+1e-4);if(shop>.5&&side>.5){alb=mix(vec3(.30,.17,.11),vec3(.42,.30,.30),r.z);alb*=.7+.3*step(.06,fract(h.z*.9));alb=mix(alb,vec3(.09,.05,.035)*(.7+.5*step(.12,fract(h.z*2.7))),step(h.y,1.15));vec2 fq=vec2(fract(h.z*.62)-.5,h.y-1.95);float fr=step(abs(fq.x),.33)*step(abs(fq.y),.36),pi=step(abs(fq.x),.29)*step(abs(fq.y),.32);float ps=h12(vec2(floor(h.z*.62),sd*50.));alb=mix(alb,vec3(.03),fr);vec3 pa=mix(vec3(.55,.42,.30),vec3(.10,.17,.20),step(.5,ps)),pb=mix(vec3(.45,.10,.10),vec3(.55,.33,.12),step(.5,fract(ps*7.)));alb=mix(alb,mix(pa,pb,fract(ps*23.)<.4?step(length(fq-vec2(0.,(ps-.5)*.2)),.1+.14*fract(ps*13.)):fract(ps*23.)<.7?step(fq.y+.25*sin(fq.x*9.+ps*9.)*fract(ps*5.),(ps-.5)*.3):step(.5,fract(fq.x*(3.+4.*ps)+ps*fq.y*6.))),pi);} if(tt.z<=t+1e-4){vec2 w=h.xy;float pic=step(abs(w.x-R.x*(.3+.4*r.y)),.42)*step(abs(w.y-1.65),.3);alb=mix(alb,vec3(.10,.13,.2)+.3*vec3(r.z,r.x,r.y),pic);float sofa=step(w.y,.82-.12*step(.5,fract(w.x*1.1+r.x)))*step(.4,w.x)*step(w.x,R.x-.4);alb=mix(alb,vec3(.10,.05,.06),sofa);',
        '  if(shop>.5){float sh=fract(w.y/.42);vec2 bt=vec2(floor(w.x/.11),floor(w.y/.42));float hb=h12(bt+sd*70.);float bot=step(sh,.35+.5*hb)*step(.12,sh)*step(.18,fract(w.x/.11))*step(1.1,w.y)*step(w.y,2.9);vec3 bc=hb<.45?vec3(.75,.30,.05):hb<.7?vec3(.10,.34,.13):hb<.88?vec3(.62,.55,.42):vec3(.55,.08,.10);bc*=.35+1.3*smoothstep(.5,0.,abs(fract(w.x/.11)-.6));float back=.5+.9*exp(-sh*2.2);alb=mix(alb*.40*back*vec3(1.2,.8,.55),bc*back,bot*.9);alb=mix(alb,vec3(.05,.03,.025),step(sh,.07)*step(1.1,w.y)*step(w.y,2.9));alb=mix(alb,vec3(.09,.05,.04),step(w.y,1.08));}}',
        ' else if(tt.y<=t+1e-4){alb=d.y>0.?vec3(.8,.76,.7):vec3(.20,.12,.08)*(.7+.6*step(.5,fract(h.x*3.)));}else{alb*=.8;}',
        ' vec3 c=alb*lc*(3.4/(1.+ld*ld*.8)+.22)*mix(.7+.7*r.z,1.05,shop);if(d.y>0.&&tt.y<=t+1e-4){vec2 q=h.xz-lamp.xz;c+=lc*4.5*smoothstep(.24,.18,length(shop>.5?(fract(h.xz/1.3)-.5)*1.3:q));}',
        ' if(shop>.5){for(int k=0;k<2;k++){float zl=k==0?4.4:2.1;float tl=zl/d.z;if(tl<t){vec3 q=p+d*tl;float ix=floor(q.x/1.05),jr=h12(vec2(ix,sd*31.+float(k)*7.));float fx=fract(q.x/1.05)*1.05-.52+(jr-.5)*.3,y=q.y-(jr-.5)*.16;float hd=length(vec2(fx,(y-1.42)*.86))-.105,bd=max(abs(fx)-.21+max(0.,y-1.12)*.55,y-1.27);float ar=max(abs(abs(fx)-.2-.05*jr)-.045,abs(y-.98)-.24);float un=min(min(hd,bd),ar);float ps=smoothstep(.02,-.02,un)*step(.42,jr);float tb=step(abs(y-.74),.025)*step(abs(fx),.45)*step(jr,.42)+step(abs(fx),.03)*step(y,.74)*step(jr,.42);float pd=step(length(vec2(fx,(q.y-2.35)*1.25)),.13)*step(fract(jr*7.),.6);vec3 pc=mix(vec3(.05,.03,.035),.10+.12*cos(6.28*(jr*5.+vec3(0.,.3,.6))),.35)*lc*(.30+.9*smoothstep(.2,1.5,y));c=mix(c,pc,max(ps,tb));c=mix(c,lc*5.,pd);}}} c*=lit;if(lit<.5)c=alb*vec3(.012,.012,.022);',
        ' if(shop<.5){float cw=.10+.38*r.y;float x=vU.x/vR.x;float cu=max(step(x,cw),step(1.-cw*.8,x));float bl=step(1.-.55*step(.72,r.z)*r.x,vU.y/vR.y);float fold=.62+.38*sin(vU.x*46.+3.*sin(vU.y*2.));vec3 cc=mix(vec3(.65,.58,.5),vec3(.6,.35,.35),r.x)*fold;c=mix(c,cc*(lit*lc*.62+vec3(.03,.026,.045)),max(cu,bl)*.95);}',
        ' vec2 wob=texture2D(nyNoise,vP.xy*.05+vP.z*.05+sd).rg-.5;vec3 Nw=normalize(N+T*(wob.x*.05+(r.x-.5)*.018)+vec3(0.,wob.y*.04+(r.y-.5)*.012,0.));vec3 rf=reflect(V,Nw);float F=.045+.955*pow(1.-max(dot(-V,Nw),0.),5.);',
        ' vec3 e=texture2D(nySky,nySkyUv(vec3(rf.x,abs(rf.y),rf.z))).rgb;e=mix(e*(1.-.8*uDread),vec3(.05,.03,.06),smoothstep(.02,-.08,rf.y));',
        ' F=clamp(F*1.35+.05,0.,1.);c=c*(1.-F)*(1.+.55*uNight)+min(e,vec3(26.))*F;gl_FragColor=vec4(c*.82,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}'].join('\n');

    /* ------------------------------------------------------------ materials */
    var mWall, mStone, mGlass, mTube, mLet, PARTS = [];                                  // PARTS: the eight buildings { p, g, meshes, tube, let, at }
    function materials() {
      mWall = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNyUv*.14),b_=texture2D(nyNoise,vec2(vNyUv.x*.28,vNyUv.y*.022));float low_=smoothstep(1.7,.1,vNy.y)*(.30+.4*a_.g);diffuseColor.rgb*=(.82+.34*a_.r)*(1.-.22*smoothstep(.45,.75,b_.g)*smoothstep(.35,.6,a_.r))*(1.-.7*low_);');
      mStone = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.21+vNy.y*.13);diffuseColor.rgb*=.80+.38*a_.r;');
      mTube = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
      mTube.onBeforeCompile = function (s) { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CUTV).replace('#include <project_vertex>', '#include <project_vertex>' + CUTV2); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CUTF).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nnyCut();'); };
      mTube.customProgramCacheKey = function () { return 'nydt' + (this.defines && this.defines.NYCUT ? 'c' : ''); };
      mLet = keep(new T.MeshBasicMaterial({ vertexColors: true, map: atlas.tex, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false, fog: false }));
      mLet.onBeforeCompile = function (s) { mTube.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nfloat m_=max(sampledDiffuseColor.r,max(sampledDiffuseColor.g,sampledDiffuseColor.b));gl_FragColor=vec4(outgoingLight,vMapUv.y<' + BV.toFixed(3) + '?1.:vMapUv.x<.0078&&vMapUv.y>.9922?0.:smoothstep(.25,.7,m_)*.92);'); };
      mLet.customProgramCacheKey = function () { return 'nydl' + (this.defines && this.defines.NYCUT ? 'c' : ''); };
      // windows: a ray-cast room behind each pane, a party in the shops, the evening in the glass
      mGlass = keep(new T.ShaderMaterial({ fog: true, uniforms: Object.assign({ nySky: uSky, nyNoise: uNoise, uDread: uDread, uNight: uNight, uT: uT, uMan: uMan, uCutR: uCutR }, T.UniformsUtils.clone(T.UniformsLib.fog)),
        vertexShader: CUTV + '#include <fog_pars_vertex>\nattribute vec4 aRoom;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;void main(){vR=aRoom;vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n' + CUTV2 + '}',
        fragmentShader: NOISE + SKYFN + CUTF + '#include <fog_pars_fragment>\nuniform sampler2D nySky,nyNoise;uniform float uDread,uNight,uT;varying vec4 vR;varying vec2 vU;varying vec3 vN,vP;\n' + GLASS }));
    }
    function cutOf(m) {
      var c; if (m.userData.lit) c = lit.apply(null, m.userData.lit); else if (m.isShaderMaterial) c = keep(new T.ShaderMaterial({ fog: m.fog, uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }));
      else { c = keep(m.clone()); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
      c.defines = Object.assign({}, c.defines, { NYCUT: 1 }); if (m.userData.lit) c.color = m.color; return c;
    }

    /* ------------------------------------------------------------ the light field: every lamp and tube registers here, in the world's own coordinates */
    var lights = [], HERE = null; function light(x, y, z, c, k) { var g = (c[0] * .3 + c[1] * .5 + c[2] * .2) * .38 + .04; c = [c[0] * .62 + g, c[1] * .62 + g, c[2] * .62 + g]; if (HERE) { var a = ctx.placeAt(HERE, x, z); x = a.x; z = a.z; } lights.push([x, y, z, c, k]); }
    function buildField() {
      var W = 192, S = 128, acc = new Float32Array(W * W * 3), d = new Uint16Array(W * W * 4), h = T.DataUtils.toHalfFloat, i, k;
      lights.forEach(function (l) { var R = 15, x0 = Math.max(0, Math.floor((l[0] - R + 64) / S * W)), x1 = Math.min(W - 1, Math.ceil((l[0] + R + 64) / S * W)), z0 = Math.max(0, Math.floor((l[2] - R + 64) / S * W)), z1 = Math.min(W - 1, Math.ceil((l[2] + R + 64) / S * W)), y = Math.max(1.3, l[1]); for (var j = z0; j <= z1; j++) for (var i = x0; i <= x1; i++) { var dx = (i + .5) / W * S - 64 - l[0], dz = (j + .5) / W * S - 64 - l[2], r2 = dx * dx + dz * dz, e = l[4] * 2.9 * y / Math.pow(r2 + y * y, 1.5) * Math.max(0, 1 - r2 / (R * R)), o = (j * W + i) * 3; acc[o] += l[3][0] * e; acc[o + 1] += l[3][1] * e; acc[o + 2] += l[3][2] * e; } });
      for (i = 0; i < W * W; i++) { for (k = 0; k < 3; k++) d[i * 4 + k] = h(Math.min(acc[i * 3 + k], 12)); d[i * 4 + 3] = h(1); }
      var t = keep(new T.DataTexture(d, W, W, T.RGBAFormat, T.HalfFloatType)); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; uField.value = t;
    }

    /* ------------------------------------------------------------ the eight buildings. The plan is the old footprint with its corners turned; the door stays where it is
       r corner radii [left, right], n upper floors, nm / nt / nb neon of name frame, trim, base; py a stepped pylon { x, w, top }; sign the name { cell, x, y, h (letter) } */
    var LOOK = {
      warwick: { wall: 0xe07a63, trim: 0xf6e7cf, base: 0xc8604e, r: [2.0, 2.0], n: 0, nt: 'pink', cap: 'cyan', py: { x: .25, w: 5.6, top: 7.1, c: 0xf6e7cf, n: 'pink' }, name: { c: 'warwick', x: .25, y: 6.05, h: .84 }, tag: { c: 'tWarwick', x: 0, h: .5 }, icons: [['cup', -3.5, 6.05, 1.25]], stripes: 3 },
      stats: { wall: 0xf3dcae, trim: 0xfff2d8, base: 0xc48f70, r: [.4, .4], n: 0, nt: 'amber', cap: 'amber', zig: [[8.6, 6.9], [6.6, 7.8], [3.4, 8.6]], name: { c: 'stats', x: 0, y: 7.0, h: 1.12 }, board: { c: 'mStats', w: 6.6, h: 1.35, d: 1.15 }, icons: [['bell', 0, 8.35, .95]], fins: 'amber' },
      boston: { wall: 0x8fa9cf, trim: 0xf4f1ea, base: 0x4a5f8c, r: [.4, 2.6], n: 2, nt: 'cyan', cap: 'cyan', brow: .45, py: { x: -4.1, w: 2.5, top: 12.6, c: 0xf4f1ea, n: 'cyan' }, blade: { c: 'boston', x: -4.1, y: 8.55, h: 6.9 }, tag: { c: 'tBoston', x: 2.6, h: .56 }, tank: 1 },
      bdi: { wall: 0x7fd0cb, trim: 0xf7efe0, base: 0x2f7f86, r: [2.2, .4], n: 1, nt: 'pink', cap: 'cyan', name: { c: 'bdi', x: .4, y: 8.05, h: 1.1 }, board: { c: 'mBdi', w: 7.4, h: 1.4, d: 1.15 }, tagUp: { c: 'tBdi', x: 0, y: 6.15, h: .6 }, py: { x: 5.0, w: 1.5, top: 10.0, c: 0xf7efe0, n: 'pink' }, noFront: 1 },
      brava: { wall: 0xb79af0, trim: 0xfbeef6, base: 0x6b4fb0, r: [2.4, 2.4], n: 1, nt: 'violet', cap: 'pink', brow: .5, py: { x: 0, w: 2.7, top: 9.9, c: 0xfbeef6, n: 'pink' }, blade: { c: 'helix', x: 0, y: 6.0, h: 2.9, bare: 1 }, name: { c: 'brava', x: 0, y: 8.55, h: 1.2 }, tag: { c: 'tBrava', x: 0, h: .52 } },
      library: { wall: 0xf3c3a4, trim: 0xfff0dc, base: 0xc98a72, r: [.4, .4], n: 1, nt: 'amber', cap: 'amber', zig: [[8.4, 7.9], [5.4, 9.0], [2.4, 9.8]], name: { c: 'library', x: 0, y: 7.85, h: 1.1 }, tag: { c: 'tLibrary', x: 0, h: .52 }, fins: 'amber' },
      server: { wall: 0x3c4a78, trim: 0x8fa3d8, base: 0x232a4a, r: [.4, .4], n: 0, nt: 'green', cap: 'cyan', club: 1, rack: 1, zig: [[6.6, 7.4]], name: { c: 'server', x: 0, y: 7.1, h: 1.0 }, tag: { c: 'tServer', x: 0, h: .62 } },
      post: { wall: 0xf08d7c, trim: 0xfff0e0, base: 0xc25a50, r: [2.0, .4], n: 0, nt: 'cyan', cap: 'pink', py: { x: .6, w: 5.0, top: 7.0, c: 0xfff0e0, n: 'cyan' }, name: { c: 'post', x: 1.3, y: 6.0, h: 1.05 }, icons: [['mail', -1.55, 6.0, 1.05]], tag: { c: 'tPost', x: 0, h: .5 }, stripes: 3 }
    };
    function putGlow(L, G) { // glow quads (white times colour) into the letters mesh: they need a white texel
      var w = CELL.white, b = L.p.length / 3, i; for (i = 0; i < G.p.length / 3; i++) L.vert(G.p.slice(i * 3, i * 3 + 3), G.n.slice(i * 3, i * 3 + 3), G.c.slice(i * 3, i * 3 + 3), w); G.x.forEach(function (k) { L.x.push(b + k); });
    }
    function sign(cell, x, y, z, h, col, k, bare) {                                      // a dark board, a tube round it, the name in glass. h: height of the whole cell
      var w = h * cell.a, c = nrgb(col), hot = [c[0] * 2.6 + .1, c[1] * 2.6 + .1, c[2] * 2.6 + .1], W = w + .1, H = h * (bare ? 1 : .86), t = .05;
      if (!bare) { wall.box(x, y - H / 2 - .08, z, W + .16, H + .16, .26, hex(0x17101f)); z += .16;
        [[0, H / 2], [0, -H / 2]].forEach(function (q) { tubes.box(x + q[0], y + q[1] - t / 2, z, W, t, t, hot); }); [-1, 1].forEach(function (s) { tubes.box(x + s * W / 2, y - H / 2, z, t, H, t, hot); }); }
      panel(letters, cell, x, y, z + .05, 0, h, k || 1.9); light(x, Math.min(y, 5), z + 1.8, c, .8); return z;
    }
    function raise(p) {
      var o = LOOK[p.id] || LOOK.warwick, w = p.w, d = p.d, H = p.h, Z = d / 2, G = 4.12, B0 = .3, i, j, s, q; HERE = p;
      wall = new Geo(); trimG = wall; glass = new Geo(); glow = new Geo(); tubes = new Geo(); letters = new Geo();
      var P = new Path(0, Z, 0, w, d, o.r, 1), S = P.S, front = P.seg('front'), cl = P.seg('cl'), cr = P.seg('cr'), FA = cl.s, FB = cr.s + cr.L, mid = front.s + (w / 2 - o.r[0]), col = hex(o.wall), trim = hex(o.trim), bc = hex(o.base), fr = hex(0xe8e0d2, .9), dk = hex(0x2a2228), n = o.n, F = n ? (H - .1 - G) / n : 0;
      function band(y0, y1, list, sill, head, type, fr2, mull, wc) { P.slab(wall, 0, S, y0, sill, -.36, 0, wc, 'ft'); P.slab(wall, 0, S, head, y1, -.36, 0, wc, 'fb'); var s = 0; list.forEach(function (v) { P.slab(wall, s, v[0], sill, head, -.36, 0, wc, 'fe'); P.window(v[0], v[1], sill, head, v[2] === undefined ? type : v[2], fr2, mull(v)); s = v[1]; }); P.slab(wall, s, S, sill, head, -.36, 0, wc, 'fe'); }
      // the ground floor: shop windows either side of the door, round the corners, a few at the sides
      var shop = [], st = o.club ? 2 : 1; P.segs.forEach(function (g) {
        if (g.tag === 'front') [[g.s + .16, mid - 1.42], [mid + 1.42, g.s + g.L - .16]].forEach(function (r) { var L = r[1] - r[0], k = Math.max(1, Math.round(L / 3)); if (L > .9) for (var i = 0; i < k; i++) shop.push([r[0] + L * i / k + (i ? .1 : 0), r[0] + L * (i + 1) / k - (i < k - 1 ? .1 : 0), st]); });
        else if (g.arc && g.R > 1.2) shop.push([g.s + .1, g.s + g.L - .1, st]); else if (g.tag === 'back') [1.35, g.L - 1.35].forEach(function (c) { shop.push([g.s + c - .8, g.s + c + .8, 0]); }); else if (!g.arc) { var k = Math.max(1, Math.round(g.L / 3.4)); for (var j = 0; j < k; j++) { var c = g.s + g.L * (j + .5) / k; shop.push([c - .8, c + .8, st]); } }
      });
      band(B0, G, shop, B0 + .42, G - .72, 1, dk, function (v) { return Math.max(1, Math.round((v[1] - v[0]) / 1.4)); }, bc); P.slab(wall, 0, S, 0, B0, 0, .22, hex(0x3b3640), 'ft');
      for (i = 0; i < n; i++) {                                                           // the floors above: ribbon windows
        var y = G + i * F, all = []; P.segs.forEach(function (g) {
          if (g.arc) { if (g.R > 1.2) all.push([g.s + .1, g.s + g.L - .1]); return; } if (g.tag === 'front' && o.noFront) return; var L = g.L - .5, k = Math.max(1, Math.round(L / (g.tag === 'front' ? 2.3 : 2.9))), b = L / k;
          for (var j = 0; j < k; j++) { var c = g.s + .25 + b * (j + .5), hw = b * .5 - .16; if (g.tag === 'front' && o.py && Math.abs(c - mid - o.py.x) < o.py.w / 2 + hw + .05) continue; all.push([c - hw, c + hw]); } });
        band(y, y + F, all, y + F * .30, y + F * .80, 0, fr, function (v) { return Math.max(2, Math.round((v[1] - v[0]) / .8)); }, col);
        all.forEach(function (v) { P.slab(wall, v[0] - .06, v[1] + .06, y + F * .30 - .1, y + F * .30, 0, .1, trim, 'ftbe'); });
        if (o.brow) { P.slab(wall, FA - 1.2, FB + 1.2, y + F * .80 + .06, y + F * .80 + .2, 0, o.brow, trim, 'ftbe'); P.neon(FA - 1.2, FB + 1.2, y + F * .80 + .13, o.brow + .02, o.nt, 3.4, .012, .9); }
      }
      var top0 = G + n * F; P.slab(wall, 0, S, top0, H + .55, -.3, 0, col, 'fti'); P.slab(wall, 0, S, H + .55, H + .68, -.36, .1, trim, 'ftbi'); P.neon(0, S, H + .46, .05, o.cap, 3.2, .012, .7);
      if (o.stripes) for (i = 0; i < o.stripes; i++) P.slab(wall, 0, S, G + .42 + i * .2, G + .5 + i * .2, 0, .05, trim, 'ftbe');
      // roof
      var c0 = wall.p.length / 3, sts = P.stops(0, S), rc = hex(0x51485a); wall.vert([0, H, 0], [0, 1, 0], rc, [0, 0]); sts.forEach(function (s) { var a = P.at(s); wall.vert([a[0] - a[2] * .28, H, a[1] - a[3] * .28], [0, 1, 0], rc, [a[0], a[1]]); }); for (i = 0; i < sts.length - 1; i++) wall.x.push(c0, c0 + 1 + i, c0 + 2 + i); wall.x.push(c0, c0 + sts.length, c0 + 1);
      for (i = 0; i < 4; i++) { var rw = rr(.9, 1.7); wall.box(rr(-.32, .32) * w, H, -rr(.05, .32) * d, rw, rr(.6, 1.2), rr(.8, 1.4), hex(pick([0x9a94a0, 0x77727f, 0xb5a9a6]))); }
      if (o.tank) { wall.add(new T.CylinderGeometry(1.0, 1.0, 1.7, 18), mat(w * .24, H + 2.2, -d * .2), hex(0x8b6f62)); wall.add(new T.ConeGeometry(1.15, .6, 18), mat(w * .24, H + 3.35, -d * .2), hex(0x5c4a4c)); for (i = 0; i < 4; i++) wall.box(w * .24 + (i % 2 ? .6 : -.6), H, -d * .2 + (i < 2 ? .6 : -.6), .1, 1.4, .1, hex(0x3a3440)); }
      // the eyebrow over the pavement, lit underneath; the marker hangs below it
      var cd = o.board ? .8 : 1.0; P.slab(wall, FA + .05, FB - .05, G, G + .24, 0, cd, trim, 'ftbe', hex(0xffe9cc, .8)); P.neon(FA + .05, FB - .05, G + .12, cd + .02, o.nt, 3.8, .02, .7);
      for (s = FA + .7; s < FB - .3; s += 1.7) { P.slab(tubes, s - .1, s + .1, G - .02, G - .005, cd * .45, cd * .45 + .2, [4.6, 2.9, 1.4], 'b', [4.6, 2.9, 1.4]); q = P.at(s); light(q[0] + q[2] * 1.1, 2.9, q[1] + q[3] * 1.1, o.club ? [.3, .6, 1] : [1, .62, .32], .55); }
      [['left', 1], ['right', 1], ['back', .5]].forEach(function (e) { var g = P.seg(e[0]); for (s = g.s + 1.4; s < g.s + g.L; s += 3) { q = P.at(s); light(q[0] + q[2] * 1.2, 2, q[1] + q[3] * 1.2, o.club ? [.4, .45, 1] : [1, .58, .36], .5 * e[1]); } });
      // round the corner: the front's line of light and its stripes go all the way, a lamp over every window, and what a back wall has
      [[0, FA + .05], [FB - .05, S]].forEach(function (r) { P.slab(wall, r[0], r[1], G + .03, G + .21, 0, .24, trim, 'ftb'); P.neon(r[0], r[1], G + .12, .26, o.nt, 2.8, .012, .8); if (!o.stripes) for (i = 0; i < 2; i++) P.slab(wall, r[0], r[1], G + .42 + i * .17, G + .49 + i * .17, 0, .05, trim, 'ftb'); });
      shop.forEach(function (v) { var c = (v[0] + v[1]) / 2; if (c > FA && c < FB) return; q = P.at(c); var yw = Math.atan2(q[2], q[3]), X = q[0], Zz = q[1], nx = q[2], nz = q[3]; wall.box(X + nx * .12, 3.70, Zz + nz * .12, .10, .08, .26, dk, yw); wall.box(X + nx * .24, 3.62, Zz + nz * .24, .34, .10, .26, dk, yw); tubes.box(X + nx * .24, 3.555, Zz + nz * .24, .24, .06, .17, o.club ? [1.4, 2.4, 3.8] : [4.2, 2.6, 1.2], yw); halo(X + nx * .014, 2.95, Zz + nz * .014, yw, 2.6, 2.6, o.club ? [.35, .6, 1] : [1, .58, .28], .5); });
      wall.box(w / 2 - .46, 0, -Z - .07, .11, H + .5, .11, dk); wall.box(w / 2 - .46, H + .1, -Z - .09, .26, .2, .18, dk); wall.box(-w / 2 + .40, .75, -Z - .09, .42, .62, .16, hex(0x8b8790)); wall.box(-w / 2 + .40, 1.37, -Z - .06, .06, G - 1.37, .06, dk);
      var mw = Math.min(5.2, w - 5.6), mh = mw / CELL['w_' + p.id].a, my = 2.35; wall.box(0, my - mh / 2 - .07, -Z - .02, mw + .14, mh + .14, .07, trim); panel(letters, CELL['w_' + p.id], 0, my, -Z - .075, PI, mh, .46); [-.27, .27].forEach(function (a) { wall.box(a * mw, my + mh / 2 + .30, -Z - .22, .05, .05, .44, dk); wall.box(a * mw, my + mh / 2 + .22, -Z - .42, .42, .11, .2, dk); tubes.box(a * mw, my + mh / 2 + .17, -Z - .42, .30, .05, .12, [4.2, 2.8, 1.5]); halo(a * mw, my + mh * .22, -Z - .085, PI, mw * .72, mh * 1.05, [1, .66, .36], .30); });
      // stepped top: a ziggurat of slabs, or a pylon with fins and tubes up its edges
      var fz = Z + .10; if (o.zig) { var y0 = H + .3; o.zig.forEach(function (z, i) { wall.box(0, y0, fz - .55 + i * .06, z[0], z[1] - y0, 1.0, i % 2 ? trim : col); wall.box(0, z[1], fz - .55 + i * .06, z[0] + .16, .12, 1.12, trim); [-1, 1].forEach(function (sd) { tubes.box(sd * (z[0] / 2 - .1), y0 + .1, fz - .02 + i * .06, .05, z[1] - y0 - .2, .05, scaled(o.nt, 2.4)); }); }); }
      if (o.fins) [-1, 1].forEach(function (sd) { for (i = 0; i < 4; i++) wall.box(sd * (w / 2 - .5 - i * .42), G + .24, Z + .06, .2, H + .75 - G - .24 + (3 - i) * .16, .34, i % 2 ? col : trim); halo(sd * (w / 2 - 1.1), G + 1.1, Z + .03, 0, 2.2, 2.2, scaled(o.fins, 1), .5); light(sd * (w / 2 - 1.1), 4, Z + 1.4, nrgb(o.fins), .5); });
      if (o.py) { var y1 = o.py, pc = hex(y1.c); wall.box(y1.x, G + .24, fz, y1.w, y1.top - .9 - G, .55, pc); wall.box(y1.x, G + .24, fz - .05, y1.w * .72, y1.top - .35 - G - .24, .9, pc); wall.box(y1.x, G + .24, fz - .12, y1.w * .4, y1.top - G - .24, .8, pc);
        [-1, 1].forEach(function (sd) { wall.box(y1.x + sd * (y1.w / 2 + .3), G + .24, fz - .16, .6, H + 1.1 - G - .24, .5, col); tubes.box(y1.x + sd * (y1.w / 2 - .12), G + .5, fz + .3, .05, y1.top - 1.3 - G - .3, .05, scaled(y1.n, 2.8)); halo(y1.x + sd * (y1.w / 2 - .12), (G + y1.top) / 2 - .3, fz + .285, 0, 1.1, y1.top - G, nrgb(y1.n), .4); }); light(y1.x, 4.6, Z + 1.8, nrgb(y1.n), 1); }
      // names, tags, boards
      if (o.name) sign(CELL[o.name.c], o.name.x, o.name.y, fz + (o.zig ? .3 : .5), o.name.h * 2, o.nt);
      if (o.blade) sign(CELL[o.blade.c], o.blade.x, o.blade.y, fz + .5, o.blade.h, o.nt, 1.8, o.blade.bare);
      (o.icons || []).forEach(function (c) { sign(CELL[c[0]], c[1], c[2], fz + .52, c[3], o.nt, 1.7, 1); });
      if (o.tag) { q = o.tag.h * CELL[o.tag.c].a; wall.box(o.tag.x, G + .24, Z + cd - .16, q * .96, .50, .10, hex(0x1b1322)); panel(letters, CELL[o.tag.c], o.tag.x, G + .49, Z + cd - .05, 0, o.tag.h, 1.5); }
      if (o.tagUp) panel(letters, CELL[o.tagUp.c], o.tagUp.x, o.tagUp.y, Z + .12, 0, o.tagUp.h, 1.7);
      if (o.board) { var b = o.board, by = G + .24 + b.h / 2; wall.box(0, G + .2, Z + b.d / 2, b.w + .2, b.h + .1, b.d, hex(0x2a1c26)); panel(letters, CELL[b.c], 0, by, Z + b.d + .02, 0, b.h * .92, 1.05);
        [G + .24, G + .24 + b.h].forEach(function (y) { for (var k = 0, N = Math.round(b.w / .28); k <= N; k++) tubes.box(-b.w / 2 + b.w * k / N, y - .045, Z + b.d + .03, .09, .09, .09, k % 2 ? [3.6, 2.2, .9] : [2.4, 1.3, .5]); }); light(0, 3.4, Z + b.d + 1.2, [1, .72, .4], 1.6); }
      if (o.rack) for (i = 0; i < 4; i++) for (j = 0; j < 22; j++) { var rx = -w / 2 + .5 + j * (w - 1) / 21; if (rnd() < .82) tubes.box(rx, G + .5 + i * .32, Z + .02, rnd() < .5 ? .26 : .1, .07, .04, scaled(rnd() < .62 ? 'green' : rnd() < .6 ? 'cyan' : 'amber', rr(.5, 2.2))); }
      // the doorway: a stepped frame with a tube round it, and a lit porthole in the old door
      [-1, 1].forEach(function (sd) { wall.box(sd * 1.28, 0, Z + .1, .36, 3.0, .5, trim); wall.box(sd * 1.5, 0, Z + .05, .3, 2.7, .36, bc); tubes.box(sd * 1.02, .3, Z + .36, .05, 2.45, .05, scaled(o.nt, 3)); }); wall.box(0, 2.62, Z + .1, 2.2, .38, .5, trim); wall.box(0, 3.0, Z + .08, 1.5, .22, .42, trim); tubes.box(0, 2.72, Z + .36, 2.09, .05, .05, scaled(o.nt, 3));
      tubes.add(new T.CircleGeometry(.34, 20), mat(0, 1.62, Z + .285), o.club ? [.5, 1.5, 2.6] : [2.3, 1.25, .5]); wall.add(new T.TorusGeometry(.36, .05, 6, 22), mat(0, 1.62, Z + .29), hex(0xe9c98a)); wall.box(0, .92, Z + .29, 1.15, .06, .09, hex(0xe9c98a)); light(0, 2, Z + 1.6, nrgb(o.nt), .6);
      HERE = null;

      var g = new T.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.name = 'nyHouse ' + p.id; putGlow(letters, glow); var tm = keep(mTube.clone()), lm = keep(mLet.clone()); [[tm, mTube], [lm, mLet]].forEach(function (a) { a[0].onBeforeCompile = a[1].onBeforeCompile; a[0].customProgramCacheKey = a[1].customProgramCacheKey; });
      var ms = [[wall, mWall], [glass, mGlass], [tubes, tm], [letters, lm]].map(function (a, i) { var m = new T.Mesh(keep(a[0].geometry()), a[1]); m.receiveShadow = !i; if (i > 1) m.userData.nyGlow = true; if (i === 3) m.renderOrder = 6; g.add(m); return m; });
      root.add(g); PARTS.push({ p: p, g: g, ms: ms, tube: tm, let: lm, at: .42 + .5 * rnd(), k: 1, cut: false, H: Math.max(H, o.py ? o.py.top : 0, o.zig ? o.zig[o.zig.length - 1][1] : 0) }); s = PARTS[PARTS.length - 1]; s.C = Math.max(s.H, o.name ? o.name.y + o.name.h * .95 : 0, o.blade ? o.blade.y + o.blade.h / 2 : 0); (o.icons || []).forEach(function (c) { s.C = Math.max(s.C, c[2] + c[3] / 2); });
      // what the sun sees of it
      HERE = null; var c = Math.cos(p.yaw), sn = Math.sin(p.yaw); var M = new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x, 0, p.z), one = new Geo(); P.slab(one, 0, S, 0, H + .6, -.6, -.32, [1, 1, 1], 'ft'); P.slab(one, FA + .1, FB - .1, G + .02, G + .2, -.3, cd - .05, [1, 1, 1], 'ftb');
      one.vert([0, H, 0], [0, 1, 0], [1, 1, 1], [0, 0]); var o0 = one.p.length / 3 - 1; sts.forEach(function (s) { var a = P.at(s); one.vert([a[0] - a[2] * .3, H, a[1] - a[3] * .3], [0, 1, 0], [1, 1, 1], [0, 0]); }); for (i = 0; i < sts.length - 1; i++) one.x.push(o0, o0 + 1 + i, o0 + 2 + i);
      if (o.py) one.box(o.py.x, H, Z - .2, o.py.w, o.py.top - H - .4, .5, [1, 1, 1]); if (o.zig) o.zig.forEach(function (z) { one.box(0, H, Z - .35, z[0], z[1] - H, .5, [1, 1, 1]); }); shade.add(one.geometry(), M, [1, 1, 1]);
      // the old one steps aside: its door, its sign and its marker stay, for they are the game's
      p.group.children.forEach(function (m) { if (m !== p.sign && m !== p.doorMesh) hide(m); });
    }
    function scaled(n, k) { var c = nrgb(n); return [c[0] * k + .06, c[1] * k + .06, c[2] * k + .06]; }
    var shade = new Geo();

    /* ------------------------------------------------------------ the ground: lawn, asphalt with its paint, paving */
    var RK = 44, paintT = null;                                                          // road paint: pixels a metre; r white, g yellow, b oil and skids. Rows: north road, south road, west and east cross streets
    function drawPaint() {
      var c = canvas(90 * RK, 3 * 4 * RK), g = c.getContext('2d'), K = RK; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
      function X(x) { return (x + 45) * K; }
      function rect(row, x0, z0, x1, z1, col) { g.fillStyle = col || '#f00'; g.fillRect(X(x0), (row * 4 + z0 + 2) * K, (x1 - x0) * K, (z1 - z0) * K); }
      function word(row, s, x, turn, sz) { g.save(); g.translate(X(x), (row * 4 + 2) * K); g.rotate(turn); g.fillStyle = '#f00'; g.font = '700 ' + sz * K + 'px ' + COND; g.textAlign = 'center'; g.textBaseline = 'middle'; var m = g.measureText(s).width / K; g.scale(3.3 / m, 1.9); g.fillText(s, 0, 0); g.restore(); }
      var gapsN = [], q = PI / 2;
      // [row, word, x, reads toward +x (1) or -x (-1)]. The words are never mirrored, only the places they stand in
      [[0, 'PEER', -21, 1], [0, 'REVIEW', -18.2, 1], [0, 'SLOW', 27, -1], [1, 'MIND', 16.4, -1], [1, 'THE GAP', 13.6, -1], [1, 'IN THE', 10.8, -1], [1, 'LITERATURE', 8.0, -1], [1, 'REVISE', -24, 1], [1, 'RESUBMIT', -21, 1]].forEach(function (w) { var x = mx(w[2]), t = w[3] * (MQ ? -1 : 1); word(w[0], w[1], x, t > 0 ? q : -q, .92); gapsN.push([w[0], x]); });
      for (var row = 0; row < 2; row++) {
        for (var x = -45; x < 45; x += .25) { var a = Math.min(Math.abs(x + .125), Math.abs(Math.abs(x + .125) - 40)); if (a > 3.2) { rect(row, x, -1.84, x + .25, -1.76); rect(row, x, 1.76, x + .25, 1.84); } if (a > 6.6 && !gapsN.some(function (w) { return w[0] === row && Math.abs(x - w[1]) < 1.6; })) { rect(row, x, -.13, x + .25, -.05, '#0f0'); rect(row, x, .05, x + .25, .13, '#0f0'); } }
        [-4.6, 4.6, -35.4, 35.4].forEach(function (x) { for (var i = 0; i < 5; i++) rect(row, x - 1.1, -1.72 + i * .76, x + 1.1, -1.32 + i * .76); [-1.55, 1.55].forEach(function (s) { rect(row, x + s - .08, -1.8, x + s + .08, 1.8); }); });
      }
      [-40, 40].forEach(function (x, i) { for (var z = -7; z < 7; z += 1.6) rect(2, -44 + i * 20 + z + 8, -.06, -44 + i * 20 + z + 8.9, .06, '#0f0'); });      // cross streets lie along x in the sheet: x = z - 36 (west), z - 16 (east)
      g.font = '700 ' + .42 * K + 'px ' + COND; g.fillStyle = '#c00'; g.textAlign = 'center'; [[0, -4.6], [1, 4.6]].forEach(function (w) { g.save(); g.translate(X(mx(w[1]) + (mx(w[1]) < 0 ? -2.1 : 2.1)), (w[0] * 4 + 2) * K); g.rotate(mx(w[1]) < 0 ? q : -q); g.fillText('LOOK AT BOTH TAILS', 0, 0); g.restore(); });
      for (var i = 0; i < 60; i++) { var r = rr(.2, 1.1), px = rnd() * c.width, py = rnd() * c.height, gr = g.createRadialGradient(px, py, 0, px, py, r * K); gr.addColorStop(0, 'rgba(0,0,' + Math.round(rr(60, 170)) + ',.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - 60, py - 60, 120, 120); }
      var t = keep(new T.CanvasTexture(c)); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.flipY = false; paintT = t;
    }
    // confetti trodden into whatever it fell on: hashed cells, turned squares, fading out before they shimmer
    var CONFETTI = 'vec3 nyConf(vec3 c,vec2 p,float dens){for(int k=0;k<2;k++){vec2 q=p*(k==0?4.3:6.1)+float(k)*17.3,id=floor(q),f=fract(q)-.5;float h=h12(id);vec2 o=(h22(id+7.)-.5)*.55;float a=h*43.;vec2 r=f-o;r=vec2(r.x*cos(a)-r.y*sin(a),r.x*sin(a)+r.y*cos(a));float s=step(1.-dens,fract(h*7.31))*step(abs(r.x),.17)*step(abs(r.y),.09+.07*fract(h*91.));float fw=length(fwidth(q));vec3 col=.5+.5*cos(6.2832*(fract(h*53.)+vec3(0.,.33,.67)));c=mix(c,col*col*.62,s*smoothstep(.9,.25,fw));}return c;}\n';
    var SHEEN = 'if(nySheen>0.){vec3 v_=normalize(vNy-cameraPosition);vec4 n_=texture2D(nyNoise,vNy.xz*.11);vec3 r_=reflect(v_,normalize(vec3((n_.r-.5)*.10,1.,(n_.g-.5)*.10)));float F_=.03+.6*pow(1.-max(-v_.y,0.),4.);outgoingLight+=texture2D(nySky,nySkyUv(vec3(r_.x,max(r_.y,.02),r_.z))).rgb*F_*nySheen*.6*wet_*(1.-.85*uDread);}';
    var mGrass, mRoad, mPave;
    function plate(G, x0, z0, x1, z1, y, kind, yaw, cx, cz) { // flat, facing up; uv in metres; turned by yaw about (cx, cz) when asked
      function W(x, z) { if (cx === undefined) return [x, y, z]; var c = Math.cos(yaw), s = Math.sin(yaw); return [cx + x * c + z * s, y, cz - x * s + z * c]; }
      G.quad(W(x0, z1), W(x1, z1), W(x1, z0), W(x0, z0), [0, 1, 0], kind, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]);
    }
    function groundUp() {
      mGrass = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.043),b_=texture2D(nyNoise,vNy.xz*.31),e_=texture2D(nyNoise,vNy.xz*vec2(1.9,2.3));diffuseColor.rgb=mix(vec3(.052,.185,.085),vec3(.120,.265,.075),smoothstep(.32,.68,a_.r))*(.55+.55*b_.r+.35*e_.g)*(.86+.14*step(.5,fract(vNy.x*.21+vNy.z*.21)));diffuseColor.rgb*=color_k(diffuse);' +
        'diffuseColor.rgb=nyConf(diffuseColor.rgb,vNy.xz*.8,.020*smoothstep(50.,14.,length(vNy.xz)));');
      wrap(mGrass, CONFETTI + 'vec3 color_k(vec3 d){return d;}\n');
      mRoad = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.09),b_=texture2D(nyNoise,vNy.xz*.9),m_=texture2D(nyPaint,vNyUv);float w_=texture2D(nyNoise,vNy.xz*.35+.3).g;vec3 as_=vec3(.034,.033,.042)*(.72+.5*a_.r+.4*b_.b*b_.g);as_*=mix(.55,1.,smoothstep(0.,.35,texture2D(nyNoise,vNy.xz*.055).a));as_*=1.-.55*m_.b;' +
        'float wr_=smoothstep(.30,.52,w_)*.30+.62;as_=mix(as_,vec3(.70,.68,.66)*wr_,m_.r*wr_);as_=mix(as_,vec3(.78,.42,.05)*wr_,m_.g*wr_);diffuseColor.rgb=nyConf(as_,vNy.xz,.10)*diffuse;float wet_=.55+.45*smoothstep(.62,.40,a_.g);', '', SHEEN);
      wrap(mRoad, CONFETTI + 'uniform sampler2D nyPaint;\n', function (s) { s.uniforms.nyPaint = { value: paintT }; });
      // kinds (vColor.r): 0 slabs, .25 the square (rings and diamonds), .5 forecourt terrazzo in the colours of its house, .75 promenade boards
      mPave = lit({ color: 0xffffff }, 'float k_=vColor.r;vec4 a_=texture2D(nyNoise,vNy.xz*.13),b_=texture2D(nyNoise,vNy.xz*.8);vec2 p_=vNy.xz;vec3 c_;float j_;' +
        'if(k_<.1){vec2 q=p_/vec2(1.2,.9);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);j_=smoothstep(.5,.47,max(f.x,f.y));c_=mix(vec3(.30,.235,.25),vec3(.40,.30,.30),h12(floor(q)));}' +
        'else if(k_<.4){float r=length(p_);vec2 q=vec2(p_.x+p_.y,p_.x-p_.y)*.62;vec2 f=abs(fract(q)-.5);j_=smoothstep(.5,.475,max(f.x,f.y));float s=mod(floor(q.x)+floor(q.y),2.);c_=mix(vec3(.50,.36,.31),vec3(.42,.13,.13),s);float a=atan(p_.y,p_.x),wv=r+.28*sin(a*12.);if(r<6.1){float t=wv-3.2,w=fwidth(wv)*.8+.002;c_=mix(vec3(.07,.27,.29),vec3(.60,.47,.36),smoothstep(.75-w,.75+w,t));c_=mix(c_,vec3(.44,.13,.18),smoothstep(1.05-w,1.05+w,t));c_=mix(c_,vec3(.60,.47,.36),smoothstep(1.75-w,1.75+w,t));c_=mix(c_,vec3(.08,.30,.31),smoothstep(2.-w,2.+w,t));j_=smoothstep(.0,.03,abs(fract(t*4.)-.5))*.12+.88;}if(abs(r-6.2)<.12){c_=vec3(.55,.38,.16);j_=1.;}}' +
        'else if(k_<.6){vec2 q=vNyUv;float ch=fract((abs(q.x)+q.y)*.55);c_=mix(vec3(.46,.37,.33),vColor.ggg*vec3(.9,.35,.45)+vColor.bbb*vec3(.1,.45,.5),step(.5,ch));j_=smoothstep(0.,.03,abs(ch-.5))*.3+.7;c_=mix(c_,vec3(.5,.36,.2),step(1.92,abs(q.x)));}' +
        'else{float t=(k_>.9?atan(p_.y-40.,p_.x)*12.:p_.y)*3.2;j_=smoothstep(.5,.44,abs(fract(t)-.5));c_=mix(vec3(.26,.16,.12),vec3(.36,.23,.16),h12(vec2(floor(t),3.)));}' +
        'c_*=mix(.45,1.,j_)*(.72+.42*a_.r+.18*b_.b);c_*=1.-.25*smoothstep(.55,.8,b_.g);diffuseColor.rgb=nyConf(c_,vNy.xz,.075)*diffuse;float wet_=.35+.3*smoothstep(.6,.42,a_.g);', '', SHEEN);
      wrap(mPave, CONFETTI);
      var g = scene.children.filter(function (m) { return m.isMesh && m.material === ctx.ground; })[0];
      if (g) { undo.push((function (m, was) { return function () { m.material = was; delete m.userData.nyWet; delete m.userData.nyGloss; }; })(g, g.material)); g.material = mGrass; g.userData.nyWet = 0; g.userData.nyGloss = .12; }
      // asphalt: two streets through, two cross streets between them
      var R = new Geo(), W1 = [1, 1, 1]; function strip(p, u) { R.quad(p[0], p[1], p[2], p[3], [0, 1, 0], W1, u); }
      [-10, 10].forEach(function (z, i) { var v0 = i / 3, v1 = (i + 1) / 3; strip([[-45, .034, z + 2], [45, .034, z + 2], [45, .034, z - 2], [-45, .034, z - 2]], [[0, v1], [1, v1], [1, v0], [0, v0]]); });
      [-40, 40].forEach(function (x, i) { var u0 = (1 + i * 20) / 90, u1 = (17 + i * 20) / 90; strip([[x - 2, .034, 8], [x + 2, .034, 8], [x + 2, .034, -8], [x - 2, .034, -8]], [[u1, 2 / 3], [u1, 1], [u0, 1], [u0, 2 / 3]]); });
      mesh(R, mRoad, { name: 'nyRoad', recv: 1, wet: 1 });
      var V = new Geo(), k0 = [0, 0, 0], sq = [.25, 0, 0], br = [.75, 0, 0]; [-1, 1].forEach(function (s) {
        function strips(x0, x1) { plate(V, x0, s > 0 ? 5.4 : -7.8, x1, s > 0 ? 7.8 : -5.4, .03, k0); } strips(-45, -42); strips(-38, -9); strips(9, 38); strips(42, 45); plate(V, -45, s > 0 ? 12.2 : -14.9, 45, s > 0 ? 14.9 : -12.2, .03, k0);
        [-40, 40].forEach(function (x) { plate(V, x + (s > 0 ? 2 : -4), -5.4, x + (s > 0 ? 4 : -2), 5.4, .03, k0); }); });
      plate(V, -9, -7.8, 9, 7.8, .03, sq);
      ctx.places.forEach(function (p) { // from each door to the pavement, and a skirt round the house
        var t = p.d / 2, c = new T.Color((LOOK[p.id] || LOOK.warwick).wall), z1 = t; while (z1 < 40 && Math.abs(ctx.placeAt(p, 0, z1).z) > 13.6) z1 += .25; plate(V, -2.1, t - .2, 2.1, z1, .026, [.5, clamp(c.r, .1, .9), clamp(c.b, .1, .9)], p.yaw, p.x, p.z); plate(V, -p.w / 2 - 1, -p.d / 2 - 1, p.w / 2 + 1, p.d / 2 + 1, .022, k0, p.yaw, p.x, p.z); });
      plate(V, -2, 14.9, 2, 27.4, .026, br); var N = 56, o0 = V.p.length / 3; for (var i = 0; i <= N; i++) { var a = i / N * 2 * PI; [13.4, 10.9].forEach(function (r) { V.vert([Math.cos(a) * r, .028, 40 + Math.sin(a) * r], [0, 1, 0], [.95, 0, 0], [0, 0]); }); } for (i = 0; i < N; i++) { var b = o0 + i * 2; V.x.push(b, b + 1, b + 3, b, b + 3, b + 2); }
      mesh(V, mPave, { name: 'nyPave', recv: 1, wet: .6 });
      // what it replaces: the sand roads, the green blobs, the kerbs
      scene.children.forEach(function (m) { if (!m.isMesh || m === g) return; var q = m.geometry.parameters || {}, t = m.geometry.type; if (t === 'PlaneGeometry' && Math.abs(m.position.y - .02) < 1e-6 || t === 'CircleGeometry' && q.segments === 7 || t === 'BoxGeometry' && Math.abs(q.height - .12) < 1e-6 && Math.abs(m.position.y - .06) < 1e-6) hide(m); });
      var kc = hex(0xb9a79f), kt = hex(0xc76a5f); [-12.2, -7.8, 7.8, 12.2].forEach(function (z) { var inner = Math.abs(z) < 8, cuts = inner ? [[-45, -42.1], [-37.9, -5.8], [5.8, 37.9], [42.1, 45]] : [[-45, -5.8], [5.8, 45]]; cuts.forEach(function (c) { var L = c[1] - c[0]; if (Math.abs(c[0]) > 40 && L < 4) stone.box((c[0] + c[1]) / 2, 0, z, L, .10, .3, kc); else for (var x = c[0]; x < c[1] - .05; x += 2.4) { var e = Math.min(x + 2.4, c[1]); stone.box((x + e) / 2, 0, z, e - x - .03, .10, .3, Math.round((x - c[0]) / 2.4) % 5 ? kc : kt); } }); });
      [-42.1, -37.9, 37.9, 42.1].forEach(function (x) { stone.box(x, 0, 0, .3, .10, 15.3, kc); });
    }
    function wrap(m, decl, more) { var f = m.onBeforeCompile; m.onBeforeCompile = function (s) { f(s); s.fragmentShader = s.fragmentShader.replace('void main() {', decl + 'void main() {'); if (more) more(s); }; }
    function mesh(geo, m, o) { o = o || {}; var k = new T.Mesh(keep(geo.geometry ? geo.geometry() : geo), m); k.name = o.name || ''; k.receiveShadow = !!o.recv; k.castShadow = !!o.cast; if (o.wet !== undefined) k.userData.nyWet = o.wet; if (o.glow) k.userData.nyGlow = true; (o.to || root).add(k); return k; }
    var stone = new Geo(), bulbsG = new Geo();                                           // merged: kerbs, planters, basin, poles; and every small lamp that nobody can smash

    /* ------------------------------------------------------------ palms and planting, on the trunks that are there */
    var FIELDS = [], mLeaf, lodAt = new T.Vector3(1e9, 0, 0), lodK = 1, flowers = null, GEO = {};
    function palmStep(i) { // the middle cut for near, a sparse broad-leaved one for far
      var o = [{ h: 8.6, r: .17, lean: .8, fronds: 21, leaf: 15, len: 3.6, ll: .95, lw: .068, grav: .050 }, { h: 10.4, r: .19, lean: .3, fronds: 19, leaf: 15, len: 3.6, ll: 1.0, lw: .070, grav: .055, shaft: true }, { h: 6.6, r: .17, lean: 1.3, fronds: 21, leaf: 14, len: 3.3, ll: .9, lw: .068, grav: .050 }][i], s = SEED;
      GEO['p' + i] = keep(palmGeo(Object.assign({ far: true }, o))); SEED = s; GEO['f' + i] = keep(palmGeo(Object.assign({}, o, { far: true, leaf: 8, fronds: Math.round(o.fronds * .8), lw: .125 })));
    }
    function plantGeo() { // a clump of long arching leaves, half a metre and more: agaves by the rocks and at the doors
      var G = new Geo(); for (var i = 0; i < 22; i++) { var a = i * 2.39996, e = .35 + 1.05 * Math.pow(i / 22, .8), L = rr(.75, 1.15), p = new T.Vector3(Math.cos(a) * .08, 0, Math.sin(a) * .08), d = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), s = new T.Vector3(-Math.sin(a), 0, Math.cos(a)), prev = null, v = rr(.7, 1.2), hot = i % 7 === 3;
        for (var j = 0; j <= 4; j++) { var t = j / 4, w = .085 * Math.sin(PI * (.18 + .8 * t)), A = p.clone().addScaledVector(s, -w), B = p.clone().addScaledVector(s, w), n = new T.Vector3().crossVectors(s, d).normalize(); if (n.y < 0) n.negate(); var c = hot ? [.42 * v, .05 * v, .16 * v] : [(.05 + .07 * t) * v, (.13 + .08 * t) * v, .06 * v]; if (prev) G.quad(prev[0], prev[1], B.toArray(), A.toArray(), [n.x, n.y, n.z], c, [[0, 0], [1, 0], [1, 1], [0, 1]]); prev = [A.toArray(), B.toArray()]; p.addScaledVector(d, L / 4); d.y -= .20; d.normalize(); } }
      return G.geometry();
    }
    function treeGeo(far) { // a clipped bay on a trunk with a ring of bulbs' worth of light in it: a ball, a gap, a smaller ball
      var G = new Geo(), b = bushGeo(far ? 110 : 430, far ? 1.55 : .92); G.add(new T.CylinderGeometry(.10, .17, 1.9, 8), mat(0, .95, 0), [.10, .065, .05]); G.add(b, mat(0, 1.45, 0, 0, 1.15, 1.05, 1.15), [1, 1, 1]); G.add(new T.CylinderGeometry(.06, .06, .5, 6), mat(0, 2.65, 0), [.10, .065, .05]); G.add(b, mat(0, 2.75, 0, 2, .72, .72, .72), [1.05, 1.05, 1.05]); return G.geometry();
    }
    function field(list, cuts, o) { // instanced, cut by distance; list: [x, z, turn, size, y, tint, off, flattened, tilt]
      var f = { l: list, cuts: cuts.map(function (c) { var m = new T.InstancedMesh(c[0], o.m || mLeaf, Math.max(1, list.length)); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; m.name = o.name; m.count = 0; root.add(m); return { m: m, R: c[1] }; }) }; FIELDS.push(f); return f;
    }
    var D3 = new T.Object3D(), COL = new T.Color(); function place(f, cam) {
      f.cuts.forEach(function (c) { c.m.count = 0; }); f.l.forEach(function (p) { if (p[6]) return; var d = Math.hypot(p[0] - cam.x, p[1] - cam.z) / lodK, k = 0; while (k < f.cuts.length - 1 && d > f.cuts[k].R) k++; var m = f.cuts[k].m; D3.position.set(p[0], p[4] || 0, p[1]); D3.rotation.set(0, p[2], p[8] || 0, 'YXZ'); D3.scale.set(p[3], p[3] * (p[7] || 1), p[3]); D3.updateMatrix(); if (p[5]) m.setColorAt(m.count, COL.set(p[5])); m.setMatrixAt(m.count++, D3.matrix); });
      f.cuts.forEach(function (c) { c.m.visible = c.m.count > 0; c.m.instanceMatrix.needsUpdate = true; if (c.m.instanceColor) c.m.instanceColor.needsUpdate = true; });
    }
    function plant() {
      mLeaf = lit({ color: 0xffffff, side: T.DoubleSide }, 'if(vNyUv.y>.99&&distance(vNy,cameraPosition)<1.7+1.3*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;diffuseColor.rgb*=1.8;', '{float ph_=0.;\n#ifdef USE_INSTANCING\nph_=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;\n#endif\nfloat hh_=max(position.y-2.5,0.);transformed.x+=hh_*hh_*.0016*sin(uT*.9+ph_);float lf_=step(.99,uv.y)*step(4.,position.y);transformed.y+=lf_*uv.x*.09*sin(uT*2.7+ph_*1.3+position.x*2.);transformed.x+=lf_*uv.x*.08*sin(uT*2.2+ph_+position.z*2.);if(uWind.w>0.){vec4 f_=vec4(0.,0.,0.,1.);mat3 r_=mat3(1.);\n#ifdef USE_INSTANCING\nf_=instanceMatrix*f_;r_=mat3(instanceMatrix);\n#endif\nf_=modelMatrix*f_;vec2 w_=f_.xz-uWind.xy;float l_=length(w_),g_=uWind.w*smoothstep(uWind.z,uWind.z*.35,l_)*(.8+.2*sin(uT*9.+ph_*3.));vec3 q_=vec3(w_.x/max(l_,.5),-.35,w_.y/max(l_,.5))*r_;transformed+=q_*min(hh_*hh_*.022,1.9+hh_*.05)*g_*(1.+.12*lf_*sin(uT*21.+position.x*3.));}}');
      mLeaf.defines = Object.assign({}, mLeaf.defines, { NYWHOLE: 1 });
      var palms = [[], [], []], bays = [], rocks = [], n = 0, paved = function (x, z) { return Math.abs(x) < 9 && Math.abs(z) < 7.8 || Math.abs(z) > 5.4 && Math.abs(z) < 14.9; };
      // the palms of dusk(), on the same spots
      (base.g ? base.g.children : []).forEach(function (m) { if (!m.isInstancedMesh) return; for (var i = 0; i < m.count; i++) { var M = new T.Matrix4(), e; m.getMatrixAt(i, M); e = M.elements; var s = Math.hypot(e[0], e[2]), x = e[12], z = e[14]; palms[Math.hypot(x, z - 40) < 12 ? 2 : 1 - i % 2].push([x, z, rnd() * 6.28, s, 0]); if (paved(x, z)) planter(x, z, .62); if (Math.hypot(x, z - 40) > 12) uplight(x, z); } hide(m); });
      function planter(x, z, r) { stone.add(new T.LatheGeometry([[r * 1.02, 0], [r * 1.25, .06], [r * 1.18, .42], [r * 1.24, .46], [r * 1.24, .52], [r, .52], [r, .4], [0, .4]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 18), mat(x, 0, z), hex(0xa8928a)); rocks.push([x, z, rnd() * 6, .8 * r / .62, .36]); }
      function uplight(x, z) { var c = pick(['pink', 'cyan', 'violet', 'amber']); light(x, 1.4, z, nrgb(c), .42); }
      scene.children.forEach(function (o) {                                               // trees: a group on a tapered trunk
        if (!o.isGroup || !o.visible || !o.children[0] || !o.children[0].geometry) return; var q = o.children[0].geometry.parameters; if (!q || q.radiusTop !== .22 || q.radiusBottom !== .42) return;
        var x = o.position.x, z = o.position.z, s = o.scale.x, pine = o.children.length < 6; hide(o); n++;
        if (pine || n % 4 === 0) { var k = n % 3; palms[k].push([x, z, o.rotation.y, .74 + .27 * s, 0]); if (paved(x, z)) planter(x, z, .5 * s); } else { bays.push([x, z, o.rotation.y, .72 + .30 * s, 0]); if (paved(x, z)) planter(x, z, .5 * s); if (n % 3 === 0) { light(x, 1.6, z, nrgb('amber'), .5); for (var i = 0; i < 26; i++) { var a = i * 2.4, y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), S = .72 + .30 * s; if (y < -.5) continue; bulbsG.add(BULB, mat(x + Math.cos(a) * r * 1.2 * S, (1.95 + y * .95 + .1) * S, z + Math.sin(a) * r * 1.2 * S, 0, .75), [3.4, 2.0, .8]); } } }
      });
      scene.children.forEach(function (m) { if (!m.isMesh || m.geometry.type !== 'DodecahedronGeometry') return; hide(m); var s = m.scale.x; stone.add(new T.DodecahedronGeometry(.6, 0), mat(m.position.x, .02, m.position.z, m.rotation.y, s, s * .5, s), hex(0x8d6f74)); rocks.push([m.position.x, m.position.z, rnd() * 6, .55 + .5 * s, .16 * s]); });
      // a palm that stands before a front leans away from its door, out of the way of the sign; the foot stays where it was. Not the two that hold the banner
      palms.forEach(function (l, k) { l.forEach(function (p) { if (!(Math.abs(p[0]) < 8 && Math.abs(p[1] + 14.2) < .5)) ctx.places.forEach(function (b) { var c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = p[0] - b.x, dz = p[1] - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (lz < b.d / 2 || lz > b.d / 2 + 13 || Math.abs(lx) > b.w / 2 + 1.5 || p[8]) return; var q = lx < 0 ? -1 : 1; p[2] = Math.atan2(q * s, q * c); p[8] = -.27; p[3] *= 1.08; });
        var H = [9.2, 11.6, 7.2][k] * p[3], L = Math.sin(-(p[8] || 0)) * H + [.8, .3, 1.3][k] * p[3]; tall.push([p[0], p[1], H * Math.cos(p[8] || 0), 3 * p[3], p[0] + Math.cos(p[2]) * L, p[1] - Math.sin(p[2]) * L]); }); });
      palms.forEach(function (l, i) { field(l, [[GEO['p' + i], 26], [GEO['f' + i], 1e9]], { name: 'nyPalm', cast: true }); });
      GEO.bay = keep(treeGeo(false)); GEO.bayF = keep(treeGeo(true)); field(bays, [[GEO.bay, 24], [GEO.bayF, 1e9]], { name: 'nyBay', cast: true });
      GEO.plant = keep(plantGeo()); field(rocks, [[GEO.plant, 1e9]], { name: 'nyAgave' });
      // flowers: hibiscus on a stem; the Warthog still flattens them
      var F = new Geo(); F.add(new T.CylinderGeometry(.02, .025, .42, 4), mat(0, .21, 0), [.05, .14, .05]); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283; F.add(new T.SphereGeometry(.12, 6, 4), mat(Math.cos(a) * .11, .46, Math.sin(a) * .11, -a, 1, .4, .8), [1, 1, 1]); } F.add(new T.SphereGeometry(.05, 5, 4), mat(0, .50, 0), [1.2, .9, .2]);
      var TINT = [0xffc93c, 0xff4f8b, 0xffe9e0, 0x9b6bff, 0xff6a3d], fl = ctx.props.filter(function (p) { return p.kind === 'flower' && p.group; }).map(function (p, i) { hide(p.group); var q = [p.x, p.z, p.group.rotation.y, 1.05, 0, TINT[i % 5], 0, 1]; q.p = p; return q; });
      flowers = field(fl, [[keep(F.geometry()), 46], [GEO.none = keep(new T.BufferGeometry()), 1e9]], { name: 'nyFlower' }); flowers.cuts[1].m.name = 'nothing'; GEO.none.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)); GEO.none.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0], 3)); GEO.none.setAttribute('color', new T.Float32BufferAttribute([0, 0, 0], 3)); GEO.none.setAttribute('uv', new T.Float32BufferAttribute([0, 0], 2));
      // the bushes at the doors keep their mesh (it is theirs to smash) and change what it is made of
      GEO.door = keep(new Geo().geometry()); var B = new Geo(); B.add(bushGeo(150, 1.35), mat(0, -.35, 0, 0, .66, .8, .66), [1, 1, 1]); B.add(GEO.plant, mat(0, .1, 0, 1, .8), [1, 1, 1]); B.add(new T.CylinderGeometry(.52, .40, .5, 14), mat(0, -.36, 0), hex(0x6f5f62)); GEO.door = keep(B.geometry());
      ctx.places.forEach(function (p) { (p.bushes || []).forEach(function (m) { var a = m.geometry, b = m.material; undo.push(function () { m.geometry = a; m.material = b; }); m.geometry = GEO.door; m.material = mLeaf; }); });
    }
    var BULB = null;

    /* ------------------------------------------------------------ what stands in the street. Lamps and benches are dressed inside their own groups: when the Warthog hits one, everything on it goes too */
    var stays = null, STR = [], LAMPS = [], mGlobe, mGlobeS, mGlobeL, mStoneL, mFlag, NEAR = 'if(distance(vNy,cameraPosition)<2.6+1.7*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;', CONFC = [0xff4f8b, 0x25d0e6, 0xffc93c, 0xf4f0ff, 0x9b6bff, 0x4be3a0, 0xff7a3d];
    function sag(a, b, d, n, fn) { for (var i = 0; i <= n; i++) { var t = i / n; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - d * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, t, i); } }
    function wire(G, a, b, d) { var p = []; sag(a, b, d, 12, function (x, y, z) { p.push(new T.Vector3(x, y, z)); }); G.add(new T.TubeGeometry(new T.CatmullRomCurve3(p), 14, .014, 3), M4.identity(), [.012, .010, .016]); }
    function redress(g, parts) { // swap what a prop is made of. The old pieces go (the Warthog throws every child, seen or not) and come back in down()
      var was = g.children.slice(), fresh = parts.map(function (p) { var m = new T.Mesh(p[0], p[1]); m.position.set(p[2] || 0, p[3] || 0, p[4] || 0); m.castShadow = !!p[5]; if (p[6]) m.userData.nyGlow = true; return m; });
      was.forEach(function (m) { g.remove(m); }); fresh.forEach(function (m) { g.add(m); }); undo.push(function () { if (!g.parent) return; fresh.forEach(function (m) { g.remove(m); }); was.forEach(function (m) { g.add(m); }); });
    }
    function furnish() {
      BULB = new T.IcosahedronGeometry(.062, 1); mGlobe = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
      // strings and bunting: a round window where the man is, and they thin out near the lens. A lamp goes thin whole, with its balloons
      mStoneL = lit.apply(null, mStone.userData.lit); mStoneL.defines = Object.assign({}, mStoneL.defines, { NYWHOLE: 1, NYLAMP: 1 }); mFlag = lit({ color: 0xffffff, side: T.DoubleSide }, NEAR, 'if(uWind.w>0.){vec2 w_=position.xz-uWind.xy;float l_=length(w_),g_=uWind.w*smoothstep(uWind.z,uWind.z*.35,l_)*uv.y*(.75+.25*sin(uT*23.+position.x*5.+position.z*3.));transformed+=vec3(w_.x/max(l_,.5)*.40,.24,w_.y/max(l_,.5)*.40)*g_;}'); mFlag.defines = Object.assign({}, mFlag.defines, { NYCUT: 1, NYLEAF: 1 });
      mGlobeS = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false })); mGlobeS.color = mGlobe.color; mGlobeS.defines = Object.assign({}, mGlobeS.defines, { NYCUT: 1, NYLEAF: 1 });
      mGlobeS.onBeforeCompile = function (s) { mTube.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNy;').replace('#include <project_vertex>', '#include <project_vertex>\nvNy=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNy;').replace('nyCut();', 'nyCut();' + NEAR); }; mGlobeS.customProgramCacheKey = function () { return 'nydgs'; };
      mGlobeL = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false })); mGlobeL.color = mGlobe.color; mGlobeL.defines = Object.assign({}, mGlobeL.defines, { NYWHOLE: 1, NYLAMP: 1 });
      // opal glass: bright in the middle, warm and dimmer at the rim. As the night goes bad each lamp has its own trouble, one here, one there, slowly: never all at once
      mGlobeL.onBeforeCompile = function (s) { mTube.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGn,vGv;varying float vGp;').replace('#include <project_vertex>', '#include <project_vertex>\nvGn=normalMatrix*normal;vGv=-mvPosition.xyz;vGp=fract(modelMatrix[3].x*.1370+modelMatrix[3].z*.3110);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGn,vGv;varying float vGp;uniform float uT,uDread;').replace('#include <opaque_fragment>', 'float r_=pow(max(dot(normalize(vGn),normalize(vGv)),0.),.7),x_=clamp((uDread-.42-.30*vGp)/.2,0.,1.);outgoingLight*=mix(vec3(.34,.20,.11),vec3(1.05,1.,.95),r_)*mix(1.,' + (ctx.reduced ? '.45' : '.22+.78*smoothstep(-.25,.25,sin(uT*(1.1+.9*vGp)+vGp*40.)+1.-1.5*x_)') + ',x_);\n#include <opaque_fragment>'); }; mGlobeL.customProgramCacheKey = function () { return 'nydgl'; };
      var dk = hex(0x1d4a48), br = hex(0xc79a55), P = new Geo(); P.add(new T.CylinderGeometry(.05, .08, 4.0, 9), mat(0, .2, 0), dk); P.add(new T.CylinderGeometry(.13, .2, .6, 9), mat(0, -1.7, 0), dk); P.add(new T.CylinderGeometry(.09, .09, .05, 9), mat(0, -1.38, 0), br); P.box(0, 2.02, 0, 1.24, .06, .07, dk); P.box(0, 1.72, 0, .66, .05, .05, dk); P.add(new T.SphereGeometry(.09, 8, 6), mat(0, 2.28, 0), br); [-1, 1].forEach(function (s) { P.add(new T.CylinderGeometry(.11, .06, .13, 8), mat(s * .58, 2.13, 0), br); });
      var gPost = keep(P.geometry()), G = new Geo(); [-1, 1].forEach(function (s) { G.add(new T.SphereGeometry(.23, 14, 10), mat(s * .58, 0, 0), [3.6, 2.35, 1.25]); }); var gGlobe = keep(G.geometry());
      var ST = new Geo(); [-1, 1].forEach(function (s) { [6.74, 5.18].forEach(function (y) { wire(ST, [mx(s * 5.8), y, -14.2], [mx(s * 7.35), y + .45, -14.2], .04); }); }); stays = mesh(ST, mStone, { name: 'nyStays' });      // what the banner hangs on; when it makes way, so do they
      var props = ctx.colliders.filter(function (c) { return c.prop && c.prop.group && c.prop.group.parent; }), n = 0;
      props.filter(function (c) { return c.prop.kind === 'lamp'; }).forEach(function (c) {
        var parts = [[gPost, mStoneL, 0, 2.0, 0, true], [gGlobe, mGlobeL, 0, 4.36, 0, false, true]]; if (n++ % 3 === 1) { var B = new Geo(), N = 7; for (var i = 0; i < N; i++) { var bx = Math.cos(i * 2.4) * .30, bz = Math.sin(i * 2.4) * .30, by = .1 + rr(-.15, .45); B.add(new T.SphereGeometry(.19, 12, 9), mat(bx, by, bz, 0, 1, 1.2, 1), hex(CONFC[(i + n) % 7], 1.05)); wire(B, [bx, by - .2, bz], [0, -1.1, 0], 0); } parts.push([keep(B.geometry()), mStoneL, 0, 3.2, 0, true]); }
        redress(c.prop.group, parts); LAMPS.push({ x: c.x, z: c.z, g: c.prop.group }); light(c.x, 4.2, c.z, [1, .62, .32], 2.3);
      });
      var gB = new Geo(), wd = hex(0xd0705c), ir = hex(0x2a2a33); for (var i = 0; i < 4; i++) gB.box(0, .0, -.2 + i * .13, 1.8, .045, .1, wd); for (i = 0; i < 3; i++) gB.box(0, .14 + i * .14, -.30, 1.8, .1, .04, wd); [-.76, .76].forEach(function (a) { gB.box(a, -.46, 0, .07, .46, .5, ir); gB.box(a, -.46, -.33, .07, 1.0, .05, ir); gB.box(a, .22, -.02, .07, .05, .56, ir); }); var gBench = keep(gB.geometry());
      props.filter(function (c) { return c.prop.kind === 'bench'; }).forEach(function (c) { redress(c.prop.group, [[gBench, mStone, 0, .46, 0, true]]); });
      // strings of bulbs from lamp to lamp, and over the square; bunting under some. Each hangs on two lamps and is gone with either
      function hang(a, b, y, d, flags) {
        var G = new Geo(), F = flags ? new Geo() : null, L = Math.hypot(a.x - b.x, a.z - b.z), A = [a.x, y, a.z], B = [b.x, y, b.z], N = Math.round(L / .62), ox = 0; wire(G, A, B, d); sag(A, B, d, N, function (x, y, z, t, i) { if (i && i < N) G.add(BULB, mat(x, y - .08, z), i % 6 === 3 ? [3.2, .5, 1.6] : i % 6 === 0 ? [.4, 2.4, 3.2] : [3.6, 2.1, .85]); }); for (var i = 1; i < 4; i++) light(a.x + (b.x - a.x) * i / 4, 4.2, a.z + (b.z - a.z) * i / 4, [1, .6, .32], .5);
        var m = [mesh(G, mGlobeS, { name: 'nyBulbs', glow: 1 })];
        if (F) { A[1] -= .42; B[1] -= .42; wire(F, A, B, d); var M = Math.round(L / .5), dx = (b.x - a.x) / M * .42, dz = (b.z - a.z) / M * .42, l = Math.hypot(dx, dz); sag(A, B, d, M, function (x, y, z, t, i) { if (!i || i === M) return; var c = hex(CONFC[i % 7], .95), N = [-dz / l, 0, dx / l]; [1, -1].forEach(function (s) { var o = F.vert([x - dx * s, y, z - dz * s], [N[0] * s, 0, N[2] * s], c, [0, 0]); F.vert([x, y - .44, z], [N[0] * s, 0, N[2] * s], c, [0, 1]); F.vert([x + dx * s, y, z + dz * s], [N[0] * s, 0, N[2] * s], c, [1, 0]); F.x.push(o, o + 1, o + 2); }); }); m.push(mesh(F, mFlag, { name: 'nyBunting' })); }
        STR.push({ a: a.g, b: b.g, m: m, x0: a.x, x1: b.x });
      }
      [-1, 1].forEach(function (s) { var l = LAMPS.filter(function (p) { return p.z * s > 0; }).sort(function (a, b) { return a.x - b.x; }); for (var i = 1; i < l.length; i++) if (l[i].x - l[i - 1].x < 25) hang(l[i - 1], l[i], 3.95, .75, (i + (s > 0 ? 1 : 0)) % 2 === 0); });
      [-12, 12].forEach(function (x) { var a = LAMPS.filter(function (p) { return Math.abs(p.x - x) < 1 && p.z < 0; })[0], b = LAMPS.filter(function (p) { return Math.abs(p.x - x) < 1 && p.z > 0; })[0]; if (a && b) hang(a, b, 4.05, .8, true); });
    }

    /* ------------------------------------------------------------ the fountain: a normal distribution in bronze over water lit from below */
    var uPool = { value: 1 };
    function basin() {
      var f = ctx.fountain && ctx.fountain.group; if (!f) return; var S = new Geo(), B = new Geo(), lathe = function (p) { return new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), 40); }, st = hex(0xe2cdbd), bz = hex(0xc98a48), i, x;
      S.add(lathe([[2.85, 0], [2.85, .12], [2.62, .18], [2.62, .56], [2.80, .62], [2.80, .74], [2.34, .74], [2.30, .30]]), mat(0, 0, 0), st); S.add(lathe([[.42, .3], [.3, .6], [.24, 1.0], [1.0, 1.16], [1.06, 1.26], [.98, 1.27], [.9, 1.2], [.01, 1.18]]), mat(0, 0, 0), st); S.add(new T.CylinderGeometry(.14, .22, .6, 14), mat(0, 1.4, 0), st);
      function gs(x) { return 1.9 * Math.exp(-x * x * 1.25); } var pts = []; for (i = 0; i <= 50; i++) { x = -2.0 + 4.0 * i / 50; pts.push(new T.Vector3(x, gs(x) + .13, 0)); } var ya = MQ ? .35 : -.35, bell = mat(0, 1.72, 0, ya).clone(); S.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .05, 7), bell, bz); B.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .024, 5), bell.clone().multiply(new T.Matrix4().makeTranslation(0, .065, 0)), [4.2, 1.7, .5]);
      S.box(0, 1.64, 0, 4.1, .1, .34, bz, ya); for (i = -5; i <= 5; i++) { x = i * .36; S.box(x * Math.cos(ya), 1.74, -x * Math.sin(ya), .28, Math.max(.05, gs(x) * (1 + .12 * Math.sin(i * 5.1)) - .06), .22, bz, ya); }
      B.add(new T.TorusGeometry(2.30, .035, 6, 56), mat(0, .60, 0, 0, 1, 1, 1, PI / 2), [.5, 3.4, 3.8]); B.add(new T.TorusGeometry(2.68, .022, 5, 56), mat(0, .20, 0, 0, 1, 1, 1, PI / 2), [3.4, .6, 1.7]);
      f.children.forEach(function (m) { if (m !== window.__fountain) hide(m); }); var n0 = f.children.length; mesh(S, mStone, { to: f, cast: 1, recv: 1, name: 'nyBasin' }); mesh(B, mGlobe, { to: f, glow: 1, name: 'nyBasinTube' });
      var pool = keep(new T.ShaderMaterial({ uniforms: { nyNoise: uNoise, uT: uT, uK: uPool, nySky: uSky }, vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: SKYFN + 'uniform sampler2D nyNoise,nySky;uniform float uT,uK;varying vec3 vP;void main(){vec2 p=vP.xz;float r=length(p),a=texture2D(nyNoise,p*.22+uT*.03).a,b=texture2D(nyNoise,p*.17-uT*.024).a;float ca=pow(1.-min(a,b),2.);float ri=.5+.5*sin(r*9.-uT*5.);vec3 c=mix(vec3(.10,1.05,1.15),vec3(.75,.22,1.0),smoothstep(.6,2.3,r));c*=(.55+1.5*ca+.18*ri)*(1.35-.35*r/2.3);vec3 v=normalize(vP-cameraPosition),n=normalize(vec3(ca*.2-.05,1.,.12*ri-.06)),f=reflect(v,n);c+=texture2D(nySky,nySkyUv(vec3(f.x,abs(f.y),f.z))).rgb*(.04+.7*pow(1.-max(-v.y,0.),4.));gl_FragColor=vec4(c*mix(vec3(.35,.02,.02),vec3(1.),uK),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
      var w = new T.Mesh(keep(new T.CircleGeometry(2.32, 40)), pool); w.rotation.x = -PI / 2; w.position.y = .56; w.name = 'nyPool'; w.userData.nyGlow = true; f.add(w);
      var J = new Geo(); for (i = 0; i < 18; i++) { var a = i / 18 * 2 * PI, p = []; for (var j = 0; j <= 9; j++) { var t = j / 9; p.push(new T.Vector3(Math.cos(a) * (2.2 - 1.3 * t), .58 + 2.7 * t * (1 - t) * 1.2 + .7 * t, Math.sin(a) * (2.2 - 1.3 * t))); } J.add(new T.TubeGeometry(new T.CatmullRomCurve3(p), 12, .026, 4), M4.identity(), [1, 1, 1]); }
      var jm = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: uT, uK: uPool }, vertexShader: 'varying vec2 vU;varying float vY;void main(){vU=uv;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT,uK;varying vec2 vU;varying float vY;void main(){float k=.45+.55*step(.35,fract(vU.x*7.-uT*2.2+sin(vU.x*40.)*.1));vec3 c=mix(vec3(.35,1.5,1.6),vec3(1.0,.55,1.3),smoothstep(.6,1.9,vY))*k*.42;gl_FragColor=vec4(c*mix(vec3(.4,.03,.03),vec3(1.),uK),1.);\n#include <colorspace_fragment>\n}' }));
      var jets = mesh(J, jm, { to: f, glow: 1, name: 'nyJets' }); jets.renderOrder = 5;
      if (window.__fountain) { var dm = keep(new T.MeshBasicMaterial({ color: new T.Color(.7, 1.9, 2.2) })); window.__fountain.children.forEach(function (d) { var o = d.material; d.material = dm; d.userData.nyGlow = true; undo.push(function () { d.material = o; }); }); }
      undo.push(function () { f.children.slice(n0).forEach(function (m) { f.remove(m); }); });
      light(0, 1.3, 0, [.35, .8, .95], 1.6); for (i = 0; i < 6; i++) light(Math.cos(i * 1.047) * 3.6, 1.2, Math.sin(i * 1.047) * 3.6, i % 2 ? nrgb('pink') : nrgb('cyan'), .35);
    }

    /* ------------------------------------------------------------ the lagoon */
    function lagoon() {
      var L = scene.children.filter(function (m) { return m.isMesh && m.material === ctx.lake; })[0], sand = scene.children.filter(function (m) { return m.isMesh && m.geometry.type === 'RingGeometry'; })[0], i, a;
      var mSand = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.2),b_=texture2D(nyNoise,vNy.xz*1.7);float r_=length(vNy.xz-vec2(0.,40.));diffuseColor.rgb=vec3(.52,.40,.29)*(.7+.35*a_.r+.25*b_.b*b_.g)*mix(.45,1.,smoothstep(9.05,9.7,r_+.4*a_.g))*diffuse;');
      FADE.push([mSand, 0x7a3a3a]); if (sand) hide(sand); var sg = keep(new T.RingGeometry(8.8, 11.1, 60, 2)), sm = new T.Mesh(sg, mSand); sg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(sg.attributes.position.count * 3).fill(1), 3)); sm.rotation.x = -PI / 2; sm.position.set(0, .034, 40); sm.receiveShadow = true; sm.userData.nyWet = .25; sm.name = 'nySand'; root.add(sm);
      var water = keep(new T.ShaderMaterial({ transparent: false, fog: true, uniforms: Object.assign({ nyNoise: uNoise, uT: uT, nySky: uSky, nyField: uField, nyFieldAt: uFieldAt, nyPow: uPow, uDread: uDread }, T.UniformsUtils.clone(T.UniformsLib.fog)),
        vertexShader: '#include <fog_pars_vertex>\nvarying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: SKYFN + FIELD + '#include <fog_pars_fragment>\nuniform sampler2D nyNoise,nySky;uniform float uT,uDread;varying vec3 vP;void main(){vec2 p=vP.xz;vec4 a=texture2D(nyNoise,p*.10+vec2(uT*.012,uT*.007)),b=texture2D(nyNoise,p*.23-vec2(uT*.017,-uT*.011));vec3 v=normalize(vP-cameraPosition);vec3 n=normalize(vec3((a.r+b.r-1.)*.22,1.,(a.g+b.g-1.)*.22));vec3 f=reflect(v,n);float F=.05+.95*pow(1.-max(dot(-v,n),0.),4.);float r=length(p-vec2(0.,40.));' +
          'vec3 deep=mix(vec3(.008,.05,.075),vec3(.03,.24,.24),smoothstep(6.,9.,r));deep*=.7+.8*pow(1.-min(a.a,b.a),3.);vec3 l=nyLight(vP);deep+=l*vec3(.10,.16,.16);vec3 c=mix(deep,texture2D(nySky,nySkyUv(vec3(f.x,max(f.y,.01),f.z))).rgb,F);c+=l*smoothstep(.62,.8,a.g+.35*b.r)*.35;c=mix(c,vec3(c.r*.5+.05,c.g*.10,c.b*.12),uDread);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' }));
      if (L) { var g0 = L.geometry, m0 = L.material; L.geometry = keep(new T.CircleGeometry(9, 64)); L.material = water; L.userData.nyWet = 1.5; undo.push(function () { L.geometry = g0; L.material = m0; delete L.userData.nyWet; }); }
      var C = ['pink', 'cyan', 'amber', 'violet', 'green']; for (i = 0; i < 30; i++) { a = i / 30 * 2 * PI; var x = Math.cos(a) * 9.35, z = 40 + Math.sin(a) * 9.35, c = C[i % 5]; stone.add(new T.CylinderGeometry(.07, .10, .34, 7), mat(x, .17, z), hex(0xd9c4b4)); bulbsG.add(new T.SphereGeometry(.13, 9, 7), mat(x, .42, z), scaled(c, 2.9)); light(x, 1.3, z, nrgb(c), .30); }
      // two parasols and their loungers on the sand, inside the ring nobody can walk on
      [[.45, 0xff6f91], [2.72, 0x35c9c9], [3.95, 0xffb84a], [5.15, 0x9b7bff]].forEach(function (q, k) { var x = mx(Math.cos(q[0]) * 10.15), z = 40 + Math.sin(q[0]) * 10.15, c = hex(q[1], .95), w = hex(0xfff2e2, .9), N = 10, yaw = Math.atan2(-x, 40 - z); stone.add(new T.CylinderGeometry(.03, .03, 2.5, 6), mat(x, 1.25, z), hex(0xeeeeee)); for (var i = 0; i < N; i++) { var a0 = i / N * 2 * PI, a1 = (i + 1) / N * 2 * PI, A = [x + Math.cos(a0) * 1.25, 2.1, z + Math.sin(a0) * 1.25], B = [x + Math.cos(a1) * 1.25, 2.1, z + Math.sin(a1) * 1.25], n = new T.Vector3(Math.cos((a0 + a1) / 2), 1.8, Math.sin((a0 + a1) / 2)).normalize().toArray(), P = [x, 2.6, z], u = [0, 0], o = stone.vert(B, n, i % 2 ? c : w, u); stone.vert(A, n, i % 2 ? c : w, u); stone.vert(P, n, i % 2 ? c : w, u); stone.x.push(o, o + 1, o + 2); n = [0, -1, 0]; o = stone.vert(A, n, c, u); stone.vert(B, n, c, u); stone.vert(P, n, c, u); stone.x.push(o, o + 1, o + 2); }
        stone.box(x + Math.cos(yaw) * .7, .22, z - Math.sin(yaw) * .7, .55, .07, 1.5, w, yaw); stone.box(x + Math.cos(yaw) * .7 - Math.sin(yaw) * .66, .26, z - Math.sin(yaw) * .7 - Math.cos(yaw) * .66, .55, .5, .08, c, yaw); light(x, 2, z, [1, .6, .35], .5); });
      // bulbs over the water's edge, from palm to palm
      var sh = []; (base.g ? base.g.children : []).forEach(function (m) { if (!m.isInstancedMesh) return; for (var i = 0; i < m.count; i++) { var M = new T.Matrix4(); m.getMatrixAt(i, M); var e = M.elements; if (Math.hypot(e[12], e[14] - 40) < 12) sh.push([e[12], 3.6, e[14], Math.atan2(e[14] - 40, e[12])]); } }); sh.sort(function (a, b) { return a[3] - b[3]; });
      sh.forEach(function (p, i) { var q = sh[(i + 1) % sh.length], N = Math.round(Math.hypot(p[0] - q[0], p[2] - q[2]) / .6); if (N < 4 || N > 26) return; wire(bulbsG, p, q, .7); sag(p, q, .7, N, function (x, y, z, t, k) { if (k && k < N) bulbsG.add(BULB, mat(x, y - .08, z), k % 3 ? [3.4, 2.0, .8] : scaled(C[(k / 3) % 5 | 0], 3)); }); });
    }

    /* ------------------------------------------------------------ beyond: low hills with a few windows lit in them, and the city behind */
    var HILLS = []; function hills() {
      var H = new Geo(), tops = [], done = {}; /* uv: whose hill it is, by its middle */ scene.children.forEach(function (m) { if (!m.isMesh || m.geometry.type !== 'IcosahedronGeometry' || m.position.y !== -2 || Math.hypot(m.position.x, m.position.z) < 55) return; hide(m); var r = m.geometry.parameters.radius, sy = m.scale.y * .60; H.add(new T.IcosahedronGeometry(r, 3), mat(m.position.x, -2, m.position.z, 0, 1, sy, 1), [1, 1, 1]); for (var i = H.u.length - 2; i >= 0 && !(i in done); i -= 2) { done[i] = 1; H.u[i] = m.position.x; H.u[i + 1] = m.position.z; } tops.push([m.position.x, m.position.z, r, -2 + r * sy]); });
      var m = lit({ color: 0xffffff }, 'vec4 a_=texture2D(nyNoise,vNy.xz*.02+vNy.y*.03),b_=texture2D(nyNoise,vNy.xz*.13+vNy.y*.2);vec4 c_=texture2D(nyNoise,vNy.xz*.61+vNy.y*.5);diffuseColor.rgb=mix(vec3(.060,.185,.080),vec3(.125,.260,.075),a_.r)*(.35+.80*b_.r+.75*c_.g*c_.r)*diffuse;', '', '{vec3 v_=normalize(vViewPosition);float ri_=pow(1.-abs(dot(normalize(normal),v_)),2.5);outgoingLight+=(vec3(.013,.026,.026)*(.55+.9*texture2D(nyNoise,vNy.xz*.13+vNy.y*.2).r)+vec3(.075,.045,.095)*ri_)*(1.-.75*uDread);}{float an_=atan(vNy.z,vNy.x)*34.;vec2 q_=vec2(an_,vNy.y*.62),i_=floor(q_),f_=fract(q_)-.5;float h_=h12(i_+3.);float on_=step(.90,h_)*step(1.2,vNy.y)*step(vNy.y,4.6);vec2 w_=abs(f_-vec2(.2*sin(h_*90.),0.));outgoingLight+=on_*smoothstep(38.,66.,length(vViewPosition))*step(w_.x,.13)*step(w_.y,.10)*step(.25*uDread+.1,fract(h_*37.))*mix(vec3(1.7,.95,.38),vec3(.5,1.1,1.5),step(.8,fract(h_*71.)));}');
      m.defines = Object.assign({}, m.defines, { NYHILL: 1 }); HILLS = tops;
      // round the foot of them, on the side toward the town: low lamps along a path, and agaves up the slope. SEED is put back, so that the skyline stays the one it was
      var seed = SEED, green = []; tops.forEach(function (t, k) { var ry = t[3] + 2, foot = t[2] * Math.sqrt(1 - Math.pow(2.05 / ry, 2)), a0 = Math.atan2(-t[1], -t[0]), j; for (j = -2; j <= 2; j++) { var a = a0 + j * .42 + rr(-.06, .06), x = t[0] + Math.cos(a) * (foot + .5), z = t[1] + Math.sin(a) * (foot + .5);
          if (!(j % 2) && Math.hypot(x, z) < 63 && !ctx.collide(x, z, .5) && !tops.some(function (o) { return o !== t && Math.hypot(x - o[0], z - o[1]) < o[2] * .97; })) { stone.add(new T.CylinderGeometry(.05, .08, .62, 7), mat(x, .31, z), hex(0x2a2a33)); stone.add(new T.CylinderGeometry(.17, .12, .07, 9), mat(x, .80, z), hex(0x2a2a33)); bulbsG.add(new T.SphereGeometry(.11, 8, 6), mat(x, .69, z), [3.8, 2.3, 1.0]); light(x, 1.5, z, [1, .60, .30], 1.5); }
          for (var i = 0; i < 2; i++) { var q = t[2] * rr(.45, .9), b = a + rr(-.2, .2); green.push([t[0] + Math.cos(b) * q, t[1] + Math.sin(b) * q, rnd() * 6, rr(.8, 1.7), -2 + ry * Math.sqrt(1 - q * q / t[2] / t[2]) - .08]); } } }); field(green, [[GEO.plant, 46], [GEO.none, 1e9]], { name: 'nyHillGreen' }).cuts[0].m.userData.nyMirror = false; SEED = seed;
      FADE.push([m, 0x5a2a2a]); mesh(H, m, { name: 'nyHills', wet: 0 }).userData.nyGloss = 0;
      var far = []; tops.forEach(function (t) { for (var i = 0; i < 7; i++) { var a = i * 2.4 + t[0], q = t[2] * (.06 + .13 * i) * .8, x = t[0] + Math.cos(a) * q, z = t[1] + Math.sin(a) * q, u = q / t[2]; if (Math.hypot(x, z) < 56) continue; far.push([x, z, rnd() * 6, rr(.62, 1.0), (t[3] + 2) * Math.sqrt(1 - u * u) - 2.5]); } }); GEO.h = keep(palmGeo({ h: 9, r: .22, lean: .5, fronds: 8, leaf: 3, len: 3.7, ll: 1.5, lw: .38, grav: .080, far: true, bare: true })); field(far, [[GEO.h, 1e9]], { name: 'nyHillPalm' }).cuts[0].m.userData.nyMirror = false;      // palms along the tops, black against the sunset
      return tops;
    }
    function skyline() {
      var L = [], PAL = [0xb0869a, 0x9a8fb4, 0x86a0a8, 0x8d80b0, 0xb39c92, 0x7f93ad]; function add(x, z, w, h, d, l) { var c = pick(PAL); L.push([x, z, w, h, d, l, c]); if (h > 24 && rnd() < .75) L.push([x, z, w * .62, h + rr(4, 11), d * .62, l, c]); if (h > 42) L.push([x, z, .8, h + rr(14, 24), .8, 0, c]); }
      for (var i = 0; i < 84; i++) { var a = i / 84 * 2 * PI + rr(-.03, .03), s = .5 + .5 * (Math.cos(a) * sun0.x + Math.sin(a) * sun0.z), R = rr(118, 196), u = rnd(), tall = (1 - s * .72) * (.6 + .4 * Math.sin(a * 5 + 1)); add(Math.cos(a) * R, Math.sin(a) * R, rr(9, 17), (rr(9, 16) + 46 * u * u * u * tall) * R / 155, rr(9, 15), rr(.16, .38)); }
      var g = keep(new T.BoxGeometry(1, 1, 1)), n = L.length, dm = new Float32Array(n * 3), cl = new Float32Array(n * 3), s3 = new Float32Array(n * 3);
      var m = new T.InstancedMesh(g, keep(new T.ShaderMaterial({ uniforms: { uFogC: uFogC, uDread: uDread, uNight: uNight, uT: uT }, vertexShader: 'attribute vec3 aDim;attribute vec3 aCol;attribute vec3 aS;varying vec3 vP,vN,vL,vC,vS,vDm;void main(){vDm=aDim;vC=aCol;vS=aS;vN=normal;vL=(position+vec3(0.,.5,0.))*aDim;vec4 w=instanceMatrix*vec4(position*aDim,1.);w.y+=aDim.y*.5;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: NOISE + 'uniform vec3 uFogC;uniform float uDread,uNight,uT;varying vec3 vP,vN,vL,vC,vS,vDm;void main(){vec3 N=normalize(vN);float wall=step(abs(N.y),.5),u=abs(N.x)>.5?vL.z+vDm.z*.5:vL.x+vDm.x*.5,v=vL.y;vec2 c=vec2(u/(1.3+vS.x*1.0),v/2.1),f=fract(c),id=floor(c);float px=fwidth(c.x)+fwidth(c.y),k=smoothstep(1.1,.3,px),ww=mix(.24,.42,vS.y);float win=step(abs(f.x-.5),ww)*step(.28,f.y)*step(f.y,.78);float rn=h12(id+vS.x*977.+N.xz*31.),lit=step(1.-vS.z*(1.-.7*uDread)*(1.+.9*uNight),rn);vec3 lc=mix(vec3(1.,.55,.24),mix(vec3(1.,.35,.6),vec3(.45,.75,1.),step(.6,fract(rn*17.))),step(.74,fract(rn*7.)));' +
          'float sun=max(dot(N,normalize(vec3(' + sun0.x.toFixed(3) + ',.1,' + sun0.z.toFixed(3) + '))),0.);vec3 L=vC*(vec3(.050,.034,.085)+vec3(.62,.20,.12)*sun*(1.-uDread)*(1.-uNight));float hz=mix(.52+.38*exp(-v*.07),.30+.52*exp(-v*.06),uNight);L=mix(L,uFogC,hz);vec3 w=lc*mix(vec3(1.),vec3(1.,.25,.12),uDread)*(.35+1.5*fract(rn*29.)*fract(rn*29.))*(1.+.7*uNight);L=mix(L,mix(L*.6,w,lit),win*k*wall*step(2.,v)*step(v,vDm.y-1.));L+=lc*vS.z*.10*(1.-k)*wall;' +
          'float pw=fwidth(v),hw=max(.25,pw*.8),top=(1.-smoothstep(hw-pw*.7,hw+pw*.7,abs(v-vDm.y+hw+.55)))*min(1.,.32/hw+.15)*wall*step(.66,fract(vS.x*13.))*step(3.,vDm.x);vec3 nc=fract(vS.x*31.)<.4?vec3(1.,.10,.45):fract(vS.x*31.)<.75?vec3(.1,.8,1.):vec3(1.,.55,.12);L+=top*(2.4+1.2*uNight)*nc*(1.-uDread);if(vDm.x<2.)L+=step(vDm.y-1.2,v)*vec3(2.2,.1,.08)*step(.5,fract(uT*.45+vS.y));gl_FragColor=vec4(L,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })), n);
      L.forEach(function (t, i) { m.setMatrixAt(i, M4.makeTranslation(t[0], 0, t[1])); dm.set([t[2], t[3], t[4]], i * 3); cl.set(hex(t[6], .8), i * 3); s3.set([rnd(), rnd(), t[5]], i * 3); }); g.setAttribute('aDim', new T.InstancedBufferAttribute(dm, 3)); g.setAttribute('aCol', new T.InstancedBufferAttribute(cl, 3)); g.setAttribute('aS', new T.InstancedBufferAttribute(s3, 3)); m.frustumCulled = false; m.name = 'nySkyline'; root.add(m);
    }

    /* ------------------------------------------------------------ the hour, and how dread undoes it */
    var FADE = [];
    function hour() {
      var was = { sky: day.sky.clone(), hemiSky: day.hemiSky.clone(), hemiGround: day.hemiGround.clone(), sun: day.sun.clone(), y: ctx.sunAt[1] };
      day.sky.setRGB(.150, .058, .150); day.hemiSky.setRGB(.60, .46, .86); day.hemiGround.setRGB(.40, .23, .27); day.sun.setRGB(1.75, .92, .62); ctx.sunAt[1] = 21;
      function now() { scene.background.copy(day.sky); if (scene.fog) scene.fog.color.copy(day.sky); ctx.hemi.color.copy(day.hemiSky); ctx.hemi.groundColor.copy(day.hemiGround); ctx.sun.color.copy(day.sun); } now();
      undo.push(function () { ['sky', 'hemiSky', 'hemiGround', 'sun'].forEach(function (k) { day[k].copy(was[k]); }); if (Math.abs(ctx.sunAt[1] - 21) < .01) ctx.sunAt[1] = was.y; });
    }
    function finish() {
      [[mWall, 0x7a4a4a], [mStone, 0x7a4a4a], [mStoneL, 0x7a4a4a], [mFlag, 0x7a4a4a], [mLeaf, 0x6a4030], [mGrass, 0x8a4a40], [mRoad, 0x8a5a5a], [mPave, 0x7a4444]].concat(FADE).forEach(function (f) { var e = { mat: f[0], from: new T.Color(0xffffff), to: new T.Color(f[1]) }; ctx.fading.push(e); undo.push(function () { var i = ctx.fading.indexOf(e); if (i >= 0) ctx.fading.splice(i, 1); }); });
      mesh(stone, mStone, { name: 'nyStone', recv: 1, cast: 1 }); mesh(bulbsG, mGlobeS, { name: 'nyLights', glow: 1 });
      var sm = keep(new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), s = mesh(shade, sm, { cast: 1, name: 'nyShade' }); s.userData.nyShade = 1; s.renderOrder = -20;
      (ctx.cloudGroups || []).forEach(hide);
      if (base.bm) { var c = CELL.banner, t = keep(atlas.tex.clone()), m0 = base.bm.map; t.repeat.set(c.u1 - c.u0, c.v1 - c.v0); t.offset.set(c.u0, c.v0); t.needsUpdate = true; base.bm.map = t; undo.push(function () { base.bm.map = m0; }); }
      buildField(); cuts = [mWall, mGlass, mTube, mLet].map(cutOf); [wall, metal, trimG, glass, glow, tubes, letters, signG, boards, small_, stone, bulbsG, shade] .forEach(function (g) { if (g) g.p = g.n = g.c = g.u = g.d = g.x = []; }); atlas.c = atlas.g = null;
    }
    // every shader is made now, plain, before anybody patches a material: three keeps one list of uniforms a material, the last made, and picture.js switches between two sets
    function warm() {
      FIELDS.forEach(function (f) { place(f, ctx.camera.position); f.cuts.forEach(function (c) { if (f.l[0] && f.l[0][5] && !c.m.instanceColor) c.m.setColorAt(0, COL.set(0xffffff)); c.m.visible = true; }); });          // every instanced mesh as it will be: an instance colour that turns up later is another shader
      var g = new T.Group(), ms = PARTS[0] && PARTS[0].ms; if (ms) cuts.forEach(function (m, i) { var o = new T.Mesh(ms[i].geometry, m); o.receiveShadow = !i; g.add(o); }); g.name = 'nyWarm'; root.add(g); scene.add(root); root.visible = false; warming = g;
    }
    var warming = null;
    function compile() { root.visible = true; try { renderer.compile(root, ctx.camera, scene); } catch (e) { try { renderer.compile(scene, ctx.camera); } catch (e2) {} } root.remove(warming); warming = null; root.visible = false; made = true; }
    // the old town goes and this one comes in one stroke, when all the parts are there (the shell says so): until then nothing is half replaced
    function show() { if (!made || up || gone) return; root.visible = true; hiddenNow(true); up = true; if (base.sky && base.sky.parent) { var p = base.sky.parent; p.remove(base.sky); undo.push(function () { p.add(base.sky); }); } }
    var small_ = null, cuts = [], made = false;
    function hiddenNow(on) { hidden.forEach(function (o) { o.visible = !on; }); }

    /* ------------------------------------------------------------ per frame */
    var V0 = new T.Vector3(), V1 = new T.Vector3();
    function flick(b, t, d) { // each sign has its own hour to fail: steady, then stuttering, then dark. Reduced motion: it only dims
      var x = (d - b.at * .75) / .22; if (x <= 0) return 1; if (ctx.reduced) return clamp(1 - x, .12, 1); if (x >= 1) return Math.sin(t * 1.3 + b.at * 50) > .985 ? .6 : .07; return Math.sin(t * 6.1 + b.at * 90) + Math.sin(t * 2.3 + b.at * 40) * 1.2 > 2.0 - 2.6 * (1 - x) - .9 ? 1 : .12 + .3 * (1 - x);
    }
    // which hills stand between the camera and the man? A line against a flattened ball, a little larger than it is. They go, and come back when he is clear of them
    function lookThrough(cam, dt) {
      var n = 0; for (var i = 0; i < HILLS.length; i++) { var h = HILLS[i], r = h[2] + .7, k = h[2] / (h[3] + 2), ax = cam.x - h[0], ay = (cam.y + 2) * k, az = cam.z - h[1], y1, yes = 0; for (var j = 0; j < 2; j++) { y1 = (uMan.value.y - 1.5 + j * 2.4 + 2) * k; var dx = uMan.value.x - h[0] - ax, dy = y1 - ay, dz = uMan.value.z - h[1] - az, t = clamp(-(ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), x = ax + dx * t, y = ay + dy * t, z = az + dz * t; if (x * x + y * y + z * z < r * r) yes = 1; }
        h[4] = clamp((h[4] || 0) + (yes ? 5 : -2.5) * dt, 0, 1); if (h[4] > 0 && n < 4) uHills.value[n++].set(h[0], h[1], h[2] + .5, h[4]); } while (n < 4) uHills.value[n++].set(1e6, 0, 0, 0);
    }
    var frame = 0, power = 1;
    function update(st) {
      if (st.endgame) { down(); return; } if (!up) show(); if (!up) return;
      var N = st.fight && ctx.parts && ctx.parts.night, n = N ? N.k : 0, more = N ? 1 + .30 * n + .40 * N.boost : 1; uNight.value = n; uCutR.value = N ? 0 : 3.1; if (N) uWind.value.copy(N.wind); else uWind.value.w = 0; uSky.value = n > .5 ? uDark.value : uDay.value;
      var d = st.dread, t = st.t, cam = st.camera, i, b, on = 0; frame++; uT.value = t % 10000; uDread.value = d; uSheen.value = ctx.parts && ctx.parts.picture ? 0 : 1; dome.position.copy(cam.position); uMan.value.set(st.player.position.x, st.player.position.y + 1.5, st.player.position.z); if (N) { for (i = 0; i < 4; i++) uHills.value[i].set(1e6, 0, 0, 0); } else lookThrough(cam.position, st.dt || .02);
      for (i = 0; i < PARTS.length; i++) {
        b = PARTS[i]; b.k += (flick(b, t, d) - b.k) * .22; on += b.k / PARTS.length; b.tube.color.setRGB(b.k * more, b.k * more * (1 - .5 * d), b.k * more * (1 - .5 * d)); b.let.color.copy(b.tube.color);
        // is the camera in the house, or the house between the camera and the man? In the fight only the first, and only a camera that flies about
        var p = b.p, c = Math.cos(p.yaw), s = Math.sin(p.yaw), x0 = cam.position.x - p.x, z0 = cam.position.z - p.z, x1 = uMan.value.x - p.x, z1 = uMan.value.z - p.z, ax = x0 * c - z0 * s, az = x0 * s + z0 * c, bx = x1 * c - z1 * s, bz = x1 * s + z1 * c, hw = p.w / 2 + 1, hd = p.d / 2 + 1.2; if (N) { hw = p.w / 2 - .5; hd = p.d / 2 - .5; }
        var inside = Math.abs(ax) < hw + .4 && Math.abs(az) < hd + .4 && cam.position.y < b.H + .3, t0 = 0, t1 = 1, dx = bx - ax, dz = bz - az;
        [[ax, dx, hw], [az, dz, hd]].forEach(function (q) { if (Math.abs(q[1]) < 1e-6) { if (Math.abs(q[0]) > q[2]) t1 = -1; return; } var a = (-q[2] - q[0]) / q[1], e = (q[2] - q[0]) / q[1]; t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e)); });
        if (!inside && t1 > t0 && t0 < .5 && Math.abs(ax) < hw + 2.4 && Math.abs(az) < hd + 2.8 && cam.position.y < b.H + .3 && !N) inside = true;      // under its canopy with the wall in the way: better no house than a ceiling
        var cut = !N && !inside && t1 > t0 && cam.position.y + (uMan.value.y - cam.position.y) * t1 < b.H + 1.5; b.g.visible = !inside; if (b.p.doorMesh) b.p.doorMesh.visible = !inside;
        if (cut !== b.cut) { b.cut = cut; b.ms[0].material = cut ? cuts[0] : mWall; b.ms[1].material = cut ? cuts[1] : mGlass; b.ms[2].material = cut ? cuts[2] : b.tube; b.ms[3].material = cut ? cuts[3] : b.let; } if (cut) { cuts[2].color.copy(b.tube.color); cuts[3].color.copy(b.tube.color); }
      }
      power += (on - power) * (1 - Math.exp(-(st.dt || .02) * 1.2)); uPow.value = (.25 + .75 * power) * (1 - .45 * d) * more;      // a sign may stutter; the light in the street follows slowly uPool.value = clamp(1.15 - d * 1.3, 0, 1);
      var g = clamp(1.2 - d * .9, .3, 1); mGlobe.color.setRGB(g, g * (1 - .72 * d), g * (1 - .85 * d));
      if (lodAt.distanceToSquared(cam.position) > 4 || frame === 1) { lodAt.copy(cam.position); for (i = 0; i < FIELDS.length; i++) place(FIELDS[i], cam.position); }
      if (stays && base.bm) stays.visible = base.bm.opacity > .5 && n < .5; if (N && !open_ && n > .5) { open_ = true; clearSquare(); }
      if (frame % 6 === 0) {
        for (i = 0; i < STR.length; i++) { b = STR[i]; if (!b.off && (!b.a.parent || !b.b.parent)) { b.off = true; b.m.forEach(function (m) { m.visible = false; }); } }
        var flat = false; if (flowers) for (i = 0; i < flowers.l.length; i++) { var q = flowers.l[i]; if (q.p.gone && q[7] === 1) { q[7] = .12; flat = true; } } if (flat) place(flowers, cam.position);
      }
    }
    // the fight is over the square: what hangs there at the height of his eyes comes down, or every target is behind a string of bulbs. The streets beyond keep theirs
    var open_ = false; function clearSquare() { STR.forEach(function (s) { if (s.off || Math.min(Math.abs(s.x0), Math.abs(s.x1)) > 20) return; s.off = true; s.m.forEach(function (m) { m.visible = false; }); }); (base.g ? base.g.children : []).forEach(function (m) { if (m.material === base.bm) m.visible = false; }); }
    function down() { // the old town again, whole
      if (gone) return; gone = true; if (up) hiddenNow(false); up = false; PARTS.forEach(function (b) { if (b.p.doorMesh) b.p.doorMesh.visible = true; }); scene.remove(root); undo.slice().reverse().forEach(function (f) { try { f(); } catch (e) {} }); undo.length = 0;
    }
    function quality(q) { qual = q; lodK = [.45, .8, 1][clamp(q | 0, 0, 2)]; lodAt.set(1e9, 0, 0); }
    quality(qual);

    /* ------------------------------------------------------------ in the order it is built, one a tick behind the title */
    var tops = [], steps = [function () { hour(); bakeNoise(); }, skyStart]; for (var ti = 0; ti < TILES; ti++) steps.push(skyTile.bind(null, ti));
    steps.push(function () { buildDome(); drawSigns(); }, function () { materials(); drawPaint(); }); ctx.places.forEach(function (p) { steps.push(function () { raise(p); }); });
    steps.push(groundUp, palmStep.bind(null, 0), palmStep.bind(null, 1), palmStep.bind(null, 2), furnish, plant, function () { basin(); lagoon(); }, function () { tops = hills(); skyline(); }, finish, warm, compile);
    // a lost context takes the baked noise and sky with it: bake them again
    function again() { try { if (gone) return; bakeNoise(); skyStart(); for (var i = 0; i < TILES; i++) skyTile(i); } catch (e) {} } renderer.domElement.addEventListener('webglcontextrestored', again); undo.push(function () { renderer.domElement.removeEventListener('webglcontextrestored', again); });
    return { steps: steps, update: update, quality: quality, off: function () { down(); own.forEach(function (o) { try { o.dispose(); } catch (e) {} }); own.length = 0; }, field: uField, fieldAt: uFieldAt.value, sky: uSky, skyGLSL: SKYFN, sheen: uSheen, root: root, show: show, palms: tall, crown: function (id) { for (var i = 0; i < PARTS.length; i++) if (PARTS[i].p.id === id) return PARTS[i].C; return 0; }, materials: function () { return cuts; }, houses: function () { return PARTS.map(function (b) { return { p: b.p, top: b.C }; }); }, moon: MOON };
  };
})();
