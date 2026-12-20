/* 案内チャット。あらかじめ用意した答えを、質問の言葉から選んで返す（AIではありません）。 */
(function () {
  const S = window.SodaStore;
  const $ = (s) => document.querySelector(s);
  const fab = $('#chatFab'), panel = $('#chatPanel'), log = $('#chatLog'), chips = $('#chatChips');

  const QA = [
    { chip: '営業時間', keys: ['営業', '何時', '時間', '開い', 'あいて', '休み', '定休'], a: '11:00〜18:30（最後の注文は18:00）です。\n火曜日はお休みをいただいています。' },
    { chip: '今日の空き', keys: ['空き', '空いて', '混', '満席', '並'], a: () => {
      const key = S.dateKey(new Date());
      if (new Date().getDay() === S.CLOSED_DAY) return '本日は定休日です。明日以降の空きは、予約フォームで確認できます。';
      return '今日の空き状況です。\n' + S.SLOTS.map((s) => { const n = S.remaining(key, s); return `${s}〜　${n === 0 ? '満席' : '残り' + n + '席'}`; }).join('\n') + '\n土日の14時〜16時がいちばん混み合います。';
    } },
    { chip: '予約のしかた', keys: ['予約', '取り消', 'キャンセル', '変更'], a: 'このページの「席を予約する」から、日にち・時間・人数をえらんで送信してください。\n取り消しは、予約番号を入れるとその場でできます。前日までにお願いします。' },
    { chip: '値段', keys: ['値段', '料金', 'いくら', '価格', '円', '席料'], a: 'クリームソーダは780円〜820円（税込）です。\n席料はいただいていません。お支払いは現金・カード・QR決済が使えます。' },
    { chip: '持ち帰り', keys: ['持ち帰', 'テイクアウト', 'テイクアウェイ'], a: 'クリームソーダは持ち帰りできます（アイスが溶けやすいので、10分以内がおすすめです）。\nお食事は店内のみです。' },
    { chip: '場所・駐車場', keys: ['場所', '駅', 'アクセス', '行き方', '住所', '駐車', '車', '自転車'], a: 'ひより町駅の北口から歩いて4分です。\n駐車場はありません。近くのコインパーキングをご利用ください。自転車は店の前に3台とめられます。' },
    { chip: '子ども連れ', keys: ['子ども', '子供', 'こども', '赤ちゃん', 'ベビーカー', 'キッズ'], a: 'お子さま連れ、歓迎です。子ども用のいすが2つあります。\nベビーカーは、予約の備考に書いていただければ広めの席をご用意します。' },
    { keys: ['アレルギー', '卵', '乳', '小麦'], a: 'バニラアイスには卵と乳を使っています。アイスなしのソーダにもできますので、お店でお声がけください。' },
    { keys: ['おすすめ', '人気', '迷'], a: 'いちばん人気はメロンです。迷ったら「ふたいろ飲みくらべ」で2色どうぞ。' },
    { keys: ['wifi', 'wi-fi', 'ワイファイ', '電源', 'パソコン', '作業'], a: 'Wi-Fiと電源はご用意していません。90分、のんびり過ごしていただくお店です。' },
    { keys: ['ペット', '犬', '猫'], a: '店内はペットとご一緒いただけません。持ち帰りのソーダは、外のベンチでお楽しみいただけます。' },
    { keys: ['こんにちは', 'こんばんは', 'はじめまして', 'ありがとう'], a: 'こちらこそ、ありがとうございます。気になることがあれば、なんでもどうぞ。' },
  ];

  function say(text, who) {
    const p = document.createElement('p');
    p.className = 'msg ' + who;
    p.textContent = text;
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }
  function answer(q) {
    const t = q.toLowerCase();
    const hit = QA.find((x) => x.keys.some((k) => t.includes(k)));
    if (!hit) return 'すみません、その質問にはうまく答えられません。\nお電話（03-0000-0000）でおたずねいただくか、下のボタンからえらんでください。';
    return typeof hit.a === 'function' ? hit.a() : hit.a;
  }
  function ask(q) {
    say(q, 'me');
    setTimeout(() => say(answer(q), 'bot'), 350);
  }

  QA.filter((x) => x.chip).forEach((x) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = x.chip;
    b.addEventListener('click', () => ask(x.chip));
    chips.appendChild(b);
  });

  let greeted = false;
  function toggle(open) {
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    if (open) {
      if (!greeted) { say('いらっしゃいませ。ソーダ日和の案内係です。\n下のボタンをえらぶか、質問を入力してください。', 'bot'); greeted = true; }
      $('#chatInput').focus({ preventScroll: true });
    } else fab.focus();
  }
  fab.addEventListener('click', () => toggle(panel.hidden));
  $('#chatClose').addEventListener('click', () => toggle(false));
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#chatInput');
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    ask(q);
  });
})();
