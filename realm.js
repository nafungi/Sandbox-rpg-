// Minérios, missões de cada povo, fama de matador e os poderes do rei. Números aqui.
const ORE = [['Minério de ferro', 10], ['Prata', 22], ['Pepita de ouro', 45], ['Mithril', 90]], ORE0 = MATS.length;
MATS.push(...ORE, ['Ferramenta de ofício', 10]);
const ORES_UP = 90, ORES_DOWN = 60, ORE_TIME = 30;
const oreCount = () => { let a = 0, b = 0; for (let i = 0; i < N; i++) if (obj[i] === OB.ORE) i < W * SH ? a++ : i >= W * UY && i < W * MY ? b++ : 0; return [a, b]; };
function addOres(n, deep) {
  const rocky = i => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = X(i) + dx, y = Y(i) + dy; if (inside(x, y) && ter[at(x, y)] >= 8 && ter[at(x, y)] <= 10) return true; } return false; };
  for (let tries = 0; n > 0 && tries < 40000; tries++) {
    const i = deep ? W * UY + (rnd() * W * (MY - UY) | 0) : rnd() * W * SH | 0; if (obj[i] || own[i] || (deep ? ter[i] !== TER.CAVE : !(ter[i] >= 3 && ter[i] <= 8 && rocky(i)))) continue;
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
  // quem respeita o herói também passa as missões do próprio povo
  const amigos = [0, 1, 2, 3].filter(r => r !== p.race && repP(p, r) >= FAC_MISSAO), alia = amigos.length && rnd() < .4 ? pick(amigos) : -1;
  if (alia >= 0) { const q = pick(OWN[alia].filter(q => q[2] !== prev)); p.quest = { k: q[0], m: q[1], c: 0, t: q[2], own: alia, pay: 80 }; return; }
  const list = (mine ? OWN[p.race] : COMMON).filter(q => q[2] !== prev && !(early && !mine && (q[0] === 'monstro' || q[0] === 'luta'))), q = pick(list);
  p.quest = { k: q[0], m: q[1], c: 0, t: q[2], own: mine ? p.race : -1, pay: mine ? 60 : 25 };
}
const questText = q => `${q.own >= 0 ? `Dos ${RACES[q.own].n}: ` : ''}${q.t} (${Math.floor(q.c)} de ${q.m}), vale ${q.pay || 25} de ouro`;
// ---- missões principais: quem dá é o general de cada reino (personagens fixos). A lista é a mesma nos quatro e o progresso é um só ----
// [tipo, quantidade, texto]; a missão n pede nível n, e a última é contra o próprio Rei do Mal
const MAIN = [['monstro', 2, 'Derrote 2 monstros'], ['madeira', 15, 'Junte 15 de madeira para as muralhas'], ['comida', 15, 'Junte 15 de comida para a tropa'], ['recruta', 2, 'Recrute 2 companheiros'], ['pedra', 12, 'Junte 12 de pedra'],
  ['minerio', 4, 'Extraia 4 minérios para as armas'], ['monstro', 5, 'Derrote 5 monstros'], ['casa', 1, 'Erga ou melhore uma casa'], ['caca', 3, 'Cace 3 animais para os mantimentos'], ['chefe', 1, 'Derrote o chefe de uma masmorra'],
  ['presente', 3, 'Presenteie 3 pessoas e anime o povo'], ['luta', 8, 'Vença 8 inimigos ou monstros'], ['madeira', 30, 'Junte 30 de madeira para as torres'], ['monstro', 10, 'Limpe as estradas: derrote 10 monstros'], ['ferro', 4, 'Extraia 4 minérios de ferro'],
  ['chefe', 1, 'Derrote outro chefe de masmorra'], ['troca', 1, 'Faça uma troca em outra vila'], ['magia', 10, 'Treine: use habilidades 10 vezes'], ['monstro', 14, 'Derrote 14 monstros'], ['retoma', 1, 'Retome uma vila do domínio do Rei do Mal'],
  ['pedra', 30, 'Junte 30 de pedra para a muralha'], ['minerio', 10, 'Extraia 10 minérios'], ['chefe', 2, 'Derrote 2 chefes de masmorra'], ['luta', 15, 'Vença 15 inimigos ou monstros'], ['monstro', 20, 'Derrote 20 monstros'],
  ['retoma', 1, 'Retome mais uma vila do Rei do Mal'], ['recruta', 4, 'Recrute 4 companheiros'], ['chefe', 2, 'Derrote mais 2 chefes de masmorra'], ['monstro', 30, 'Quebre o exército sombrio: derrote 30 monstros'], ['reimal', 1, 'Ataque o castelo e derrote o Rei do Mal']].map((q, i) => [...q, i + 1]);
// ---- missões secundárias: cada reino tem as suas, com moradores que só existem lá ----
const NPCS = [
  { id: 'luiz', r: 0, n: 'General Luiz' }, { id: 'vaelis', r: 1, n: 'General Vaelis' }, { id: 'brumbar', r: 2, n: 'General Brumbar' }, { id: 'kragar', r: 3, n: 'General Kragar' },
  { id: 'tobias', r: 0, n: 'Ferreiro Tobias', q: [['minerio', 3, 'Traga minério para a forja: extraia 3'], ['pedra', 15, 'Junte 15 de pedra para o forno'], ['ferro', 3, 'Extraia 3 minérios de ferro'], ['venda', 60, 'Venda 60 de ouro na loja']] },
  { id: 'marta', r: 0, n: 'Curandeira Marta', q: [['comida', 10, 'Junte 10 de comida para os doentes'], ['presente', 3, 'Presenteie 3 pessoas'], ['recruta', 2, 'Recrute 2 ajudantes'], ['casar', 1, 'Case com alguém e alegre a vila']] },
  { id: 'lyra', r: 1, n: 'Jardineira Lyra', q: [['planta', 3, 'Plante 3 lavouras'], ['madeira', 10, 'Recolha 10 de madeira caída'], ['planta', 6, 'Plante 6 lavouras'], ['magia', 8, 'Encante a mata: use habilidades 8 vezes']] },
  { id: 'teren', r: 1, n: 'Caçador Teren', q: [['caca', 3, 'Cace 3 animais'], ['luta', 3, 'Vença 3 inimigos ou monstros'], ['presente', 2, 'Leve presentes a 2 pessoas'], ['alianca', 1, 'Sele uma aliança']] },
  { id: 'dorin', r: 2, n: 'Minerador Dorin', q: [['minerio', 5, 'Extraia 5 minérios'], ['pedra', 20, 'Junte 20 de pedra'], ['ferro', 5, 'Extraia 5 minérios de ferro'], ['chefe', 1, 'Derrote o chefe de uma masmorra']] },
  { id: 'helga', r: 2, n: 'Cervejeira Helga', q: [['comida', 15, 'Junte 15 de comida para a cerveja'], ['troca', 1, 'Faça uma troca em outra vila'], ['venda', 100, 'Venda 100 de ouro na loja'], ['casa', 2, 'Erga ou melhore 2 casas']] },
  { id: 'zuga', r: 3, n: 'Caçadora Zuga', q: [['caca', 4, 'Cace 4 animais'], ['luta', 5, 'Vença 5 inimigos ou monstros'], ['monstro', 8, 'Derrote 8 monstros'], ['chefe', 1, 'Traga a cabeça de um chefe de masmorra']] },
  { id: 'grul', r: 3, n: 'Xamã Grul', q: [['magia', 5, 'Use habilidades 5 vezes'], ['monstro', 5, 'Derrote 5 monstros'], ['comida', 20, 'Junte 20 de comida para o ritual'], ['luta', 10, 'Vença 10 inimigos ou monstros']] }
];
const NPC = Object.fromEntries(NPCS.map(n => [n.id, n]));
const GENERAL_R = 3;
const mainOf = p => (G.main || (G.main = {}))[p.id] || (G.main[p.id] = { i: 0, c: 0, on: 0 });
const sideOf = p => (G.side || (G.side = {}))[p.id] || (G.side[p.id] = {});
// cada um fica ao lado da capital do seu povo: o general ao sul, os outros dois a oeste e a leste
function npcSpot(id) {
  if (NPC[id].rei) return G.mapas && typeof regX === 'function' ? at(regX(2) + 40, regY(2) + 19) : -1;
  if (id === 'luiz' && G.central) { const q = (vils.get(G.central.v) || {}).quartel; if (q) return at(X(q) + QUARTEL.general[0], Y(q) + QUARTEL.general[1]); }
  const n = NPC[id], C = G.central, papel = n.q ? NPCS.filter(w => w.r === n.r && w.q).indexOf(n) + 1 : 0;
  let v = !n.r && C ? vils.get(C.v) : vils.get(G.realms[n.r] && G.realms[n.r].cap);
  if (!v || v.r !== n.r && !(C && v.id === C.v && !n.r)) v = [...vils.values()].find(q => q.r === n.r && !(C && q.id === C.v)); if (!v) return -1;
  const k = '_npc' + id; if (v[k] !== undefined && free(v[k])) return v[k];
  const dirs = [[[0, 1], [1, 1], [-1, 1]], [[-1, 0], [-1, -1], [-1, 1]], [[1, 0], [1, -1], [1, 1]]][papel];
  for (let r = 3; r < 10; r++) for (const [a, b] of [...dirs, [0, -1]]) { const x = (v.x | 0) + a * r, y = (v.y | 0) + b * r; if (inside(x, y) && free(at(x, y)) && !NPCS.some(w => w.id !== id && v['_npc' + w.id] === at(x, y))) return v[k] = at(x, y); }
  return -1;
}
const npcDist = (id, u) => { const i = npcSpot(id); return i < 0 ? 1e9 : Math.hypot(X(i) + .5 - u.x, Y(i) + .8 - u.y); };
function mainAdd(p, k, n) {
  const s = mainOf(p), q = MAIN[s.i]; if (s.on && q && q[0] === k && s.c < q[1]) { s.c = Math.min(q[1], s.c + n); if (s.c >= q[1]) tell(p, 'Missão principal cumprida! Volte a um general'); }
  for (const [id, m] of Object.entries(sideOf(p))) { const w = NPC[id] && NPC[id].q[m.i]; if (!m.on || !w || w[0] !== k || m.c >= w[1]) continue; m.c = Math.min(w[1], m.c + n); if (m.c >= w[1]) tell(p, `Missão cumprida! Volte: ${NPC[id].n}`); }
}
// x: 1 aceita, 2 recebe a recompensa
function mainCmd(p, u, x) {
  const s = mainOf(p), q = MAIN[s.i]; if (!q) return;
  const g = NPCS.find(n => !n.q && npcDist(n.id, u) <= GENERAL_R + 1); if (!g) return tell(p, 'Chegue perto de um general');
  if (recusa(p, g.r)) return;
  if (x === 1 && !s.on && u.lvl < q[3]) return tell(p, `Volte no nível ${q[3]}`);
  if (x === 1 && !s.on) { s.on = 1; s.c = 0; return tell(p, `Missão aceita: ${q[2]}`); }
  if (x !== 2 || !s.on || s.c < q[1]) return;
  const ouro = 60 + s.i * 30; p.gold += ouro; p.done = (p.done || 0) + 1; s.i++; s.c = 0; s.on = 0; reputa(p.id, g.r, 6); gain(u, 40 + u.lvl * 14); tell(p, `${g.n}: +${ouro} de ouro`);
}
// x = número do morador em NPCS * 10 + ação (1 aceita, 2 recebe)
function sideCmd(p, u, x) {
  const n = NPCS[x / 10 | 0], a = x % 10; if (!n || !n.q) return;
  if (npcDist(n.id, u) > GENERAL_R + 1) return tell(p, `Chegue perto: ${n.n}`);
  if (recusa(p, n.r)) return;
  const S = sideOf(p), s = S[n.id] || (S[n.id] = { i: 0, c: 0, on: 0 }), q = n.q[s.i]; if (!q) return;
  if (a === 1 && !s.on) { s.on = 1; s.c = 0; return tell(p, `Missão aceita: ${q[2]}`); }
  if (a !== 2 || !s.on || s.c < q[1]) return;
  if (n.r >= 0) reputa(p.id, n.r, 8);
  const ouro = (30 + s.i * 25) * (n.rei ? 4 : 1); p.gold += ouro; p.done = (p.done || 0) + 1; s.i++; s.c = 0; s.on = 0; gain(u, (25 + u.lvl * 8) * (n.rei ? 4 : 1)); tell(p, `${n.n}: +${ouro} de ouro`);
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
  if (c === 'trono' && (x === 1 || u.k === 0)) return tell(p, 'O trono dos Humanos é de Pedro e Gabrielle');
  if (c === 'trono') {
    if (isKing(u)) return; if (u.lvl < CLAIM_LVL) return tell(p, `Pede nível ${CLAIM_LVL} para disputar o trono`); if (G.t < (p.claim || 0)) return tell(p, 'Espere um pouco antes de tentar de novo'); p.claim = G.t + 600;
    const forte = units.reduce((m, w) => w !== u && w.k === u.k && w.hp > 0 && (w.lvl || 1) >= (m ? m.lvl || 1 : 0) ? w : m, null);
    if (forte && (forte.lvl || 1) >= u.lvl) return tell(p, `Só o campeão mais forte dos ${RACES[u.k].n} reina: supere ${forte.n} (nível ${forte.lvl || 1})`);
    G.realms[u.k].king = u.id; say(`${u.n}, o campeão mais forte, assume o trono dos ${RACES[u.k].n}`, RACES[u.k].col); return tell(p, 'Agora você é o rei');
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

// ---- Reino Central: todo mapa tem um, com rei e rainha (quase sempre Pedro e Gabrielle) ----
const ROYAL = ['Pedro', 'Gabrielle'];
const isRoyal = u => !!G.central && (G.central.king === u.id || G.central.queen === u.id);
function foundCentral() {
  let best = -1, bd = 1e9; for (let i = 0; i < W * SH; i++) { if (ter[i] < 3 || ter[i] > 7 || obj[i] === OB.CAMP) continue; const d = (X(i) - W / 2) ** 2 + (Y(i) - SH / 2) ** 2; if (d < bd) { bd = d; best = i; } }
  if (best < 0) return null; const near_ = vilNear(X(best), Y(best), 14); if (near_ && (near_.r === 0 || near_.r === FREE)) return near_;
  const perto = i => [...vils.values()].some(w => w.r !== 0 && w.r !== FREE && dist(X(i), Y(i), w.x, w.y) < SEDE_SEP);
  if (perto(best)) { let b2 = -1, d2 = 1e9; for (let i = 0; i < W * SH; i += 7) { if (ter[i] < 3 || ter[i] > 7 || obj[i] === OB.CAMP) continue; const d = (X(i) - W / 2) ** 2 + (Y(i) - SH / 2) ** 2; if (d < d2 && !perto(i)) { d2 = d; b2 = i; } } if (b2 >= 0) best = b2; }
  obj[best] = 0; const v = found(spawn(0, X(best), Y(best)), FREE); v.food = 60; v.wood = 40; for (const r of [0, 0, 1, 2, 0, 1]) spawn(r, X(best), Y(best), { v: v.id }); return v;
}
// cada povo tem a sua capital com rei e rainha. A dos humanos é o Reino Central, com Pedro e Gabrielle
const REAIS = [null, [['Sylas', 'Elrion', 'Faelar'], ['Aeris', 'Nimue', 'Liriel']], [['Borin', 'Durgan', 'Orik'], ['Hilda', 'Brunna', 'Dagny']], [['Grom', 'Urzak', 'Morg'], ['Shara', 'Urga', 'Grisha']]];
function capitalTick() {
  const C = G.central;
  for (let r = 0; r < 4; r++) {
    const q = G.realms[r]; let v = !r && C ? vils.get(C.v) : vils.get(q.cap);
    if (!v || (r && (v.r !== r || (C && v.id === C.v)))) { const c = [...vils.values()].filter(w => w.r === r && !(C && w.id === C.v)); if (!c.length) continue; v = c.reduce((a, b) => b.pop > a.pop ? b : a); }
    const sede = r && vils.get(q.sede); if (sede && sede.r === r) v = sede;
    q.cap = v.id; if (typeof fixaSedes === 'function') fixaSedes();
    ['king', 'queen'].forEach((role, i) => {
      const dono = !r && C ? C : q; let u = byId.get(dono[role]); if (!r && u && u.pl) u = null; // jogo salvo antes: o trono volta a Pedro e Gabrielle
      const trono = i || !r ? null : byId.get(q.king); if (dono === q && trono && trono.pl && trono.hp > 0) return;
      if (!u || u.hp <= 0 || (u.k !== r && !u.pl)) { if (G.t < (q['luto_' + role] || 0)) return; u = spawn(r, v.x, v.y, { v: v.id, age: 24, royal: i + 1 }); u.n = r ? q['n' + role] || pick(REAIS[r][i]) : ROYAL[i]; u.lvl = 8; u.st = u.st.map(n => n + 3); u.hp = maxHp(u); byId.set(u.id, u); }
      dono[role] = u.id;
      if (!r && !u.pl) fortalece(u);
      if (!r) u.n = ROYAL[i]; // nos humanos é sempre Pedro e Gabrielle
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
  for (const v of vils.values()) if (v.rei) monarcas.add(v.rei); // os menores também não abandonam a vila
}
// rei NPC morto volta em 10 minutos (a 1×: 20 ticks/s), se ninguém tiver tomado o trono. Rei jogador não entra
const VOLTA_REI = 12000;
const guardaRei = u => ({ t: G.t + VOLTA_REI, n: u.n, lvl: u.lvl, st: [...u.st], k: u.k });
const faltaRei = v => { const s = Math.max(0, Math.ceil((v.t - G.t) / 20)); return `${v.n} renasce em ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
function luto(u) {
  const C = G.central;
  for (let r = 0; r < 4; r++) for (const role of ['king', 'queen']) if (G.realms[r][role] === u.id || !r && C && C[role] === u.id) {
    const q = G.realms[r];
    if (u.pl) { q['luto_' + role] = G.t + YEAR * LUTO_ANOS; continue; }
    q['volta_' + role] = guardaRei(u); q['luto_' + role] = G.t + VOLTA_REI; say(`${u.n} caiu e renascerá em 10 minutos`, '#c9bfd6');
  }
  if (!u.pl) for (const v of vils.values()) if (v.rei === u.id) { v.volta = guardaRei(u); v.rei = 0; say(`${u.n}, rei de ${v.n}, renascerá em 10 minutos`, '#c9bfd6'); }
}
function renasce(v, town, royal) {
  const u = spawn(v.k, town.x, town.y, { v: town.id, age: 24, royal }); u.n = v.n; u.lvl = v.lvl; u.st = [...v.st]; u.hp = maxHp(u); byId.set(u.id, u); return u;
}
function renascerReis() {
  if (G.t % 20) return; const C = G.central;
  for (let r = 0; r < 4; r++) for (const role of ['king', 'queen']) {
    const q = G.realms[r], v = q['volta_' + role]; if (!v) continue;
    const atual = byId.get(!r && C ? C[role] : q[role]);
    if (atual && atual.hp > 0) { delete q['volta_' + role]; continue; } // o trono já tem dono
    if (G.t < v.t) continue;
    const c = [...vils.values()].filter(w => w.r === r), town = vils.get(!r && C ? C.v : q.cap) || c.sort((a, b) => b.pop - a.pop)[0]; if (!town) continue;
    const u = renasce(v, town, role === 'king' ? 1 : 2); q[role] = u.id; if (!r && C) { C[role] = u.id; fortalece(u); }
    delete q['volta_' + role]; delete q['luto_' + role]; say(`${u.n} renasceu e retomou o trono`, '#ffd23f');
  }
  for (const w of vils.values()) {
    const v = w.volta; if (!v) continue;
    if (byId.get(w.rei)?.hp > 0 || w.r !== v.k) { delete w.volta; continue; }
    if (G.t < v.t) continue;
    w.rei = renasce(v, w, 0).id; delete w.volta; say(`${v.n} renasceu e voltou a reinar em ${w.n}`, '#ffd23f');
  }
}
const abrigado = i => { for (const id of protegidas.keys()) { const v = vils.get(id); if (v && dist(X(i), Y(i), v.x, v.y) < 9) return true; } return !!muroEm(X(i), Y(i), 0); }; // dentro de muralha de pé a corrupção não entra
// ---- marcha contra o Rei do Mal: de tempos em tempos um povo, com rei e rainha, vai até a fronteira dele e retoma terra ----
const MARCHA_ANOS = 40, MARCHA_DURA = 1200, MARCHA_TROPA = 6;
function fronteira(x, y) { let best = -1, bd = 1e9; for (let i = 0; i < W * SH; i++) if (ter[i] === TER.DARK && od[i] === TAINT && !(G.evil && dist(X(i), Y(i), G.evil.x, G.evil.y) < 16)) { const d = (X(i) - x) ** 2 + (Y(i) - y) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
function marchaTick() {
  if (G.t % 40 || !G.events || !G.evil || G.dark || !villain() || (G.evil.pc || 0) < REIS_LUTAM) return;
  if (!G.nextMarcha) G.nextMarcha = year() + 10; if (year() < G.nextMarcha) return;
  G.nextMarcha = year() + MARCHA_ANOS;
  for (let n = 0; n < 4; n++) {
    const r = G.vezMarcha = ((G.vezMarcha ?? -1) + 1) % 4;
    for (const [id, pr] of protegidas) {
      if (pr !== r) continue; const v = vils.get(id), alvo = v ? fronteira(v.x, v.y) : -1; if (alvo < 0) continue;
      if (!find(at(v.x, v.y), r, j => dist(X(j), Y(j), X(alvo), Y(alvo)) < 4, N)) continue; // o mar barra o caminho
      const gente = units.filter(u => u.v === v.id && u.k === r && !u.pl && !u.av && u.age >= ADULT);
      const reis = gente.filter(u => monarcas.has(u.id)); if (!reis.length) continue;
      const tropa = gente.filter(u => !monarcas.has(u.id)).sort((a, b) => (b.job === 'soldado') - (a.job === 'soldado')).slice(0, MARCHA_TROPA);
      for (const u of [...reis, ...tropa]) { u.marcha = G.t + MARCHA_DURA; u.alvo = alvo; u.hp = maxHp(u); u.hun = 0; u.path = null; u.act = ''; u.raid = 0; u.trade = 0; }
      event(`Marcha contra o Rei do Mal: ${reis.map(u => u.n).join(' e ')} lideram os ${RACES[r].n}`, RACES[r].col); return;
    }
  }
}
// ---- cerco: os quatro povos mandam, aos poucos e um de cada vez, soldados contra o Rei do Mal, cada povo por um lado ----
const CERCO_CADA = 400, CERCO_TROPA = 4, CERCO_MAX = 10, CERCO_DURA = 9000, CERCO_DOMINIO = 20, GUERRA_TOTAL = 60, REIS_LUTAM = 80, PERTO_CIDADE = 22, LADOS = [[0, 3], [3, 0], [0, -3], [-3, 0]];
function cercoTick() {
  const E = G.evil, k = E && villain(); if (!k) return;
  const pc = E.pc || 0;
  if (G.t % 40 === 0) for (const u of units) if (monarcas.has(u.id) && !u.pl && u.hp > 0) { const v = vils.get(u.v); if (v && dist(v.x, v.y, k.x, k.y) < PERTO_CIDADE && dist(u.x, u.y, k.x, k.y) < PERTO_CIDADE) { u.foe = k.id; u.hunt = 80; u.path = null; u.act = ''; } }
  if (pc >= GUERRA_TOTAL && !E.guerra) { E.guerra = 1; event('O Rei do Mal dominou demais: todos os povos declaram guerra contra ele!', '#ff6f91'); }
  if (pc < CERCO_DOMINIO) { if (G.t % 40 === 0) for (const u of units) if (u.cerco !== undefined) { u.marcha = 0; delete u.cerco; u.path = null; u.act = ''; } return; }
  if (G.t % 40 === 0) for (const u of units) if (u.cerco !== undefined && u.marcha) { const [a, b] = LADOS[u.cerco]; u.alvo = at(Math.max(1, Math.min(W - 2, (k.x | 0) + a)), Math.max(1, Math.min(SH - 2, (k.y | 0) + b))); }
  if (G.t % CERCO_CADA || year() < 10) return;
  const r = G.vezCerco = ((G.vezCerco ?? -1) + 1) % 4;
  if (units.filter(u => u.k === r && u.marcha && u.cerco !== undefined).length >= (pc >= GUERRA_TOTAL ? CERCO_MAX * 1.6 : CERCO_MAX)) return;
  const casa = vils.get(!r && G.central ? G.central.v : G.realms[r].cap), v = casa && casa.r === r ? casa : [...vils.values()].filter(w => w.r === r).sort((a, b) => b.pop - a.pop)[0]; if (!v) return;
  const [a, b] = LADOS[r], alvo = at(Math.max(1, Math.min(W - 2, (k.x | 0) + a)), Math.max(1, Math.min(SH - 2, (k.y | 0) + b)));
  if (!find(at(v.x | 0, v.y | 0), r, j => dist(X(j), Y(j), k.x, k.y) < 6, N)) return; // o mar barra o caminho
  const gente = units.filter(u => u.v === v.id && u.k === r && !u.pl && !u.marcha && !u.party && !u.av && u.age >= ADULT && !monarcas.has(u.id));
  if (gente.length < 6) return; // a vila não fica vazia
  const tropa = gente.sort((a, b) => (b.job === 'soldado') - (a.job === 'soldado') || b.lvl - a.lvl).slice(0, Math.min(pc >= GUERRA_TOTAL ? CERCO_TROPA + 2 : CERCO_TROPA, gente.length - 5));
  if (pc >= REIS_LUTAM) tropa.push(...units.filter(u => u.v === v.id && u.k === r && !u.pl && !u.marcha && !u.eterno && monarcas.has(u.id)));
  for (const u of tropa) { u.cerco = r; u.marcha = G.t + CERCO_DURA; u.alvo = alvo; u.hp = maxHp(u); u.hun = 0; u.path = null; u.act = ''; u.raid = 0; u.trade = 0; u.fol = 0; }
  event(`${RACES[r].n} enviam tropas para cercar o Rei do Mal`, RACES[r].col);
}
// quem marcha vai até a fronteira, enfrenta os monstros que achar e devolve a terra à vida
function marchar(u, i) {
  if (!u.marcha) return false;
  if (G.t > u.marcha || !G.evil || u.hp < maxHp(u) * .4) { /* ferido, bate em retirada */ u.marcha = 0; delete u.cerco; u.path = null; u.act = ''; return false; }
  u.hun = 0; // a tropa leva mantimentos
  if (u.foe) return false;
  const x = X(u.alvo), y = Y(u.alvo);
  if (u.cerco !== undefined) { if (dist(u.x, u.y, x, y) > 2.5) return (u.act === 'marchar' && u.path) || go(u, find(i, u.k, j => dist(X(j), Y(j), x, y) < 2, N), 'marchar') || (u.marcha = 0, delete u.cerco, false); u.act = 'cercar'; u.path = null; return true; }
  if (dist(u.x, u.y, x, y) > 5) return u.act === 'marchar' && u.path ? false : go(u, find(i, u.k, j => dist(X(j), Y(j), x, y) < 4, N), 'marchar') || (u.marcha = 0, false);
  if ((G.t + u.id) % 40) return false;
  let limpos = 0; disc(u.x | 0, u.y | 0, 3, j => { if (limpos < 2 && ter[j] === TER.DARK && od[j] === TAINT) { limpos++; ter[j] = TER.GRASS; obj[j] = 0; od[j] = rnd() * 250; redraw(X(j), Y(j), 1); } });
  if (limpos) { terrDirty = true; puff(u.x, u.y - .5, '#ffe98a', 6, 1); } else { const a = fronteira(u.x, u.y); if (a >= 0) u.alvo = a; }
  return false;
}
// ---- reis menores: vilas longe da capital do seu povo têm um rei próprio, e o herói pode tomar o lugar dele ----
const LONGE = 30;
const PROVAS = [['madeira', 10, 'Junte 10 de madeira para a vila'], ['comida', 12, 'Junte 12 de comida para o povo'], ['monstro', 3, 'Derrote 3 monstros'], ['presente', 2, 'Presenteie 2 pessoas']];
const distante = v => { if (!v || v.r > 3 || G.central && G.central.v === v.id) return false; const c = vils.get(!v.r && G.central ? G.central.v : G.realms[v.r].cap); return !!c && c.id !== v.id && dist(v.x, v.y, c.x, c.y) > LONGE; };
const reiMenor = u => { if (u.k > 3) return false; for (const v of vils.values()) if (v.rei === u.id) return true; return false; };
function reisMenores() {
  if (G.t % 40) return;
  for (const v of vils.values()) {
    if (!distante(v)) { v.rei = 0; delete v.volta; continue; }
    const k = v.rei && byId.get(v.rei); if (k && k.hp > 0 && k.k === v.r && (k.pl || k.v === v.id)) continue;
    if (v.volta) { v.rei = 0; continue; } // trono vago até o rei renascer
    const a = units.filter(u => u.v === v.id && u.k === v.r && !u.pl && !u.av && u.age >= ADULT && !monarcas.has(u.id)); v.rei = a.length ? a.reduce((x, y) => y.lvl * 2 + y.st[5] > x.lvl * 2 + x.st[5] ? y : x).id : 0;
  }
}
// x = id da vila * 10 + ação (1 pedir para ser rei, 2 assumir o trono)
function coroaCmd(p, u, x) {
  const v = vils.get(x / 10 | 0), a = x % 10; if (!distante(v) || v.rei === u.id) return;
  if (u.k !== v.r) return tell(p, 'Só alguém desse povo pode reinar aqui'); if (dist(u.x, u.y, v.x, v.y) > 10) return tell(p, `Vá até ${v.n}`);
  const T = G.trono || (G.trono = {}), s = T[p.id];
  if (a === 1) { T[p.id] = { v: v.id, i: 0, c: 0 }; return tell(p, `Prove seu valor: ${PROVAS[0][2]}`); }
  if (a !== 2 || !s || s.v !== v.id || s.i < PROVAS.length) return;
  delete T[p.id]; v.rei = u.id; say(`${u.n} é o novo rei de ${v.n}`, '#ffd23f'); gain(u, 60 + u.lvl * 14); tell(p, `Agora você reina em ${v.n}`);
}
function provaAdd(p, k, n) {
  const s = G.trono && G.trono[p.id], q = s && PROVAS[s.i]; if (!q || q[0] !== k) return; s.c += n; if (s.c < q[1]) return;
  s.i++; s.c = 0; tell(p, s.i < PROVAS.length ? `Prova cumprida. Próxima: ${PROVAS[s.i][2]}` : 'Todas as provas cumpridas! Volte à vila e assuma o trono');
}
// ---- vilas tomadas pelo Rei do Mal: ficam guardadas por monstros até um herói retomar ----
const dominada = v => { let n = 0, t = 0; disc(v.x | 0, v.y | 0, 3, j => { t++; if (ter[j] === TER.DARK && od[j] === TAINT) n++; }); return n * 2 > t; };
function tomaVila(v) {
  const L = G.tomadas || (G.tomadas = []); if (v.r > 3 && v.r !== FREE) return;
  const t = { id: v.id, x: v.x | 0, y: v.y | 0, n: v.n, r: v.r }; L.push(t);
  for (const p of PL.values()) { const u = byId.get(p.uid); if ((u ? u.v : p.home) === v.id) { p.exilio = 1; tell(p, `${v.n}, a sua vila, foi dominada. Quando cair, você pode nascer em outro povo`); } }
  for (let n = 0; n < 6; n++) { const x = t.x + (rnd() * 7 - 3 | 0), y = t.y + (rnd() * 5 - 2 | 0); spawn(pick([K.SKEL, K.SKEL, K.BLACKWOLF, K.DEMON]), x, y, { guarda: t.id, home: [t.x, t.y] }); }
  t.tot = totemDominio(t.x, t.y, t.id).id;
  event(`O Rei do Mal dominou ${t.n}! Destrua o totem para retomar a vila`, '#c04dff');
}
function retomaVila(t) {
  G.tomadas.splice(G.tomadas.indexOf(t), 1); const E = G.evil;
  disc(t.x, t.y, 16, j => { if (ter[j] === TER.DARK && od[j] === TAINT && !(E && dist(X(j), Y(j), E.x, E.y) < 12)) { ter[j] = TER.GRASS; obj[j] = obj[j] === OB.RUIN ? OB.RUIN : 0; od[j] = rnd() * 250; } });
  if (E) E.r = Math.max(CASTLE + 3, E.r - 8); if (G.dark) delete G.dark.taken[t.id];
  const raca = t.r === FREE ? 0 : t.r, v = found(spawn(raca, t.x, t.y), t.r); v.n = t.n; v.food = 40; v.wood = 20;
  disc(t.x, t.y, 9, j => { if (obj[j] === OB.RUIN) { obj[j] = OB.HOUSE; od[j] = raca; own[j] = v.id; } }); claim(v, at(t.x, t.y), 8);
  for (let n = 0; n < 7; n++) spawn(raca, t.x, t.y, { v: v.id, age: ADULT + 4, st: rollStats(raca), trait: pick(Object.keys(TRAITS)) });
  redraw(t.x, t.y, 17); terrDirty = true; event(`${t.n} foi retomada! O domínio do mal recuou`, '#8fd14f');
}
function dominioTick() {
  if (G.t % 20) return;
  for (const v of [...vils.values()]) if (!protegidas.has(v.id) && dominada(v)) { tomaVila(v); for (const u of units) if (u.v === v.id) u.v = 0; vils.delete(v.id); for (let i = 0; i < N; i++) if (own[i] === v.id) own[i] = 0; terrDirty = true; }
  for (const t of [...(G.tomadas || [])]) {
    const perto = heroes().filter(h => dist(h.u.x, h.u.y, t.x, t.y) < 10); if (!perto.length) continue;
    if (units.some(u => u.hp > 0 && (u.guarda === t.id || u.mal && dist(u.x, u.y, t.x, t.y) < 10))) continue;
    retomaVila(t); for (const { p, u } of perto) { p.gold += 120; quest(u, 'retoma'); gain(u, 80 + u.lvl * 14); tell(p, `Você retomou ${t.n}! +120 de ouro`); }
  }
}
// reis e rainhas só saem do reino para a guerra ou para a marcha
function ficaNoReino(u, i) {
  if (u.pl || u.raid || u.marcha || u.ex || !monarcas.has(u.id)) return false;
  u.fol = 0; u.trade = 0; const v = vils.get(u.v); if (!v || dist(u.x, u.y, v.x, v.y) <= REINO_R) return false;
  u.foe = 0; return !(u.act === 'voltar' && u.path) && go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 4, N), 'voltar');
}
// a capital protegida ganha moradores aos poucos, até um limite
function repovoa(v) {
  const r = protegidas.get(v.id); if (r === undefined || G.t % 300 || v.pop >= MORADORES || units.length >= MAXPOP + 140) return;
  spawn(r, v.x, v.y, { v: v.id, age: ADULT, st: rollStats(r), trait: pick(Object.keys(TRAITS)), story: [[year(), `Chegou a ${v.n}`]] });
}
// Pedro e Gabrielle são muito fortes (mas podem morrer)
function fortalece(u) { u.age = 24; u.hun = 0; u.sick = 0; if (u.eterno) return; u.eterno = 1; u.lvl = 50; u.st = [40, 40, 30, 30, 30, 20]; u.hp = maxHp(u); }
// trocar o nome de um rei ou rainha: o dono do mapa troca qualquer um; os outros, só os do próprio povo
function rename(p, x) {
  const [id, ...resto] = String(x).split(':'), u = byId.get(+id), n = resto.join(':').replace(/[<>]/g, '').trim().slice(0, 14); if (!u || !n) return;
  const C = G.central;
  for (let r = 0; r < 4; r++) for (const role of ['king', 'queen']) if (G.realms[r][role] === u.id || (!r && C && C[role] === u.id)) {
    if (!r) return tell(p, 'Pedro e Gabrielle não mudam de nome');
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
