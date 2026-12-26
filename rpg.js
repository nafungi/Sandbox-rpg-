// RPG: heróis, armas, ouro, masmorras e os poderes do jogador Deus. Mude os números aqui.
const WEAPONS = [ // nome, ataque, alcance, preço em ouro (0 = só em masmorra)
  { n: 'Punhos', atk: 0, price: null }, { n: 'Adaga', atk: 2, price: 25 }, { n: 'Espada', atk: 4, price: 70 }, { n: 'Arco', atk: 3, range: 4.5, price: 110 },
  { n: 'Machado de guerra', atk: 7, price: 300 }, { n: 'Cajado arcano', atk: 6, range: 5, price: 440, magic: 1 }, { n: 'Lâmina rúnica', atk: 11, price: 0 }, { n: 'Presa do dragão', atk: 16, range: 2, price: 0 },
  { n: 'Adagas gêmeas', atk: 6, price: 130 }, { n: 'Varinha', atk: 3, range: 4, price: 60, magic: 1 }, { n: 'Cetro sagrado', atk: 5, price: 140, magic: 1 }, { n: 'Grimório', atk: 8, range: 4.5, price: 400, magic: 1 },
  // míticas: não se vendem na loja; caem de chefes, dragões, demônios e baús
  { n: 'Martelo do trovão', atk: 18, price: 5200, myth: 'trovao', col: '#ffe14a', d: 'Raios saltam para inimigos próximos' },
  { n: 'Arco da aurora', atk: 14, range: 6, price: 4800, myth: 'aurora', col: '#8df0d0', d: 'Às vezes dispara em três alvos' },
  { n: 'Foice das almas', atk: 17, range: 1.8, price: 5600, myth: 'almas', col: '#b7a0ff', d: 'Devolve parte do dano como vida' },
  { n: 'Lâmina do inverno', atk: 16, price: 5000, myth: 'inverno', col: '#bfeaff', d: 'Congela quem é atingido' },
  { n: 'Espada do sol', atk: 19, price: 5800, myth: 'sol', col: '#ff8a2b', d: 'Explode em fogo em volta do alvo' },
  { n: 'Cajado do vazio', atk: 15, range: 5.5, price: 4900, magic: 1, myth: 'vazio', col: '#c04dff', d: 'Abre um vazio que puxa e fere os inimigos' },
  // mais variedade (no fim da lista para não mudar os itens já salvos)
  { n: 'Lança', atk: 5, range: 1.9, price: 90 }, { n: 'Maça', atk: 6, price: 100 }, { n: 'Katana', atk: 9, price: 380 }, { n: 'Alabarda', atk: 8, range: 2, price: 340 }, { n: 'Besta', atk: 7, range: 5, price: 360 },
  { n: 'Martelo de guerra', atk: 10, price: 520 }, { n: 'Foice', atk: 8, range: 1.7, price: 320 }, { n: 'Orbe astral', atk: 9, range: 4.8, price: 480, magic: 1 }, { n: 'Rapieira', atk: 7, price: 120 }, { n: 'Arco longo', atk: 6, range: 6, price: 400 },
  // lendárias vendidas na loja (caras, com efeito)
  { n: 'Lâmina do Rei', atk: 17, price: 7500, myth: 'sol', col: '#ffd23f', d: 'Lendária: explode em fogo em volta do alvo' },
  { n: 'Arco celestial', atk: 13, range: 6.2, price: 6500, myth: 'aurora', col: '#9fe8ff', d: 'Lendária: às vezes dispara em três alvos' },
  { n: 'Cajado do arquimago', atk: 14, range: 5.5, price: 7000, magic: 1, myth: 'vazio', col: '#d06bff', d: 'Lendária: abre um vazio que puxa os inimigos' },
  { n: 'Machado do titã', atk: 18, price: 8000, myth: 'trovao', col: '#ffb02e', d: 'Lendária: raios saltam para inimigos próximos' },
  { n: 'Adagas do crepúsculo', atk: 13, price: 6000, myth: 'almas', col: '#ff5a9a', d: 'Lendária: devolve parte do dano como vida' },
  { n: 'Lança do inverno eterno', atk: 14, range: 1.9, price: 6500, myth: 'inverno', col: '#bfeaff', d: 'Lendária: congela quem é atingido' },
  // só cai do Rei do Mal (10%); equipada, troca as habilidades por invocações
  { n: 'Espada de Malakar', atk: 26, range: 4, price: 0, myth: 'malakar', col: '#c04dff', d: 'Lança ondas de raio roxo e invoca entidades no lugar das habilidades' }
];
// armas por tier: 14 tipos × 10 materiais, geradas daqui (no fim da lista, para não mudar os índices salvos)
const TIERS_W = [['Madeira', 3, 60, '#a5764a'], ['Bronze', 5, 150, '#cd8a4a'], ['Ferro', 7, 320, '#9aa3b5'], ['Aço', 9, 600, '#c9d4e6'], ['Prata', 11, 1000, '#e8f0ff'], ['Ouro', 13, 1800, '#ffd23f'], ['Mithril', 15, 3000, '#6fe8d8'], ['Obsidiana', 17, 4500, '#4a3f5c'], ['Cristal', 19, 6500, '#bfeaff'], ['Dracônico', 21, 8000, '#ff3b5c']]; // material, dano, preço (0 = só em masmorra), cor
const TYPES_W = [ // tipo, ajuste de dano, alcance (0 = corpo a corpo), mágica, ícone
  ['Espada', 0, 0, 0, 'sword'], ['Machado', 1, 0, 0, 'axe'], ['Arco', 0, 5, 0, 'bow'], ['Cajado', 0, 5, 1, 'staff'], ['Adaga', -1, 0, 0, 'dagger'], ['Lança', 0, 1.9, 0, 'spear'], ['Maça', 1, 0, 0, 'mace'],
  ['Alabarda', 1, 2, 0, 'halberd'], ['Besta', 0, 5, 0, 'crossbow'], ['Martelo', 2, 0, 0, 'hammer'], ['Foice', 0, 1.7, 0, 'scythe'], ['Katana', 1, 0, 0, 'katana'], ['Rapieira', -1, 0, 0, 'sword'], ['Cetro', 0, 4, 1, 'orb']];
WEAPONS.push(...TYPES_W.flatMap(([base, adj, range, magic, ico]) => TIERS_W.map(([m, atk, price, col]) => ({ n: `${base} de ${m}`, base, atk: atk + adj, price, col, ico, ...(range ? { range } : {}), ...(magic ? { magic: 1 } : {}) }))));
// lendário (só cai): no fim da lista para não mudar os índices salvos
WEAPONS.push({ n: 'Cajado dos magos', atk: 20, range: 5.5, price: 9000, magic: 1, myth: 'magos', col: '#7fd3ff', ico: 'staff', leg: 1, d: 'Lendário: a cada golpe, um raio arcano atinge os inimigos próximos' });
const ESPADA = WEAPONS.findIndex(w => w.myth === 'malakar'); // a Espada de Malakar
const INVOCA = [['Legião de ossos', 'SKEL', 4, 8], ['Demônios do vazio', 'DEMON', 2, 20], ['Dragão sombrio', 'DRAGON', 1, 60]]; // nome, bicho, quantos, recarga
const MYTHS = WEAPONS.map((w, i) => w.myth && w.myth !== 'malakar' ? i : 0).filter(Boolean);
// o poder de cada arma mítica, a cada golpe
function mythStrike(a, b) {
  const W_ = WEAPONS[a.wp], m = W_.myth, atk = atkOf(a), col = W_.col;
  puff(b.x, b.y - .5, col, 7, 1.2);
  const others = r => units.filter(w => w !== b && w.hp > 0 && hostile(a, w) && dist(b.x, b.y, w.x, w.y) < r).slice(0, 3);
  const extra = (w, d) => { hurt(w, d); if (w.hp <= 0) kill(a, w); };
  if (m === 'almas') { a.hp = Math.min(maxHp(a), a.hp + atk * .25); vfx('heal', a.x, a.y, col, { t: 30 }); return; }
  if (m === 'inverno') { b.frozen = G.t + 30; vfx('bubble', b.x, b.y - .5, col, { t: 30 }); return; }
  if (m === 'malakar') { if (rnd() < .5) { const l = others(5); ring(b, col, 3.5, 30); if (l.length) bolts(b, l, col); boom([b, ...l], col, '#ffffff'); for (const w of l) extra(w, atk * .7); } return; }
  if (rnd() > .35) return;
  if (m === 'trovao') { const l = others(4); bolts(b, l, col); boom([b, ...l], col, '#ffffff'); for (const w of l) extra(w, atk * .6); G.shake = 5; }
  else if (m === 'aurora') { const l = others(6).slice(0, 2); proj('arrow', a, [b, ...l], col); for (const w of l) extra(w, atk * .7); }
  else if (m === 'magos') { const l = others(4); bolts(b, l, col); for (const w of l) extra(w, atk * .6); }
  else if (m === 'sol') { ring(b, col, 2.5, 24); boom([b], col, '#ffe98a'); ignite(at(b.x, b.y), 18); for (const w of others(2.5)) extra(w, atk * .6); }
  else if (m === 'vazio') { vfx('spin', b.x, b.y - .4, col, { r: 3, t: 34 }); for (const w of others(3.5)) { const x = (w.x + b.x) / 2, y = (w.y + b.y) / 2; if (walk(at(x, y), w.k)) { w.x = x; w.y = y; w.path = null; } extra(w, atk * .6); } }
}
const HEROIC = [['Escudo sagrado', 'Você e os aliados próximos ficam imunes por 5 segundos'], ['Salto élfico', 'Salta vários passos na direção em que anda'], ['Pele de pedra', 'Imune por 8 segundos'], ['Investida', 'Avança derrubando tudo pelo caminho']];
// recarga de cada poder do Deus, em segundos
// o Rei do Mal espera muito mais pelas habilidades fortes (segundos)
const EVIL_CD = { demonio: 90, burn: 45, dragao: 240, plague: 240, meteor: 180 };
const espera = id => G.dark && EVIL_CD[id] ? Math.round(EVIL_CD[id] * reiMenos(id)) : G.dark && COOL[id] ? COOL[id] * reiMenos(id) : COOL[id];
const COOL = { andar: 1, marchar: 2, horda: 1, aranha: 1, feiticeiro: 12, voador: 20, totem: 30, ogro: 15, demonio: 25, dragao: 90, rain: 3, bless: 8, evolve: 20, peace: 25, bolt: 2, burn: 10, meteor: 25, tornado: 20, quake: 30, volcano: 40, plague: 35, portal: 45, chefe: 90, cata: 60, mal: 180, mago: 30, b11: 15, b12: 15, b13: 45, b14: 60, b15: 180, b16: 20, b17: 15, b18: 20, b19: 30, b20: 90, b22: 10, b23: 90 };
function godCast(id, x, y) {
  if (id.startsWith('up:')) return reiUp(id.slice(3));
  if (id.startsWith('bencao:')) return reiBencao(+id.slice(7));
  if (id.startsWith('matar:')) return reiMatar(+id.slice(6));
  let area; if (id.startsWith('marchar:')) { area = id.split(':').slice(1).map(Number); id = 'marchar'; }
  x |= 0; y |= 0; if (!(id in COOL) || !inside(x, y) || (G.cool[id] || 0) > G.t) return false;
  if (G.dark) { if (!evilCast(id, x, y, area)) return false; G.cool[id] = G.t + espera(id) * 20; return true; } // na sala, o antigo Deus é o Rei do Mal
  if (id === 'mago') { if (!walk(at(x, y), 0)) return false; const u = spawn(pick([0, 1, 1, 2, 3]), x, y, { job: 'mago' }); u.st[3] += 6; }
  else if (id[0] === 'b' && id !== 'bless' && id !== 'bolt' && id !== 'burn') { const k = +id.slice(1); if (!walk(at(x, y), k)) return false; spawn(k, x, y); puff(x + .5, y + .5, '#ff4a5e', 8, 1); }
  else divine(id, x, y, 2);
  const god = { bless: '#ffe98a', evolve: '#b7f0ff', peace: '#ff7aa8', plague: '#a5d84f', rain: '#9fd4ff' }[id], p = { x: x + .5, y: y + .5 };
  if (god) { vfx('pillar', p.x, p.y, god, { t: 45 }); vfx('ring', p.x, p.y, god, { r: 4, t: 36 }); }
  else if (id === 'mago' || id[0] === 'b' && id !== 'bolt' && id !== 'burn') { vfx('circle', p.x, p.y, '#ff4a5e', { t: 45 }); vfx('smoke', p.x, p.y - .4, '#4a4260', { t: 30 }); }
  G.cool[id] = G.t + COOL[id] * 20; return true;
}
// ---- ouro e armas ----
function pay(u, n) { const p = u.pl && PL.get(u.pl); if (p) p.gold += n; }
// grupo de jogadores: o ouro vai igual para todos os membros (não só para quem matou)
function payGroup(u, n) { const team = u.party ? members(u.party).filter(w => w.pl && dist(u.x, u.y, w.x, w.y) < 16) : []; if (team.length > 1 && team.includes(u)) team.forEach(w => pay(w, n)); else pay(u, n); }
// ---- habilidade heroica ----
function heroic(p, u) {
  if (!u.hero) return tell(p, 'Só heróis têm habilidade heroica'); if (p.cd2 > 0) return; p.cd2 = 400; u.hit = G.t; const from = { x: u.x, y: u.y };
  if (u.k === 0) for (const w of units) { if (w.k < 4 && dist(u.x, u.y, w.x, w.y) < 4 && !hostile(u, w)) { w.shield = G.t + 100; puff(w.x, w.y - .5, '#ffe98a', 5, .8); } }
  else if (u.k === 2) { u.shield = G.t + 160; puff(u.x, u.y - .5, '#c9cedb', 12, 1); }
  else {
    let a = +p.x || 0, b = +p.y || 0; if (Math.hypot(a, b) < .2) a = u.dir ? -1 : 1; const m = Math.hypot(a, b); a /= m; b /= m; const hit = new Set();
    for (let s = 0; s < (u.k === 1 ? 12 : 10); s++) {
      const x = u.x + a * .5, y = u.y + b * .5; if (!inside(x, y) || !walk(at(x, y), u.k)) break; u.x = x; u.y = y; puff(x, y - .3, u.k === 1 ? '#8df0d0' : '#e8404f', 2);
      if (u.k === 3) for (const w of units) if (!hit.has(w) && hostile(u, w) && Math.hypot(w.x - x, w.y - y) < 1.4) { hit.add(w); hurt(w, atkOf(u) * 1.5); if (w.hp <= 0) kill(u, w); }
    }
    if (u.k === 1) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .25);
  }
  spellFx('h' + u.k, u, from, u.k === 0 ? units.filter(w => w.k < 4 && dist(u.x, u.y, w.x, w.y) < 4 && !hostile(u, w)) : []);
}
