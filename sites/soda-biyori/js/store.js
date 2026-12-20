/* 予約データの置き場所（このブラウザの中だけ）。お客さん用ページと管理画面で共有する。 */
(function () {
  const KEY = 'sodabiyori.reservations.v1';
  const SLOTS = ['11:00', '12:30', '14:00', '15:30', '17:00'];
  const CAPACITY = 12;
  const CLOSED_DAY = 2; // 火曜
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const label = (k) => { const d = parseKey(k); return `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`; };

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* 保存できない環境では何もしない */ }
  }

  /* 電話・店頭で入っている想定の席数。日付と時間から毎回同じ数になる。 */
  function baseSeats(key, slot) {
    let h = 7;
    for (const ch of key + slot) h = (h * 31 + ch.charCodeAt(0)) % 9973;
    const day = parseKey(key).getDay();
    const busy = (day === 0 || day === 6) ? 5 : 1;
    const peak = (slot === '14:00' || slot === '15:30') ? 2 : 0;
    return Math.min(CAPACITY, (h % 6) + busy + peak);
  }
  function webSeats(key, slot, exceptCode) {
    return load()
      .filter((r) => r.date === key && r.slot === slot && r.status !== 'cancel' && r.code !== exceptCode)
      .reduce((n, r) => n + r.people, 0);
  }
  function remaining(key, slot, exceptCode) {
    return Math.max(0, CAPACITY - baseSeats(key, slot) - webSeats(key, slot, exceptCode));
  }

  function newCode(list) {
    let code;
    do { code = 'SB-' + String(Math.floor(100000 + Math.random() * 900000)); }
    while (list.some((r) => r.code === code));
    return code;
  }
  function add(data) {
    const list = load();
    const rec = Object.assign({ code: newCode(list), status: 'new', createdAt: Date.now() }, data);
    list.push(rec);
    save(list);
    return rec;
  }
  function find(code) {
    const c = String(code || '').trim().toUpperCase().replace(/^(\d{6})$/, 'SB-$1');
    return load().find((r) => r.code === c) || null;
  }
  function update(code, patch) {
    const list = load();
    const rec = list.find((r) => r.code === code);
    if (!rec) return null;
    Object.assign(rec, patch);
    save(list);
    return rec;
  }
  function remove(code) { save(load().filter((r) => r.code !== code)); }

  window.SodaStore = {
    SLOTS, CAPACITY, CLOSED_DAY, WEEK,
    STATUS: { new: '受付', confirmed: '確定', visited: '来店済み', cancel: '取り消し' },
    dateKey, parseKey, label, load, add, find, update, remove, baseSeats, webSeats, remaining,
  };
})();
