/* スタッフ用の予約管理（デモ）。合言葉は見せかけで、データはこのブラウザの中だけ。 */
(function () {
  const S = window.SodaStore;
  const $ = (s) => document.querySelector(s);
  const gate = $('#gate'), admin = $('#admin');

  function open() { gate.hidden = true; admin.hidden = false; init(); }
  try { if (sessionStorage.getItem('sodabiyori.staff') === '1') open(); } catch (e) { /* 何もしない */ }
  gate.addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('#gateWord').value.trim().toLowerCase() !== 'soda') { $('#gateError').hidden = false; return; }
    try { sessionStorage.setItem('sodabiyori.staff', '1'); } catch (err) { /* 何もしない */ }
    open();
  });

  let started = false;
  function init() {
    if (started) return;
    started = true;
    const sel = $('#daySelect');
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const o = document.createElement('option');
      o.value = S.dateKey(d);
      o.textContent = S.label(o.value) + (d.getDay() === S.CLOSED_DAY ? ' 定休日' : '');
      sel.appendChild(o);
    }
    /* 予約が入っているいちばん近い日を、最初に開く */
    const first = S.load().map((r) => r.date).filter((k) => k >= sel.value).sort()[0];
    if (first && [...sel.options].some((o) => o.value === first)) sel.value = first;
    sel.addEventListener('change', draw);

    $('#sampleBtn').addEventListener('click', () => {
      const names = ['佐藤 みお', '田中 ゆうた', '鈴木 はるか', '高橋 そうま', '伊藤 りん'];
      const drinks = ['メロン', 'いちご', '', 'ブルーハワイ', 'はちみつレモン'];
      let made = 0;
      S.SLOTS.forEach((slot, i) => {
        const people = (i % 3) + 1;
        if (S.remaining(sel.value, slot) < people) return;
        S.add({ date: sel.value, slot, people, drink: drinks[i], name: names[i], tel: '090-0000-00' + (10 + i), mail: `sample${i + 1}@example.com`, note: i === 1 ? 'ベビーカーあり' : '', status: i === 0 ? 'confirmed' : 'new' });
        made++;
      });
      if (!made) notice('この日は、もう空きがありません。');
      draw();
    });
    draw();
  }

  /* 画面の下に、短いお知らせを出す */
  let noticeTimer;
  function notice(msg) {
    const n = $('#notice');
    n.textContent = msg; n.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { n.hidden = true; }, 3500);
  }

  function cell(text) { const td = document.createElement('td'); td.textContent = text; return td; }

  function draw() {
    const key = $('#daySelect').value;
    const list = S.load().filter((r) => r.date === key).sort((a, b) => a.slot.localeCompare(b.slot) || a.createdAt - b.createdAt);
    const live = list.filter((r) => r.status !== 'cancel');
    $('#sCount').firstChild.nodeValue = live.length;
    $('#sPeople').firstChild.nodeValue = live.reduce((n, r) => n + r.people, 0);
    $('#sNew').firstChild.nodeValue = list.filter((r) => r.status === 'new').length;
    $('#sCancel').firstChild.nodeValue = list.filter((r) => r.status === 'cancel').length;

    const occ = $('#occ');
    occ.innerHTML = '';
    S.SLOTS.forEach((slot) => {
      const web = S.webSeats(key, slot), tel = S.baseSeats(key, slot);
      const row = document.createElement('div');
      row.className = 'occ-row';
      row.innerHTML = `<span>${slot}</span><span class="occ-bar"><i class="web" style="width:${web / S.CAPACITY * 100}%"></i><i class="tel" style="width:${tel / S.CAPACITY * 100}%"></i></span><span>${Math.min(S.CAPACITY, web + tel)} / ${S.CAPACITY}席</span>`;
      occ.appendChild(row);
    });

    const rows = $('#rows');
    rows.innerHTML = '';
    $('#emptyMsg').hidden = list.length > 0;
    list.forEach((r) => {
      const tr = document.createElement('tr');
      if (r.status === 'cancel') tr.className = 'is-cancel';

      const slotTd = document.createElement('td');
      const slotSel = document.createElement('select');
      slotSel.setAttribute('aria-label', '時間');
      S.SLOTS.forEach((s) => { const o = document.createElement('option'); o.textContent = s; slotSel.appendChild(o); });
      slotSel.value = r.slot;
      slotSel.addEventListener('change', () => {
        if (r.status !== 'cancel' && S.remaining(key, slotSel.value, r.code) < r.people) { notice('その時間は、席が足りません。'); slotSel.value = r.slot; return; }
        S.update(r.code, { slot: slotSel.value }); draw();
      });
      slotTd.appendChild(slotSel);

      const peopleTd = document.createElement('td');
      const num = document.createElement('input');
      num.type = 'number'; num.min = 1; num.max = 6; num.value = r.people;
      num.setAttribute('aria-label', '人数');
      num.addEventListener('change', () => {
        const n = Math.max(1, Math.min(6, parseInt(num.value, 10) || r.people));
        if (r.status !== 'cancel' && S.remaining(key, r.slot, r.code) < n) { notice('席が足りません。'); num.value = r.people; return; }
        S.update(r.code, { people: n }); draw();
      });
      peopleTd.appendChild(num);

      const stTd = document.createElement('td');
      const st = document.createElement('select');
      st.setAttribute('aria-label', '状態');
      Object.entries(S.STATUS).forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; st.appendChild(o); });
      st.value = r.status;
      st.addEventListener('change', () => {
        if (r.status === 'cancel' && st.value !== 'cancel' && S.remaining(key, r.slot, r.code) < r.people) { notice('席が足りないため、もとに戻せません。'); st.value = 'cancel'; return; }
        S.update(r.code, { status: st.value }); draw();
      });
      stTd.appendChild(st);

      const delTd = document.createElement('td');
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'text-btn'; del.textContent = '削除';
      del.addEventListener('click', () => {
        if (del.dataset.armed) { S.remove(r.code); draw(); return; }
        del.dataset.armed = '1'; del.textContent = '本当に消す';
        setTimeout(() => { delete del.dataset.armed; del.textContent = '削除'; }, 4000);
      });
      delTd.appendChild(del);

      tr.append(slotTd, cell(r.code), cell(r.name), peopleTd, cell(`${r.tel}\n${r.mail}`), cell([r.drink, r.note].filter(Boolean).join(' ／ ') || '—'), stTd, delTd);
      tr.children[4].style.whiteSpace = 'pre-line';
      rows.appendChild(tr);
    });
  }
})();
