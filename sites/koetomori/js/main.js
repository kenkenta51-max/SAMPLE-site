/* コエトモリ — ことばのビスケット箱
   FV：声のことばがビスケットのかけらになり、どうぶつの形に焼き上がる（Canvas 2D 粒子） */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FRIENDS = [
    { id: 'lion', name: 'ラオン', word: 'ガオー', kind: 'らいおん ／ こえあそび係', color: '#f0544f', f0: 150, rate: .9,
      voice: 'ひくくて、おなかに響く大きな声。', play: '大きい声と小さい声の、聞きわけっこ。',
      say: 'おおきな こえ、だしてみて！',
      lines: ['おおきな こえで「おはよう」って いってみて！', 'こんどは ありさんの こえで。ちいさーく。', 'いまの こえ、どっちが おおきかった？'] },
    { id: 'penguin', name: 'ペトリ', word: 'ペタペタ', kind: 'ぺんぎん ／ まねっこ係', color: '#8c5bc4', f0: 330, rate: 1.35,
      voice: 'たかくて、ちょっと早口。', play: '手びょうしのリズムを、まねっこ。',
      say: 'ペタペタ、ペッタン。まねしてね！',
      lines: ['ペタペタ、ペッタン。まねしてね！', 'トトン、トン。つぎは きみの ばん。', 'はやく なるよ。ついて こられる？'] },
    { id: 'elephant', name: 'モルゾ', word: 'なんで？', kind: 'ぞう ／ なんで？係', color: '#31b86b', f0: 190, rate: .75,
      voice: 'ゆっくり。考えこむように話す。', play: '正解のない「なんで？」の質問。',
      say: 'きみなら、どうする？',
      lines: ['なんで ぞうの はなは ながいと おもう？', 'もし くもに のれたら、どこへ いく？', 'きみなら、どうする？'] },
    { id: 'giraffe', name: 'キラフ', word: 'むかしむかし', kind: 'きりん ／ おはなし係', color: '#43c4e8', f0: 250, rate: .95,
      voice: 'やわらかい、語りの声。', play: '3分のおはなしと、そのつづき。',
      say: 'つづきは、きみが きめてね。',
      lines: ['むかしむかし、くびの みじかい きりんが いました。', 'つづきは、きみが きめてね。', 'おしまい。……ほんとうに？'] }
  ];

  /* ================= 音（Web Audio で合成。音声APIは使わない） ================= */
  const Sound = (() => {
    let ac = null, out = null, on = false;
    const V = { a: [900, 1500], i: [380, 2700], u: [430, 1500], e: [620, 2300], o: [580, 1000], n: [320, 1300] };
    const ROWS = {
      a: 'あかさたなはまやらわがざだばぱぁゃアカサタナハマヤラワガザダバパァャ',
      i: 'いきしちにひみりぎじぢびぴぃイキシチニヒミリギジヂビピィ',
      u: 'うくすつぬふむゆるぐずづぶぷぅゅウクスツヌフムユルグズヅブプゥュ',
      e: 'えけせてねへめれげぜでべぺぇエケセテネヘメレゲゼデベペェ',
      o: 'おこそとのほもよろをごぞどぼぽぉょオコソトノホモヨロヲゴゾドボポォョ',
      n: 'んン'
    };
    const SMALL = 'ゃゅょャュョぁぃぅぇぉァィゥェォ';
    const vowel = ch => { for (const k in ROWS) if (ROWS[k].includes(ch)) return k; return null; };
    function ctx() {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
        const comp = ac.createDynamicsCompressor();
        out = ac.createGain(); out.gain.value = .55;
        out.connect(comp); comp.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function speak(text, f0 = 220, rate = 1, force = false) {
      if (!on && !force) return;
      const c = ctx(); if (!c) return;
      const ms = [];
      for (const ch of text) {
        if (ch === 'ー' && ms.length) { ms[ms.length - 1].len += 1; continue; }
        if ('っッ、。…「」 　'.includes(ch)) { ms.push({ v: null, len: ch === '、' || ch === '。' ? 2 : 1 }); continue; }
        if ('？?'.includes(ch)) { if (ms.length) ms[ms.length - 1].q = true; continue; }
        if ('！!'.includes(ch)) { if (ms.length) ms[ms.length - 1].ex = true; continue; }
        const v = vowel(ch);
        if (!v) continue;
        if (SMALL.includes(ch) && ms.length) { ms[ms.length - 1].v = v; continue; }
        ms.push({ v, len: 1 });
      }
      const t0 = c.currentTime + .03, d0 = .115 / rate;
      const src = c.createOscillator(); src.type = 'sawtooth';
      const lfo = c.createOscillator(); lfo.frequency.value = 5.5;
      const lg = c.createGain(); lg.gain.value = f0 * .035; lfo.connect(lg); lg.connect(src.frequency);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
      const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 7;
      const g2 = c.createGain(); g2.gain.value = .7;
      const env = c.createGain(); env.gain.value = 0;
      src.connect(f1); src.connect(f2); f2.connect(g2); f1.connect(env); g2.connect(env); env.connect(out);
      src.frequency.setValueAtTime(f0, t0);
      let t = t0;
      ms.forEach((m, i) => {
        const d = d0 * m.len;
        if (!m.v) { env.gain.setTargetAtTime(0, t, .012); t += d; return; }
        const [F1, F2] = V[m.v];
        f1.frequency.setTargetAtTime(F1, t, .018); f2.frequency.setTargetAtTime(F2, t, .018);
        const p = f0 * (1 + .1 * Math.sin(i * 1.9) - i * .012);
        src.frequency.setTargetAtTime(p, t, .02);
        if (m.q) src.frequency.setTargetAtTime(p * 1.55, t + d * .35, .06);
        if (m.ex) src.frequency.setTargetAtTime(p * 1.25, t, .02);
        env.gain.setTargetAtTime(m.ex ? 5 : 3.6, t, .012);
        env.gain.setTargetAtTime(1.1, t + d * .78, .02);
        t += d;
      });
      env.gain.setTargetAtTime(0, t, .035);
      src.start(t0); lfo.start(t0); src.stop(t + .4); lfo.stop(t + .4);
    }
    function ding() {
      if (!on) return; const c = ctx(); if (!c) return;
      const t = c.currentTime + .02;
      [[1568, .22], [2349, .12], [3136, .05]].forEach(([f, a]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + 1.3);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.35);
      });
    }
    function crunch() {
      if (!on) return; const c = ctx(); if (!c) return;
      const len = Math.floor(c.sampleRate * .22), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2) * (Math.random() < .3 ? 1 : .35);
      const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 1800; g.gain.value = .5;
      s.connect(hp); hp.connect(g); g.connect(out); s.start();
    }
    return {
      speak, ding, crunch,
      get on() { return on; },
      set(v) { on = v; if (v) ctx(); document.dispatchEvent(new CustomEvent('sound', { detail: v })); }
    };
  })();

  const soundBtn = $('#soundBtn');
  const syncSound = () => {
    soundBtn.setAttribute('aria-pressed', String(Sound.on));
    soundBtn.querySelector('span').textContent = Sound.on ? '音が出ます' : '音を出す';
  };
  soundBtn.addEventListener('click', () => { Sound.set(!Sound.on); if (Sound.on) Sound.speak(FRIENDS[cur].word, FRIENDS[cur].f0, FRIENDS[cur].rate); });
  document.addEventListener('sound', syncSound);

  /* ================= FV：ことばのビスケット ================= */
  const fv = $('#top'), box = $('#fvBox'), win = $('#fvWindow'), canvas = $('#fvCanvas');
  const ctx = canvas.getContext('2d');
  const bubble = $('#fvBubble'), pickBtns = $$('.fv-pick button');

  // 生地（焼く前）→ 焼き色。tone: 0 中央 / 1 ふち / 2 型押しの線 / 3 ことばの刻印 / 4 穴
  const RAW = [[248, 232, 196], [240, 216, 172], [236, 208, 160], [234, 204, 154], [232, 200, 150], [252, 242, 216]];
  const BAKED = [[226, 166, 88], [178, 106, 38], [136, 78, 30], [120, 68, 24], [126, 74, 30], [240, 194, 122]];
  const STEPS = 12;
  const PAL = RAW.map((r, k) => Array.from({ length: STEPS + 1 }, (_, s) => {
    const t = s / STEPS, b = BAKED[k];
    return `rgb(${Math.round(lerp(r[0], b[0], t))},${Math.round(lerp(r[1], b[1], t))},${Math.round(lerp(r[2], b[2], t))})`;
  }));

  let W = 0, H = 0, dpr = 1, N = 0, S = 0, CX = 0, CY = 0;
  let P = [];             // particles
  let shapes = [], words = [], shadows = [];
  let imgs = null, ready = false;
  let cur = 0, state = 'idle', stateT = 0, bake = 0, bakeTarget = 0, dinged = false;
  let pT = 0, p = 0, running = false, visible = true, raf = 0;
  let px = -9999, py = -9999, pActive = false, lastAct = 0;
  const steam = [], crumbs = [];

  function svgString(id, mode) {
    const sym = document.getElementById(id);
    let style = '';
    if (mode === 'sil') style = '<style>*{fill:#000 !important;stroke:#000 !important;stroke-width:20px !important;stroke-linejoin:round;stroke-linecap:round}</style>';
    else style = '<style>*{stroke-width:3.2px}</style>';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480">${style}${sym.innerHTML}</svg>`;
  }
  function loadImg(src) {
    return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  }
  async function loadImages() {
    const enc = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    const list = await Promise.all(FRIENDS.flatMap(f => [loadImg(enc(svgString(f.id, 'sil'))), loadImg(enc(svgString(f.id, 'org')))]));
    return FRIENDS.map((_, i) => ({ sil: list[i * 2], org: list[i * 2 + 1] }));
  }

  function resample(pts, tones, n, jitter) {
    const outP = new Float32Array(n * 2), outT = new Uint8Array(n), m = tones.length;
    if (!m) return { pts: outP, tone: outT };
    // シャッフルして n 個
    const idx = Array.from({ length: m }, (_, i) => i);
    for (let i = m - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (let i = 0; i < n; i++) {
      const k = idx[i % m], extra = i >= m;
      outP[i * 2] = pts[k * 2] + (extra ? (Math.random() - .5) * jitter : 0);
      outP[i * 2 + 1] = pts[k * 2 + 1] + (extra ? (Math.random() - .5) * jitter : 0);
      outT[i] = tones[k];
    }
    return { pts: outP, tone: outT };
  }

  function sampleFriend(i, step) {
    const f = FRIENDS[i], im = imgs && imgs[i];
    const s = Math.round(S), pad = s * .03, inner = s - pad * 2;
    const off = document.createElement('canvas'); off.width = off.height = s;
    const o = off.getContext('2d', { willReadFrequently: true });
    let sil, org = null, stp;
    if (im && im.sil) {
      o.drawImage(im.sil, pad, pad, inner, inner); sil = o.getImageData(0, 0, s, s).data;
    } else {
      o.beginPath(); o.arc(s / 2, s / 2, s * .44, 0, Math.PI * 2); o.fill(); sil = o.getImageData(0, 0, s, s).data;
    }
    // ふくらみ（ぼかしたシルエットで深さを出す）
    const bl = document.createElement('canvas'); bl.width = bl.height = s;
    const bo = bl.getContext('2d', { willReadFrequently: true });
    bo.filter = `blur(${Math.max(2, s * .03)}px)`; bo.drawImage(off, 0, 0);
    const dep = bo.getImageData(0, 0, s, s).data;
    const D = (x, y) => (x < 0 || y < 0 || x >= s || y >= s) ? 0 : dep[(y * s + x) * 4 + 3] / 255;
    // 影用のシルエット
    const sh = document.createElement('canvas'); sh.width = sh.height = s;
    const so = sh.getContext('2d');
    so.drawImage(off, 0, 0); so.globalCompositeOperation = 'source-in'; so.fillStyle = '#2a1d14'; so.fillRect(0, 0, s, s);
    // 影は外側だけ見せる（内側は窓の色で抜く）
    const sx = Math.round(s * .022), sy = Math.round(s * .0275);
    const sh2 = document.createElement('canvas'); sh2.width = sh2.height = s + Math.max(sx, sy);
    const s2 = sh2.getContext('2d');
    s2.drawImage(sh, sx, sy); s2.globalCompositeOperation = 'destination-out'; s2.drawImage(off, 0, 0);
    o.clearRect(0, 0, s, s);
    if (im && im.org) { o.drawImage(im.org, pad, pad, inner, inner); org = o.getImageData(0, 0, s, s).data; o.clearRect(0, 0, s, s); }
    const fs = Math.min(s * .12, s * .44 / [...f.word].length * 1.05);
    o.font = `400 ${fs}px "Mochiy Pop One","Zen Maru Gothic",sans-serif`;
    o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
    o.fillText(f.word, s / 2, s * .83);
    stp = o.getImageData(0, 0, s, s).data;
    const A = (x, y) => (x < 0 || y < 0 || x >= s || y >= s) ? 0 : sil[(y * s + x) * 4 + 3];
    const e = Math.max(3, Math.round(s * .022)), hs = s * .15, hr = s * .0095, dd = Math.round(s * .03);
    const pts = [], tones = [];
    for (let y = 0; y < s; y += step) for (let x = 0; x < s; x += step) {
      const xi = Math.round(x + (Math.random() - .5) * step * .8), yi = Math.round(y + (Math.random() - .5) * step * .8);
      if (A(xi, yi) < 128) continue;
      const k = (yi * s + xi) * 4;
      let t = 0;
      const dp = D(xi, yi);
      if (A(xi - e, yi) < 128 || A(xi + e, yi) < 128 || A(xi, yi - e) < 128 || A(xi, yi + e) < 128 || A(xi + e, yi + e) < 128 || dp < .5) t = 1;
      else if (stp[k + 3] > 110) t = 3;
      else if (org && org[k + 3] > 128 && org[k] < 90 && org[k + 1] < 80) t = 2;
      else {
        const gx = ((xi % hs) + hs) % hs - hs / 2, gy = ((yi + hs / 2) % hs) - hs / 2;
        if (gx * gx + gy * gy < hr * hr * 2.2) t = 4;
        else if (D(xi - dd, yi - dd) - D(xi + dd, yi + dd) > .12 || (dp > .97 && Math.random() < .08)) t = 5;
        else if (D(xi + dd, yi + dd) < .62) t = 1;
      }
      pts.push(xi - s / 2, yi - s / 2); tones.push(t);
    }
    return { shape: resample(pts, tones, N, step), shadow: sh2 };
  }

  function sampleWord(i, step) {
    const f = FRIENDS[i], chars = [...f.word].length;
    const ww = Math.round(Math.min(W * .9, Math.max(S * 1.25, win.getBoundingClientRect().width * 1.02))), hh = Math.round(S);
    const fs = Math.min(S * .38, ww / chars * .98);
    const off = document.createElement('canvas'); off.width = ww; off.height = hh;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.font = `400 ${fs}px "Mochiy Pop One","Zen Maru Gothic",sans-serif`;
    o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
    o.fillText(f.word, ww / 2, hh / 2);
    const d = o.getImageData(0, 0, ww, hh).data;
    const pts = [], tones = [], st = Math.max(2, step * .62);
    for (let y = 0; y < hh; y += st) for (let x = 0; x < ww; x += st) {
      const xi = Math.round(x + (Math.random() - .5) * st), yi = Math.round(y + (Math.random() - .5) * st);
      if (xi < 0 || yi < 0 || xi >= ww || yi >= hh) continue;
      if (d[(yi * ww + xi) * 4 + 3] > 128) { pts.push(xi - ww / 2, yi - hh / 2); tones.push(Math.random() < .25 ? 1 : 0); }
    }
    return resample(pts, tones, N, st);
  }

  function measure() {
    const br = box.getBoundingClientRect(), wr = win.getBoundingClientRect();
    W = Math.round(br.width); H = Math.round(br.height);
    dpr = Math.min(window.devicePixelRatio || 1, W < 760 ? 2 : 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mobile = W < 760;
    const top = wr.top - br.top, left = wr.left - br.left;
    const areaTop = top + (mobile ? 40 : 66), areaBot = top + wr.height - (mobile ? 66 : 92);
    CX = left + wr.width / 2; CY = (areaTop + areaBot) / 2;
    S = Math.max(160, Math.min(wr.width * (mobile ? .86 : .8), (areaBot - areaTop) * 1.02));
    // 粒子数：画面サイズとdprで調整
    const base = mobile ? 4200 : 7200;
    N = Math.round(base * clamp((S * S) / (mobile ? 300 * 300 : 560 * 560), .55, 1.25));
  }

  function build() {
    measure();
    const area = S * S * .5;
    const step = Math.max(2.2, Math.sqrt(area / N));
    shapes = []; shadows = []; words = [];
    FRIENDS.forEach((_, i) => { const r = sampleFriend(i, step); shapes.push(r.shape); shadows.push(r.shadow); words.push(sampleWord(i, step)); });
    const fresh = P.length !== N;
    if (fresh) {
      P = [];
      for (let i = 0; i < N; i++) {
        P.push({ x: CX + (Math.random() - .5) * W * .9, y: -30 - Math.random() * H * .8, vx: 0, vy: 0,
          sz: step * (1.05 + Math.random() * .35) * (Math.random() < .04 ? 1.5 : 1), a: Math.random() * 6.283,
          pile: 0, delay: 0 });
      }
    }
    // スクロール時に積もる山
    const heap = Math.min(H * .22, 150);
    P.forEach(q => {
      const r = Math.random(), x = W * (.06 + .9 * r), u = (x - W * .34) / (W * .62);
      q.hx = x; q.hy = H - 6 - Math.random() * heap * Math.max(.05, 1 - u * u);
    });
    ready = true;
  }

  function setPicker(i) { pickBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); }

  function showBubble(i) {
    const f = FRIENDS[i];
    bubble.textContent = `「${f.say}」`;
    const mobile = W < 760;
    const bw = Math.min(bubble.offsetWidth || 240, mobile ? 230 : 300);
    const wr = win.getBoundingClientRect(), br = box.getBoundingClientRect(), wTop = wr.top - br.top;
    let x = CX - S * (mobile ? .46 : .5), y = CY - S * .5 - (mobile ? 18 : 30);
    x = clamp(x, mobile ? 24 : 70, W - bw - 16);
    y = Math.max(wTop + (mobile ? 26 : 30), y);
    bubble.style.left = x + 'px'; bubble.style.top = y + 'px';
    bubble.classList.add('show');
  }
  const hideBubble = () => bubble.classList.remove('show');

  function go(i, opts = {}) {
    if (!ready) return;
    cur = (i + FRIENDS.length) % FRIENDS.length;
    setPicker(cur); hideBubble();
    lastAct = performance.now();
    if (reduce) { placeAt(shapes[cur]); bake = 1; draw(performance.now()); showBubble(cur); return; }
    state = 'word'; stateT = performance.now(); bakeTarget = 1; dinged = false;
    if (opts.intro) bake = 1;
    // はじける
    const kick = opts.intro ? 0 : 7;
    P.forEach(q => { const a = Math.random() * 6.283, s = Math.random() * kick; q.vx += Math.cos(a) * s; q.vy += Math.sin(a) * s - kick * .3; });
    if (!opts.intro) Sound.speak(FRIENDS[cur].word, FRIENDS[cur].f0, FRIENDS[cur].rate);
  }

  function placeAt(sh) { P.forEach((q, i) => { q.x = CX + sh.pts[i * 2]; q.y = CY + sh.pts[i * 2 + 1]; q.vx = q.vy = 0; }); }

  function update(now) {
    const t = now - stateT;
    let tgt = null, k = .06, damp = .82, grav = 0;
    if (state === 'word') {
      tgt = words[cur]; k = t < 700 ? lerp(.012, .07, t / 700) : .08; damp = .8;
      if (t > 1500) { state = 'crumble'; stateT = now; bakeTarget = 0; Sound.crunch(); P.forEach(q => { q.vx += (Math.random() - .5) * 3; q.vy -= Math.random() * 2.5; }); }
    } else if (state === 'crumble') {
      grav = .42; damp = .97;
      if (t > 320) { state = 'form'; stateT = now; }
    } else if (state === 'form' || state === 'baked') {
      tgt = shapes[cur];
      const tf = state === 'form' ? t : 9999;
      k = lerp(.018, .09, clamp(tf / 900)); damp = lerp(.86, .78, clamp(tf / 900));
      if (state === 'form' && t > 700) bakeTarget = 1;
      if (state === 'form' && bake > .985) { state = 'baked'; stateT = now; if (!dinged) { dinged = true; Sound.ding(); showBubble(cur); setTimeout(() => { if (state === 'baked') Sound.speak(FRIENDS[cur].say, FRIENDS[cur].f0, FRIENDS[cur].rate); }, 380); } }
      if (state === 'baked' && p < .04 && now - lastAct > 7200 && !pActive) go(cur + 1);
    }
    // 焼き
    if (state === 'word') bake = Math.min(1, bake + .05);
    else if (bakeTarget > bake) bake = Math.min(1, bake + .0135); else bake = Math.max(0, bake - .05);

    const e = easeIO(seg(p, .04, .75));
    const R = Math.max(50, S * .13), R2 = R * R;
    for (let i = 0; i < N; i++) {
      const q = P[i];
      let tx, ty;
      if (tgt) { tx = CX + tgt.pts[i * 2]; ty = CY + tgt.pts[i * 2 + 1]; }
      if (e > 0) {
        if (!tgt) { tx = q.x; ty = q.y; }
        tx = lerp(tx, q.hx, e); ty = lerp(ty, q.hy, e);
      }
      if (tgt || e > 0) { const kk = e > 0 ? Math.max(k, .05) : k; q.vx += (tx - q.x) * kk; q.vy += (ty - q.y) * kk; }
      q.vy += grav;
      if (pActive) {
        const dx = q.x - px, dy = q.y - py, dd = dx * dx + dy * dy;
        if (dd < R2 && dd > .01) { const f = (1 - dd / R2) * 4.2, inv = 1 / Math.sqrt(dd); q.vx += dx * inv * f; q.vy += dy * inv * f; }
      }
      q.vx *= damp; q.vy *= damp; q.x += q.vx; q.y += q.vy;
    }
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    const e = easeIO(seg(p, .04, .75));
    const formed = (state === 'form' || state === 'baked' || reduce) ? (reduce ? 1 : clamp((now - stateT) / 900) * (state === 'baked' ? 1 : .9)) : 0;
    const fa = (state === 'baked' || reduce ? 1 : formed) * (1 - e);
    // オーブンの火
    const glow = Math.sin(Math.PI * clamp(bake)) * (state === 'form' ? 1 : .25) * (1 - e);
    if (glow > .02) {
      const g = ctx.createRadialGradient(CX, CY, S * .1, CX, CY, S * .78);
      g.addColorStop(0, `rgba(255,170,60,${.55 * glow})`); g.addColorStop(.6, `rgba(255,120,60,${.22 * glow})`); g.addColorStop(1, 'rgba(255,120,60,0)');
      ctx.fillStyle = g; ctx.fillRect(CX - S, CY - S, S * 2, S * 2);
    }
    // 影
    if (fa > .05 && shadows[cur]) {
      ctx.globalAlpha = .9 * fa * fa * (1 - e) * (1 - e);
      const sc = S / Math.round(S), sw = shadows[cur].width * sc;
      ctx.drawImage(shadows[cur], CX - S / 2, CY - S / 2, sw, sw);
      ctx.globalAlpha = 1;
    }
    // 粒子（色ごとにまとめて描く）
    const st = Math.round(clamp(bake) * STEPS);
    const buckets = [[], [], [], [], [], []];
    const tones = (state === 'word' || state === 'crumble') && !reduce ? words[cur].tone : shapes[cur].tone;
    for (let i = 0; i < N; i++) buckets[tones[i]].push(P[i]);
    for (let b = 0; b < 6; b++) {
      ctx.fillStyle = PAL[b][st];
      const arr = buckets[b];
      for (let i = 0; i < arr.length; i++) { const q = arr[i], z = q.sz; ctx.fillRect(q.x - z / 2, q.y - z / 2, z, z); }
    }
    // 湯気（焼けているあいだ）
    if (!reduce && state === 'form' && bake > .1 && bake < .95 && Math.random() < .6) {
      steam.push({ x: CX + (Math.random() - .5) * S * .7, y: CY - S * .1 + (Math.random() - .5) * S * .5, life: 1, r: 2 + Math.random() * 3 });
    }
    for (let i = steam.length - 1; i >= 0; i--) {
      const s = steam[i]; s.y -= 1.1; s.x += Math.sin(now * .004 + i) * .5; s.life -= .018;
      if (s.life <= 0) { steam.splice(i, 1); continue; }
      ctx.globalAlpha = s.life * .7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.6 - s.life), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // こぼれたかけら
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const c = crumbs[i];
      c.vy += .35; c.x += c.vx; c.y += c.vy;
      if (c.y > c.floor) { c.y = c.floor; c.vy *= -.3; c.vx *= .6; c.life -= .02; }
      c.life -= .004;
      if (c.life <= 0) { crumbs.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, c.life * 2); ctx.fillStyle = PAL[c.c][STEPS]; ctx.fillRect(c.x - c.z / 2, c.y - c.z / 2, c.z, c.z);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!running) return;
    p = lerp(p, pT, .12);
    box.style.setProperty('--p', p.toFixed(4));
    if (p > .5) hideBubble();
    update(now); draw(now);
    raf = requestAnimationFrame(loop);
  }
  function setRun() {
    const should = ready && visible && !document.hidden && !reduce;
    if (should && !running) { running = true; raf = requestAnimationFrame(loop); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  }
  function onScroll() {
    const r = fv.getBoundingClientRect();
    pT = clamp(-r.top / Math.max(1, r.height * .55));
  }

  // 操作
  let lpx = 0, lpy = 0;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top; pActive = true;
    // 速くこすると、ふちからかけらがこぼれる
    const sp = Math.hypot(px - lpx, py - lpy); lpx = px; lpy = py;
    if (!reduce && state === 'baked' && sp > 5 && Math.hypot(px - CX, py - CY) < S * .5 && crumbs.length < 160) {
      for (let i = 0, n = Math.min(4, sp / 6 | 0); i < n; i++) {
        crumbs.push({ x: px + (Math.random() - .5) * 20, y: py + (Math.random() - .5) * 20, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3,
          z: 2 + Math.random() * 4, c: Math.random() < .6 ? 0 : 1, life: 1, floor: CY + S * .5 + Math.random() * 16 });
      }
    }
  });
  box.addEventListener('pointerleave', () => { pActive = false; px = py = -9999; });
  box.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { pActive = false; px = py = -9999; } });
  $('#fvHit').addEventListener('click', () => go(cur + 1));
  pickBtns.forEach(b => b.addEventListener('click', () => go(+b.dataset.i)));

  async function initFV() {
    try {
      await Promise.race([
        Promise.all([document.fonts.load('400 80px "Mochiy Pop One"', 'ガオーペタなんで？むかし'), document.fonts.ready]),
        new Promise(r => setTimeout(r, 2200))
      ]);
    } catch (_) { /* フォント読み込み失敗時は代替書体で続行 */ }
    imgs = await loadImages();
    build();
    if (reduce) { placeAt(shapes[0]); bake = 1; state = 'baked'; draw(performance.now()); showBubble(0); return; }
    // 開幕：かけらが降ってきて「ガオー」になる
    P.forEach(q => { q.vx = 0; q.vy = 0; });
    go(0, { intro: true });
    stateT = performance.now() - 100;
    onScroll();
    setRun();
  }

  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (!ready) return;
      build();
      if (reduce || state === 'baked') { placeAt(shapes[cur]); if (reduce) draw(performance.now()); showBubble(cur); }
    }, 180);
  });
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', setRun);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; setRun(); }, { rootMargin: '80px' }).observe(fv);
  initFV();

  /* ================= なかまの声 ================= */
  const tabs = $$('.tray .bis'), tray = $('.tray');
  const profName = $('#profName'), profKind = $('#profKind'), profVoice = $('#profVoice'), profPlay = $('#profPlay'), profLines = $('#profLines'), prof = $('#prof');
  function select(i, play) {
    const f = FRIENDS[i];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    prof.setAttribute('aria-labelledby', 'tab-' + i);
    profName.textContent = f.name; profKind.textContent = f.kind; profVoice.textContent = f.voice; profPlay.textContent = f.play;
    prof.style.setProperty('--c', f.color);
    profLines.innerHTML = '';
    f.lines.forEach(line => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = line; b.setAttribute('aria-label', `${f.name}の声で「${line}」をきく`);
      b.addEventListener('click', () => {
        if (!Sound.on) Sound.set(true);
        Sound.speak(line, f.f0, f.rate, true);
        $$('button', profLines).forEach(x => x.classList.remove('on')); b.classList.add('on');
        setTimeout(() => b.classList.remove('on'), 1400);
      });
      li.append(b); profLines.append(li);
    });
    if (play) {
      const t = tabs[i]; t.classList.remove('squish'); void t.offsetWidth; t.classList.add('squish');
      if (!Sound.on) Sound.set(true);
      Sound.speak(f.word, f.f0, f.rate, true);
    }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i, true));
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return; e.preventDefault();
      const n = (i + d + tabs.length) % tabs.length; tabs[n].focus(); select(n, false);
    });
  });
  select(0, false);
  if (!reduce) {
    tray.style.visibility = 'hidden';
    new IntersectionObserver((es, ob) => {
      if (es[0].isIntersecting) { tray.style.visibility = ''; tray.classList.add('drop'); ob.disconnect(); }
    }, { threshold: .25 }).observe(tray);
  }

  /* ================= 箱の色 ================= */
  const colorsSec = $('#colors'), colorToy = $('.colors-toy'), colorName = $('#colorName'), colorNote = $('#colorNote');
  $$('input[name="color"]').forEach(r => r.addEventListener('change', () => {
    colorsSec.style.setProperty('--box', r.dataset.c);
    colorName.textContent = r.value; colorNote.textContent = r.dataset.note;
    if (!reduce) { colorToy.classList.remove('hop'); void colorToy.getBoundingClientRect(); colorToy.classList.add('hop'); }
  }));

  /* ================= 注文（デモ） ================= */
  const form = $('#order'), total = $('#total'), msg = $('#orderMsg'), buyToy = $('#buyToy');
  const COL = { ももいろ: '#ef4f87', おひさま: '#ffc93c', そらいろ: '#43c4e8', りんご: '#f0544f', はっぱ: '#31b86b', よぞら: '#8c5bc4' };
  const calc = () => {
    const q = +form.qty.value, extra = form.extra.checked ? 1200 : 0, gift = form.gift.checked ? 300 : 0;
    const sum = (6980 + extra) * q + gift;
    total.textContent = sum.toLocaleString('ja-JP');
    buyToy.style.setProperty('--box', COL[form.oc.value]);
    return sum;
  };
  form.addEventListener('change', () => { calc(); msg.textContent = ''; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const sum = calc();
    msg.textContent = `デザインサンプルのため、注文は送信されません（${form.oc.value}・${form.qty.value}台・${sum.toLocaleString('ja-JP')}円）。`;
  });
  calc();

  /* ================= メニュー ================= */
  const menuBtn = $('#menuBtn'), nav = $('#nav');
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));
})();
