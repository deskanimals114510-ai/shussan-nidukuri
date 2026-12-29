// トップのリスト: 「産院にある」に印を付けると、自分で用意する物だけが残る。
// 印はこの端末(localStorage)にだけ残す。予定日は保存も送信もしない。
(function () {
  const KEY = 'shussan-nidukuri:v1';
  const items = Array.from(document.querySelectorAll('.item'));
  const buy = document.getElementById('buy');
  const san = document.getElementById('san');
  const ask = document.getElementById('ask');
  const offs = document.getElementById('off');
  const got = new Set(); // 用意が済んだ物
  const off = new Set(); // 自分には要らないので外した物
  const button = (id, nm, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.dataset[act === '外す' ? 'off' : 'back'] = id; b.textContent = act; b.setAttribute('aria-label', `${nm}を${act}`); return b; };
  const has = (li) => { const b = li.querySelector('.tick input'); return !!b && b.checked; };
  const also = (li) => { const b = li.querySelector('.also input'); return !!b && b.checked; };

  function update() {
    buy.textContent = ''; san.textContent = ''; ask.textContent = ''; offs.textContent = '';
    let left = 0, total = 0;
    items.forEach((li) => {
      const a = li.querySelector('.also');
      if (a) a.hidden = !has(li);
      const { id, nm, qty, add, page, more } = li.dataset;
      if (off.has(id)) { const o = document.createElement('li'); o.append(nm, button(id, nm, '戻す')); offs.append(o); return; }
      if (has(li)) { const s = document.createElement('li'); s.textContent = nm; san.append(s); }
      if (has(li) && !(a && also(li))) return;
      if (li.dataset.ask) { const k = document.createElement('li'); const t = document.createElement('span'); t.textContent = nm; k.append(t, button(id, nm, '外す')); ask.append(k); return; }
      total += 1; if (!got.has(id)) left += 1;
      const row = document.createElement('li');
      const label = document.createElement('label');
      const box = document.createElement('input'); box.type = 'checkbox'; box.checked = got.has(id); box.dataset.id = id;
      const text = document.createElement('span'); text.textContent = nm;
      const sm = has(li) ? add : qty;
      if (sm) { const e = document.createElement('small'); e.textContent = sm; text.append(e); }
      label.append(box, text); row.append(label, button(id, nm, '外す'));
      if (page) { const k = document.createElement('a'); k.className = 'to'; k.href = page; k.textContent = more; row.append(k); }
      buy.append(row);
    });
    const n = san.children.length;
    document.getElementById('ask-box').hidden = !ask.children.length;
    document.getElementById('off-box').hidden = !offs.children.length;
    document.getElementById('sum').textContent = total === 0 ? '自分で用意する物はありません。' : left === 0 ? `${total}種類、全部用意が済みました。` : `あと${left}種類(全部で${total}種類)`;
    document.getElementById('san-box').hidden = n === 0;
    document.getElementById('bar').textContent = left ? `自分で用意する物を見る(あと${left}種類)` : '自分で用意する物を見る';
    bar();
  }
  // 下の帯: 印を1つ付けてから出し、リストが見えたら隠す
  const bag = document.getElementById('bag');
  function bar() { document.getElementById('bar').hidden = !(bag.getBoundingClientRect().top >= window.innerHeight && (items.some(has) || got.size || off.size)); }
  ['scroll', 'resize'].forEach((t) => window.addEventListener(t, bar, { passive: true }));
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ san: items.filter(has).map((l) => l.dataset.id), also: items.filter(also).map((l) => l.dataset.id), got: [...got], off: [...off] }));
    } catch (e) { /* 保存できない環境では、今の画面だけで動かす */ }
  }
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    items.forEach((li) => {
      const t = li.querySelector('.tick input'), a = li.querySelector('.also input');
      if (t) t.checked = Array.isArray(s.san) && s.san.includes(li.dataset.id);
      if (a && Array.isArray(s.also)) a.checked = s.also.includes(li.dataset.id);
    });
    const known = (id) => items.some((li) => li.dataset.id === id); // 今のリストにない物は捨てる
    if (Array.isArray(s.got)) s.got.filter(known).forEach((id) => got.add(id));
    if (Array.isArray(s.off)) s.off.filter(known).forEach((id) => off.add(id));
  } catch (e) { /* 壊れた保存は無視する */ }

  let sent = false;
  document.querySelector('.pick').addEventListener('change', (e) => {
    if (e.target.checked) off.delete(e.target.closest('.item').dataset.id); // 外した物に印を付けたら、外したのを取り消す
    update(); save();
    if (!sent && window.gtag) { sent = true; window.gtag('event', 'list_use'); }
  });
  buy.addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    if (e.target.checked) got.add(id); else got.delete(id);
    update(); save();
    const b = buy.querySelector(`[data-id="${id}"]`); if (b) b.focus();
  });
  // 外す・戻す。押した後は、隣の物のボタンへフォーカスを移す(なければ見出しの枠へ)
  bag.addEventListener('click', (e) => {
    const b = e.target.closest('.mini'); if (!b) return;
    const id = b.dataset.off || b.dataset.back;
    const li = b.closest('li'), sib = (li.nextElementSibling || li.previousElementSibling || li).querySelector('.mini');
    const next = sib === b ? '' : sib.dataset.off || sib.dataset.back;
    if (b.dataset.off) off.add(id); else off.delete(id);
    update(); save();
    const to = next && bag.querySelector(`[data-off="${next}"], [data-back="${next}"]`);
    if (to) to.focus(); else bag.focus({ preventScroll: true });
  });
  document.getElementById('reset').addEventListener('click', () => {
    if (!window.confirm('この端末に残した印を全部消しますか?')) return;
    items.forEach((li) => { li.querySelectorAll('input').forEach((b) => { b.checked = b.defaultChecked; }); });
    got.clear(); off.clear(); update();
    try { localStorage.removeItem(KEY); } catch (e) { /* 何もしない */ }
  });
  document.getElementById('print').addEventListener('click', () => { if (window.gtag) window.gtag('event', 'list_print'); window.print(); });

  // 予定日(40週0日)から数える。日付は端末の中で計算するだけ
  const due = document.getElementById('due');
  function weeks() {
    let m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(due.value);
    // 年の打ち間違いなど、今から30日前〜300日後の外の日付は計算しない
    const gap = m ? (new Date(+m[1], +m[2] - 1, +m[3]) - Date.now()) / 864e5 : 0;
    const typing = !!m && +m[1] < 1000; // 年を打っている途中
    const odd = !!m && !typing && (gap < -30 || gap > 300);
    if (odd || typing) m = null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let ahead = 0;
    document.querySelectorAll('.weeks li').forEach((li) => {
      const t = li.querySelector('time');
      if (!m) { t.textContent = ''; t.removeAttribute('datetime'); return; }
      const d = new Date(+m[1], +m[2] - 1, +m[3] - (40 - Number(li.dataset.w)) * 7);
      const past = d < today; if (!past) ahead += 1;
      t.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日(${'日月火水木金土'[d.getDay()]})ごろ${past ? '(過ぎています)' : ''}`;
      t.dateTime = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    document.getElementById('due-e').textContent = odd ? '予定日の年と月を確かめてください。'
      : m && !ahead ? '目安の日は、どれも過ぎています。まず産院の案内を確かめて、書類と、お産の時に使う物からそろえてください。' : '';
  }
  due.value = ''; // 戻るボタンなどで残った日付を消す
  due.addEventListener('input', weeks);
  document.querySelectorAll('[data-js]').forEach((e) => { e.hidden = false; });
  update();
})();
