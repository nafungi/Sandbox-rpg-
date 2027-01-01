// Missões do mundo (em conjunto), chefes e catástrofes. Números aqui.
const WBOSS = {
  [K.GOLEM]: { n: 'Colosso de Pedra', hp: 5200, atk: 30, col: '#c9cedb' },
  [K.SKEL]: { n: 'Rei Lich', hp: 2800, atk: 18, col: '#8df0d0' },
  [K.DEMON]: { n: 'Senhor das Chamas', hp: 3600, atk: 24, col: '#ff6a2b' },
  [K.SPIDER]: { n: 'Rainha das Aranhas', hp: 2600, atk: 18, col: '#b7a0ff' },
  [K.OGRE]: { n: 'Devorador', hp: 4400, atk: 32, col: '#e8404f' }
};
const BOSS_YEARS = 40, BOSS_XP = 500, BOSS_GOLD = 200, BOSS_EVERY = 200; // um chefe aleatório a cada 200 anos
const heroes = () => [...PL.values()].map(p => ({ p, u: p.uid && byId.get(p.uid) })).filter(h => h.u && h.u.hp > 0);
function gainSolo(u, n) { u.sharing = 1; gain(u, n); u.sharing = 0; }
const worldBoss = () => units.find(u => u.wb && !u.evil && u.hp > 0);
function summonBoss(x, y, tipo) {
  if (worldBoss() && tipo === undefined) return;
  if (x === undefined) { const i = nearVil(20); if (i < 0) return; x = X(i); y = Y(i); }
  x = Math.max(1, Math.min(W - 2, x)); y = Math.max(1, Math.min(SH - 2, y));
  if (!walk(at(x, y), 0)) { let best = -1, bd = 1e9; for (let i = 0; i < W * SH; i++) { const d = (X(i) - x) ** 2 + (Y(i) - y) ** 2; if (d < bd && walk(i, 0)) { bd = d; best = i; } } if (best < 0) return; x = X(best); y = Y(best); }
  const k = tipo ?? +pick(Object.keys(WBOSS).filter(q => !WBOSS[q].evil)), B = WBOSS[k], u = spawn(k, x, y, { wb: 1, n: B.n, born: year(), hit_: {} }); u.hp = B.hp;
  event(`CHEFE: ${B.n} despertou. Unam-se!`, B.col); G.shake = 20; big({ k: 'b', x: u.x, y: u.y, t: 9, s: rnd() * 1e6 | 0 });
  G.mis = { k: 'chefe', t: `Derrotem ${B.n}`, c: 0, m: 1, end: year() + BOSS_YEARS, pay: 0 };
}
function bossDown(b) {
  if (b.evil) return evilDown(b);
  if (b.fled) return;
  const all = heroes(), near0 = all.filter(h => b.hit_?.[h.p.id] || dist(h.u.x, h.u.y, b.x, b.y) < 20), grpKeys = new Set(near0.map(h => h.u.party).filter(Boolean)), near_ = all.filter(h => near0.includes(h) || h.u.party && grpKeys.has(h.u.party) && dist(h.u.x, h.u.y, b.x, b.y) < 16); // o grupo perto do chefe (16 casas) também recebe
  say(`${b.n} foi derrotado!`, '#ffe98a'); event(`${b.n} caiu!`, '#ffe98a');
  for (const { p, u } of near_) { p.gold += BOSS_GOLD; gainSolo(u, BOSS_XP * 1.2 / near_.length + u.lvl * 10 + xpNeed(u.lvl) * .3); tell(p, `${b.n} caiu! +${BOSS_GOLD} de ouro e XP dividido entre ${near_.length}`); }
  const luta = near_.filter(h => b.hit_?.[h.p.id] || lutou(b, h.p.id));
  for (const h of luta.length ? luta : near_.length ? [pick(near_)] : []) { const w = pick(MYTHS); if (gainGear(h.p, h.u, 'w', w)) tell(h.p, `O chefe deixou: ${WEAPONS[w].n}`); else h.p.gold += 300; }
  for (const v of vils.values()) v.gold += 30;
  if (G.mis && G.mis.k === 'chefe') { G.mis = null; G.nextMis = year() + 6; }
}
function bossTick() {
  const u = worldBoss(); if (!u) return;
  u.hun = 0;
  if (year() - u.born >= BOSS_YEARS) { u.fled = 1; u.hp = 0; event(`${u.n} voltou para as sombras`, '#c9bfd6'); G.mis = null; return; }
  if (G.t % 160 || !near(u, 9, w => w.k < 4)) return;
  const B = WBOSS[u.k], around = r => units.filter(w => w.k < 4 && dist(w.x, w.y, u.x, u.y) < r), dmg = (r, d) => { for (const w of around(r)) { hurt(w, d * forcaNv(u) * (w.pl ? .5 : 1)); if (w.hp <= 0) kill(u, w); } };
  vfx('ring', u.x, u.y, B.col, { r: 5, t: 36 }); G.shake = 10;
  if (u.k === K.SKEL || u.k === K.SPIDER) { if (units.filter(w => w.k === u.k).length < 9) for (let n = 0; n < 3; n++) spawn(u.k, u.x | 0, u.y | 0); if (u.k === K.SPIDER) for (const w of around(5)) w.sick = 200; }
  else if (u.k === K.DEMON) { disc(u.x | 0, u.y | 0, 4, i => { if (rnd() < .3) ignite(i, 20); }); dmg(5, 10); }
  else { if (u.k === K.GOLEM) disc(u.x | 0, u.y | 0, 4, i => { if (obj[i] === OB.HOUSE && rnd() < .25) obj[i] = OB.RUIN; }); dmg(4.5, 16); }
}
// ---- missões do mundo: todos os heróis contribuem e dividem o prêmio ----
function misAdd(k, n = 1) { const m = G.mis; if (!m || m.k !== k) return; m.c += n; if (m.c >= m.m) misEnd(true); }
function misEnd(ok) {
  const m = G.mis; G.mis = null; G.nextMis = year() + 6 + (rnd() * 6 | 0); if (!m) return;
  if (!ok) return event(`Missão fracassada: ${m.t}`, '#c9bfd6');
  event(`Missão cumprida: ${m.t}`, '#8fd14f'); for (const v of vils.values()) v.food += 8;
  const all = heroes(); for (const { p, u } of all) { p.gold += m.pay; p.done = (p.done || 0) + 1; gainSolo(u, (120 + u.lvl * 20) * 1.2 / Math.sqrt(all.length)); tell(p, `Missão em conjunto cumprida! +${m.pay} de ouro e XP`); }
}
function newMission() {
  if (!vils.size) return; const n = heroes().length, list = ['monstro', 'horda']; if (n) list.push('madeira', 'comida', 'pedra');
  const k = pick(list), end = year() + 25;
  if (k === 'horda') return horde(pick([K.SKEL, K.SLIME, K.BLACKWOLF]), 6 + n * 2);
  const m = k === 'monstro' ? 5 + n * 3 : k === 'pedra' ? 10 + n * 6 : 20 + n * 10;
  G.mis = { k, t: k === 'monstro' ? `Derrotem ${m} monstros` : `Juntem ${m} de ${k}`, c: 0, m, end, pay: 80 };
  event(`Nova missão: ${G.mis.t}`, '#ffe98a');
}
function horde(k, n) {
  if (!vils.size) return; const v = someVil(), i = nearVil(14); if (i < 0) return;
  for (let a = 0; a < n; a++) spawn(k, X(i), Y(i), { horda: 1 });
  if (!G.mis) G.mis = { k: 'horda', t: `Defendam ${v.n} da horda de ${kind(k).pl}`, c: 0, m: n, end: year() + 20, pay: 100, at: [X(i) + .5, Y(i) + .5] };
  event(`Uma horda de ${kind(k).pl} ataca ${v.n}!`, '#ff6f91');
}
// ---- catástrofes ----
const CATS = [
  ['Chuva de meteoros', (x, y) => { for (let n = 0; n < 7; n++) big({ k: 'm', x: x + (rnd() - .5) * 24 | 0, y: y + (rnd() - .5) * 18 | 0, t: 26 + n * 9, m: 26 + n * 9 }); }],
  ['Grande terremoto', (x, y) => { POWERS.quake(x, y, 7); POWERS.quake(x + 8, y + 4, 5); }],
  ['Erupção vulcânica', (x, y) => POWERS.volcano(x, y)],
  ['Fúria de tornados', (x, y) => { for (let n = 0; n < 3; n++) POWERS.tornado(x + n * 6 - 6, y); }],
  ['Nevasca mortal', (x, y) => { for (const u of units) if (dist(u.x, u.y, x, y) < 30 && !u.wb) { u.frozen = G.t + 160; u.hp -= 4; } disc(x, y, 14, i => { fire[i] = 0; if (obj[i] === OB.FARM) od[i] = 0; if (obj[i] === OB.BUSH) od[i] = 0; }); }],
  ['Peste negra', (x, y) => { plague(x, y, 8); const v = someVil(); if (v) plague(v.x, v.y, 6); }],
  ['Grande incêndio', (x, y) => { for (let n = 0; n < 4; n++) POWERS.burn(x + (rnd() - .5) * 16 | 0, y + (rnd() - .5) * 12 | 0, 4); }],
  ['Lua de sangue', () => { horde(K.SKEL, 8); horde(K.BLACKWOLF, 6); }]
];
function catastrophe(x, y) {
  if (x === undefined) { const i = nearVil(8); if (i < 0) return; x = X(i); y = Y(i); }
  const [n, f] = pick(CATS); G.cataT = G.t; event(`CATÁSTROFE: ${n}!`, '#ff4a5e'); G.shake = 16; f(x, y);
}
function evYear() {
  if (!G.events || !vils.size) return; const y = year();
  G.nextCat = G.nextCat || y + 14; G.nextBoss = G.nextBoss || y + BOSS_EVERY; G.nextMis = G.nextMis || y + 3;
  if (G.mis && y >= G.mis.end) misEnd(false);
  if (G.modo === 'cata' || G.modo === 'deus' || G.modo === 'ondas') return;
  if (y >= G.nextCat) { G.nextCat = y + 18 + (rnd() * 14 | 0); catastrophe(); }
  else if (y >= G.nextBoss) { G.nextBoss = y + BOSS_EVERY; summonBoss(); }
  else if (!G.mis && y >= G.nextMis && (G.modo === 'coop' || G.modo === 'inf')) newMission();
}
// a vida do rei só aparece para o herói que está perto
const pertoDe = u => { const m = typeof mode !== 'undefined' && mode === 'aventura' && meUnit(); return !!m && Math.hypot(m.x - u.x, m.y - u.y) < 10; };
const misText = () => [roundText(), sagaText(), missionText()].filter(Boolean).join(' | ');
const missionText = () => { if (G.dark) { const v = villain(); return v ? `Rei do Mal: vida ${Math.max(1, Math.round(v.hp / maxHp(v) * 100))}%, ${Math.floor(G.dark.pts)} pontos, ${takenCount()} vilas conquistadas, ${G.dark.pc || 0}% do mapa, domínio nível ${domLevel()}, tropa ${callCount()} de ${callMax()}` : 'O Rei do Mal caiu. Vitória dos heróis!'; } const m = G.mis, b = worldBoss(), v = villain(), pct = u => Math.max(1, Math.round(u.hp / maxHp(u) * 100)); if (b) return `Missão: derrotem ${WBOSS[b.k].n}` + (b.k !== K.GHOST || pertoDe(b) ? ` (vida ${pct(b)}%)` : ''); if (m && m.k !== 'chefe') return `Missão: ${m.t} (${Math.min(Math.floor(m.c), m.m)}/${m.m}), ${Math.max(0, m.end - year())} anos`; return v && !sagaText() && pertoDe(v) ? `Reino do Mal: derrotem ${v.n.split(',')[0]} (vida ${pct(v)}%)` : ''; };
EVENTS.push(
  [2, 5, () => { event('Um mercador errante passa: ouro para os heróis', '#f2c53d'); for (const { p } of heroes()) { p.gold += 40; tell(p, 'O mercador deixou 40 de ouro'); } for (const v of vils.values()) v.gold += 5; }],
  [1.5, 5, () => { event('Chuva de estrelas: os heróis se inspiram', '#b7f0ff'); for (const { u } of heroes()) gainSolo(u, 30 + u.lvl * 8); }]
);
// ---- modos do multiplayer: [nome, anos da rodada (0 = sem fim), uma vida só] ----
const MODES = { coop: ['Missões em conjunto', 0], civ: ['Civilização mais forte', 60], cata: ['Sobreviva à catástrofe', 30, 1], deus: ['Sobreviva a Deus', 20, 1], inf: ['Magias e armas infinitas', 0], ondas: ['Ondas de monstros', 0, 1], mal: ['Contra o Reino do Mal', 0, 1] };
const WAVES = 10, WAVE_MOBS = [K.SLIME, K.SKEL, K.BLACKWOLF, K.SPIDER, K.GHOST, K.OGRE, K.DEMON];
function wave(R) {
  const alive = heroes(); if (!alive.length) return; R.wave = (R.wave || 0) + 1; const n = 3 + R.wave + alive.length * 2;
  for (let a = 0; a < n; a++) { const u = pick(alive).u, k = WAVE_MOBS[rnd() * Math.min(WAVE_MOBS.length, 1 + (R.wave >> 1) + 1) | 0];
    for (let t = 0; t < 40; t++) { const g = rnd() * 6.3, x = u.x + Math.cos(g) * (8 + rnd() * 5) | 0, y = u.y + Math.sin(g) * (8 + rnd() * 5) | 0; if (inside(x, y) && walk(at(x, y), k)) { spawn(k, x, y, { wave: 1 }); break; } } }
  event(`Onda ${R.wave} de ${WAVES}: ${n} monstros`, '#ff6f91');
  if (R.wave === WAVES) summonBoss(alive[0].u.x + 10 | 0, alive[0].u.y | 0);
}
function civScore() { const s = [0, 0, 0, 0]; for (const u of units) if (u.k < 4) s[u.k]++; for (const v of vils.values()) if (v.r < 4) s[v.r] += v.houses * 3 + v.arms * 5 + Math.floor(v.gold / 10); return s; }
function outOfRound(p) { if (G.round && MODES[G.modo][2]) { p.out = 1; tell(p, 'Você caiu e fica de fora até a rodada acabar'); } }
function roundEnd(won) {
  const m = G.modo, list = [...PL.values()];
  let text = won ? `Sobreviveram: ${heroes().map(h => h.p.name).join(', ')}` : m === 'deus' ? 'Deus venceu: ninguém sobreviveu' : 'Ninguém sobreviveu';
  if (m === 'civ') { const s = civScore(), r = s.indexOf(Math.max(...s)), who = list.filter(p => p.race === r).map(p => p.name); text = `${RACES[r].n} são a civilização mais forte${who.length ? `. Vitória de ${who.join(', ')}` : ''}`; }
  event(`Fim da rodada. ${text}`, '#ffe98a'); if (won && m !== 'civ') for (const { p, u } of heroes()) { p.gold += 300; gainSolo(u, 400 + u.lvl * 20); }
  for (const p of list) p.out = 0; G.round = null; G.modo = 'coop';
}
function modeTick() {
  const m = G.modo, M = MODES[m]; if (!M) return;
  if (m === 'inf') for (const { p, u } of heroes()) { p.cd2 = 0; u.ccd = [0, 0, 0]; u.cds = {}; u.mp = maxMp(u); p.gold = Math.max(p.gold, 9999); if (!p.inf) { p.inf = 1; for (const w of MYTHS) gainGear(p, u, 'w', w, true); tell(p, 'Magias sem recarga, mana e ouro sem fim, armas míticas na mochila'); } }
  if (G.t % 20 || !M[1] && m !== 'ondas' && m !== 'mal') return;
  if (!G.round) { if (heroes().length) { G.round = { end: year() + (M[1] || 999), next: year() + 2 }; event(`Começa a rodada: ${M[0]}`, '#ffe98a'); } return; }
  const R = G.round, alive = heroes();
  if (M[2] && !alive.length && [...PL.values()].every(p => p.out)) return roundEnd(false);
  if (m === 'mal') { if (!G.evil) awaken(); if (!vils.size) roundEnd(false); return; }
  if (m === 'ondas') {
    if (units.some(u => u.wave && u.hp > 0) || worldBoss()) { R.next = year() + 1; return; }
    if (R.wave >= WAVES) return roundEnd(true);
    if (year() >= R.next) wave(R);
    return;
  }
  if (year() >= R.end) return roundEnd(!M[2] || alive.length > 0);
  if (year() >= R.next && alive.length) {
    const u = pick(alive).u, x = u.x | 0, y = u.y | 0;
    if (m === 'cata') { R.next = year() + 4; catastrophe(x + (rnd() < .5 ? -9 : 9), y); }
    else if (m === 'deus' && !net.godPeer && !net.opts?.god) { R.next = year() + 2; const id = pick(['bolt', 'bolt', 'meteor', 'tornado', 'quake', 'burn', 'plague', 'volcano']); if (y < SH) { event('Deus volta os olhos para os heróis', '#ff4a5e'); divine(id, Math.max(0, x + (rnd() * 10 - 5 | 0)), Math.max(0, y + (rnd() * 8 - 4 | 0)), 2); } }
    else R.next = year() + 1;
  }
}
const roundText = () => { const M = MODES[G.modo], R = G.round; if (!M || G.modo === 'coop') return ''; if (!R) return M[0]; if (G.modo === 'ondas') return `Ondas: ${R.wave || 0} de ${WAVES}`; if (G.modo === 'mal') return M[0]; const left = `${Math.max(0, R.end - year())} anos`; return G.modo === 'civ' ? `${civScore().map((s, r) => `${RACES[r].n} ${s}`).join(' · ')} (${left})` : `${M[0]}: faltam ${left}`; };
// ---- Reino do Mal: o vilão supremo corrompe o mapa e destrói tudo até cair ----
WBOSS[K.GHOST] = { n: 'Malakar, o Senhor do Mal', hp: 7000, atk: 28, col: '#c04dff', evil: 1 };
const EVIL_MINIONS = 20, TAINT = 254, CASTLE = 6;
// multiplayer: vida do rei e da guarda, e exército por vila, sobem com o número de jogadores (solo = 1x)
// vida do Rei do Mal e da guarda só sobe com mais jogadores quando o rei é a IA
// o rei da IA começa com 35% da força e chega ao máximo com 50% de domínio (depois da 1ª derrota volta inteiro)
const forcaDom = () => G.dark || G.reiVencido ? 1 : .35 + .65 * Math.min(1, (G.evil && G.evil.pc || 0) / 50);
const vidaRei = () => G.dark ? 1 : jogFator(); // a vida do Rei só muda com a quantidade de jogadores
const vidaJog = () => vidaRei() * forcaDom(); // guarda do rei
const jogFator = () => { const n = net.room ? [...PL.values()].filter(p => p.peer).length + (net.godPeer ? 1 : 0) : 1; return 1 + .5 * Math.max(0, n - 1); }; // +50% por jogador além do primeiro
const villain = () => units.find(u => u.evil && u.hp > 0);
// a região da Floresta da Bruxa (mata em volta da passagem na superfície) nunca é corrompida
// círculo irregular de uns 6 de raio (a borda ondula entre 4,5 e 7,5)
const naBruxa = i => {
  const j = G.mapas && G.mapas.porta[1]; if (j === undefined) return false;
  const a = X(i) - X(j), b = Y(i) - Y(j); if (a > 8 || a < -8 || b > 8 || b < -8) return false;
  const t = Math.atan2(b, a); return Math.hypot(a, b) <= 6.2 + .9 * Math.sin(3 * t + j % 7) + .5 * Math.sin(5 * t + j % 11);
};
// a casinha fica quase escondida entre as árvores (os cogumelos do tamanho de árvore ficam; só os ultra gigantes saíram)
function enfeitaBruxa() {
  const M = G.mapas, j = M && M.porta[1]; if (j === undefined) return;
  const repor = M.cogus === 2; M.cogus = 3; limpaBruxa(); const cx_ = X(j), cy_ = Y(j); // a 1.181 tirou cogumelos demais
  const solto_ = i => !(typeof dentroDeVila === 'function' && dentroDeVila(i, 0)) && !fixture(obj[i]) && obj[i] !== OB.HOUSE && obj[i] !== OB.PORTAL && obj[i] !== OB.CAMP && obj[i] !== OB.STAIRS && ter[i] >= 3 && ter[i] !== TER.PEAK && ter[i] !== TER.HILL;
  const planta = i => { ter[i] = TER.WOODS; obj[i] = h2(X(i), Y(i), 61) < .6 ? OB.OAK : OB.PINE; od[i] = h2(X(i), Y(i), 62) * 250; };
  const cogu_ = i => obj[i] === OB.DECO && (od[i] === DC.COGU || od[i] === DC.COGU2);
  if (repor) disc(cx_, cy_, 10, i => { const r = h2(X(i), Y(i), 63); if (isTree(obj[i]) && !own[i] && dist(X(i), Y(i), cx_, cy_) >= 2.5 && r < .14) { obj[i] = OB.DECO; od[i] = r < .07 ? DC.COGU : DC.COGU2; } });
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
    if (!inside(cx_ + a, cy_ + b) || cy_ + b >= SH - 1 || !a && !b || !a && b === 1) continue; // a porta fica à vista
    const i = at(cx_ + a, cy_ + b); if (solto_(i) && !cogu_(i) && !own[i] && (Math.abs(a) > 1 || b) ) planta(i);
  }
  const d = M.porta[2]; // a entrada dos anões não fica tampada por árvores
  if (d !== undefined) for (let b = 0; b <= 3; b++) for (let a = -3; a <= 3; a++) if (inside(X(d) + a, Y(d) + b)) { const i = at(X(d) + a, Y(d) + b); if (isTree(obj[i])) obj[i] = 0; }
  // jogo salvo com a área quadrada antiga: as quinas voltam a ficar corrompidas
  if (G.evil) for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (inside(cx_ + a, cy_ + b) && !naBruxa(at(cx_ + a, cy_ + b)) && Math.hypot(a, b) > 6) corrupt(cx_ + a, cy_ + b, 0);
  terrDirty = true; redraw(cx_, cy_, 9);
}

// limpa o que já estava corrompido ali em jogos salvos
function limpaBruxa() {
  const j = G.mapas && G.mapas.porta[1]; if (j === undefined) return;
  disc(X(j), Y(j), 9, i => { if (naBruxa(i) && tainted(i)) { ter[i] = TER.WOODS; obj[i] = obj[i] === OB.DARKTREE ? OB.OAK : obj[i] === OB.RUIN ? OB.RUIN : 0; od[i] = rnd() * 250; terrDirty = true; redraw(X(i), Y(i), 1); } });
}
function corrupt(cx_, cy_, rad, forca) {
  if ((G.semCorr || G.reiVencido) && !forca) return; // desligada nos testes do Criador e depois da 1ª derrota do rei
  disc(cx_, cy_, rad, i => {
    const t = ter[i], o = obj[i]; if (i >= W * SH || t < 3 || t === TER.PEAK || t === TER.DARK || fixture(o) || ehVulcao(i) || abrigado(i) || orcServo(i) || naBruxa(i)) return;
    if (isTree(o)) (G.matas || (G.matas = [])).push(i); // lembra onde havia árvore, para a mata voltar
    ter[i] = TER.DARK; own[i] = 0; fire[i] = 0; od[i] = TAINT;
    obj[i] = isTree(o) ? OB.DARKTREE : o === OB.HOUSE || isBuilding(o) || o === OB.RUIN ? OB.RUIN : rnd() < .04 ? OB.BONES : rnd() < .015 ? OB.TOMB : 0;
  });
  terrDirty = true; redraw(cx_, cy_, rad + 1);
}
// território conquistado pelos monstros (o rei não sai do castelo)
function conquer(x, y) { const E = G.evil; corrupt(x, y, 1); if (E) E.r = Math.min(220, Math.max(E.r, dist(x, y, E.x, E.y) + 1)); }
function buildCastle(E) {
  corrupt(E.x, E.y, CASTLE + 3, 1); E.castle = 1;
  for (let b = -CASTLE; b <= CASTLE; b++) for (let a = -CASTLE; a <= CASTLE; a++) {
    const x = E.x + a, y = E.y + b, A = Math.abs(a), B = Math.abs(b); if (!inside(x, y) || y >= SH) continue;
    const i = at(x, y); if (ter[i] !== TER.DARK || fixture(obj[i])) continue;
    const wall = Math.max(A, B) === CASTLE, gate = Math.min(A, B) <= 1; // um portão em cada lado
    obj[i] = !wall || gate ? 0 : A === B ? OB.CRYSTAL : Math.min(A, B) === 2 ? OB.TORCH : OB.WALL;
  }
  redraw(E.x, E.y, CASTLE + 3);
}
// o castelo nasce na ponta do mapa mais longe dos reinos; prefere onde as tropas de pelo menos dois povos chegam a pé
function pontaDistante() {
  const C = G.central, reinos = [0, 1, 2, 3].map(r => vils.get(!r && C ? C.v : G.realms[r].cap)).filter(Boolean), alvo = reinos.length ? reinos : [...vils.values()];
  const lista = [];
  for (let y = 10; y <= SH - 11; y += 3) for (let x = 10; x <= W - 11; x += 3) {
    const i = at(x, y); if (ter[i] < 4 || ter[i] > 8 || !walk(i, K.GHOST) || vilNear(x, y, 20) || naBruxa(i)) continue;
    const longe = Math.min(999, ...alvo.map(v => dist(x, y, v.x, v.y))), canto = Math.hypot(Math.min(x, W - x), Math.min(y, SH - y));
    lista.push([longe - canto * .5, i]);
  }
  // um só alagamento por povo diz quais pontas ele alcança a pé; as alcançadas por dois ou mais passam na frente
  const chega = new Map();
  for (const v of alvo) { find(at(v.x | 0, v.y | 0), v.r < 4 ? v.r : 0, () => false, N); for (const [, i] of lista) if (mark[i] === stamp) chega.set(i, (chega.get(i) || 0) + 1); }
  lista.sort((a, b) => Math.min(2, chega.get(b[1]) || 0) - Math.min(2, chega.get(a[1]) || 0) || b[0] - a[0]);
  return lista.length ? lista[0][1] : -1;
}
function vizinhas(x, y) {
  const perto = () => [...vils.values()].filter(v => dist(v.x, v.y, x, y) < 50).length;
  for (let n = 0; n < 3 && perto() < 3; n++) {
    const i = find(at(x, y), 0, j => { const d = dist(X(j), Y(j), x, y); return d > 18 + n * 7 && d < 48 && buildable(j) && !own[j] && ter[j] >= 4 && ter[j] <= 7 && !vilNear(X(j), Y(j), 13); }, N);
    if (!i) return; const j = i[i.length - 1], r = (rnd() * 4) | 0, v = found(spawn(r, X(j), Y(j)), r); v.food = 40; v.wood = 30;
    for (let k = 0; k < 6; k++) spawn(r, X(j), Y(j), { v: v.id, age: ADULT + 4, st: rollStats(r), trait: pick(Object.keys(TRAITS)) });
  }
}
function awaken(x, y) {
  if (G.evil) return;
  if (G.nextEvil > 0 && G.nextEvil < 1e9) G.reiVencido = 1; // já foi derrotado (inclui jogos salvos): volta sem espalhar
  const sozinho = x === undefined; if (sozinho) { const i = pontaDistante(); if (i < 0) return; x = X(i); y = Y(i); }
  if (!walk(at(x, y), K.GHOST)) return;
  G.evil = { x, y, r: CASTLE + 3 }; buildCastle(G.evil); if (sozinho) vizinhas(x, y);
  const B = WBOSS[K.GHOST], u = spawn(K.GHOST, x, y, { wb: 1, evil: 1, n: G.saga ? SAGA.king : B.n, home: [x, y], hit_: {} }); u.hp = maxHp(u); u.jf = vidaRei();
  event(G.reiVencido ? `${u.n} voltou ao castelo. O domínio dele não avança mais` : `O REINO DO MAL desperta. ${u.n} quer corromper o mundo!`, B.col); G.shake = 30; big({ k: 'b', x: x + .5, y: y + .5, t: 9, s: rnd() * 1e6 | 0 });
}
function evilDown(b) {
  G.evil = null; G.purge = { x: X(at(b.x, b.y)), y: b.y | 0, n: 900 }; G.nextEvil = G.dark ? 1e9 : year() + 100; // com um jogador de rei, ele não renasce
  if (!G.dark) G.reiVencido = 1; // derrotado uma vez: a corrupção nunca mais avança
  event(`${b.n} caiu! O Reino do Mal desmorona`, '#ffe98a'); for (const u of units) if (u.mal) u.hp = 0;
  const all = heroes(); if (all.length && rnd() < .1) { const h = pick(all); bagOf(h.p).push({ t: 'w', i: ESPADA, n: 1 }); tell(h.p, 'O Rei do Mal deixou cair a espada dele! Está na sua mochila'); event(`A Espada de Malakar caiu nas mãos de ${h.u.n}`, '#c04dff'); }
  for (const { p, u } of all) { quest(u, 'reimal'); p.gold += 500; gainSolo(u, (900 + u.lvl * 40) * 1.2 / Math.sqrt(all.length)); tell(p, 'O mal foi vencido! +500 de ouro e muito XP'); }
  if (G.modo === 'mal') roundEnd(true);
}
const AVANCO = 19; // pedaços que o rei IA toma a cada avanço (DAS: 40% do mapa em ~1 h a 1x)
// maré do mal: sem ninguém deter o rei IA, o domínio chega a quase 100% em uns 3h45 a 1x. Matar o rei para tudo
const MARE_ANOS = 2060, MARE_PEDACOS = 48; // 20% mais lento (DAS)
function cercada(v) { // a corrupção já encostou em boa parte da muralha
  let n = 0;
  for (let k = 0; k < 24; k++) for (let r = 5; r < 28; r++) { const x = Math.round(v.x + Math.cos(k / 24 * Math.PI * 2) * r), y = Math.round(v.y + Math.sin(k / 24 * Math.PI * 2) * r); if (!inside(x, y) || y >= SH) break; if (muroEm(x, y, 0) || dist(x, y, v.x, v.y) < 9) continue; if (ter[at(x, y)] === TER.DARK) n++; break; }
  return n >= 6;
}
function mare(E) {
  if (G.reiVencido || G.semCorr || !units.some(u => u.evil)) return;
  if (E.ini === undefined) E.ini = year();
  const meta = Math.min(100, (year() - E.ini) / MARE_ANOS * 100);
  if ((E.pc || 0) >= meta) return;
  if (meta >= 40) for (const v of vils.values()) if (!v.serv && muroDe(v) && !(v.caiu > G.t) && cercada(v)) { // cerco derruba a muralha
    v.mhp = muroVida(v) - muroMax(v) / 4;
    if (v.mhp <= 0) { v.mhp = 0; v.caiu = G.t + 2400; event(`A muralha de ${v.n} caiu no cerco!`, '#ff6f91'); corrupt(v.x | 0, v.y | 0, 9); } // entra na vila pela brecha
  }
  let livre = 0; // casas de terra, para medir o atraso
  const beira = [], longe = [], escuro = i => i >= 0 && i < W * SH && ter[i] === TER.DARK;
  for (let i = 0; i < W * SH; i++) {
    if (ter[i] < 3 || ter[i] === TER.PEAK || fixture(obj[i])) continue;
    livre++; if (ter[i] === TER.DARK) continue;
    const perto = escuro(i - 1) || escuro(i + 1) || escuro(i - W) || escuro(i + W);
    if ((!perto && rnd() > .03) || ehVulcao(i) || abrigado(i) || orcServo(i) || naBruxa(i)) continue;
    (perto ? beira : longe).push(i);
  }
  const falta = Math.max(MARE_PEDACOS, Math.min(640, (meta - (E.pc || 0)) / 100 * livre / 4 | 0)); // quanto mais atrasado, mais avança
  for (let n = 0; n < falta && beira.length; n++) { const k = rnd() * beira.length | 0, i = beira[k]; beira[k] = beira[beira.length - 1]; beira.pop(); corrupt(X(i), Y(i), 0); }
  if (falta <= MARE_PEDACOS && beira.length) return;
  const d = i => dist(X(i), Y(i), E.x, E.y); // ilhas: atravessa o mar
  for (const i of longe.sort((a, b) => d(a) - d(b)).slice(0, 8)) corrupt(X(i), Y(i), 3);
}
// o rei sempre empurra a corrupção: a cada pouco toma um pedaço na beira da terra sombria
function spread(E) {
  for (let n = 0; n < 40; n++) {
    const a = rnd() * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a) * .6;
    for (let r = 2; r < 320; r++) {
      const x = Math.round(E.x + dx * r), y = Math.round(E.y + dy * r); if (!inside(x, y) || y >= SH) break;
      const i = at(x, y); if (ter[i] === TER.DARK || naBruxa(i)) continue;
      if (ter[i] < 3 || ter[i] === TER.PEAK || fixture(obj[i]) || abrigado(i)) break;
      corrupt(x, y, 2); E.r = Math.min(220, Math.max(E.r, dist(x, y, E.x, E.y) + 2)); return;
    }
  }
  // se o mar barrar, atravessa para a terra livre mais próxima do castelo
  let near_ = -1, nd = 1e9; for (let n = 0; n < 1500; n++) { const i = rnd() * W * SH | 0; if (ter[i] >= 3 && ter[i] !== TER.PEAK && ter[i] !== TER.DARK && !fixture(obj[i]) && !ehVulcao(i) && !abrigado(i) && !naBruxa(i)) { const q = dist(X(i), Y(i), E.x, E.y); if (q < nd) nd = q, near_ = i; } }
  if (near_ >= 0) corrupt(X(near_), Y(near_), 2);
}
// ---- a cada 1000 anos surge uma criatura mítica que guarda itens ----
const MYTH_BEASTS = [['Fênix Ancestral', 'DRAGON'], ['Grifo Dourado', 'DRAGON'], ['Behemoth', 'OGRE'], ['Lobo Celestial', 'BLACKWOLF'], ['Aranha das Eras', 'SPIDER']];
function mythTick() {
  if (G.t % 40) return; if (!G.nextMyth) G.nextMyth = (Math.floor(year() / 1000) + 1) * 1000;
  for (const u of units) if (u.myth && year() >= u.myth) { u.hp = 0; event(`${u.n} voltou a dormir`, '#c9bfd6'); }
  if (!G.events || year() < G.nextMyth) return;
  const H_ = heroes().filter(h => h.u.y < SH), c = H_.length ? pick(H_).u : pick([...vils.values()]); if (!c) return;
  for (let n = 0; n < 200; n++) {
    const x = (c.x | 0) + (rnd() * 25 - 12 | 0), y = (c.y | 0) + (rnd() * 17 - 8 | 0); if (!inside(x, y) || y >= SH || !walk(at(x, y), K.DRAGON) || ter[at(x, y)] < 3) continue;
    const [name, k] = pick(MYTH_BEASTS), u = spawn(K[k], x, y, { n: name, boss: 1 }); u.myth = year() + 40; G.nextMyth += 1000;
    event(`Uma criatura mítica surge: ${name}! Derrote-a para ganhar itens`, '#ffd23f'); G.shake = 20; return;
  }
}
// cada herói perto (ou quem matou) leva um item lendário diferente e ouro
function mythDown(b) {
  event(`${b.n} foi vencida!`, '#ffe98a');
  const team = heroes().filter(h => dist(h.u.x, h.u.y, b.x, b.y) < 20), pool = lootPool(900);
  for (const { p, u } of team) { const it = pool.splice(rnd() * pool.length | 0, 1)[0]; p.gold += 400; gainGear(p, u, ...it) || (p.gold += sellPrice({ t: it[0], i: it[1] })); tell(p, `${b.n}: você ganhou ${itemName({ t: it[0], i: it[1] })} e 400 de ouro`); }
  b.myth = 0;
}
// reinos contra o Rei do Mal: a primeira vila tomada declara guerra e manda 2 soldados; a 40% todos se unem (1 soldado por reino a cada 200 ticks); a 60% as vilas perto do domínio ganham 2 soldados cada a cada 1200 ticks
function soldados(v, n, extra) {
  const r = v.r < 4 ? v.r : 0;
  for (let k = 0; k < n; k++) {
    const i = find(at(v.x, v.y), r, j => walk(j, r) && !obj[j] && !fire[j], 200); if (!i) return;
    const j = i[i.length - 1], u = spawn(r, X(j), Y(j), { av: 1, soldado: 1, v: v.id, age: 20, trait: 'corajoso', gold: 30, loot: [], avl: 1, ...extra });
    setClass(u, u.clerigo ? 'clerigo' : pick(Object.keys(CLASSES))); u.job = u.cls === 'mago' ? 'mago' : ''; u.wp = CLASSES[u.cls].wp; u.ar = 0; u.hp = maxHp(u);
  }
}
// a 60%: as vilas livres mais perto do rei recebem tropas dos outros povos, postas na divisa entre o domínio e a vila
function reforco(v, E) {
  if (units.filter(u => u.reforco && u.hp > 0).length >= 80) return;
  const d = dist(v.x, v.y, E.x, E.y) || 1, k = Math.max(1, d - E.r);
  const bx = Math.min(W - 1, Math.max(0, Math.round(v.x + (E.x - v.x) / d * k))), by = Math.min(SH - 1, Math.max(0, Math.round(v.y + (E.y - v.y) / d * k)));
  const rr = v.r < 4 ? v.r : 0;
  for (let r = 0; r < 4; r++) {
    if (r === rr || units.filter(u => u.reforco === v.id && u.k === r && u.hp > 0).length >= 2) continue;
    const i = find(at(bx, by), r, j => walk(j, r) && !obj[j] && !fire[j], 200); if (!i) continue;
    const j = i[i.length - 1], u = spawn(r, X(j), Y(j), { av: 1, soldado: 1, reforco: v.id, age: 20, trait: "corajoso", gold: 30, loot: [], avl: 1 });
    u.posto = [bx, by];
    setClass(u, pick(Object.keys(CLASSES))); u.job = u.cls === "mago" ? "mago" : ""; u.wp = CLASSES[u.cls].wp; u.ar = 0; u.hp = maxHp(u);
  }
}
// vila ameaçada: tropas do mal a menos de 25 casas ou terra corrompida a menos de 20
const ameacada = v => units.some(u => u.mal && !u.totem && u.hp > 0 && u.y < SH && dist(u.x, u.y, v.x, v.y) < 25) || [12, 20].some(r => [0, 1, 2, 3, 4, 5, 6, 7].some(a => { const x = Math.round(v.x + Math.cos(a * Math.PI / 4) * r), y = Math.round(v.y + Math.sin(a * Math.PI / 4) * r); return inside(x, y) && y < SH && tainted(at(x, y)); }));
function defendeVilas() {
  let total = units.filter(u => u.guarnicao && u.hp > 0).length;
  for (const v of vils.values()) {
    if (v.serv || v.y >= SH || !ameacada(v)) continue;
    if (!(v.forte > G.t)) { if (!muroDe(v)) { delete v.mhp; event(`${v.n} fortifica as defesas contra o Rei do Mal`, '#8fd14f'); } }
    v.forte = G.t + 2400;
    const falta = (cidade(v) ? 6 : 4) - units.filter(u => u.guarnicao && u.v === v.id && u.hp > 0).length;
    if (falta > 0 && total < 80) { const n = Math.min(2, falta); soldados(v, n, { guarnicao: 1 }); total += n; }
    if (!units.some(u => u.clerigo && u.v === v.id && u.hp > 0) && total < 100) { soldados(v, 1, { guarnicao: 1, clerigo: 1 }); total++; }
  }
}
// equipes de socorro: quando o mal ataca uma vila ou cidade, outra manda um grupo (com clérigo e líder) até lá
const EQUIPE = 5, EQUIPES_MAX = 3, EQUIPE_DURA = 2400, EQUIPE_ALCANCE = 100;
const sobAtaque = v => !!(G.inv && G.inv.v === v.id) || units.filter(u => u.mal && !u.totem && u.hp > 0 && u.y < SH && dist(u.x, u.y, v.x, v.y) < 14).length >= 3 || units.some(u => u.evil && u.hp > 0 && dist(u.x, u.y, v.x, v.y) < 20);
// nível das equipes: 1 a cada 2% de domínio do rei (50% = nível 25), com os atributos de cada nível
function nivelaEquipe(u) {
  const alvo = Math.floor(dominioRei() / 2); if (!(u.lvl < alvo)) return;
  const antes = maxHp(u);
  while (u.lvl < alvo) { u.lvl++; for (let n = 0; n < 2; n++) u.st[rnd() * 6 | 0]++; levelSkill(u); }
  u.hp = Math.min(maxHp(u), u.hp + maxHp(u) - antes);
}
function equipesTick() {
  const atacadas = [...vils.values()].filter(v => !v.serv && v.y < SH && sobAtaque(v)), ids = new Set(atacadas.map(v => v.id));
  for (const u of units) if (u.equipe && (!ids.has(u.equipe) || G.t > u.eqFim)) { u.equipe = 0; u.guarnicao = 1; u.path = null; } // acabou o ataque: voltam para casa
  for (const u of units) if (u.equipe) nivelaEquipe(u); // o domínio sobe e o nível acompanha
  for (const v of atacadas) {
    const ativas = new Set(units.filter(u => u.equipe && u.hp > 0).map(u => u.equipe));
    if (ativas.size >= EQUIPES_MAX || ativas.has(v.id) || G.t < (v.socorroT || 0)) continue;
    let o = null, bd = EQUIPE_ALCANCE; for (const w of vils.values()) if (w !== v && !w.serv && w.y < SH && !ids.has(w.id)) { const d = dist(w.x, w.y, v.x, v.y); if (d < bd) bd = d, o = w; }
    if (!o) continue;
    const extra = { equipe: v.id, eqFim: G.t + EQUIPE_DURA };
    soldados(o, 1, { ...extra, lider: 1 }); soldados(o, 1, { ...extra, clerigo: 1 }); soldados(o, EQUIPE - 2, extra);
    for (const u of units) if (u.equipe === v.id) nivelaEquipe(u);
    v.socorroT = G.t + EQUIPE_DURA; event(`${o.n} enviou uma equipe para defender ${v.n}`, '#8fd14f');
  }
}
function reinosTick(E) {
  defendeVilas();
  equipesTick();
  for (const v of vils.values()) if (!v.reiAtacou && inside(v.x + 1, v.y) && ter[at(v.x + 1, v.y)] === TER.DARK) {
    v.reiAtacou = 1; const r = v.r < 4 ? v.r : 0; G.reiGuerra = G.reiGuerra || {};
    if (!G.reiGuerra[r]) { G.reiGuerra[r] = 1; event(`${RACES[r].n} declaram guerra ao Rei do Mal`, '#c04dff'); }
    soldados(v, 2);
  }
  if (E.pc >= 40) for (let r = 0; r < 4; r++) {
    const vs = [...vils.values()].filter(v => (v.r < 4 ? v.r : 0) === r);
    if (vs.length && units.filter(u => u.soldado && u.k === r && u.hp > 0).length < 4) soldados(vs[rnd() * vs.length | 0], 1);
  }
  if (E.pc >= 60 && G.t % 1200 === 0) { const alvos = [...vils.values()].filter(v => ter[at(v.x + 1, v.y)] !== TER.DARK).sort((a, b) => dist(a.x, a.y, E.x, E.y) - dist(b.x, b.y, E.x, E.y)).slice(0, 3); for (const v of alvos) reforco(v, E); }
}
function evilTick() {
  champTick();
  if (G.purge && G.t % 4 === 0) { // a terra volta a florescer
    const c = G.purge; let done = 0; for (let n = 0; n < 4000 && done < 40; n++) { const i = rnd() * W * SH | 0; if (ter[i] === TER.DARK && od[i] === TAINT) { ter[i] = TER.GRASS; obj[i] = rnd() < .06 ? OB.FLOWER : 0; od[i] = rnd() * 250; done++; redraw(X(i), Y(i), 1); } }
    terrDirty = true; if (!done || --c.n <= 0) { // passada final: nada de terra corrompida sobrando
      for (let i = 0; i < W * SH; i++) if (ter[i] === TER.DARK && od[i] === TAINT) { ter[i] = TER.GRASS; obj[i] = 0; od[i] = rnd() * 250; redraw(X(i), Y(i), 1); }
      G.purge = null;
    }
  }
  if (G.dark && G.evil && G.t % 20 === 0) { for (const v of vils.values()) if (inside(v.x + 1, v.y) && ter[at(v.x + 1, v.y)] === TER.DARK) G.dark.taken[v.id] = 1; G.dark.pts = Math.min(ptsMax(), G.dark.pts + ganho()); reiEarned(); }
  const E = G.evil; if (!E) { if (G.t % 40 === 0 && !G.purge && year() >= (G.nextEvil || 0)) awaken(); return; } // todo mapa tem o rei do mal
  if (G.t % 20 === 0) { const k = villain(); if (k) { const out = k.y >= SH || ter[at(k.x, k.y)] !== TER.DARK; k.hp = out ? k.hp - maxHp(k) * .01 : Math.min(maxHp(k), k.hp + maxHp(k) * .003); if (out && G.t % 200 === 0) event('O Rei do Mal perde vida fora do seu domínio', '#c04dff'); } }
  if (G.t % 20 === 0) { const r = villain(); if (r && r.hp > maxHp(r)) r.hp = maxHp(r); for (const w of [villain(), units.find(u => u.id === E.guarda)]) { const f = w && w.evil ? vidaRei() : vidaJog(); if (w && w.hp > 0 && (w.jf || 1) !== f) { w.hp = w.hp * f / (w.jf || 1); w.jf = f; } } } // vida acompanha quem entra no meio da partida
  if (G.t % 20 === 0) { guardaTick(E); const k = G.dark && villain(); if (k) { G.dark.vida = Math.max(1, Math.round(k.hp / maxHp(k) * 100)); G.dark.tropa = callCount(); } } servosTick(E); totemIA(E);
  if (!G.dark) reiIA(E);
  if (G.t % 200 === 0) reinosTick(E);
  if (G.t % 200 === 0) { limpaBruxa(); let land = 0, dark = 0; for (let i = 0; i < W * SH; i++) if (ter[i] === TER.DARK) { if (od[i] === TAINT) dark++, land++; } else if (ter[i] >= 3 && ter[i] !== TER.PEAK && !fixture(obj[i]) && !naBruxa(i)) land++; E.pc = land ? Math.floor(dark / land * 100) : 0; if (G.dark) G.dark.pc = E.pc; }
  if (!G.dark && G.t % 200 === 0) mare(E);
  // o reino do vilão começa pequeno e cresce mais depressa a cada nível de domínio
  if (G.dark && G.t % 20 === 0) G.dark.call = callCount();
  const noite = !G.reiVencido && nightness() > 0, ritmo = (E.pc || 0) >= 40 && (G.diff ?? 1) === 1 ? 200 : diff()[2]; // o domínio só avança à noite; com 40% do mapa os reinos mandam tropas e o Normal volta a 200
  if (noite && G.dark && G.t % Math.max(10, Math.round(Math.max(3, 16 - domLevel()) * ritmo / 8 * (1 - .15 * reiLv('corrupcao')))) === 0) spread(E);
  if (G.t % 10) return;
  if (!E.castle) buildCastle(E);
  if (noite && !G.dark && G.t % (Math.round(ritmo / 10) * 10) === 0) for (let n = 0; n < AVANCO; n++) spread(E);
  if (G.t % 40 === 0) for (const u of units) if (u.k < 4 && !u.sombrio && u.y < SH && ter[at(u.x, u.y)] === TER.DARK && dist(u.x, u.y, E.x, E.y) < E.r) { hurt(u, u.pl ? .5 : .8); }
  if (G.t % 200 === 0 && units.filter(u => u.mal && !u.totem && !u.tot).length < Math.round((EVIL_MINIONS * forcaDom() + 6 * jogFator() * takenCount()) * bonusTropa())) for (let n = 0; n < 2; n++) { const k = pick([K.SKEL, K.SKEL, K.BLACKWOLF, K.GHOST, K.DEMON]); spawn(k, E.x + (rnd() * 7 - 3 | 0), E.y + (rnd() * 5 - 2 | 0), { mal: 1 }); }
}

// o guarda anda com o rei e enfrenta quem vem atrás dele; enquanto vive, o rei só sai do lugar com 80% de domínio
const guardaVivo = () => !!(G.evil && G.evil.guarda && units.some(u => u.id === G.evil.guarda && u.hp > 0));
const reiAnda = () => !guardaVivo() || (G.evil.pc || 0) >= 80;
const REI_RAIO = 30; // abaixo de 80% de domínio o rei não se afasta mais que isso de onde nasceu
function reiPreso(k, x, y) { // traz o destino para dentro do raio
  if ((G.evil.pc || 0) >= 80 || !k.home) return [x, y];
  const [hx, hy] = k.home, d = dist(x, y, hx, hy), r = REI_RAIO - 3;
  return d <= r ? [x, y] : [hx + (x - hx) * r / d, hy + (y - hy) * r / d];
}
function guardaTick(E) {
  const k = villain(); if (!k) return; E.rx = k.x; E.ry = k.y;
  if (E.guarda === undefined) {
    const i = find(at(k.x | 0, k.y | 0), K.OGRE, j => dist(X(j), Y(j), k.x, k.y) >= 2, 200), j = i ? i[i.length - 1] : at(k.x | 0, k.y | 0);
    const u = spawn(K.OGRE, X(j), Y(j), { mal: 1, escolta: 1, n: 'Guarda do Rei' }); u.pow = 6; u.hp = maxHp(u); u.jf = vidaJog(); u.capitao = 1; E.guarda = u.id;
  } else if (E.guarda && guardaVivo()) { // guarda de um mundo salvo antes: ganha a vida e a força novas
    const g = units.find(u => u.id === E.guarda); if (!g.capitao) { g.capitao = 1; g.pow = 6; g.hp = maxHp(g); }
    g.hp = Math.min(maxHp(g), g.hp + 15); // regenera 15 de vida por segundo
  } else if (E.guarda) { E.guarda = 0; event('O Guarda do Rei do Mal caiu! Agora o rei pode andar', '#c04dff'); }
}
// totens de nascimento: parados, geram monstros que não ocupam a tropa; podem ser destruídos
const TOTEM_MAX = 3, TOTEM_CRIAS = 5, TOTEM_CADA = 300;
const totens = () => units.filter(u => u.totem && !u.dom && u.hp > 0).length;
function totem(x, y) { const u = spawn(K.SKEL, x, y, { mal: 1, totem: 1, n: 'Totem do Mal' }); u.pow = 7; u.hp = maxHp(u); return u; }
function totemLive(u) {
  u.moving = false; u.sick = u.hun = 0; if (!G.evil) { u.hp = 0; return; }
  if (!u.cd && (G.t + u.id) % 5 === 0) { const f = near(u, 8, w => w.k < 4 && !w.mal && !w.sombrio && w.hp > 0); if (f) { strike(u, f); u.cd = 30; } } // raio do totem
  if ((G.t + u.id) % TOTEM_CADA || units.filter(w => w.tot === u.id && w.hp > 0).length >= TOTEM_CRIAS) return;
  spawn(pick([K.SKEL, K.SKEL, K.BLACKWOLF, K.GHOST, K.DEMON]), u.x | 0, u.y | 0, { mal: 1, tot: u.id }); puff(u.x, u.y - .8, '#c04dff', 10, 1);
}
// o rei do computador finca os dele na beira da terra sombria
function totemIA(E) {
  if (G.t % 1200 || G.dark || !villain() || totens() >= TOTEM_MAX) return;
  let best = null, bd = 0;
  for (let n = 0; n < 60; n++) { const x = E.x + (rnd() * 2 - 1) * E.r | 0, y = E.y + (rnd() * 2 - 1) * E.r | 0; if (!inside(x, y) || y >= SH) continue; const i = at(x, y), q = dist(x, y, E.x, E.y); if (q > bd && ter[i] === TER.DARK && walk(i, K.SKEL) && !obj[i]) { bd = q; best = [x, y]; } }
  if (best) totem(best[0], best[1]);
}
// feiticeiros e demônios voadores do Rei do Mal
function servo(tipo, x, y, extra = {}) {
  const feit = tipo === 'feit', u = spawn(feit ? K.SKEL : K.DEMON, x, y, { mal: 1, ...(feit ? { feit: 1, n: 'Feiticeiro do Rei' } : { voa: 1, n: 'Demônio Voador' }), ...extra });
  u.pow = feit ? 4 : 2; u.hp = maxHp(u); return u;
}
// o rei do computador mantém alguns por perto; o rei jogador invoca os dele
function servosTick(E) {
  if (G.t % 200 || G.dark || !villain()) return;
  for (const [tipo, campo, max] of [['feit', 'feit', 3], ['voa', 'voa', 3]])
    if (units.filter(u => u.mal && u[campo] && u.hp > 0).length < max + takenCount()) servo(tipo, E.x + (rnd() * 7 - 3 | 0), E.y + (rnd() * 5 - 2 | 0));
}
// o posto do guarda: alguns passos à frente do rei, do lado de onde vem o perigo
function postoGuarda(k) {
  const f = near(k, 20, w => w.k < 4 && !w.mal && w.hp > 0);
  let dx = 0, dy = 1; // sem ninguém por perto, fica diante dele
  if (f) { dx = f.x - k.x; dy = f.y - k.y; } else if (k.moving) { dx = k.dir === 2 ? -1 : 1; dy = 0; }
  const a = Math.atan2(dy, dx); // o rei é grande: o posto fica a 5 passos, ou o mais perto disso onde der para pisar
  for (const r of [5, 4, 3, 2]) for (const t of [0, .6, -.6, 1.3, -1.3]) { const x = k.x + Math.cos(a + t) * r, y = k.y + Math.sin(a + t) * r; if (inside(x, y) && walk(at(x | 0, y | 0), K.OGRE)) return [x, y]; }
  return [k.x, k.y];
}
// rei controlado pelo computador: com inimigos por perto, invoca criaturas e usa poderes
function reiIA(E) {
  if (G.t % 400) return; const k = villain(); if (!k) return;
  const alvos = units.filter(u => u.k < 4 && !u.mal && u.hp > 0 && u.y < SH && dist(u.x, u.y, k.x, k.y) < 14); if (!alvos.length) return;
  const t = pick(alvos), x = t.x | 0, y = t.y | 0, longe = dist(t.x, t.y, k.x, k.y);
  if (units.filter(u => u.doRei && u.hp > 0).length < 8) {
    const bicho = pick([K.SKEL, K.SKEL, K.SKEL, K.SPIDER, K.OGRE, K.DEMON]);
    for (let n = bicho === K.SKEL ? 3 : 1; n > 0; n--) { const a = (k.x | 0) + (rnd() * 5 - 2 | 0), b = (k.y | 0) + (rnd() * 5 - 2 | 0); if (inside(a, b) && walk(at(a, b), bicho)) spawn(bicho, a, b, { mal: 1, doRei: 1 }); }
  }
  const poder = forcaDom() < .6 ? 'bolt' : longe > 9 ? pick(['bolt', 'burn', 'meteor']) : longe > 4 ? pick(['bolt', 'burn']) : 'bolt';
  POWERS[poder](x, y, 2); vfx('circle', k.x, k.y, '#c04dff', { t: 40 });
}

// ---- multiplayer: um jogador é o Rei do Mal (no lugar do Deus) ----
const EVIL_COST = { andar: 0, marchar: 0, horda: 10, aranha: 10, feiticeiro: 40, voador: 70, totem: 100, invadir: 80, ogro: 35, demonio: 120, dragao: 160, catapulta: 250, bolt: 15, burn: 60, plague: 50, meteor: 150 };
const newDark = () => ({ pts: 40, taken: {}, tree: {} });
// árvore do Rei do Mal: pontos de árvore vêm do domínio, das vilas devastadas e dos campeões derrotados
// [id, grupo, nome, o que cada nível dá, níveis]
const REI_TREE = [
  ...[['horda', 'Esqueletos'], ['aranha', 'Aranha'], ['feiticeiro', 'Feiticeiro'], ['voador', 'Voador'], ['ogro', 'Ogro'], ['demonio', 'Demônio'], ['dragao', 'Dragão'], ['guarda', 'Guarda do rei']].map(([id, n]) => [id, 'Tropas', n, '+25% de vida e ataque', 3]),
  ...[['bolt', 'Raio'], ['burn', 'Fogo'], ['plague', 'Praga'], ['meteor', 'Meteoro']].map(([id, n]) => [id, 'Habilidades', n, '+1 golpe extra; custo e espera 15% menores', 2]),
  ['exercito', 'Exército', 'Exército maior', '+20 de tropa', 5], ['marcha', 'Exército', 'Marcha veloz', 'suas tropas andam 12% mais rápido', 3],
  ['colheita', 'Exército', 'Colheita sombria', '+1 ponto por segundo', 5], ['cofre', 'Exército', 'Cofre das almas', '+150 no máximo de pontos', 3], ['corrupcao', 'Exército', 'Corrupção', 'o domínio avança 15% mais rápido', 4]
];
const reiLv = id => G.dark && G.dark.tree && G.dark.tree[id] || 0;
function reiEarned() {
  const D = G.dark, n = 3 + 2 * (domLevel() - 1) + takenCount() + (G.champs ? G.champs.falls.reduce((a, b) => a + b, 0) : 0);
  return net.guest ? Math.max(D.top || 0, n) : (D.top = Math.max(D.top || 0, n)); // o que já ganhou não se perde
}
// o nível n custa n pontos
const reiFree = () => reiEarned() - Object.values(G.dark.tree || {}).reduce((s, l) => s + l * (l + 1) / 2, 0);
function reiBlock(id) {
  const n = REI_TREE.find(t => t[0] === id); if (!G.dark || !n) return 'x'; const l = reiLv(id);
  if (l >= n[4]) return 'Já está no máximo'; return reiFree() >= l + 1 ? '' : `Custa ${l + 1} pontos de árvore. Conquiste mais`;
}
function reiUp(id) {
  if (reiBlock(id)) return false; const D = G.dark, old = new Map(units.filter(u => u.mal).map(u => [u, maxHp(u)]));
  (D.tree || (D.tree = {}))[id] = reiLv(id) + 1; for (const [u, m] of old) u.hp *= maxHp(u) / m; return true;
}
const reiTropa = u => u.escolta ? 'guarda' : u.feit ? 'feiticeiro' : u.voa ? 'voador' : u.k === K.SKEL ? 'horda' : u.k === K.SPIDER ? 'aranha' : u.k === K.OGRE ? 'ogro' : u.k === K.DEMON ? 'demonio' : u.k === K.DRAGON ? 'dragao' : '';
const reiForca = u => G.dark && u.mal && !u.wb && !u.totem ? 1 + .25 * reiLv(reiTropa(u)) : 1;
const reiPassoMal = u => G.dark && u.mal ? 1 + .12 * reiLv('marcha') : 1;
const reiMenos = id => 1 - .15 * (id in POWERS ? reiLv(id) : 0);
const evilCost = id => Math.round(EVIL_COST[id] * reiMenos(id));
const takenCount = () => G.dark ? Object.keys(G.dark.taken).length : 0;
// nível de domínio: sobe a cada 10% do mapa e aumenta quantas invocações cabem
const ganho = () => Math.round((1 + takenCount() + reiLv('colheita')) * 1.7), ptsMax = () => 400 + 150 * reiLv('cofre');
const domLevel = () => 1 + Math.floor((G.dark && G.dark.pc || 0) / 10);
// cada invocação ocupa espaço da tropa: 5 esqueletos = 5, aranha = 5, ogro = 8, demônio = 12, dragão = 40
const SUMMONS = { totem: 0, horda: 5, aranha: 5, feiticeiro: 6, voador: 10, ogro: 8, demonio: 12, dragao: 40 };
const callMax = () => { const n = domLevel() - 1; return Math.round((20 + 20 * n + 2 * n * n + 20 * reiLv('exercito')) * bonusTropa() * 1.5); }, bonusTropa = () => 1 + .015 * (G.dark && G.dark.pc || G.evil && G.evil.pc || 0), callCount = () => units.reduce((n, u) => n + (u.call && u.hp > 0 ? u.call : 0), 0);
// por que o rei não pode usar o poder aqui ('' = pode)
function evilBlock(id, x, y) {
  if (!G.dark || !(id in EVIL_COST)) return 'x'; if (!G.evil) return 'O Rei do Mal caiu e não volta';
  if (id === 'andar' && !reiAnda()) return 'O rei só anda com 80% de domínio ou depois que o guarda dele cair';
  if (id === 'invadir') { if (G.inv) return 'Já há uma invasão em curso'; const v = vilNear(x, y, 10); if (!v || v.serv) return 'Toque numa vila ou cidade'; }
  if (id === 'totem' && totens() >= TOTEM_MAX) return `Já há ${TOTEM_MAX} totens de pé`;
  if (id === 'catapulta') { if (G.evil.cat) return 'Já há uma catapulta de pé'; if (ter[at(x, y)] < 3 || y >= SH) return 'Toque em terra firme'; }
  if (G.dark.pts < evilCost(id)) return `Faltam ${Math.ceil(evilCost(id) - G.dark.pts)} pontos`;
  if (id in SUMMONS && (ter[at(x, y)] !== TER.DARK || y >= SH)) return 'Só dá para criar monstros na sua terra sombria';
  if (SUMMONS[id] && callCount() + SUMMONS[id] > callMax()) return `Tropa cheia: ${callCount()} de ${callMax()}, e isso ocupa ${SUMMONS[id]}. Conquiste mais terra`;
  return '';
}
// bênção do Rei do Mal: um monstro escolhido bate 50% mais forte por 30 s; recarga de 60 s
const BENCAO_CUSTO = 25;
const monstroDoRei = w => !!(w.mal || w.k > 3 && !w.ally && !w.den && !w.lair && w.y < SH && G.evil && (kind(w.k).g === 'monstro' || kind(w.k).g === 'pred') && (ter[at(w.x, w.y)] === TER.DARK || dist(w.x, w.y, G.evil.x, G.evil.y) < 16));
function reiBencao(id) {
  const u = units.find(w => w.id === id); if (!G.dark || !G.evil || !u || !monstroDoRei(u) || u.hp <= 0 || G.dark.pts < BENCAO_CUSTO || (G.cool.bencao || 0) > G.t) return false;
  G.dark.pts -= BENCAO_CUSTO; u.mal = 1; u.bencao = G.t + 600; G.cool.bencao = G.t + 1200; vfx('circle', u.x, u.y, '#ff4a5e', { t: 40 }); return true;
}
// o rei pode desfazer um monstro (sem custo): libera espaço na tropa
function reiMatar(id) {
  const u = units.find(w => w.id === id); if (!G.dark || !G.evil || !u || u.wb || u.escolta || u.totem || !monstroDoRei(u)) return false;
  u.hp = 0; puff(u.x, u.y - .4, '#c04dff', 12, 1); return true;
}
function evilCast(id, x, y, area) {
  if (evilBlock(id, x, y)) return false;
  if (id === 'andar') { const k = villain(); if (k) { const [ax, ay] = reiPreso(k, x, y), t = at(ax | 0, ay | 0), tx = X(t), ty = Y(t); let best = 1e9; const far = j => (X(j) - tx) ** 2 + (Y(j) - ty) ** 2, from = at(k.x, k.y); find(from, k.k, j => { const d = far(j); if (d < best) best = d; return !d; }, 12000); k.foe = 0; go(k, find(from, k.k, j => far(j) <= best, 12000), 'andar', 1); } }
  else if (id === 'marchar') { const R = { x, y, t: G.t + 3600 }, dentro = u => !area || (area.length === 1 ? u.id === area[0] : dist(u.x, u.y, area[0] + .5, area[1] + .5) <= area[2]); if (!area || area.length > 1) G.evil.rally = R; for (const u of units) if (dentro(u) && u.k > 3 && !u.mal && !u.wb && !u.ally && !u.den && !u.lair && u.y < SH && (kind(u.k).g === 'monstro' || kind(u.k).g === 'pred') && (ter[at(u.x, u.y)] === TER.DARK || dist(u.x, u.y, G.evil.x, G.evil.y) < 16)) u.mal = 1; for (const u of units) if (u.mal && !u.wb && !u.escolta && !u.totem && dentro(u)) { u.rally = R; u.path = null; u.act = ''; u.w = 0; u.cw = 0; u.foe = 0; } }
  else if (id === 'horda') { for (let n = Math.min(5 * domLevel(), callMax() - callCount()); n > 0; n--) { const a = x + (rnd() * 5 - 2 | 0), b = y + (rnd() * 5 - 2 | 0), ok = inside(a, b) && walk(at(a, b), K.SKEL); const u = spawn(K.SKEL, ok ? a : x, ok ? b : y, { mal: 1, call: 1 }); u.pow = .6; u.hp = maxHp(u); } }
  else if (id === 'totem') totem(x, y);
  else if (id === 'catapulta') G.evil.cat = cataRei(x + .5, y + .5);
  else if (id === 'invadir') { if (!invade(vilNear(x, y, 10), 6 + Math.min(10, domLevel() * 2), 'rei')) return false; }
  else if (id === 'feiticeiro') servo('feit', x, y, { call: 6 });
  else if (id === 'voador') servo('voa', x, y, { call: 10 });
  else if (id === 'aranha') spawn(K.SPIDER, x, y, { mal: 1, call: 5 });
  else if (id === 'ogro' || id === 'demonio' || id === 'dragao') spawn(id === 'ogro' ? K.OGRE : id === 'demonio' ? K.DEMON : K.DRAGON, x, y, { mal: 1, call: SUMMONS[id] });
  else for (let n = 0; n <= reiLv(id); n++) POWERS[id](n ? Math.max(0, Math.min(W - 1, x + (rnd() * 7 - 3 | 0))) : x, n ? Math.max(0, Math.min(SH - 1, y + (rnd() * 7 - 3 | 0))) : y, 2);
  G.dark.pts -= evilCost(id); vfx('circle', x + .5, y + .5, '#c04dff', { t: 40 }); return true;
}

// ---- sozinho como Rei do Mal: cada povo tem um campeão, com classe e poderes de personagem principal ----
// o vilão sempre começa do zero: some o que o rei antigo já tinha tomado
function smallKingdom() {
  for (let i = 0; i < W * SH; i++) if (ter[i] === TER.DARK) { // até a floresta negra some, para existir um reino só
    const o = obj[i]; ter[i] = TER.GRASS; if (!fixture(o)) obj[i] = isTree(o) ? o : o === OB.DARKTREE ? OB.OAK : rnd() < .06 ? OB.FLOWER : 0; od[i] = rnd() * 250; redraw(X(i), Y(i), 1);
  }
  for (const u of units) if (u.evil || u.mal) u.hp = 0; units = units.filter(u => u.hp > 0); index(); G.evil = null; G.purge = null; terrDirty = true; miniDirty = true;
}
function startChamps() {
  smallKingdom(); awaken(); const k = villain(); if (k) { k.hpm = 6000; k.hp = 6000; }
  G.champs = { go: G.t + 3600, id: [0, 0, 0, 0], next: [0, 0, 0, 0], falls: [0, 0, 0, 0], start: G.t, won: 0 };
  champTick(true);
}
function dropChamps() { G.champs = null; units = units.filter(u => !u.champ); index(); }
function spawnChamp(C, r) {
  const v = vils.get(G.realms[r].cap) || [...vils.values()].find(v => v.r === r); if (!v) return;
  const path = find(at(v.x, v.y), r, j => walk(j, r) && !obj[j] && !fire[j], 200); if (!path) return;
  const i = path[path.length - 1], lvl = 3 + C.falls[r] * 3 + Math.floor((G.t - C.start) / 2400), cls = pick(Object.keys(CLASSES));
  const u = spawn(r, X(i), Y(i), { st: RACES[r].st.map(x => x + 4 + (lvl >> 2)), age: 22, v: v.id, hero: 1, champ: 1, lvl: Math.min(40, lvl), trait: 'corajoso', n: pick(NAMES[r]) });
  setClass(u, cls); u.rank = [0, 1, 2].map(() => Math.min(5, 1 + (lvl / 6 | 0))); u.ccd = [0, 0, 0]; u.cds = {};
  u.skills = [rollSkill(lvl > 12 ? 3 : 1, lvl > 12 ? 4 : 2), `${cls}:0`, `${cls}:${Math.min(14, 2 + (lvl / 3 | 0))}`];
  u.wp = CLASSES[cls].wp; u.hp = maxHp(u); C.id[r] = u.id; byId.set(u.id, u);
  event(`${u.n}, campeão dos ${RACES[r].n} (${CLASSES[cls].n}, nível ${u.lvl}), jurou derrotar você`, RACES[r].col);
}
function champTick(now) {
  const C = G.champs; if (!C || !G.dark || !now && G.t % 40) return;
  if (!G.evil) return;
  if (!C.won && G.dark.pc >= 95) { C.won = 1; event('Vitória! O Rei do Mal dominou o mundo inteiro', '#c04dff'); }
  for (let r = 0; r < 4; r++) {
    const u = C.id[r] && byId.get(C.id[r]);
    if (u && u.hp > 0) { u.trade = 0; continue; }
    if (C.id[r]) { C.id[r] = 0; C.falls[r]++; C.next[r] = G.t + 900; G.dark.pts = Math.min(ptsMax(), G.dark.pts + 68); event(`Um campeão dos ${RACES[r].n} caiu (+68 pontos)`, '#c04dff'); }
    else if (G.t >= C.next[r]) spawnChamp(C, r);
  }
}
function champCast(u) {
  for (const s of [2, 1, 0]) if (u.rank[s] && !(u.ccd[s] > G.t) && castClass(u, s)) { u.ccd[s] = G.t + CLASSES[u.cls].sk[s][2] * 30; return; }
  for (const s of u.skills) if (SKILLS[s] && !(u.cds[s] > G.t) && cast(u, s)) { u.cds[s] = G.t + SKILLS[s][2] * 30; return; }
}
// marcha até o castelo; se a água barrar o caminho, atravessa de barco (salta um trecho)
function champThink(u, i) {
  const E = villain(); if (!E || !G.champs || G.t < G.champs.go) return false;
  const far = j => (X(j) - E.x) ** 2 + (Y(j) - E.y) ** 2, here = far(i); if (here < 4) return false;
  let best = here; find(i, u.k, j => { const d = far(j); if (d < best) best = d; return d < 4; }, 8000);
  if (best < here - 4) return go(u, find(i, u.k, j => far(j) <= best, 8000), 'marchar', 2);
  const d = Math.sqrt(here), x = u.x + (E.x - u.x) / d * 8 | 0, y = u.y + (E.y - u.y) / d * 8 | 0;
  for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) if (inside(x + a, y + b) && walk(at(x + a, y + b), u.k)) { u.x = x + a + .5; u.y = y + b + .5; puff(u.x, u.y, '#b7f0ff', 10, 1); return true; }
  return false;
}
