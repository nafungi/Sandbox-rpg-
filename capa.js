// Tela inicial: cena em pixel art (entardecer, castelo, floresta, batalhas, dragão) feita com os sprites do jogo.
(() => {
  const box = document.getElementById('pstart'), cv = document.getElementById('capacv'), dlg = document.getElementById('dlg'), g = cv.getContext('2d');
  const bg = document.createElement('canvas'), b = bg.getContext('2d');
  let W = 0, H = 0, L, deco, path = [], len = 0;
  const rand = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const put = (c, s, x, y, z = 1) => c.drawImage(s, Math.round(x - s.width * z / 2), Math.round(y - s.height * z), s.width * z, s.height * z);
  const shade = (c, x, y, w) => rect(c, 'rgba(20,10,40,.28)', x - w / 2, y - 2, w, 3);

  // posições: em pé o castelo fica no alto; deitado fica à esquerda, fora da coluna dos botões
  function layout() {
    const tall = H > W * 1.15;
    const base = tall ? Math.round(Math.max(68, H * .205)) : Math.round(H * .5);
    const cx = tall ? W * .4 : Math.max(36, W * .17);
    L = { tall, base, cx, hz: base - 12, dx: tall ? W - 36 : W - Math.max(40, W * .17), dy: tall ? Math.max(40, base - 34) : H * .27 };
    const P = tall
      ? [[cx, base - 2], [W * .62, H * .28], [W * .3, H * .45], [W * .72, H * .6], [W * .55, H * .73], [W * .36, H * .84], [W * .55, H * .93], [W * .5, H + 14]]
      : [[cx, base - 2], [cx + 10, H * .62], [W * .26, H * .74], [W * .42, H * .84], [W * .6, H * .82], [W * .78, H * .9], [W + 14, H * .93]];
    path = []; len = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, y0] = P[i], [x1, y1] = P[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
      for (let j = 0; j < n; j++) {
        const t = j / n, e = t * t * (3 - 2 * t);
        const x = tall ? x0 + (x1 - x0) * e : x0 + (x1 - x0) * t, y = tall ? y0 + (y1 - y0) * t : y0 + (y1 - y0) * e;
        if (path.length) len += Math.hypot(x - path[path.length - 1][0], y - path[path.length - 1][1]);
        path.push([x, y, len]);
      }
    }
  }
  const at = d => path.find(p => p[2] >= d) || path[path.length - 1];
  const nearPath = (x, y, m) => path.some(([px, py]) => Math.abs(px - x) < m && Math.abs(py - y) < m);
  // cantos onde acontecem as lutas
  const fights = () => L.tall
    ? [[W * .24, H * .755], [W * .77, H * .81], [W * .24, H * .93], [W * .8, H * .96]]
    : [[W * .12, H * .9], [W * .83, H * .68], [W * .3, H * .97], [W * .7, H * .98]];

  function mountains(r, y, amp, col, snow, step) {
    let x = -step;
    while (x < W + step) {
      const h = amp * (.55 + r() * .45), half = h * (.95 + r() * .4);
      for (let l = 0; l < h; l++) {
        const w = half * (l + 1) / h;
        rect(b, col, x - w, y - h + l, w * 2, 1);
        rect(b, 'rgba(20,10,40,.22)', x, y - h + l, w, 1);
        if (snow && l < h * .28) rect(b, snow, x - w, y - h + l, w * (l % 3 ? 1.5 : 2), 1);
      }
      x += step * (.7 + r() * .6);
    }
  }

  function paint() {
    const r = rand(23), { base, cx, hz, tall } = L, items = [];
    deco = decoSprites();
    // céu do entardecer
    ['#1d1745', '#2c1f5c', '#4a2a72', '#74357c', '#a8457a', '#d8616a', '#f28a5c', '#ffb864'].forEach((c, i, a) => {
      rect(b, c, 0, i * hz / a.length, W, hz / a.length + 1);
      if (i) for (let x = i % 2 * 2; x < W; x += 4) rect(b, c, x, i * hz / a.length - 2, 2, 1);
    });
    for (let i = 0; i < W / 3; i++) rect(b, r() < .7 ? '#fff5d6' : '#b7a8ff', r() * W, r() * hz * .5, 1, 1);
    const mx = tall ? W * .1 : W * .4, my = tall ? Math.max(16, hz * .25) : H * .1;
    for (let y = -9; y <= 9; y++) { const w = Math.round(Math.sqrt(81 - y * y)); rect(b, '#fff1c2', mx - w, my + y, w * 2, 1); }
    rect(b, '#e8d49a', mx - 4, my - 3, 3, 3); rect(b, '#e8d49a', mx + 2, my + 2, 4, 3);
    mountains(r, hz + 6, Math.min(46, hz * .55), '#5b3a7a', '#e9d9f5', 44);
    mountains(r, hz + 10, Math.min(28, hz * .34), '#3f2f66', null, 30);
    // chão
    rect(b, '#2f6b48', 0, hz + 8, W, H);
    ['#35774b', '#3f874d', '#4a9750', '#55a352'].forEach((c, i) => {
      const y0 = hz + 8 + (H - hz) * (i + .4) / 5;
      for (let x = 0; x < W; x += 2) rect(b, c, x, y0 + Math.sin(x / 23 + i * 2) * 5, 2, H);
    });
    for (let i = 0; i < W * H / 30; i++) rect(b, r() < .5 ? 'rgba(180,235,120,.22)' : 'rgba(10,40,30,.22)', r() * W, hz + 12 + r() * (H - hz), 2, 1);
    // fileira de pinheiros no horizonte
    for (let x = 0; x < W + 8; x += 6) { const s = S.pine[0]; put(b, s, x + r() * 3, hz + 15 + r() * 5); }
    // morro do castelo
    for (let l = 0; l < 26; l++) { const w = 38 + 24 * Math.sqrt(l / 26); rect(b, OUT, cx - w - 1, base - 6 + l, w * 2 + 2, 1); rect(b, l < 3 ? '#8fd14f' : l < 14 ? '#4fa83d' : '#3f874d', cx - w, base - 6 + l, w * 2, 1); }
    // trilha
    for (const [col, extra, hi] of [[OUT, 2, 0], ['#8a6a45', 1, 0], ['#c9a06a', -1, 0], ['#dcb880', -4, 1]]) for (const [x, y] of path) {
      const k = Math.max(0, Math.min(1, (y - base) / (H - base))), w = 4 + k * 17 + extra;
      if (w > 0) rect(b, col, x - w / 2, y - (hi ? 0 : 2), w, hi ? 2 : 5);
    }
    for (const [x, y] of path) if (r() < .25) rect(b, '#8a6a45', x - 5 + r() * 10, y + r() * 3, 2, 1);
    put(b, casteloCidade(0), cx, base + 2);
    // torre do mago e casas aos pés do castelo
    const vy = base + 22;
    items.push([S.vb.torre[0], cx + (tall ? 58 : 50), base + 8], [S.house[0], cx - 40, vy], [S.house[1], cx + 34, vy + 6]);
    // floresta: cogumelos gigantes, carvalhos, pinheiros, arbustos e flores
    const spots = fights(), big = [deco[0], deco[1]];
    const feet = [[.04, .42], [.96, .36], [.05, .66], [.95, .68], [.06, .84], [.95, .9], [.46, .985]];
    feet.forEach(([x, y], i) => items.push([big[i % 2], W * x, Math.max(hz + 34, H * y + (tall ? 0 : H * .08)), i < 2 ? 1 : 2]));
    for (let i = 0; i < W * H / 150; i++) {
      const x = r() * W, y = hz + 30 + r() * (H - hz - 20), edge = Math.abs(x - W / 2) / (W / 2), t = r(), z = y > H * .66 ? 2 : 1;
      if (r() > edge * edge + .12 || nearPath(x, y, 8 + z * 7)) continue;
      if (Math.abs(x - cx) < 48 && y < base + 30) continue;
      if (spots.some(([fx, fy]) => Math.abs(x - fx) < 34 && y > fy - 26 && y < fy + 24)) continue;
      items.push([t < .3 ? S.oak[i % 3] : t < .52 ? S.pine[0] : t < .62 ? deco[5] : t < .74 ? deco[2] : t < .84 ? S.bush[i % 2] : t < .89 ? S.rock : S.flower[i % 3], x, y, z]);
    }
    items.sort((p, q) => p[2] - q[2]).forEach(([s, x, y, z = 1]) => { if (s.width > 6) shade(b, x, y, s.width * z * .7); put(b, s, x, y, z); });
  }

  // o dragão do jogo, ampliado, voando de lado (virado para a esquerda) com asas que batem
  // asa de morcego: borda de cima curva e membrana em pontas por baixo
  function wing(x, y, flap, size, c1, c2) {
    for (let i = 0; i < size; i++) {
      const k = i / (size - 1), top = y - Math.sin(k * 2.1) * 10 - flap * k * 11, h = 3 + Math.sin(Math.min(1, k * 1.15) * 3.1) * 9 + (i % 8) * .9;
      rect(g, OUT, x + i, top - 1, 1, h + 2);
      rect(g, c1, x + i, top, 1, h); rect(g, c2, x + i, top, 1, 2);
      if (i % 8 === 7) rect(g, c2, x + i, top + 2, 1, h - 2);
    }
    rect(g, OUT, x + size, y - Math.sin(2.1) * 10 - flap * 11 - 1, 1, 5);
  }
  function dragon(t) {
    const x = Math.round(L.dx + Math.sin(t * .7) * 5), flap = Math.sin(t * 5), y = Math.round(L.dy + Math.sin(t * .7) * 3 - flap * 3);
    wing(x - 2, y - 25, flap, 20, '#5c1a3e', '#8f1b33');
    put(g, S.unit[K.DRAGON][2 + (t * 4 | 0) % 2], x, y, 3);
    wing(x + 1, y - 17, flap, 24, '#8f1b33', '#e8404f');
    const c = t % 6;
    if (c < 1.6) for (let i = 0; i < 26; i++) { const q = (i / 26 + t * 1.8) % 1, d = q * Math.min(1, c * 2) * 36; rect(g, q < .3 ? '#fff2a8' : q < .65 ? '#ffb02e' : '#e8402a', x - 16 - d + Math.sin(i * 7) * q * 6, y - 13 + d * .55 + Math.cos(i * 5) * q * 5, 2 + q * 3, 2 + q * 3); }
  }

  function fight(t, i, x, y) {
    const hero = [S.gear[0][3], S.gear[1][0], S.gear[2][2], S.gear[3][1]][i], foe = S.unit[[K.OGRE, K.SKEL, K.COGUMELO, K.SLIME][i]];
    const z = L.tall || H > 190 ? 2 : 1, ph = (t * 1.6 + i * .7) % 2, f = (t * 4 + i | 0) % 2;
    const lunge = p => p >= 0 && p < .5 ? Math.sin(p * 2 * Math.PI) * 4 * z : 0, a = lunge(ph), e = lunge(ph - 1);
    const hx = x - 8 * z + a, fx = x + 9 * z - e;
    shade(g, hx, y, 8 * z); shade(g, fx, y, 10 * z);
    put(g, hero[f], hx, y, z); put(g, foe[2 + f], fx, y, z);
    if (i === 1) { const q = ph / 2; rect(g, OUT, hx + 4 * z + (fx - hx - 8 * z) * q - 1, y - 5 * z - 1, 4 * z + 2, 3); rect(g, '#fff5d6', hx + 4 * z + (fx - hx - 8 * z) * q, y - 5 * z, 4 * z, 1); }
    else { const s = a > 2 * z ? 1 : 0; if (s) { rect(g, '#ffffff', hx + 4 * z, y - 9 * z, z, 7 * z); rect(g, '#dfe6f0', hx + 5 * z, y - 8 * z, z, 5 * z); } }
    const hit = ph > .25 && ph < .5 ? fx : ph > 1.25 && ph < 1.5 ? hx : 0;
    if (hit) { rect(g, '#fff2a8', hit - 3 * z, y - 5 * z, 7 * z, z); rect(g, '#fff2a8', hit, y - 8 * z, z, 7 * z); rect(g, '#ff6a2b', hit - z, y - 6 * z, 3 * z, 3 * z); }
  }

  function frame() {
    if (!dlg.open || !dlg.classList.contains('capa') || document.hidden) return;
    const s = Math.max(2, Math.round(Math.min(box.clientWidth, box.clientHeight) / 190)), w = Math.ceil(box.clientWidth / s), h = Math.ceil(box.clientHeight / s);
    if (!w || !h) return;
    if (w !== W || h !== H) { W = cv.width = bg.width = w; H = cv.height = bg.height = h; cv.style.width = w * s + 'px'; cv.style.height = h * s + 'px'; g.imageSmoothingEnabled = b.imageSmoothingEnabled = false; layout(); paint(); }
    const t = performance.now() / 1000;
    g.drawImage(bg, 0, 0);
    // nuvens e morcegos
    for (let i = 0; i < 4; i++) { const x = (t * (2 + i) + i * W * .31) % (W + 60) - 40, y = 6 + i * L.hz * .13; if (Math.abs(x + 15 - L.cx) > 45 || y < L.base - 62) { rect(g, 'rgba(255,200,190,.45)', x, y, 30, 4); rect(g, 'rgba(255,200,190,.45)', x + 7, y - 3, 14, 3); } }
    for (let i = 0; i < 3; i++) put(g, S.unit[K.BAT][(t * 6 + i | 0) % 2], L.cx - 44 + Math.sin(t * .8 + i * 2) * 14 + i * 6, L.base - 44 + Math.cos(t + i) * 6 + i * 7);
    // fumaça das casas
    for (let i = 0; i < 4; i++) { const q = (t * .25 + i / 4) % 1; rect(g, `rgba(235,225,245,${.5 - q * .5})`, L.cx - 36 + Math.sin(q * 6) * 3, L.base + 8 - q * 18, 2 + q * 3, 2 + q * 3); }
    // aventureiros andando pela trilha
    const who = [S.gear[0][3], S.gear[1][1], S.gear[2][3], S.gear[3][2], S.unit[0], S.unit[1], S.unit[2]];
    who.map((u, i) => [u, at((t * 11 + i * len / who.length) % len), i]).sort((p, q) => p[1][1] - q[1][1]).forEach(([u, [x, y], i]) => {
      const z = y > H * .66 && (L.tall || H > 190) ? 2 : 1, ahead = at(Math.min(len, (t * 11 + i * len / who.length) % len + 4));
      shade(g, x, y + 3, 7 * z); put(g, u[(ahead[0] < x ? 2 : 0) + (t * 5 + i | 0) % 2], x, y + 3 - ((t * 5 + i | 0) % 2), z);
    });
    fights().forEach(([x, y], i) => fight(t, i, x, y));
    dragon(t);
    // vaga-lumes
    for (let i = 0; i < 16; i++) { const x = (i * 53 + Math.sin(t * .5 + i) * 12 + W) % W, y = H * .42 + (i * 97 % 100) / 100 * H * .56 + Math.cos(t * .7 + i * 3) * 6; if (Math.sin(t * 2 + i * 4) > 0) { rect(g, 'rgba(255,242,120,.25)', x - 1, y - 1, 3, 3); rect(g, '#fff2a8', x, y, 1, 1); } }
  }
  setInterval(frame, 90); addEventListener('resize', frame); frame();
})();
