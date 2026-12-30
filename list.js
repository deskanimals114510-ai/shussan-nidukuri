// トップ: 1つずつ答えると、物が「産院の棚」と「自分のかばん」の間を動く。かばんの中身は、下の買い物リストになる。
// 答えと印はこの端末(localStorage)にだけ残す。予定日は保存も送信もしない。
(function () {
  const KEY = 'shussan-nidukuri:v2', OLD = 'shussan-nidukuri:v1';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const pics = {}; document.querySelectorAll('.mono').forEach((b) => { pics[b.dataset.id] = b.querySelector('svg'); });
  const all = Array.from(document.querySelectorAll('.item')).map((li) => {
    const t = (s) => { const p = li.querySelector(s); return p ? p.textContent.replace(/。$/, '') + '。' : ''; };
    return { ...li.dataset, ct: t('.src') + t('.nt') || t('.qty') };
  });
  const tips = {}; document.querySelectorAll('.grp .g-n').forEach((p) => { tips[p.previousElementSibling.textContent] = p.textContent; }); // 組ごとの一言
  const by = Object.fromEntries(all.map((x) => [x.id, x]));
  const asks = all.filter((x) => x.san); // 産院にある事がある物だけ、順に聞く
  const names = { san: '産院にある', jibun: '自分で入れる', both: '産院+自分の分も', ask: '分からない', off: '要らない' };
  const st = {}; // 答え: san / jibun / both / ask
  const off = new Set(); // 要らないので外した物。前の答えは st に残し、戻した時に使う
  const got = new Set(); // 用意が済んだ物

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // Object.hasOwn は iOS 15.3 までにない
  const list = (v) => (Array.isArray(v) ? v.filter((id) => own(by, id)) : []); // 今のリストにない物は捨てる
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      list(Object.keys(s.st || {})).forEach((id) => { if (own(names, s.st[id]) && s.st[id] !== 'off') st[id] = s.st[id]; });
      list(s.got).forEach((id) => got.add(id)); list(s.off).forEach((id) => off.add(id));
    } else { // 12/30より前の形で残っている印を引き継ぐ
      const o = JSON.parse(localStorage.getItem(OLD)) || {};
      list(o.san).forEach((id) => { st[id] = by[id].add && list(o.also).includes(id) ? 'both' : 'san'; });
      list(o.off).forEach((id) => off.add(id));
      list(o.got).forEach((id) => got.add(id));
    }
  } catch (e) { /* 壊れた保存は無視する */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ st, got: [...got], off: [...off] })); localStorage.removeItem(OLD); } catch (e) { /* 保存できない環境では、今の画面だけで動かす */ }
  }

  const open = (x) => !st[x.id] && !off.has(x.id); // まだ答えていない
  const past = []; // 「1つ戻る」で戻る先
  let cur = (asks.find(open) || asks[0]).id, moved = '';

  function tile(x, word) {
    const li = el('li'), b = el('button', x.id === moved ? 'mono new' : 'mono');
    b.type = 'button'; b.dataset.id = x.id;
    if (x.id === cur) b.setAttribute('aria-current', 'true');
    b.append(pics[x.id].cloneNode(true), el('span', '', x.short));
    if (word) b.append(el('span', word === '自分の分' ? 'q own' : 'q', word));
    li.append(b); return li;
  }
  function draw() {
    const san = all.filter((x) => !off.has(x.id) && (st[x.id] === 'san' || st[x.id] === 'both'));
    const mine = all.filter((x) => !off.has(x.id) && st[x.id] !== 'san');
    $('ita').replaceChildren(...(san.length ? san.map((x) => tile(x)) : [el('li', 'none', 'もらえる物・借りられる物が、ここへ移ります')]));
    $('san-n').textContent = san.length ? `${san.length}種類` : '';
    $('pokes').replaceChildren(...[...new Set(all.map((x) => x.g))].flatMap((g) => {
      const xs = mine.filter((x) => x.g === g); if (!xs.length) return [];
      const d = el('div', tips[g] ? 'poke sayaka' : 'poke'), ul = el('ul');
      d.append(el('h3', '', g), ...(tips[g] ? [el('p', '', tips[g])] : []), ul);
      ul.append(...xs.map((x) => tile(x, st[x.id] === 'ask' ? '産院に聞く' : st[x.id] === 'both' ? '自分の分' : '')));
      return [d];
    }));
    const x = by[cur], rest = asks.filter(open).length;
    $('f-ic').replaceChildren(pics[cur].cloneNode(true)); $('f-nm').textContent = x.nm; $('f-ct').textContent = x.ct;
    $('ans').replaceChildren(...(x.san ? ['san', 'jibun', ...(x.add ? ['both'] : x.ask ? ['off'] : []), 'ask'] : ['jibun', 'off']).map((k) => {
      const b = el('button', `a-${k}`, names[k]); b.type = 'button'; b.dataset.k = k;
      b.setAttribute('aria-pressed', String((off.has(cur) ? 'off' : st[cur] || (x.san ? '' : 'jibun')) === k)); return b;
    }));
    $('prog').textContent = rest ? `あと${rest}種類` : `ひと通り見ました。${mine.some((m) => st[m.id] === 'ask') ? '「産院に聞く」と付いた物は、買う前に聞いてください。' : ''}`;
    $('prog').className = rest ? '' : 'end'; $('back').hidden = !past.length;
    $('yet').hidden = !rest; $('yet').firstElementChild.textContent = `まだ見比べていない物が、${rest}種類入っています。`;
    lists(mine, san); moved = '';
  }
  function mini(x, act) {
    const b = el('button', 'mini', act); b.type = 'button'; b.dataset[act === '外す' ? 'off' : 'back'] = x.id;
    b.setAttribute('aria-label', `${x.nm}を${act}`); return b;
  }
  function lists(mine, san) {
    const wait = (x) => st[x.id] === 'ask' || (x.ask && !st[x.id]); // 産院に聞いてから決める物
    const buy = mine.filter((x) => !wait(x)), ask = mine.filter(wait), away = all.filter((x) => off.has(x.id));
    $('buy').replaceChildren(...buy.map((x) => {
      const li = el('li'), label = el('label'), box = el('input'), text = el('span', '', x.nm);
      box.type = 'checkbox'; box.checked = got.has(x.id); box.dataset.id = x.id;
      const n = st[x.id] === 'both' ? x.add : x.ask ? '' : x.qty; if (n) text.append(el('small', '', n));
      label.append(box, text); li.append(label, mini(x, '外す'));
      if (x.page) { const a = el('a', 'to', x.more); a.href = x.page; li.append(a); }
      return li;
    }));
    $('ask').replaceChildren(...ask.map((x) => { const li = el('li'); li.append(el('span', '', x.nm), mini(x, '外す')); return li; }));
    $('san').replaceChildren(...san.map((x) => el('li', '', x.nm)));
    $('off').replaceChildren(...away.map((x) => { const li = el('li'); li.append(x.nm, mini(x, '戻す')); return li; }));
    $('ask-box').hidden = !ask.length; $('san-box').hidden = !san.length; $('off-box').hidden = !away.length;
    const left = buy.filter((x) => !got.has(x.id)).length;
    $('sum').textContent = !buy.length ? '自分で用意する物はありません。' : !left ? `${buy.length}種類、全部用意が済みました。` : `あと${left}種類(全部で${buy.length}種類)`;
  }
  let sent = false;
  const used = () => { if (!sent && window.gtag) { sent = true; window.gtag('event', 'list_use'); } };

  $('ans').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || e.detail > 1) return; // 2度押しで、次の物まで答えないようにする
    const y = $('ans').getBoundingClientRect().top, k = b.dataset.k, was = by[cur];
    const last = asks.filter(open).length === 1 && open(was) && was.san;
    if (k === 'off') off.add(cur); else { st[cur] = k; off.delete(cur); }
    moved = cur; past.push(cur);
    const i = asks.indexOf(was), next = [...asks.slice(i + 1), ...asks.slice(0, i + 1)].find(open);
    if (next) cur = next.id;
    draw(); save(); used();
    $('say').textContent = `${was.nm}は「${names[k]}」。${cur === was.id ? '' : `次は${by[cur].nm}。`}`;
    // 棚が伸びても、続けて押すボタンが指の下からずれないようにする
    window.scrollBy({ top: $('ans').getBoundingClientRect().top - y, behavior: 'instant' });
    if (last) $('fuda').scrollIntoView({ block: 'nearest' }); // 終わりの案内を画面に入れる
    ($('ans').querySelector(`[data-k="${k}"]`) || $('ans').firstElementChild).focus({ preventScroll: true });
  });
  $('ans').addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }); // 押しっぱなし
  $('back').addEventListener('click', () => {
    cur = past.pop(); draw(); $('say').textContent = `${by[cur].nm}に戻りました。`;
    ($('ans').querySelector('[aria-pressed=true]') || $('ans').firstElementChild).focus({ preventScroll: true });
  });
  $('scene').addEventListener('click', (e) => {
    const b = e.target.closest('.mono'); if (!b) return;
    cur = b.dataset.id; draw(); $('say').textContent = by[cur].nm;
    const r = $('fuda').getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) $('fuda').scrollIntoView({ block: 'center' });
    $('ans').firstElementChild.focus({ preventScroll: true });
  });
  $('buy').addEventListener('change', (e) => {
    const id = e.target.dataset.id;
    if (e.target.checked) got.add(id); else got.delete(id);
    draw(); save(); used();
    $('buy').querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
  });
  // 外す・戻す。押した後は、隣の物のボタンへフォーカスを移す(なければ見出しの枠へ)
  $('bag').addEventListener('click', (e) => {
    const b = e.target.closest('.mini'); if (!b) return;
    const li = b.closest('li'), sib = (li.nextElementSibling || li.previousElementSibling || li).querySelector('.mini');
    const next = sib === b ? '' : sib.dataset.off || sib.dataset.back;
    if (b.dataset.off) off.add(b.dataset.off); else off.delete(b.dataset.back);
    draw(); save(); used();
    ((next && $('bag').querySelector(`[data-off="${next}"], [data-back="${next}"]`)) || $('bag')).focus({ preventScroll: true });
  });
  $('reset').addEventListener('click', () => {
    if (!window.confirm('この端末に残した答えと印を、全部消しますか?')) return;
    Object.keys(st).forEach((k) => delete st[k]); got.clear(); off.clear(); past.length = 0; cur = asks[0].id; draw();
    try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch (e) { /* 何もしない */ }
  });
  $('print').addEventListener('click', () => { if (window.gtag) window.gtag('event', 'list_print'); window.print(); });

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
  $('kazu').classList.add('on'); $('grps').open = false; // かばんに絵があるので、一覧は件数のある物だけにして閉じておく
  draw();
})();
