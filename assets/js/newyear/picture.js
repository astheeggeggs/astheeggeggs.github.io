/* The usual town on New Year's Day: the picture. window.NYPicture(T, ctx) -> { steps, draw(scene, camera) -> bool, update(st), quality(0..2), off(), info(), adopt(object), cut() }
   Draws the town's own scene (it adds nothing to it) the way world.js draws the level: a half-float target with real anti-aliasing, a true mirror in wet
   ground, corners' shade, bloom, haze that takes its colour from the sky, a filmic grade. T is the page's three.js (r160); nothing global is changed.
   - draw() returns false until its shaders are ready (they are made behind the title), where the machine cannot do it, and for good from the first
     frame of a year-round endgame (st.endgame: the view jumps to first person and the old town comes back on that same frame, so there is nothing to fade): that fight is drawn exactly as it always was. Until draw() is first called no material is touched.
   - The city's own boss (st.fight, night.js) is drawn here like everything else. ctx.parts.night.pic then holds { k: how much it is night, lp, lc, ln: lamps that move, sp, st, sc: the searchlight, wind, .. };
     with k = 0 and nothing burning the shaders give exactly what they gave without them. adopt(object) takes in what was built after the town was read, and gives a promise that keeps when its shaders are made.
   - Materials are patched in place (onBeforeCompile), so quest.js's `fading`, which writes material.color, goes on working. A wet mesh whose material is shared
     with dry ones gets a clone that shares the colour object.
   Marks read, when everything is built: userData.nyWet = 0 .. 1 (1 a puddly road, .4 paving, over 1.2 standing water), userData.nyGlow (light it gives to
   the ground and walls round it is worked out from its colour and area), userData.nySky (what the sky is made of; else found by its size), userData.nyGloss
   (0 matt .. 1 polished, default .35), userData.nyMirror = false (never reflected).
   Costs: the mirror (half size, only what is big enough to see, .calls near 150) and the shadow map take turns, one a frame. */
(function () {
  window.NYPicture = function (T, ctx) {
    var R = ctx.renderer, gl = R.getContext(), HALF = T.HalfFloatType, LIN = T.LinearFilter, REP = T.RepeatWrapping, MIR = 3, SKY = 4;      // MIR, SKY: camera layers
    var able = !!(R.capabilities.isWebGL2 && gl.getExtension('EXT_color_buffer_float') && gl.getExtension('OES_texture_float_linear') !== undefined) && !(ctx.touch && Math.min(screen.width, screen.height) < 600);
    var state = able ? 'new' : 'refused', Q = 2, K = 0, dread = 0, time = 0, frame = 0, W = 0, H = 0, OW = 0, OH = 0, rt = {}, own = [], prof = /[?&]nyprof=1/.test(location.search);
    var LV = [{ px: 4e5, aa: 2, ao: false, mir: .3, rays: false }, { px: 5.4e5, aa: 2, ao: true, mir: .42, rays: false }, { px: 6.6e5, aa: 4, ao: true, mir: .45, rays: true }], gov = { s: 1, was: 0, held: 0, slow: 0, good: 0, wait: 6, up: false };
    function keep(o) { own.push(o); return o; }
    function qs(n, d) { var m = location.search.match(new RegExp('[?&]' + n + '=([\\d.]+)')); return m ? +m[1] : d; }

    /* ------------------------------------------------------------ what every patched material knows */
    var C3 = function (r, g, b) { return { value: new T.Vector3(r, g, b) }; };
    var U = { uK: { value: 0 }, uT: { value: 0 }, uNz: { value: null }, uSkyC: { value: null }, uField: { value: null }, uAt: { value: new T.Vector4(-70, -70, 1 / 140, 1 / 140) }, uFieldK: { value: 1 }, uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uMirK: { value: 0 },
      uSun: C3(0, 1, 0), uSunH: { value: new T.Vector2(-1, 0) }, uSunC: C3(1, 1, 1), uWarm: C3(1.36, .86, .78), uCool: C3(.40, .70, 1.10), uEm: { value: 3.4 }, uHaze: { value: .0036 }, uHazeC: C3(1, 1, 1), uLab: { value: 1 }, uFwC: C3(0, 0, 0), uFwP: C3(0, 40, 0),
      uN: { value: 0 }, uLn: { value: 0 }, uLp: { value: [0, 0, 0, 0, 0, 0].map(function () { return new T.Vector4(0, -99, 0, 1); }) }, uLc: { value: [0, 0, 0, 0, 0, 0].map(function () { return new T.Vector3(); }) }, uSp: { value: new T.Vector4(0, 30, 0, 0) }, uSt: { value: new T.Vector4(0, 0, 0, 1) }, uSc: C3(0, 0, 0), uWd: { value: new T.Vector4(0, 0, 1, 0) } };
    var FX = 70;                                                              // the light field covers +-FX metres
    var PARS = 'varying vec3 vNyW,vNyL;uniform float uK,uT,uFieldK,uEm,uHaze,uMirK;uniform sampler2D uNz,uField,uMir;uniform highp samplerCube uSkyC;uniform mat4 uMirM;uniform vec4 uAt;uniform vec3 uSun,uSunC,uWarm,uCool,uHazeC,uFwC,uFwP;uniform vec2 uSunH;uniform float uN;uniform int uLn;uniform vec4 uLp[6],uSp,uSt,uWd;uniform vec3 uLc[6],uSc;\n' +
      // the boss's searchlight: a leaning cone whose foot is a true circle on the ground (uSt: where, and how wide; uSp: from where, and whether it is lit), soft at the rim
      'float nySpot(vec3 p){if(uSp.w<=0.||p.y>uSp.y-.2)return 0.;vec2 q=uSp.xz+(p.xz-uSp.xz)*uSp.y/(uSp.y-p.y);float r=length(q-uSt.xz)/uSt.w;return uSp.w*smoothstep(1.03,.94,r)*(.72+.28*smoothstep(.55,.95,r));}\n' +
      'float nyIg(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
    // light on a plan of the town, thinning out with height; leaning toward where it is brightest gives walls a lit side. The same layout as dress.js's `field`, which is used when it is there
    var FIELD = 'vec3 nyFieldAt(vec3 p,vec3 n){vec2 u=(p.xz-uAt.xy)*uAt.zw;if(u.x<.01||u.y<.01||u.x>.99||u.y>.99)return vec3(0.);const vec3 L=vec3(.3,.5,.2);vec2 e=1.2*uAt.zw;vec3 c=texture2D(uField,u).rgb;float l=dot(c,L),x=dot(texture2D(uField,u+vec2(e.x,0.)).rgb,L)-l,z=dot(texture2D(uField,u+vec2(0.,e.y)).rgb,L)-l,g=length(vec2(x,z));' +
      'return c*exp(-max(p.y-3.4,0.)*.30)*(.35+1.15*clamp(dot(n,normalize(vec3(x,.5*g+.05*l+1e-4,z)))*.7+.3,0.,1.));}\n';
    var SHADE = ['vec3 nySp=vec3(0.);{vec3 nyN=normalize(normal*mat3(viewMatrix)),nyV=normalize(cameraPosition-vNyW),A=diffuseColor.rgb,D=reflectedLight.directDiffuse;',
      ' float sd=dot(nyN.xz,uSunH)*.5+.5,oc=mix(mix(.50,1.,smoothstep(-.1,1.6,vNyW.y)),1.,max(nyN.y,0.)),nl=max(dot(nyN,uSun),0.);',
      ' vec2 q_=vNyL.xy+vNyL.z*vec2(.8,.6);vec4 m1=texture2D(uNz,q_*.17),m2=texture2D(uNz,q_*.83);float mo=mix(1.,.86+.17*m1.r+.12*m2.b,uGrain);',
      ' vec3 o=outgoingLight-totalEmissiveRadiance+A*irradiance*.31831*((mix(uCool,uWarm,sd*sd)+vec3(.40,.74,.42)*max(nyN.y,0.))*oc-1.);',
      ' float sh=clamp(D.g/max(1e-4,A.g*uSunC.g*nl*.3183),0.,1.);vec3 Hh=normalize(uSun+nyV);o+=uSunC*sh*nl*pow(max(dot(nyN,Hh),0.),26.)*.30*uGloss;',                                             // the last of the sun on an edge
      ' float f=pow(1.-clamp(dot(nyN,nyV),0.,1.),3.);vec3 Rr=reflect(-nyV,nyN);vec3 en=textureLod(uSkyC,vec3(Rr.x,max(Rr.y,.03),Rr.z),3.).rgb*mix(.10,1.,smoothstep(-.35,.35,Rr.y));o+=en*(.045+.55*f)*uGloss*oc*(.5+.5*m2.g);',   // the sky, in everything a little and in edges more
      '\n#ifndef NYOWNLIGHT\no+=nyFieldAt(vNyW,nyN)*A*uFieldK;\n#endif\n',
      ' {vec3 L=uFwP-vNyW;L=normalize(L);float w=dot(nyN,L)*.5+.5;o+=uFwC*A*w*w;}',
      ' for(int i=0;i<6;i++){if(i>=uLn)break;vec3 L=uLp[i].xyz-vNyW;float d2=dot(L,L),q=1.-d2/(uLp[i].w*uLp[i].w);if(q>0.)o+=(A+.012)*uLc[i]*q*q*(7./(d2+5.))*(max(dot(nyN,L)*inversesqrt(d2+.01),0.)*.85+.15);}',      // what burns or shines and moves about
      ' if(uN>0.&&vNyW.y>5.)o+=A*uN*smoothstep(5.,13.,vNyW.y)*(vec3(.95,.26,.74)*(.16+.9*max(-nyN.y,0.))+vec3(.10,.42,.66)*max(dot(nyN.xz,-uSunH),0.)*.55);',      // what flies over the city has its light under it
      ' if(uSp.w>0.){float k=nySpot(vNyW);if(k>0.){vec3 L=normalize(uSp.xyz-vNyW);nySp=uSc*k;o+=(A*.85+.045)*nySp*(.25+.95*max(dot(nyN,L),0.));}}',
      '\n#ifdef NYPERSON\no+=A*irradiance*.31831*(.72+.5*max(nyN.y,0.))+en*f*.5;\n#endif\n',                                        // people are lit a little better than the street: they have to be seen coming
      ' o=o*mo+totalEmissiveRadiance*NYEM;outgoingLight=mix(outgoingLight,o,uK);}'].join('\n');
    var WETG = ['{vec2 g=vNyW.xz;vec4 n1=texture2D(uNz,g*.021+.13),n2=texture2D(uNz,g*.107),n3=texture2D(uNz,g*.47);float dc=length(cameraPosition-vNyW),pud,film,gR,wk;vec3 gN;',
      ' if(uWet>1.2){vec2 a=texture2D(uNz,g*.075+uT*vec2(.006,.011)).rg,b=texture2D(uNz,g*.19-uT*vec2(.013,.007)).rg;gN=normalize(vec3((a.x+b.x-1.)*.20,1.,(a.y+b.y-1.)*.20));pud=1.;film=1.;gR=.05;wk=1.;outgoingLight*=mix(1.,.42,uK);}',
      ' else{float w=clamp(uWet,0.,1.);pud=smoothstep(.530,.585,n1.r*.70+n2.r*.32+(w-1.)*.10+.022*uN)*smoothstep(.2,.6,w);film=smoothstep(.34,.66,n1.g*.6+n2.g*.45)*(.35+.65*w);film=mix(film,.92,.55*uN*w);gR=mix(.44,.17,film);gR=mix(gR,.012,pud);wk=mix(mix(.25,.42,w),mix(.6,.95,w),film);wk=mix(wk,1.,pud);',
      '  gN=normalize(vec3((n3.r-.5)*.34*(1.-pud),1.,(n3.g-.5)*.34*(1.-pud)));outgoingLight*=mix(1.,mix(1.,mix(.66,.40,uGrain),max(film*.8,pud)),uK);}',
      ' if(uWd.w>0.){vec2 wv=g-uWd.xy;float wl=length(wv);gN=normalize(gN+vec3(wv.x,0.,wv.y)/max(wl,.4)*sin(wl*4.2-uT*19.+n2.r*7.)*.16*uWd.w*smoothstep(uWd.z,uWd.z*.3,wl)*max(pud,film*.5));}',            // the down-draught in the puddles
      ' vec3 V=normalize(cameraPosition-vNyW);float nv=clamp(dot(V,normalize(mix(gN,vec3(0.,1.,0.),.65))),0.,1.),F=mix(.06,.11,uN)+.94*pow(1.-nv,mix(4.0,3.2,pud));F*=mix(1./(1.+10.*gR*gR),1.,pud);F=min(F,.86);',
      ' vec3 Rr=reflect(-V,gN);Rr.y=abs(Rr.y)+.02;vec3 m=textureLod(uSkyC,Rr,1.+gR*5.).rgb;',
      ' if(uMirK>0.){vec4 mc=uMirM*vec4(vNyW.x,0.,vNyW.z,1.);vec2 mu=mc.xy/mc.w+(mat3(viewMatrix)*(gN-vec3(0.,1.,0.))).xy*vec2(.12,.26)*(uWet>1.2?.7:1.);float sp=gR*gR*.75+.003,ld=clamp(log2(1.+gR*gR*90.),0.,5.),ws=0.,jt=nyIg(gl_FragCoord.xy)-.5;vec3 s=vec3(0.);',
      '  for(int i=-2;i<=2;i++){float f=(float(i)+jt*.8)/2.2,w=exp(-f*f*1.6);s+=min(texture2D(uMir,clamp(mu+vec2(f*sp*.10*float(i&1),f*sp),.003,.997),ld-.5).rgb,vec3(12.))*w;ws+=w;}m=mix(m,s/ws,uMirK);}',
      ' outgoingLight=mix(outgoingLight,outgoingLight*(1.-F*wk)+m*F*wk*(1.08+.25*uN),uK)+nySp*.09*uK;}'].join('\n');
    var FOG = '#ifdef USE_FOG\n{vec3 r_=vNyW-cameraPosition;float D_=length(r_);vec3 d_=r_/max(D_,1e-3);float s_=max(dot(normalize(d_.xz+1e-5),uSunH),0.),y_=max(vNyW.y,0.)+abs(cameraPosition.y)*.5,a_=1.-exp(-max(D_-12.,0.)*uHaze*(1.+.7*s_*s_*s_)*exp(-y_*.030));' +
      'vec3 h_=textureLod(uSkyC,vec3(d_.x,clamp(d_.y,0.,1.)*.6+.045,d_.z),2.).rgb*uHazeC;vec3 p_=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));gl_FragColor.rgb=mix(p_,mix(gl_FragColor.rgb,h_*(1.+.05*(nyIg(gl_FragCoord.xy)-.5)),a_),uK);}\n#endif';
    // the shadow's edge: seven looks on a disc turned per pixel, wider than three's own and cheaper (the grain hides it)
    var SOFT = T.ShaderChunk.shadowmap_pars_fragment.replace(/(if \( frustumTest \) \{)([\s\S]*?)(\n\t\t\}\n\t\treturn shadow;)/, '$1\nvec3 X_=dFdx(shadowCoord.xyz),Y_=dFdy(shadowCoord.xyz);float dt_=X_.x*Y_.y-X_.y*Y_.x;vec2 gz_=abs(dt_)>1e-15?vec2(Y_.y*X_.z-X_.y*Y_.z,X_.x*Y_.z-Y_.x*X_.z)/dt_:vec2(0.);float a_=6.2832*nyIg(gl_FragCoord.xy);shadow=0.;for(int i=0;i<10;i++){float r_=sqrt((float(i)+.5)/10.)*2.2/shadowMapSize.x,t_=a_+float(i)*2.39996;vec2 o_=r_*vec2(cos(t_),sin(t_));shadow+=texture2DCompare(shadowMap,shadowCoord.xy+o_,shadowCoord.z+clamp(dot(o_,gz_),-.004,.0));}shadow/=10.;$3');

    var NAMES = /\b(uK|uT|uNz|uSkyC|uField|uAt|uFieldK|uMir|uMirM|uMirK|uSun|uSunH|uSunC|uWarm|uCool|uEm|uHaze|uHazeC|uFwC|uFwP|uN|uLn|uLp|uLc|uSp|uSt|uSc|uWd|nySpot|uWet|uGloss|uGrain|vNyW|vNyL|nyIg|nyFieldAt)\b/g;       // everything mine gets a name nobody else uses
    function mine(x) { return x.replace(NAMES, 'pq_$1'); }
    PARS = mine(PARS); FIELD = mine(FIELD); SHADE = mine(SHADE); WETG = mine(WETG); FOG = mine(FOG); SOFT = mine(SOFT);

    /* ------------------------------------------------------------ patching: P is the list of { m: material, kind, was.. }. on(true) puts the new shaders in, on(false) the old ones back. Both sets stay compiled, so either change is a look-up */
    var P = [], seenM = new Set(), swaps = [], patched = false;
    // signs and badges: what the grade will do is undone first, so that they come out as they were painted
    var LABEL = '{vec3 y_=clamp(mat3(0.64304,0.05927,0.00596,0.31119,0.93144,0.06393,0.04578,0.00929,0.93012)*pow(clamp(outgoingLight,0.,1.),vec3(.885)),0.,.84),A_=1.-.983729*y_,B_=.0245786-.432951*y_;vec3 v_=(-B_+sqrt(B_*B_+4.*A_*(.0000905+.238081*y_)))/(2.*A_);v_=max(mat3(1.76474,-0.14703,-0.03634,-0.67578,1.16025,-0.16244,-0.08896,-0.01322,1.19877)*v_,0.)/1.32;outgoingLight=mix(outgoingLight,v_*pq_uLab,pq_uK);}\n';
    // what a wet mesh with a shader of its own (the lake) gets: the town in the mirror, in place of the part of the sky that it hides
    var OVER = mine('{vec3 V=normalize(cameraPosition-vNyW);vec2 a=texture2D(uNz,vNyW.xz*.075+uT*vec2(.006,.011),2.5).rg,b=texture2D(uNz,vNyW.xz*.19-uT*vec2(.013,.007),2.5).rg;vec3 gN=normalize(vec3((a.x+b.x-1.)*.08,1.,(a.y+b.y-1.)*.08));float F=.05+.95*pow(1.-max(dot(V,gN),0.),4.);vec3 Rr=reflect(-V,gN);Rr.y=abs(Rr.y)+.02;' +
      'if(uMirK>0.){vec4 mc=uMirM*vec4(vNyW.x,0.,vNyW.z,1.);vec2 mu=clamp(mc.xy/mc.w+(mat3(viewMatrix)*(gN-vec3(0.,1.,0.))).xy*vec2(.10,.20),.003,.997);vec3 m=min(texture2D(uMir,mu,1.).rgb,vec3(12.)),k=textureLod(uSkyC,Rr,1.5).rgb;gl_FragColor.rgb=max(gl_FragColor.rgb+(m-k)*F*uK*uMirK,gl_FragColor.rgb*.25);}gl_FragColor.rgb+=(vec3(.05,.14,.15)+.10*a.g*b.r)*uSc*nySpot(vNyW)*uK;for(int i=0;i<6;i++){if(i>=uLn)break;vec3 L=uLp[i].xyz-vNyW;float d2=dot(L,L),q=1.-d2/(uLp[i].w*uLp[i].w);if(q>0.)gl_FragColor.rgb+=vec3(.06,.10,.10)*uLc[i]*q*q*(7./(d2+5.))*uK;}}\n');
    var VERT = mine('{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nvNyW=(modelMatrix*q_).xyz;vNyL=position;}');
    function own_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function add(m, o) {                                                      // o: { wet, glow, gloss }
      if (!m || seenM.has(m)) return; seenM.add(m); var lit = m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial, label = m.isSpriteMaterial && m.blending === T.NormalBlending, over = m.isShaderMaterial && o.wet > 0 && /<tonemapping_fragment>/.test(m.fragmentShader); if (!lit && !label && !over && !(m.isMeshBasicMaterial && m.fog)) return;
      var had = own_(m, 'onBeforeCompile') ? m.onBeforeCompile : null, hadK = own_(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, wet = lit && o.wet > 0, person = !!(m.userData.nyPerson || o.person), dressed = !!m.userData.lit;       // dressed: dress.js's own surface and its own light from the lamps
      var u1 = { value: o.wet || 0 }, u2 = { value: o.gloss === undefined ? .35 : o.gloss }, u3 = { value: person || dressed || m.map ? 0 : 1 }, key = 'nyP' + (lit ? 1 : label ? 2 : over ? 3 : 0) + (wet ? 'w' : '') + (o.glow ? 'g' : '') + (dressed ? 'd' : '') + (person ? 'p' : '') + (o.hand ? 'h' : '') + '|'; if (person) u2.value = .12;
      P.push({ m: m, had: had, hadK: hadK, key: function () { return key + (hadK ? hadK.call(m) : had ? had.toString() : ''); }, fn: function (s, r) {
        if (had) had.call(m, s, r); var n; for (n in U) s.uniforms['pq_' + n] = U[n]; s.uniforms.pq_uWet = u1; s.uniforms.pq_uGloss = u2; s.uniforms.pq_uGrain = u3; var f = s.fragmentShader, v = s.vertexShader;
        if (label) { s.fragmentShader = f.replace('void main() {', 'uniform float pq_uK,pq_uLab;\nvoid main() {').replace('#include <opaque_fragment>', LABEL + '#include <opaque_fragment>').replace('#include <fog_fragment>', 'vec3 c_=gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,c_,pq_uK);'); return; }      // and no haze over the words
        if (over) { s.vertexShader = 'varying vec3 pq_vNyW,pq_vNyL;\n' + v.replace(/\}\s*$/, 'pq_vNyW=(modelMatrix*vec4(position,1.)).xyz;pq_vNyL=position;}'); s.fragmentShader = PARS + f.replace('#include <tonemapping_fragment>', OVER + '#include <tonemapping_fragment>').replace('#include <fog_fragment>', FOG); return; }
        s.vertexShader = v.replace('#include <common>', '#include <common>\nvarying vec3 pq_vNyW,pq_vNyL;').replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT);
        f = f.replace('#include <common>', '#include <common>\n#define NYEM ' + (o.hand ? '.55' : o.glow || dressed ? '1.' : 'pq_uEm') + (dressed ? '\n#define NYOWNLIGHT' : '') + (person ? '\n#define NYPERSON' : '') + '\nuniform float pq_uWet,pq_uGloss,pq_uGrain;' + PARS + (lit ? FIELD : ''));
        if (lit) f = f.replace('#include <shadowmap_pars_fragment>', SOFT).replace('#include <opaque_fragment>', SHADE + (wet ? WETG : '') + '\n#include <opaque_fragment>'); s.fragmentShader = f.replace('#include <fog_fragment>', FOG);
      } });
    }
    function put(e, yes) { if (yes) { e.m.onBeforeCompile = e.fn; e.m.customProgramCacheKey = e.key; } else { if (e.had) e.m.onBeforeCompile = e.had; else delete e.m.onBeforeCompile; if (e.hadK) e.m.customProgramCacheKey = e.hadK; else delete e.m.customProgramCacheKey; } e.m.needsUpdate = true; }
    function on(yes) { if (patched === yes) return; patched = yes; P.forEach(function (e) { put(e, yes); }); swaps.forEach(function (s) { s.o.material = yes ? s.b : s.a; }); }

    /* ------------------------------------------------------------ reading the town */
    var V = new T.Vector3(), V2 = new T.Vector3(), Cc = new T.Color(), M4 = new T.Matrix4(), list = [], skies = [], wets = [], lights = [], men = [];
    function mats(o) { return Array.isArray(o.material) ? o.material : [o.material]; }
    function skyish(o) { var g = o.geometry, u = o.userData; if (u.nySky) return true; if (ctx.base && (o === ctx.base.sky || o.parent === ctx.base.sky)) return true; if (!g || o.isPoints) return false; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere && g.boundingSphere.radius > 140 && mats(o)[0].side === T.BackSide; }
    function guess() {                                                        // nobody has marked anything: the plain town's own roads and water
      var any = false, o, g; ctx.scene.traverse(function (o) { if (o.userData.nyWet !== undefined) any = true; }); if (any) return function (o) { return o.userData.nyWet || 0; };
      return function (o) { g = o.geometry; if (!g || o === ctx.ground) return 0; if (mats(o)[0] === ctx.lake) return 1.5; if (g.type === 'PlaneGeometry' && Math.abs(o.position.y - .02) < .001) return 1; if (g.type === 'BoxGeometry' && g.parameters.height === .12 && g.parameters.width === 90) return .5;
        if (g.type === 'CylinderGeometry' && g.parameters.radiusTop === 2.3) return 1.4; if (g.type === 'RingGeometry') return .45; return 0; };
    }
    function read() {
      var wetOf = guess(), use = new Map(), S = ctx.scene; S.updateMatrixWorld(true); list = []; skies = []; wets = []; lights = [];
      men = ctx.men.map(function (n) { return n.mesh; }).concat([ctx.player]); ctx.camera.traverse(function (o) { if (o !== ctx.camera) o.userData.nyMirror = false; }); var hand = new Set(); ctx.camera.traverse(function (o) { if (o.isMesh) mats(o).forEach(function (m) { hand.add(m); }); });      // what he holds is not in the puddles
      S.traverse(function (o) {
        known.add(o); if (o.isLight) { lights.push(o); o.layers.enable(MIR); o.layers.enable(SKY); return; } if (o.isSprite) { add(o.material, {}); return; } if (!o.material || !(o.isMesh || o.isPoints || o.isLine)) return;
        if (skyish(o)) { skies.push(o); o.layers.enable(SKY); o.layers.enable(MIR); return; }
        var w = o.isMesh ? wetOf(o) : 0, m = o.material; if (Array.isArray(m)) w = 0; if (w > 0) wets.push(o); else list.push(o);
        mats(o).forEach(function (x) { var u = use.get(x) || use.set(x, { w: {}, n: 0, o: [], glow: false, gloss: undefined }).get(x); if (!u.w[w]) { u.w[w] = []; u.n++; } u.w[w].push(o); if (o.userData.nyGlow) u.glow = true; if (o.userData.nyGloss !== undefined) u.gloss = o.userData.nyGloss; });
      });
      hand.forEach(function (m) { var u = use.get(m); if (u) u.hand = true; }); men.forEach(function (g) { g.traverse(function (o) { if (o.isMesh) mats(o).forEach(function (x) { var u = use.get(x); if (u) u.person = true; }); }); });
      Object.keys(ctx.parts || {}).forEach(function (n) { var l = ctx.parts[n] && ctx.parts[n].materials; if (typeof l === 'function') l = l(); (l || []).forEach(function (m) { if (!use.has(m)) use.set(m, { w: { 0: [] }, n: 1, o: [], glow: !m.userData.lit, gloss: undefined }); }); });      // materials it will put on things later
      use.forEach(function (u, m) {
        Object.keys(u.w).forEach(function (w, i) { if (seenM.has(m) && !i) return; var x = m; if (i && !m.isShaderMaterial) { x = m.clone(); x.color = m.color; if (m.emissive) x.emissive = m.emissive; if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) x.onBeforeCompile = m.onBeforeCompile; keep(x); u.w[w].forEach(function (o) { swaps.push({ o: o, a: m, b: x }); }); } add(x, { wet: +w, glow: u.glow, gloss: u.gloss, person: u.person, hand: u.hand }); });
      });
    }
    // what turns up after the town was read: the boss, his city's searchlights, a shot. It is lit, hazed and mirrored from its first frame on if it was handed over, else from the next look round (every 20 frames)
    var known = new WeakSet(), later = [];
    function take(top) {
      var fresh = []; top.traverse(function (o) {
        if (known.has(o)) return; known.add(o); var u = o.userData, i; if (o.isLight) { lights.push(o); o.layers.enable(MIR); o.layers.enable(SKY); return; } if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
        for (i = o; i; i = i.parent) if (i === ctx.camera) u.nyMirror = false; if (o.isSprite) { if (u.nyMirror !== false && o.material.blending === T.AdditiveBlending) o.layers.enable(MIR); } else { list.push(o); later.push(o); if (u.nyMirror !== false) o.layers.enable(MIR); }
        mats(o).forEach(function (m) { if (seenM.has(m)) return; var n = P.length; add(m, { wet: 0, glow: u.nyGlow || m.userData.nyGlow, gloss: m.userData.nyGloss === undefined ? u.nyGloss : m.userData.nyGloss, person: u.nyPerson }); if (P.length > n && patched) put(P[n], true); fresh.push(m); });
      }); return fresh;
    }
    function look() { var c = ctx.scene.children, i, o; for (i = 0; i < c.length; i++) { o = c[i]; if (!known.has(o) || o.userData.nyLate) take(o); } if (ctx.camera.parent) take(ctx.camera); if (frame % 120 === 0 && later.length) { var gone = new Set(later.filter(function (o) { for (var p = o; p; p = p.parent) if (p === ctx.scene) return false; known.delete(o); return true; })); if (gone.size) { later = later.filter(function (o) { return !gone.has(o); }); list = list.filter(function (o) { return !gone.has(o); }); } } }
    // -> a promise: the shaders of all that hangs on it are made, and it has been to the graphics card once, seen or unseen. Give it over while a card covers the view
    function adopt(top) {
      if (state === 'refused' || state === 'over' || state === 'failed') return plainly(top); top.userData.nyLate = 1; if (state === 'on' || state === 'ready') take(top);
      return compiled(top, state === 'on' ? rt.main : null).then(function () { if (state === 'on') prime(top); });
    }
    function plainly(top) { return compiled(top, null); }
    function compiled(top, target) {
      var o = [], t0 = performance.now(), was = R.getRenderTarget(); try { R.setRenderTarget(target); R.compile(top, ctx.camera, ctx.scene); top.traverse(function (x) { if (x.material) mats(x).forEach(function (m) { var p = R.properties.get(m).currentProgram; if (p && o.indexOf(p) < 0) o.push(p); }); }); } catch (e) {} finally { R.setRenderTarget(was); }
      return new Promise(function (ok) { (function again() { var yes = true; try { yes = o.every(function (p) { return !p.isReady || p.isReady(); }); } catch (e) {} if (yes || performance.now() - t0 > 6000) ok(); else setTimeout(again, 30); })(); });
    }
    var tiny = null; function prime(top) {                                    // drawn once, very small, with everything in it visible: geometry, textures and pipelines are there when it makes its entrance
      if (state !== 'on') return; var a = performance.now(), hid = [], cull = [], out = !top.parent, S = ctx.scene, ar = R.info.autoReset, au = R.shadowMap.autoUpdate; if (!tiny) tiny = keep(mk(16, 16, { depthBuffer: true, samples: LV[Q].aa })); top.traverse(function (o) { if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
      var kids = S.children.filter(function (c) { return c !== top && c.visible && !c.isLight; }); kids.forEach(function (c) { c.visible = false; }); if (out) S.add(top); R.info.autoReset = false; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; try { R.setRenderTarget(tiny); R.render(S, ctx.camera); } catch (e) {} finally { R.setRenderTarget(null); R.info.autoReset = ar; R.shadowMap.autoUpdate = au; if (out) S.remove(top); kids.forEach(function (c) { c.visible = true; }); hid.forEach(function (o) { o.visible = false; }); cull.forEach(function (o) { o.frustumCulled = true; }); } stats.prime = Math.round(performance.now() - a);
    }
    // light given off by lamps, windows and neon, worked out from the area and colour of what shines, laid on a plan of the town and blurred
    function field() {
      var dr = ctx.parts && ctx.parts.dress; if (dr && dr.field && dr.field.value && dr.fieldAt) { U.uField.value = dr.field.value; U.uAt.value.copy(dr.fieldAt); return; }
      var N = 176, lo = new Float32Array(N * N * 3), c = N / (2 * FX), wm = new Set(ctx.winMats || []), p = [new T.Vector3(), new T.Vector3(), new T.Vector3()], im = new T.Matrix4();
      ctx.scene.traverse(function (o) {
        if (!o.isMesh || !o.geometry || o.material.isShaderMaterial) return; var m = mats(o)[0], g = o.geometry, lamp = m === ctx.lampMat; if (!(o.userData.nyGlow || lamp || wm.has(m))) return; var q = o; while (q) { if (!q.visible) return; q = q.parent; }
        var em = m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0, base = em ? Cc.copy(m.emissive).multiplyScalar(m.emissiveIntensity * (o.userData.nyGlow ? 1 : 2.4)) : Cc.copy(m.color), r = base.r, G = base.g, b = base.b, at = g.attributes.position, ix = g.index, vc = !em && m.vertexColors && g.attributes.color, n = (ix ? ix.count : at.count) / 3, st = Math.max(1, Math.ceil(n / 24000)), inst = o.isInstancedMesh ? o.count : 1, k, t, j;
        for (k = 0; k < inst; k++) {
          im.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, M4); im.multiply(M4); }
          for (t = 0; t < n; t += st) {
            for (j = 0; j < 3; j++) p[j].fromBufferAttribute(at, ix ? ix.getX(t * 3 + j) : t * 3 + j).applyMatrix4(im);
            var x = (p[0].x + p[1].x + p[2].x) / 3, y = (p[0].y + p[1].y + p[2].y) / 3, z = (p[0].z + p[1].z + p[2].z) / 3, a = V.subVectors(p[1], p[0]).cross(V2.subVectors(p[2], p[0])).length() * .5 * st, i = (x + FX) * c, l = (z + FX) * c, v0 = ix ? ix.getX(t * 3) : t * 3;
            if (!(i > 1 && l > 1 && i < N - 2 && l < N - 2) || !(a > 0)) continue; a = Math.min(a, 6) * (wm.has(m) ? .30 : lamp ? 1.5 : 1); var h = Math.min(1, Math.max(0, (y - 3) / 8)), at3 = (Math.floor(l) * N + Math.floor(i)) * 3, R_ = r, G_ = G, B_ = b; if (vc) { R_ *= vc.getX(v0); G_ *= vc.getY(v0); B_ *= vc.getZ(v0); }
            a *= 1 - .75 * h; lo[at3] += R_ * a; lo[at3 + 1] += G_ * a; lo[at3 + 2] += B_ * a;
          }
        }
      });
      function blur(src, r) { var dst = new Float32Array(src.length), i, j, k, n = 2 * r + 1, s, pass, dir; for (pass = 0; pass < 3; pass++) for (dir = 0; dir < 2; dir++) { var a = dir ? N * 3 : 3, b = dir ? 3 : N * 3; for (j = 0; j < N; j++) for (k = 0; k < 3; k++) { s = 0; for (i = -r; i < N; i++) { if (i + r < N) s += src[j * b + (i + r) * a + k]; if (i - r - 1 >= 0) s -= src[j * b + (i - r - 1) * a + k]; if (i >= 0) dst[j * b + i * a + k] = s / n; } } var t = src; src = dst; dst = t; } return src; }
      var near = blur(lo.slice(), 1), far = blur(lo, 4), D = new Float32Array(N * N * 4), x, z, k, g = c * c * .55, a, b, s;
      for (z = 0; z < N; z++) for (x = 0; x < N; x++) for (k = 0; k < 3; k++) { a = (z * N + x) * 3 + k; D[(z * N + x) * 4 + k] = (near[a] * .30 + far[a] * 1.1) * g; }
      for (a = 0; a < D.length; a += 4) { s = Math.max(D[a], D[a + 1], D[a + 2]); b = s > 0 ? 1 / (1 + s * .32) : 1; D[a] *= b; D[a + 1] *= b; D[a + 2] *= b; D[a + 3] = 1; }
      var H16 = new Uint16Array(D.length); for (a = 0; a < D.length; a++) H16[a] = T.DataUtils.toHalfFloat(D[a]);
      if (U.uField.value) U.uField.value.dispose(); var tx = keep(new T.DataTexture(H16, N, N, T.RGBAFormat, HALF)); tx.minFilter = tx.magFilter = LIN; tx.needsUpdate = true; U.uField.value = tx;
    }

    /* ------------------------------------------------------------ full-screen passes */
    var fsG = keep(new T.BufferGeometry()); fsG.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    var fsS = new T.Scene(), fsC = new T.Camera(), fsM = new T.Mesh(fsG); fsM.frustumCulled = false; fsS.add(fsM); fsS.matrixWorldAutoUpdate = false;
    function pass(frag, u) { return keep(new T.ShaderMaterial({ uniforms: u || {}, vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); }
    function full(m, target) { fsM.material = m; R.setRenderTarget(target); R.render(fsS, fsC); }
    var uRes = { value: new T.Vector2() }, uProj = { value: new T.Vector4() }, uPx = { value: new T.Vector2() }, HASH = 'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}';
    var DEP = 'uniform highp sampler2D tDep;uniform vec4 uProj;float lz(vec2 u){float d=texture2D(tDep,u).r*2.-1.;return uProj.w/(uProj.z+d);}vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uProj.xy*z,-z);}';
    var mNoise = pass('varying vec2 vUv;' + HASH + 'float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h(a),h(vec2(b.x,a.y)),f.x),mix(h(vec2(a.x,b.y)),h(b),f.x),f.y);}float fb(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p=p*2.+per*3.;per*=2.;a*=.5;}return s;}' +
      'float st(float x){return clamp((x-.484)*1.7+.5,0.,1.);}void main(){gl_FragColor=vec4(st(fb(vUv*6.,6.)),st(fb(vUv*6.+vec2(18.,42.),6.)),st(fb(vUv*24.+72.,24.)),st(fb(vUv*48.+96.,48.)));}');
    var mDown = pass('uniform sampler2D tA;uniform vec2 uPx;uniform float uFirst;varying vec2 vUv;vec3 s(vec2 o){vec3 c=texture2D(tA,vUv+o*uPx).rgb;return uFirst>.5?min(c/(1.+max(c.r,max(c.g,c.b))*.06),vec3(12.)):c;}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}', { tA: { value: null }, uPx: uPx, uFirst: { value: 0 } });
    var mUp = pass('uniform sampler2D tA,tB;uniform vec2 uPx;uniform float uM;varying vec2 vUv;void main(){vec3 c=texture2D(tA,vUv).rgb*.25;c+=(texture2D(tA,vUv+uPx).rgb+texture2D(tA,vUv-uPx).rgb+texture2D(tA,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(tA,vUv+uPx*vec2(-1.,1.)).rgb)*.1875;gl_FragColor=vec4(mix(texture2D(tB,vUv).rgb,c,uM),1.);}', { tA: { value: null }, tB: { value: null }, uPx: uPx, uM: { value: .62 } });
    var mAO = pass(DEP + 'uniform vec2 uRes;varying vec2 vUv;void main(){vec3 P=vp(vUv);if(-P.z>70.||-P.z<.6){gl_FragColor=vec4(1.);return;}vec2 e=1./uRes;vec3 a=vp(vUv+vec2(e.x,0.))-P,b=P-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-P,d=P-vp(vUv-vec2(0.,e.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));' +
      'float n=fract(52.9829189*fract(dot(floor(mod(gl_FragCoord.xy,4.)),vec2(.06711056,.00583715))*16.)),an=n*6.2831,r=clamp(1.0/(-P.z)/uProj.y*.5,.004,.16),o=0.;for(int i=0;i<8;i++){float f=(float(i)+.5+n*.5)/8.;float t=an+float(i)*2.39996;vec2 u=vUv+vec2(cos(t)*uProj.y/uProj.x,sin(t))*r*f;vec3 D=vp(u)-P;float l=length(D);o+=max(dot(N,D)/l-.12,0.)*smoothstep(1.9,.4,l);}gl_FragColor=vec4(vec3(clamp(1.-o/8.*2.3,0.,1.)),1.);}', { tDep: { value: null }, uProj: uProj, uRes: uRes });
    var mMix = pass('uniform sampler2D tAO,tBloom;uniform vec2 uPx;uniform vec3 uSunS;uniform float uT;varying vec2 vUv;' + HASH + 'void main(){vec2 u=vUv;float ao=.25*(texture2D(tAO,u+vec2(-1.,-1.)*uPx).r+texture2D(tAO,u+vec2(1.,-1.)*uPx).r+texture2D(tAO,u+vec2(-1.,1.)*uPx).r+texture2D(tAO,u+vec2(1.,1.)*uPx).r);' +
      'float g=0.;if(uSunS.z>0.){vec2 s=(uSunS.xy-u)/9.,p=u+s*h(gl_FragCoord.xy+fract(uT)*91.);for(int i=0;i<8;i++){vec3 c=max(texture2D(tBloom,clamp(p,.001,.999)).rgb-.45,0.);g+=dot(c,vec3(.45,.4,.15));p+=s;}g=g/8.*uSunS.z*.16;}gl_FragColor=vec4(ao,sqrt(min(g,1.)),0.,1.);}', { tAO: { value: null }, tBloom: { value: null }, uPx: { value: new T.Vector2() }, uSunS: { value: new T.Vector3() }, uT: U.uT });
    var mGrade = pass(['uniform sampler2D tA,tBloom,tMix;uniform float uT,uAsp,uExp,uK,uAO,uDread,uSharp,uN;uniform vec2 uIn;varying vec2 vUv;' + HASH,
      'vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}',
      'vec3 cp(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 sg(vec3 c){return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}',
      // drawn smaller than the canvas (sharp screens): enlarged with a filter that keeps edges, or the signs go soft
      'vec3 big(vec2 u){vec2 s=u*uIn,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w3=f*f*(-.5+.5*f),w2=1.-w0-w1-w3,w=w1+w2,m=(c+w2/w)/uIn,a=(c-1.)/uIn,b=(c+2.)/uIn;vec4 t=vec4(cp(texture2D(tA,m).rgb),1.)*w.x*w.y;t+=vec4(cp(texture2D(tA,vec2(m.x,a.y)).rgb),1.)*w.x*w0.y+vec4(cp(texture2D(tA,vec2(a.x,m.y)).rgb),1.)*w0.x*w.y+vec4(cp(texture2D(tA,vec2(b.x,m.y)).rgb),1.)*w3.x*w.y+vec4(cp(texture2D(tA,vec2(m.x,b.y)).rgb),1.)*w.x*w3.y;vec3 r=clamp(t.rgb/t.a,0.,.992);return r/(1.-max(r.r,max(r.g,r.b)));}',
      'void main(){vec2 u=vUv,d=u-.5;vec3 c0=uSharp>.5?big(u):texture2D(tA,u).rgb,c=c0;vec4 mx=texture2D(tMix,u);float lum=dot(c,vec3(.25,.6,.15)),ao=mix(1.,mx.r,uAO);c*=mix(vec3(ao*.90,ao*.93,ao),vec3(1.),max(.08,smoothstep(.9,2.4,lum)));',
      ' vec3 b=texture2D(tBloom,u).rgb;c=mix(c,b,.12)+b*.06+mx.g*mx.g*vec3(1.,.46,.42);',
      ' c*=uExp;float v=dot(d*vec2(uAsp*.62,1.),d*vec2(uAsp*.62,1.));c*=1.-(.62+.25*uDread)*v;c=aces(c*1.32);c=pow(c,vec3(1.13));',
      ' float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05);c=mix(c+vec3(.004,.004,.014)*(1.-l)*(1.-uDread),c*vec3(1.02,1.,.965),smoothstep(0.,.8,l));c=mix(c,vec3(l*1.12,l*.34,l*.30)+c*vec3(.25,.12,.10),uDread*uDread*.42);c=mix(c,c*vec3(1.02,.97,1.05)+vec3(.010,.004,.022)*(1.-l)*(1.-l),uN);c=clamp(c,0.,1.);',
      ' c=sg(c);c+=(h(gl_FragCoord.xy+fract(uT*7.)*311.)-.5)*(.024-.014*l);gl_FragColor=vec4(mix(sg(clamp(c0,0.,1.)),c,uK),1.);}'].join('\n'),
      { tA: { value: null }, tBloom: { value: null }, tMix: { value: null }, uT: U.uT, uAsp: { value: 1.77 }, uExp: { value: qs('nyexp', 1.14) }, uK: U.uK, uAO: { value: 1 }, uDread: { value: 0 }, uSharp: { value: 0 }, uIn: uRes, uN: U.uN });

    /* ------------------------------------------------------------ targets */
    function mk(w, h, o) { var r = new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: HALF, depthBuffer: false, minFilter: LIN, magFilter: LIN, generateMipmaps: false }, o || {})); if (!o || !o.type) { r.texture.format = 'RGB'; r.texture.internalFormat = 'R11F_G11F_B10F'; } return r; }
    function drop(o) { Object.keys(o).forEach(function (k) { [].concat(o[k]).forEach(function (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); }); }); }
    var DB = new T.Vector2(), mir = null, mirCam = new T.PerspectiveCamera(), cube = null, noise = null, cubeAt = -9;
    // a sharp screen's canvas has more pixels than the picture: the last pass fills them all, smoothed four times over by the page's own anti-aliasing, and that costs more than it shows
    var ratio = 0, theirs = 0, MAXPX = 1.15e6, looks = null, SZ = new T.Vector2();
    function thin() { var r = R.getPixelRatio(), y = R.domElement.style; if (looks === null) { looks = y.imageRendering; y.imageRendering = 'auto'; }  /* the old town's canvas is enlarged in blocks, on purpose */ if (r === ratio) return; theirs = r; R.getSize(SZ); ratio = Math.min(r, Math.sqrt(MAXPX / Math.max(1, SZ.x * SZ.y))); if (ratio !== r) { R.setPixelRatio(ratio); ratio = R.getPixelRatio(); } }
    function thick() { if (looks !== null) R.domElement.style.imageRendering = looks; looks = null; if (theirs && R.getPixelRatio() === ratio && theirs !== ratio) R.setPixelRatio(theirs); ratio = theirs = 0; }
    mirCam.layers.set(MIR); mirCam.matrixAutoUpdate = true;
    function size() {
      R.getDrawingBufferSize(DB); var L = LV[Q], k = Math.min(1, Math.sqrt(L.px / (DB.x * DB.y))) * gov.s, w = Math.max(2, Math.round(DB.x * k / 2) * 2), h = Math.max(2, Math.round(DB.y * k / 2) * 2); if (k === 1) { w = DB.x; h = DB.y; }
      if (w === W && h === H && DB.x === OW && DB.y === OH && rt.main && rt.main.samples === L.aa) return; drop(rt); rt = {}; W = w; H = h; OW = DB.x; OH = DB.y; uRes.value.set(W, H);
      rt.main = mk(W, H, { depthBuffer: true, samples: L.aa }); rt.main.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); rt.ao = mk(W / 2, H / 2, { type: T.UnsignedByteType }); rt.mix = mk(W / 2, H / 2, { type: T.UnsignedByteType }); mMix.uniforms.uPx.value.set(2 / W, 2 / H);
      rt.down = []; rt.up = []; for (var i = 0; i < 6; i++) { rt.down.push(mk(W >> (i + 1), H >> (i + 1))); if (i < 5) rt.up.push(mk(W >> (i + 1), H >> (i + 1))); }
      if (mir) mir.dispose(); mir = mk(Math.min(700, W * L.mir), Math.min(400, H * L.mir), { depthBuffer: true, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }); U.uMir.value = mir.texture; U.uMirK.value = 0;
      mGrade.uniforms.uSharp.value = W < OW ? 1 : 0; mGrade.uniforms.uAsp.value = W / H;
    }
    function bakes() {
      if (!noise) { noise = new T.WebGLRenderTarget(512, 512, { depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: LIN, generateMipmaps: true, wrapS: REP, wrapT: REP, anisotropy: 4 }); U.uNz.value = noise.texture; }
      full(mNoise, noise); R.setRenderTarget(null);
      if (!cube) { cube = new T.WebGLCubeRenderTarget(64, { type: HALF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); U.uSkyC.value = cube.texture; }
    }
    // the sky as the town sees it, small and soft: the haze and every edge take their colour from it, whoever drew it
    var cubeCam = null; function skyCube(S, cam) { if (!cubeCam) { cubeCam = new T.CubeCamera(.5, 900, cube); cubeCam.children.forEach(function (c) { c.layers.set(SKY); }); } cam.getWorldPosition(cubeCam.position); cubeCam.updateMatrixWorld(true); cubeCam.update(R, S); cubeAt = dread; }

    /* ------------------------------------------------------------ what is worth reflecting */
    var thr = .035, SPH = new T.Sphere(), manRoot = new Set();
    function pickMirror(cam) {
      cam.getWorldPosition(V); var i, o, g, d, r, yes, u; manRoot.clear(); men.forEach(function (m) { if (m.visible && m.getWorldPosition(V2).distanceTo(V) < 26) manRoot.add(m); });
      for (i = 0; i < list.length; i++) {
        o = list[i]; u = o.userData; g = o.geometry; if (!Array.isArray(o.material) && !seenM.has(o.material)) { d = P.length; add(o.material, { wet: 0, glow: u.nyGlow, gloss: u.nyGloss }); if (P.length > d) put(P[d], patched); stats.late = (stats.late || 0) + 1; }      // somebody has given it a new material since
        if (u.nyMirror === false || u.nyShade || o.material.colorWrite === false) { o.layers.disable(MIR); continue; } if (o.isPoints || o.isLine) { o.layers.enable(MIR); continue; }
        if (!g.boundingSphere) g.computeBoundingSphere(); SPH.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); r = SPH.radius; d = Math.max(1, SPH.center.distanceTo(V) - r);
        if (o.isInstancedMesh || u.nyBig) yes = true; else if (SPH.center.y < .12 && r > 1.4 && !u.nyGlow) yes = false; else yes = r / d > thr || (u.nyGlow && r / d > thr * .3); if (!yes && r < 1.2 && d < 27) { var p = o.parent; if (p && manRoot.has(p)) yes = o.castShadow || r > .3; }
        if (yes) o.layers.enable(MIR); else o.layers.disable(MIR);
      }
    }
    var P0 = new T.Vector3(), T0 = new T.Vector3(), R0 = new T.Matrix4(), plane = new T.Plane(), cq = new T.Vector4(), cc = new T.Vector4();
    function mirror(S, cam) {                                                 // the camera reflected in y = 0, clipped just above the ground
      cam.updateWorldMatrix(true, false); P0.setFromMatrixPosition(cam.matrixWorld); R0.extractRotation(cam.matrixWorld); T0.set(0, 0, -1).applyMatrix4(R0).add(P0); mirCam.position.set(P0.x, -P0.y, P0.z); mirCam.up.set(0, 1, 0).applyMatrix4(R0); mirCam.up.y *= -1; mirCam.up.negate(); mirCam.up.set(0, 1, 0).applyMatrix4(R0).reflect(V.set(0, 1, 0)); mirCam.lookAt(T0.x, -T0.y, T0.z); mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateMatrixWorld(); mirCam.projectionMatrix.copy(cam.projectionMatrix);
      U.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
      plane.setFromNormalAndCoplanarPoint(V.set(0, 1, 0), V2.set(0, .05, 0)).applyMatrix4(mirCam.matrixWorldInverse); cc.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); var m = mirCam.projectionMatrix.elements; cq.x = (Math.sign(cc.x) + m[8]) / m[0]; cq.y = (Math.sign(cc.y) + m[9]) / m[5]; cq.z = -1; cq.w = (1 + m[10]) / m[14]; cc.multiplyScalar(2 / cc.dot(cq)); m[2] = cc.x; m[6] = cc.y; m[10] = cc.z + 1 - .003; m[14] = cc.w; mirCam.projectionMatrixInverse.copy(mirCam.projectionMatrix).invert();
      var c0 = R.info.render.calls; R.setRenderTarget(mir); R.render(S, mirCam); stats.mirror = R.info.render.calls - c0; if (stats.mirror > 170) thr = Math.min(.2, thr * 1.12); else if (stats.mirror < 110) thr = Math.max(.02, thr * .94); U.uMirK.value = 1;
    }

    /* ------------------------------------------------------------ getting ready behind the title: read the town, then have the new shaders made without waiting for them (the old set is there already: the town was drawn with it under the title, and goes back to it for the endgame) */
    var made = [], dummy = null, t0 = 0;
    function kick(target) { var o = []; R.setRenderTarget(target); try { R.compile(ctx.scene, ctx.camera); P.forEach(function (e) { var p = R.properties.get(e.m).currentProgram; if (p) o.push(p); }); } finally { R.setRenderTarget(null); } return o; }
    function prepare() {
      if (state !== 'new') return; state = 'making'; t0 = performance.now(); var a = performance.now(); size(); bakes(); read(); stats.read = Math.round(performance.now() - a); a = performance.now(); field(); stats.field = Math.round(performance.now() - a);
      // things that turn up later (what he throws, sparks): their plain shaders, for this kind of target
      dummy = new T.Group(); [new T.MeshLambertMaterial({ emissive: 0x111111 }), new T.MeshBasicMaterial({ transparent: true, fog: false }), new T.MeshBasicMaterial()].forEach(function (m) { dummy.add(new T.Mesh(fsG, keep(m))); });
      a = performance.now(); on(true); made = kick(rt.main); R.setRenderTarget(rt.main); try { R.compile(dummy, ctx.camera, ctx.scene); } catch (e) {} R.setRenderTarget(null); [mNoise, mDown, mUp, mAO, mMix, mGrade].forEach(function (m) { fsM.material = m; R.setRenderTarget(m === mGrade ? null : rt.mix); R.compile(fsS, fsC); var p = R.properties.get(m).currentProgram; if (p) made.push(p); }); R.setRenderTarget(null); on(false); stats.kick = Math.round(performance.now() - a); stats.materials = P.length; stats.programs = new Set(made).size;
    }
    // one frame that nobody sees, of the whole town from above: everything is on the graphics card before he goes in
    function warm() {
      var a = performance.now(), c = new T.PerspectiveCamera(100, 1.6, 1, 600), S = ctx.scene, au = R.shadowMap.autoUpdate; c.position.set(0, 62, 62); c.lookAt(0, 0, 0); c.updateMatrixWorld();
      try { on(true); sunV.set(ctx.sunAt[0], ctx.sunAt[1], ctx.sunAt[2]).normalize(); R.shadowMap.autoUpdate = false; skyCube(S, c); cubeAt = -9; R.shadowMap.needsUpdate = true; R.setRenderTarget(rt.main); R.render(S, c); mAO.uniforms.tDep.value = rt.main.depthTexture; full(mAO, rt.ao); mDown.uniforms.tA.value = rt.main.texture; full(mDown, rt.down[0]); mUp.uniforms.tA.value = mUp.uniforms.tB.value = rt.down[0].texture; full(mUp, rt.up[1]); full(mMix, rt.mix); full(mGrade, null); }
      finally { R.setRenderTarget(null); R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = true; on(false); } stats.warm = Math.round(performance.now() - a);
    }
    function ready() { if (state === 'making' && (made.every(function (p) { return !p.isReady || p.isReady(); }) || performance.now() - t0 > 14000)) { state = 'ready'; made = []; if (!plain) warm(); stats.ready = Math.round(performance.now() - t0); } return state === 'ready' || state === 'on'; }
    var poll = able ? setInterval(function () { try { if (ctx.shown() && state === 'new') prepare(); else if (state !== 'new' && ready()) { clearInterval(poll); poll = 0; } } catch (e) { clearInterval(poll); poll = 0; state = 'failed'; stats.why = String(e.stack || e); try { on(false); R.setRenderTarget(null); } catch (e2) {} } }, 120) : 0;

    /* ------------------------------------------------------------ a frame */
    var stats = {}, sunV = new T.Vector3(), fwK = 0, fwC = new T.Vector3(), fwT = new T.Vector3(), sX = new T.Vector3(), sY = new T.Vector3(), sKeep = new T.Vector3(), tKeep = new T.Vector3(), tq = prof && gl.getExtension('EXT_disjoint_timer_query_webgl2'), qcur = null, qlog = [];
    function mark(n) { if (!tq) return; if (qcur) gl.endQuery(tq.TIME_ELAPSED_EXT); qcur = null; if (n) { qcur = { n: n, q: gl.createQuery() }; gl.beginQuery(tq.TIME_ELAPSED_EXT, qcur.q); qlog.push(qcur); } }
    function times() { var o = {}, k = {}; qlog.forEach(function (e) { if (e !== qcur && gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) { o[e.n] = (o[e.n] || 0) + gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6; k[e.n] = (k[e.n] || 0) + 1; } }); Object.keys(o).forEach(function (n) { o[n] = +(o[n] / k[n]).toFixed(2); }); qlog = []; return o; }
    // the last of the light comes in low and long. Its map covers what is ahead of the camera, and moves by whole texels, or every shadow's edge crawls
    var sunWas = null, HALFMAP = 48;
    function sunSet(yes) { var h = ctx.sun.shadow, c = h.camera; if (yes && !sunWas) { sunWas = [c.left, c.right, c.top, c.bottom, c.near, c.far, h.bias, ctx.sunAt[1]]; c.left = c.bottom = -HALFMAP; c.right = c.top = HALFMAP; c.near = 1; c.far = 260; h.bias = -.0005; ctx.sunAt[1] = 24; } else if (!yes && sunWas) { c.left = sunWas[0]; c.right = sunWas[1]; c.top = sunWas[2]; c.bottom = sunWas[3]; c.near = sunWas[4]; c.far = sunWas[5]; h.bias = sunWas[6]; ctx.sunAt[1] = sunWas[7]; sunWas = null; } c.updateProjectionMatrix(); }
    function snapSun(cam) {
      var s = ctx.sun, L = sunV, c = s.shadow.camera, tx = (c.right - c.left) / s.shadow.mapSize.x, a, b; sX.set(0, 1, 0).cross(L).normalize(); sY.crossVectors(L, sX); sKeep.copy(s.position); tKeep.copy(s.target.position); cam.getWorldPosition(V); cam.getWorldDirection(V2); V2.y = 0; V2.normalize(); s.target.position.set(V.x + V2.x * (HALFMAP - 14), 0, V.z + V2.z * (HALFMAP - 14)); s.position.copy(s.target.position).addScaledVector(L, 130);
      a = s.target.position.dot(sX); b = s.target.position.dot(sY); a = Math.round(a / tx) * tx - a; b = Math.round(b / tx) * tx - b;
      s.position.addScaledVector(sX, a).addScaledVector(sY, b); s.target.position.addScaledVector(sX, a).addScaledVector(sY, b); s.target.updateMatrixWorld();
    }
    function lightUp(dt) {
      var s = ctx.sunAt, f = ctx.parts && ctx.parts.fireworks && ctx.parts.fireworks.light, k, sm = ctx.sun; sunV.set(s[0], s[1], s[2]).normalize(); U.uSun.value.copy(sunV); U.uSunH.value.set(s[0], s[2]).normalize(); U.uSunC.value.set(sm.color.r, sm.color.g, sm.color.b).multiplyScalar(sm.intensity);
      k = f && dread < .8 ? Math.max(0, Math.min(1, +f.k || 0)) : 0; fwT.set(0, 0, 0); if (k) { fwT.set(f.color.r, f.color.g, f.color.b); var m = Math.max(.001, fwT.x, fwT.y, fwT.z); fwT.multiplyScalar(k / m * .2 * (1 - dread) * (1 - .55 * U.uN.value));  /* (the night city is darker: the same light would be a flash) */ if (f.pos) U.uFwP.value.set(f.pos.x, Math.max(18, f.pos.y), f.pos.z); }
      fwC.lerp(fwT, 1 - Math.exp(-dt * (fwT.length() > fwC.length() ? 9 : 2.6))); U.uFwC.value.copy(fwC);                                       // rises in a tenth of a second and dies away: light, not a flash
      var g = ctx.parts && ctx.parts.dress && typeof ctx.parts.dress.glow === 'number' ? ctx.parts.dress.glow : 1 - .65 * dread; U.uFieldK.value = g;
      U.uWarm.value.set(1.36 - .15 * dread, .86 - .2 * dread, .78 - .2 * dread); U.uCool.value.set(.40 + .35 * dread, .70 - .2 * dread, 1.10 - .45 * dread); U.uHaze.value = .0036 + .010 * dread; var N = night(), k = N ? N.k : 0; U.uN.value = k; U.uLn.value = N ? Math.min(N.ln, Q > 1 ? 6 : 3) : 0;
      if (N) { for (var i = 0; i < 6; i++) { U.uLp.value[i].copy(N.lp[i]); U.uLc.value[i].copy(N.lc[i]); } U.uSp.value.copy(N.sp); U.uSt.value.copy(N.st); U.uSc.value.copy(N.sc); U.uWd.value.copy(N.wd); if (k) { U.uWarm.value.lerp(N.warm, k); U.uCool.value.lerp(N.cool, k); U.uHaze.value += (N.haze - U.uHaze.value) * k; U.uSunH.value.lerp(N.glow, k); g = U.uFieldK.value = 1 + (N.field - 1) * k; } } else { U.uSp.value.w = 0; U.uWd.value.w = 0; }
      mGrade.uniforms.uDread.value = dread; mGrade.uniforms.uExp.value = exp0 * (1 + .6 * dread + .7 * dread * dread) * (N ? 1 + (N.exp - 1) * k : 1); U.uLab.value = (1 - .45 * dread) / (1 + .6 * dread + .7 * dread * dread) / exp0 / (N ? 1 + (N.exp - 1) * k : 1);
    }
    function night() { return fight && ctx.parts && ctx.parts.night && ctx.parts.night.pic || null; }
    var fight = false, jump = false, began = 0, plain = 0, last = 0, exp0 = mGrade.uniforms.uExp.value;
    function draw(S, cam) {
      if (state === 'new') { prepare(); return false; } if (!(state === 'on' || (state !== 'refused' && state !== 'failed' && state !== 'over' && ready()))) { plain++; return false; }
      var now = performance.now(), raw = (now - last) / 1000, dt = Math.min(.1, raw) || .016; last = now; time += dt; U.uT.value = time % 4096; frame++;
      if (state === 'ready') { state = 'on'; on(true); sunSet(true); began = plain > 5 ? now : 0; pickMirror(cam); }
      K = began ? Math.min(1, (now - began) / 900) : 1;  /* he was quicker than the shaders: the lights come up instead of jumping on */ U.uK.value = K * K * (3 - 2 * K);
      thin(); size(); lightUp(dt); var L = LV[Q], hemi = ctx.hemi, sun = ctx.sun, hi = hemi.intensity, si = sun.intensity, au = R.shadowMap.autoUpdate, ar = R.info.autoReset, mw = S.matrixWorldAutoUpdate, doMir = wets.length && (frame < 3 || (frame & 1)), i;
      R.info.autoReset = false; R.info.reset(); R.shadowMap.autoUpdate = false; hemi.intensity = hi * (1 - .36 * U.uK.value); sun.intensity = si * (1 + .25 * U.uK.value); snapSun(cam);
      try {
        i = dread + 2.4 * U.uN.value; if (Math.abs(i - cubeAt) > (U.uN.value > 0 && U.uN.value < 1 ? .4 : .03)) { S.updateMatrixWorld(); skyCube(S, cam); cubeAt = i; }
        if (frame % 20 === 0 || jump) { if (fight) look(); pickMirror(cam); } if (jump) { doMir = !!wets.length; R.shadowMap.needsUpdate = true; jump = false; }
        if (doMir) { mark('mirror'); mirror(S, cam); S.matrixWorldAutoUpdate = false; } if (!doMir || frame < 3) R.shadowMap.needsUpdate = true;
        mark('main'); var c0 = R.info.render.calls; R.setRenderTarget(rt.main); R.render(S, cam); stats.main = R.info.render.calls - c0; S.matrixWorldAutoUpdate = mw;
        var e = cam.projectionMatrix.elements, dep = rt.main.depthTexture; uProj.value.set(1 / e[0], 1 / e[5], e[10], e[14]); mAO.uniforms.tDep.value = dep;
        mark('ao'); if (L.ao && K) full(mAO, rt.ao); mGrade.uniforms.uAO.value = L.ao ? 1 : 0;
        mark('bloom'); for (i = 0; i < 6; i++) { mDown.uniforms.tA.value = i ? rt.down[i - 1].texture : rt.main.texture; mDown.uniforms.uFirst.value = i ? 0 : 1; uPx.value.set(1 / (i ? W >> i : W), 1 / (i ? H >> i : H)); full(mDown, rt.down[i]); }
        for (i = 4; i >= 0; i--) { mUp.uniforms.tA.value = i === 4 ? rt.down[5].texture : rt.up[i + 1].texture; mUp.uniforms.tB.value = rt.down[i].texture; uPx.value.set(1 / (W >> (i + 2)), 1 / (H >> (i + 2))); full(mUp, rt.up[i]); }
        // where the sun went down: light spills from there
        T0.set(U.uSunH.value.x, .05, U.uSunH.value.y).multiplyScalar(250).add(P0.setFromMatrixPosition(cam.matrixWorld)).project(cam); var vis = L.rays && T0.z < 1 && Math.abs(T0.x) < 1.5 && Math.abs(T0.y) < 1.5 ? 1 - Math.max(0, Math.max(Math.abs(T0.x), Math.abs(T0.y)) - 1) / .5 : 0; mMix.uniforms.uSunS.value.set(T0.x * .5 + .5, T0.y * .5 + .5, vis * (1 - dread));
        mark('grade'); mMix.uniforms.tAO.value = rt.ao.texture; mMix.uniforms.tBloom.value = rt.up[1].texture; full(mMix, rt.mix); var u = mGrade.uniforms; u.tA.value = rt.main.texture; u.tBloom.value = rt.up[0].texture; u.tMix.value = rt.mix.texture; full(mGrade, null); mark(null);
      } finally { R.setRenderTarget(null); S.matrixWorldAutoUpdate = mw; R.shadowMap.autoUpdate = au; R.info.autoReset = ar; hemi.intensity = hi; sun.intensity = si; sun.position.copy(sKeep); sun.target.position.copy(tKeep); }
      stats.calls = R.info.render.calls; stats.tris = R.info.render.triangles; pace(raw); return true;
    }
    // too slow for this machine at this size: draw a little smaller, and keep it only if that helped (a page held to 30 by its browser, or by the processor, gets its sharpness back).
    // Judged by the middle one of 50 frames, twice running, so one hiccup changes nothing; good times bring the size back, less and less eagerly each time it proves too much
    var gaps = [];
    function pace(dt) {
      if (dt > .25 || frame < 60) return; gaps.push(dt * 1000); if (gaps.length < 50) return; var ms = gaps.sort(function (a, b) { return a - b; })[25], g = gov; gaps = []; stats.ms = +ms.toFixed(1);
      if (g.was) { if (ms > g.was - 1.2) { g.s = Math.min(1, g.s + .1); g.held = 9; } g.was = 0; g.slow = 0; return; }
      if (ms > 21) { g.good = 0; if (g.up) { g.up = false; g.wait = Math.min(40, g.wait * 2); } if (++g.slow >= 2 && g.s > .81 && g.held < 9) { g.was = ms; g.s -= .1; } }
      else { g.slow = 0; if (g.up && ++g.good > 2) g.up = false; if (g.s < .99 && ++g.good >= g.wait) { g.good = 0; g.up = true; g.s = Math.min(1, g.s + .1); } }
    }

    /* ------------------------------------------------------------ the way out */
    function release() { on(false); sunSet(false); thick(); [list, skies, wets, lights].forEach(function (l) { l.forEach(function (o) { o.layers.disable(MIR); o.layers.disable(SKY); }); }); drop(rt); rt = {}; W = 0; if (mir) mir.dispose(); mir = null; if (cube) cube.dispose(); if (noise) noise.dispose(); cube = noise = null; own.forEach(function (o) { if (o.dispose) o.dispose(); }); own = []; if (poll) { clearInterval(poll); poll = 0; } R.shadowMap.needsUpdate = true; }
    function lost() { noise = cube = null; cubeAt = -9; if (state === 'on') bakes(); }
    if (able) R.domElement.addEventListener('webglcontextrestored', lost);

    return {
      steps: [], draw: draw,
      ready: function () { return state !== 'new' && state !== 'making'; },                    // made, or never going to be: nobody need wait any longer
      adopt: adopt, on: function () { return state === 'on'; }, cut: function () { jump = true; }, retake: function () { cubeAt = -9; },
      update: function (st) { dread = Math.max(0, Math.min(1, st.dread || 0)); fight = !!st.fight; if (st.endgame && state !== 'over' && state !== 'refused') { state = 'over'; release(); } },
      quality: function (q) { Q = Math.max(0, Math.min(2, q | 0)); gov.s = 1; gov.was = gov.held = gov.slow = gov.good = 0; gov.wait = 6; gov.up = false; },
      off: function () { if (state !== 'over') { state = 'over'; try { release(); } catch (e) {} } if (able) R.domElement.removeEventListener('webglcontextrestored', lost); },
      info: function () { return Object.assign({ state: state, size: W + 'x' + H + ' of ' + OW + 'x' + OH, quality: Q, scale: gov.s, frame: frame, thr: +thr.toFixed(3), wet: wets.length, list: list.length, later: later.length, lamps: U.uLn.value, night: +U.uN.value.toFixed(2), gpu: tq ? times() : undefined }, stats); },
      _: { U: U, grade: mGrade.uniforms, LV: LV, gov: gov, get rt() { return rt; } }                                             // for tuning
    };
  };
})();
