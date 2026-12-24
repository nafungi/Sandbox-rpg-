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
function impact(x, y) {
  disc(x, y, 5, (i, d) => { if (d <= 2.6 && ter[i] > 2) { setTer(i, d < 1.5 ? 4 : 3); if (!fixture(obj[i])) obj[i] = 0; } else if (rnd() < .5 && burns(obj[i])) ignite(i); });
  for (const u of units) { const d = Math.hypot(u.x - x, u.y - y); if (d < 5.5) u.hp -= 45 * (1 - d / 6); }
  puff(x, y, '#ff8a2b', 24, 3); puff(x, y, '#ffd23f', 14, 2); fx.push({ k: 'r', x, y, t: 18, m: 18 }); redraw(x, y, 7); G.shake = 14;
}
const POWERS = {
  rain(x, y, r) { disc(x, y, r + 2, i => { fire[i] = 0; if (obj[i] === OB.FARM) od[i] = Math.min(255, od[i] + 12); else if (obj[i] === OB.BUSH && rnd() < .1) od[i] = 3; if (rnd() < .3) fx.push({ k: 'd', x: X(i) + rnd(), y: Y(i) + rnd(), t: 8 }); if (rnd() < .012 && ter[i] === 4) { setTer(i, 5); redraw(x, y, 6); } }); },
  bolt(x, y) { big({ k: 'b', x: x + .5, y: y + .5, t: 9, s: rnd() * 1e6 | 0 }); if (burns(obj[at(x, y)])) ignite(at(x, y)); for (const u of units) if (dist(u.x, u.y, x + .5, y + .5) < 1.3) hurt(u, 18); G.shake = 5; },
  burn(x, y, r) { disc(x, y, r - 1, i => { if (rnd() < .6) ignite(i, burns(obj[i]) ? 40 : 14); }); },
  meteor(x, y) { big({ k: 'm', x, y, t: 26, m: 26 }); },
  bless(x, y, r) { for (const u of units) if (dist(u.x, u.y, x, y) <= r + 2) { u.hp = maxHp(u); u.hun = 0; u.sick = 0; puff(u.x, u.y - .5, '#ffe98a', 3, .8); } const v = vils.get(own[at(x, y)]); if (v) v.food += 6; puff(x + .5, y + .5, '#ffffff', 6, .8); },
  evolve(x, y, r) { disc(x, y, r, i => { if (obj[i] === OB.HOUSE && od[i] >> 3 < 3) { od[i] += 8; puff(X(i) + .5, Y(i), '#b7f0ff', 5, 1); } }); for (const u of units) if (u.k < 4 && dist(u.x, u.y, x, y) <= r) gain(u, xpNeed(u.lvl)); },
  peace(x, y) { const v = vilNear(x, y, 12); puff(x + .5, y, '#ff7aa8', 10, 1); if (!v || v.r > 3) return; for (let o = 0; o < 4; o++) if (o !== v.r) { if (atWar(v.r, o)) { setWar(v.r, o, false); say(`Um sinal do céu encerra a guerra entre ${RACES[v.r].n} e ${RACES[o].n}`, '#ff7aa8'); } shift(v.r, o, 12); } for (const u of units) if (u.v === v.id) u.raid = 0; },
  plague(x, y, r) { plague(x + .5, y + .5, r + 1); puff(x + .5, y + .5, '#a5d84f', 10, .8); },
  tornado(x, y) { haz.push({ k: 't', x: x + .5, y: y + .5, vx: (rnd() - .5) * .2, vy: (rnd() - .5) * .15, t: 260 }); },
  quake(x, y, r) { G.shake = 24; disc(x, y, r + 4, i => { if (obj[i] === OB.HOUSE && rnd() < .45) obj[i] = OB.RUIN; else if (rnd() < .06 && ter[i] >= 4 && ter[i] <= 7 && obj[i] < OB.FARM) setTer(i, rnd() < .5 ? 8 : 4); }); for (const u of units) if (dist(u.x, u.y, x, y) < r + 4) u.hp -= 4 * rnd(); redraw(x, y, r + 7); },
  volcano(x, y) { disc(x, y, 3, (i, d) => { if (obj[i] !== OB.CAMP) setTer(i, d < 1.6 ? 9 : 8); }); redraw(x, y, 6); haz.push({ k: 'v', x, y, t: 300 }); G.shake = 20; },
  portal(x, y) { haz.push({ k: 'p', x: x + .5, y: y + .5, t: 215 }); },
  erase(x, y, r) { disc(x, y, r - 1, i => { if (!fixture(obj[i])) obj[i] = 0; fire[i] = 0; }); for (const u of units) if (Math.hypot(u.x - x - .5, u.y - y - .5) < r) u.hp = 0; }
};
