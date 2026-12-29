// 産院の表を、名前と都道府県で絞る。入れた言葉はどこにも送らない。
(function () {
  const q = document.getElementById('q');
  const rows = Array.from(document.querySelectorAll('.comp tbody tr'));
  const norm = (s) => s.normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)) // ひらがな→カタカナ
    .replace(/[ァィゥェォ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 1)).replace(/ヶ/g, 'ケ') // ウィメンズ=ウイメンズ
    .replace(/・/g, '').replace(/附/g, '付');
  const names = rows.map((r) => norm(r.cells[0].textContent).replace(/\s/g, ''));
  q.value = '';
  q.addEventListener('input', () => {
    const w = norm(q.value).split(/\s+/).filter(Boolean); // 空白で区切った言葉を全部含む物
    let n = 0;
    rows.forEach((r, i) => { r.hidden = !w.every((x) => names[i].includes(x)); if (!r.hidden) n += 1; });
    document.getElementById('q-c').textContent = w.length ? (n ? ` ${n}件あります。` : ' 見つかりません。漢字や、名前の一部だけでも試してください。表にない産院は、産院のサイトか、もらった案内を見てください。') : '';
  });
  document.querySelector('.find').hidden = false;
})();
