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
    { id: 'penguin', name: 'ペトリ', word: 'ペタペタ', kind: 'ぺんぎん ／ まねっこ係', color: '#43c4e8', f0: 330, rate: 1.35,
      voice: 'たかくて、ちょっと早口。', play: '手びょうしのリズムを、まねっこ。',
      say: 'ペタペタ、ペッタン。まねしてね！',
      lines: ['ペタペタ、ペッタン。まねしてね！', 'トトン、トン。つぎは きみの ばん。', 'はやく なるよ。ついて こられる？'] },
    { id: 'elephant', name: 'モルゾ', word: 'なんで？', kind: 'ぞう ／ なんで？係', color: '#a9b8cf', f0: 190, rate: .75,
      voice: 'ゆっくり。考えこむように話す。', play: '正解のない「なんで？」の質問。',
      say: 'きみなら、どうする？',
      lines: ['なんで ぞうの はなは ながいと おもう？', 'もし くもに のれたら、どこへ いく？', 'きみなら、どうする？'] },
    { id: 'giraffe', name: 'キラフ', word: 'むかしむかし', kind: 'きりん ／ おはなし係', color: '#ffc93c', f0: 250, rate: .95,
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

  // 生地（焼く前）→ 焼き色。tone: 0 中央 / 1 ふち・かげ / 2 型押しの線 / 3 ことばの刻印 / 4 穴 / 5 ふくらみの明るい所
  const RAW = [[248, 232, 196], [240, 216, 172], [232, 204, 156], [228, 196, 146], [232, 200, 150], [252, 242, 216]];
  const BAKED = [[226, 166, 88], [184, 114, 46], [122, 70, 26], [86, 46, 14], [126, 74, 30], [242, 198, 126]];
  const STEPS = 12;
  const PAL = RAW.map((r, k) => Array.from({ length: STEPS + 1 }, (_, s) => {
    const t = s / STEPS, b = BAKED[k];
    return `rgb(${Math.round(lerp(r[0], b[0], t))},${Math.round(lerp(r[1], b[1], t))},${Math.round(lerp(r[2], b[2], t))})`;
  }));
  const FONT = '"Mochiy Pop One","Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif';

  let W = 0, H = 0, dpr = 1, N = 0, S = 0, CX = 0, CY = 0, WIN = null;
  let P = [];
  let shapes = [], words = [], shadow = null;
  let faces = null, ready = false;
  let cur = 0, state = 'idle', stateT = 0, bake = 0, bakeTarget = 0, dinged = false;
  let pT = 0, p = 0, running = false, visible = true, raf = 0, maxV = 99, idleDrawn = false;
  let px = -9999, py = -9999, pActive = false, lastAct = 0;
  const steam = [], crumbs = [];

  // 顔の型押し（SVGシンボルを黒で描いた画像）
  function loadFaces() {
    const enc = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    return Promise.all(FRIENDS.map(f => new Promise(res => {
      const sym = document.getElementById('f-' + f.id);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400" color="#000">${sym.innerHTML}</svg>`;
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = enc(svg);
    })));
  }

  function resample(pts, tones, n, jitter) {
    const outP = new Float32Array(n * 2), outT = new Uint8Array(n), m = tones.length;
    if (!m) return { pts: outP, tone: outT };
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

  // 丸いビスケット＋顔の型押し＋ことばの刻印（写真・SVGと同じ構成）
  function sampleFriend(i, step) {
    const f = FRIENDS[i], s = Math.round(S), R = s * .47, c = s / 2;
    const off = document.createElement('canvas'); off.width = off.height = s;
    const o = off.getContext('2d', { willReadFrequently: true });
    let face = null;
    if (faces && faces[i]) { o.drawImage(faces[i], 0, 0, s, s); face = o.getImageData(0, 0, s, s).data; o.clearRect(0, 0, s, s); }
    const len = [...f.word].length;
    const fs = s * (len <= 3 ? .155 : len <= 4 ? .13 : .1);
    o.font = `400 ${fs}px ${FONT}`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
    o.fillText(f.word, c, s * .79);
    o.lineWidth = fs * .09; o.strokeStyle = '#000'; o.lineJoin = 'round'; o.strokeText(f.word, c, s * .79);
    const stp = o.getImageData(0, 0, s, s).data;
    const ring = [1, 2, 3, 4, 8, 9, 10, 11].map(k => [c + R * .85 * Math.sin(k * Math.PI / 6), c - R * .85 * Math.cos(k * Math.PI / 6)]);
    const hr2 = (s * .016) ** 2;
    const pts = [], tones = [];
    for (let y = 0; y < s; y += step) for (let x = 0; x < s; x += step) {
      const xi = Math.round(x + (Math.random() - .5) * step * .8), yi = Math.round(y + (Math.random() - .5) * step * .8);
      const dx = xi - c, dy = yi - c, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) continue;
      const k = (Math.min(s - 1, Math.max(0, yi)) * s + Math.min(s - 1, Math.max(0, xi))) * 4;
      let t = 0;
      if (d > R * .9) t = 1;
      else if (stp[k + 3] > 100) t = 3;
      else if (face && face[k + 3] > 140) t = 2;
      else if (face && face[k + 3] > 40) t = 1;
      else if (ring.some(([hx, hy]) => (xi - hx) ** 2 + (yi - hy) ** 2 < hr2)) t = 4;
      else if (d > R * .8 && (dx + dy) > 0) t = 1;
      else if (d < R * .75 && (dx + dy) < -R * .5 && Math.random() < .5) t = 5;
      pts.push(dx, dy); tones.push(t);
    }
    return resample(pts, tones, N, step);
  }

  function sampleWord(i, step) {
    const f = FRIENDS[i], chars = [...f.word].length;
    const ww = Math.round(Math.min(WIN.w * .9, S * 1.5)), hh = Math.round(S * .7);
    const fs = Math.min(S * .36, ww / chars * .98);
    const off = document.createElement('canvas'); off.width = ww; off.height = hh;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.font = `400 ${fs}px ${FONT}`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
    o.fillText(f.word, ww / 2, hh / 2);
    const d = o.getImageData(0, 0, ww, hh).data;
    const pts = [], tones = [], st = Math.max(2, step * .62);
    for (let y = 0; y < hh; y += st) for (let x = 0; x < ww; x += st) {
      const xi = Math.round(x + (Math.random() - .5) * st), yi = Math.round(y + (Math.random() - .5) * st);
      if (xi < 0 || yi < 0 || xi >= ww || yi >= hh) continue;
      if (d[(yi * ww + xi) * 4 + 3] > 128) { pts.push(xi - ww / 2, yi - hh / 2); tones.push(Math.random() < .3 ? 1 : 0); }
    }
    return resample(pts, tones, N, st);
  }

  function measure() {
    // 箱はスクロールで傾くので、transform の影響を受けない offset 系で測る
    const pk = $('.fv-pick');
    const br = { width: box.clientWidth, height: box.clientHeight, top: 0, left: 0 };
    const wr = { top: win.offsetTop, left: win.offsetLeft, width: win.offsetWidth, height: win.offsetHeight };
    const pr = { top: win.offsetTop + pk.offsetTop };
    W = Math.round(br.width); H = Math.round(br.height);
    const mobile = W < 760;
    // 大きいモニターでは窓も大きくなるので、canvas の解像度を上げすぎない（重くしない）
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 2 : W > 1800 ? 1 : 1.25);
    const zf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const top = wr.top - br.top, left = wr.left - br.left;
    WIN = { x: left + 4, y: top + 4, w: wr.width - 8, h: wr.height - 8, ry: Math.min(mobile ? 170 : 260 * zf, wr.height * .5), pick: pr.top - br.top };
    const areaTop = top + (mobile ? 40 : 66), areaBot = WIN.pick - 10;
    CX = left + wr.width / 2; CY = (areaTop + areaBot) / 2;
    S = Math.max(150, Math.min(wr.width * (mobile ? .84 : .72), (areaBot - areaTop)));
    const base = mobile ? 3600 : 5200;
    N = Math.round(base * clamp((S * S) / (mobile ? 290 * 290 : 520 * 520), .55, 1.2));
  }

  function clipWin() {
    const { x, y, w, h } = WIN, rx = w / 2, ry = Math.min(WIN.ry, h * .5), r = 34;
    ctx.beginPath();
    ctx.moveTo(x, y + ry);
    ctx.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.closePath(); ctx.clip();
  }

  function build() {
    measure();
    const step = Math.max(2.4, Math.sqrt(S * S * .69 / N));
    shapes = FRIENDS.map((_, i) => sampleFriend(i, step));
    words = FRIENDS.map((_, i) => sampleWord(i, step));
    // 影（外側だけ）
    const s = Math.round(S), sx = Math.round(s * .02), sy = Math.round(s * .026);
    shadow = document.createElement('canvas'); shadow.width = shadow.height = s + sy;
    const so = shadow.getContext('2d');
    so.fillStyle = '#2a1d14'; so.beginPath(); so.arc(s / 2 + sx, s / 2 + sy, s * .47, 0, 6.283); so.fill();
    so.globalCompositeOperation = 'destination-out'; so.beginPath(); so.arc(s / 2, s / 2, s * .47, 0, 6.283); so.fill();
    if (P.length !== N) {
      P = [];
      for (let i = 0; i < N; i++) {
        P.push({ x: WIN.x + Math.random() * WIN.w, y: WIN.y + WIN.h * (.2 + Math.random() * .6), vx: 0, vy: 0,
          sz: step * (1.05 + Math.random() * .3) * (Math.random() < .04 ? 1.5 : 1) });
      }
    }
    // スクロールで、窓の底（なかまボタンの上）に積もる山
    const heap = Math.min(WIN.h * .2, W < 760 ? 56 : 80), x0 = WIN.x + 18, x1 = WIN.x + WIN.w - 18;
    P.forEach(q => {
      const x = x0 + Math.random() * (x1 - x0), u = (x - (x0 + x1) / 2) / ((x1 - x0) / 2);
      q.hx = x; q.hy = WIN.pick - 16 - Math.random() * heap * Math.max(.06, 1 - u * u);
    });
    ready = true; idleDrawn = false; maxV = 99;
  }

  function setPicker(i) { pickBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); }

  function showBubble(i) {
    const f = FRIENDS[i];
    bubble.textContent = `「${f.say}」`;
    const mobile = W < 760;
    const bw = bubble.offsetWidth || 240;
    let x = CX - S * (mobile ? .46 : .5), y = CY - S * .5 - (mobile ? 18 : 30);
    x = clamp(x, Math.max(WIN.x + 10, mobile ? 24 : 70), Math.max(WIN.x + 10, Math.min(W - bw - 16, WIN.x + WIN.w - bw - 10)));
    y = Math.max(WIN.y + (mobile ? 22 : 26), y);
    bubble.style.left = x + 'px'; bubble.style.top = y + 'px';
    bubble.classList.add('show');
  }
  const hideBubble = () => bubble.classList.remove('show');

  function go(i, opts = {}) {
    if (!ready) return;
    cur = (i + FRIENDS.length) % FRIENDS.length;
    setPicker(cur); hideBubble();
    lastAct = performance.now(); idleDrawn = false;
    if (reduce) { placeAt(shapes[cur]); bake = 1; state = 'baked'; draw(performance.now()); showBubble(cur); return; }
    state = 'word'; stateT = performance.now(); bakeTarget = 1; dinged = false;
    if (opts.intro) bake = 1;
    const kick = opts.intro ? 0 : 7;
    P.forEach(q => { const a = Math.random() * 6.283, s = Math.random() * kick; q.vx += Math.cos(a) * s; q.vy += Math.sin(a) * s - kick * .3; });
    if (!opts.intro) Sound.speak(FRIENDS[cur].word, FRIENDS[cur].f0, FRIENDS[cur].rate);
  }

  function placeAt(sh) { P.forEach((q, i) => { q.x = CX + sh.pts[i * 2]; q.y = CY + sh.pts[i * 2 + 1]; q.vx = q.vy = 0; }); }

  function update(now) {
    const t = now - stateT;
    let tgt = null, k = .06, damp = .82, grav = 0;
    if (state === 'word') {
      tgt = words[cur]; k = t < 500 ? lerp(.03, .09, t / 500) : .1; damp = .78;
      if (t > 1400) { state = 'crumble'; stateT = now; bakeTarget = 0; Sound.crunch(); P.forEach(q => { q.vx += (Math.random() - .5) * 3; q.vy -= Math.random() * 2.5; }); }
    } else if (state === 'crumble') {
      grav = .42; damp = .97;
      if (t > 300) { state = 'form'; stateT = now; }
    } else if (state === 'form' || state === 'baked') {
      tgt = shapes[cur];
      const tf = state === 'form' ? t : 9999;
      k = lerp(.02, .09, clamp(tf / 800)); damp = lerp(.85, .78, clamp(tf / 800));
      if (state === 'form' && t > 600) bakeTarget = 1;
      if (state === 'form' && bake > .985) { state = 'baked'; stateT = now; if (!dinged) { dinged = true; Sound.ding(); showBubble(cur); setTimeout(() => { if (state === 'baked') Sound.speak(FRIENDS[cur].say, FRIENDS[cur].f0, FRIENDS[cur].rate); }, 380); } }
    }
    if (state === 'word') bake = Math.min(1, bake + .05);
    else if (bakeTarget > bake) bake = Math.min(1, bake + .015); else bake = Math.max(0, bake - .05);

    const e = easeIO(seg(p, .03, .7));
    const R = Math.max(50, S * .13), R2 = R * R;
    let mv = 0;
    for (let i = 0; i < N; i++) {
      const q = P[i];
      if (tgt || e > 0) {
        let tx = tgt ? CX + tgt.pts[i * 2] : q.x, ty = tgt ? CY + tgt.pts[i * 2 + 1] : q.y;
        if (e > 0) { tx = lerp(tx, q.hx, e); ty = lerp(ty, q.hy, e); }
        const kk = e > 0 ? Math.max(k, .06) : k;
        q.vx += (tx - q.x) * kk; q.vy += (ty - q.y) * kk;
      }
      q.vy += grav;
      if (pActive) {
        const dx = q.x - px, dy = q.y - py, dd = dx * dx + dy * dy;
        if (dd < R2 && dd > .01) { const f = (1 - dd / R2) * 4.2, inv = 1 / Math.sqrt(dd); q.vx += dx * inv * f; q.vy += dy * inv * f; }
      }
      q.vx *= damp; q.vy *= damp; q.x += q.vx; q.y += q.vy;
      const a = Math.abs(q.vx) + Math.abs(q.vy); if (a > mv) mv = a;
    }
    maxV = mv;
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.save(); clipWin();
    const e = reduce ? 0 : easeIO(seg(p, .03, .7));
    const formed = reduce || state === 'baked' ? 1 : state === 'form' ? clamp((now - stateT) / 800) * .9 : 0;
    // オーブンの火
    const glow = Math.sin(Math.PI * clamp(bake)) * (state === 'form' ? 1 : 0) * (1 - e);
    if (glow > .02) {
      const g = ctx.createRadialGradient(CX, CY, S * .1, CX, CY, S * .78);
      g.addColorStop(0, `rgba(255,170,60,${.55 * glow})`); g.addColorStop(.6, `rgba(255,120,60,${.22 * glow})`); g.addColorStop(1, 'rgba(255,120,60,0)');
      ctx.fillStyle = g; ctx.fillRect(CX - S, CY - S, S * 2, S * 2);
    }
    // 影（スクロールが始まったらすぐ消す）
    const sa = formed * formed * (1 - seg(e, 0, .08));
    if (sa > .03 && shadow) { ctx.globalAlpha = .9 * sa; ctx.drawImage(shadow, CX - S / 2, CY - S / 2, shadow.width * S / Math.round(S), shadow.height * S / Math.round(S)); ctx.globalAlpha = 1; }
    // 粒子：色ごとに1回のfill
    const st = Math.round(clamp(bake) * STEPS);
    const tones = (state === 'word' || state === 'crumble') && !reduce ? words[cur].tone : shapes[cur].tone;
    for (let b = 0; b < 6; b++) {
      ctx.beginPath();
      for (let i = 0; i < N; i++) { if (tones[i] !== b) continue; const q = P[i], z = q.sz; ctx.rect(q.x - z / 2, q.y - z / 2, z, z); }
      ctx.fillStyle = PAL[b][st]; ctx.fill();
    }
    // 刻印：粒だけだと字がつぶれるので、焼き上がりに型押しの文字を重ねる
    const ink = (state === 'baked' || reduce ? 1 : state === 'form' ? clamp((now - stateT - 700) / 500) : 0) * (1 - seg(e, 0, .1));
    if (ink > .02) {
      const f = FRIENDS[cur], len = [...f.word].length, fs = S * (len <= 3 ? .155 : len <= 4 ? .13 : .1), ty = CY + S * .29;
      ctx.font = `400 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.globalAlpha = ink * .85; ctx.fillStyle = '#fbe2b2'; ctx.fillText(f.word, CX - fs * .04, ty - fs * .05);
      ctx.globalAlpha = ink; ctx.lineWidth = fs * .08; ctx.strokeStyle = '#5a2f0c'; ctx.strokeText(f.word, CX, ty);
      ctx.fillStyle = '#6e3c12'; ctx.fillText(f.word, CX, ty);
      ctx.globalAlpha = 1;
    }
    // 湯気
    if (!reduce && state === 'form' && bake > .1 && bake < .95 && Math.random() < .6) {
      steam.push({ x: CX + (Math.random() - .5) * S * .7, y: CY - S * .1 + (Math.random() - .5) * S * .5, life: 1, r: 2 + Math.random() * 3 });
    }
    ctx.fillStyle = '#fff';
    for (let i = steam.length - 1; i >= 0; i--) {
      const s = steam[i]; s.y -= 1.1; s.x += Math.sin(now * .004 + i) * .5; s.life -= .018;
      if (s.life <= 0) { steam.splice(i, 1); continue; }
      ctx.globalAlpha = s.life * .7; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.6 - s.life), 0, 6.283); ctx.fill();
    }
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
    ctx.restore();
  }

  function loop(now) {
    if (!running) return;
    p = lerp(p, pT, .14); if (Math.abs(p - pT) < .0005) p = pT;
    box.style.setProperty('--p', p.toFixed(4));
    if (p > .3) hideBubble();
    if (state === 'baked' && p < .03 && now - lastAct > 7200 && !pActive) go(cur + 1);
    // 焼き上がって止まっているあいだは描き直さない（負荷0）
    const still = state === 'baked' && !pActive && p === pT && p < .001 && maxV < .03 && !steam.length && !crumbs.length && bake >= 1;
    if (still) { if (!idleDrawn) { draw(now); idleDrawn = true; } }
    else { idleDrawn = false; update(now); draw(now); }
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

  let lpx = 0, lpy = 0;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    px = e.clientX - r.left; py = e.clientY - r.top; pActive = true;
    const sp = Math.hypot(px - lpx, py - lpy); lpx = px; lpy = py;
    if (!reduce && state === 'baked' && sp > 5 && Math.hypot(px - CX, py - CY) < S * .47 && crumbs.length < 160) {
      for (let i = 0, n = Math.min(4, sp / 6 | 0); i < n; i++) {
        crumbs.push({ x: px + (Math.random() - .5) * 20, y: py + (Math.random() - .5) * 20, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3,
          z: 2 + Math.random() * 4, c: Math.random() < .6 ? 0 : 1, life: 1, floor: WIN.pick - 6 - Math.random() * 10 });
      }
    }
  });
  box.addEventListener('pointerleave', () => { pActive = false; px = py = -9999; });
  box.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { pActive = false; px = py = -9999; } });
  $('#fvHit').addEventListener('click', () => go(cur + 1));
  pickBtns.forEach(b => b.addEventListener('click', () => go(+b.dataset.i)));

  async function initFV() {
    faces = await loadFaces();
    // フォントを待たずに始める（代替書体で描き、読み込み後に差しかえる）
    await Promise.race([document.fonts.load(`400 80px "Mochiy Pop One"`, 'ガオーペタなんで？むかし'), new Promise(r => setTimeout(r, 250))]).catch(() => {});
    const fontOk = document.fonts.check(`400 80px "Mochiy Pop One"`, 'ガオー');
    build();
    if (reduce) { placeAt(shapes[0]); bake = 1; state = 'baked'; draw(performance.now()); showBubble(0); }
    else { go(0, { intro: true }); onScroll(); setRun(); }
    if (!fontOk) document.fonts.load(`400 80px "Mochiy Pop One"`, 'ガオーペタなんで？むかし').then(() => {
      build(); if (reduce || state === 'baked') { placeAt(shapes[cur]); draw(performance.now()); }
    }).catch(() => {});
  }

  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (!ready) return;
      build();
      if (reduce || state === 'baked') { placeAt(shapes[cur]); draw(performance.now()); showBubble(cur); }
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
  function applyColor(r, hop) {
    colorsSec.style.setProperty('--box', r.dataset.c);
    colorName.textContent = r.value; colorNote.textContent = r.dataset.note;
    if (hop && !reduce) { colorToy.classList.remove('hop'); void colorToy.getBoundingClientRect(); colorToy.classList.add('hop'); }
  }
  $$('input[name="color"]').forEach(r => r.addEventListener('change', () => { applyColor(r, true); syncOrderColor(r.value); }));
  // 注文フォームで色を変えたら、色のセクションも同じ色にする（双方向）
  function syncSectionColor(v) { const r = $(`input[name="color"][value="${v}"]`); if (r && !r.checked) { r.checked = true; applyColor(r, false); } }

  /* ================= 注文（デモ） ================= */
  const form = $('#order'), total = $('#total'), msg = $('#orderMsg'), buyToy = $('#buyToy');
  const COL = { ももいろ: '#ef4f87', おひさま: '#ffc93c', そらいろ: '#43c4e8', りんご: '#f0544f', はっぱ: '#31b86b', よぞら: '#8c5bc4' };
  const calc = () => {
    const q = +form.qty.value, extra = form.extra.checked ? 1200 : 0, gift = form.gift.checked ? 300 * q : 0;
    const sum = 6980 * q + extra + gift;
    total.textContent = sum.toLocaleString('ja-JP');
    buyToy.style.setProperty('--box', COL[form.oc.value]);
    return sum;
  };
  form.addEventListener('change', e => { if (e.target.name === 'oc') syncSectionColor(e.target.value); calc(); msg.textContent = ''; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const sum = calc();
    msg.textContent = `デザインサンプルのため、注文は送信されません（${form.oc.value}・${form.qty.value}台・${sum.toLocaleString('ja-JP')}円）。`;
  });
  calc();
  function syncOrderColor(v) { const o = form.querySelector(`input[name="oc"][value="${v}"]`); if (o) { o.checked = true; calc(); } }

  /* ================= メニュー ================= */
  const menuBtn = $('#menuBtn'), nav = $('#nav');
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }));
})();
