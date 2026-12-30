// Tela inicial: cena em pixel art desenhada com os próprios sprites do jogo.
(() => {
  const box = document.getElementById('pstart'), cv = document.getElementById('capacv'), dlg = document.getElementById('dlg'), g = cv.getContext('2d');
  const bg = document.createElement('canvas'), b = bg.getContext('2d');
  let W = 0, H = 0, sheep = [];
  const rand = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const coast = x => H - Math.max(14, H * .11) + Math.sin(x / 17) * 4 + Math.sin(x / 7) * 1.5;
  const road = x => H * .74 + Math.sin(x / 31) * 6;
  const put = (c, s, x, y) => c.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height));
  const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); };
  function paint() {
    const r = rand(11), items = [];
    rect(b, '#5a9e45', 0, 0, W, H);
    for (let i = 0; i < W * H / 22; i++) rect(b, r() < .5 ? '#66ad4c' : '#4f8f3f', r() * W, r() * H, 2, 1);
    for (let x = 0; x < W; x += 2) { const y = road(x); rect(b, '#8a6a45', x, y - 4, 2, 9); rect(b, '#b8925e', x, y - 3, 2, 7); }
    for (let x = 0; x < W; x += 2) { const y = coast(x); rect(b, '#e5cf8e', x, y - 4, 2, 4); rect(b, '#d8f4ff', x, y, 2, 2); rect(b, '#3a86b4', x, y + 2, 2, H); }
    for (let i = 0; i < W / 3; i++) { const x = r() * W, y = coast(x) + 6 + r() * 20; rect(b, '#5aa8cc', x, y, 4, 1); }
    // uma vila de cada povo nos cantos
    const vw = Math.min(W * .24, 70), top = Math.max(20, H * .12), low = road(0) - 12;
    [[vw * .62, top, 0], [W - vw * .62, top, 1], [vw * .62, low, 2], [W - vw * .62, low, 3]].forEach(([x, y, k]) => {
      items.push([S.castle[k], x, y], [S.house[k], x - 19, y + 9], [S.house[k], x + 19, y + 10], [S.unit[k][0], x + 2, y + 13]);
    });
    // mata em volta, deixando o meio livre para os botões
    for (let i = 0; i < W * H / 260; i++) {
      const x = r() * W, y = 8 + r() * H, edge = Math.abs(x - W / 2) / (W / 2);
      if (y > coast(x) - 6 || Math.abs(y - road(x)) < 10 || r() > edge * edge + .04) continue;
      if (Math.abs(x - W / 2) < W * .42 && y > H * .18 && y < H * .66) continue; // deixa a coluna dos botões livre
      if (items.some(([, ix, iy]) => Math.abs(ix - x) < 20 && y > iy - 28 && y < iy + 16)) continue;
      const t = r(); items.push([t < .4 ? S.oak[i % 3] : t < .65 ? S.pine[0] : t < .75 ? S.bush[i % 2] : t < .82 ? S.rock : S.flower[i % 3], x, y]);
    }
    items.sort((p, q) => p[2] - q[2]).forEach(([s, x, y]) => put(b, s, x, y));
    sheep = Array.from({ length: 4 }, (_, i) => [W * (.2 + .2 * i) + r() * 10, road(0) + 14 + r() * 8]);
  }
  function frame() {
    if (!dlg.open || !dlg.classList.contains('capa') || document.hidden) return;
    const s = Math.max(2, Math.round(Math.min(box.clientWidth, box.clientHeight) / 180)), w = Math.ceil(box.clientWidth / s), h = Math.ceil(box.clientHeight / s);
    if (!w || !h) return;
    if (w !== W || h !== H) { W = cv.width = bg.width = w; H = cv.height = bg.height = h; cv.style.width = w * s + 'px'; cv.style.height = h * s + 'px'; paint(); }
    const t = performance.now() / 1000, f = (t * 4 | 0) % 2;
    g.drawImage(bg, 0, 0);
    for (let i = 0; i < W / 14; i++) if ((i + (t * 2 | 0)) % 5 === 0) { const x = i * 14 + 3; rect(g, '#d8f4ff', x, coast(x) + 8 + i % 3 * 4, 3, 1); }
    sheep.forEach(([x, y], i) => put(g, S.unit[K.SHEEP][Math.sin(t / 3 + i) > 0 ? 0 : 2], x + Math.sin(t / 3 + i) * 8, y));
    // os quatro povos em viagem pela estrada
    for (let k = 0; k < 4; k++) { const x = (t * 9 + (3 - k) * 14) % (W + 70) - 20; put(g, S.unit[k][f], x, road(x) + 3); }
    const bx = W - (t * 5 % (W + 40)) + 20; put(g, barcoSprite(0), bx, coast(bx) + 17 + f);
    const dx = (t * 16 + W * .7) % (W + 120) - 40, dy = H * .12 + Math.sin(t) * 6;
    g.fillStyle = 'rgba(20,10,30,.25)'; g.fillRect(dx - 8 | 0, dy + 22 | 0, 16, 3);
    put(g, S.unit[K.DRAGON][f], dx, dy);
  }
  setInterval(frame, 100); addEventListener('resize', frame); frame();
})();
