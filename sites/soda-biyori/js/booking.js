/* 席の予約フォームと、予約の確認・取り消し */
(function () {
  const S = window.SodaStore;
  const $ = (s) => document.querySelector(s);
  const state = { date: null, slot: null, people: 2 };

  const dateRow = $('#dateRow'), slotRow = $('#slotRow');
  const peopleOut = $('#peopleOut'), minus = $('#peopleMinus'), plus = $('#peoplePlus');
  const err = $('#formError');

  /* --- 日にち --- */
  const now = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const key = S.dateKey(d);
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.dataset.key = key;
    const cls = d.getDay() === 6 ? 'sat' : d.getDay() === 0 ? 'sun' : '';
    const closed = d.getDay() === S.CLOSED_DAY;
    b.innerHTML = `<small>${d.getMonth() + 1}月</small><b>${d.getDate()}</b><span class="${cls}">${closed ? '休' : S.WEEK[d.getDay()]}</span>`;
    b.setAttribute('aria-label', S.label(key) + (closed ? ' 定休日' : ''));
    b.disabled = closed;
    b.addEventListener('click', () => { state.date = key; state.slot = null; draw(); });
    dateRow.appendChild(b);
  }

  /* 今日の、もう始まっている時間は選べない */
  function isPast(key, slot) {
    if (key !== S.dateKey(new Date())) return false;
    const [h, m] = slot.split(':').map(Number);
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes() >= h * 60 + m;
  }

  function draw() {
    dateRow.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.key === state.date)));
    slotRow.innerHTML = '';
    $('#slotHint').textContent = state.date ? `${S.label(state.date)}の空き` : '日にちをえらぶと、空き状況が出ます';
    if (state.date) {
      S.SLOTS.forEach((slot) => {
        const left = S.remaining(state.date, slot);
        const past = isPast(state.date, slot);
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        const ok = !past && left >= state.people;
        if (!ok && state.slot === slot) state.slot = null;
        b.setAttribute('aria-checked', String(state.slot === slot));
        b.disabled = !ok;
        const note = past ? '受付終了' : left === 0 ? '満席' : left < state.people ? `残り${left}席` : left <= 4 ? `残り${left}席` : '空きあり';
        b.innerHTML = `<b>${slot}</b><small class="${!past && left > 0 && left <= 4 ? 'few' : ''}">${note}</small>`;
        b.addEventListener('click', () => { state.slot = slot; draw(); });
        slotRow.appendChild(b);
      });
    }
    peopleOut.textContent = state.people;
    minus.disabled = state.people <= 1;
    plus.disabled = state.people >= 6;
    $('#tDate').textContent = state.date ? S.label(state.date) : '—';
    $('#tSlot').textContent = state.slot ? `${state.slot}〜（90分）` : '—';
    $('#tPeople').textContent = `${state.people}名`;
  }
  minus.addEventListener('click', () => { state.people = Math.max(1, state.people - 1); draw(); });
  plus.addEventListener('click', () => { state.people = Math.min(6, state.people + 1); draw(); });
  draw();

  /* --- 送信 --- */
  const fName = $('#fName'), fTel = $('#fTel'), fMail = $('#fMail'), fNote = $('#fNote');
  function fail(msg, el) {
    err.textContent = msg; err.hidden = false;
    if (el) { el.classList.add('is-bad'); el.focus(); }
    else err.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return false;
  }
  [fName, fTel, fMail].forEach((el) => el.addEventListener('input', () => el.classList.remove('is-bad')));

  $('#reserveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    err.hidden = true;
    if (!state.date) return fail('日にちをえらんでください。');
    if (!state.slot) return fail('時間をえらんでください。');
    if (!fName.value.trim()) return fail('お名前を入力してください。', fName);
    if (!/^[0-9０-９+\-ー（）() ]{9,}$/.test(fTel.value.trim())) return fail('電話番号を、数字で入力してください。', fTel);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fMail.value.trim())) return fail('メールアドレスの形を確認してください。', fMail);
    if (S.remaining(state.date, state.slot) < state.people) { draw(); return fail('この時間は、いま満席になりました。別の時間をえらんでください。'); }

    const rec = S.add({
      date: state.date, slot: state.slot, people: state.people,
      drink: $('#firstDrink').value, name: fName.value.trim(), tel: fTel.value.trim(),
      mail: fMail.value.trim(), note: fNote.value.trim(),
    });
    $('#doneCode').textContent = rec.code;
    $('#doneDetail').textContent = `${S.label(rec.date)} ${rec.slot}〜　${rec.people}名さま`;
    $('#lookupCode').value = rec.code;
    $('#doneDialog').showModal();
    e.target.reset();
    state.slot = null; state.people = 2;
    draw();
  });

  /* --- 確認・取り消し --- */
  const result = $('#lookupResult');
  function showLookup(code) {
    const r = S.find(code);
    result.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'lookup-card';
    if (!r) {
      card.textContent = 'この番号の予約は見つかりませんでした。番号をもう一度ご確認ください。';
      result.appendChild(card);
      return;
    }
    const badge = document.createElement('span');
    badge.className = 'badge' + (r.status === 'cancel' ? ' cancel' : '');
    badge.textContent = S.STATUS[r.status];
    const b = document.createElement('b');
    b.textContent = `${S.label(r.date)} ${r.slot}〜`;
    const who = document.createElement('span');
    who.textContent = `${r.name} さま　${r.people}名${r.drink ? '　最初の一杯：' + r.drink : ''}`;
    const wrap = document.createElement('span');
    wrap.appendChild(badge);
    card.append(wrap, b, who);
    if (r.status === 'new' || r.status === 'confirmed') {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'text-btn'; c.textContent = 'この予約を取り消す';
      c.addEventListener('click', () => {
        if (!c.dataset.armed) { c.dataset.armed = '1'; c.textContent = '本当に取り消す（もう一度押す）'; return; }
        S.update(r.code, { status: 'cancel' });
        showLookup(r.code); draw();
      });
      card.appendChild(c);
    }
    result.appendChild(card);
  }
  $('#lookupForm').addEventListener('submit', (e) => { e.preventDefault(); showLookup($('#lookupCode').value); });
})();
