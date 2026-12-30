// Poderes do criador. Os eventos aleatórios usam os mesmos.
function disc(x, y, r, f) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + r * .6 && inside(x + a, y + b)) f(at(x + a, y + b), Math.hypot(a, b)); }
const fixture = o => o === OB.CAMP || o === OB.STAIRS || o === OB.EXIT || o === OB.CHEST;
function setTer(i, t) {
  if (ter[i] === t || i >= W * SH) return; if (obj[i] === OB.STAIRS && (t < 3 || t > 7)) return; ter[i] = t;
  const o = obj[i]; if (fixture(o) && t > 2 && t < 8) return;
  if (t < 3 || t > 7 || o < OB.FARM) { if (o !== OB.CAMP) obj[i] = 0; fire[i] = 0; }
  if (t < 3 && own[i]) { own[i] = 0; terrDirty = true; }
}
function redraw(x, y, r) { const q = G.repaint || [x, y, x, y]; G.repaint = [Math.min(q[0], x - r), Math.min(q[1], y - r), Math.max(q[2], x + r), Math.max(q[3], y + r)]; }
// divino = lançado por um jogador (Deus ou Criador): muito mais forte que o mesmo evento natural
let DIVINE = false;
function divine(id, x, y, r) { DIVINE = true; try { POWERS[id](x, y, r); } finally { DIVINE = false; } }
function smite(x, y, r, d) { for (const u of units) if (Math.hypot(u.x - x, u.y - y) < r) { hurt(u, d); empurra(u, x, y, 1); } }
function impact(x, y, god) {
  const R = god ? 9 : 5, C = god ? 4.8 : 2.6;
  disc(x, y, R, (i, d) => { if (d <= C && ter[i] > 2) { setTer(i, d < C * .6 ? 4 : 3); if (!fixture(obj[i]) && !ehVulcao(i)) obj[i] = 0; } else if (rnd() < .5 && burns(obj[i])) ignite(i); });
  for (const u of units) { const d = Math.hypot(u.x - x, u.y - y); if (d < R + .5) u.hp -= (god ? 320 : 45) * (1 - d / (R + 1)); }
  puff(x, y, '#ff8a2b', 24, 3); puff(x, y, '#ffd23f', 14, 2); fx.push({ k: 'r', x, y, t: 18, m: 18 }); explode(x, y, god ? 3 : 1.8); redraw(x, y, R + 2); G.shake = god ? 26 : 14;
}
const POWERS = {
  rain(x, y, r) { const g = DIVINE; disc(x, y, r + (g ? 9 : 2), i => { fire[i] = 0; if (obj[i] === OB.FARM) od[i] = g ? 255 : Math.min(255, od[i] + 12); else if (obj[i] === OB.BUSH && (g || rnd() < .1)) od[i] = 3; if (rnd() < (g ? .15 : .3)) fx.push({ k: 'd', x: X(i) + rnd(), y: Y(i) + rnd(), t: 8 }); if (rnd() < (g ? .06 : .012) && ter[i] === 4) { setTer(i, 5); redraw(x, y, r + 10); } }); if (g) for (const u of units) if (u.k < 4 && dist(u.x, u.y, x, y) <= r + 9) { u.hp = Math.min(maxHp(u), u.hp + 6); u.sick = 0; } },
  bolt(x, y) { const g = DIVINE, R = g ? 2.8 : 1.3, hit = (a, b) => { big({ k: 'b', x: a + .5, y: b + .5, t: 9, s: rnd() * 1e6 | 0 }); if (burns(obj[at(a, b)])) ignite(at(a, b)); smite(a + .5, b + .5, R, g ? 130 : G.dark ? 9 : 18); }; hit(x, y); if (g) for (const w of units.filter(u => isMon(u.k) && u.hp > 0 && dist(u.x, u.y, x, y) < 12).slice(0, 5)) hit(w.x | 0, w.y | 0); G.shake = g ? 14 : 5; abreVulcao(x + .5, y + .5); },
  burn(x, y, r) { const g = DIVINE; disc(x, y, r + (g ? 4 : -1), i => { if (rnd() < (g ? .9 : .6)) ignite(i, burns(obj[i]) ? (g ? 90 : 40) : (g ? 30 : 14)); }); if (g) smite(x + .5, y + .5, r + 4, 30); },
  meteor(x, y) { big({ k: 'm', x, y, t: 26, m: 26, god: DIVINE }); if (DIVINE) for (let n = 1; n <= 4; n++) big({ k: 'm', x: x + (rnd() - .5) * 14 | 0, y: y + (rnd() - .5) * 12 | 0, t: 26 + n * 8, m: 26 + n * 8, god: true }); },
  bless(x, y, r) { const g = DIVINE, R = r + (g ? 10 : 2); for (const u of units) if (dist(u.x, u.y, x, y) <= R && !(g && isMon(u.k))) { u.hp = maxHp(u); u.hun = 0; u.sick = 0; if (g) { u.shield = G.t + 600; u.rage = G.t + 900; u.frozen = 0; } puff(u.x, u.y - .5, '#ffe98a', 3, .8); } const v = vils.get(own[at(x, y)]); if (v) { v.food += g ? 60 : 6; if (g) { v.wood += 30; v.stone += 20; v.gold += 30; } } puff(x + .5, y + .5, '#ffffff', 6, .8); },
  evolve(x, y, r) { const g = DIVINE, R = r + (g ? 5 : 0); disc(x, y, R, i => { if (obj[i] === OB.HOUSE && od[i] >> 3 < 3) { od[i] = g ? (od[i] & 7) | Math.min(3, (od[i] >> 3) + 2) << 3 : od[i] + 8; puff(X(i) + .5, Y(i), '#b7f0ff', 5, 1); } }); for (const u of units) if (u.k < 4 && dist(u.x, u.y, x, y) <= R) for (let n = 0; n < (g ? 4 : 1); n++) gainSolo(u, xpNeed(u.lvl)); },
  peace(x, y) { const g = DIVINE, v = vilNear(x, y, g ? 40 : 12); puff(x + .5, y, '#ff7aa8', 10, 1); if (g) for (const u of units) if (isMon(u.k) && !u.wb && dist(u.x, u.y, x, y) < 14) u.hp = 0; if (!v || v.r > 3) return; for (let a = 0; a < 4; a++) for (let o = 0; o < 4; o++) if (a !== o && (g || a === v.r)) { if (atWar(a, o)) { setWar(a, o, false); say(`Um sinal do céu encerra a guerra entre ${RACES[a].n} e ${RACES[o].n}`, '#ff7aa8'); } shift(a, o, g ? 25 : 12); } for (const u of units) if (g || u.v === v.id) u.raid = 0; },
  plague(x, y, r) { const g = DIVINE; plague(x + .5, y + .5, g ? r * 2 + 6 : r + 1); if (g) for (const u of units) if (u.k < 4 && dist(u.x, u.y, x, y) <= r * 2 + 6) { u.sick = 900; u.hp -= 6; } puff(x + .5, y + .5, '#a5d84f', 10, .8); },
  tornado(x, y) { for (let n = 0; n < (DIVINE ? 3 : 1); n++) haz.push({ k: 't', x: x + .5, y: y + .5, vx: (rnd() - .5) * .2, vy: (rnd() - .5) * .15, t: DIVINE ? 600 : 260, god: DIVINE }); },
  quake(x, y, r) { const g = DIVINE, R = r + (g ? 12 : 4); G.shake = g ? 45 : 24; disc(x, y, R, i => { if (obj[i] === OB.HOUSE && rnd() < (g ? .85 : .45)) obj[i] = OB.RUIN; else if (rnd() < (g ? .14 : .06) && ter[i] >= 4 && ter[i] <= 7 && obj[i] < OB.FARM) setTer(i, rnd() < .5 ? 8 : 4); }); for (const u of units) if (dist(u.x, u.y, x, y) < R) u.hp -= g ? 20 + rnd() * 30 : 4 * rnd(); redraw(x, y, R + 3); if (FIS('destroi')) for (let n = g ? 7 : 3; n > 0; n--) explode(x + .5 + (rnd() - .5) * R * 1.6, y + .5 + (rnd() - .5) * R, 1); },
  volcano(x, y) { const g = DIVINE; disc(x, y, g ? 5 : 3, (i, d) => { if (obj[i] !== OB.CAMP) setTer(i, d < (g ? 2.8 : 1.6) ? 9 : 8); }); let c = -1; for (const [dx, dy] of [[0, 0], [0, 2], [2, 0], [-2, 0], [0, -2]]) if (c < 0 && inside(x + dx, y + dy) && y + dy < SH && !fixture(obj[at(x + dx, y + dy)])) c = at(x + dx, y + dy); if (c >= 0) { disc(x, y, 7, i => { if (i < W * SH && obj[i] && obj[i] < OB.FARM) obj[i] = 0; }); obj[c] = OB.DECO; od[c] = DC.VULCAO; fire[c] = 0; (G.brechaT || (G.brechaT = {}))[c] = G.t + 200; } redraw(x, y, 8); if (g) { smite(x + .5, y + .5, 8, 70); for (let n = 1; n <= 5; n++) big({ k: 'm', x: x + (rnd() - .5) * 20 | 0, y: y + (rnd() - .5) * 16 | 0, t: 20 + n * 25, m: 20 + n * 25 }); } haz.push({ k: 'v', x, y, t: g ? 600 : 300, god: g }); G.shake = g ? 36 : 20; },
  portal(x, y) { haz.push({ k: 'p', x: x + .5, y: y + .5, t: DIVINE ? 600 : 215, god: DIVINE }); },
  chefe(x, y) { summonBoss(x, y); },
  cata(x, y) { catastrophe(x, y); },
  mal(x, y) { awaken(x, y); },
  erase(x, y, r) { disc(x, y, r - 1, i => { if (!fixture(obj[i])) obj[i] = 0; fire[i] = 0; }); for (const u of units) if (Math.hypot(u.x - x - .5, u.y - y - .5) < r) u.hp = 0; }
};
