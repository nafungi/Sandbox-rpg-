// Minérios, missões de cada povo, fama de matador e os poderes do rei. Números aqui.
const ORE = [['Minério de ferro', 10], ['Prata', 22], ['Pepita de ouro', 45], ['Mithril', 90]], ORE0 = MATS.length;
MATS.push(...ORE, ['Ferramenta de ofício', 10]);
const ORES_UP = 90, ORES_DOWN = 60, ORE_TIME = 30;
const oreCount = () => { let a = 0, b = 0; for (let i = 0; i < N; i++) if (obj[i] === OB.ORE) i >= W * UY ? b++ : a++; return [a, b]; };
function addOres(n, deep) {
  const rocky = i => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = X(i) + dx, y = Y(i) + dy; if (inside(x, y) && ter[at(x, y)] >= 8 && ter[at(x, y)] <= 10) return true; } return false; };
  for (let tries = 0; n > 0 && tries < 40000; tries++) {
    const i = deep ? W * UY + (rnd() * (N - W * UY) | 0) : rnd() * W * SH | 0; if (obj[i] || own[i] || (deep ? ter[i] !== TER.CAVE : !(ter[i] >= 3 && ter[i] <= 8 && rocky(i)))) continue;
    const r = rnd(); od[i] = deep ? (r < .3 ? 0 : r < .6 ? 1 : r < .85 ? 2 : 3) : (r < .65 ? 0 : r < .92 ? 1 : 2); obj[i] = OB.ORE; n--;
  }
}
function fillOres() { const [a, b] = oreCount(); addOres(ORES_UP - a, false); addOres(ORES_DOWN - b, true); }
function extract(p, u, i) {
  if (obj[i] !== OB.ORE) return; const k = od[i] & 3; if (!addItem(p, 'm', ORE0 + k)) return tell(p, 'Mochila cheia. Venda itens na loja de uma vila');
  obj[i] = 0; od[i] = 0; tell(p, `Você extraiu: ${ORE[k][0]}`); quest(u, 'minerio'); if (!k) quest(u, 'ferro'); gain(u, 4 + k * 4); puff(X(i) + .5, Y(i) + .3, '#ffe98a', 8, 1);
}
// ---- missões: umas valem para todos, outras só para um povo ----
const COMMON = [['madeira', 12, 'Junte 12 de madeira'], ['comida', 15, 'Junte 15 de comida'], ['pedra', 8, 'Junte 8 de pedra'], ['casa', 1, 'Erga ou melhore uma casa'], ['luta', 2, 'Vença 2 inimigos ou monstros'], ['monstro', 1, 'Derrote um monstro'], ['recruta', 2, 'Recrute 2 companheiros'], ['presente', 2, 'Presenteie 2 pessoas'], ['troca', 1, 'Faça uma troca em outra vila'], ['minerio', 3, 'Extraia 3 minérios']];
const OWN = [
  [['casar', 1, 'Case com alguém'], ['venda', 80, 'Venda 80 de ouro na loja'], ['presente', 4, 'Presenteie 4 pessoas'], ['casa', 3, 'Erga ou melhore 3 casas']], // Humanos
  [['planta', 3, 'Plante 3 lavouras'], ['caca', 3, 'Cace 3 animais'], ['alianca', 1, 'Sele uma aliança'], ['magia', 10, 'Use habilidades 10 vezes']], // Elfos
  [['minerio', 8, 'Extraia 8 minérios'], ['ferro', 5, 'Extraia 5 minérios de ferro'], ['pedra', 20, 'Junte 20 de pedra'], ['venda', 120, 'Venda 120 de ouro na loja']], // Anões
  [['luta', 5, 'Vença 5 inimigos ou monstros'], ['monstro', 3, 'Derrote 3 monstros'], ['caca', 5, 'Cace 5 animais'], ['chefe', 1, 'Derrote o chefe de uma masmorra']] // Orcs
];
function newQuest(p) {
  const prev = p.quest && p.quest.t, mine = rnd() < .5, early = year() <= 12;
  const list = (mine ? OWN[p.race] : COMMON).filter(q => q[2] !== prev && !(early && !mine && (q[0] === 'monstro' || q[0] === 'luta'))), q = pick(list);
  p.quest = { k: q[0], m: q[1], c: 0, t: q[2], own: mine ? p.race : -1, pay: mine ? 60 : 25 };
}
const questText = q => `${q.own >= 0 ? `Dos ${RACES[q.own].n}: ` : ''}${q.t} (${Math.floor(q.c)} de ${q.m}), vale ${q.pay || 25} de ouro`;
// ---- missões principais: quem dá é o General Luiz, personagem fixo de todos os mundos ----
const MAIN = [['monstro', 2, 'Derrote 2 monstros'], ['madeira', 15, 'Junte 15 de madeira para as muralhas'], ['recruta', 2, 'Recrute 2 companheiros'], ['minerio', 4, 'Extraia 4 minérios para as armas'], ['monstro', 6, 'Derrote 6 monstros'], ['chefe', 1, 'Derrote o chefe de uma masmorra']];
const GENERAL_R = 3;
const mainOf = p => (G.main || (G.main = {}))[p.id] || (G.main[p.id] = { i: 0, c: 0, on: 0 });
function generalSpot() {
  const C = G.central, v = C && vils.get(C.v) || [...vils.values()].find(q => q.r === 0) || [...vils.values()][0]; if (!v) return -1;
  if (v._gen !== undefined && free(v._gen)) return v._gen;
  for (let r = 3; r < 10; r++) for (const [a, b] of [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1]]) { const x = (v.x | 0) + a * r, y = (v.y | 0) + b * r; if (inside(x, y) && free(at(x, y))) return v._gen = at(x, y); }
  return -1;
}
function mainAdd(p, k, n) { const s = mainOf(p), q = MAIN[s.i]; if (!s.on || !q || q[0] !== k || s.c >= q[1]) return; s.c = Math.min(q[1], s.c + n); if (s.c >= q[1]) tell(p, 'Missão principal cumprida! Volte ao General Luiz'); }
// x: 1 aceita, 2 recebe a recompensa
function mainCmd(p, u, x) {
  const i = generalSpot(), s = mainOf(p), q = MAIN[s.i]; if (!q) return;
  if (i < 0 || Math.hypot(X(i) + .5 - u.x, Y(i) + .8 - u.y) > GENERAL_R + 1) return tell(p, 'Chegue perto do General Luiz');
  if (x === 1 && !s.on) { s.on = 1; s.c = 0; return tell(p, `Missão aceita: ${q[2]}`); }
  if (x !== 2 || !s.on || s.c < q[1]) return;
  const ouro = 60 + s.i * 30; p.gold += ouro; p.done = (p.done || 0) + 1; s.i++; s.c = 0; s.on = 0; gain(u, 40 + u.lvl * 14); tell(p, `General Luiz: +${ouro} de ouro`);
}
// ---- matar muitos de um povo começa uma guerra ----
const KILL_WAR = 5;
function declare(a, b) { setWar(a, b, true); G.rel[key(a, b)] = Math.min(relOf(a, b), -55); }
function blood(u, b) {
  const p = u.pl && PL.get(u.pl); if (!p || b.k > 3 || u.k > 3 || b.k === u.k || atWar(u.k, b.k)) return;
  const l = p.blood || (p.blood = {}); l[b.k] = (l[b.k] || 0) + 1; shift(u.k, b.k, -10);
  if (l[b.k] < KILL_WAR) return tell(p, `${RACES[b.k].n} não vão esquecer: ${l[b.k]} de ${KILL_WAR} mortes até a guerra`);
  l[b.k] = 0; declare(u.k, b.k); say(`As mortes causadas por ${u.n} levam ${RACES[u.k].n} e ${RACES[b.k].n} à guerra`, '#ff6f91'); tell(p, `Guerra contra os ${RACES[b.k].n}!`);
}
// ---- rei ----
const CLAIM_LVL = 5;
const isKing = u => !!(G.realms[u.k] && G.realms[u.k].king === u.id);
const claimChance = u => { const k = byId.get(G.realms[u.k].king); return Math.max(.1, Math.min(.95, .5 + (u.lvl - (k ? k.lvl : 1)) * .08 + (stat(u, 5) - (k ? k.st[5] : 5)) * .04)); };
function royal(p, u, c, x) {
  if (u.k > 3) return;
  if (c === 'trono' && (x === 1 || u.k === 0)) return tell(p, 'O trono dos Humanos é de Pedro e Gabriele');
  if (c === 'trono') {
    if (isKing(u)) return; if (u.lvl < CLAIM_LVL) return tell(p, `Pede nível ${CLAIM_LVL} para disputar o trono`); if (G.t < (p.claim || 0)) return tell(p, 'Espere um pouco antes de tentar de novo'); p.claim = G.t + 600;
    if (rnd() > claimChance(u)) return tell(p, 'O povo ficou com o rei atual'); G.realms[u.k].king = u.id; say(`${u.n} assume o trono dos ${RACES[u.k].n}`, RACES[u.k].col); return tell(p, 'Agora você é o rei');
  }
  const r = x - 1; if (!pairOk(u.k, r)) return; if (!isKing(u)) return tell(p, 'Só o rei decide isso');
  if (c === 'guerra' && !atWar(u.k, r)) { declare(u.k, r); say(`O rei ${u.n} declara guerra: ${RACES[u.k].n} contra ${RACES[r].n}`, '#ff6f91'); }
  else if (c === 'paz' && atWar(u.k, r)) { if (rnd() < .6) { setWar(u.k, r, false); G.rel[key(u.k, r)] = -12; say(`O rei ${u.n} faz a paz com os ${RACES[r].n}`, '#fff5d6'); } else tell(p, `Os ${RACES[r].n} recusaram a paz`); }
  else if (c === 'pacto' && !allied(u.k, r)) { // o mensageiro do rei vai sozinho
    if (G.t < (p.pact || 0)) return tell(p, 'O mensageiro ainda não voltou'); p.pact = G.t + 300; const rel = relOf(u.k, r);
    if (rel + stat(u, 5) * 1.5 + 20 + rnd() * 20 > 45) { if (atWar(u.k, r)) setWar(u.k, r, false); G.ally[key(u.k, r)] = 1; G.rel[key(u.k, r)] = Math.max(45, rel); quest(u, 'alianca'); say(`O rei ${u.n} sela a aliança entre ${RACES[u.k].n} e ${RACES[r].n}`, '#8fd14f'); tell(p, 'Aliança selada!'); } else { shift(u.k, r, 3); tell(p, `Os ${RACES[r].n} ainda não confiam o bastante`); }
  }
  else if (c === 'romper' && allied(u.k, r)) { delete G.ally[key(u.k, r)]; shift(u.k, r, -40); say(`O rei ${u.n} rompe a aliança com os ${RACES[r].n}`, '#c9bfd6'); }
}

// ---- Reino Central: todo mapa tem um, com rei e rainha (quase sempre Pedro e Gabriele) ----
const ROYAL = ['Pedro', 'Gabriele'];
const isRoyal = u => !!G.central && (G.central.king === u.id || G.central.queen === u.id);
function foundCentral() {
  let best = -1, bd = 1e9; for (let i = 0; i < W * SH; i++) { if (ter[i] < 3 || ter[i] > 7 || obj[i] === OB.CAMP) continue; const d = (X(i) - W / 2) ** 2 + (Y(i) - SH / 2) ** 2; if (d < bd) { bd = d; best = i; } }
  if (best < 0) return null; const near_ = vilNear(X(best), Y(best), 14); if (near_ && (near_.r === 0 || near_.r === FREE)) return near_;
  obj[best] = 0; const v = found(spawn(0, X(best), Y(best)), FREE); v.food = 60; v.wood = 40; for (const r of [0, 0, 1, 2, 0, 1]) spawn(r, X(best), Y(best), { v: v.id }); return v;
}
// cada povo tem a sua capital com rei e rainha. A dos humanos é o Reino Central, com Pedro e Gabriele
const REAIS = [null, [['Sylas', 'Elrion', 'Faelar'], ['Aeris', 'Nimue', 'Liriel']], [['Borin', 'Durgan', 'Orik'], ['Hilda', 'Brunna', 'Dagny']], [['Grom', 'Urzak', 'Morg'], ['Shara', 'Urga', 'Grisha']]];
function capitalTick() {
  const C = G.central;
  for (let r = 0; r < 4; r++) {
    const q = G.realms[r]; let v = !r && C ? vils.get(C.v) : vils.get(q.cap);
    if (!v || (r && (v.r !== r || (C && v.id === C.v)))) { const c = [...vils.values()].filter(w => w.r === r && !(C && w.id === C.v)); if (!c.length) continue; v = c.reduce((a, b) => b.pop > a.pop ? b : a); }
    q.cap = v.id;
    ['king', 'queen'].forEach((role, i) => {
      const dono = !r && C ? C : q; let u = byId.get(dono[role]); if (!r && u && u.pl) u = null; // jogo salvo antes: o trono volta a Pedro e Gabriele
      const trono = i || !r ? null : byId.get(q.king); if (dono === q && trono && trono.pl && trono.hp > 0) return;
      if (!u || u.hp <= 0 || (u.k !== r && !u.pl)) { if (G.t < (q['luto_' + role] || 0)) return; u = spawn(r, v.x, v.y, { v: v.id, age: 24, royal: i + 1 }); u.n = r ? q['n' + role] || pick(REAIS[r][i]) : ROYAL[i]; u.lvl = 8; u.st = u.st.map(n => n + 3); u.hp = maxHp(u); byId.set(u.id, u); }
      dono[role] = u.id;
      if (!r && !u.pl) fortalece(u);
      if (!r) u.n = ROYAL[i]; // nos humanos é sempre Pedro e Gabriele
      if (!u.pl && u.v !== v.id) { u.v = v.id; u.x = v.x + .5; u.y = v.y + .5; u.path = null; }
      if (u.k === r && !(trono && trono.pl && trono.hp > 0)) q[role] = u.id;
    });
  }
}
// ---- enquanto o rei ou a rainha vive, a capital não cai. Morto, o trono fica vago por um tempo ----
const LUTO_ANOS = 30, REINO_R = 12, MORADORES = 20;
let monarcas = new Set(), protegidas = new Map(); // ids dos reis e rainhas; capital protegida -> povo
function tronos() {
  monarcas = new Set(); protegidas = new Map(); const C = G.central;
  for (let r = 0; r < 4; r++) {
    const q = G.realms[r], vid = !r && C ? C.v : q.cap;
    for (const id of [q.king, q.queen, !r && C && C.king, !r && C && C.queen]) { const u = id && byId.get(id); if (u && u.hp > 0) { monarcas.add(id); if (vils.has(vid)) protegidas.set(vid, r); } }
  }
}
function luto(u) {
  const C = G.central;
  for (let r = 0; r < 4; r++) for (const role of ['king', 'queen']) if (G.realms[r][role] === u.id || !r && C && C[role] === u.id) G.realms[r]['luto_' + role] = G.t + YEAR * LUTO_ANOS;
}
const abrigado = i => { for (const id of protegidas.keys()) { const v = vils.get(id); if (v && dist(X(i), Y(i), v.x, v.y) < 9) return true; } return false; };
// reis e rainhas só saem do reino para a guerra
function ficaNoReino(u, i) {
  if (u.pl || u.raid || !monarcas.has(u.id)) return false;
  u.fol = 0; u.trade = 0; const v = vils.get(u.v); if (!v || dist(u.x, u.y, v.x, v.y) <= REINO_R) return false;
  u.foe = 0; return !(u.act === 'voltar' && u.path) && go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 4, N), 'voltar');
}
// a capital protegida ganha moradores aos poucos, até um limite
function repovoa(v) {
  const r = protegidas.get(v.id); if (r === undefined || G.t % 300 || v.pop >= MORADORES || units.length >= MAXPOP + 140) return;
  spawn(r, v.x, v.y, { v: v.id, age: ADULT, st: rollStats(r), trait: pick(Object.keys(TRAITS)), story: [[year(), `Chegou a ${v.n}`]] });
}
// Pedro e Gabriele são muito fortes (mas podem morrer)
function fortalece(u) { u.age = 24; u.hun = 0; u.sick = 0; if (u.eterno) return; u.eterno = 1; u.lvl = 50; u.st = [40, 40, 30, 30, 30, 20]; u.hp = maxHp(u); }
// trocar o nome de um rei ou rainha: o dono do mapa troca qualquer um; os outros, só os do próprio povo
function rename(p, x) {
  const [id, ...resto] = String(x).split(':'), u = byId.get(+id), n = resto.join(':').replace(/[<>]/g, '').trim().slice(0, 14); if (!u || !n) return;
  const C = G.central;
  for (let r = 0; r < 4; r++) for (const role of ['king', 'queen']) if (G.realms[r][role] === u.id || (!r && C && C[role] === u.id)) {
    if (!r) return tell(p, 'Pedro e Gabriele não mudam de nome');
    if (p !== PL.get('eu') && p.race !== r) return tell(p, 'Só o dono do mapa troca o nome deles');
    u.n = n; G.realms[r]['n' + role] = n; return tell(p, 'Agora se chama ' + n);
  }
}
function centralTick(now) {
  if (!now && G.t % 40) return;
  let C = G.central, v = C && vils.get(C.v);
  if (!v) { v = G.saga ? [...vils.values()].find(q => q.n === 'Cidade Alva') : null; v = v || foundCentral(); if (!v) return; if (!G.saga) v.n = 'Reino Central'; C = G.central = { v: v.id, king: 0, queen: 0 }; }
  capitalTick();
}
