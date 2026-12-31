// Subterrâneo, biomas especiais, moradores deles e as passagens entre os dois mapas.
const DEN_MOBS = [[K.SKEL, K.BAT], [K.SPIDER, K.BAT], [K.GHOST, K.SKEL], [K.SKEL, K.SPIDER]], DEN_BOSS = [K.OGRE, K.GOLEM, K.DEMON, K.DRAGON];
const DEN_NAME = ['Catacumbas', 'Minas Perdidas', 'Cripta Sombria', 'Covil do Dragão'];
const BIOMES = [ // chão, quantos, raio, enfeites [chance, objeto], moradores [criatura, quantos]
  { n: 'Cemitério', t: TER.GRAVE, c: 3, r: 5, deco: [[.14, OB.TOMB], [.04, OB.DARKTREE], [.05, OB.BONES]], mobs: [[K.GHOST, 3], [K.SKEL, 2]] },
  { n: 'Floresta negra', t: TER.DARK, c: 3, r: 10, deco: [[.3, OB.DARKTREE], [.04, OB.WEB]], mobs: [[K.SPIDER, 3], [K.BLACKWOLF, 3]] },
  { n: 'Pântano', t: TER.SWAMP, c: 2, r: 7, deco: [[.18, OB.REED], [.05, OB.DARKTREE]], mobs: [[K.SLIME, 4]] }
];
const WATERLIFE = [[K.SHARK, 7], [K.SERPENT, 3], [K.KRAKEN, 2]];
const lairNear = (x, y, d) => (G.lairs || []).some(l => dist(x, y, l.x, l.y) < d);
const surfaceSpot = (ts, tries = 4000) => { for (let n = 0; n < tries; n++) { const i = rnd() * W * SH | 0; if (ts.includes(ter[i])) return i; } return -1; };
function makeBiomes() {
  G.lairs = [];
  BIOMES.forEach((B, b) => { for (let n = 0; n < B.c * (G.shape === 'principal' ? 2 : 1); n++) {
    let spot = -1; for (let a = 0; a < 80 && spot < 0; a++) { const i = surfaceSpot([5, 6, 4, 7]); if (i < 0) break; const x = X(i), y = Y(i); if (!(G.saga && SAGA.towns.some(t => dist(t[2], t[3], x, y) < 22)) && !G.lairs.some(l => dist(l.x, l.y, x, y) < (a < 60 ? 24 : 12)) && !vilNear(x, y, B.r + 9)) spot = i; }
    if (spot < 0) continue; const cxx = X(spot), cyy = Y(spot); G.lairs.push({ x: cxx, y: cyy, b });
    for (let y = cyy - B.r - 3; y <= cyy + B.r + 3; y++) for (let x = cxx - B.r - 3; x <= cxx + B.r + 3; x++) {
      if (x < 0 || y < 0 || x >= W || y >= SH) continue; const i = at(x, y); if (ter[i] < 3 || ter[i] > 7 || obj[i] === OB.CAMP || obj[i] === OB.HOUSE || Math.hypot(x - cxx, y - cyy) > B.r * (.55 + noise(x / 4, y / 4, 61 + b) * .9)) continue;
      ter[i] = B.t; obj[i] = 0; od[i] = rnd() * 250; own[i] = 0; let r = rnd(); for (const [p, o] of B.deco) { if (r < p) { obj[i] = o; break; } r -= p; }
      if (b === 2 && !obj[i] && noise(x / 2.3, y / 2.3, 90) > .68) ter[i] = TER.SHOAL;
    }
  } });
  terrDirty = true;
}
function native(k, x, y, extra) { const u = spawn(k, x, y, { age: 1, ...extra }); u.hun = 0; return u; }
function fillLairs() {
  G.lairs.forEach((l, n) => { if (l.off) return; for (const [k, q] of BIOMES[l.b].mobs) { let have = units.filter(u => u.lair === n + 1 && u.k === k).length; for (let a = 0; a < 40 && have < q; a++) { const x = l.x + (rnd() - .5) * 9 | 0, y = l.y + (rnd() - .5) * 9 | 0; if (inside(x, y) && walk(at(x, y), k)) { native(k, x, y, { lair: n + 1 }); have++; } } } });
  for (const [k, q] of WATERLIFE) for (let have = units.filter(u => u.k === k).length, a = 0; have < q && a < 20; a++) { const i = surfaceSpot([0, 1]); if (i >= 0 && !vilNear(X(i), Y(i), 8)) { native(k, X(i), Y(i)); have++; } }
  for (let have = units.filter(u => u.k === K.FISH).length, a = 0; have < 10 && a < 20; a++) { const i = surfaceSpot([1, 2]); if (i < 0) break; for (let b = 0; b < 5; b++, have++) native(K.FISH, X(i), Y(i)); }
}
// ---- subterrâneo ----
const SLOT = W / 4;
function carve(x, y, w, h) { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (inside(a, b) && b > UY && b < MY - 1) { const i = at(a, b); ter[i] = TER.CAVE; } }
function fillDen(d, n) {
  const x0 = n * SLOT; units = units.filter(u => u.den !== n + 1);
  for (let y = UY; y < MY; y++) for (let x = x0; x < x0 + SLOT; x++) { const i = at(x, y); ter[i] = TER.ROCKU; obj[i] = 0; od[i] = rnd() * 250; fire[i] = 0; own[i] = 0; }
  const lvl = d.lvl + 1, mid = 2 + (rnd() * 2 | 0), set = lvl > 1 ? pick(DEN_MOBS) : DEN_MOBS[n % 4], chefe = lvl > 1 ? pick(DEN_BOSS) : DEN_BOSS[n % 4];
  const rooms = [{ x: x0 + 6 + (rnd() * 18 | 0), y: UY + 3, w: 10, h: 8 }];
  for (let r = 1; r <= mid; r++) { const w = 9 + (rnd() * 8 | 0), h = 7 + (rnd() * 4 | 0); rooms.push({ x: x0 + 3 + (rnd() * (SLOT - 6 - w) | 0), y: UY + 3 + Math.round(r * 36 / mid), w, h }); }
  rooms.push({ x: x0 + 8 + (rnd() * 8 | 0), y: MY - 14, w: 17, h: 11 });
  rooms.forEach((r, k) => { carve(r.x, r.y, r.w, r.h); if (!k) return; const p = rooms[k - 1], ax = p.x + (p.w >> 1), ay = p.y + (p.h >> 1), bx = r.x + (r.w >> 1), by = r.y + (r.h >> 1); carve(Math.min(ax, bx) - 1, ay - 1, Math.abs(bx - ax) + 3, 3); carve(bx - 1, Math.min(ay, by) - 1, 3, Math.abs(by - ay) + 3); });
  const extras = []; // salas laterais, ligadas à sala da mesma altura
  for (let a = rnd() * 3 | 0; a > 0; a--) { const p = rooms[1 + (rnd() * mid | 0)], w = 7 + (rnd() * 5 | 0), x = p.x > x0 + SLOT / 2 ? x0 + 3 + (rnd() * 8 | 0) : x0 + SLOT - 4 - w - (rnd() * 8 | 0), r = { x, y: p.y, w, h: 7 }; carve(r.x, r.y, r.w, r.h); carve(Math.min(x, p.x) + 3, p.y + 2, Math.abs(x - p.x), 3); extras.push(r); }
  const put = (x, y, o) => { if (ter[at(x, y)] === TER.CAVE) obj[at(x, y)] = o; };
  [...rooms, ...extras].forEach(r => { put(r.x, r.y, OB.TORCH); put(r.x + r.w - 1, r.y, OB.TORCH); for (let a = 0; a < 5; a++) put(r.x + (rnd() * r.w | 0), r.y + (rnd() * r.h | 0), pick([OB.BONES, OB.CRYSTAL, OB.WEB, OB.BONES])); });
  const e = rooms[0], f = rooms[rooms.length - 1]; d.ux = e.x + (e.w >> 1); d.uy = e.y + 1; put(d.ux, d.uy, OB.EXIT); put(d.ux, d.uy + 1, 0); put(d.ux, d.uy + 2, 0);
  const cxx = f.x + (f.w >> 1), cyy = f.y + f.h - 2; obj[at(cxx, cyy)] = OB.CHEST; for (const a of [-3, 3]) put(cxx + a, cyy, OB.TORCH);
  const mob = (k, r, extra) => { for (let a = 0; a < 30; a++) { const x = r.x + 1 + (rnd() * (r.w - 2) | 0), y = r.y + 1 + (rnd() * (r.h - 2) | 0), i = at(x, y); if (ter[i] === TER.CAVE && obj[i] !== OB.CHEST) return native(k, x, y, { den: n + 1, home: [x, y], ...extra }); } };
  const forte = u => { if (!u) return; u.pow = Math.min(3, 1 + (lvl - 1) * .2); u.hp = maxHp(u); }, q = 3 + Math.min(4, lvl >> 1);
  for (const r of [...rooms.slice(1, -1), ...extras]) for (let a = 0; a < q; a++) forte(mob(set[a % 2], r));
  const boss = mob(chefe, f, { boss: 1 }); forte(boss); if (boss) { boss.x = cxx + .5; boss.y = cyy - 2.5; boss.home = [cxx, cyy - 3]; }
  d.lvl++; masmorraNova(d, n, rooms, extras); denOut(n); d.full = true; redraw(x0 + SLOT / 2, UY + 32, 34);
}
const heroiLaDentro = n => units.some(w => w.pl && w.hp > 0 && w.y >= UY && w.y < MY && (w.x / SLOT | 0) === n);
// saída no fim: na sala do baú, ao lado das tochas (vale também para mundos já salvos)
function denOut(n) {
  const y = MY - 5, x0 = n * SLOT, xs = [];
  for (let x = x0; x < x0 + SLOT; x++) if (obj[at(x, y)] === OB.TORCH) xs.push(x);
  if (xs.length < 2) return;
  const i = at((xs[0] + xs[xs.length - 1] >> 1) + 6, y); if (ter[i] !== TER.CAVE || obj[i] === OB.EXIT || obj[i] === OB.CHEST) return;
  obj[i] = OB.EXIT; redraw(X(i), y, 2);
}
function makeDens() {
  G.dens = [];
  for (let y = SH; y < MY; y++) for (let x = 0; x < W; x++) { const i = at(x, y); ter[i] = y < SH + 8 ? TER.ABYSS : TER.ROCKU; obj[i] = 0; od[i] = 0; own[i] = 0; fire[i] = 0; }
  for (let n = 0; n < 4; n++) {
    let spot = -1; for (let a = 0; a < 3000 && spot < 0; a++) { const i = surfaceSpot([5, 4, 7, 6, 3, 12, 13], 50); if (i < 0) continue; const x = X(i), y = Y(i); if (x < 4 || y < 4 || x > W - 5 || y > SH - 6 || own[i] && a < 2500 || vilNear(x, y, a < 1500 ? 14 : 8) || G.dens.some(d => dist(d.x, d.y, x, y) < (a < 1500 ? 34 : 14))) continue; spot = i; }
    if (spot < 0) continue; const d = { x: X(spot), y: Y(spot), lvl: 0, full: false, back: 0 };
    for (let b = -1; b <= 2; b++) for (let a = -2; a <= 2; a++) { const i = at(d.x + a, d.y + b); if (ter[i] < 3 || ter[i] === 8 || ter[i] === 9) ter[i] = 5; if (obj[i] !== OB.CAMP) obj[i] = 0; }
    obj[at(d.x, d.y)] = OB.STAIRS; G.dens.push(d); fillDen(d, G.dens.length - 1);
  }
  terrDirty = true;
}
function densYear() {
  G.dens.forEach((d, n) => { denOut(n); if (obj[at(d.x, d.y)] !== OB.STAIRS) obj[at(d.x, d.y)] = OB.STAIRS; if (!d.full && year() >= d.back && !heroiLaDentro(n)) { fillDen(d, n); event(`${DEN_NAME[n]}: os monstros voltaram`, '#b7a0ff'); } });
  if (year() % 3 === 0) fillLairs();
}
// itens à venda a partir de um preço, para sortear prêmios diferentes
const lootPool = min => [['w', WEAPONS], ['a', ARMORS], ['j', JEWELRY]].flatMap(([t, L]) => L.map((x, i) => x.price >= min && x.fac === undefined ? [t, i] : null).filter(Boolean));
// em equipe: ouro e XP divididos, e cada um leva itens diferentes
function shareChest(p, u, team, gold, xp, loot, den) {
  const pool = lootPool(150).filter(([t, i]) => !loot.some(q => q[0] === t && q[1] === i)), all = [...loot];
  while (all.length < team.length) all.push(pool.splice(rnd() * pool.length | 0, 1)[0]);
  const g = Math.floor(gold / team.length);
  team.forEach((w, n) => {
    const q = PL.get(w.pl); q.gold += g; w.sharing = 1; gain(w, xp * 1.2 / team.length); w.sharing = 0;
    const got = []; for (const [t, i] of all.filter((_, k) => k % team.length === n)) { if (gainGear(q, w, t, i)) got.push(itemName({ t, i })); else q.gold += sellPrice({ t, i }); }
    tell(q, `${den}: ${g} de ouro${got.length ? ' e ' + got.join(', ') : ''} (dividido com a equipe)`);
  });
}
function openChest(p, u, i) {
  const n = X(i) / SLOT | 0, d = G.dens[n]; if (!d) return;
  if (units.some(w => w.den === n + 1 && w.boss && w.hp > 0)) { u.cd = 20; return tell(p, 'O baú está selado. Derrote o chefe da masmorra'); }
  if (masmorraTrancada(p, u, n)) return;
  const gold = Math.round((60 + d.lvl * 30 + (rnd() * 40 | 0)) * (1 + u.lvl / 15)), xp = 40 + n * 30 + Math.round(xpNeed(u.lvl) * .15), wp = n === 3 ? 7 : n === 2 || d.lvl > 1 ? 6 : n + 3; obj[i] = 0; d.full = false; d.back = year() + 15;
  const ar = n === 3 ? 6 : [2, 4, 5, 3][n], got = [], loot = [['w', rnd() < .25 ? pick(MYTHS) : wp], ['a', ar]];
  const team = u.party ? [u, ...units.filter(w => w !== u && w.pl && PL.get(w.pl) && w.hp > 0 && w.party === u.party && dist(w.x, w.y, u.x, u.y) < 16)] : [u];
  say(`${u.n} saqueia: ${DEN_NAME[n]}`, '#b7a0ff');
  if (team.length > 1) shareChest(p, u, team, gold, xp, loot, DEN_NAME[n]);
  else {
    p.gold += gold; for (const [t, id] of loot) { if (gainGear(p, u, t, id)) got.push(itemName({ t, i: id })); else p.gold += sellPrice({ t, i: id }); }
    gain(u, xp); tell(p, got.length ? `Baú: ${gold} de ouro, ${got.join(' e ')}` : `Baú: ${gold} de ouro. Mochila cheia, o resto virou ouro`);
  }
  masmorraPremio(p, u, n, team);
  for (const w of team) { const q = PL.get(w.pl); if (q && addItem(q, 'm', PERG)) tell(q, 'Você achou um pergaminho. Leve à torre do mago'); } puff(X(i) + .5, Y(i), '#ffd23f', 24, 2);
}
// ---- passagens ----
function teleport(u, x, y) {
  const followers = units.filter(w => (w.fol === u.id || w.ally === u.id || u.party && !w.pl && w.party === u.party) && dist(w.x, w.y, u.x, u.y) < 8);
  for (const w of [u, ...followers]) { w.x = x + .5 + (w === u ? 0 : rnd() - .5); w.y = y + .5; w.path = null; w.act = ''; w.foe = 0; w.w = 0; }
}
function gate(p, u) {
  if (roomOf(u)) { if (G.t >= (u.gate || 0) && u.y >= ROOM_Y + ROOM_H - 1) exitHouse(p, u); return; }
  if (G.t < (u.gate || 0)) return; const i = at(u.x, u.y), o = obj[i]; if (passaMapa(p, u, i)) return; if (o !== OB.STAIRS && o !== OB.EXIT) return;
  const n = o === OB.STAIRS ? G.dens.findIndex(d => at(d.x, d.y) === i) : X(i) / SLOT | 0, d = G.dens[n]; if (!d) return; u.gate = G.t + 30;
  if (o === OB.STAIRS) { if (!d.full && !heroiLaDentro(n)) fillDen(d, n); teleport(u, d.ux, d.uy + 2); masmorraEntra(p, u, n); }
  else { teleport(u, d.x, d.y + 1); tell(p, 'Você volta à superfície'); if (!d.full && !heroiLaDentro(n)) fillDen(d, n); } // saqueada: já se refaz, diferente e mais forte
}

// ---- barcos: vila perto da água tem um; quem entra na água ao lado dele embarca ----
const barcos = new Map();
function barcoDe(v) {
  let b = barcos.get(v.id); if (b !== undefined && (b < 0 ? Math.random() > .002 : ter[b] <= 2 && dist(v.x, v.y, X(b), Y(b)) <= 13)) return b;
  b = -1; let perto = 1e9; for (let y = v.y - 9; y <= v.y + 9; y++) for (let x = v.x - 9; x <= v.x + 9; x++) { if (x < 0 || y < 0 || x >= W || y >= SH || ter[at(x, y)] > 2) continue; const e = dist(x, y, v.x, v.y); if (e < perto) { perto = e; b = at(x, y); } }
  barcos.set(v.id, b); return b;
}
const pertoDoBarco = u => [...vils.values()].some(v => { const b = barcoDe(v); return b >= 0 && dist(u.x, u.y, X(b) + .5, Y(b) + .5) < 3; });

// ---- moradores de barco: saem para pescar e voltam com comida ----
const soAgua = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / (n || 1), y = y0 + (y1 - y0) * k / (n || 1); if (!inside(x, y) || y >= SH || ter[at(x, y)] > 2) return false; } return true; };
function zarpa(u) {
  if (u.hero || u.ally || u.raid || u.fol || u.party || u.champ || u.mal || u.den || u.foe || u.hun > 60 || u.age < ADULT) return;
  const v = vils.get(u.v); if (!v || Math.random() > .25) return; const b = barcoDe(v); if (b < 0 || dist(u.x, u.y, v.x, v.y) > 14 || units.filter(w => w.sail && w.v === u.v).length >= 2) return;
  const bx = X(b) + .5, by = Y(b) + .5; let praia = null, perto = 1e9;
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (inside(bx + x, by + y) && walk(at(bx + x, by + y), u.k) && x * x + y * y < perto) { perto = x * x + y * y; praia = [(bx + x | 0) + .5, (by + y | 0) + .5]; }
  if (!praia) return;
  for (let a = 0; a < 24; a++) { const x = bx + (Math.random() - .5) * 22, y = by + (Math.random() - .5) * 22; if (dist(x, y, bx, by) > 3 && soAgua(bx, by, x, y)) { u.sail = { st: 0, px: praia[0], py: praia[1], bx, by, x, y, t: G.t + 400 }; u.path = null; u.w = 0; return; } }
}
function navega(u, sp) {
  const s = u.sail;
  if (!s) { u.boat = 0; if ((G.t + u.id) % 100 === 0) zarpa(u); return false; }
  if (s.st === 0) { // vai a pé até a praia do barco
    const r = stepTo(u, s.px, s.py, sp); u.moving = true;
    if (r === null || G.t > s.t) { u.sail = null; return false; } if (r) { u.x = s.bx; u.y = s.by; u.boat = 1; s.st = 1; s.t = G.t + 900; }
    return true;
  }
  u.boat = 1; u.act = 'pescar'; u.path = null;
  if (s.st === 2) { u.moving = false; if (G.t > s.t) { s.st = 3; s.t = G.t + 900; } return true; }
  const tx = s.st === 1 ? s.x : s.bx, ty = s.st === 1 ? s.y : s.by, dx = tx - u.x, dy = ty - u.y, m = Math.hypot(dx, dy), v = Math.max(.04, sp);
  if (m > v && G.t <= s.t) { const nx = u.x + dx / m * v, ny = u.y + dy / m * v; if (ter[at(nx, ny)] <= 2) { u.x = nx; u.y = ny; u.moving = true; if (Math.abs(dx) > .1) u.dir = dx < 0 ? 2 : 0; return true; } }
  if (s.st === 1) { s.st = 2; s.t = G.t + 150; return true; }
  u.x = s.px; u.y = s.py; u.boat = 0; u.sail = null; u.act = ''; const vl = vils.get(u.v); if (vl) vl.food += 3; return true; // desce com os peixes
}
