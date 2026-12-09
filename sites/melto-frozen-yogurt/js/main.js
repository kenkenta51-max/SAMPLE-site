/* MELTO — 3色のフローズンヨーグルトを、まぜて溶かす */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FLAVORS = [
    { name: 'キウイ', rgb: [0.059, 0.353, 0.227] },
    { name: 'いちご', rgb: [0.886, 0.220, 0.169] },
    { name: 'マンゴー', rgb: [1.0, 0.824, 0.247] },
  ];

  /* ---------- きょうの配合（日付で変わる） ---------- */
  const PRESETS = [[40, 33, 27], [50, 30, 20], [30, 45, 25], [25, 30, 45], [45, 20, 35], [34, 33, 33], [20, 50, 30]];
  const now = new Date();
  const dayIndex = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const todayMix = PRESETS[dayIndex % PRESETS.length];
  // FVでは日替わりの配合を半分だけ効かせ、どの色も画面の4分の1前後は残す
  const fvMix = todayMix.map(v => v * .5 + 100 / 6);
  $('#today').textContent = `${now.getMonth() + 1}月${now.getDate()}日`;

  /* ---------- ヘッダー・メニュー ---------- */
  const header = $('#header'), menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    document.body.classList.toggle('nav-open', open);
  });
  $$('#gnav a').forEach(a => a.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'メニューを開く');
    document.body.classList.remove('nav-open');
  }));

  /* =========================================================
     FV：WebGL の流体（3色の濃度を移流させる）
     ========================================================= */
  const fv = $('#top'), canvas = $('#fluid'), cupEl = $('#fvCup'), stirZone = $('#stirZone');
  let selected = 0, userPicked = false;
  function setChip(k) {
    selected = k;
    $$('.chip').forEach(c => { const on = +c.dataset.color === k; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
  }
  const fluid = initFluid();

  $$('.chip').forEach(b => b.addEventListener('click', () => {
    userPicked = true; setChip(+b.dataset.color);
    if (fluid) fluid.drop(selected);
  }));
  $('#btnStir').addEventListener('click', () => fluid && fluid.stir());

  function initFluid() {
    let gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
    const isGL2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { fv.classList.add('no-gl'); return null; }

    let halfType, internal, format = gl.RGBA, linear = true;
    if (isGL2) {
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { fv.classList.add('no-gl'); return null; }
      halfType = gl.HALF_FLOAT; internal = gl.RGBA16F;
      linear = !!gl.getExtension('OES_texture_float_linear') || true; // half float の線形補間は WebGL2 の標準
    } else {
      const ext = gl.getExtension('OES_texture_half_float');
      if (!ext) { fv.classList.add('no-gl'); return null; }
      halfType = ext.HALF_FLOAT_OES; internal = gl.RGBA;
      linear = !!gl.getExtension('OES_texture_half_float_linear');
    }

    /* ---- shaders ---- */
    const VS = `precision highp float;attribute vec2 aPos;varying vec2 vUv;varying vec2 vL;varying vec2 vR;varying vec2 vT;varying vec2 vB;uniform vec2 texel;
      void main(){vUv=aPos*.5+.5;vL=vUv-vec2(texel.x,0.);vR=vUv+vec2(texel.x,0.);vT=vUv+vec2(0.,texel.y);vB=vUv-vec2(0.,texel.y);gl_Position=vec4(aPos,0.,1.);}`;
    const HEAD = 'precision highp float;precision highp sampler2D;varying vec2 vUv;varying vec2 vL;varying vec2 vR;varying vec2 vT;varying vec2 vB;';
    const FS = {
      init: `${HEAD}uniform vec3 cut;uniform float aspect;uniform vec2 center;
        float h(float n){return fract(sin(n*127.1)*43758.5453);}
        void main(){float x=vUv.x+.018*sin(vUv.y*9.+1.3)+.01*sin(vUv.y*23.);
          vec3 c=x<cut.x?vec3(1,0,0):(x<cut.y?vec3(0,1,0):vec3(0,0,1));
          float s=0.;for(int i=0;i<5;i++){float p=.08+float(i)*.21+.04*h(float(i));s+=1.-smoothstep(.003,.009,abs(x-p-.012*sin(vUv.y*14.+float(i))));}
          c*=1.-clamp(s,0.,1.)*.92;gl_FragColor=vec4(c,1.);}`,
      splat: `${HEAD}uniform sampler2D uTarget;uniform float aspect;uniform vec3 color;uniform vec2 point;uniform float radius;
        void main(){vec2 p=vUv-point;p.x*=aspect;vec3 s=exp(-dot(p,p)/radius)*color;gl_FragColor=vec4(texture2D(uTarget,vUv).xyz+s,1.);}`,
      splatDye: `${HEAD}uniform sampler2D uTarget;uniform float aspect;uniform vec3 color;uniform vec2 point;uniform float radius;uniform float amount;
        void main(){vec2 p=vUv-point;p.x*=aspect;float q=dot(p,p)/radius;float a=(1.-smoothstep(.55,1.,q))*amount;vec3 d=texture2D(uTarget,vUv).xyz;gl_FragColor=vec4(mix(d,color,clamp(a,0.,1.)),1.);}`,
      advect: `${HEAD}uniform sampler2D uVelocity;uniform sampler2D uSource;uniform vec2 texel;uniform vec2 dyeTexel;uniform float dt;uniform float dissipation;uniform float manual;
        vec4 bil(sampler2D s,vec2 uv,vec2 ts){vec2 st=uv/ts-.5;vec2 i=floor(st);vec2 f=fract(st);
          vec4 a=texture2D(s,(i+vec2(.5,.5))*ts);vec4 b=texture2D(s,(i+vec2(1.5,.5))*ts);vec4 c=texture2D(s,(i+vec2(.5,1.5))*ts);vec4 d=texture2D(s,(i+vec2(1.5,1.5))*ts);
          return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
        void main(){vec2 v=manual>.5?bil(uVelocity,vUv,texel).xy:texture2D(uVelocity,vUv).xy;vec2 c=vUv-dt*v*texel;
          vec4 r=manual>.5?bil(uSource,c,dyeTexel):texture2D(uSource,c);gl_FragColor=r/(1.+dissipation*dt);}`,
      sharpen: `${HEAD}uniform sampler2D uTarget;uniform float k;uniform vec4 bias;uniform float t;uniform float aspect;
        float hs(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
        float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 d=clamp(texture2D(uTarget,vUv).xyz,0.,1.);float cr=max(0.,1.-d.x-d.y-d.z);vec4 v=vec4(d,cr);
          /* まざって色が拮抗したところは、色ごとにずらしたノイズで勝ち負けを決める。どの色にも陣地が残るので、一色に偏らない */
          vec2 q=vec2(vUv.x*aspect,vUv.y)*4.;vec3 nz=vec3(vn(q+vec2(0.,t)),vn(q+vec2(17.3,-t)),vn(q+vec2(-9.1,31.7+t)));
          vec4 p=pow(v,vec4(1.5))*bias*vec4(.6+.8*nz,1.);float sp=p.x+p.y+p.z+p.w+1e-5;vec4 s=p/sp;vec3 o=mix(d,s.xyz,k);
          float sum=o.x+o.y+o.z;if(sum>1.)o/=sum;gl_FragColor=vec4(o,1.);}`,
      /* 集計：画面に描く色（垂れの筋も含む）をそのまま作り、いちばん近い色で数える。ヘッダーの下から垂れの手前までの、見えている範囲だけ */
      stats: `${HEAD}uniform sampler2D uDye;uniform vec2 dyeTexel;uniform float top;uniform float top2;uniform vec3 c0;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;
        vec3 shade(vec2 uv){vec3 d=clamp(texture2D(uDye,uv).xyz,0.,1.);float cr=max(0.,1.-d.x-d.y-d.z);vec4 v=vec4(d,cr);vec4 n=v/(v.x+v.y+v.z+v.w+1e-4);vec4 w=pow(n+1e-4,vec4(4.));w/=w.x+w.y+w.z+w.w;
          vec3 col=w.x*c0+w.y*c1+w.z*c2+w.w*c3;
          float m1=max(max(n.x,n.y),max(n.z,n.w));float m2=n.x+n.y+n.z+n.w-m1-min(min(n.x,n.y),min(n.z,n.w));m2-=(n.x+n.y+n.z+n.w-m1-m2>m2?0.:0.);
          vec4 q=n;float a1=max(max(q.x,q.y),max(q.z,q.w));
          float s2=max(max(q.x<a1?q.x:0.,q.y<a1?q.y:0.),max(q.z<a1?q.z:0.,q.w<a1?q.w:0.));
          float vein=1.-smoothstep(.12,.34,a1-s2);
          return mix(col,c3,vein*.92);}
        float hgt(vec2 uv){vec3 d=clamp(texture2D(uDye,uv).xyz,0.,1.);float cr=max(0.,1.-d.x-d.y-d.z);return max(max(d.x,d.y),max(d.z,cr));}
        void main(){vec2 uv=vec2(vUv.x,mix(top,top2,vUv.y));vec3 c=shade(uv);
          vec2 e=dyeTexel*1.5;float hx=hgt(uv+vec2(e.x,0.))-hgt(uv-vec2(e.x,0.));float hy=hgt(uv+vec2(0.,e.y))-hgt(uv-vec2(0.,e.y));
          vec3 n=normalize(vec3(-hx,-hy,.35));vec3 l=normalize(vec3(-.5,.6,.9));float dif=clamp(dot(n,l),0.,1.);
          float spec=pow(clamp(dot(reflect(-l,n),vec3(0.,0.,1.)),0.,1.),24.);c=c*(.84+.2*dif)+spec*.22;
          float d0=dot(c-c0,c-c0),d1=dot(c-c1,c-c1),d2=dot(c-c2,c-c2),d3=dot(c-c3,c-c3);float m=min(min(d0,d1),min(d2,d3));float ok=step(m,.166);
          gl_FragColor=vec4(step(d0,m)*ok,step(d1,m)*ok,step(d2,m)*ok,1.);}`,
      divergence: `${HEAD}uniform sampler2D uVelocity;
        void main(){float L=texture2D(uVelocity,vL).x;float R=texture2D(uVelocity,vR).x;float T=texture2D(uVelocity,vT).y;float B=texture2D(uVelocity,vB).y;vec2 C=texture2D(uVelocity,vUv).xy;
          if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}`,
      curl: `${HEAD}uniform sampler2D uVelocity;
        void main(){float L=texture2D(uVelocity,vL).y;float R=texture2D(uVelocity,vR).y;float T=texture2D(uVelocity,vT).x;float B=texture2D(uVelocity,vB).x;gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.);}`,
      vorticity: `${HEAD}uniform sampler2D uVelocity;uniform sampler2D uCurl;uniform float curl;uniform float dt;
        uniform vec2 swirlC;uniform float swirl;uniform float aspect;uniform float melt;uniform float time;
        void main(){float L=texture2D(uCurl,vL).x;float R=texture2D(uCurl,vR).x;float T=texture2D(uCurl,vT).x;float B=texture2D(uCurl,vB).x;float C=texture2D(uCurl,vUv).x;
          vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=curl*C;f.y*=-1.;
          vec2 v=texture2D(uVelocity,vUv).xy+f*dt;
          vec2 p=vUv-swirlC;p.x*=aspect;float r=length(p);v+=swirl*dt*vec2(p.y,-p.x)/(r+.08)*exp(-r*r*8.)*130.;
          float col=.55+.45*sin(vUv.x*31.+sin(vUv.x*7.+time*.4)*2.);v.y-=melt*dt*col*(1.-smoothstep(.75,1.,vUv.y))*120.;
          float m=length(v);if(m>220.)v*=220./m;gl_FragColor=vec4(v,0.,1.);}`,
      pressure: `${HEAD}uniform sampler2D uPressure;uniform sampler2D uDivergence;
        void main(){float L=texture2D(uPressure,vL).x;float R=texture2D(uPressure,vR).x;float T=texture2D(uPressure,vT).x;float B=texture2D(uPressure,vB).x;float d=texture2D(uDivergence,vUv).x;gl_FragColor=vec4((L+R+B+T-d)*.25,0.,0.,1.);}`,
      gradient: `${HEAD}uniform sampler2D uPressure;uniform sampler2D uVelocity;
        void main(){float L=texture2D(uPressure,vL).x;float R=texture2D(uPressure,vR).x;float T=texture2D(uPressure,vT).x;float B=texture2D(uPressure,vB).x;vec2 v=texture2D(uVelocity,vUv).xy-vec2(R-L,T-B);gl_FragColor=vec4(v,0.,1.);}`,
      scale: `${HEAD}uniform sampler2D uTarget;uniform float value;void main(){gl_FragColor=value*texture2D(uTarget,vUv);}`,
      display: `${HEAD}uniform sampler2D uDye;uniform vec2 res;uniform vec2 dyeTexel;uniform float fvBottom;uniform float drip;uniform float time;uniform float dpr;uniform float aa;
        uniform vec3 c0;uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;
        float h1(float n){return fract(sin(n*91.7)*45758.5);}
        vec3 shade(vec2 uv){vec3 d=clamp(texture2D(uDye,uv).xyz,0.,1.);float cr=max(0.,1.-d.x-d.y-d.z);vec4 v=vec4(d,cr);vec4 n=v/(v.x+v.y+v.z+v.w+1e-4);vec4 w=pow(n+1e-4,vec4(4.));w/=w.x+w.y+w.z+w.w;
          vec3 col=w.x*c0+w.y*c1+w.z*c2+w.w*c3;
          float m1=max(max(n.x,n.y),max(n.z,n.w));float m2=n.x+n.y+n.z+n.w-m1-min(min(n.x,n.y),min(n.z,n.w));m2-=(n.x+n.y+n.z+n.w-m1-m2>m2?0.:0.);
          vec4 q=n;float a1=max(max(q.x,q.y),max(q.z,q.w));
          float s2=max(max(q.x<a1?q.x:0.,q.y<a1?q.y:0.),max(q.z<a1?q.z:0.,q.w<a1?q.w:0.));
          float vein=1.-smoothstep(.12,.34,a1-s2);
          return mix(col,c3,vein*.92);}
        float hgt(vec2 uv){vec3 d=clamp(texture2D(uDye,uv).xyz,0.,1.);float cr=max(0.,1.-d.x-d.y-d.z);return max(max(d.x,d.y),max(d.z,cr));}
        void main(){vec2 px=vUv*res;
          /* 垂れ：下端のしずく */
          float cell=110.*dpr;float ci=floor(px.x/cell);float best=0.;
          for(int k=-1;k<=1;k++){float i=ci+float(k);float c=(i+.5+(h1(i)-.5)*.5)*cell;float w=cell*(.16+.16*h1(i+3.1));
            float L=(.25+.75*h1(i+7.7))*drip*(.92+.08*sin(time*.9+i));float dx=(px.x-c)/w;
            float prof=dx*dx<1.?L*pow(1.-dx*dx,.42)+w*.35*sqrt(1.-dx*dx):0.;
            float neck=w*1.4;float dn=(px.x-c)/neck;prof=max(prof,dn*dn<1.?w*.5*(1.-dn*dn)*(1.-dn*dn):0.);best=max(best,prof);}
          float base=fvBottom*res.y+ 6.*dpr*sin(px.x/(40.*dpr));float edge=base-best;
          float a=smoothstep(edge-1.2*dpr,edge+1.2*dpr,px.y);
          if(a<=0.){gl_FragColor=vec4(0.);return;}
          /* 低解像度のときは、色の境目を4点で平均して階段状のギザギザを消す */
          vec3 col;if(aa>0.){vec2 o=dyeTexel*aa;col=.25*(shade(vUv+vec2(o.x*.4,o.y))+shade(vUv+vec2(-o.x,o.y*.4))+shade(vUv-vec2(o.x*.4,o.y))+shade(vUv+vec2(o.x,-o.y*.4)));}else col=shade(vUv);
          vec2 e=dyeTexel*1.5;float hx=hgt(vUv+vec2(e.x,0.))-hgt(vUv-vec2(e.x,0.));float hy=hgt(vUv+vec2(0.,e.y))-hgt(vUv-vec2(0.,e.y));
          vec3 n=normalize(vec3(-hx,-hy,.35));vec3 l=normalize(vec3(-.5,.6,.9));float dif=clamp(dot(n,l),0.,1.);
          float spec=pow(clamp(dot(reflect(-l,n),vec3(0.,0.,1.)),0.,1.),24.);
          col=col*(.84+.2*dif)+spec*.22;
          /* しずくの縁の立体感 */
          float dist=(px.y-edge)/dpr;float rim=1.-smoothstep(0.,14.,dist);col=mix(col,col*.78,rim*.55*step(px.y,base+2.*dpr));
          float hi=smoothstep(4.,9.,dist)*(1.-smoothstep(9.,16.,dist))*step(px.y,base);col+=hi*.16;
          gl_FragColor=vec4(col*a,a);}`,
    };

    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    const vs = compile(gl.VERTEX_SHADER, VS);
    const P = {};
    for (const k in FS) {
      const fs = compile(gl.FRAGMENT_SHADER, FS[k]);
      if (!vs || !fs) { fv.classList.add('no-gl'); return null; }
      const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { fv.classList.add('no-gl'); return null; }
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      P[k] = { p, u };
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);

    function fbo(w, h, filter) {
      gl.activeTexture(gl.TEXTURE0);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, halfType, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb, w, h, tx: 1 / w, ty: 1 / h, attach(id) { gl.activeTexture(gl.TEXTURE0 + id); gl.bindTexture(gl.TEXTURE_2D, tex); return id; } };
    }
    function dfbo(w, h, f) { let a = fbo(w, h, f), b = fbo(w, h, f); return { w, h, tx: 1 / w, ty: 1 / h, get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; } }; }
    function blit(target) {
      if (target) { gl.viewport(0, 0, target.w, target.h); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); }
      else { gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
    function use(k) { gl.useProgram(P[k].p); return P[k].u; }

    const SN = 32, statBuf = new Uint8Array(SN * SN * 4);
    const PAL = FLAVORS.map(f => f.rgb.map(v => v * 255));

    let W = 0, H = 0, FVH = 0, DRIP = 0, dpr = 1, vel, dye, divg, curlT, pres, aspect = 1, lowQ = false;
    const mobile = () => innerWidth < 760;

    function resize(keep) {
      const r = fv.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      dpr = lowQ ? .75 : Math.min(window.devicePixelRatio || 1, mobile() ? 1.5 : 1.75);
      FVH = r.height; DRIP = mobile() ? 120 : 190;
      W = r.width; H = FVH + DRIP;
      canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      aspect = W / H;
      if (keep && vel) return;
      const simRes = lowQ ? 72 : mobile() ? 96 : 128, dyeRes = lowQ ? 360 : mobile() ? 420 : 720;
      const sw = Math.round(aspect >= 1 ? simRes * aspect : simRes), sh = Math.round(aspect >= 1 ? simRes : simRes / aspect);
      const dw = Math.round(aspect >= 1 ? dyeRes * aspect : dyeRes), dh = Math.round(aspect >= 1 ? dyeRes : dyeRes / aspect);
      const f = linear ? gl.LINEAR : gl.NEAREST;
      vel = dfbo(sw, sh, f); dye = dfbo(Math.min(dw, 2048), Math.min(dh, 2048), f);
      divg = fbo(sw, sh, gl.NEAREST); curlT = fbo(sw, sh, gl.NEAREST); pres = dfbo(sw, sh, gl.NEAREST);
      // 初期化：日付の配合で3本の帯
      let u = use('init');
      gl.uniform3f(u.cut, fvMix[0] / 100, (fvMix[0] + fvMix[1]) / 100, 1); gl.uniform1f(u.aspect, aspect); gl.uniform2f(u.center, swirlC[0], swirlC[1]);
      blit(dye.write); dye.swap();
    }

    function splatVel(x, y, dx, dy, r) {
      let u = use('splat');
      gl.uniform2f(u.texel, vel.tx, vel.ty);
      gl.uniform1i(u.uTarget, vel.read.attach(0)); gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, dx, dy, 0); gl.uniform1f(u.radius, r);
      blit(vel.write); vel.swap();
    }
    function splatDye(x, y, k, r, amt) {
      const u = use('splatDye');
      gl.uniform2f(u.texel, dye.tx, dye.ty);
      gl.uniform1i(u.uTarget, dye.read.attach(0)); gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0);
      gl.uniform1f(u.radius, r); gl.uniform1f(u.amount, amt);
      blit(dye.write); dye.swap();
    }

    let swirlAmt = 0, swirlC = [0.5, 0.55], melt = 0, meltT = 0, time = 0;

    function step(dt) {
      gl.disable(gl.BLEND);
      let u = use('curl'); gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform1i(u.uVelocity, vel.read.attach(0)); blit(curlT);
      u = use('vorticity'); gl.uniform2f(u.texel, vel.tx, vel.ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0)); gl.uniform1i(u.uCurl, curlT.attach(1));
      gl.uniform1f(u.curl, 3.5); gl.uniform1f(u.dt, dt); gl.uniform2f(u.swirlC, swirlC[0], swirlC[1]);
      gl.uniform1f(u.swirl, swirlAmt * (aspect < 1 ? .45 : 1)); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.melt, melt); gl.uniform1f(u.time, time);
      blit(vel.write); vel.swap();
      u = use('divergence'); gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform1i(u.uVelocity, vel.read.attach(0)); blit(divg);
      u = use('scale'); gl.uniform2f(u.texel, pres.tx, pres.ty); gl.uniform1i(u.uTarget, pres.read.attach(0)); gl.uniform1f(u.value, .8); blit(pres.write); pres.swap();
      u = use('pressure'); gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform1i(u.uDivergence, divg.attach(0));
      for (let i = 0; i < 40; i++) { gl.uniform1i(u.uPressure, pres.read.attach(1)); blit(pres.write); pres.swap(); }
      u = use('gradient'); gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform1i(u.uPressure, pres.read.attach(0)); gl.uniform1i(u.uVelocity, vel.read.attach(1)); blit(vel.write); vel.swap();
      u = use('advect'); gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform2f(u.dyeTexel, vel.tx, vel.ty); gl.uniform1f(u.manual, linear ? 0 : 1);
      gl.uniform1i(u.uVelocity, vel.read.attach(0)); gl.uniform1i(u.uSource, vel.read.attach(0)); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, .35);
      blit(vel.write); vel.swap();
      gl.uniform2f(u.texel, vel.tx, vel.ty); gl.uniform2f(u.dyeTexel, dye.tx, dye.ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0)); gl.uniform1i(u.uSource, dye.read.attach(1)); gl.uniform1f(u.dissipation, 0);
      blit(dye.write); dye.swap();
      u = use('sharpen'); gl.uniform2f(u.texel, dye.tx, dye.ty); gl.uniform1i(u.uTarget, dye.read.attach(0)); gl.uniform1f(u.k, .1); gl.uniform1f(u.t, time * .04); gl.uniform1f(u.aspect, aspect); gl.uniform4f(u.bias, bias[0], bias[1], bias[2], 1); blit(dye.write); dye.swap();
    }

    let dripAmt = 0;
    function displayUniforms() {
      const u = use('display');
      gl.uniform2f(u.texel, dye.tx, dye.ty); gl.uniform2f(u.dyeTexel, dye.tx, dye.ty);
      gl.uniform1i(u.uDye, dye.read.attach(0));
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.fvBottom, DRIP / H); gl.uniform1f(u.drip, dripAmt * DRIP * dpr * .92);
      gl.uniform1f(u.time, time); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.aa, lowQ || mobile() ? .7 : .45);
      gl.uniform3f(u.c0, ...FLAVORS[0].rgb); gl.uniform3f(u.c1, ...FLAVORS[1].rgb); gl.uniform3f(u.c2, ...FLAVORS[2].rgb); gl.uniform3f(u.c3, 1, .984, .91);
    }
    function render() { displayUniforms(); blit(null); }

    /* ---- 画面に見えている色の割合 ---- */
    const nums = $$('.mixcard-rows .num'), bars = $$('.mixcard-rows .bar i'), word = $('#mixWord');
    const fv0 = fvMix.map(v => Math.round(v)); fv0[1] = 100 - fv0[0] - fv0[2];
    let shown = fv0.slice(), current = fv0.slice();
    // 小さなFBOで色ごとの面積を集計（1秒ごと）
    const statTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, statTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SN, SN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const statFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, statFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, statTex, 0);
    const stat = { fb: statFb, w: SN, h: SN };
    // カードの数字用：画面に出している絵そのもの（表示シェーダー）を、見えている範囲だけ 40×32 に描いて数える
    const DSW = 40, DSH = 32, dsBuf = new Uint8Array(DSW * DSH * 4);
    const dsTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dsTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, DSW, DSH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const dsFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, dsFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dsTex, 0);
    function drawShown() {
      displayUniforms();
      const lo = DRIP / H, hi = visTop(), hh = DSH / Math.max(hi - lo, .05);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dsFb); gl.viewport(0, Math.round(-lo * hh), DSW, Math.round(hh));
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
    // 集計は小さなFBO（24×24）に描き、3フレーム後に読む。描画が流れきってから読むので GPU を待たせにくい
    let statPending = 0, lowFps = false;
    // 見えている範囲の上端（ヘッダーの下）。キャンバス座標（下が0）で返す
    function visTop() { const hb = header.getBoundingClientRect().bottom; return clamp(1 - hb / H, DRIP / H + .1, 1); }
    function drawStats() {
      const u = use('stats'); gl.uniform2f(u.texel, 1 / SN, 1 / SN);
      gl.uniform1i(u.uDye, dye.read.attach(0)); gl.uniform1f(u.top, DRIP / H); gl.uniform1f(u.top2, visTop()); gl.uniform2f(u.dyeTexel, dye.tx, dye.ty);
      gl.uniform3f(u.c0, ...FLAVORS[0].rgb); gl.uniform3f(u.c1, ...FLAVORS[1].rgb); gl.uniform3f(u.c2, ...FLAVORS[2].rgb); gl.uniform3f(u.c3, 1, .984, .91);
      blit(stat);
      drawShown();
    }
    // まぜている間とまぜた直後の数秒は「忙しい」：集計を細かくし、カードの数字も速く追わせる
    // 「ぐるっとまぜる」は渦が収まるまで約3秒＋1.5秒、指やマウスでなぞったあとは1.5秒
    function busy() { return pointer.down || time - stirAt < 4.5 || time - lastInput < 1.5; }
    function pollStats() {
      if (!statPending || ++statPending < (lowFps || busy() ? 2 : 4)) return;
      statPending = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, stat.fb);
      gl.readPixels(0, 0, SN, SN, gl.RGBA, gl.UNSIGNED_BYTE, statBuf);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dsFb);
      gl.readPixels(0, 0, DSW, DSH, gl.RGBA, gl.UNSIGNED_BYTE, dsBuf);
      tally(); rebalance();
    }
    function readStats(sync) {
      drawStats();
      statPending = 1;
      if (sync) { statPending = 4; const lf = lowFps; lowFps = false; pollStats(); lowFps = lf; }
    }
    // 目標の比率（はじめは日付の配合）。なぞった色は少しずつ目標に取り込むが、どの色も15%は残す
    let target = fvMix.slice(), bias = [1, 1, 1], touched = 0, stirAt = -9;
    function rebalance() {
      if (touched > 0) {
        target = target.map((t, i) => t + (current[i] - t) * .25);
        target = target.map(t => Math.max(24, t)); const ts = target.reduce((a, b) => a + b, 0); target = target.map(t => t / ts * 100);
        touched--;
      }
      // 比例で効かせる：毎回「目標÷いま」から決め直す（積み上げないので行き過ぎて振れない）。
      // 「ぐるっとまぜる」の直後3秒は、強めに戻す
      const boost = time - stirAt < 5, g = boost ? 2.4 : 1.6, lo = boost ? .45 : .6, hi = boost ? 3 : 2.3;
      bias = target.map((t, i) => Math.min(hi, Math.max(lo, Math.pow(t / Math.max(current[i], 1), g))));
    }
    function tally() {
      // 画面の各点を、3色のうちいちばん近い色に振り分ける（どれからも遠い点＝クリームの筋は数えない）
      const s = [0, 0, 0];
      for (let i = 0; i < dsBuf.length; i += 4) {
        if (dsBuf[i + 3] < 128) continue;
        let bi = 0, bd = 1e9;
        for (let k = 0; k < 3; k++) { const c = PAL[k], e = (dsBuf[i] - c[0]) ** 2 + (dsBuf[i + 1] - c[1]) ** 2 + (dsBuf[i + 2] - c[2]) ** 2; if (e < bd) { bd = e; bi = k; } }
        if (bd < 10800) s[bi]++;
      }
      const tot = s[0] + s[1] + s[2]; if (!tot) return;
      const raw = s.map(v => v / tot * 100), fl = raw.map(Math.floor);
      let rest = 100 - fl.reduce((a, b) => a + b, 0);
      raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { fl[i]++; rest--; } });
      current = fl;
    }
    function updateCard(raw = 1) {
      const k = 1 - Math.exp(-raw * (busy() || lowFps ? 22 : 14));
      shown = shown.map((v, i) => v + (current[i] - v) * k);
      const r = shown.map(Math.round); const d = 100 - r.reduce((a, b) => a + b, 0); r[r.indexOf(Math.max(...r))] += d;
      // 表示の下限：丸めたあとで各色19%以上に。足りない分はいちばん多い色から借りる
      for (let i = 0; i < 3; i++) if (r[i] < 19) { const m = r.indexOf(Math.max(...r)); r[m] -= 19 - r[i]; r[i] = 19; }
      r.forEach((v, i) => { nums[i].textContent = v; bars[i].style.transform = `scaleX(${v / 100})`; });
      word.textContent = describe(current.map(v => v / 10));
    }

    /* ---- 入力 ---- */
    const pointer = { down: false, x: 0, y: 0, px: 0, py: 0, moved: 0, id: null };
    let lastInput = 0;
    function toUv(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }
    function blocked(t) { return t.closest('.mixcard, .header, a, button'); }
    fv.addEventListener('pointerdown', e => {
      if (blocked(e.target)) return;
      const [x, y] = toUv(e); Object.assign(pointer, { down: true, x, y, px: x, py: y, moved: 0, id: e.pointerId });
      lastInput = time; hideHint();
      // 色を選んでいなければ、いま少ない色で描く
      if (!userPicked) setChip(current.indexOf(Math.min(...current)));
    });
    addEventListener('pointermove', e => {
      const [x, y] = toUv(e);
      if (pointer.down && e.pointerId === pointer.id) {
        const dx = x - pointer.x, dy = y - pointer.y;
        pointer.moved += Math.hypot(dx * aspect, dy);
        const r = mobile() ? .0016 : .0011;
        const f = Math.min(1, .03 / (Math.hypot(dx, dy) + 1e-6)); splatVel(x, y, dx * 3400 * f, dy * 3400 * f, r * 1.8);
        if (pointer.moved > .02) splatDye(x, y, selected, r * 1.5, current[selected] > 54 ? .12 : current[selected] > 48 ? .35 : .85);
        pointer.x = x; pointer.y = y; lastInput = time; touched = 3;
      } else if (e.pointerType === 'mouse' && e.target.closest('.fv') && !blocked(e.target) && y > DRIP / H) {
        // ホバーだけでも、わずかに揺れる
        const dx = x - pointer.hx, dy = y - pointer.hy;
        if (pointer.hx !== undefined && Math.abs(dx) + Math.abs(dy) < .1) splatVel(x, y, dx * 900, dy * 900, .0009);
        pointer.hx = x; pointer.hy = y;
      }
    }, { passive: true });
    const up = () => {
      if (pointer.down && pointer.moved < .015) drop(selected, pointer.x, pointer.y);
      pointer.down = false;
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', () => { pointer.down = false; });

    function drop(k, x, y) {
      if (x === undefined) { x = .3 + Math.random() * .4; y = DRIP / H + (.25 + Math.random() * .5) * (1 - DRIP / H); }
      splatDye(x, y, k, mobile() ? .004 : .0028, 1);
      splatDye(x, y, k, mobile() ? .008 : .0055, .6);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; splatVel(x + Math.cos(a) * .015, y + Math.sin(a) * .015 * aspect, Math.cos(a) * 260, Math.sin(a) * 260, .0012); }
      lastInput = time; hideHint();
      if (reduce) staticFrame();
    }
    function stir() { target = fvMix.slice(); touched = 0; stirAt = time; swirlT = 0; swirlPeak = 1.2; lastInput = time; hideHint(); refill(false); refillAt = 1.6; if (reduce) { while (blobQ.length) blob(...blobQ.shift()); for (let i = 0; i < 90; i++) { swirlAmt = .9; time += 1 / 60; step(1 / 60); } swirlAmt = 0; staticFrame(); } }
    /* 少ない色を、ひとすくいずつ足す。「ぐるっとまぜる」では3分の1に近づくまで、ふだんは18%を割りそうな色だけ */
    let refillAt = -1, lastRescue = -9;
    // 多すぎる色が見えているマス（集計の格子）を選んで、そこへ足す
    function blob(k, r, over) {
      const lo = DRIP / H, hi = visTop();
      let x = .07 + Math.random() * .86, y = lo + .06 + Math.random() * Math.max(.05, hi - lo - .12);
      if (over >= 0) {
        const cells = [];
        for (let j = 1; j < SN - 1; j++) for (let i = 1; i < SN - 1; i++) if (statBuf[(j * SN + i) * 4 + over] > 128) cells.push([i, j]);
        if (cells.length) { const [i, j] = cells[Math.floor(Math.random() * cells.length)]; x = (i + .5) / SN; y = lo + (j + .5) / SN * (hi - lo); }
      }
      splatDye(x, y, k, r, 1);
      splatVel(x, y, (Math.random() - .5) * 300, (Math.random() - .5) * 300, r * .6);
    }
    function refill(sync) {
      if (sync) { readStats(true); }
      // 小さめのしずくを数多く（1つで画面の割合が大きく跳ねないように）
      const r = .0225 * Math.min(aspect, 1.6) * .55, over = current.indexOf(Math.max(...current));
      current.forEach((c, k) => {
        const def = 100 / 3 - c; if (def < 4) return;
        const n = Math.min(16, Math.ceil(def / 1.6));
        for (let i = 0; i < n; i++) blobQ.push([k, r, current[over] > 38 ? over : -1]);
      });
    }
    // 足す色は一度に落とさず、1コマ1〜2個ずつ（画面の割合が急に跳ねないように）
    const blobQ = [];
    function drainBlobs() { for (let i = 0; i < (lowFps ? 2 : 1) && blobQ.length; i++) blob(...blobQ.shift()); }
    function rescue() {
      // 小さなしずくを細かい間隔で（1回で割合が跳ねないように）
      const m = Math.min(...current); if (m >= 23 || time - lastRescue < (m < 20 ? .16 : .28)) return;
      lastRescue = time; blob(current.indexOf(m), .0225 * Math.min(aspect, 1.6) * .42, current.indexOf(Math.max(...current)));
    }
    const hint = $('#fvHint');
    function hideHint() { hint.classList.add('is-used'); }

    /* ---- ループ ---- */
    let ambientN = 0, frames = 0, slow = 0, swirlT = 0, swirlPeak = 1.5, last = performance.now(), running = false, visible = true, raf = 0, statClock = -.1, ambient = 0, scrollP = 0;
    function updateSwirlCenter() {
      const cr = cupEl.getBoundingClientRect(), r = canvas.getBoundingClientRect();
      swirlC = [(cr.left + cr.width / 2 - r.left) / r.width, 1 - (cr.top + cr.height * .45 - r.top) / r.height];
    }
    function frame(nowT) {
      raf = 0;
      pollStats();
      const raw = (nowT - last) / 1000; last = nowT;
      // 1回の計算は1/60秒まで。遅い端末では2回に分ける（大きな刻みは色の面積が崩れる）
      const subs = raw > 1 / 40 ? 2 : 1, dt = Math.min(raw / subs, 1 / 60); time += dt * subs;
      // 遅い端末では解像度を落として作り直す（開幕のうちに一度だけ）
      frames++; if (frames > 3 && frames < 12) slow += raw > .055 ? 1 : 0;
      if (frames === 12 && slow >= 6 && !lowQ) { lowQ = true; updateSwirlCenter(); resize(false); swirlT = 0; }
      // 開幕：帯がねじれて渦になる（約2秒）
      // 渦の進み具合は実時間で数える（遅い端末で渦がいつまでも続き、色の割合が揺れ続けないように）
      swirlT += Math.max(dt * subs, Math.min(raw, .1));
      swirlAmt = swirlPeak * Math.max(0, Math.sin(Math.min(swirlT / 1.8, 1) * Math.PI));
      // 何もしていないときは、ゆっくり自動でかきまぜる
      if (time - lastInput > 5 && swirlT > 2.2) {
        ambient += dt;
        if (ambient > 1.6) {
          ambient = 0;
          const x = .1 + Math.random() * .8, y = DRIP / H + Math.random() * (1 - DRIP / H), a = Math.random() * Math.PI * 2;
          splatVel(x, y, Math.cos(a) * 340, Math.sin(a) * 340, .006);
          // 混ざりすぎて白っぽくなったら、少ない色をひとすくい足す
          if (++ambientN % 3 === 0) { const k = current.indexOf(Math.min(...current)); splatDye(x, y, k, mobile() ? .006 : .004, .9); }
        }
      }
      // 足し直しは、まぜてから実時間で約1.6秒後（渦と同じ時計）
      if (refillAt > 0 && swirlT > refillAt) { refillAt = -1; refill(false); }
      drainBlobs();
      if (swirlT > 2.2 || pointer.down) rescue();
      melt = scrollP * 1.2 + .015;
      dripAmt += ((.3 + scrollP * .7) - dripAmt) * .06;
      for (let i = 0; i < subs; i++) step(dt);
      render();
      // 集計の間隔：遅い端末は毎コマ、ふつうはまぜている間0.12秒・放置中0.2秒（実時間）
      statClock += Math.min(raw, .25);
      lowFps = raw > .045;
      // 遅い端末（1コマ45ms超）は、描いた直後のその場で数える（待たないので数字が遅れない）
      if (lowFps) { statClock = 0; statPending = 0; readStats(true); }
      // ふつうの端末も、待たずにその場で数える（40×32と32×32なので一瞬）。まぜている間は0.12秒、放置中は0.2秒ごと
      else if (statClock > (busy() ? .12 : .2)) { statClock = 0; statPending = 0; readStats(true); }
      updateCard(raw);
      if (running) raf = requestAnimationFrame(frame);
    }
    function staticFrame() { dripAmt = .32; render(); readStats(true); shown = current.slice(); updateCard(); }
    function setRun() {
      const should = visible && !document.hidden && !reduce;
      if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
    }
    new IntersectionObserver(es => { visible = es[0].isIntersecting; setRun(); }, { rootMargin: '0px 0px 200px 0px' }).observe(canvas);
    document.addEventListener('visibilitychange', setRun);

    function onScroll() {
      scrollP = clamp(scrollY / (FVH * .9));
      fv.style.setProperty('--sp', scrollP.toFixed(3));
    }
    addEventListener('scroll', onScroll, { passive: true });

    let rw = innerWidth;
    addEventListener('resize', () => {
      if (Math.abs(innerWidth - rw) < 2) { resize(true); updateSwirlCenter(); return; } // 高さだけの変化（アドレスバーの伸縮など）では作り直さない // スマホのアドレスバー伸縮では作り直さない
      rw = innerWidth; resize(false); updateSwirlCenter(); resize(false); if (reduce) prewarm();
    });

    function prewarm() {
      // 静止画用：渦を巻き終えた状態まで先に計算する
      for (let i = 0; i < 70; i++) { swirlAmt = 1.2 * Math.sin(Math.min(i / 70, 1) * Math.PI); time += 1 / 60; step(1 / 60); }
      swirlAmt = 0; staticFrame();
    }

    resize(false); updateSwirlCenter(); resize(false); onScroll();
    if (cupEl.querySelector('img').complete) updateSwirlCenter(); else cupEl.querySelector('img').addEventListener('load', updateSwirlCenter);
    if (reduce) prewarm(); else { render(); setRun(); }
    fv.classList.add('gl-on');
    return { drop: k => drop(k), stir };
  }

  /* ---------- 比率の言葉 ---------- */
  function describe(r) {
    const [g, rd, y] = r; const mx = Math.max(g, rd, y), mn = Math.min(g, rd, y);
    if (mx - mn <= 1.2) return '3色ぜんぶ、欲ばりな日。';
    if (g === mx && g >= 5) return 'すっきり、ときどき甘い。';
    if (rd === mx && rd >= 5) return '甘ずっぱくて、少し照れる。';
    if (y === mx && y >= 5) return 'とろっと濃い、夏の甘さ。';
    if (g === mx) return rd >= y ? 'キウイの酸味に、いちごの香り。' : 'キウイの酸味を、マンゴーで丸く。';
    if (rd === mx) return g >= y ? 'いちごが主役、後味は軽く。' : 'いちごとマンゴーの、デザート寄り。';
    return g >= rd ? 'マンゴーのこくを、キウイで締める。' : 'マンゴーといちごの、とびきり甘い組み合わせ。';
  }

  /* =========================================================
     まぜる：比率のスライダーと、上から見たカップ
     ========================================================= */
  const sliders = $$('.slider input'), outs = $$('.slider output');
  const mixCanvas = $('#mixCanvas'), mctx = mixCanvas.getContext('2d');
  let ratio = [4, 4, 2], drawRatio = [4, 4, 2], rot = 0, mixAnim = 0;

  function setRatio(next, focus) {
    ratio = next;
    sliders.forEach((s, i) => { s.value = ratio[i]; outs[i].textContent = ratio[i]; s.style.setProperty('--v', ratio[i] / 10); });
    const t = $('#mixTitle');
    t.querySelectorAll('span').forEach((s, i) => {
      s.textContent = FLAVORS[i].name + ratio[i];
      s.classList.toggle('is-zero', ratio[i] === 0);
    });
    $('#mixName').textContent = mixName(ratio);
    ticket();
    if (!mixAnim) mixAnim = requestAnimationFrame(animMix);
    if (focus) sliders[focus].focus();
  }
  function balance(i, v) {
    const r = ratio.slice(); r[i] = v;
    let rest = 10 - v; const o = [0, 1, 2].filter(k => k !== i);
    const sum = r[o[0]] + r[o[1]];
    if (sum === 0) { r[o[0]] = Math.ceil(rest / 2); r[o[1]] = rest - r[o[0]]; }
    else { r[o[0]] = Math.round(rest * r[o[0]] / sum); r[o[1]] = rest - r[o[0]]; }
    return r;
  }
  sliders.forEach((s, i) => s.addEventListener('input', () => setRatio(balance(i, +s.value))));

  function mixName(r) {
    const n = FLAVORS.map(f => f.name);
    const used = [0, 1, 2].filter(i => r[i] > 0);
    if (used.length === 1) return `${n[used[0]]}だけの、まっすぐな一色`;
    if (r[0] === r[1] && r[1] === r[2]) return '3色ほぼ均等の、欲ばり配合';
    const ord = [0, 1, 2].sort((a, b) => r[b] - r[a]);
    if (r[ord[0]] === r[ord[1]]) return r[ord[2]] ? `${n[ord[0]]}と${n[ord[1]]}を同じだけ、${n[ord[2]]}を少し。${taste(ord[0], ord[1])}配合` : `${n[ord[0]]}と${n[ord[1]]}が半分ずつの、${taste(ord[0], ord[1])}配合`;
    return `${n[ord[0]]}多めに、${n[ord[1]]}を少し。${taste(ord[0], ord[1])}配合`;
  }
  function taste(a, b) {
    const k = [a, b].sort().join('');
    return { '01': '甘ずっぱい', '02': 'さっぱり南国の', '12': 'デザートのような' }[k];
  }

  const sizeInputs = $$('.sizes input'), topInputs = $$('.tops input');
  function ticket() {
    const size = sizeInputs.find(s => s.checked);
    const tops = topInputs.filter(t => t.checked);
    const total = +size.value + tops.reduce((a, t) => a + +t.value, 0);
    const label = { 520: 'S', 680: 'M', 880: 'L' }[size.value];
    const mix = ratio.map((v, i) => v ? FLAVORS[i].name + v : '').filter(Boolean).join(' ');
    $('#ticketLine').textContent = `${label}（${size.dataset.g}g）・${mix}${tops.length ? '・' + tops.map(t => t.dataset.n).join('、') : ''}`;
    $('#ticketTotal').textContent = total.toLocaleString('ja-JP');
  }
  [...sizeInputs, ...topInputs].forEach(i => i.addEventListener('change', ticket));

  function drawMix() {
    const S = mixCanvas.width, c = S / 2, R = S / 2;
    const img = mctx.createImageData(S, S), d = img.data;
    const tot = drawRatio[0] + drawRatio[1] + drawRatio[2] || 1;
    const e0 = drawRatio[0] / tot, e1 = e0 + drawRatio[1] / tot;
    const cols = [[15, 90, 58], [226, 56, 43], [255, 210, 63]], cream = [255, 251, 232];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - c, dy = y - c, r = Math.hypot(dx, dy) / R;
      const i = (y * S + x) * 4;
      if (r > 1) { d[i + 3] = 0; continue; }
      let a = Math.atan2(dy, dx) / (Math.PI * 2) + .5;
      let u = a + r * 1.6 + rot + .05 * Math.sin(r * 18 + a * Math.PI * 4);
      u -= Math.floor(u);
      let col = u < e0 ? cols[0] : u < e1 ? cols[1] : cols[2];
      // 境目のクリーム色の線
      const b = Math.min(Math.abs(u - e0), Math.abs(u - e1), u, 1 - u);
      const line = (drawRatio.filter(v => v > 0).length > 1 || true) && b < .006 * (1 + r) ? 1 : 0;
      if (line) col = cream;
      const shade = .86 + .14 * Math.cos((u * 6 + r * 3) * Math.PI) * (1 - r * .3);
      if (r > .965) col = cream;
      const edge = r > .965 ? .92 : 1;
      d[i] = col[0] * shade * edge; d[i + 1] = col[1] * shade * edge; d[i + 2] = col[2] * shade * edge; d[i + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
  }
  function animMix() {
    let done = true;
    drawRatio = drawRatio.map((v, i) => { const n = v + (ratio[i] - v) * .18; if (Math.abs(n - ratio[i]) > .01) done = false; return n; });
    rot += reduce ? 0 : .004;
    drawMix();
    if (done) { drawRatio = ratio.slice(); drawMix(); mixAnim = 0; } else mixAnim = requestAnimationFrame(animMix);
  }
  setRatio([4, 4, 2]);

  // FV の配合をそのままミキサーへ
  $('#btnOrder').addEventListener('click', () => {
    const nums = $$('.mixcard-rows .num').map(n => +n.textContent);
    const r = nums.map(v => Math.round(v / 10));
    let d = 10 - r.reduce((a, b) => a + b, 0);
    r[r.indexOf(d > 0 ? Math.max(...r) : Math.max(...r))] += d;
    setRatio(r.map(v => Math.max(0, v)));
  });

  /* ---------- スクロールで現れる（要素ごとに動きを変える） ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.band, .tl, .board, .shop-card, .post, .day-title, .fruits-title, .mix-cup, .footer-big').forEach(el => io.observe(el));

  // ヘッダー：FVを過ぎたら色を変える
  const hio = new IntersectionObserver(es => header.classList.toggle('is-solid', !es[0].isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
  hio.observe($('.fv-inner'));
})();
