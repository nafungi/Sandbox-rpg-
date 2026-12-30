// Física: empurrão, projéteis em arco, fogo com vento e chuva, terreno e destruição do mapa. Não usa a tela.
// Cada parte liga e desliga no painel de testes do Criador (G.fis[nome] === 0 desliga).
const FIS = k => !(G.fis && G.fis[k] === 0);
const gelado = i => ter[i] === TER.SNOW && (G.geloT > G.t || season() === 3);
const chovendo = () => !(G.secoT > G.t) && (G.chuvaT > G.t || typeof FORCA !== 'undefined' && !!FORCA.chuva || (Math.floor(G.t / 3000) * 7919) % 4 === 0);
function vento() {
  const F = G.ventoF && G.ventoF.t > G.t ? G.ventoF : null, a = F ? F.a : G.t / 2400 + Math.sin(G.t / 700), f = F ? 1 : .5 + .5 * Math.sin(G.t / 900);
  return { x: Math.cos(a), y: Math.sin(a), f };
}
// neve, pântano, cratera e água rasa atrasam
function passoChao(u) {
  if (!FIS('terreno') || u.voa || u.y >= SH || u.k > 3 && BEASTS[u.k - 4] && (BEASTS[u.k - 4].fly || BEASTS[u.k - 4].water)) return 1;
  const i = at(u.x, u.y), t = ter[i];
  return t === TER.SNOW ? (gelado(i) ? 1 : .8) : t === TER.SWAMP ? .65 : t === TER.CRATERA ? .7 : t <= TER.SHOAL ? .55 : 1;
}

// ---- empurrão e gelo ----
const empurrados = new Set(), deslize = new WeakMap();
function empurra(u, x, y, forca) {
  if (!FIS('empurrao') || u.totem || u.deus || u.escolta || u.hp <= 0) return;
  if (u.boss || u.wb || u.myth) forca *= .25;
  let dx = u.x - x, dy = u.y - y, n = Math.hypot(dx, dy); if (n < .1) { dx = rnd() - .5; dy = rnd() - .5; n = Math.hypot(dx, dy) || 1; }
  u.kx = dx / n * forca * .3; u.ky = dy / n * forca * .3; empurrados.add(u);
}
function tentaMover(u, dx, dy) {
  const x = u.x + dx, y = u.y + dy; if (!inside(x, y)) return false; const j = at(x, y);
  if (!walk(j, u.k) || j !== at(u.x, u.y) && (obj[j] === OB.WALL || obj[j] === OB.HOUSE) || typeof barraMuro === 'function' && barraMuro(u, x, y)) return false;
  u.x = x; u.y = y; u.path = null; return true;
}
function empurroes() {
  for (const u of empurrados) {
    const atrito = FIS('terreno') && gelado(at(u.x, u.y)) ? .9 : .7;
    if (u.hp <= 0 || !tentaMover(u, u.kx, u.ky) || Math.hypot(u.kx *= atrito, u.ky *= atrito) < .02) { empurrados.delete(u); u.kx = u.ky = 0; }
    else if (rnd() < .5) puff(u.x, u.y, '#d8cbb0', 1);
  }
  if (!FIS('terreno')) return;
  for (const u of units) { // no gelo o herói continua deslizando depois de soltar
    if (!u.pl || !gelado(at(u.x, u.y))) continue;
    const d = deslize.get(u) || { x: u.x, y: u.y, vx: 0, vy: 0 }, mx = u.x - d.x, my = u.y - d.y;
    if (Math.hypot(mx, my) > .02 && Math.hypot(mx, my) < .5 && !d.solto) { d.vx = mx; d.vy = my; }
    d.solto = false;
    if (Math.hypot(mx, my) <= .02 && Math.hypot(d.vx, d.vy) > .008) { d.vx *= .9; d.vy *= .9; if (tentaMover(u, d.vx, d.vy)) d.solto = true; else d.vx = d.vy = 0; }
    d.x = u.x; d.y = u.y; deslize.set(u, d);
  }
}

// ---- projéteis: voam em arco, podem errar ou bater em casas, muros e árvores ----
let tiros = [];
function disparo(a, b, mul) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), m = Math.max(4, Math.round(d / .6)), erra = b.moving && rnd() < .15;
  const x2 = b.x + (erra ? (rnd() < .5 ? -1.3 : 1.3) : 0), y2 = b.y + (erra ? rnd() - .5 : 0);
  tiros.push({ a, b, mul, x: a.x, y: a.y, x2, y2, t: m, m });
  big({ k: 'z', x: a.x, y: a.y - .4, x2, y2: y2 - .4, t: m, m, arc: Math.min(30, d * 3), c: arcane(a) || a.feit || a.totem ? 1 : a.k === 15 ? 2 : 0 });
}
function voaTiros() {
  for (const p of tiros) {
    const q = 1 - --p.t / p.m, x = p.x + (p.x2 - p.x) * q, y = p.y + (p.y2 - p.y) * q;
    if (q > .2 && q < .8 && y < SH && inside(x, y)) { const o = obj[at(x, y)]; if (o === OB.HOUSE || o === OB.WALL || isTree(o) && rnd() < .06) { p.t = -1; puff(x, y - .5, isTree(o) ? '#57a845' : '#c9a066', 5, 1); continue; } }
    if (p.t > 0 || p.b.hp <= 0) continue;
    if (Math.hypot(p.b.x - p.x2, p.b.y - p.y2) < 1) golpeia(p.a, p.b, p.mul); else puff(p.x2, p.y2 - .2, '#d8cbb0', 4);
  }
  tiros = tiros.filter(p => p.t > 0 && p.b.hp > 0);
}

// ---- destruição ----
const REBROTA = 2400; // 2 minutos a 1×
function replanta() {
  if (!G.replanta || !G.replanta.length) return;
  G.replanta = G.replanta.filter(([i, o, t]) => {
    if (G.t < t) return true;
    if (!obj[i] && !fire[i] && ter[i] > TER.SHOAL) { obj[i] = o; od[i] = rnd() * 250; redraw(X(i), Y(i), 1); puff(X(i) + .5, Y(i) + .5, '#8fd14f', 6, 1); }
    return false;
  });
}
function tomba(i) { // chame antes de tirar a árvore: ela volta depois
  (G.replanta || (G.replanta = [])).push([i, obj[i], G.t + REBROTA]);
  decNovo({ x: X(i) + .5, y: Y(i) + .8, k: 0, m: -1, t: G.t, tr: 1 });
  const x = X(i) + .5, y = Y(i) + 1; big({ k: 'arv', x, y, d: rnd() < .5 ? -1 : 1, t: 26, m: 26 }); puff(x, y - 1, '#57a845', 6, 1.5); puff(x, y - .5, '#8a5a30', 4, 1.5);
}
function destrocos(x, y) { puff(x, y, '#c9a066', 6, 2.5); puff(x, y, '#8a5a30', 5, 2); puff(x, y, '#9aa3b5', 4, 2); }
function respingo(x, y, n = 30) { puff(x, y, '#d3f3f6', n, 3.5); puff(x, y, '#58b7d3', n, 2.5); big({ k: 'agua', x, y, t: 30, m: 30 }); }
// vento forte (tornado): arranca árvores e derruba casas em volta
function arrasa(x, y, r, casa, arvore) {
  let muda = false;
  disc(x | 0, y | 0, r, i => {
    if (i >= W * SH) return;
    if (ter[i] <= TER.SHOAL) { if (rnd() < .03) respingo(X(i) + .5, Y(i) + .5, 8); return; }
    if (obj[i] === OB.HOUSE && rnd() < casa) { obj[i] = OB.RUIN; muda = true; destrocos(X(i) + .5, Y(i) + .3); }
    else if ((isTree(obj[i]) || obj[i] === OB.DARKTREE) && rnd() < arvore) { tomba(i); obj[i] = 0; muda = true; }
    else if (obj[i] < OB.HOUSE && obj[i] && rnd() < arvore) { obj[i] = 0; muda = true; }
  });
  if (muda) redraw(x | 0, y | 0, r + 2);
}
// explosão forte: abre cratera (chão mais baixo), derruba o que está em volta e joga todos longe
function explode(x, y, r) {
  const cx = x | 0, cy = y | 0, R = Math.ceil(r) + 1; let agua = 0;
  if (cy >= SH) return;
  abreVulcao(x, y, r);
  if (FIS('destroi')) {
    disc(cx, cy, R, (i, d) => {
      if (i >= W * SH) return; const o = obj[i];
      if (ter[i] <= TER.SHOAL) { agua++; return; }
      if (fixture(o) || o === OB.PORTAL || o === OB.DECO) return;
      if (isTree(o) || o === OB.DARKTREE) { tomba(i); obj[i] = 0; }
      else if (o === OB.HOUSE) { obj[i] = OB.RUIN; destrocos(X(i) + .5, Y(i) + .3); }
      else if (d <= r) obj[i] = 0;
      if (d <= r && ter[i] !== TER.PEAK && obj[i] !== OB.RUIN) { ter[i] = TER.CRATERA; fire[i] = 0; }
    });
    if (agua) respingo(x, y, Math.min(60, 20 + agua * 3));
    destrocos(x, y); redraw(cx, cy, R + 2); if (typeof miniDirty !== 'undefined') miniDirty = true;
  }
  for (const u of units) { const d = Math.hypot(u.x - x, u.y - y); if (d < r + 2.5) empurra(u, x, y, 1 + (r + 2.5 - d) * .6); }
  big({ k: 'agua', x, y, c: '#ffe1a0', t: 18, m: 18 }); G.shake = Math.max(G.shake || 0, 10);
}
// a água vizinha entra nas crateras, um pouco de cada vez
function inunda() {
  const l = [];
  for (let i = 0; i < W * SH; i++) if (ter[i] === TER.CRATERA && rnd() < .5 && (i % W && ter[i - 1] <= TER.SHOAL || i % W < W - 1 && ter[i + 1] <= TER.SHOAL || i >= W && ter[i - W] <= TER.SHOAL || ter[i + W] <= TER.SHOAL)) l.push(i);
  for (const i of l) { setTer(i, TER.SHOAL); redraw(X(i), Y(i), 2); puff(X(i) + .5, Y(i) + .5, '#d3f3f6', 4, 1); }
}
function fisicaTick() {
  if (empurrados.size || units.length) empurroes();
  if (tiros.length) voaTiros();
  if (G.t % 10 === 0) inunda();
  if (G.t % 20 === 0) replanta();
  lavaTick(); seculo();
}

// ---- vulcão: estrutura do mapa. Explosão ou magia na lateral abre uma brecha e a lava escorre; a montanha fica ----
const ehVulcao = i => obj[i] === OB.DECO && od[i] === DC.VULCAO;
const LAVA_QUENTE = 1200, LAVA_FIM = 2400; // 1 min quente e mais 1 min de crosta escura, a 1×
function abreVulcao(x, y, r = 1) {
  let c = -1; const m = Math.ceil(r);
  for (let b = -4 - m; b <= 4 + m && c < 0; b++) for (let a = -7 - m; a <= 7 + m; a++) {
    const vx = (x | 0) + a, vy = (y | 0) + b; if (!inside(vx, vy) || vy >= SH || !ehVulcao(at(vx, vy))) continue;
    if (Math.hypot((x - vx - .5) / (6 + r), (y - vy - 1) / (3.5 + r)) <= 1) { c = at(vx, vy); break; }
  }
  if (c < 0) return false;
  const esfria = G.brechaT || (G.brechaT = {}); if (esfria[c] > G.t) return false; esfria[c] = G.t + 60;
  const cx = X(c) + .5, cy = Y(c) + 1; let a = Math.hypot(x - cx, y - cy) < 1.5 ? rnd() * 6.28 : Math.atan2((y - cy) * 1.7, x - cx);
  const px = cx + Math.cos(a) * 4.5, py = cy + Math.sin(a) * 2.6;
  (G.fluxos || (G.fluxos = [])).push({ x: px, y: py, a, b: a, n: 16 + (rnd() * 8 | 0) });
  (G.brechas || (G.brechas = [])).push({ v: c, x: px, y: py, t: G.t + LAVA_QUENTE });
  puff(px, py, '#ff8a2b', 24, 3); puff(px, py, '#5a5068', 10, 2); G.shake = Math.max(G.shake || 0, 12); say('A lateral do vulcão se rompeu: a lava está escorrendo', '#ff8a2b');
  return true;
}
// erupção: lava por três lados e fogo em volta. A cada 100 anos cada vulcão tem 30% de chance
function erupcao(c) {
  const cx = X(c) + .5, cy = Y(c) + 1, giro = rnd() * 6.28;
  for (let k = 0; k < 3; k++) {
    const a = giro + k * 2.1, px = cx + Math.cos(a) * 4.5, py = cy + Math.sin(a) * 2.6;
    (G.fluxos || (G.fluxos = [])).push({ x: px, y: py, a, b: a, n: 14 + (rnd() * 10 | 0) });
    (G.brechas || (G.brechas = [])).push({ v: c, x: px, y: py, t: G.t + LAVA_QUENTE });
    puff(px, py, '#ff8a2b', 16, 3);
  }
  haz.push({ k: 'v', x: X(c), y: Y(c), t: 200 }); puff(cx, cy - 4, '#5a5068', 40, 4); puff(cx, cy - 4, '#ffd23f', 30, 4); G.shake = Math.max(G.shake || 0, 24); say('O vulcão entrou em erupção!', '#ff8a2b');
}
function seculo() {
  if (G.t % YEAR || year() < 2 || (year() - 1) % 100) return;
  for (let i = 0; i < W * SH; i++) if (ehVulcao(i) && rnd() < .3) erupcao(i);
}
function poeLava(x, y) {
  if (!inside(x, y) || y >= SH) return false; const i = at(x, y);
  if (ter[i] <= TER.SHOAL) { puff(X(i) + .5, Y(i) + .5, '#e8ecf5', 10, 2); return false; }
  if (ehVulcao(i) || fixture(obj[i])) return true;
  (G.lava || (G.lava = {}))[i] = G.t;
  if (isTree(obj[i]) || obj[i] === OB.DARKTREE) { (G.replanta || (G.replanta = [])).push([i, obj[i], G.t + LAVA_FIM + REBROTA]); obj[i] = 0; puff(X(i) + .5, Y(i), '#ffd23f', 6, 2); }
  else if (obj[i] === OB.HOUSE) { obj[i] = OB.RUIN; destrocos(X(i) + .5, Y(i) + .3); }
  else if (obj[i] && obj[i] < OB.HOUSE) obj[i] = 0;
  for (const j of [i + 1, i - 1, i + W, i - W]) if (rnd() < .25 && burns(obj[j])) ignite(j);
  return true;
}
function lavaTick() {
  if (G.fluxos && G.fluxos.length && G.t % 6 === 0) G.fluxos = G.fluxos.filter(f => {
    const viva = poeLava(f.x | 0, f.y | 0); if (!viva) return false;
    poeLava(f.x - Math.sin(f.a) * .9 | 0, f.y + Math.cos(f.a) * .9 | 0); // largura
    f.a += (rnd() - .5) * .7 + (f.b - f.a) * .3; f.x += Math.cos(f.a) * .8; f.y += Math.sin(f.a) * .8;
    return --f.n > 0;
  });
  if (!G.lava || G.t % 10) return;
  for (const i in G.lava) {
    const idade = G.t - G.lava[i]; if (idade > LAVA_FIM) delete G.lava[i];
    else if (idade < LAVA_QUENTE && rnd() < .01) puff(X(+i) + .5, Y(+i), '#ff8a2b', 2, 1.5);
  }
  for (const u of units) {
    const q = u.y < SH && G.lava[at(u.x, u.y)]; if (q === undefined || q === false || G.t - q >= LAVA_QUENTE || u.voa || u.k > 3 && BEASTS[u.k - 4] && BEASTS[u.k - 4].fly) continue;
    hurt(u, maxHp(u) * .06); aplica(u, 'queim', 3, maxHp(u) * .01);
  }
  if (G.brechas) G.brechas = G.brechas.filter(b => b.t > G.t);
}
