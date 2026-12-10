/* 美容室 アミ — 色見本・診断・見積もり・予約 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const yen = n => '¥' + n.toLocaleString('ja-JP');
  const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; };

  /* ---------- データ ---------- */
  const COLORS = [
    { id: 'chestnut', ja: 'ソフトチェスナット', la: 'Soft chestnut', hex: '#6e4029', tone: '7レベル', mood: 'やわらかく、肌になじむ',
      text: '黄みのある肌に、いちばん自然につやが出る栗色。伸びた根元との差が出にくく、2か月目もやわらかいブラウンのままです。' },
    { id: 'milktea', ja: 'ミルクティーベージュ', la: 'Milk-tea beige', hex: '#a07a57', tone: '10レベル', mood: '軽く、光に透ける',
      text: '服の色を選ばない、軽いベージュ。明るさのわりに黄色くなりにくいよう、少しだけ灰色を混ぜて仕上げます。' },
    { id: 'rose', ja: 'ローズブラウン', la: 'Rose brown', hex: '#6a4441', tone: '8レベル', mood: '血色よく、華やかに',
      text: 'ほほの血色を拾う、赤みを含んだブラウン。色が抜けると明るい赤茶になるので、3週目のトリートメントで長持ちさせます。' },
    { id: 'olive', ja: 'オリーブアッシュ', la: 'Olive ash', hex: '#5a553b', tone: '7レベル', mood: '赤みを消し、落ち着く',
      text: '日本人の髪に出やすい赤みを、緑みで打ち消す色。白・グレー・紺の服と合わせると、髪だけがほんのり柔らかく見えます。' },
    { id: 'cocoa', ja: 'ダークココア', la: 'Dark cocoa', hex: '#3e2a21', tone: '5レベル', mood: 'つやがあり、きちんと見える',
      text: '暗めでも重く見えない、深いココア色。仕事で明るくできない方や、白髪をなじませたい方の「最初の一色」に。' }
  ];
  const fadeOf = c => [c.hex, mixHex(c.hex, '#b08a62', .28), mixHex(c.hex, '#c7a173', .5)];

  const MENUS = [
    { id: 'cut', name: 'カット', price: 6600, time: 60, color: false, lenFee: true },
    { id: 'cutcolor', name: 'カット＋カラー', price: 13200, time: 120, color: true, lenFee: true },
    { id: 'color', name: 'フルカラー', price: 8800, time: 90, color: true, lenFee: true },
    { id: 'retouch', name: '根元のリタッチ', price: 6600, time: 75, color: true, lenFee: false },
    { id: 'perm', name: 'カット＋パーマ', price: 14300, time: 150, color: false, lenFee: true },
    { id: 'straight', name: 'カット＋縮毛矯正', price: 22000, time: 210, color: false, lenFee: true }
  ];
  const LENGTHS = [
    { id: 'bob', name: 'ボブ', price: 0, time: 0 },
    { id: 'mid', name: 'ミディアム', price: 1100, time: 10 },
    { id: 'long', name: 'ロング', price: 2200, time: 20 }
  ];
  const ADDS = [
    { id: 'tr', name: '集中トリートメント', price: 4400, time: 20 },
    { id: 'hl', name: '顔まわりのハイライト', price: 5500, time: 30, needColor: true },
    { id: 'spa', name: 'ヘッドスパ', price: 4950, time: 30 }
  ];
  const STAFF = [
    { id: 'none', name: '指名なし', price: 0 },
    { id: 'aoi', name: '青井', price: 1100 },
    { id: 'hasumi', name: '蓮見', price: 550 },
    { id: 'ono', name: '小野', price: 0 }
  ];
  const state = { color: 0, menu: 1, len: 0, adds: new Set(), staff: 0 };

  /* =========================================================
     FV：色見本チップ（選んだ色は診断・予約へ引き継ぐ）
     ========================================================= */
  const chips = $('#chips');
  chips.innerHTML = COLORS.map((c, i) => `<li><button type="button" class="chip" data-i="${i}" aria-pressed="false"><i style="--c:${c.hex}"></i><span><em>${c.la}</em>${c.ja}</span></button></li>`).join('');
  function setColor(i, from) {
    state.color = i;
    $$('.chip').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)));
    const c = COLORS[i];
    $('#fvColorNote').innerHTML = `<b>${c.ja}</b><span>${c.tone}</span><span>${c.mood}</span>`;
    $('#fv').style.setProperty('--pick', c.hex);
    syncReserve();
  }
  chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) setColor(Number(b.dataset.i)); });

  /* =========================================================
     診断
     ========================================================= */
  const QUESTIONS = [
    { q: '手首の内側、血管は何色に見えますか？', a: [['青や紫っぽい', { olive: 2, rose: 1 }], ['緑っぽい', { chestnut: 2, milktea: 1 }], ['どちらとも言えない', { cocoa: 1, rose: 1, milktea: 1 }]] },
    { q: 'いちばんよく着る服の色は？', a: [['白・グレー・紺', { olive: 1, cocoa: 1 }], ['生成り・茶・カーキ', { chestnut: 2 }], ['くすんだピンク・ボルドー', { rose: 2 }]] },
    { q: '髪の色で、いちばん大事なことは？', a: [['伸びても根元が目立たない', { cocoa: 2, chestnut: 1 }], ['光に透けるような軽さ', { milktea: 2, olive: 1 }], ['季節ごとに変えて楽しむ', { rose: 1, milktea: 1 }]] }
  ];
  const quiz = $('#quiz'), result = $('#result'), resWait = $('#resWait');
  let qi = 0, score = {};
  const hist = [];
  resWait.innerHTML = '<p class="res-wait-title">この5色から選びます</p><ul>' + COLORS.map(c => `<li><span class="dot" style="--c:${c.hex}"></span>${c.ja}<small>${c.tone}</small></li>`).join('') + '</ul>';
  function renderQuiz() {
    if (qi >= QUESTIONS.length) return showResult();
    const Q = QUESTIONS[qi];
    quiz.innerHTML = `<p class="quiz-step"><span>${qi + 1}</span>／3</p><h3 class="quiz-q">${Q.q}</h3><div class="quiz-opts">${Q.a.map((a, i) => `<button type="button" class="quiz-opt" data-a="${i}"><span class="quiz-mark">${'いろは'[i]}</span>${a[0]}</button>`).join('')}</div>${qi ? '<button type="button" class="text-btn" data-back>ひとつ前へ戻る</button>' : ''}`;
  }
  quiz.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) { const add = QUESTIONS[qi].a[Number(b.dataset.a)][1]; hist.push(add); for (const k in add) score[k] = (score[k] || 0) + add[k]; qi++; renderQuiz(); const f = $('.quiz-opt', quiz); if (f) f.focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-back]')) { const add = hist.pop(); for (const k in add) score[k] -= add[k]; qi--; renderQuiz(); }
  });
  function showResult() {
    let best = 0, bv = -1;
    COLORS.forEach((c, i) => { const v = score[c.id] || 0; if (v > bv) { bv = v; best = i; } });
    const c = COLORS[best];
    quiz.innerHTML = `<p class="quiz-done">診断が終わりました。<br><b>${c.ja}</b>が、いちばん近い色です。</p>`;
    $('#resName').textContent = c.ja; $('#resLatin').textContent = c.la;
    $('#resTone').textContent = c.tone; $('#resMood').textContent = c.mood; $('#resText').textContent = c.text;
    $('#resFade').style.background = `linear-gradient(90deg,${fadeOf(c).join(',')})`;
    result.hidden = false; resWait.hidden = true; result.dataset.i = best; quiz.closest('.diag-grid').classList.add('is-done');
    result.classList.remove('is-in'); void result.offsetWidth; result.classList.add('is-in');
  }
  $('#resRetry').addEventListener('click', () => { qi = 0; score = {}; hist.length = 0; result.hidden = true; resWait.hidden = false; quiz.closest('.diag-grid').classList.remove('is-done'); renderQuiz(); $('.quiz-opt', quiz).focus(); });
  $('#resReserve').addEventListener('click', () => { setColor(Number(result.dataset.i)); });
  renderQuiz();

  /* =========================================================
     カラー見本帳
     ========================================================= */
  $('#palRows').innerHTML = COLORS.map((c, i) => `<tr>
    <th scope="row"><span class="pal-cell"><span class="dot" style="--c:${c.hex}"></span><span class="pal-name">${c.ja}<em>${c.la}</em></span></span></th>
    <td class="pal-tone">${c.tone}</td>
    <td><span class="fade" style="background:linear-gradient(90deg,${fadeOf(c).join(',')})" role="img" aria-label="入れた日から8週間で少しずつ明るくなる"></span></td>
    <td class="pal-mood">${c.mood}<button type="button" class="pal-try" data-try="${i}">この色で予約</button></td></tr>`).join('');
  $('#palRows').addEventListener('click', e => { const b = e.target.closest('[data-try]'); if (!b) return; setColor(Number(b.dataset.try)); $('#reserve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });

  /* =========================================================
     見積もりカルテ
     ========================================================= */
  $('#optMenu').innerHTML = MENUS.map((m, i) => `<label class="opt"><input type="radio" name="kmenu" value="${i}" ${i === state.menu ? 'checked' : ''}><span class="opt-name">${m.name}</span><span class="opt-price">${yen(m.price)}<small>${m.time}分</small></span></label>`).join('');
  $('#optLen').innerHTML = LENGTHS.map((l, i) => `<label><input type="radio" name="klen" value="${i}" ${i === state.len ? 'checked' : ''}><span>${l.name}<small>${l.price ? '+' + yen(l.price) : '追加なし'}</small></span></label>`).join('');
  $('#optAdd').innerHTML = ADDS.map((a, i) => `<label class="opt"><input type="checkbox" name="kadd" value="${i}"><span class="opt-name">${a.name}</span><span class="opt-price">+${yen(a.price)}<small>${a.time}分</small></span></label>`).join('');
  $('#optStaff').innerHTML = STAFF.map((s, i) => `<label><input type="radio" name="kstaff" value="${i}" ${i === 0 ? 'checked' : ''}><span>${s.name}<small>${s.price ? '+' + yen(s.price) : '指名料なし'}</small></span></label>`).join('');
  function quote() {
    const m = MENUS[state.menu], l = LENGTHS[state.len];
    let price = m.price + (m.lenFee ? l.price : 0) + STAFF[state.staff].price, time = m.time + (m.id === 'cut' || !m.lenFee ? 0 : l.time);
    state.adds.forEach(i => { const a = ADDS[i]; if (a.needColor && !m.color) return; price += a.price; time += a.time; });
    return { price, time };
  }
  let karteReady = false;
  function updateKarte() {
    const m = MENUS[state.menu];
    $$('input[name=kadd]').forEach(inp => { const a = ADDS[inp.value]; const dis = a.needColor && !m.color; inp.disabled = !!dis; inp.closest('label').classList.toggle('is-off', !!dis); });
    const { price, time } = quote();
    const pe = $('#kPrice'); pe.textContent = yen(price);
    pe.classList.remove('pop'); void pe.offsetWidth; pe.classList.add('pop');
    $('#kTime').textContent = '約' + time + '分';
    const end = 600 + time; const hh = Math.floor(end / 60), mm = String(end % 60).padStart(2, '0');
    $('#kEnd').textContent = `10:00に始めると、${hh}:${mm}ごろ仕上がります。` + (m.lenFee ? '' : 'リタッチは長さの追加料金がかかりません。');
    syncReserve();
  }
  $('#karte').addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'kmenu') state.menu = Number(t.value);
    if (t.name === 'klen') state.len = Number(t.value);
    if (t.name === 'kstaff') state.staff = Number(t.value);
    if (t.name === 'kadd') t.checked ? state.adds.add(Number(t.value)) : state.adds.delete(Number(t.value));
    updateKarte();
  });
  $('#karte').addEventListener('submit', e => e.preventDefault());

  /* =========================================================
     予約フォーム
     ========================================================= */
  const fMenu = $('#fMenu'), fColor = $('#fColor'), fStaff = $('#fStaff'), fTime = $('#fTime'), fDate = $('#fDate');
  fMenu.innerHTML = MENUS.map((m, i) => `<option value="${i}">${m.name}（${yen(m.price)}〜）</option>`).join('');
  fColor.innerHTML = '<option value="-2">なし（カラーを含まないメニュー）</option><option value="-1">色は当日相談</option>' + COLORS.map((c, i) => `<option value="${i}">${c.ja}</option>`).join('');
  fStaff.innerHTML = STAFF.map((s, i) => `<option value="${i}">${s.name}</option>`).join('');
  function syncReserve() {
    const m = MENUS[state.menu];
    fMenu.value = state.menu; fStaff.value = state.staff;
    fColor.value = m.color ? state.color : -2; fColor.disabled = !m.color;
    const c = COLORS[state.color];
    $('#rsSwatch').style.background = m.color ? c.hex : 'transparent';
    $('#rsSwatch').classList.toggle('is-none', !m.color);
    $('#rsColor').textContent = m.color ? c.ja : '色：なし';
    const q = karteReady ? quote() : { price: m.price };
    $('#rsMenu').textContent = `${m.name}／${LENGTHS[state.len].name}／${STAFF[state.staff].name}　${yen(q.price)}`;
  }
  fMenu.addEventListener('change', () => { state.menu = Number(fMenu.value); const r = $(`input[name=kmenu][value="${state.menu}"]`); if (r) r.checked = true; updateKarte(); });
  fStaff.addEventListener('change', () => { state.staff = Number(fStaff.value); const r = $(`input[name=kstaff][value="${state.staff}"]`); if (r) r.checked = true; updateKarte(); });
  fColor.addEventListener('change', () => { const v = Number(fColor.value); if (v >= 0) setColor(v); });
  const dAfter = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  fDate.min = dAfter(1); fDate.max = dAfter(60);
  const TIMES_WD = ['10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  const TIMES_WE = ['9:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  function renderTimes() {
    const d = fDate.value ? new Date(fDate.value + 'T12:00').getDay() : -1;
    const list = d === 0 || d === 6 ? TIMES_WE : TIMES_WD, cur = fTime.value;
    fTime.innerHTML = '<option value="">選ぶ</option>' + list.map(t => `<option ${t === cur ? 'selected' : ''}>${t}</option>`).join('');
  }
  fDate.addEventListener('change', renderTimes); renderTimes();
  $('#reserveForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#fError'); err.textContent = '';
    const name = $('#fName').value.trim(), tel = $('#fTel').value.trim(), date = fDate.value, time = fTime.value;
    if (!date) return (err.textContent = 'ご希望日を選んでください。', fDate.focus());
    if (new Date(date + 'T12:00').getDay() === 2) return (err.textContent = '火曜日は定休日です。別の日をお選びください。', fDate.focus());
    if (!time) return (err.textContent = '時間を選んでください。', fTime.focus());
    if (!name) return (err.textContent = 'お名前を入力してください。', $('#fName').focus());
    if (!/^[0-9０-９\-－ ]{10,14}$/.test(tel)) return (err.textContent = '電話番号を数字で入力してください。', $('#fTel').focus());
    const q = quote(), done = $('#fDone'), cv = Number(fColor.value);
    const colorTxt = cv >= 0 ? COLORS[cv].ja : cv === -1 ? '色は当日相談' : '色なし';
    done.hidden = false;
    done.innerHTML = `<b>${name.replace(/[<>&"]/g, '')} 様、ありがとうございます。</b><br>${date.replace(/-/g, '/')} ${time}〜　${MENUS[state.menu].name}（${LENGTHS[state.len].name}）／${colorTxt}／${STAFF[state.staff].name}　目安 ${yen(q.price)}・約${q.time}分<br><small>これはデザインサンプルのため、実際には送信・予約されません。</small>`;
  });

  karteReady = true; updateKarte();
  setColor(0, 'init');

  /* ---------- ヘッダー・ナビ・下部ドック ---------- */
  const fv = $('#fv'), header = $('#header'), dock = $('#dock'), menuBtn = $('#menuBtn'), gnav = $('#gnav');
  let inFvArea = true, inReserve = false;
  const setDock = () => dock.classList.toggle('is-on', !inFvArea && !inReserve);
  new IntersectionObserver(es => es.forEach(e => { inReserve = e.isIntersecting; setDock(); }), { rootMargin: '0px 0px -10% 0px' }).observe($('#reserve'));
  new IntersectionObserver(es => es.forEach(e => { inFvArea = e.isIntersecting; setDock(); }), { rootMargin: '0px 0px -60% 0px' }).observe(fv);
  // FVを過ぎて下へ読み進めている間は、ヘッダーを固定から外す（ページ最上部に戻すので、本文や写真の上に重ならない）。
  // 上へスクロールすると固定で再表示。大きく飛んだとき（ページ内リンク・スクリーンショット）は即座に切り替える。
  let lastY = scrollY, hideT = 0;
  const hc = header.classList;
  const pin = () => { clearTimeout(hideT); if (hc.contains('is-away') || hc.contains('is-hide')) { hc.remove('is-away', 'is-hide'); hc.add('is-pin'); } };
  const away = now => {
    if (hc.contains('is-away')) return;
    hc.remove('is-pin');
    if (now) { clearTimeout(hideT); hc.remove('is-hide'); hc.add('is-away'); return; }
    if (hc.contains('is-hide')) return;
    hc.add('is-hide'); hideT = setTimeout(() => { if (hc.contains('is-hide')) { hc.remove('is-hide'); hc.add('is-away'); } }, 450);
  };
  header.addEventListener('animationend', () => hc.remove('is-pin'));
  const onHeader = () => {
    const y = scrollY, d = y - lastY;
    lastY = y;
    hc.toggle('is-solid', y > 40);
    if (document.body.classList.contains('nav-open') || header.contains(document.activeElement)) return pin();
    if (y < innerHeight * .9) { clearTimeout(hideT); hc.remove('is-away', 'is-hide'); return; }
    if (Math.abs(d) < 4) return;
    if (d < 0) pin(); else away(d > innerHeight * .5);
  };
  addEventListener('scroll', onHeader, { passive: true });
  onHeader(); if (scrollY >= innerHeight * .9) away(true);
  header.addEventListener('focusin', pin);
  const closeNav = () => { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'メニューを開く'); document.body.classList.remove('nav-open'); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
  matchMedia('(min-width:1001px)').addEventListener('change', e => { if (e.matches) closeNav(); });
  menuBtn.addEventListener('click', () => { const o = menuBtn.getAttribute('aria-expanded') !== 'true'; document.documentElement.style.setProperty('--hh', header.getBoundingClientRect().bottom + 'px'); menuBtn.setAttribute('aria-expanded', String(o)); menuBtn.setAttribute('aria-label', o ? 'メニューを閉じる' : 'メニューを開く'); document.body.classList.toggle('nav-open', o); });
  gnav.addEventListener('click', e => { if (e.target.closest('a')) { menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('nav-open'); } });

  // 見出し・写真の出現（写真は常に見えたまま寄りが戻る、見出しは幕が上がる、時間軸は左から）
  // IntersectionObserver だけだと、ページ内リンクで一気に飛んだときや、スクロールせずに撮るスクリーンショットで
  // 「通り過ぎた要素」が出現しないまま残る。スクロール位置からも判定し、すでに画面より上にあるものは即座に表示する。
  let rvPending = $$('.len-item, .arch, .person figure, .first-hero, .pal-hero, .access-photo, .timeline li, .h2');
  const rvShow = (el, now) => { if (now) el.classList.add('rv-now'); el.classList.add('is-in'); };
  const rvSweep = () => {
    const vh = innerHeight;
    rvPending = rvPending.filter(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .88) { rvShow(el, r.top < 0); return false; }
      return true;
    });
    if (!rvPending.length) { removeEventListener('scroll', rvTick); removeEventListener('resize', rvTick); rv.disconnect(); }
  };
  let rvRaf = 0;
  const rvTick = () => { if (!rvRaf) rvRaf = requestAnimationFrame(() => { rvRaf = 0; rvSweep(); }); };
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && rvPending.includes(e.target)) { rvShow(e.target, false); rvPending = rvPending.filter(x => x !== e.target); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  rvPending.forEach(el => { el.classList.add('rv'); rv.observe(el); });
  rvSweep();
  addEventListener('scroll', rvTick, { passive: true });
  addEventListener('resize', rvTick);
  addEventListener('hashchange', rvSweep);
  addEventListener('beforeprint', () => { rvPending.forEach(el => rvShow(el, true)); rvPending = []; });
})();
