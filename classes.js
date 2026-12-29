// Classes do RPG: atributos, três habilidades que sobem de nível, armaduras e grupos. Números aqui.
const CLASSES = { // mod: Vida, Força, Defesa, Inteligência, Agilidade, Carisma
  guerreiro: { n: 'Guerreiro', d: 'Aguenta muito e bate de perto', mod: [4, 4, 3, 0, 0, 0], wp: 2, sk: [['Golpe giratório', 'Acerta todos ao redor', 2], ['Investida', 'Avança derrubando o que encontra', 3], ['Grito de guerra', 'Protege e enfurece o grupo', 5]] },
  arqueiro: { n: 'Arqueiro', d: 'Ataca de longe e anda rápido', mod: [0, 1, 0, 0, 4, 0], wp: 3, range: 4.5, sk: [['Tiro certeiro', 'Flecha forte a longa distância', 2], ['Chuva de flechas', 'Acerta vários inimigos', 3], ['Armadilha', 'Prende quem estiver por perto', 4]] },
  mago: { n: 'Mago', d: 'Magia poderosa, corpo frágil', mod: [-1, -2, 0, 6, 0, 0], wp: 9, range: 4.5, magic: 1, sk: [['Bola de fogo', 'Explode no alvo e em volta', 3], ['Nevasca', 'Congela e fere ao redor', 4], ['Meteoro arcano', 'Destrói todos os inimigos à vista', 5]] },
  clerigo: { n: 'Clérigo', d: 'Cura e protege o grupo', mod: [2, 0, 2, 3, 0, 3], wp: 10, magic: 1, sk: [['Curar', 'Cura o aliado mais ferido', 3], ['Bênção', 'Escudo para os aliados', 4], ['Milagre', 'Cura todo o grupo de uma vez', 5]] },
  necromante: { n: 'Necromante', d: 'Rouba vida e comanda mortos', mod: [1, -1, 0, 5, 0, -3], wp: 11, range: 3.5, magic: 1, sk: [['Drenar vida', 'Tira saúde do inimigo para você', 2], ['Erguer mortos', 'Esqueletos lutam por você', 5], ['Praga sombria', 'Fere todos ao redor e cura você', 4]] },
  invocador: { n: 'Invocador', d: 'Luta com criaturas chamadas', mod: [1, -1, 0, 4, 0, 3], wp: 9, range: 3.5, magic: 1, sk: [['Chamar lobo', 'Um lobo negro luta ao seu lado', 4], ['Espíritos', 'Fantasmas atacam por você', 5], ['Chamar golem', 'Um golem gigante defende o grupo', 5]] },
  assassino: { n: 'Assassino', d: 'Rápido, letal e difícil de ver', mod: [0, 3, -2, 0, 5, 0], wp: 8, sk: [['Golpe pelas costas', 'Surge atrás do inimigo', 2], ['Sumir nas sombras', 'Ninguém vê você por um tempo', 4], ['Execução', 'Acaba com um inimigo enfraquecido', 3]] }
};
const MAXRANK = 5, SLOT_LVL = [1, 5, 10];
// a habilidade principal é sorteada na criação: ela vem liberada e as outras duas abrem depois, na ordem
const needLevel = (slot, rank, main = 0) => SLOT_LVL[slot === main ? 0 : slot < main ? slot + 1 : slot] + (rank - 1) * 3; // nível do personagem pedido para cada nível da habilidade
const ARMORS = [ // defesa, mod de atributos, preço (0 = só em masmorra), cor
  { n: 'Roupa comum', def: 0, price: null }, { n: 'Couro', def: 3, mod: [1, 0, 0, 0, 1, 0], price: 40, col: '#a5764a' }, { n: 'Cota de malha', def: 6, mod: [2, 0, 0, 0, -1, 0], price: 110, col: '#9aa3b5', helm: 'mail' },
  { n: 'Armadura de placas', def: 11, mod: [4, 1, 0, 0, -2, 0], price: 480, col: '#dfe6f0', helm: 'plate' }, { n: 'Manto arcano', def: 2, mod: [0, 0, 0, 6, 0, 1], price: 130, col: '#6a48c8', helm: 'hat' }, { n: 'Capa das sombras', def: 3, mod: [0, 1, 0, 0, 5, 0], price: 130, col: '#2e2844', helm: 'hood' },
  { n: 'Armadura de dragão', def: 17, mod: [8, 3, 0, 2, 0, 2], price: 0, col: '#c23b4e', helm: 'dragon' },
  { n: 'Gibão de ladino', def: 4, mod: [0, 0, 0, 0, 3, 0], price: 70, col: '#2f6b4f', helm: 'hood' }, { n: 'Brigantina', def: 8, mod: [3, 0, 1, 0, 0, 0], price: 340, col: '#8a3b2e', helm: 'mail' },
  { n: 'Escamas de aço', def: 13, mod: [4, 2, 0, 0, -1, 0], price: 600, col: '#4f7d9c', helm: 'plate' }, { n: 'Manto das sombras', def: 5, mod: [0, 0, 0, 3, 3, 0], price: 400, col: '#2b2440', helm: 'hood' },
  { n: 'Armadura élfica', def: 10, mod: [1, 0, 0, 3, 3, 2], price: 640, col: '#7fc9a0', helm: 'mail' },
  { n: 'Armadura do Rei', def: 16, mod: [5, 2, 2, 1, -1, 4], price: 7000, col: '#e8b92e', helm: 'plate' }, { n: 'Manto celestial', def: 8, mod: [0, 0, 1, 8, 2, 3], price: 6000, col: '#4fa8ff', helm: 'hat' },
  { n: 'Armadura da fênix', def: 15, mod: [6, 4, 1, 0, 1, 0], price: 7500, col: '#ff6a2b', helm: 'dragon' }
];
// peças por tier: 7 peças × 10 materiais, geradas daqui (no fim da lista). Cada peça tem defesa e preço por tier
const TIERS_A = [['Linho', 2, 100, '#e9dcc0'], ['Couro', 3, 220, '#a5764a'], ['Bronze', 4, 420, '#cd8a4a'], ['Ferro', 6, 720, '#9aa3b5'], ['Aço', 8, 1100, '#c9d4e6'], ['Prata', 10, 1700, '#e8f0ff'], ['Ouro', 12, 2600, '#ffd23f'], ['Mithril', 14, 3800, '#6fe8d8'], ['Obsidiana', 16, 5500, '#4a3f5c'], ['Dracônico', 18, 7000, '#ff3b5c']]; // material, defesa, preço (0 = só em masmorra), cor
const PIECES_A = [ // peça, ajuste de defesa, mod base (vit, for, def, int, agi, car), é elmo
  ['Elmo', 0, [0, 0, 1, 0, 0, 0], 1], ['Peitoral', 1, [2, 1, 0, 0, 0, 0]], ['Calça', 0, [1, 0, 0, 0, 1, 0]], ['Bota', -1, [0, 0, 0, 0, 2, 0]], ['Luva', -1, [0, 1, 0, 0, 0, 1]], ['Escudo', 2, [1, 0, 2, 0, 0, 0]], ['Manto', -1, [0, 0, 0, 2, 0, 2]]];
const shade = (h, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
ARMORS.push(...PIECES_A.flatMap(([base, adj, mod, helm]) => TIERS_A.map(([m, def, price, col], t) => ({ n: `${base} de ${m}`, base, def: def + adj, mod: mod.map(v => Math.round(v * (1 + t * .3))), price, col, dr: [col, shade(col, 1.25), shade(col, .7)], ...(helm ? { helm: t < 2 ? 'hood' : t < 6 ? 'mail' : 'plate' } : {}) }))));
// lendária: só cai de chefes, masmorras e eventos (sells() não vende)
ARMORS.push({ n: 'Armadura de Sauron', def: 22, mod: [6, 4, 0, 3, 0, -4], price: 9000, col: '#2a1f16', dr: ['#2a1f16', '#4a3524', '#a02020'], helm: 'dragon', leg: 1, d: 'Lendária: forjada no Monte da Perdição' });
// colares (nk) e anéis (rg): guardam o índice + 1 no personagem, 0 = nenhum
const JEWELRY = [
  { n: 'Colar de ferro', ico: 'necklace', slot: 'n', mod: [0, 1, 0, 0, 0, 0], price: 60, col: '#c9ced8' }, { n: 'Colar de prata', ico: 'amulet', slot: 'n', mod: [0, 0, 0, 2, 0, 1], price: 140, col: '#e8f0ff' },
  { n: 'Anel de ouro', ico: 'ring', slot: 'r', mod: [0, 0, 0, 0, 0, 2], price: 80, col: '#ffd23f' }, { n: 'Anel de mithril', ico: 'band', slot: 'r', mod: [1, 1, 1, 1, 1, 1], price: 260, col: '#6fe8d8' },
  { n: 'Colar de esmeralda', ico: 'amulet', slot: 'n', mod: [0, 0, 3, 0, 0, 1], price: 200, col: '#2fd68a' }, { n: 'Anel de rubi', ico: 'ring2', slot: 'r', mod: [3, 0, 1, 0, 0, 0], price: 200, col: '#ff3b5c' }, { n: 'Anel de safira', ico: 'ring', slot: 'r', mod: [0, 0, 0, 3, 1, 0], price: 200, col: '#3b7bff' },
  { n: 'Anel de ametista', ico: 'ring2', slot: 'r', mod: [0, 0, 1, 2, 2, 0], price: 160, col: '#b05cff' }, { n: 'Colar de pérolas', ico: 'pearls', slot: 'n', mod: [0, 0, 1, 2, 0, 3], price: 190, col: '#ffe9f2' },
  { n: 'Amuleto do lobo', ico: 'fang', slot: 'n', mod: [2, 3, 0, 0, 1, 0], price: 230, col: '#f4ecd8' }, { n: 'Anel de topázio', ico: 'ring', slot: 'r', mod: [0, 3, 0, 0, 2, 0], price: 180, col: '#ffa020' },
  { n: 'Anel do dragão', ico: 'dragonring', slot: 'r', mod: [5, 4, 2, 0, 0, 2], price: 900, col: '#ff3b3b' }, { n: 'Amuleto da fênix', ico: 'phoenix', slot: 'n', mod: [0, 0, 5, 4, 0, 3], price: 1000, col: '#ff7a1f' },
  { n: 'Colar das estrelas', ico: 'stars', slot: 'n', mod: [0, 0, 2, 6, 2, 4], price: 1100, col: '#8fd0ff' },
  // lendários (só caem). Efeitos passivos em sim.js live: sumir = invisível fora de combate; idade = fator de envelhecimento; cura = recuperação de vida; cansaco = fome menor
  { n: 'Um Anel', ico: 'ring', slot: 'r', mod: [0, 4, 0, 0, 2, -3], price: 9000, col: '#f0c040', leg: 1, sumir: 1, idade: .5 }, // amplia a força, corrompe o carisma
  { n: 'Anel de Vilya', ico: 'band', slot: 'r', mod: [2, 0, 2, 6, 0, 2], price: 8000, col: '#9fd8ff', leg: 1, cura: 2 }, // o mais poderoso dos três élficos
  { n: 'Anel de Narya', ico: 'dragonring', slot: 'r', mod: [1, 5, 0, 2, 1, 1], price: 8000, col: '#ff6a2b', leg: 1, cansaco: 1 }, // fogo: coragem e sem cansaço
  { n: 'Anel de Nenya', ico: 'stars', slot: 'r', mod: [5, 0, 5, 0, 0, 2], price: 8000, col: '#e8f8ff', leg: 1, cura: 1, idade: .7 }, // água: protege e preserva
  { n: 'Anel dos Nazgûl', ico: 'ring2', slot: 'r', mod: [0, 6, 3, 0, 0, -3], price: 7500, col: '#2a2a3a', leg: 1, idade: .5 } // vida prolongada e corrupção
];
const gearMod = (u, i) => !(u.ar || u.nk || u.rg || u.buff || u.pfor || u.pdef) ? 0 : (u.ar ? (ARMORS[u.ar].mod || [])[i] || 0 : 0) + (u.nk ? JEWELRY[u.nk - 1].mod[i] : 0) + (u.rg ? JEWELRY[u.rg - 1].mod[i] : 0) + (u.buff ? u.buff.mod[i] : 0) + (i === 1 && u.pfor > G.t || i === 2 && u.pdef > G.t ? 8 : 0);
const stat = (u, i) => Math.max(1, u.st[i] + gearMod(u, i));
function setClass(u, cls, prog) {
  const C = CLASSES[cls]; if (!C) return;
  const kept = prog && prog.cls === cls; u.cls = cls; u.main = kept ? prog.main || 0 : rnd() * 3 | 0; u.rank = kept ? [...prog.rank] : [0, 1, 2].map(n => +(n === u.main)); u.cp = prog && prog.cls === cls ? prog.cp : 1; u.ccd = [0, 0, 0];
  if (!u.classed) { u.st = u.st.map((v, i) => Math.max(1, v + C.mod[i])); u.classed = 1; }
}
function upgrade(p, u, s) {
  if (!u.cls || s < 0 || s > 2) return; const r = u.rank[s] + 1;
  if (r > MAXRANK) return tell(p, 'Essa habilidade já está no máximo'); if (!u.cp) return tell(p, 'Sem pontos de habilidade. Suba de nível');
  if (u.lvl < needLevel(s, r, u.main)) return tell(p, `Pede nível ${needLevel(s, r, u.main)} do personagem`);
  u.cp--; u.rank[s] = r; puff(u.x, u.y - .6, '#8df0d0', 10, 1); tell(p, `${CLASSES[u.cls].sk[s][0]} agora é nível ${r}`);
}
function castClass(u, s) {
  const C = CLASSES[u.cls], rank = u.rank[s], m = 1 + .25 * (rank - 1), power = (6 + stat(u, 3) * .55 + u.lvl * 1.3) * m, atk = atkOf(u) * m, c = u.cls;
  const aim = u.pl && PL.get(u.pl) ? PL.get(u.pl).target : 0;
  const foes = r => units.filter(w => w.hp > 0 && hostile(u, w) && dist(u.x, u.y, w.x, w.y) < r).sort((a, b) => (b.id === aim) - (a.id === aim) || dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y));
  const friends = r => units.filter(w => w.hp > 0 && (w === u || u.party && w.party === u.party || w.ally === u.id || w.k < 4 && !isMon(u.k) && !hostile(u, w)) && dist(u.x, u.y, w.x, w.y) < r);
  
  const hit = (w, d) => { tg.push(w); conflict(u, w); const q = w.k < 4 ? 10 / (10 + stat(w, 2) * .4 + (ARMORS[w.ar || 0].def)) : 1; hurt(w, d * q); if (w.hp <= 0) kill(u, w); };
  const one = (r, f) => { const w = foes(r)[0]; if (!w) return false; tg.push(w); f(w); return true; };
  const all = (r, f, n = 99) => { const l = mark(foes(r).slice(0, n)); l.forEach(f); return l.length > 0; };
  const call = (k, n, secs) => { units.forEach(w => { if (w.ally === u.id && !w.pet && w.k === k) w.hp = 0; }); summon(u, k, n, secs); for (const w of units) if (w.ally === u.id && !w.pet && w.k === k) w.hp = maxHp(w) * m; return true; };
  
  let ok = true; const tg = [], from = { x: u.x, y: u.y }, mark = l => (tg.push(...l), l);
  if (c === 'guerreiro') {
    if (s === 0) ok = all(2.2, w => { hit(w, atk * 1.5); puff(w.x, w.y - .4, '#fff5d6', 6, 1); });
    else if (s === 1) { const p = u.pl && PL.get(u.pl); let a = p ? +p.x || 0 : 0, b = p ? +p.y || 0 : 0; if (Math.hypot(a, b) < .2) a = u.dir ? -1 : 1; const q = Math.hypot(a, b), seen = new Set(); for (let n = 0; n < 8 + rank; n++) { const x = u.x + a / q * .5, y = u.y + b / q * .5; if (!inside(x, y) || !walk(at(x, y), u.k)) break; u.x = x; u.y = y; puff(x, y - .3, '#e8404f', 2); for (const w of units) if (!seen.has(w) && hostile(u, w) && Math.hypot(w.x - x, w.y - y) < 1.4) { seen.add(w); hit(w, atk * 1.7); aplica(w, 'atord', 1); w.frozen = G.t + 20; } } }
    else { mark(friends(5)).forEach(w => { w.shield = G.t + 40 + rank * 15; w.rage = G.t + 80 + rank * 20; puff(w.x, w.y - .5, '#ffb02e', 6, .8); }); }
  } else if (c === 'arqueiro') {
    if (s === 0) ok = one(8.5, w => { hit(w, atk * 2.4); });
    else if (s === 1) ok = all(8, w => { hit(w, atk * 1.2); }, 3 + rank);
    else ok = all(5, w => { w.frozen = G.t + 50 + rank * 14; puff(w.x, w.y, '#c9a15a', 8, .3); hit(w, atk * .5); });
  } else if (c === 'mago') {
    if (s === 0) ok = one(7.5, w => { const x = w.x, y = w.y; for (const q of foes(12)) if (Math.hypot(q.x - x, q.y - y) < 1.8) hit(q, power * 1.4); if (y < SH) ignite(at(x, y), 20); for (const q of foes(12)) if (Math.hypot(q.x - x, q.y - y) < 1.8) aplica(q, 'queim', 4, power * .15, u); puff(x, y - .4, '#ff8a2b', 14, 2); });
    else if (s === 1) { ok = all(6, w => { aplica(w, 'gelo', (40 + rank * 10) / 20); w.frozen = G.t + 40 + rank * 10; hit(w, power * 1.2); }); if (ok) for (let n = 0; n < 40; n++) puff(u.x + rnd() * 12 - 6, u.y + rnd() * 10 - 5, '#ffffff', 1, .5); }
    else ok = all(10, w => { puff(w.x, w.y - .5, '#ff8a2b', 14, 2); if (w.y < SH) ignite(at(w.x, w.y), 20); hit(w, power * 3); G.shake = 10; });
  } else if (c === 'clerigo') {
    if (s === 0) { if (reviver(u, 6, 1)) return true; const w = friends(6).filter(w => w.hp < maxHp(w) * .95).sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b))[0]; if (!w) return false; tg.push(w); aplica(w, 'regen', 4, maxHp(w) * (.02 + .004 * rank), u); w.hp = Math.min(maxHp(w), w.hp + power * 2); w.sick = 0; puff(w.x, w.y - .5, '#8fe36a', 12, 1); gain(u, 2); }
    else if (s === 1) { mark(friends(6)).forEach(w => { w.shield = G.t + 40 + rank * 20; puff(w.x, w.y - .5, '#ffe98a', 6, .8); }); }
    else { const n = reviver(u, 8, 9), l = friends(8).filter(w => w.hp < maxHp(w) * .9); ok = n > 0 || l.length > 0; mark(l).forEach(w => { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * (.5 + .1 * rank)); w.sick = 0; w.hun = 0; puff(w.x, w.y - .5, '#ffffff', 10, 1); }); }
  } else if (c === 'necromante') {
    if (s === 0) ok = one(5.5, w => { u.hp = Math.min(maxHp(u), u.hp + power * .8); hit(w, power * 1.2); });
    else if (s === 1) ok = call(K.SKEL, 1 + rank, 25 + rank * 3);
    else ok = all(5.5, w => { aplica(w, 'mald', 5); hit(w, power * 1.3); u.hp = Math.min(maxHp(u), u.hp + power * .4); puff(w.x, w.y - .5, '#a5d84f', 10, .8); });
  } else if (c === 'invocador') {
    ok = s === 0 ? call(K.BLACKWOLF, rank > 3 ? 2 : 1, 30) : s === 1 ? call(K.GHOST, 1 + (rank >> 1), 25) : call(K.GOLEM, 1, 20 + rank * 4);
  } else if (c === 'assassino') {
    if (s === 0) ok = one(6, w => { const x = w.x + (w.x > u.x ? .8 : -.8); puff(u.x, u.y - .4, '#4a4260', 8, 1); if (inside(x, w.y) && walk(at(x, w.y), u.k)) { u.x = x; u.y = w.y; u.path = null; } u.dir = w.x < u.x ? 2 : 0; hit(w, atk * 2.6); puff(w.x, w.y - .4, '#e8404f', 8, 1); });
    else if (s === 1) { u.hidden = G.t + 60 + rank * 24; puff(u.x, u.y - .4, '#4a4260', 14, 1); for (const w of units) if (w.foe === u.id) w.foe = 0; }
    else ok = one(2.6, w => { const low = w.hp < maxHp(w) * (.2 + .05 * rank) && !w.boss && !w.pl; if (low) { w.hp = 0; kill(u, w); puff(w.x, w.y - .4, '#e8404f', 20, 2); } else hit(w, atk * 1.8); });
  }
  if (ok && (s === 1 && c === 'necromante' || c === 'invocador')) mark(units.filter(w => w.ally === u.id && w.hp > 0));
  if (ok) spellFx(c + s, u, from, tg);
  if (ok) { u.hit = G.t; if (!(c === 'assassino' && s === 1)) u.hidden = 0; } return ok;
}
function useClass(p, u, s) {
  if (!u.cls || s < 0 || s > 2) return;
  if (u.wp === ESPADA) { // a Espada de Malakar troca as habilidades por entidades
    const [n, bicho, quantos, cd] = INVOCA[s], k = K[bicho]; if ((u.ccd[s] || 0) > G.t || !enough(p, u, CLASS_COST[s])) return;
    const mp = mpOf(u); units.forEach(w => { if (w.ally === u.id && !w.pet && w.k === k) w.hp = 0; }); summon(u, k, quantos, 30); u.mp = mp - CLASS_COST[s]; u.ccd[s] = G.t + cd * 20; quest(u, 'magia'); vfx('circle', u.x, u.y, '#c04dff', { t: 40 }); return tell(p, n);
  } if (!u.rank[s]) return tell(p, `Libere no nível ${needLevel(s, 1, u.main)} usando um ponto`); if ((u.ccd[s] || 0) > G.t) return;
  const A = CLASSES[u.cls].sk[s];
  if (!enough(p, u, CLASS_COST[s])) return;
  const mp = mpOf(u); if (castClass(u, s)) u.mp = mp - CLASS_COST[s], quest(u, 'magia'), u.ccd[s] = G.t + Math.max(2, A[2] * (1 - .07 * (u.rank[s] - 1))) * 20; else { u.ccd[s] = G.t + 10; tell(p, `${A[0]}: ninguém ao alcance`); }
}
// ---- grupos ----
const PARTY_MAX = 5; // jogadores e NPCs somados
const members = key => units.filter(w => w.party === key && w.hp > 0);
function leaveParty(u) { u.party = ''; u.fol = 0; }
function groupAction(p, u) {
  const w = p.npc || playerNear(u) || near(u, 2.6, w => w.k < 4 && !w.ally && !w.den && w.hp > 0); if (!w) return tell(p, 'Chegue perto de alguém para chamar para o grupo');
  if (u.party && w.party === u.party) { if (u.party !== p.id) { p.party = ''; u.party = ''; return tell(p, 'Você saiu do grupo'); } if (w.pl) { const q = PL.get(w.pl); if (q) { q.party = ''; tell(q, 'Você foi removido do grupo'); } } leaveParty(w); return tell(p, `${w.n} saiu do grupo`); }
  if (w.pl) return askPlayer(p, u, w, 'grupo');
  if (ehReal(w)) return tell(p, 'Reis e rainhas não entram em grupos'); if (w.ex) return tell(p, `${w.n} já está num exército`);
  const key = u.party || p.id; if (members(key).length >= PARTY_MAX) return tell(p, 'O grupo está cheio'); if (w.age < ADULT) return tell(p, `${w.n} ainda é criança`); if (w.party && !(w.av && w.party.startsWith('av:'))) return tell(p, `${w.n} já está em outro grupo`);
  if (rnd() > .35 + stat(u, 5) * .03 + (w.like || 0) + (w.av ? .3 : 0) + (w.k === u.k ? .15 : 0)) return tell(p, `${w.n} recusou. Um presente ajuda`);
  const duo = w.av && w.party ? members(w.party).filter(q => q !== w) : [];
  p.party = u.party = key; w.party = key; for (const q of duo) q.party = members(key).length < PARTY_MAX ? key : ''; w.raid = 0; w.trade = 0; w.path = null; w.act = ''; if (!w.cls) setClass(w, pick(Object.keys(CLASSES))); if (!w.av) w.rank = [0, 1, 2].map(n => +(n === w.main || n === (w.main + 1) % 3)); w.hp = maxHp(w);
  if (w.k !== u.k) shift(u.k, w.k, 4); quest(u, 'recruta'); tell(p, `${w.n} entrou no grupo: ${CLASSES[w.cls].n.toLowerCase()}`);
}
// companheiro do grupo: segue o jogador e usa as habilidades da classe
function companion(u, i) {
  if (u.party.startsWith('av:')) return false; // grupo de aventureiros: ver aventureiros.js
  const p = PL.get(u.party), lead = p && byId.get(p.uid) || [...PL.values()].filter(q => q.party === u.party).map(q => byId.get(q.uid)).find(Boolean);
  if (!lead) { if (!p) leaveParty(u); return false; }
  if (lead.pl && (G.t + u.id) % 20 === 0) compTick(u, lead);
  if (dist(u.x, u.y, lead.x, lead.y) > 26 || (u.y >= UY) !== (lead.y >= UY)) { u.x = lead.x; u.y = lead.y; u.path = null; return true; }
  if (dist(u.x, u.y, lead.x, lead.y) > 2.5 && go(u, find(i, u.k, j => dist(X(j) + .5, Y(j) + .5, lead.x, lead.y) < 1.8, 700), 'seguir', 2)) return true;
  u.act = 'seguir'; u.w = 5; u.path = null; return true;
}
function companionCast(u) { if (!u.cls || u.pl || !u.party) return; for (const s of [2, 1, 0]) if (u.rank[s] && !((u.ccd || (u.ccd = [0, 0, 0]))[s] > G.t) && castClass(u, s)) { u.ccd[s] = G.t + CLASSES[u.cls].sk[s][2] * 90; return; } }
