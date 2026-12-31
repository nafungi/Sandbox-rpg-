// Vilas vivas: hospital, fazenda, ferraria, poço, gente no campo e estradas entre as vilas. Números aqui.
const BUILDS = [ // objeto, moradores pedidos, nome
  [OB.WELL, 1, 'um poço'], [OB.HOSPITAL, 5, 'uma torre do mago', 1], [OB.BARN, 6, 'uma fazenda'], [OB.SMITHY, 10, 'uma ferraria'], [OB.HOSPITAL, 9, 'um hospital']];
const isBuilding = o => o >= OB.HOSPITAL && o <= OB.WELL;
const ROAD_REACH = 70;
const clearable = j => { const o = obj[j]; return ter[j] >= 3 && ter[j] <= 7 && !fire[j] && (!o || isTree(o) || o === OB.BUSH || o === OB.FLOWER || o === OB.ROCK || o === OB.RUIN); };
// a torre do mago usa o mesmo tipo de tile do hospital, com od = 4 + povo (a rede não tem tipo sobrando)
const ehTorre = i => obj[i] === OB.HOSPITAL && od[i] >= 4;
const findAll = (v, o, torre = 0) => { for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) if (inside(v.x + a, v.y + b)) { const j = at(v.x + a, v.y + b); if (obj[j] === o && own[j] === v.id && (o !== OB.HOSPITAL || ehTorre(j) === !!torre)) return j; } return -1; };
function siteFor(v) {
  for (let r = 2; r <= 8; r++) { const list = [];
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inside(v.x + a, v.y + b)) { const j = at(v.x + a, v.y + b); if (clearable(j) && (own[j] === v.id || !own[j]) && roomy(j)) list.push(j); }
    if (list.length) return pick(list); }
  return -1;
}
function fields(v, i, n) {
  for (let r = 1; r <= 3 && n > 0; r++) for (let b = -r; b <= r && n > 0; b++) for (let a = -r; a <= r && n > 0; a++) {
    const x = X(i) + a, y = Y(i) + b; if (Math.max(Math.abs(a), Math.abs(b)) !== r || !inside(x, y)) continue; const j = at(x, y);
    if (!clearable(j) || own[j] && own[j] !== v.id || typeof reservado === 'function' && reservado(j)) continue; own[j] = v.id; obj[j] = OB.FARM; od[j] = 80 + rnd() * 170; n--; }
}
function build(v, o, torre = 0) {
  const i = siteFor(v); if (i < 0) return false; obj[i] = o; od[i] = v.r % 4 + (torre ? 4 : 0); claim(v, i, 3); own[i] = v.id;
  if (o === OB.BARN) fields(v, i, 10); terrDirty = true; return true;
}
function road(a, b) {
  const p = find(at(a.x, a.y), 0, j => dist(X(j), Y(j), b.x, b.y) <= 1, N); if (!p) return false;
  for (const j of p) if (clearable(j)) { obj[j] = OB.ROAD; od[j] = 0; }
  terrDirty = true; return true;
}
function roads(v) {
  G.roads = G.roads || {};
  const linked = w => G.roads[Math.min(v.id, w.id) + '-' + Math.max(v.id, w.id)];
  const near_ = [...vils.values()].filter(w => w !== v && dist(v.x, v.y, w.x, w.y) < ROAD_REACH).sort((p, q) => dist(v.x, v.y, p.x, p.y) - dist(v.x, v.y, q.x, q.y)).slice(0, 2), w = near_.find(w => !linked(w));
  if (w) { G.roads[Math.min(v.id, w.id) + '-' + Math.max(v.id, w.id)] = 1; road(v, w); }
}
// roda o tempo todo para cada vila
function develop(v, now = false) {
  if (v.minha && !now) vilaTick(v);
  if ((G.t + v.id * 7) % 40 === 0) {
    const h = findAll(v, OB.HOSPITAL); if (h >= 0) for (const u of units) if (u.k < 4 && !u.raid && dist(u.x, u.y, X(h) + .5, Y(h) + .5) < 6 && !atWar(u.k, v.r) && (u.sick || u.hp < maxHp(u))) { u.sick = 0; u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .06); if (u.pl) puff(u.x, u.y - .6, '#8fe36a', 3, .8); }
    const w = findAll(v, OB.WELL); if (w >= 0) for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const x = X(w) + a, y = Y(w) + b; if (inside(x, y) && fire[at(x, y)] > 6) fire[at(x, y)] = 6; }
  }
  if (!now && G.t < (v.imp || 0)) return; v.imp = G.t + 250 + rnd() * 200;
  const built = !v.minha && BUILDS.find(([o, pop, , t]) => v.pop >= pop && findAll(v, o, t) < 0);
  if (built && build(v, built[0], built[3]) && year() > 2 && built[0] !== OB.WELL) say(`${v.n} construiu ${built[2]}`, POVO(v.r).col);
  if (findAll(v, OB.BARN) >= 0) v.food += v.celeiro ? 6 : 2;
  if (findAll(v, OB.SMITHY) >= 0 && v.arms < 5 && rnd() < .2) v.arms++;
  if (!now && !v.minha && v.pop >= 8 && !v.roca && !v.serv && abreRoca(v) && year() > 2) say(`${v.n} abriu uma roça fora da vila`, POVO(v.r).col);
  professions(v); if (!v.minha) roads(v);
}
function developAll() { census(); index(); for (const v of vils.values()) { v.pop = v.pop || units.filter(u => u.v === v.id).length; for (let n = 0; n < BUILDS.length; n++) develop(v, true); } }
// roça fora da vila: um celeiro e lavouras além da muralha, onde parte dos camponeses trabalha
function abreRoca(v) {
  const longe = (typeof muroR === 'function' ? muroR(v) : VILA_R) + 6;
  for (let t = 0; t < 40; t++) {
    const a = rnd() * 6.283, d = Math.max(13, longe) + rnd() * 5, x = v.x + Math.cos(a) * d | 0, y = v.y + Math.sin(a) * d | 0;
    if (!inside(x, y) || y >= SH) continue; const j = at(x, y);
    if (!clearable(j) || !roomy(j) || own[j] && own[j] !== v.id || vilNear(x, y, 12) && vilNear(x, y, 12) !== v || !find(at(v.x, v.y), v.r % 4, k => k === j, 4000)) continue;
    obj[j] = OB.BARN; od[j] = v.r % 4; own[j] = v.id; v.roca = j; fields(v, j, 18); terrDirty = true; return true;
  }
  return false;
}
// o camponês vive em volta das lavouras
function farm(u, v, i) {
  const own_ = j => own[j] === v.id && !fire[j];
  const R = v.roca;
  if (R && u.id % 3) { // turma da roça
    if (dist(u.x, u.y, X(R), Y(R)) > 5 && go(u, find(i, u.k, j => dist(X(j), Y(j), X(R), Y(R)) <= 3, 4000), 'ir à roça', 1)) return true;
    let q = find(i, u.k, j => obj[j] === OB.FARM && od[j] >= 200 && own_(j), 300); if (q) return go(u, q, 'colher', 14);
    if (rnd() < .3) { q = find(i, u.k, j => own_(j) || !own[j] ? !obj[j] && clearable(j) && dist(X(j), Y(j), X(R), Y(R)) <= 3 : false, 200); if (q) { own[q[q.length - 1]] = v.id; return go(u, q, 'plantar', 30); } }
    q = find(i, u.k, j => obj[j] === OB.FARM && od[j] < 200 && own_(j) && rnd() < .15, 300); if (q) return go(u, q, 'cultivar', 45);
  }
  let p = find(i, u.k, j => obj[j] === OB.FARM && od[j] >= 200 && own_(j), 500); if (p) return go(u, p, 'colher', 14);
  if (rnd() < .2) { const barn = findAll(v, OB.BARN), c = barn >= 0 ? barn : at(v.x, v.y); const q = find(c, u.k, j => own_(j) && clearable(j) && !obj[j] && dist(X(j), Y(j), X(c), Y(c)) <= 3, 120); if (q && findAll(v, OB.BARN) >= 0) { const t = q[q.length - 1]; if (go(u, find(i, u.k, j => j === t, 1500), 'plantar', 30)) return true; } }
  p = find(i, u.k, j => obj[j] === OB.FARM && od[j] < 200 && own_(j) && rnd() < .15, 500); return p ? go(u, p, 'cultivar', 45) : false;
}
