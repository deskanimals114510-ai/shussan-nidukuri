// 産院を、名前と都道府県で探す(産院の表と、トップの下書き)。入れた言葉はどこにも送らない。
(function () {
  const norm = (s) => s.normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)) // ひらがな→カタカナ
    .replace(/[ァィゥェォ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 1)).replace(/ヶ/g, 'ケ') // ウィメンズ=ウイメンズ
    .replace(/・/g, '').replace(/附/g, '付');
  // 探す言葉を空白で分け、全部含む物の番号を返す
  window.saninFind = (names) => { const ns = names.map((s) => norm(s).replace(/\s/g, '')); return (v) => { const w = norm(v).split(/\s+/).filter(Boolean); return w.length ? ns.flatMap((s, i) => (w.every((x) => s.includes(x)) ? [i] : [])) : null; }; };
  const q = document.getElementById('q');
  if (!q) return;
  const rows = Array.from(document.querySelectorAll('.comp tbody tr'));
  const find = window.saninFind(rows.map((r) => r.cells[0].textContent));
  q.value = '';
  q.addEventListener('input', () => {
    const hit = find(q.value), n = hit && hit.length;
    rows.forEach((r, i) => { r.hidden = !!hit && !hit.includes(i); });
    document.getElementById('q-c').textContent = hit ? (n ? ` ${n}件あります。` : ' 見つかりません。漢字や、名前の一部だけでも試してください。表にない産院は、産院のサイトか、もらった案内を見てください。') : '';
  });
  document.querySelector('.find').hidden = false;
})();
