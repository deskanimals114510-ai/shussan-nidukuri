// トップ: 案内と同じ書き方の所を押すと「うちの産院の1枚」ができる。
// 答えと印はこの端末(localStorage)にだけ残す。産院の名前と予定日は、保存も送信もしない。
(function () {
  const KEY = 'shussan-nidukuri:v2', OLD = 'shussan-nidukuri:v1'; // v2は12/30の「棚とかばん」と同じ名前。答えの種類が増えただけなので、そのまま読める
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const rows = Array.from(document.querySelectorAll('.row'));
  const asks = rows.map((r) => r.dataset), own = Array.from($('out').querySelectorAll('li[data-id]')).map((li) => ({ ...li.dataset }));
  const all = [...asks, ...own], by = Object.fromEntries(all.map((x) => [x.id, x])), rowOf = (id) => rows.find((r) => r.dataset.id === id);
  const [bagNote, yetNote] = Array.from($('out').querySelectorAll('.sec > p')).map((p) => p.textContent);
  // 答え: 言葉と、点の色(style.cssの .k-)
  const W = { san: ['産院にある', 'san'], rent: ['借りられる', 'rent'], both: ['自分の分もいる', 'both'], jibun: ['持参', 'jibun'], opt: ['必要な人だけ', 'gray'], ask: ['産院に聞く', 'none'] };
  const st = {}, off = new Set(), got = new Set(), draft = new Set(); // off=外した物(答えは残す)、got=用意が済んだ物、draft=産院を選んで入れた下書き

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // Object.hasOwn は iOS 15.3 までにない
  const list = (v) => (Array.isArray(v) ? v.filter((id) => has(by, id)) : []); // 今のリストにない物は捨てる
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      list(Object.keys(s.st || {})).forEach((id) => { if (has(W, s.st[id]) && rowOf(id)) st[id] = s.st[id]; });
      list(s.got).forEach((id) => got.add(id)); list(s.off).forEach((id) => off.add(id));
      list(s.draft).forEach((id) => { if (st[id]) draft.add(id); });
    } else { // 12/30より前の形で残っている印を引き継ぐ
      const o = JSON.parse(localStorage.getItem(OLD)) || {};
      list(o.san).forEach((id) => { if (rowOf(id)) st[id] = by[id].add && list(o.also).includes(id) ? 'both' : 'san'; });
      list(o.off).forEach((id) => off.add(id)); list(o.got).forEach((id) => got.add(id));
    }
  } catch (e) { /* 壊れた保存は無視する */ }
  const raw = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  let seen = raw(); // この画面が知っている、最後の保存
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ st, got: [...got], off: [...off], draft: [...draft] })); localStorage.removeItem(OLD); } catch (e) { /* 保存できない環境では、今の画面だけで動かす */ }
    seen = raw();
  }
  let sent = false;
  const count = (name) => { if (window.gtag) window.gtag('event', name); };
  const used = () => { if (!sent && window.gtag) { sent = true; count('list_use'); } };

  const todo = (x) => !st[x.id] && !off.has(x.id); // まだ見比べていない
  const rest = (x) => todo(x) || (draft.has(x.id) && !off.has(x.id)); // 下書きも、押して確かめるまでは残り
  const how = (x) => (todo(x) && rowOf(x.id) ? (x.ask ? '' : x.qty) : st[x.id] === 'ask' ? (x.home ? '手持ちがあれば、それを入れておく' : '') : st[x.id] === 'both' ? x.add || (x.ask ? '' : x.qty) : x.ask ? '' : [x.qty, x.nt].filter(Boolean).map((t) => t.replace(/。$/, '')).join('。'));
  // 1枚の中身。画面と「家の人に送る」で同じ物を使う
  function parts() {
    const on = (...k) => asks.filter((x) => !off.has(x.id) && k.includes(st[x.id])), mine = own.filter((x) => !off.has(x.id));
    return [
      { t: '自分で用意する', c: 'k-jibun', xs: on('both', 'jibun'), box: true },
      { t: 'どの産院でも、自分で持って行く', c: '', xs: mine.filter((x) => x.g !== 'osan'), box: true },
      { t: 'お産の時に使う袋へ', c: '', xs: mine.filter((x) => x.g === 'osan'), box: true, note: bagNote },
      { t: '買う前に、産院に聞く', c: 'k-none', xs: on('ask'), cut: true, note: '次の健診で、まとめて聞けます。' },
      { t: '必要な人だけ', c: 'k-gray', xs: on('opt'), name: true, cut: true },
      { t: 'まだ見比べていない物', c: 'yet', xs: asks.filter(todo), note: yetNote },
      { t: '産院にある・借りられる', c: 'k-san flat', xs: on('san', 'rent', 'both'), name: true },
      { t: '外した物', c: 'cutout', xs: all.filter((x) => off.has(x.id)), name: true, back: true },
    ].filter((s) => s.xs.length);
  }
  const label = (x, s) => (s.c.startsWith('k-san') ? x.nm + ({ rent: '(借りる)', both: '(自分の分も)' }[st[x.id]] || '') : x.nm) + (draft.has(x.id) && !s.back ? '(下書き)' : '');
  function line(x, s) {
    const li = el('li'), text = el('span'), q = s.name ? '' : how(x);
    text.append(el('b', '', label(x, s))); if (q) text.append(el('p', '', q));
    if (s.box) {
      const l = el('label'), c = el('input'); c.type = 'checkbox'; c.dataset.id = x.id; c.checked = got.has(x.id);
      l.append(c, text); li.append(l);
    } else li.append(text);
    if (s.box || s.cut || s.back) {
      const b = el('button', 'mini', s.back ? '戻す' : '外す'); b.type = 'button'; b.dataset.mini = x.id;
      b.setAttribute('aria-label', `${x.nm}を${b.textContent}`); li.append(b);
    }
    if (x.page && (s.box || s.c === 'yet')) { const a = el('a', 'to', x.more); a.href = x.page; li.append(a); }
    return li;
  }
  function total() {
    const left = asks.filter(todo).length, d = asks.filter(rest).length - left, need = parts().filter((s) => s.box).flatMap((s) => s.xs), done = need.filter((x) => got.has(x.id)).length;
    $('sum').textContent = (left ? `まだ見比べていない物が、${left}種類あります。` : d ? '' : '案内と全部見比べました。') + (d ? `下書きのままの物が、${d}種類。案内と同じか確かめて、押してください。` : '') + (done ? `用意できた物は${need.length}種類のうち${done}種類。` : '');
  }
  function draw() {
    rows.forEach((r) => {
      const id = r.dataset.id, a = off.has(id) ? '' : st[id];
      r.classList.toggle('done', !!a || off.has(id));
      const i = a ? [el('i', `k-${W[a][1]}`), `${draft.has(id) ? '下書き: ' : ''}${W[a][0]}`] : off.has(id) ? ['外した物'] : [];
      r.querySelector('.r').replaceChildren(...i);
      r.querySelectorAll('.g').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === a)));
    });
    const left = asks.filter(rest).length;
    $('bt').textContent = left ? `あと${left}種類` : '見比べ完了';
    $('shin').replaceChildren(...asks.map((x) => el('i', todo(x) ? '' : `on k-${off.has(x.id) ? 'gray' : W[st[x.id]][1]}`)));
    $('out').replaceChildren(...parts().map((s) => {
      const d = el('div', `sec ${s.c}`), h = el('h3', '', s.t), u = el('ul');
      h.append(el('span', '', `${s.xs.length}種類`)); u.append(...s.xs.map((x) => line(x, s)));
      d.append(h, ...(s.note ? [el('p', '', s.note)] : []), u); return d;
    }));
    total();
  }
  function open(r) { rows.forEach((x) => { x.querySelector('.t').setAttribute('aria-expanded', String(x === r)); x.querySelector('.p').hidden = x !== r; }); }

  $('rows').addEventListener('click', (e) => {
    const r = e.target.closest('.row'), t = e.target.closest('.t'), g = e.target.closest('.g');
    if (e.detail > 1 || (!t && !g)) return; // 2度押しで、次の物まで答えないようにする
    const id = r.dataset.id, before = asks.filter(rest).length, y = r.getBoundingClientRect().top;
    const stay = (z) => window.scrollBy({ top: z.getBoundingClientRect().top - Math.max(y, 8), behavior: 'instant' }); // zを、いま押した所と同じ高さに出す
    if (t) { open(t.getAttribute('aria-expanded') === 'true' ? null : r); stay(r); return; }
    if (st[id] === g.dataset.k && !draft.has(id) && !off.has(id)) { // 同じ答えをもう1度押すと、「まだ」に戻る
      delete st[id]; draw(); save(); $('say').textContent = `${r.dataset.nm}の答えを消しました。`; return;
    }
    st[id] = g.dataset.k; off.delete(id); draft.delete(id); draw(); save(); used();
    const i = rows.indexOf(r), next = [...rows.slice(i + 1), ...rows.slice(0, i)].find((x) => rest(x.dataset));
    const said = `${r.dataset.nm}は「${W[st[id]][0]}」。`;
    open(next || null);
    if (!next && before) { // 最後の1つを押した時は、できた1枚を見せる
      $('say').textContent = `${said}全部見比べました。`; $('ichi').scrollIntoView({ block: 'start', behavior: 'instant' }); $('ichi').focus({ preventScroll: true }); return;
    }
    const z = next || r;
    $('say').textContent = said + (next ? `次は${next.dataset.nm}。` : '');
    stay(z);
    z.querySelector('.t').focus({ preventScroll: true });
  });
  $('rows').addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }); // 押しっぱなし
  $('out').addEventListener('change', (e) => { const id = e.target.dataset.id; if (e.target.checked) got.add(id); else got.delete(id); total(); save(); used(); });
  // 外す・戻す。押した後は、隣の物のボタンへフォーカスを移す(なければ1枚の枠へ)
  $('out').addEventListener('click', (e) => {
    const b = e.target.closest('.mini'); if (!b || e.detail > 1) return; // 2度押しで、次の物まで外さないようにする
    const li = b.closest('li'), sib = li.nextElementSibling || li.previousElementSibling, next = sib && sib.querySelector('.mini').dataset.mini, id = b.dataset.mini;
    if (off.has(id)) off.delete(id); else off.add(id);
    draw(); save(); used();
    ((next && $('out').querySelector(`[data-mini="${next}"]`)) || $('ichi')).focus({ preventScroll: true });
  });

  // 産院を選ぶと、あった物だけ下書きを入れる。自分で押した答えと、外した物は変えない
  const clin = JSON.parse($('clin').textContent), find = window.saninFind(clin.map((c) => c[1] + c[0]));
  $('cq').value = '';
  $('cq').addEventListener('input', () => {
    const hit = find($('cq').value) || [], q = $('cq').value.trim();
    $('cq-c').textContent = q ? `${hit.length}件あります。` : '';
    $('cl').replaceChildren(...hit.slice(0, 8).map((i) => {
      const li = el('li'), b = el('button', '', `${clin[i][0]}(${clin[i][1]})`); b.type = 'button'; b.dataset.i = i; li.append(b); return li;
    }), ...(hit.length > 8 ? [el('li', '', `ほかに${hit.length - 8}件。名前を足すと絞れます。`)] : q && !hit.length ? [el('li', '', '見つかりません。名前の一部だけでも試してください。ない時は、手元の案内を見て下で押してください。')] : []));
  });
  $('cl').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const [name, , url, v, old, also] = clin[b.dataset.i];
    draft.forEach((id) => delete st[id]); draft.clear(); // 前に選んだ産院の下書きは消す
    const put = Object.keys(v).filter((id) => todo(by[id])); put.forEach((id) => { st[id] = v[id]; draft.add(id); });
    draw(); save(); used(); open(rows.find((r) => rest(r.dataset)) || null);
    $('cq').value = ''; $('cq-c').textContent = ''; $('cl').replaceChildren(); $('pick').open = false;
    const a = el('a', '', '公式の案内を開く'); a.href = url;
    $('cs').replaceChildren((put.length ? `${name}の下書きを、${put.length}種類入れました(${put.map((id) => by[id].nm).join('、')})。手元の案内と同じか、1つずつ押して確かめてください。` : `${name}の案内から、新しく入れる下書きはありませんでした。`)
      + (also ? 'パジャマは、産院にあっても、持参の話が書いてあります。案内を見て押してください。' : '') + (old ? `これは${old}年の案内です。今と違うかもしれません。` : ''), a);
    $('pick').querySelector('summary').focus({ preventScroll: true }); $('pick').scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  $('send').addEventListener('click', async () => {
    const text = ['出産の入院の持ち物', ...parts().filter((s) => !s.back).flatMap((s) => ['', `■${s.t}`, ...s.xs.map((x) => `・${label(x, s)}${s.box && got.has(x.id) ? '(用意済み)' : ''}${!s.name && how(x) ? `: ${how(x)}` : ''}`)]), '', location.origin + location.pathname].join('\n');
    count('list_share'); $('sent').textContent = '';
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return; } // やめた時と、もう開いている時。ほかはコピーへ
    }
    try {
      await navigator.clipboard.writeText(text); $('sent').textContent = 'コピーしました。LINEやメールに貼って送れます。';
    } catch (e) { $('sent').textContent = 'この端末では送れませんでした。印刷か、画面の写真を使ってください。'; }
  });
  $('print').addEventListener('click', () => { count('list_print'); window.print(); });
  $('reset').addEventListener('click', () => {
    if (!window.confirm('この端末に残した答えと印を、全部消しますか?')) return;
    Object.keys(st).forEach((k) => delete st[k]); [off, got, draft].forEach((s) => s.clear()); $('cs').replaceChildren(); $('sent').textContent = ''; draw(); open(rows[0]);
    try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch (e) { /* 何もしない */ }
    seen = raw();
  });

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
  draw(); open(rows.find((r) => rest(r.dataset)) || null);
  window.addEventListener('storage', (e) => { if (e.key === KEY) location.reload(); }); // ほかのタブで答えた分を、古い中身で上書きしない
  window.addEventListener('pageshow', (e) => { if (e.persisted && raw() !== seen) location.reload(); }); // 戻るボタンで出た古い画面も、同じ
})();
