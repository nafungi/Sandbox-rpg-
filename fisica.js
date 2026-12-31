// Física: empurrão, projéteis em arco, fogo com vento e chuva, terreno e destruição do mapa. Não usa a tela.
// Cada parte liga e desliga no painel de testes do Criador (G.fis[nome] === 0 desliga).
const FIS = k => !(G.fis && G.fis[k] === 0);
const gelado = i => ter[i] === TER.SNOW && (G.geloT > G.t || season() === 3);
const chovendo = () => !(G.secoT > G.t) && (G.chuvaT > G.t || typeof FORCA !== 'undefined' && !!FORCA.chuva || (Math.floor(G.t / 3000) * 17) % 40 < 13); // 32,5% do tempo (eram 25%)
function vento() {
  const F = G.ventoF && G.ventoF.t > G.t ? G.ventoF : null, a = F ? F.a : G.t / 2400 + Math.sin(G.t / 700), f = F ? 1 : .5 + .5 * Math.sin(G.t / 900);
  return { x: Math.cos(a), y: Math.sin(a), f };
}
// neve, pântano, cratera e água rasa atrasam
function passoChao(u) {
  if (!FIS('terreno') || u.voa || u.y >= SH || u.k > 3 && BEASTS[u.k - 4] && (BEASTS[u.k - 4].fly || BEASTS[u.k - 4].water)) return 1;
  const i = at(u.x, u.y), t = ter[i];
  return t === TER.SNOW ? (gelado(i) ? 1 : .8) : t === TER.SWAMP ? .65 : t === TER.CRATERA ? .7 : t <= TER.SHOAL ? .55 : t === BASALTO ? .75 : 1;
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
function tomba(i, ox) { // chame antes de tirar a árvore: ela volta depois; cai para longe de ox
  (G.replanta || (G.replanta = [])).push([i, obj[i], G.t + REBROTA]);
  const x = X(i) + .5, y = Y(i) + 1; const d = ox === undefined || Math.abs(x - ox) < .6 ? (rnd() < .5 ? -1 : 1) : x > ox ? 1 : -1;
  decNovo({ x: X(i) + .5, y: Y(i) + .8, k: 0, m: d < 0 ? -3 : -1, t: G.t, tr: 1 }); // o tronco fica para o lado da queda
  big({ k: 'arv', x, y, i, o: obj[i], d, t: 96, m: 96 }); puff(x, y - .5, '#8a5a30', 4, 1.5);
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
    else if (isBuilding(obj[i]) && obj[i] !== OB.WELL && rnd() < casa * .6) { obj[i] = OB.RUIN; muda = true; destrocos(X(i) + .5, Y(i) + .3); } // ferreiro, celeiro, hospital também caem
    else if ((isTree(obj[i]) || obj[i] === OB.DARKTREE) && rnd() < arvore) { tomba(i, x); obj[i] = 0; muda = true; }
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
      if (fixture(o) || o === OB.PORTAL || o === OB.DECO || ehVulcao(i)) return;
      if (isTree(o) || o === OB.DARKTREE) { tomba(i, x); obj[i] = 0; }
      else if (o === OB.HOUSE) { obj[i] = OB.RUIN; destrocos(X(i) + .5, Y(i) + .3); }
      else if (d <= r) obj[i] = 0;
      if (d <= r && ter[i] !== TER.PEAK && obj[i] !== OB.RUIN) { if (ter[i] !== TER.CRATERA) (G.cic || (G.cic = {}))[i] = [ter[i], G.t, 0]; ter[i] = TER.CRATERA; fire[i] = 0; }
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

// ---- vulcão e lava: são terreno. Na superfície, os códigos 10 e 11 (que no subsolo são rocha e caverna) viram basalto e lava ----
const BASALTO = TER.ROCKU, LAVA = TER.CAVE, RAIO_V = 6;
const ehVulcao = i => i >= 0 && i < W * SH && (ter[i] === BASALTO || ter[i] === LAVA); // rocha e lava: nada constrói nem corrompe
const LAVA_QUENTE = 1500, FILHOS = 11; // ticks até esfriar (1 min 15 s a 1×) e alcance de cada corrente
function pinta(i) { const x = X(i), y = Y(i); if (typeof paintLand === 'function') { paintLand(x - 1, y - 1, x + 1, y + 1); miniDirty = true; } }
function ergueVulcao(x, y) {
  const cx = x | 0, cy = y | 0, c = at(cx, cy); if (!inside(cx, cy) || cy >= SH) return -1;
  (G.vulcoes || (G.vulcoes = [])).push(c);
  disc(cx, cy, RAIO_V + 2, (i, d) => {
    if (i >= W * SH || fixture(obj[i]) || obj[i] === OB.PORTAL || obj[i] === OB.DECO) return;
    const q = Math.hypot((X(i) - cx) / RAIO_V, (Y(i) - cy) / (RAIO_V * .75)) + (h2(X(i) >> 1, Y(i) >> 1, 57) - .5) * .35;
    if (q > 1) return;
    ter[i] = q < .24 ? LAVA : BASALTO; obj[i] = 0; od[i] = 0; fire[i] = 0; if (G.lava) delete G.lava[i]; if (G.cic) delete G.cic[i];
  });
  redraw(cx, cy, RAIO_V + 4);
  return c;
}
const vulcaoDe = (x, y, folga) => (G.vulcoes || []).find(c => Math.hypot(x - X(c) - .5, (y - Y(c) - .5) * 1.3) <= RAIO_V + folga);
function derrama(i, n = FILHOS) { // põe lava numa casa; devolve falso se ela não passa
  if (i < 0 || i >= W * SH) return false; const t = ter[i];
  if (t <= TER.SHOAL) { endurece(i); return false; }
  if (t === LAVA || t === TER.PEAK || fixture(obj[i]) || obj[i] === OB.PORTAL || obj[i] === OB.DECO) return false;
  if (burns(obj[i])) { ignite(i, 60); return false; } // primeiro pega fogo; a lava entra depois que queimar
  const antes = G.cic && G.cic[i]; // chão que havia antes (cratera ou crosta de outra lava): é para ele que volta
  if (t !== BASALTO || antes) (G.lavaBase || (G.lavaBase = {}))[i] = antes ? antes[0] : t;
  (G.lava || (G.lava = {}))[i] = [G.t, n, 0]; ter[i] = LAVA; obj[i] = 0; if (G.cic) delete G.cic[i]; if (t < TER.SAND || own[i]) terrDirty = true; pinta(i);
  return true;
}
function endurece(i) { // lava e água se encontram: vira rocha
  ter[i] = BASALTO; obj[i] = 0; fire[i] = 0; if (G.lava) delete G.lava[i]; if (G.lavaBase) delete G.lavaBase[i]; if (G.cic) delete G.cic[i]; pinta(i);
  puff(X(i) + .5, Y(i) + .5, '#e8ecf5', 8, 2.5);
}
function jorra(c, a) { // abre um canal da cratera até a beira, no rumo a
  let ultimo = -1;
  for (let d = 0; d <= RAIO_V + 1; d += .5) {
    const x = X(c) + .5 + Math.cos(a) * d + Math.sin(d * 1.3) * .6, y = Y(c) + .5 + Math.sin(a) * d * .75; if (!inside(x, y) || y >= SH) break;
    const i = at(x, y); if (ter[i] === LAVA || i === ultimo) continue;
    if (!derrama(i, 1)) break; ultimo = i;
  }
  if (ultimo >= 0 && G.lava[ultimo]) G.lava[ultimo] = [G.t, FILHOS, 0];
}
function abreVulcao(x, y, r = 1) {
  const c = vulcaoDe(x, y, r); if (c === undefined) return false;
  const esfria = G.brechaT || (G.brechaT = {}); if (esfria[c] > G.t) return false; esfria[c] = G.t + 60;
  const a = Math.hypot(x - X(c) - .5, y - Y(c) - .5) < 1.5 ? rnd() * 6.28 : Math.atan2((y - Y(c) - .5) / .75, x - X(c) - .5);
  jorra(c, a); puff(x, y, '#ff8a2b', 24, 3); puff(x, y, '#5a5068', 10, 2); G.shake = Math.max(G.shake || 0, 12); say('A lateral do vulcão se rompeu: a lava está escorrendo', '#ff8a2b');
  return true;
}
// erupção: lava por três lados. A cada 100 anos cada vulcão tem 30% de chance
function erupcao(c) {
  const giro = rnd() * 6.28; for (let k = 0; k < 3; k++) jorra(c, giro + k * 2.1);
  haz.push({ k: 'v', x: X(c), y: Y(c), t: 200 }); puff(X(c) + .5, Y(c) - 1, '#5a5068', 40, 4); puff(X(c) + .5, Y(c) - 1, '#ffd23f', 30, 4); G.shake = Math.max(G.shake || 0, 24); say('O vulcão entrou em erupção!', '#ff8a2b');
}
function seculo() {
  if (G.t % YEAR || year() < 2 || (year() - 1) % 100) return;
  for (const c of G.vulcoes || []) if (rnd() < .3) erupcao(c);
}
// salvos antigos: o desenho de vulcão vira montanha de verdade
function migraVulcao() { // converte também o que o mapa gerado trouxer
  G.vulcoes = G.vulcoes || []; for (const i in G.lava) if (!Array.isArray(G.lava[i])) delete G.lava[i];
  for (let i = 0; i < W * SH; i++) if (obj[i] === OB.DECO && od[i] === DC.VULCAO) { obj[i] = 0; ergueVulcao(X(i), Y(i)); }
}
function corre() { // a lava se espalha como água, cada vez menos, para longe do vulcão
  const chuva = chovendo();
  for (const k of Object.keys(G.lava || {})) {
    const i = +k, L = G.lava[k]; if (ter[i] !== LAVA) { delete G.lava[k]; continue; }
    const viz = [i + 1, i - 1, i + W, i - W].filter(j => j >= 0 && j < W * SH);
    if (viz.some(j => ter[j] <= TER.SHOAL)) { for (const j of viz) if (ter[j] <= TER.SHOAL) endurece(j); endurece(i); continue; }
    for (const j of viz) if (burns(obj[j]) && rnd() < .5) ignite(j, 60);
    if (chuva) { L[0] -= 8; if (rnd() < .06) puff(X(i) + .5, Y(i), '#d8dee8', 2, 2); }
    if (G.t - L[0] > LAVA_QUENTE) { // esfria
      const base = G.lavaBase && G.lavaBase[i]; delete G.lava[k]; ter[i] = BASALTO;
      if (base !== undefined) { (G.cic || (G.cic = {}))[i] = [base, G.t, 1]; delete G.lavaBase[i]; }
      pinta(i); continue;
    }
    if (L[2] >= (L[1] > 8 ? 2 : 1) || L[1] <= 0 || rnd() > .4) continue;
    const v = vulcaoDe(X(i), Y(i), 40), ox = v === undefined ? 0 : X(i) - X(v), oy = v === undefined ? 0 : Y(i) - Y(v), n = Math.hypot(ox, oy) || 1;
    let melhor = -1, nota = 0;
    for (const j of viz) { if (ter[j] === LAVA || ter[j] === TER.PEAK) continue; const q = rnd() * (.25 + Math.max(0, ((X(j) - X(i)) * ox + (Y(j) - Y(i)) * oy) / n)); if (q > nota) { nota = q; melhor = j; } }
    if (melhor >= 0 && derrama(melhor, L[1] - 1)) L[2]++;
  }
}
// o que foi destruído se recupera aos poucos; onde a água cobriu não, e onde a lava queimou só depois de chover
function recupera() {
  const C = G.cic || (G.cic = {});
  for (let i = 0; i < W * SH; i++) if (ter[i] === TER.CRATERA && !C[i]) { const l = [i - 1, i + 1, i - W, i + W, i - 3, i + 3, i - 3 * W, i + 3 * W].find(j => j >= 0 && j < W * SH && ter[j] >= TER.SAND && ter[j] <= TER.SNOW); C[i] = [l === undefined ? TER.GRASS : ter[l], G.t, 0]; }
  const chuva = chovendo();
  for (const k in C) {
    const i = +k, c = C[k], [orig, t0, lava] = c;
    if (ter[i] !== (lava ? BASALTO : TER.CRATERA)) { delete C[k]; continue; }
    if (lava && chuva) c[3] = 1;
    if (G.t - t0 < 2400 || lava && !c[3] || rnd() > .07 || [i - 1, i + 1, i - W, i + W].some(j => ter[j] === LAVA)) continue;
    delete C[k]; ter[i] = orig; fire[i] = 0;
    if (!obj[i]) { const r = rnd(), o = orig === TER.SAND ? (r < .06 ? OB.PALM : 0) : r < .16 ? (orig === TER.SNOW ? OB.PINE : OB.OAK) : r < .3 ? OB.BUSH : r < .42 && orig !== TER.SNOW ? OB.FLOWER : 0; obj[i] = o; od[i] = o === OB.BUSH ? 1 : rnd() * 250; }
    pinta(i); if (rnd() < .3) puff(X(i) + .5, Y(i) + .5, '#8fd14f', 3, 1);
  }
}
function lavaTick() {
  if (!G.vulcoes || G.t % 10 === 0) migraVulcao();
  if (G.t % 8 === 0) corre();
  if (G.t % 100 === 0) recupera();
  if (G.t % 10) return;
  G.vulcoes = G.vulcoes.filter(c => ehVulcao(c)); // se o Criador pintar por cima, o vulcão deixa de existir
  for (const c of G.vulcoes) { puff(X(c) + .5, Y(c), '#75667e', 2, 3); if (rnd() < .3) puff(X(c) + .5, Y(c) + .5, '#ffd23f', 3, 3.5); }
  for (const u of units) { // quem pisa na lava ou chega perto pega fogo
    if (u.y >= SH || u.voa || u.k > 3 && BEASTS[u.k - 4] && BEASTS[u.k - 4].fly) continue;
    const i = at(u.x, u.y);
    if (ter[i] === LAVA) { hurt(u, maxHp(u) * .06); aplica(u, 'queim', 4, maxHp(u) * .02); }
    else if (fire[i] && !kind(u.k).burn || (ter[i + 1] === LAVA || ter[i - 1] === LAVA || ter[i + W] === LAVA || ter[i - W] === LAVA) && rnd() < .5) aplica(u, 'queim', 3, maxHp(u) * .015);
  }
}

// ---- pá e picareta (loja): com Agir, cavam o terreno. A pá só deixa um buraco no chão (como a cratera de um meteoro); se houver água perto, ela escorre para dentro pela física normal. A picareta abre a montanha ao lado ----
function cavaFerramenta(p, u, i) {
  const w = WEAPONS[u.wp || 0]; if (!w || !w.tool || u.cd || aguaPerto(u)) return false; // beira da água: fica a pesca, a ferramenta não cava
  if (w.tool === 'pa') {
    const h = at(u.x, u.y); if (h >= W * SH || ehVulcao(h) || ter[h] === TER.PEAK || obj[h] && (fixture(obj[h]) || isTree(obj[h]) || obj[h] === OB.DARKTREE)) return false;
    if (ter[h] >= TER.SAND && ter[h] <= TER.SNOW) { setTer(h, TER.CRATERA); if (obj[h]) obj[h] = 0; } // só deixa o buraco; a água vizinha escorre por conta da física
    else return false;
    redraw(X(h), Y(h), 2); if (typeof miniDirty !== "undefined") miniDirty = true; puff(X(h) + .5, Y(h) + .5, '#8a6a4a', 6, 1);
  } else {
    const j = around(u, i, t => ter[t] === TER.PEAK || ter[t] === TER.HILL); if (j < 0) return false;
    setTer(j, ter[j] === TER.PEAK ? TER.HILL : TER.GRASS); redraw(X(j), Y(j), 2); if (typeof miniDirty !== "undefined") miniDirty = true; puff(X(j) + .5, Y(j) + .5, '#c9d0e0', 6, 1);
  }
  u.cd = 6; return true;
}

// ---- tocha na segunda mão: à noite ou na floresta, os monstros menores não chegam perto de quem a segura. Não vale para a corrupção do rei nem para chefes ----
const MENORES_TOCHA = [K.WOLF, K.BEAR, K.SKEL, K.SLIME, K.GHOST, K.SPIDER, K.BLACKWOLF, K.BAT, K.GOBLIN, K.SAPO, K.CAVFANTASMA, K.LOBOG, K.ESCORPIAO, K.JAVALI, K.HARPIA];
function torchShy(u, w) {
  if (!w.sh || !WEAPONS[w.sh] || !WEAPONS[w.sh].off || !MENORES_TOCHA.includes(u.k)) return false;
  if (u.boss || u.wb || u.myth || u.lend || u.evil || u.mal || u.war || u.champ || tainted(at(u.x, u.y))) return false;
  const h = at(w.x, w.y), floresta = ter[h] === TER.WOODS || ter[h] === TER.DARK || isTree(obj[h]) || obj[h] === OB.DARKTREE;
  return floresta || nightness() > .5;
}
