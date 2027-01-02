// Sociedade: nascimentos, casamentos, comércio, reinos, diplomacia, eventos e criação do mundo.
const key = (a, b) => a < b ? a + '-' + b : b + '-' + a;
const pairOk = (a, b) => a !== b && a < 4 && b < 4;
const relOf = (a, b) => G.rel[key(a, b)] || 0;
const allied = (a, b) => pairOk(a, b) && !!G.ally[key(a, b)];
function shift(a, b, n) { if (pairOk(a, b)) G.rel[key(a, b)] = Math.max(-100, Math.min(100, relOf(a, b) + n)); }
function setWar(a, b, on) { const k = key(a, b); if (on && G.semGuerra) return; if (on) { G.war[k] = G.t + YEAR * (12 + rnd() * 18); if (G.ally[k]) delete G.ally[k]; if (typeof sfx === 'function') sfx('war'); } else { delete G.war[k]; if (typeof sfx === 'function') sfx('peace'); } }
const adults = r => units.filter(u => u.k === r && u.age >= ADULT && u.hp > 0);
const raceAlive = r => units.some(u => u.k === r);

const centralDe = v => typeof cidade === 'function' && cidade(v); // a cidade central cresce mais
function births(v) {
  if (v.a < 2 || v.pop >= v.cap + (centralDe(v) ? 16 : 6) || v.food < v.pop * .5 + 3 || (units.length >= MAXPOP + 140 && !(G.popN[v.r] < 50))) return; // povo pequeno nasce mesmo com o mapa cheio
  const R = POVO(v.r); if (rnd() > (centralDe(v) ? 1.6 : 1) * .0013 * 1.1 * R.birth * Math.min(v.a, 14) * (G.popN[v.r] < 40 ? 2.5 : G.popN[v.r] > 140 ? .35 : 1)) return;
  const ma = pick(units.filter(u => u.v === v.id && u.mate && byId.has(u.mate) && u.age < RACES[u.k].life * .75)); if (!ma) return;
  const pa = byId.get(ma.mate), k = rnd() < .5 ? ma.k : pa.k, o = k === ma.k ? pa.k : ma.k; v.food -= 2;
  child(ma); child(pa);
  spawn(k, v.x, v.y, { story: [[year(), `Nasceu em ${v.n}`]], age: 0, v: v.id, hun: 0, st: rollStats(k, ma, pa), mix: o !== k ? o : -1, par: ma.id, par2: pa.id, trait: rnd() < .5 ? pick([ma, pa]).trait : pick(Object.keys(TRAITS)) });
}
function marry(a, b) {
  a.mate = b.id; b.mate = a.id; chronicle(a, `Casou com ${b.n}`); chronicle(b, `Casou com ${a.n}`); emote(a, 'coracao'); emote(b, 'coracao'); puff(a.x, a.y - .8, '#ff7aa8', 8, 1); puff(b.x, b.y - .8, '#ff7aa8', 8, 1); if (!b.pl) b.v = a.v; else if (!a.pl) a.v = b.v;
  if (a.k !== b.k) { shift(a.k, b.k, 12); G.mixed++; const v = vils.get(a.v); say(`Casamento raro: ${a.n} (${RACES[a.k].sg}) e ${b.n} (${RACES[b.k].sg})${v ? ' em ' + v.n : ''}`, '#ff7aa8'); }
}
function matchmaking() {
  for (const u of units) {
    if (u.mate && !byId.has(u.mate)) u.mate = 0;
    if (u.k > 3 || u.mate || u.pl || u.age < ADULT || rnd() > (u.trait === 'romantico' ? .6 : .32)) continue;
    const odds = (inFree(u) ? .07 : .012) * (u.trait === 'romantico' ? 2.5 : 1);
    const w = near(u, 6, w => w.k < 4 && !w.mate && !w.pl && w.age >= ADULT && w.par !== u.id && u.par !== w.id && (w.k === u.k || !atWar(u.k, w.k) && rnd() < odds)); if (w) marry(u, w);
    if (u.age < ADULT + 2 && !u.job && !vils.get(u.v)?.minha && u.st[3] >= 13 && rnd() < .14) u.job = 'mago';
  }
}
function village(v) {
  births(v);
  if (G.t > v.trade) { v.trade = G.t + (450 + rnd() * 700); sendTrader(v); }
  if (G.t < v.next || v.r === FREE || v.minha) return; // a vila do jogador só parte ou ataca quando ele manda
  v.next = G.t + 350 + rnd() * 450; const R = RACES[v.r];
  const mine = units.filter(u => u.v === v.id && u.age >= ADULT && !u.raid && !u.pl && !u.trade && !u.fol && !u.marcha && !u.av && !u.eterno).sort((a, b) => (b.job === 'soldado') - (a.job === 'soldado'));
  if (mine.length > 18 && vils.size < 26) { // vila cheia: um grupo parte para fundar outra
    const p = find(at(v.x, v.y), v.r, j => buildable(j) && !own[j] && R.home.includes(ter[j]) && !vilNear(X(j), Y(j), 15) && !lairNear(X(j), Y(j), 16), N);
    if (p) { for (const u of mine.filter(u => !monarcas.has(u.id)).slice(0, 7)) { u.v = 0; go(u, find(at(u.x, u.y), u.k, j => j === p[p.length - 1], N), 'procurar terra', 5); } return; }
  }
  if (mine.length >= 9) {
    let t = null, bd = 75; for (const w of vils.values()) if (atWar(v.r, w.r) && !v.block.includes(w.id)) { const d = dist(v.x, v.y, w.x, w.y); if (d < bd) { bd = d; t = w; } }
    if (t && find(at(v.x, v.y), v.r, j => dist(X(j), Y(j), t.x, t.y) < 4, N)) { say(`${v.n} ataca ${t.n}`, R.col); for (const u of mine.filter(u => !peaceful(u)).slice(0, Math.ceil(mine.length * .33))) { u.raid = t.id; u.rt = G.t + 900; u.path = null; u.act = ''; u.carry = 0; } }
    else if (t) v.block.push(t.id);
  }
}
// ---- comércio ----
function sendTrader(v) {
  const goods = [['food', v.food - v.pop * 1.5], ['wood', v.wood - 12], ['stone', v.stone - 10]].sort((a, b) => b[1] - a[1])[0]; if (goods[1] < 6) return;
  const to = [...vils.values()].filter(t => t !== v && !atWar(v.r, t.r) && !v.block.includes(t.id) && dist(v.x, v.y, t.x, t.y) < 70).sort((a, b) => score(b) - score(a)).slice(0, 3); if (!to.length) return;
  function score(t) { return (t.r === FREE ? 25 : t.r !== v.r ? 18 : 0) + (allied(v.r, t.r) ? 15 : 0) - dist(v.x, v.y, t.x, t.y); }
  const t = pick(to), c = units.filter(u => u.v === v.id && u.age >= ADULT && !u.pl && !u.av && !u.raid && !u.trade && !u.fol && !u.carry && !monarcas.has(u.id)); if (!c.length) return;
  const u = c.find(u => u.trait === 'curioso') || c.reduce((a, b) => b.st[5] > a.st[5] ? b : a);
  if (!find(at(v.x, v.y), v.r, j => dist(X(j), Y(j), t.x, t.y) < 3, N)) { v.block.push(t.id); return; }
  const n = Math.min(12, Math.floor(goods[1])); v[goods[0]] -= n; u.trade = t.id; u.good = [goods[0], n]; u.tradeT = G.t + 1600; u.path = null; u.act = '';
}
const LOADK = { food: 2, wood: 1, stone: 3 };
function trader(u, v, i) {
  const t = vils.get(u.trade); if (!t || atWar(v.r, t.r) || G.t > u.tradeT) { v[u.good[0]] += u.good[1]; u.trade = 0; return wander(u); }
  if (dist(u.x, u.y, t.x, t.y) > 3.2) return go(u, find(i, u.k, j => dist(X(j), Y(j), t.x, t.y) < 3, N), 'comerciar', 12) || (u.trade = 0, wander(u));
  comercio(u, v, t, u.good[0], u.good[1]); u.trade = 0;
}
function comercio(u, v, t, good, n) {
  t[good] += n; const back = ['food', 'wood', 'stone'].filter(g => g !== good).sort((a, b) => t[b] - t[a])[0], m = Math.min(n, Math.max(0, Math.floor(t[back] / 2)));
  t[back] -= m; if (m) { u.carry = LOADK[back]; u.cn = m; } v.gold += 3; t.gold += 3; G.trades++;
  shift(v.r, t.r, 1 + u.st[5] * .08); gain(u, 8); quest(u, 'troca'); puff(u.x, u.y - .8, '#ffd23f', 6, .8); u.act = 'negociar'; u.w = 30; u.path = null;
  if (!u.mate && !u.pl && rnd() < .07) { const w = near(u, 5, w => w.k < 4 && w.k !== u.k && !w.mate && !w.pl && w.age >= ADULT); if (w) marry(u, w); }
}
// ---- ano novo ----
// o ano 1 do jogo é o ano 1000 d.C., o começo da Idade Média
const ORIGEM = 999, anoTxt = () => `Ano ${year() + ORIGEM} d.C.`;
const eraOf = () => Math.min(3, (year() - 1) / 100 | 0);
function newYear() {
  index(); for (let r = 0; r < 4; r++) G.popN[r] = 0; for (const u of units) if (u.k < 4) G.popN[u.k]++;
  matchmaking(); kings(); densYear(); if ((year() - 1) % 100 === 0) century(); diplomacy(); beasts();
  if (G.events && year() >= G.nextEv) { G.nextEv = year() + 5 + (rnd() * 8 | 0); randomEvent(); }
  for (let r = 0; r < 4; r++) if (G.home[r] && !raceAlive(r)) { G.gone[r] = (G.gone[r] || 0) + 1; if (G.gone[r] >= 12) survivors(r); } else G.gone[r] = 0;
  if (G.home[0] && year() > 15 && ![...vils.values()].some(v => v.r === FREE) && rnd() < .08) freeCity();
}
function kings() {
  for (let r = 0; r < 4; r++) {
    const q = G.realms[r], c = [...vils.values()].filter(v => v.r === r && !(r && G.central && v.id === G.central.v)), big = c.length ? c.reduce((a, b) => b.pop > a.pop ? b : a) : null, cur = vils.get(q.cap);
    const sede = vils.get(q.sede);
    q.cap = !r && G.central && vils.get(G.central.v) ? G.central.v : r && sede && sede.r === r ? sede.id : cur && cur.r === r && !(r && G.central && cur.id === G.central.v) ? cur.id : big ? big.id : 0; // a capital só muda se for destruída
    if (typeof fixaSedes === 'function') fixaSedes();
    if (q.volta_king || G.t < (q.luto_king || 0)) { if (!byId.get(q.king)?.pl) q.king = 0; continue; }
    const k = byId.get(q.king); if (k && k.hp > 0 && k.k === r && (!inFree(k) || isRoyal(k))) continue;
    let a = adults(r).filter(u => !u.av && !inFree(u) && u.v && u.id !== q.queen); const young = a.filter(u => u.age < RACES[r].life * .5); if (young.length) a = young; q.king = 0; if (!a.length) continue;
    const n = a.reduce((x, y) => y.lvl * 2 + y.st[5] > x.lvl * 2 + x.st[5] ? y : x); q.king = n.id; chronicle(n, `Assumiu o trono dos ${RACES[r].n}`);
    if (q.lvl || n.pl) say(`${n.n} assume o trono: ${REALM[q.lvl]} dos ${RACES[r].n}`, RACES[r].col); if (n.pl) tell(PL.get(n.pl), 'Você agora lidera o seu povo');
  }
}
function century() {
  if (year() < 100) return; fillOres();
  for (let r = 0; r < 4; r++) { const q = G.realms[r]; if (q.lvl < Math.min(3, eraOf()) && G.popN[r] >= 22) { q.lvl++; say(`Os ${RACES[r].n} agora são um ${REALM[q.lvl]}`, RACES[r].col); } }
}
function diplomacy() {
  const alive = [0, 1, 2, 3].filter(r => [...vils.values()].some(v => v.r === r));
  for (const a of alive) for (const b of alive) if (a < b) {
    const k = key(a, b), A = RACES[a].n, B = RACES[b].n; let near = 0; for (const v of vils.values()) if (v.r === a) for (const w of vils.values()) if (w.r === b && dist(v.x, v.y, w.x, w.y) < 20) near = 1;
    shift(a, b, ((b === 3 ? -24 : 2) - relOf(a, b)) * .04 + (rnd() - .5) * 11 - near * .6 + 4);
    for (const r of [a, b]) { const q = byId.get(G.realms[r].king); if (q) shift(a, b, q.trait === 'agressivo' ? -2 : q.trait === 'bondoso' ? 1.6 : 0); }
    if (G.war[k]) { if (G.t > G.war[k]) { setWar(a, b, false); G.rel[k] = -12; say(`${A} e ${B} fazem as pazes`, '#fff5d6'); } }
    else if (!G.semGuerra && year() > 14 && relOf(a, b) < -65 && rnd() < .05) {
      setWar(a, b, true); say(`${A} e ${B} entram em guerra`, '#ff6f91');
      for (const c of alive) for (const [x, y] of [[a, b], [b, a]]) if (c !== a && c !== b && allied(c, x) && !allied(c, y) && !atWar(c, y) && rnd() < .5) { setWar(c, y, true); say(`${RACES[c].n} entram na guerra ao lado dos ${RACES[x].n}`, RACES[c].col); }
    }
    else if (G.ally[k]) { if (relOf(a, b) < 8) { delete G.ally[k]; say(`Fim da aliança entre ${A} e ${B}`, '#c9bfd6'); } }
    else if (relOf(a, b) > 38 && rnd() < .35) { G.ally[k] = 1; say(`${A} e ${B} formam uma aliança`, '#8fd14f'); }
  }
}
function randomSpot(ts) { for (let n = 0; n < 4000; n++) { const i = rnd() * W * SH | 0; if (ts.includes(ter[i])) return i; } return -1; }
// cada espécie tem seus lugares: é lá que os rebanhos nascem e para onde voltam
const PASTO = { [K.SHEEP]: 4, [K.WOLF]: 6, [K.COW]: 5, [K.HEN]: 3, [K.HARE]: 6, [K.DEER]: 6, [K.BEAR]: 5 }; // quanto se afastam
function folds(k) {
  const F = (G.folds || (G.folds = {})), want = k === K.SHEEP ? 3 : 2, list = F[k] || (F[k] = []);
  for (let n = 0; n < 40 && list.length < want; n++) { const i = randomSpot(kind(k).bio || [4, 5, 6]); if (i >= 0 && walk(at(X(i), Y(i)), k) && list.every(([x, y]) => dist(x, y, X(i), Y(i)) > 40)) list.push([X(i), Y(i)]); }
  return list;
}
function pastoOf(u) { return u.pasto || (u.pasto = folds(u.k).find(([x, y]) => dist(x, y, u.x, u.y) < 30) || [u.x | 0, u.y | 0]); }
function herd(k, n) {
  if (!PASTO[k]) { const i = randomSpot(kind(k).bio || [4, 5, 6]); if (i >= 0) for (let a = 0; a < n; a++) spawn(k, X(i), Y(i)); return; }
  const h = pick(folds(k)); if (!h) return;
  for (let a = 0; a < n; a++) { const x = h[0] + (rnd() * 5 - 2 | 0), y = h[1] + (rnd() * 5 - 2 | 0), ok = inside(x, y) && walk(at(x, y), k); spawn(k, ok ? x : h[0], ok ? y : h[1], { pasto: h }); }
}
function beasts() {
  const c = {}; for (const u of units) if (u.k > 3) c[u.k] = (c[u.k] || 0) + 1;
  for (const k of [4, 5, 6, 7, 8, 9, 10, K.FISH]) {
    const B = kind(k), n = c[k] || 0; if (n < 3) { if (G.home.wild) herd(k, k === K.BEAR ? 1 : 3); continue; }
    for (const u of units) if (u.k === k && c[k] < B.max && u.age > .8 && u.hun < 90 && rnd() < (B.g === 'pred' ? .1 : .32)) {
      const p = filhoLivre(k, u.x | 0, u.y | 0); if (!p) continue; spawn(k, p[0], p[1], { age: 0, pasto: u.pasto }); c[k]++;
    }
  }
}
// filhote nasce num lugar vago perto do pai (não empilhado), e só se não há muitos do mesmo bicho por perto
function filhoLivre(k, x, y) {
  if (units.filter(w => w.k === k && w.hp > 0 && dist(w.x, w.y, x, y) < 5).length >= 4) return null;
  for (let a = 0; a < 12; a++) {
    const nx = x + (rnd() * 7 - 3 | 0), ny = y + (rnd() * 7 - 3 | 0);
    if (inside(nx, ny) && walk(at(nx, ny), k) && !units.some(w => w.hp > 0 && dist(w.x, w.y, nx, ny) < 1.5)) return [nx, ny];
  }
  return null;
}
// ---- eventos aleatórios ----
function event(text, col = '#ff6f61') { say(text, col); G.ev = { n: (G.ev ? G.ev.n : 0) + 1, text }; }
const someVil = () => pick([...vils.values()]);
const nearVil = (d) => { const v = someVil(); if (!v) return randomSpot([5, 4, 6]); for (let n = 0; n < 60; n++) { const x = v.x + (rnd() - .5) * d * 2 | 0, y = v.y + (rnd() - .5) * d * 2 | 0; if (inside(x, y) && walk(at(x, y), 0) && dist(x, y, v.x, v.y) > d * .5) return at(x, y); } return at(v.x, v.y); };
const monsters = () => units.filter(u => isMon(u.k) && !u.den && !u.lair && !u.ally && !kind(u.k).water).length;
const EVENTS = [ // [peso, ano mínimo, função]
  [3, 0, () => { event('Colheita farta: os celeiros se enchem', '#f2c53d'); for (const v of vils.values()) v.food += v.pop; for (let i = 0; i < N; i++) if (obj[i] === OB.FARM) od[i] = 255; }],
  [2, 0, () => { const k = pick([4, 6, 8, 9]); event(`Migração: chegam muitos animais (${kind(k).pl})`, '#8fd14f'); for (let n = 0; n < 3; n++) herd(k, 5); }],
  [2, 0, () => { const c = units.filter(u => u.k < 4 && u.age >= ADULT && !u.job); const u = pick(c); if (u) { u.job = 'mago'; u.st[3] += 4; event(`${u.n}, de ${vils.get(u.v)?.n || 'lugar nenhum'}, descobre a magia`, '#b7a0ff'); } }],
  [2, 0, () => { event('Uma tempestade de raios corta o céu', '#ffe14a'); const i = nearVil(10); haz.push({ k: 's', x: X(i), y: Y(i), t: 160 }); }],
  [2, 12, () => { const v = someVil(); if (!v) return; event(`Uma praga começa em ${v.n}`, '#a5d84f'); plague(v.x, v.y, 3); }],
  [2, 12, () => { event('Mortos se levantam das ruínas', '#e6dccb'); const i = nearVil(12); for (let n = 0; n < 6; n++) spawn(K.SKEL, X(i), Y(i)); }],
  [2, 12, () => { event('Gosmas brotam da mata', '#8fe3a0'); const i = nearVil(12); for (let n = 0; n < 6; n++) spawn(K.SLIME, X(i), Y(i)); }],
  [2, 20, () => { event('Um ogro desce das colinas', '#c98a5a'); const i = nearVil(16); spawn(K.OGRE, X(i), Y(i)); if (year() > 100) spawn(K.OGRE, X(i), Y(i)); }],
  [1.4, 25, () => { event('Um meteoro risca o céu', '#ff8a2b'); const i = nearVil(12); big({ k: 'm', x: X(i), y: Y(i), t: 26, m: 26 }); }],
  [1.4, 25, () => { event('Um tornado varre a terra', '#c9d6e6'); const i = nearVil(14); POWERS.tornado(X(i), Y(i)); }],
  [1.6, 40, () => { event('Um portal se abre: demônios!', '#ff4a5e'); const i = nearVil(16); POWERS.portal(X(i), Y(i)); }],
  [1.2, 60, () => { if (units.some(u => u.k === K.DRAGON)) return; event('Um dragão acorda. Unam-se!', '#ff4a5e'); const i = randomSpot([8, 9, 7, 5]); spawn(K.DRAGON, X(i), Y(i)); }],
  [1, 0, () => { const a = pick([0, 1, 2, 3]), b = (a + 1 + (rnd() * 3 | 0)) % 4; if (atWar(a, b)) setWar(a, b, false); shift(a, b, 30); event(`Festa entre ${RACES[a].n} e ${RACES[b].n}`, '#ff7aa8'); }]
];
function randomEvent() { if (!vils.size) return; const y = year(), mon = monsters(), c = EVENTS.filter((e, i) => e[1] <= y && !(mon > 14 && [5, 6, 7, 10, 11].includes(i))); let r = rnd() * c.reduce((a, e) => a + e[0], 0); for (const e of c) if ((r -= e[0]) <= 0) return e[2](); }
function plague(x, y, r) { for (const u of units) if (u.k < 4 && !u.imm && dist(u.x, u.y, x, y) <= r && rnd() < .6) { u.sick = 420; u.imm = 1; } }
// à noite as florestas ganham lobos, aranhas e fantasmas; ao amanhecer eles somem
const NOTURNOS = [K.BLACKWOLF, K.BLACKWOLF, K.SPIDER, K.GHOST];
const mata = (x, y) => { let c = 0; for (let d = 0; d < 8; d++) if (inside(x + DX[d], y + DY[d]) && isTree(obj[at(x + DX[d], y + DY[d])])) c++; return c >= 3; };
function noturnos() {
  if (G.t % 30) return;
  if (darkness() === 0) { for (const u of units) if (u.noite) u.hp = 0; return; }
  if (darkness() < .5) return;
  let n = 0; for (const u of units) if (u.noite && u.hp > 0) n++;
  const hs = heroes().filter(h => h.u.y < SH);
  for (let t = 0, novos = 0; t < 400 && novos < 4 && n < 36; t++) {
    const h = hs.length && t % 2 ? pick(hs).u : null; // metade aparece na mata perto dos jogadores
    const x = h ? (h.x + rnd() * 36 - 18) | 0 : rnd() * W | 0, y = h ? (h.y + rnd() * 36 - 18) | 0 : rnd() * SH | 0;
    if (x < 0 || y < 0 || x >= W || y >= SH || !mata(x, y) || vilNear(x, y, VILA_R + 3) || hs.some(q => dist(q.u.x, q.u.y, x, y) < 7)) continue;
    const k = pick(NOTURNOS); if (!walk(at(x, y), k)) continue;
    spawn(k, x, y, { noite: 1 }); n++; novos++;
  }
}
function monster(u, i) {
  if (u.war) return raider(u, i);
  if (u.escolta) { // fica um pouco à frente do rei, entre ele e quem vem atacar
    const k = villain(); if (!k) return; const [x, y] = postoGuarda(k), longe = dist(u.x, u.y, x, y), sp = speedOf(u) * 1.6;
    if (longe < .6) return;
    if (longe < 4 && stepTo(u, x, y, sp) !== null) return;
    go(u, find(i, u.k, j => dist(X(j), Y(j), x, y) < 1.5, 6000), 'marchar', 1) || stepTo(u, x, y, sp); return;
  }
  if (u.evil) { // o rei do jogador só anda quando mandado; o da IA, só com 80% de domínio ou depois que o guarda cai
    u.path = null; u.act = ''; if (G.dark || G.reiVencido || !reiAnda() || !u.home) return;
    const f = near(u, 20, w => w.k < 4 && !w.mal), [x, y] = reiPreso(u, f ? f.x : u.home[0], f ? f.y : u.home[1]);
    if (dist(u.x, u.y, x, y) > 3) go(u, find(i, u.k, j => ter[j] === TER.DARK && dist(X(j), Y(j), x, y) < 3, 4000), 'andar', 1); return;
  }
  if (u.mal) { // marcham até a fronteira e conquistam a terra aos poucos
    if (G.reiVencido) return wander(u, 5); // rei já derrotado: os monstros ficam por perto do castelo
    const R = u.rally; // ordem do rei vale mais que a hora do dia
    if (R && G.t < R.t) { if (dist(u.x, u.y, R.x, R.y) > 4 && (go(u, find(i, u.k, j => dist(X(j), Y(j), R.x, R.y) < 3, N), 'marchar', 2) || stepTo(u, R.x, R.y, speedOf(u)) !== null)) return; return wander(u, 2); }
    if (u.id % 2 === 0 && !u.totem && !u.doRei && !u.ttl && ofensivaRei()) return raider(u, i);
    if (!G.evil || darkness() < 1) return wander(u, 4); // de dia o mal não avança
    const free = j => j < W * SH && ter[j] !== TER.DARK && ter[j] >= 3 && ter[j] !== TER.PEAK && !fixture(obj[j]) && !ehVulcao(j) && !abrigado(j);
    if (free(i)) { if (u.cw) { u.cw = 0; conquer(u.x | 0, u.y | 0); return; } u.cw = 1; u.act = 'conquistar'; u.w = diff()[2] / 2; u.path = null; return; }
    u.cw = 0; return go(u, find(i, u.k, free, 8000), 'marchar', 5) || wander(u, 7);
  }
  if (u.wave) { const h = heroes().sort((a, b) => dist(u.x, u.y, a.u.x, a.u.y) - dist(u.x, u.y, b.u.x, b.u.y))[0]; if (h) { const t = at(h.u.x, h.u.y); if (go(u, find(i, u.k, j => j === t, 3000), 'rondar', 5)) return; } return wander(u, 5); }
  if (u.wb) { const v = vilNear(u.x, u.y, 400); if (v && dist(u.x, u.y, v.x, v.y) > 4 && go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 3, N), 'rondar', 10)) return; return wander(u, 5); }
  if (comporta(u, i) || estiloBicho(u, i)) return;
  const home = u.home || u.lair && G.lairs[u.lair - 1] && [G.lairs[u.lair - 1].x, G.lairs[u.lair - 1].y];
  if (!u.home && !u.lair && solto(u) && (isMon(u.k) || isPred(u.k))) { const v = vilNear(u.x, u.y, VILA_R); if (v) { const x = u.x + (u.x - v.x || 1) * 3, y = u.y + (u.y - v.y) * 3; u.moving = true; u.path = null; if (stepTo(u, Math.max(1, Math.min(W - 2, x)), Math.max(1, Math.min(SH - 2, y)), speedOf(u)) !== null) return; } }
  if (home) { if (dist(u.x, u.y, home[0], home[1]) > (u.den ? 7 : 9)) return go(u, find(i, u.k, j => dist(X(j), Y(j), home[0], home[1]) < 3, 2000), 'voltar', 5) || wander(u, 4); return wander(u, u.den ? 3 : 5); }
  if (u.noite) return wander(u, 5); // ficam na floresta
  if (kind(u.k).water) return wander(u, 7);
  if (u.k === K.DRAGON) { const v = nightness() > 0 && rnd() < .6 && someVil(); if (v) { const t = at(v.x, v.y); return go(u, find(i, 15, j => j === t, N), 'voar', 25); } return wander(u, 12); }
  if (nightness() === 0 && u.k !== K.DRAGON && !isTree(obj[i]) && rnd() < .5 && go(u, find(i, u.k, j => isTree(obj[j]) && !fire[j], 2500), 'voltar', 20)) return; // de dia, volta para a mata
  if (nightness() > 0 && rnd() < (u.k === K.SLIME ? .2 : .5)) { const v = vilNear(u.x, u.y, 40); if (v && go(u, find(i, u.k, j => Math.abs(dist(X(j), Y(j), v.x, v.y) - VILA_R - 2) < 2, 5000), 'rondar', 20)) return; }
  wander(u, 6);
}
function hazards() {
  for (const h of haz) {
    h.t--;
    if (h.k === 't' && h.own) { // tornado de habilidade: só atinge inimigos e não destrói o mapa
      const o = byId.get(h.own); if (!o || o.hp <= 0) { h.t = 0; continue; }
      let f = null, bd = 9; for (const u of units) if (u.hp > 0 && hostile(o, u)) { const d = Math.hypot(u.x - h.x, u.y - h.y); if (d < bd) { bd = d; f = u; } }
      if (f && bd > .3) { h.vx += (f.x - h.x) / bd * .025; h.vy += (f.y - h.y) / bd * .025; const s = Math.hypot(h.vx, h.vy); if (s > .12) { h.vx *= .12 / s; h.vy *= .12 / s; } }
      h.x += h.vx; h.y += h.vy; if (!inside(h.x, h.y)) { h.t = 0; continue; }
      if (h.t % 3 === 0) puff(h.x, h.y - .3, '#c9d6e6', 2, 1.5);
      if (h.t % 6 === 0 && FIS('destroi')) arrasa(h.x, h.y, 1, .1, .5);
      for (const u of units) { const dx = h.x - u.x, dy = h.y - u.y, d = Math.hypot(dx, dy); if (d > 2.2 || u.hp <= 0 || !hostile(o, u)) continue;
        const a = u.x + dx * .08 - dy * .18, b = u.y + dy * .08 + dx * .18; if (inside(a, b) && walk(at(a, b), u.k)) { u.x = a; u.y = b; u.path = null; }
        if (h.t % 16 === 0) { conflict(o, u); hurt(u, h.dmg); if (u.hp <= 0) kill(o, u); } } }
    else if (h.k === 't') { h.x += h.vx; h.y += h.vy; h.vx += (rnd() - .5) * .03; h.vy += (rnd() - .5) * .03; h.vx = Math.max(-.16, Math.min(.16, h.vx)); h.vy = Math.max(-.12, Math.min(.12, h.vy)); if (!inside(h.x, h.y) || h.y >= SH) { h.t = 0; continue; }
      if (h.t % 4 === 0 && FIS('destroi')) arrasa(h.x, h.y, h.god ? 3 : 1, .14, .45);
      else if (h.t % 4 === 0) disc(h.x | 0, h.y | 0, h.god ? 3 : 1, i => { if (obj[i] === OB.HOUSE && rnd() < .12) obj[i] = OB.RUIN; else if (obj[i] < OB.HOUSE && rnd() < .4) obj[i] = 0; }); for (const u of units) if (Math.hypot(u.x - h.x, u.y - h.y) < (h.god ? 3.5 : 1.8)) { u.hp -= h.god ? 2 : .35; const a = u.x + (rnd() - .5) * .6, b = u.y + (rnd() - .5) * .6; if (inside(a, b)) { u.x = a; u.y = b; } u.path = null; } }
    else if (h.k === 'p') { if (h.t % (h.god ? 35 : 70) === 0 && units.filter(u => u.k === K.DEMON).length < (h.god ? 16 : 7)) { const i = at(h.x, h.y); spawn(K.DEMON, X(i), Y(i)); } }
    else if (h.k === 's') { if (h.t % 14 === 0) { const x = h.x + (rnd() - .5) * 14 | 0, y = h.y + (rnd() - .5) * 14 | 0; if (inside(x, y)) POWERS.bolt(x, y); } }
    else if (h.k === 'v') { if (h.god && h.t % 20 === 0) smite(h.x + .5, h.y + .5, 7, 9); if (h.t % 5 === 0) { const x = h.x + (rnd() - .5) * 11 | 0, y = h.y + (rnd() - .5) * 11 | 0; if (inside(x, y)) { ignite(at(x, y), 30); puff(x + .5, y + .3, '#ff8a2b', 3, 1.5); } puff(h.x + .5, h.y, '#5a5068', 2, 2.5); } }
  }
  haz = haz.filter(h => h.t > 0);
}
// ---- criação do mundo ----
const SEDE_SEP = 36; // as muralhas das cidades centrais chegam a 16 de raio
function goodSpot(R, far) {
  if (far) for (let n = 0; n < 200; n++) { // um reino nunca nasce dentro do outro (nem no centro, reservado aos humanos)
    const i = randomSpot(R.home.slice(0, 1)); if (i < 0) break; const x = X(i), y = Y(i);
    if (vilNear(x, y, SEDE_SEP) || lairNear(x, y, 14) || (R !== RACES[0] && !G.saga && dist(x, y, W / 2, SH / 2) < SEDE_SEP)) continue;
    let open = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (inside(x + a, y + b) && walk(at(x + a, y + b), 0)) open++; if (open > 60) return i;
  }
  let best = -1, bs = -1;
  for (let n = 0; n < 60; n++) { const i = randomSpot(R.home.slice(0, 1)), j = i < 0 ? randomSpot([5, 4, 6, 7]) : i; if (j < 0) continue; const v = vilNear(X(j), Y(j), 60), d = v ? dist(X(j), Y(j), v.x, v.y) : 60; let open = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (inside(X(j) + a, Y(j) + b) && walk(at(X(j) + a, Y(j) + b), 0)) open++; const sc = (far ? Math.min(d, 55) : 40 - Math.min(d, 40)) + open; if (sc > bs && d > 13 && !lairNear(X(j), Y(j), n < 45 ? 19 : 14)) { bs = sc; best = j; } }
  return best;
}
function band(r, i, n = 9) { obj[i] = 0; const v = found(spawn(r, X(i), Y(i))); for (let a = 1; a < n; a++) spawn(r, X(i), Y(i), { v: v.id }); return v; }
function survivors(r) { const i = goodSpot(RACES[r], true); if (i < 0) return; G.gone[r] = 0; event(`Sobreviventes ${['humanos', 'elfos', 'anões', 'orcs'][r]} chegam de além-mar`, RACES[r].col); band(r, i, 10); for (let o = 0; o < 4; o++) if (atWar(r, o)) setWar(r, o, false); index(); }
function freeCity() { const i = goodSpot(LIVRE, false); if (i < 0) return; obj[i] = 0; const v = found(spawn(0, X(i), Y(i)), FREE); v.food = 40; v.wood = 30; for (const r of [0, 1, 1, 2, 2, 3, 3]) spawn(r, X(i), Y(i), { v: v.id }); }
function populate() {
  RACES.forEach((R, r) => { for (let g = 0; g < 2; g++) { const i = goodSpot(R, true); if (i >= 0) band(r, i); } }); freeCity();
  G.home = { 0: 1, 1: 1, 2: 1, 3: 1, wild: 1 }; for (let k = 4; k < 11; k++) for (let g = 0; g < (k === 4 ? 5 : 2); g++) herd(k, isPred(k) ? 2 : 4);
}
const society = () => ({ torre: null, torreTentou: 0, cria: [], predios: [], vest: {}, semCria: 0, foraOk: 0, marcos: [], restos: [], colhidas: {}, apod: 0, coveiroId: 0, coveiros: [], coveiroT: [], mer: null, camps: [], rel: { '0-3': -24, '1-3': -24, '2-3': -24 }, ally: {}, realms: [0, 1, 2, 3].map(() => ({ lvl: 0, king: 0, cap: 0 })), popN: [18, 18, 18, 18], gone: {}, home: {}, trades: 0, mixed: 0, dens: [], lairs: [], cool: {}, mis: null, evil: null, purge: null, modo: 'coop', round: null, saga: null, central: null, sedeSep: 0, dark: null, champs: null, events: true, nextEv: 9, ev: null, diff: 1, nextMyth: 0, myHouses: {}, rooms: {}, folds: {}, corpos: [], main: {}, side: {}, trono: {}, fichas: {}, tomadas: [] });
function newWorld(seed, shape, peopled = true, events = true) {
  generate(seed, shape); Object.assign(G, society(), { events }); delete G.ralo; matoBarrado.fill(0); units = []; vils = new Map(); fx = []; bigFx = []; haz = []; PL.clear(); burning.clear(); terrDirty = true;
  if (shape === 'saga') { G.saga = { ch: 0 }; paintSaga(); peopled = true; }
  if (shape === 'principal') paintSuper();
  G.roads = {}; makeBiomes();
  G.nextEvil = 1e9; if (peopled) { G.events = false; if (G.saga) sagaPopulate(); else populate(); for (let n = 0; n < 720; n++) tick(); if (G.saga) sagaRepoe(); G.events = events; fx = []; bigFx = []; }
  makeDens(); fillLairs(); makeMaps(); index(); G.repaint = null;
  if (peopled) developAll();
  fillOres(); index(); centralTick(true); if (typeof foraDasVilas === 'function') foraDasVilas(); ralearMata(); G.nextEvil = 0; if (G.saga) awaken(...SAGA.castle); else awaken();
}
// menos árvores (pedido do DAS): cerca de 20% no total, mais perto de vilas e construções.
// As casas sorteadas ficam sem árvore também depois (senão a mata volta em minutos). As árvores saem uma vez por mundo.
const matoBarrado = new Uint8Array(W * SH);
function ralearMata() {
  const perto = new Uint8Array(W * SH), marca = (x, y, r) => disc(x, y, r, i => { if (i < W * SH) perto[i] = 1; });
  for (const v of vils.values()) marca(v.x | 0, v.y | 0, 12);
  for (let i = 0; i < W * SH; i++) if (obj[i] >= OB.HOUSE && obj[i] <= OB.WALL || isBuilding(obj[i])) marca(X(i), Y(i), 5);
  for (let i = 0; i < W * SH; i++) matoBarrado[i] = h2(X(i), Y(i), 977) < (perto[i] ? .42 : .21) ? 1 : 0;
  if (G.ralo) return; G.ralo = 1;
  for (let i = 0; i < W * SH; i++) if (matoBarrado[i] && isTree(obj[i])) { obj[i] = 0; od[i] = 0; }
  terrDirty = true;
}
// ---- salvar ----
const pack = a => { let s = '', c = 1; for (let i = 1; i <= a.length; i++) if (a[i] === a[i - 1] && i < a.length) c++; else { s += a[i - 1].toString(36) + (c > 1 ? ':' + c.toString(36) : '') + ','; c = 1; } return s; };
const unpack = (s, a) => { let i = 0; for (const p of s.split(',')) if (p) { const [v, c] = p.split(':'), n = c ? parseInt(c, 36) : 1; a.fill(parseInt(v, 36), i, i + n); i += n; } if (i !== a.length) throw Error('save'); };
function dump() {
  const fora = [...PL.values()].filter(p => p.peer && p.key), fichas = { ...G.fichas }, corpos = new Set(fora.map(p => p.uid)), ids = new Set(fora.map(p => p.id)); for (const p of fora) fichas[p.key] = fichaDe(p);
  return { v: 4, W, H, G: { ...G, repaint: null, shake: 0, fichas, corpos: (G.corpos || []).filter(c => !ids.has(c.pid)) }, ter: pack(ter), obj: pack(obj), od: pack(od), own: pack(own), haz, pl: [...PL.values()].filter(p => !p.peer).map(p => ({ ...p, q: [], x: 0, y: 0, hold: 0 })), vils: [...vils.values()], units: units.filter(u => !corpos.has(u.id)).map(u => ({ ...u, x: +u.x.toFixed(2), y: +u.y.toFixed(2), age: +u.age.toFixed(2), hp: +u.hp.toFixed(1), hun: Math.round(u.hun), path: null, act: '', foe: 0, flee: 0 })) }; }
// salvos antigos têm 160 colunas: copiam para a grade nova (as colunas a mais ficam como abismo)
const load = (s, a, OW, rows) => { const old = new a.constructor(OW * rows); unpack(s, old); a.fill(0); for (let y = 0; y < rows; y++) for (let x = 0; x < OW && x < W; x++) a[y * W + x] = old[y * OW + x]; };
function restore(d) {
  if (!d || ![1, 2, 3, 4].includes(d.v)) return false;
  const OW = d.v === 4 ? d.W : 160;
  for (const [s, a] of [[d.ter, ter], [d.obj, obj], [d.od, od], [d.own, own]]) load(s, a, OW, d.H || (d.v >= 3 ? MY : SH)); fire.fill(0); delete G.mapas; G.marcos = []; delete G.replanta; delete G.ralo; delete G.lava; delete G.lavaBase; delete G.cic; delete G.vulcoes; delete G.brechaT; burning.clear(); Object.assign(G, society(), d.G); units = d.units; vils = new Map(d.vils.map(v => [v.id, v])); fx = []; bigFx = []; haz = d.haz || []; PL.clear(); for (const p of d.pl || []) PL.set(p.id, p); terrDirty = true;
  if (d.v === 1) { // mundo do primeiro rascunho: completa o que não existia
    G.home = { 0: 1, 1: 1, 2: 1, 3: 1, wild: 1 }; G.nextEv = year() + 5; const lv = eraOf(); G.realms.forEach(q => q.lvl = lv);
    for (const u of units) if (u.k < 4) { Object.assign(u, { st: rollStats(u.k), trait: pick(Object.keys(TRAITS)), lvl: 1, xp: 0, pts: 0, mate: 0, mix: -1 }); u.hp = maxHp(u); } else u.n = kind(u.k).sg;
    for (const v of vils.values()) { v.gold = 5; v.trade = G.t + rnd() * 800; v.block = v.block || []; }
  }
  for (const u of units) if (u.pl && !PL.has(u.pl)) { u.pl = 0; if (u.hero) u.hp = 0; } units = units.filter(u => u.hp > 0); index(); census();
  if (d.v < 3) { // mundo anterior: troca as masmorras de superfície e cria o subterrâneo e os biomas
    for (let i = 0; i < W * SH; i++) if (obj[i] >= OB.WALL && obj[i] <= OB.FLOOR) obj[i] = 0; units = units.filter(u => !u.den);
    makeBiomes(); makeDens(); fillLairs();
  }
  if (!G.mapas) makeMaps(); else { if (!(G.mapas.v >= 2)) mapasV2(G.mapas); if (G.mapas.v < 3) { montaMapa(1, G.mapas); G.mapas.v = 3; } if (G.mapas.v < 4) { montaMapa(0, G.mapas); ruinaPorta(G.mapas.porta[0]); G.mapas.v = 4; } if (G.mapas.v < 5) { montaMapa(2, G.mapas); G.mapas.v = 5; } if (!G.mapas.rios) riosEPontes(); else if (G.mapas.pontes !== 2) consertaPontes(); if (!G.mapas.sai[8]) montaMapa(8, G.mapas); } if (G.mapas.cogus !== 3) enfeitaBruxa(); if (!oreCount()[0]) fillOres(); index(); if (!d.G.roads) { G.roads = {}; developAll(); } ralearMata(); return true;
}
