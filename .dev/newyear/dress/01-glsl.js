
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
