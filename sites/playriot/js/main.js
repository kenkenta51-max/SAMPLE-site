/* PLAYRIOT — 棚の背表紙を抜くと、ピクセルに弾けて試遊台に組み直される */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeO = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const yenH = n => yen(n).replace(',', '<span class="cm">,</span>');

  /* ---------------- データ ---------------- */
  const GAMES = [
    { id: 'shinkai', title: '深海ラジオ', genre: 'アドベンチャー', g: 'adv', players: '1人', time: 'クリアまで約8時間', price: 2640, c: '#2a4ba8', t: '#f3eee3', img: 'game-shinkai', staff: '宵田', played: '11時間', short: false, multi: false, calm: true,
      pop: 'ラジオの雑音に、ときどき人の声が混じる。夜中にヘッドホンで遊んでほしい1本。' },
    { id: 'neko', title: 'ねこ配達便', genre: 'パズル', g: 'pzl', players: '1人', time: '1面 約10分', price: 1980, c: '#e7ae36', t: '#201e1a', img: 'game-neko', staff: '小森', played: '14時間', short: true, multi: false, calm: true,
      pop: '坂道で荷物が転がるたび、猫がちょっと振り返る。その顔が見たくて全面やりました。' },
    { id: 'yusha', title: '10秒勇者', genre: 'アクション', g: 'act', players: '1人', time: '1面 10秒×120面', price: 1500, c: '#d2401f', t: '#f3eee3', img: 'game-yusha', staff: '遊佐', played: '22時間', short: true, multi: false, calm: false,
      pop: '失敗してもすぐ次が始まるので、気づくと1時間。全面クリア済み、最終面のタイムは今も更新中。' },
    { id: 'pan', title: '迷路パン屋', genre: 'パズル', g: 'pzl', players: '1〜2人', time: '1面 約5分', price: 1800, c: '#f0927c', t: '#201e1a', img: 'game-pan', staff: '小森', played: '9時間', short: true, multi: true, calm: false,
      pop: '2人で遊ぶと、オーブンの前で必ず渋滞します。けんかにならない、ちょうどいい難しさ。' },
    { id: 'golf', title: '月面ゴルフ', genre: 'スポーツ', g: 'spt', players: '1〜4人', time: '1ラウンド 約20分', price: 2200, c: '#efe6d3', t: '#201e1a', img: 'game-golf', staff: '遊佐', played: '12時間', short: true, multi: true, calm: false,
      pop: '重力が6分の1なので、いちばん難しいのはパター。4人だと全員が宇宙へ打ち出します。' },
    { id: 'kage', title: '影ふみ', genre: 'アクション', g: 'act', players: '1人', time: 'クリアまで約6時間', price: 2400, c: '#1f5e6e', t: '#f3eee3', img: 'game-kage', staff: '宵田', played: '7時間', short: false, multi: false, calm: false,
      pop: '影からはみ出すと見つかる、それだけのルール。夕方の路地の色がずっと続くのがいい。' },
    { id: 'ressha', title: 'あおぞら列車', genre: 'シミュレーション', g: 'sim', players: '1人', time: '終わりなし', price: 3080, c: '#4c9f82', t: '#201e1a', img: 'game-ressha', staff: '小森', played: '31時間', short: false, multi: false, calm: true,
      pop: '島と島を線路でつなぐだけ。急がなくていいゲームが欲しい日のための1本です。' },
    { id: 'kaeru', title: 'カエル会議', genre: 'パーティ', g: 'pty', players: '2〜4人', time: '1回 約15分', price: 2980, c: '#7e8b3a', t: '#f3eee3', img: 'game-kaeru', staff: '遊佐', played: '13時間', short: true, multi: true, calm: false,
      pop: 'サイコロで決まった議題を、カエルが本気で話し合う。声に出して遊ぶと3倍おもしろい。' }
  ];
  const BACK = [
    { id: 'yofuka', title: '夜更かし探偵', genre: 'アドベンチャー', g: 'adv', players: '1人', time: 'クリアまで約12時間', price: 2860, c: '#2b2925', t: '#e7ae36', short: false, multi: false, calm: false },
    { id: 'pocket', title: 'ポケットの宇宙', genre: 'シミュレーション', g: 'sim', players: '1人', time: '終わりなし', price: 1650, c: '#1f6e8c', t: '#f3eee3', short: false, multi: false, calm: true },
    { id: 'noise', title: 'ノイズの森', genre: 'アドベンチャー', g: 'adv', players: '1人', time: 'クリアまで約5時間', price: 1980, c: '#6f8f5e', t: '#f3eee3', short: false, multi: false, calm: true },
    { id: 'bancho', title: 'ピクセル番長', genre: 'アクション', g: 'act', players: '1〜2人', time: 'クリアまで約4時間', price: 1320, c: '#b5482c', t: '#f3eee3', short: false, multi: true, calm: false },
    { id: 'bloom', title: 'ビットブルーム', genre: 'パズル', g: 'pzl', players: '1人', time: '1面 約3分', price: 980, c: '#f2c3b2', t: '#201e1a', short: true, multi: false, calm: true },
    { id: 'sento', title: '銭湯ダンジョン', genre: 'RPG', g: 'rpg', players: '1人', time: 'クリアまで約15時間', price: 2750, c: '#5b8fb8', t: '#201e1a', short: false, multi: false, calm: true },
    { id: 'amayado', title: '雨宿りカード', genre: 'カード', g: 'card', players: '1〜2人', time: '1回 約20分', price: 1430, c: '#d9c27a', t: '#201e1a', short: true, multi: true, calm: true },
    { id: 'toudai', title: '灯台守の手紙', genre: 'アドベンチャー', g: 'adv', players: '1人', time: 'クリアまで約6時間', price: 1760, c: '#c9a24a', t: '#201e1a', short: false, multi: false, calm: true },
    { id: 'yuki', title: '逆さ雪合戦', genre: 'アクション', g: 'act', players: '1〜2人', time: '1試合 約3分', price: 1100, c: '#a8bcb0', t: '#201e1a', short: true, multi: true, calm: false },
    { id: 'shuden', title: '終電ラリー', genre: 'レース', g: 'spt', players: '1〜4人', time: '1レース 約3分', price: 2090, c: '#3e5a50', t: '#f3eee3', short: true, multi: true, calm: false }
  ];
  const ALL = [...GAMES, ...BACK];
  const byId = Object.fromEntries(ALL.map(g => [g.id, g]));

  const STAFF = [
    { name: '宵田', role: '店長', photo: 'staff-yoida', alt: '脚立のそばで、棚にゲームのパッケージを差していく店長の宵田', shelf: '物語と、夜ふかしの棚', count: 64, word: '夜の1時に始めて、気づいたら朝になっている物語を探しています。',
      av: ['..HHHH..', '.HHHHHH.', '.HFFFFH.', '.GGFFGG.', '.FFFFFF.', '..FMMF..', '..SSSS..', '.SSSSSS.', 'SSSSSSSS', 'SSSSSSSS'],
      pal: { H: '#201e1a', F: '#efc49b', G: '#201e1a', M: '#b5482c', S: '#2a4ba8' },
      picks: [['yofuka', '依頼人が全員うそをつく探偵もの。メモ帳を手元に置いて遊んでください。'], ['toudai', '嵐の夜に届く手紙を、灯台の明かりで読み解く。最後の1通で、声が出ました。'], ['noise', '森の音だけを頼りに道を探す。目を閉じたくなる、ふしぎな5時間。']] },
    { name: '遊佐', role: 'アクション担当', photo: 'staff-yusa', alt: '試遊台のブラウン管に向かって、コントローラーを握る遊佐', shelf: 'アクションと、手に汗の棚', count: 88, word: 'うまくなっていくのが、自分の指でわかるゲームが好きです。',
      av: ['..CCCC..', '.CCCCCCC', '.HFFFFH.', '.FEFFEF.', '.FFFFFF.', '..FMMF..', '..SSSS..', '.SSSSSS.', 'SSSSSSSS', 'SSSSSSSS'],
      pal: { C: '#d2401f', H: '#201e1a', F: '#e8b48a', E: '#201e1a', M: '#7a2e1c', S: '#e7ae36' },
      picks: [['bancho', 'ボタン2つだけの殴り合い。説明書を読まずに始められます。'], ['yuki', '天井から雪玉が降ってくる2人対戦。反射神経より、読み合いで勝てます。'], ['shuden', '終電までに家に着けるかを競うレース。閉店前によく遊んでいます。']] },
    { name: '小森', role: 'のんびり担当', photo: 'staff-komori', alt: 'レジカウンターで、黄色い値札にひとことを書く小森', shelf: 'のんびりと、ふたり用の棚', count: 51, word: '勝ち負けより、隣の人と笑えたかどうかで選んでいます。',
      av: ['..HHHH..', '.HHHHHH.', 'HHFFFFHH', 'HFEFFEFH', 'HFFFFFFH', 'HHFMMFHH', '..SSSS..', '.SSSSSS.', 'SSSSSSSS', 'SSSSSSSS'],
      pal: { H: '#6b4a32', F: '#f2cfa6', E: '#201e1a', M: '#b5482c', S: '#4c9f82' },
      picks: [['pocket', '手のひらサイズの宇宙を育てる。放っておいても星が増えていきます。'], ['sento', '銭湯の地下にダンジョン。湯上がりで体力が全回復するのが妙にうれしい。'], ['amayado', '雨がやむまでの間に遊ぶ2人用カード。ルールは5分で覚えられます。']] }
  ];

  const avatarSVG = (rows, pal) => {
    let r = '';
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>`; }));
    return `<svg viewBox="0 0 8 10" aria-hidden="true" shape-rendering="crispEdges">${r}</svg>`;
  };
  const spineHTML = (g, cls = '') => `<span class="spine ${cls}" style="--c:${g.c};--t:${g.t}">${g.title.replace('10', '<span class="tcy">10</span>')}</span>`;

  /* ---------------- ヘッダー・メニュー ---------------- */
  const hd = $('#hd'), menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    document.body.classList.toggle('menu-open', open);
  });
  $$('#gnav a').forEach(a => a.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'メニューを開く'); document.body.classList.remove('menu-open');
  }));

  /* ---------------- 取り置き ---------------- */
  const keep = new Set();
  function renderKeep() {
    $('#keepCount').textContent = keep.size; $('#keepCount2').textContent = keep.size;
    const ul = $('#keepList');
    ul.innerHTML = keep.size ? [...keep].map(id => { const g = byId[id]; return `<li><span>${g.title}</span><b>${yenH(g.price)}</b></li>`; }).join('') +
      `<li class="rk-sum"><span>合計</span><b>${yenH([...keep].reduce((s, id) => s + byId[id].price, 0))}</b></li>`
      : '<li class="rk-empty">「今週の棚」の「取り置く」を押すと、ここに入ります。</li>';
    $$('.keep-btn').forEach(b => { const on = keep.has(b.dataset.id); b.setAttribute('aria-pressed', on); b.textContent = on ? '取り置き中' : '取り置く'; });
    hd.classList.toggle('has-keep', keep.size > 0);
  }

  /* ---------------- 今週の棚（横に流れる棚） ---------------- */
  const track = $('#shelfTrack');
  track.innerHTML = GAMES.map((g, i) => `
    <li class="case" id="g-${g.id}" style="--c:${g.c};--t:${g.t}">
      <figure class="case-screen"><img src="assets/img/${g.img}.webp" alt="『${g.title}』のプレイ画面" width="1400" height="875" loading="lazy" decoding="async"></figure>
      <div class="case-body">
        <p class="case-genre"><span class="case-no">${String(i + 1).padStart(2, '0')}</span>${g.genre}</p>
        <h3 class="case-title">${g.title}</h3>
        <dl class="case-spec"><div><dt>人数</dt><dd>${g.players}</dd></div><div><dt>遊ぶ時間</dt><dd>${g.time}</dd></div></dl>
        <div class="case-pop"><p>${g.pop}</p><span class="case-sign">${g.staff}</span></div>
        <div class="case-foot">
          <p class="price-tag"><b>${yenH(g.price)}</b><small>税込</small><span>店員が遊んだ時間 ${g.played}</span></p>
          <button class="keep-btn" type="button" data-id="${g.id}" aria-pressed="false">取り置く</button>
        </div>
      </div>
    </li>`).join('');
  track.addEventListener('click', e => {
    const b = e.target.closest('.keep-btn'); if (!b) return;
    const id = b.dataset.id; keep.has(id) ? keep.delete(id) : keep.add(id); renderKeep();
  });

  const shelfSec = $('#shelf'), shelfView = $('#shelfView'), shelfBar = $('#shelfBar'), shelfNow = $('#shelfNow');
  let pinMode = false, maxX = 0;
  function layoutShelf() {
    pinMode = innerWidth >= 900 && !reduce && !/[?&]flat/.test(location.search);
    document.body.classList.toggle('shelf-pin-on', pinMode);
    track.style.transform = '';
    if (pinMode) {
      maxX = Math.max(0, track.scrollWidth - shelfView.clientWidth);
      shelfSec.style.height = (innerHeight + maxX) + 'px';
    } else { shelfSec.style.height = ''; maxX = 0; }
    shelfScroll();
  }
  function shelfScroll() {
    let p;
    if (pinMode) {
      const r = shelfSec.getBoundingClientRect();
      p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      track.style.transform = `translate3d(${-p * maxX}px,0,0)`;
    } else {
      const m = shelfView.scrollWidth - shelfView.clientWidth;
      p = m > 0 ? shelfView.scrollLeft / m : 0;
    }
    shelfBar.style.transform = `scaleX(${.08 + p * .92})`;
    shelfNow.textContent = Math.min(8, Math.round(p * 7) + 1);
  }
  shelfView.addEventListener('scroll', shelfScroll, { passive: true });
  function shelfStep(dir) {
    const cur = +shelfNow.textContent - 1, next = clamp(cur + dir, 0, 7);
    if (pinMode) {
      const top = shelfSec.offsetTop + (next / 7) * (shelfSec.offsetHeight - innerHeight);
      scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      const el = track.children[next];
      shelfView.scrollTo({ left: el.offsetLeft - track.children[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  $('#shelfPrev').addEventListener('click', () => shelfStep(-1));
  $('#shelfNext').addEventListener('click', () => shelfStep(1));

  /* ---------------- 店員の推し ---------------- */
  $('#staffList').innerHTML = STAFF.map(s => `
    <article class="st">
      <figure class="st-photo">
        <img src="assets/img/${s.photo}.webp" alt="${s.alt}" width="1024" height="1536" loading="lazy" decoding="async">
        <div class="st-av">${avatarSVG(s.av, s.pal)}</div>
      </figure>
      <div class="st-who">
        <h3 class="st-name">${s.name}<small>${s.role}</small></h3>
        <p class="st-shelf">${s.shelf}</p>
        <p class="st-count">今年遊んだ本数<b>${s.count}</b>本</p>
        <p class="st-word">${s.word}</p>
      </div>
      <ol class="st-picks">${s.picks.map(([id, why]) => { const g = byId[id]; return `
        <li>${spineHTML(g, 'spine--s')}
          <div class="sp-body"><h4 class="sr-only">${g.title}</h4><p class="sp-genre">${g.genre}／${g.players}</p><p>${why}</p></div>
          <p class="sp-meta"><span>${g.time}</span><b>${yenH(g.price)}</b></p>
        </li>`; }).join('')}</ol>
    </article>`).join('');

  /* ---------------- 気分で探す ---------------- */
  const GENRES = [['all', 'ぜんぶ'], ['act', 'アクション'], ['pzl', 'パズル'], ['adv', 'アドベンチャー'], ['sim', 'シミュレーション'], ['pty', 'パーティ'], ['spt', 'スポーツ・レース'], ['rpg', 'RPG'], ['card', 'カード']];
  const CONDS = [['short', '30分で一区切り'], ['multi', '2人以上で遊べる'], ['calm', 'ゆっくり遊べる']];
  let fGenre = 'all'; const fCond = new Set();
  $('#genreChips').innerHTML = GENRES.map(([k, l]) => `<button type="button" class="chip" data-g="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('');
  $('#condChips').innerHTML = CONDS.map(([k, l]) => `<button type="button" class="chip chip--cond" data-c="${k}" aria-pressed="false">${l}</button>`).join('');
  $('#miniShelf').innerHTML = ALL.map(g => spineHTML(g, 'spine--m')).join('');
  const miniSpines = $$('#miniShelf .spine');
  function filter() {
    const hits = ALL.filter(g => (fGenre === 'all' || g.g === fGenre) && [...fCond].every(c => g[c]));
    ALL.forEach((g, i) => miniSpines[i].classList.toggle('is-hit', hits.includes(g)));
    $('#hitCount').textContent = hits.length;
    $('#hitList').innerHTML = hits.length ? hits.map(g => `<li><i style="background:${g.c}"></i><b>${g.title}</b><span>${g.genre}／${g.players}／${g.time}</span><em>${yenH(g.price)}</em>${g.img ? '<a href="#g-' + g.id + '" class="hl-new">今週の棚</a>' : ''}</li>`).join('')
      : '<li class="hl-none">この組み合わせは、いまは棚にありません。条件をひとつ外してみてください。</li>';
  }
  $('#genreChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    fGenre = b.dataset.g; $$('#genreChips .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); filter();
  });
  $('#condChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const k = b.dataset.c; fCond.has(k) ? fCond.delete(k) : fCond.add(k); b.setAttribute('aria-pressed', fCond.has(k)); filter();
  });
  filter();

  /* ---------------- 入荷のお知らせ（デモ） ---------------- */
  $('#notifyForm').addEventListener('submit', e => {
    e.preventDefault();
    const em = $('#notifyEmail'), msg = $('#notifyMsg');
    if (!em.value.trim()) { msg.textContent = 'メールアドレスを入れてください。'; msg.className = 'pc-msg is-err'; em.focus(); return; }
    if (!em.checkValidity()) { msg.textContent = 'メールアドレスの形をもう一度たしかめてください。'; msg.className = 'pc-msg is-err'; em.focus(); return; }
    msg.textContent = 'これはデザインサンプルのため、送信はしていません。実際のお店なら、次の入荷のときに1通届きます。'; msg.className = 'pc-msg is-ok';
  });

  /* ---------------- 画像の準備 ---------------- */
  const imgs = {};
  GAMES.forEach(g => { const im = new Image(); im.decoding = 'async'; im.src = `assets/img/${g.img}.webp`; imgs[g.id] = im; });
  const ready = g => imgs[g.id].complete && imgs[g.id].naturalWidth > 0;
  const whenImg = g => ready(g) ? Promise.resolve() : new Promise(r => { imgs[g.id].addEventListener('load', r, { once: true }); imgs[g.id].addEventListener('error', r, { once: true }); });

  /* ================================================================
     FV：棚 → 背表紙を抜く → ピクセルに弾ける → 試遊台で組み直る
     ================================================================ */
  const fv = $('#fv'), cv = $('#fvCanvas'), ctx = cv.getContext('2d');
  const scrEl = $('#fvScreen'), spinesEl = $('#fvSpines'), tagEl = $('#fvTag'), railInfo = $('#railInfo');
  const SCREEN_BG = '#0b1112';
  const FILL = ['#3b4a52', '#26343a', '#4f6b73', '#c9d4d2', '#1d2a44', '#7a2f25', '#2b2925', '#8fa8a6', '#5a5f3a', '#d9c27a'];
  let W = 0, H = 0, dpr = 1, mobile = false;
  let S = { x: 0, y: 0, w: 0, h: 0 }, GW = 80, GH = 50, cell = 6;
  let board = 0, spines = [], cur = null, prev = null;
  let parts = [], back = [], gridCol = [], gridStr = [];
  let gx, gy, gvx, gvy; // 試遊画面の各ピクセルのずれ（ホバーで揺れる）
  let phase = 'boot', phaseT = 0, t0 = performance.now(), running = false, inView = true;
  let ptr = { x: -9999, y: -9999, on: false }, scrollP = 0, scrollPT = 0, lastBuild = 0;

  // 乱数（レイアウトを毎回同じにする）
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const shade = (h, k) => { const [r, g, b] = hexRGB(h); const f = v => Math.round(clamp(v * k, 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; };

  /* --- 背表紙を1本、オフスクリーンに描く --- */
  function paintSpine(s) {
    const c = document.createElement('canvas'), pw = Math.ceil(s.w * dpr), ph = Math.ceil(s.h * dpr);
    c.width = pw; c.height = ph;
    const o = c.getContext('2d'); o.scale(dpr, dpr);
    const w = s.w, h = s.h;
    o.fillStyle = '#201e1a'; o.fillRect(0, 0, w, h);
    o.fillStyle = s.c; o.fillRect(1.5, 1.5, w - 3, h - 3);
    if (s.game) {
      // 上の帯とピクセルの紋章
      o.fillStyle = s.t; o.globalAlpha = .9; o.fillRect(1.5, 1.5, w - 3, Math.round(w * .55));
      o.globalAlpha = 1; o.fillStyle = s.c;
      const u = Math.max(2, Math.round(w / 12)), cx = w / 2 - u * 1.5, cy = 1.5 + w * .275 - u * 1.5;
      [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 2], [2, 2]].forEach(([a, b], i) => { if ((s.seed >> i) & 1 || i === 2) o.fillRect(cx + a * u, cy + b * u, u, u); });
      // タイトル（縦組み）
      const chars = [...s.game.title.replace('10', '①')], avail = h - w * .55 - (mobile ? 6 : w * .62 + 10);
      const fs = Math.floor(Math.min(w * (mobile ? .46 : .42), avail / (chars.length * 1.08 + .3)));
      o.fillStyle = s.t; o.textAlign = 'center'; o.textBaseline = 'middle';
      o.font = `${fs}px "DotGothic16","IBM Plex Sans JP",sans-serif`;
      let y = 1.5 + w * .55 + fs * .95;
      chars.forEach(ch => {
        if (ch === '①') { o.font = `${Math.round(fs * .62)}px "DotGothic16",sans-serif`; o.fillText('10', w / 2, y); o.font = `${fs}px "DotGothic16","IBM Plex Sans JP",sans-serif`; }
        else o.fillText(ch, w / 2, y);
        y += fs * 1.08;
      });
      // 下の番号帯
      if (!mobile) {
      o.fillStyle = '#201e1a'; o.fillRect(1.5, h - w * .62, w - 3, 1.5);
      o.font = `${Math.round(w * .24)}px "DotGothic16",monospace`; o.fillStyle = s.t;
      o.fillText(String(s.no).padStart(3, '0'), w / 2, h - w * .32);
      }
    } else {
      // 名前のない在庫（細い帯だけ）
      o.fillStyle = 'rgba(32,30,26,.28)';
      o.fillRect(1.5, h * .12, w - 3, 2); o.fillRect(1.5, h * .85, w - 3, 2);
      if (s.seed & 1) { o.fillStyle = 'rgba(243,238,227,.35)'; o.fillRect(w * .3, h * .3, w * .4, h * .34); }
    }
    // 右側の陰
    o.fillStyle = 'rgba(32,30,26,.16)'; o.fillRect(w - 1.5 - w * .14, 1.5, w * .14, h - 3);
    s.cnv = c;
    // 弾ける元になるピクセル（色つきの点）
    const step = Math.max(2, Math.round(w / (mobile ? 9 : 12)));
    const data = o.getImageData(0, 0, pw, ph).data; s.pts = [];
    for (let yy = step / 2; yy < h; yy += step) for (let xx = step / 2; xx < w; xx += step) {
      const i = (Math.floor(yy * dpr) * pw + Math.floor(xx * dpr)) * 4;
      s.pts.push([xx, yy, `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`]);
    }
  }

  /* --- レイアウト --- */
  function build() {
    const r = fv.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    mobile = W < 760;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sr = scrEl.getBoundingClientRect();
    S = { x: sr.left - r.left, y: sr.top - r.top, w: sr.width, h: sr.height };
    GW = mobile ? 50 : W < 1200 ? 72 : 84; GH = Math.round(GW * S.h / S.w); cell = S.w / GW;
    const n = GW * GH;
    gx = new Float32Array(n); gy = new Float32Array(n); gvx = new Float32Array(n); gvy = new Float32Array(n);

    // 棚
    const rail = $('#fvRail').getBoundingClientRect();
    board = rail.top - r.top - (mobile ? 12 : 16);
    const pad = mobile ? 12 : 40, left = pad, right = W - pad;
    seed = 11; spines = [];
    if (mobile) {
      const gap = 2, sw = (right - left - gap * (GAMES.length - 1)) / GAMES.length;
      const tall = clamp(board - $('.fv-cta').getBoundingClientRect().bottom + r.top - 26, 120, 250);
      GAMES.forEach((g, i) => spines.push({ x: left + i * (sw + gap), w: sw, h: tall * (.86 + rnd() * .14), c: g.c, t: g.t, game: g, no: 30 + i * 13, seed: (rnd() * 255) | 0 }));
    } else {
      const sw = W < 1200 ? 42 : W >= 2200 ? 62 : W >= 1700 ? 54 : 48, total = right - left, k = sw / 48;
      let items = [], x = 0, gi = 0;
      const slots = GAMES.length, every = total / slots;
      while (x < total - 18) {
        const target = gi < slots ? every * gi + every * (.35 + (gi % 3) * .18) : Infinity;
        if (x >= target - 4 && gi < slots) { items.push({ w: sw, game: GAMES[gi++] }); x += sw + 3; continue; }
        const fw = Math.round((18 + rnd() * 22) * Math.max(1, k));
        if (x + fw > total) break;
        items.push({ w: fw, game: null }); x += fw + 3;
      }
      const lim = Math.max($('.fv-cta').getBoundingClientRect().bottom, $('#fvCap').getBoundingClientRect().bottom) - r.top;
      const tall = clamp(board - 22 - lim, 150, W >= 2200 ? 390 : W >= 1700 ? 330 : 300);
      items.forEach((it, i) => {
        const g = it.game;
        spines.push({ x: left + items.slice(0, i).reduce((s, q) => s + q.w + 3, 0), w: it.w, h: (g ? tall * (.9 + rnd() * .1) : tall * (.62 + rnd() * .34)),
          c: g ? g.c : FILL[(rnd() * FILL.length) | 0], t: g ? g.t : '#201e1a', game: g, no: 20 + i * 7, seed: (rnd() * 255) | 0 });
      });
    }
    spines.forEach((s, i) => { s.i = i; s.lift = 0; s.liftT = 0; s.out = 0; s.present = true; s.drop = 0; s.lean = 0; paintSpine(s); });

    // ボタン（キーボード・タップ用。背表紙に重ねる）
    spinesEl.innerHTML = '';
    spines.forEach(s => {
      if (!s.game) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'spine-hit'; b.dataset.i = s.i;
      b.style.cssText = `left:${s.x - 1}px;width:${s.w + 2}px;top:${board - s.h}px;height:${s.h}px`;
      b.setAttribute('aria-label', `『${s.game.title}』を棚から抜いて試遊台に映す（${s.game.genre}・${yen(s.game.price)}）`);
      s.btn = b; spinesEl.appendChild(b);
    });
    lastBuild = performance.now();
  }

  /* --- 試遊画面の色をサンプリング --- */
  const sampler = document.createElement('canvas'), sctx = sampler.getContext('2d', { willReadFrequently: true });
  function sample(g) {
    sampler.width = GW; sampler.height = GH;
    const out = [], str = [];
    try {
      sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(imgs[g.id], 0, 0, GW, GH);
      const d = sctx.getImageData(0, 0, GW, GH).data;
      for (let i = 0; i < GW * GH; i++) { out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); str.push(`rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`); }
    } catch (e) {
      const [r, gg, b] = hexRGB(g.c);
      for (let i = 0; i < GW * GH; i++) { const k = .6 + ((i % GW) / GW) * .5; out.push([r * k, gg * k, b * k]); str.push(`rgb(${r * k | 0},${gg * k | 0},${b * k | 0})`); }
    }
    return { col: out, str };
  }

  /* --- キャプション --- */
  function caption(g, state) {
    $('#capState').textContent = state;
    $('#capTitle').textContent = g ? g.title : '　';
    $('#capMeta').textContent = g ? `${g.genre}／${g.players}／${yen(g.price)}` : '';
    $('#capPop').textContent = g ? `${g.staff}：${g.pop}` : '';
    $('#fvCap').classList.toggle('is-on', !!g);
  }

  /* --- 抜く --- */
  let busy = false, queued = 0; const recent = [];
  const pullBtn = $('#pullRandom'), pullLbl = pullBtn.querySelector('span');
  function pullUI(on) {
    pullBtn.classList.toggle('is-wait', on); pullBtn.setAttribute('aria-busy', on);
    pullLbl.textContent = on ? (queued > 0 ? `次の${queued}本も抜きます…` : '画面を組み直しています…') : '今夜の1本を引き抜く';
  }
  function settle() {
    phase = 'idle'; busy = false; pullUI(false);
    if (queued > 0) { queued--; setTimeout(randomPull, 260); }
  }
  async function pull(s, opts = {}) {
    if (!s || !s.game || (cur && s === cur && phase !== 'boot')) return;
    if (busy && !opts.force) return;
    busy = true;
    const g = s.game;
    recent.unshift(g.id); recent.length = Math.min(recent.length, 3);
    pullUI(true);
    const old = cur; prev = old; cur = s;
    spines.forEach(q => q.btn && q.btn.setAttribute('aria-pressed', q === s));
    caption(g, opts.first ? '今週のスタッフおすすめ' : '棚から抜きました');
    await whenImg(g);
    const smp = sample(g); gridCol = smp.col; gridStr = smp.str;
    gx.fill(0); gy.fill(0); gvx.fill(0); gvy.fill(0);

    if (reduce) {
      if (old) old.present = true;
      s.present = false; caption(g, '試遊中'); settle(); drawFrame(performance.now()); return;
    }
    // 1) 前の1本：画面のピクセルが棚の元の場所へ戻っていく
    back = [];
    if (old) {
      const stride = mobile ? 3 : 2;
      for (let yy = 0; yy < GH; yy += stride) for (let xx = 0; xx < GW; xx += stride) {
        const k = yy * GW + xx, src = old.pts[(k * 7) % old.pts.length];
        back.push({ x: S.x + (xx + .5) * cell, y: S.y + (yy + .5) * cell, vx: (Math.random() - .5) * 3, vy: -Math.random() * 3,
          tx: old.x + src[0], ty: board - old.h + src[1], c: old.cache ? old.cache[k] : '#888', c2: src[2], sz: cell * stride * .8, d: Math.random() * 260, done: false });
      }
      old.returning = true;
    }
    // 2) 抜いた1本：持ち上がる → 弾ける
    phase = 'lift'; phaseT = performance.now(); s.out = 0;
  }

  function burst(s) {
    parts = [];
    const pts = s.pts, top = board - s.h - s.h * .42, n = GW * GH;
    for (let k = 0; k < n; k++) {
      const src = pts[(k * 13) % pts.length], xx = k % GW, yy = (k / GW) | 0;
      const sx = s.x + src[0] + (Math.random() - .5) * 2, sy = top + src[1];
      const ang = Math.random() * Math.PI * 2, sp = (2 + Math.random() * 7) * (mobile ? .55 : 1);
      parts.push({ x: sx, y: sy, vx: Math.cos(ang) * sp * .8, vy: Math.sin(ang) * sp - 4,
        tx: S.x + xx * cell, ty: S.y + yy * cell, c: src[2], c2: gridStr[k], k, flip: false, sz: Math.max(2, s.w / 10),
        d: 180 + Math.random() * 260 + (Math.abs(xx - GW / 2) / GW) * 200, done: false, d0: 0 });
    }
    s.present = false;
  }

  /* --- 1フレーム --- */
  function syncHit(s) {
    if (!s.btn) return;
    const ly = Math.round(s.lift * (mobile ? 10 : 14) * 10) / 10, le = Math.round(s.lean * 1000) / 1000;
    if (s._ly === ly && s._le === le) return;
    s._ly = ly; s._le = le;
    s.btn.style.transform = `translateY(${-ly}px) rotate(${le}rad)`;
  }
  function drawShelf(now) {
    // 棚板
    ctx.fillStyle = '#050808'; ctx.fillRect(0, board, W, mobile ? 12 : 16);
    ctx.fillStyle = '#56656a'; ctx.fillRect(0, board + 2, W, mobile ? 8 : 11);
    ctx.fillStyle = 'rgba(230,239,236,.55)'; ctx.fillRect(0, board + 2, W, 2);
    const intro = now - t0;
    for (const s of spines) {
      // 差し込み（読み込み時）
      const delay = 60 + (s.i / spines.length) * 760, k = reduce ? 1 : clamp((intro - delay) / 360);
      if (k <= 0) continue;
      const a = Math.min(1, k * 3), drop = k < 1 ? 1 - easeOutBack(k) : 0;
      s.lift = lerp(s.lift, s.liftT, .25);
      let y = board - s.h - drop * (s.h * .9 + 60) - s.lift * (mobile ? 10 : 14);
      syncHit(s);
      if (s === cur && phase === 'lift') { y -= s.h * .42 * easeIO(clamp((now - phaseT) / 380)); }
      if (!s.present && !(s === cur && phase === 'lift')) {
        // 空いたスロット（影だけ）
        const sh = s.h * .96;
        ctx.save(); ctx.translate(s.x + s.w, board); if (s.lean > .001) ctx.rotate(s.lean);
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-s.w, -sh, s.w, sh);
        ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,239,236,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(-s.w + 1, -sh + 1, s.w - 2, sh - 2); ctx.setLineDash([]);
        if (s === cur && !s.returning && s.lean < .05) {
          const fs = Math.min(15, s.w * .36); ctx.font = `${fs}px "DotGothic16",monospace`; ctx.fillStyle = '#f2d13c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.globalAlpha = 1 - s.lean / .05;
          ['試', '遊', '中'].forEach((ch, j) => ctx.fillText(ch, -s.w / 2, -sh * .5 + (j - 1) * fs * 1.25));
          ctx.fillText('▲', -s.w / 2, -sh + fs * 1.2); ctx.globalAlpha = 1;
        }
        ctx.restore();
        continue;
      }
      if (s.drop > 0) { y -= s.drop; s.drop *= .82; if (s.drop < .3) s.drop = 0; }
      if (!s.cnv || !s.cnv.width || !s.cnv.height) continue;
      ctx.globalAlpha = a;
      if (s.lean > .001) {
        ctx.save(); ctx.translate(s.x + s.w, board); ctx.rotate(s.lean); ctx.drawImage(s.cnv, -s.w, y - board, s.w, s.h); ctx.restore();
      } else ctx.drawImage(s.cnv, s.x, y, s.w, s.h);
      ctx.globalAlpha = 1;
    }
  }

  function drawStatic(now, density) {
    ctx.fillStyle = SCREEN_BG; ctx.fillRect(S.x, S.y, S.w, S.h);
    const n = Math.round(GW * GH * density), c = cell;
    for (let i = 0; i < n; i++) {
      const v = 40 + Math.random() * 70 | 0; ctx.fillStyle = `rgb(${v},${v + 4},${v + 2})`;
      ctx.fillRect(S.x + ((Math.random() * GW) | 0) * c, S.y + ((Math.random() * GH) | 0) * c, c, c);
    }
    // 走査線のバー
    const by = S.y + ((now * .06) % S.h);
    ctx.fillStyle = 'rgba(243,238,227,.05)'; ctx.fillRect(S.x, by, S.w, cell * 3);
  }

  const pixC = document.createElement('canvas'), pixX = pixC.getContext('2d');
  function drawImagePix(g, cols) {
    const im = imgs[g.id];
    if (!S.w || !S.h || !cols || !im.naturalWidth) return;
    if (cols >= GW * 8) { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, S.x, S.y, S.w, S.h); return; }
    const rows = Math.max(2, Math.round(cols * S.h / S.w));
    pixC.width = cols; pixC.height = rows; pixX.imageSmoothingEnabled = true; pixX.drawImage(im, 0, 0, cols, rows);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(pixC, S.x, S.y, S.w, S.h); ctx.imageSmoothingEnabled = true;
  }

  function drawIdle(now) {
    const g = cur.game;
    // スクロールで、画面がまたドットに戻っていく
    const sp = scrollP, cols = sp > .01 ? Math.max(10, Math.round(GW * 8 * Math.pow(1 - sp, 3.2))) : GW * 8;
    drawImagePix(g, cols);
    // カーソルでピクセルがはじける
    const n = GW * GH, R = mobile ? 54 : 78, R2 = R * R;
    let moved = 0;
    const px = ptr.x, py = ptr.y, near = ptr.on && px > S.x - R && px < S.x + S.w + R && py > S.y - R && py < S.y + S.h + R;
    for (let k = 0; k < n; k++) {
      let ox = gx[k], oy = gy[k];
      if (near) {
        const hx = S.x + ((k % GW) + .5) * cell, hy = S.y + (((k / GW) | 0) + .5) * cell;
        const dx = hx + ox - px, dy = hy + oy - py, dd = dx * dx + dy * dy;
        if (dd < R2) { const f = (1 - dd / R2) * 2.4, inv = 1 / Math.sqrt(dd + .01); gvx[k] += dx * inv * f; gvy[k] += dy * inv * f; }
      }
      if (ox === 0 && oy === 0 && gvx[k] === 0 && gvy[k] === 0) continue;
      gvx[k] += -ox * .06; gvy[k] += -oy * .06 + .0; gvx[k] *= .84; gvy[k] *= .84;
      ox += gvx[k]; oy += gvy[k];
      if (Math.abs(ox) < .15 && Math.abs(oy) < .15 && Math.abs(gvx[k]) < .05 && Math.abs(gvy[k]) < .05) { ox = oy = 0; gvx[k] = gvy[k] = 0; }
      gx[k] = ox; gy[k] = oy; if (ox || oy) moved++;
    }
    if (moved) {
      ctx.fillStyle = SCREEN_BG;
      for (let k = 0; k < n; k++) if (Math.abs(gx[k]) + Math.abs(gy[k]) > .8) ctx.fillRect(S.x + (k % GW) * cell, S.y + ((k / GW) | 0) * cell, cell + .5, cell + .5);
      let last = '';
      for (let k = 0; k < n; k++) {
        if (Math.abs(gx[k]) + Math.abs(gy[k]) <= .8) continue;
        const s = gridStr[k]; if (s !== last) { ctx.fillStyle = s; last = s; }
        ctx.fillRect(S.x + (k % GW) * cell + gx[k], S.y + ((k / GW) | 0) * cell + gy[k], cell * .92, cell * .92);
      }
    }
  }

  function stepParts(now, dt) {
    const t = now - phaseT; let left = 0, last = '';
    const k1 = .0009 * dt * dt / 16, damp = Math.pow(.86, dt / 16);
    for (const p of parts) {
      if (!p.done) {
        if (t < p.d) { p.vy += .32 * dt / 16; p.vx *= .985; p.y += p.vy * dt / 16; p.x += p.vx * dt / 16; }
        else {
          if (!p.d0) p.d0 = Math.hypot(p.tx - p.x, p.ty - p.y) || 1;
          const ax = p.tx - p.x, ay = p.ty - p.y;
          p.vx = (p.vx + ax * k1 * 3.2) * damp; p.vy = (p.vy + ay * k1 * 3.2) * damp;
          p.x += p.vx * dt / 16; p.y += p.vy * dt / 16;
          const dd = Math.hypot(ax, ay);
          if (!p.flip && dd < p.d0 * .55) { p.flip = true; p.c = p.c2; }
          p.sz = lerp(p.sz, cell, .12);
          if ((dd < .6 && Math.abs(p.vx) + Math.abs(p.vy) < .6) || t > 2600) { p.done = true; p.x = p.tx; p.y = p.ty; p.c = p.c2; p.sz = cell; }
        }
        left++;
      }
      if (p.c !== last) { ctx.fillStyle = p.c; last = p.c; }
      const z = p.done ? cell + .4 : p.sz;
      ctx.fillRect(p.x, p.y, z, z);
    }
    // 飛んでいく軌跡
    if (left) {
      ctx.globalAlpha = .28; last = '';
      for (const p of parts) {
        if (p.done || t < p.d) continue;
        if (p.c !== last) { ctx.fillStyle = p.c; last = p.c; }
        const z = p.sz * .7; ctx.fillRect(p.x - p.vx * 3, p.y - p.vy * 3, z, z); ctx.globalAlpha = .14; ctx.fillRect(p.x - p.vx * 6, p.y - p.vy * 6, z * .8, z * .8); ctx.globalAlpha = .28;
      }
      ctx.globalAlpha = 1;
    }
    return left;
  }

  function stepBack(now, dt) {
    if (!back.length) return;
    const t = now - phaseT; let alive = 0, last = '';
    const old = prev;
    for (const p of back) {
      if (p.done) continue;
      alive++;
      if (t < p.d) { p.vy += .35 * dt / 16; p.x += p.vx * dt / 16; p.y += p.vy * dt / 16; }
      else {
        const ax = p.tx - p.x, ay = p.ty - p.y;
        p.vx = (p.vx + ax * .012 * dt / 16) * .86; p.vy = (p.vy + ay * .012 * dt / 16) * .86;
        p.x += p.vx * dt / 16; p.y += p.vy * dt / 16;
        if (Math.hypot(ax, ay) < 60) p.c = p.c2;
        p.sz = lerp(p.sz, 3, .08);
        if (Math.hypot(ax, ay) < 2 || t > 1900) p.done = true;
      }
      if (p.c !== last) { ctx.fillStyle = p.c; last = p.c; }
      ctx.fillRect(p.x, p.y, p.sz, p.sz);
    }
    if (!alive && old && old.returning) { old.returning = false; old.present = true; old.drop = 18; back = []; }
  }

  let lastNow = performance.now();
  function drawFrame(now) {
    const dt = Math.min(40, now - lastNow); lastNow = now;
    scrollP = lerp(scrollP, scrollPT, reduce ? 1 : .18);
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, hd.offsetHeight + 2, W, H); ctx.clip();
    // 棚が傾いていく（スクロール）
    spines.forEach((s, i) => { s.lean = reduce ? 0 : Math.min(.32, easeO(clamp(scrollP * 2.4 - (i / spines.length) * .9)) * .32); });
    drawShelf(now);

    if (phase === 'boot') { drawStatic(now, .35); }
    else if (phase === 'lift') {
      drawStatic(now, .3);
      if (now - phaseT > 380) { burst(cur); phase = 'burst'; phaseT = now; }
    } else if (phase === 'burst') {
      drawStatic(now, .18);
      const left = stepParts(now, dt);
      if (!left) { phase = 'resolve'; phaseT = now; parts = []; }
    } else if (phase === 'resolve') {
      // 解像度が段階的に上がる
      const t = now - phaseT, steps = [GW, GW * 2, GW * 4, GW * 8], i = Math.min(3, (t / 110) | 0);
      drawImagePix(cur.game, steps[i]);
      if (t > 440) { caption(cur.game, '試遊中'); settle(); }
    } else if (phase === 'idle') drawIdle(now);

    if (phase !== 'boot' && phase !== 'idle' && phase !== 'resolve' && phase !== 'lift') { /* parts drawn above */ }
    stepBack(now, dt);
    // 画面の写りこみ
    if (phase !== 'idle' && phase !== 'resolve') { ctx.fillStyle = 'rgba(243,238,227,.03)'; ctx.fillRect(S.x, S.y, S.w, S.h); }
    ctx.restore();
  }
  // 現在の画面を、戻すときのために色で覚えておく
  function cacheCur() { if (cur) cur.cache = gridStr.slice(); }

  function loop(now) {
    if (!running) return;
    drawFrame(now);
    requestAnimationFrame(loop);
  }
  function setRun() {
    const should = inView && !document.hidden && !reduce;
    if (should && !running) { running = true; lastNow = performance.now(); requestAnimationFrame(loop); }
    else if (!should) running = false;
  }

  function choose(s) { if (!s || s === cur) return; if (phase === 'idle' || phase === 'boot') { cacheCur(); pull(s); } }
  function randomPull() {
    if (phase !== 'idle' && phase !== 'boot' || busy) { queued = Math.min(3, queued + 1); pullUI(true); return; }
    // 直前に映した数本は候補から外す（同じタイトルが続かないように）
    const cand = spines.filter(s => s.game && s !== cur && !recent.includes(s.game.id));
    const pick = cand[(Math.random() * cand.length) | 0];
    if (!pick) return;
    choose(pick);
  }

  // 背表紙のホバー・フォーカス
  function showTag(s) {
    if (!s) { tagEl.classList.remove('is-on'); railInfo.classList.remove('is-off'); return; }
    const g = s.game;
    tagEl.querySelector('b').textContent = g.title;
    tagEl.querySelector('span').textContent = `${g.genre}／${g.players}／${yen(g.price)}`;
    tagEl.classList.add('is-on');
    const half = tagEl.offsetWidth / 2, cx = s.x + s.w / 2, x = clamp(cx, half + 8, W - half - 8);
    tagEl.style.left = x + 'px'; tagEl.style.setProperty('--px', (cx - x + half) + 'px'); railInfo.classList.add('is-off');
  }
  spinesEl.addEventListener('pointerover', e => { const b = e.target.closest('.spine-hit'); if (!b) return; const s = spines[+b.dataset.i]; s.liftT = 1; showTag(s); });
  spinesEl.addEventListener('pointerout', e => { const b = e.target.closest('.spine-hit'); if (!b) return; spines[+b.dataset.i].liftT = 0; showTag(null); });
  spinesEl.addEventListener('focusin', e => { const b = e.target.closest('.spine-hit'); if (!b) return; const s = spines[+b.dataset.i]; s.liftT = 1; showTag(s); });
  spinesEl.addEventListener('focusout', e => { const b = e.target.closest('.spine-hit'); if (!b) return; spines[+b.dataset.i].liftT = 0; showTag(null); });
  spinesEl.addEventListener('click', e => { const b = e.target.closest('.spine-hit'); if (!b) return; choose(spines[+b.dataset.i]); if (reduce) drawFrame(performance.now()); });
  $('#pullRandom').addEventListener('click', () => { randomPull(); if (reduce) drawFrame(performance.now()); });
  addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.repeat) return;
    if (e.target.closest && e.target.closest('input,textarea,button,a,select,[contenteditable]')) return;
    if (fv.getBoundingClientRect().bottom < innerHeight * .4) return;
    e.preventDefault(); randomPull(); if (reduce) drawFrame(performance.now());
  });

  // 試遊画面に触れる
  fv.addEventListener('pointermove', e => { const r = fv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true; });
  fv.addEventListener('pointerleave', () => { ptr.on = false; });
  fv.addEventListener('pointerdown', e => {
    const r = fv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (phase !== 'idle' || x < S.x || x > S.x + S.w || y < S.y || y > S.y + S.h) return;
    // 画面をたたく：衝撃波でピクセルが跳ねる
    for (let k = 0; k < GW * GH; k++) {
      const hx = S.x + ((k % GW) + .5) * cell, hy = S.y + (((k / GW) | 0) + .5) * cell, dx = hx - x, dy = hy - y, d = Math.hypot(dx, dy) + 1;
      const f = Math.max(0, 1 - d / (S.w * .7)) * 16;
      gvx[k] += dx / d * f; gvy[k] += dy / d * f - f * .3;
    }
    if (e.pointerType !== 'mouse') { ptr.x = x; ptr.y = y; ptr.on = true; setTimeout(() => { ptr.on = false; }, 380); }
    if (reduce) drawFrame(performance.now());
  });

  /* ---------------- スクロール ---------------- */
  function onScroll() {
    const r = fv.getBoundingClientRect();
    scrollPT = clamp(-r.top / (r.height * .85));
    hd.classList.toggle('is-scrolled', scrollY > 40);
    shelfScroll();
    if (reduce && phase === 'idle') drawFrame(performance.now());
  }
  addEventListener('scroll', onScroll, { passive: true });

  const io = new IntersectionObserver(es => { es.forEach(en => { inView = en.isIntersecting; setRun(); }); });
  io.observe(fv);
  document.addEventListener('visibilitychange', setRun);

  let rw = innerWidth, rh = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === rw && Math.abs(innerHeight - rh) < 120) return;
    rw = innerWidth; rh = innerHeight;
    const id = cur && cur.game.id;
    build(); layoutShelf();
    if (id) {
      const s = spines.find(q => q.game && q.game.id === id); cur = s; s.present = false;
      const smp = sample(s.game); gridCol = smp.col; gridStr = smp.str; parts = []; back = []; phase = 'idle'; busy = false;
    }
    if (reduce) drawFrame(performance.now());
  });

  /* ---------------- 起動 ---------------- */
  renderKeep();
  build(); layoutShelf(); onScroll();
  setRun();
  const first = () => spines.find(s => s.game && s.game.id === 'neko');
  const start = () => { if (!reduce) setTimeout(() => pull(first(), { first: true }), Math.max(0, 1150 - (performance.now() - t0))); else pull(first(), { first: true }); };
  // 書体が届いたら背表紙を描き直す（届かなくても始める）
  const fontsOk = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('20px "DotGothic16"'), document.fonts.load('40px "Dela Gothic One"'), document.fonts.ready]), new Promise(r => setTimeout(r, 900))]) : Promise.resolve();
  fontsOk.then(() => { build(); layoutShelf(); }).finally(start);
})();
