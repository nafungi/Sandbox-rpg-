// Mochila, loja da vila, venda, materiais dos monstros e o alvo marcado. Números aqui.
const BAG = 12, POTION = 15;
// mochilas à venda: cada uma dá 6 espaços a mais
const PACKS = [['Mochila de couro', 120], ['Mochila de viajante', 350], ['Mochila encantada', 800]];
// cada povo vende o que sabe fazer (vilas mistas e livres vendem tudo)
const STOCK = [
  { n: 'Loja dos Humanos', w: ['Adaga', 'Espada', 'Lança', 'Alabarda', 'Besta', 'Rapieira', 'Cetro sagrado', 'Espada do sol', 'Lâmina do inverno', 'Cetro', 'Pá', 'Picareta', 'Tocha'], a: ['Couro', 'Cota de malha', 'Armadura de placas', 'Brigantina', 'Armadura do Rei', 'Elmo', 'Peitoral', 'Escudo', 'Calça'], j: ['Colar de prata', 'Anel de ouro', 'Anel de rubi', 'Colar de pérolas', 'Anel de topázio', 'Colar das estrelas'] },
  { n: 'Loja dos Elfos', w: ['Arco', 'Arco longo', 'Katana', 'Varinha', 'Cajado arcano', 'Orbe astral', 'Arco da aurora', 'Cajado do vazio', 'Cajado'], a: ['Manto arcano', 'Armadura élfica', 'Gibão de ladino', 'Manto celestial', 'Manto', 'Luva', 'Bota'], j: ['Colar de esmeralda', 'Colar de prata', 'Anel de safira', 'Anel de ametista', 'Colar de pérolas', 'Colar das estrelas'] },
  { n: 'Forja dos Anões', w: ['Adaga', 'Machado de guerra', 'Martelo de guerra', 'Maça', 'Besta', 'Machado', 'Martelo', 'Martelo do trovão', 'Pá', 'Picareta', 'Tocha'], a: ['Cota de malha', 'Armadura de placas', 'Escamas de aço', 'Armadura do Rei', 'Elmo', 'Peitoral', 'Escudo', 'Bota'], j: ['Colar de ferro', 'Anel de ouro', 'Anel de mithril', 'Anel de topázio', 'Anel do dragão'] },
  { n: 'Barraca dos Orcs', w: ['Machado de guerra', 'Maça', 'Foice', 'Adagas gêmeas', 'Lança', 'Grimório', 'Foice das almas', 'Machado'], a: ['Couro', 'Brigantina', 'Capa das sombras', 'Manto das sombras', 'Armadura da fênix', 'Calça', 'Luva', 'Manto', 'Bota'], j: ['Colar de ferro', 'Anel de rubi', 'Amuleto do lobo', 'Anel de ametista', 'Amuleto da fênix'] }
];
function sells(v, t, i, p) { if ((t === 'w' ? WEAPONS : t === 'a' ? ARMORS : JEWELRY)[i]?.leg) return false; const f = t === 'j' ? JEWELRY[i].fac : undefined; if (f !== undefined) return !!v && v.r === f && repP(p, f) >= FAC_ITEM; const s = v && STOCK[v.r]; const x = (t === 'w' ? WEAPONS : t === 'a' ? ARMORS : JEWELRY)[i]; return !s || t === 'p' || s[t].includes(x.n) || !!x.base && s[t].includes(x.base); }
const bagMax = p => BAG + 6 * ((p && p.up) || 0);
function buyPack(p, u) {
  const v = shopNear(u); if (!v) return needShop(p);
  const next = PACKS[p.up || 0]; if (!next) return tell(p, 'Sua mochila já é a maior');
  const [n, price] = next; if (p.gold < price) return tell(p, `Faltam ${Math.ceil(price - p.gold)} de ouro`);
  p.gold -= price; v.gold += price; p.up = (p.up || 0) + 1; tell(p, `${n}: agora cabem ${bagMax(p)} itens`);
}
const MATS = [['Pele', 8], ['Osso', 6], ['Gosma', 5], ['Seda de aranha', 9], ['Essência fantasma', 14], ['Presa', 12], ['Pedra de golem', 20], ['Chifre de demônio', 35], ['Escama de dragão', 150], ['Escama de serpente', 25]];
const DROPS = { 5: 0, 18: 0, 10: 0, 9: 0, 6: 0, 11: 1, 12: 2, 17: 3, 16: 4, 13: 5, 19: 5, 22: 5, 23: 6, 14: 7, 15: 8, 20: 9 }; // criatura -> material
const itemName = it => it.t === 'w' ? WEAPONS[it.i].n : it.t === 'a' ? ARMORS[it.i].n : it.t === 'm' ? MATS[it.i][0] : it.t === 'j' ? JEWELRY[it.i].n : typeof POCOES !== 'undefined' ? POCOES[it.i || 0].n : 'Poção de vida';
const sellPrice = it => it.t === 'w' ? Math.floor((WEAPONS[it.i].price || 300) / 2) : it.t === 'a' ? Math.floor((ARMORS[it.i].price || 400) / 2) : it.t === 'm' ? MATS[it.i][1] : it.t === 'j' ? JEWELRY[it.i].price / 2 | 0 : (typeof POCOES !== 'undefined' ? POCOES[it.i || 0].price : POTION) / 3 | 0;
const bagOf = p => {
  if (!p.bag) { const u = byId.get(p.uid), on = { w: u ? u.wp : p.wp, a: u ? u.ar : p.ar }; p.bag = []; for (const t of ['w', 'a']) for (const i of (p.inv && p.inv[t]) || []) if (i && i !== on[t]) p.bag.push({ t, i, n: 1 }); }
  return p.bag;
};
// saque (masmorra, monstro, inimigo) pede nível conforme a força; o que vem da loja não pede
function levelReq(t, i) {
  const n = t === 'w' ? WEAPONS[i].atk - 4 : t === 'a' ? ARMORS[i].def - 4 : t === 'j' ? JEWELRY[i].mod.reduce((s, v) => s + v, 0) - 2 : 0;
  return Math.max(1, Math.round(n * 1.2));
}
const tooLow = (p, u, it) => it.req > u.lvl && (tell(p, `${itemName(it)} pede nível ${it.req}`), true);
function addItem(p, t, i, req) { // poções e materiais se empilham
  const bag = bagOf(p), s = (t === 'm' || t === 'p') && bag.find(it => it.t === t && it.i === i);
  if (s) s.n++; else if (bag.length >= bagMax(p)) return false; else bag.push(req > 1 ? { t, i, n: 1, req } : { t, i, n: 1 }); return true;
}
const takeOne = (p, k) => { const it = p.bag[k]; if (--it.n <= 0) p.bag.splice(k, 1); };
function setGear(p, u, t, i) { if (t === 'w' && WEAPONS[i].off) u.sh = p.sh = i; else if (t === 'w') u.wp = p.wp = i; else u.ar = p.ar = i; u.hp = Math.min(u.hp, maxHp(u)); puff(u.x, u.y - .6, '#ffffff', 8, .8); }
function equipJewel(p, u, k, it) {
  if (tooLow(p, u, it)) return;
  const key = JEWELRY[it.i].slot === 'n' ? 'nk' : 'rg', old = u[key] || 0;
  p.bag.splice(k, 1); if (old) p.bag.push({ t: 'j', i: old - 1, n: 1 }); u[key] = p[key] = it.i + 1; u.hp = Math.min(u.hp, maxHp(u));
  puff(u.x, u.y - .6, JEWELRY[it.i].col, 8, .8); tell(p, `Equipado: ${JEWELRY[it.i].n}`);
}
function equip(p, u, k) {
  const it = bagOf(p)[k]; if (it && it.t === 'j') return equipJewel(p, u, k, it); if (!it || it.t !== 'w' && it.t !== 'a' || tooLow(p, u, it)) return; const old = (it.t === 'w' ? (WEAPONS[it.i].off ? u.sh : u.wp) : u.ar) || 0;
  p.bag.splice(k, 1); if (old) p.bag.push({ t: it.t, i: old, n: 1 }); setGear(p, u, it.t, it.i); tell(p, `Equipado: ${itemName(it)}`);
}
// item ganho: veste na hora se for melhor, senão guarda. Devolve falso quando não há lugar
function gainGear(p, u, t, i, shop) {
  const req = shop ? 0 : levelReq(t, i);
  if (t === 'j' || req > u.lvl) return addItem(p, t, i, req); // joias e o que pede mais nível vão para a mochila
  const list = t === 'w' ? WEAPONS : ARMORS, key = t === 'w' ? 'atk' : 'def', old = (t === 'w' ? u.wp : u.ar) || 0;
  if (list[i][key] > list[old][key] && (!old || bagOf(p).length < bagMax(p))) { if (old) p.bag.push({ t, i: old, n: 1 }); setGear(p, u, t, i); return true; }
  return addItem(p, t, i, req);
}
// quem morre larga o que segura: arma, armadura e ferramenta de ofício
function lootGear(u, b) {
  const p = u.pl && PL.get(u.pl); if (!p || b.k > 3) return; const got = [];
  if (b.wp && rnd() < .7 && addItem(p, 'w', b.wp, levelReq('w', b.wp))) got.push(WEAPONS[b.wp].n);
  if (b.ar && rnd() < .7 && addItem(p, 'a', b.ar, levelReq('a', b.ar))) got.push(ARMORS[b.ar].n);
  const tool = MATS.findIndex(m => m[0] === 'Ferramenta de ofício');
  if (TOOL_OF[b.job] && rnd() < .6 && addItem(p, 'm', tool)) got.push('ferramenta');
  if (got.length) tell(p, `Você pegou: ${got.join(', ')}`);
}
function dropLoot(u, b) {
  const p = u.pl && PL.get(u.pl), m = DROPS[b.k];
  if (p && !b.ally && rnd() < (b.boss ? 0 : b.k === K.DRAGON || b.k === K.DEMON ? .1 : 0)) { const i = pick(MYTHS); if (gainGear(p, u, 'w', i)) tell(p, `Arma mítica: ${WEAPONS[i].n}!`); }
  if (!p || m === undefined || b.ally || rnd() > (b.boss || isMon(b.k) ? .75 : .45)) return;
  if (addItem(p, 'm', m)) tell(p, `Você pegou: ${MATS[m][0]}`); else tell(p, 'Mochila cheia. Venda itens na loja de uma vila');
}
// ---- loja da vila: uma barraca num espaço livre perto do centro ----
const free = i => i >= 0 && i < W * SH && !obj[i] && ter[i] >= 3 && ter[i] <= 7;
function shopSpot(v) {
  if (typeof ehCentral === 'function' && ehCentral(v) && v.quartel && free(vaga(MERCADO.loja, v))) return v._shop = vaga(MERCADO.loja, v);
  if (v._shop !== undefined && free(v._shop)) return v._shop;
  for (let r = 3; r < 9; r++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1], [1, -1], [-1, -1]]) { const x = v.x + a * r, y = v.y + b * r; if (inside(x, y) && free(at(x, y)) && free(at(x, y) - 1) && free(at(x, y) + 1)) return v._shop = at(x, y); }
  return v._shop = -1;
}
const SHOP_R = 3.5;
// loja de um povo que procura o herói fica fechada para ele
const fechada = (v, u) => v.r < 4 && (u.k < 4 && atWar(u.k, v.r) || !!u.pl && repP({ id: u.pl }, v.r) <= FAC_ODIO);
function shopNear(u, r = SHOP_R) { const q = roomOf(u); if (q) { const v = (q.k === 'loja' || q.k === 'ferraria') && vils.get(q.v); return v && !fechada(v, u) ? v : null; } for (const v of vils.values()) { const i = shopSpot(v); if (i >= 0 && Math.hypot(X(i) + .5 - u.x, Y(i) + .5 - u.y) <= r && !fechada(v, u)) return v; } return null; }
const needShop = p => tell(p, 'Vá até a barraca da loja numa vila amiga');
// já tem o item (na mão, na mochila ou no corpo)? poção não conta: é consumível
function jaTem(p, u, t, i) {
  if (t === 'p') return false;
  if (t === 'j') return u.nk === i + 1 || u.rg === i + 1 || bagOf(p).some(it => it.t === 'j' && it.i === i);
  if (i && (t === 'w' ? [u.wp, u.sh] : [u.ar]).includes(i)) return true;
  return bagOf(p).some(it => it.t === t && it.i === i);
}
function buy(p, u, t, i) {
  const v = shopNear(u); if (!v) return needShop(p);
  const base = t === 'p' ? POTION : t === 'j' ? JEWELRY[i].price : ((t === 'w' ? WEAPONS : ARMORS)[i] || {}).price; if (!base) return; const price = Math.round(base * fatorCompra(v, u));
  if (!sells(v, t, i, p)) return tell(p, 'Esta loja não vende isso. Procure a vila de outro povo');
  if (jaTem(p, u, t, i)) { if (p === PL.get('eu')) playSnd(EFFECT, 'metal', .2); return tell(p, `Você já tem ${itemName({ t, i })}. Não precisa comprar outro`); }
  if (p.gold < price) return tell(p, `Faltam ${Math.ceil(price - p.gold)} de ouro`);
  if (!(t === 'p' ? addItem(p, 'p', 0) : t === 'j' ? addItem(p, 'j', i) : gainGear(p, u, t, i, true))) return tell(p, 'Mochila cheia. Venda algo antes');
  p.gold -= price; v.gold += price; tell(p, `Comprado: ${itemName({ t, i })}`); if (p === PL.get('eu')) playSnd(EFFECT, 'coin', .2);
}
function sell(p, u, k) {
  const it = bagOf(p)[k]; if (!it) return; const s = compraMais(u); if (!shopNear(u) && !(it.t === 'm' && s.has(it.i))) return needShop(p); const g = precoVenda(s, it); if (p === PL.get('eu')) playSnd(EFFECT, 'mochila', .2); if (it.t === 'm') vendeu(it.i, 1); p.gold += g; quest(u, 'venda', g); tell(p, `Vendido: ${itemName(it)} por ${g} de ouro`); takeOne(p, k);
}
function sellLoot(p, u) {
  const s = compraMais(u), loja = shopNear(u); if (!loja && !s.size) return needShop(p); let g = 0; p.bag = bagOf(p).filter(it => { if (it.t !== 'm' || it.i === PERG || !loja && !s.has(it.i)) return true; g += precoVenda(s, it) * it.n; vendeu(it.i, it.n); return false; }); p.gold += g; if (g) quest(u, 'venda', g); tell(p, g ? `Materiais vendidos por ${g} de ouro` : 'Não há materiais para vender');
}
// ---- mana (magia) e energia (físico): as habilidades gastam e o tempo repõe ----
const usesMana = u => !!(u.cls && CLASSES[u.cls].magic);
const maxMp = u => usesMana(u) ? Math.round(60 + stat(u, 3) * 3) : 100;
const mpOf = u => Math.min(maxMp(u), u.mp ?? maxMp(u));
const CLASS_COST = [20, 35, 55], SKILL_COST = [0, 15, 25, 35, 50];
function regen(u) { u.mp = Math.min(maxMp(u), mpOf(u) + (usesMana(u) ? .3 : .45)); if (u.pregen > G.t && u.hp > 0) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .0015); }
function enough(p, u, cost) { if (mpOf(u) >= cost) return true; tell(p, usesMana(u) ? 'Sem mana suficiente' : 'Sem energia suficiente'); return false; }
// ---- alvo marcado com um toque ----
function setTarget(p, u, id, aim) {
  const w = id && byId.get(id), o = w && (w.ally && byId.get(w.ally) || w); if (!w || w.hp <= 0 || w === u || o === u || u.party && o.party === u.party || o.pl && !hostile(u, o)) { p.target = 0; return; }
  p.target = id; p.aim = aim ? 1 : 0;
  if (Date.now() - (p.altMs || 0) > 3000) tell(p, `Alvo: ${w.n || kind(w.k).sg}`); // cliques seguidos não empilham avisos
  p.altMs = Date.now();
}
// anda até o alvo e ataca quando o jogador não está conduzindo o personagem
function chase(p, u, i, s) {
  const t = p.target && byId.get(p.target); if (!t || t.hp <= 0 || dist(u.x, u.y, t.x, t.y) > 22 || (t.y >= UY) !== (u.y >= UY)) { p.target = 0; return; }
  if (u.moving || u.w > 0) return; const d = Math.hypot(t.x - u.x, t.y - u.y), R = Math.max(1.2, rangeOf(u));
  u.dir = t.x < u.x ? 2 : 0;
  if (d > R && p.aim) return; // botão esquerdo: mira e ataca só quando está no alcance
  if (d <= R) { if (!u.cd && t.hidden !== G.t) golpear(u, t); return; }
  const ok = (x, y) => inside(x, y) && walk(at(x, y), u.k); let x = u.x + (t.x - u.x) / d * s, y = u.y + (t.y - u.y) / d * s;
  if (!ok(x, y)) { const path = find(i, u.k, j => Math.hypot(X(j) + .5 - t.x, Y(j) + .5 - t.y) <= R, 900); const j = path && (path[1] ?? path[0]); if (j === undefined || j === null) return; const dx = X(j) + .5 - u.x, dy = Y(j) + .5 - u.y, q = Math.hypot(dx, dy) || 1; x = u.x + dx / q * s; y = u.y + dy / q * s; }
  u.x = x; u.y = y; u.moving = true;
}
// ---- mercador viajante: chega perto de uma vila, fica um tempo e vai embora ----
// G.mer guarda só o lugar (i), a hora de ir (f) ou de voltar (p) e os códigos dos itens do dia (it)
const MERC_FICA = 4800, MERC_VOLTA = 7200; // em ticks: fica 4 min e some por 6 (velocidade 1×)
const MERC_T = ['w', 'a', 'j', 'm'];
const mercItem = c => ({ t: MERC_T[c / 1000 | 0], i: c % 1000, n: 1 });
const mercPreco = c => { const { t, i } = mercItem(c); return t === 'm' ? 600 : Math.round((t === 'w' ? WEAPONS : t === 'a' ? ARMORS : JEWELRY)[i].price * 1.25); };
function mercEstoque() {
  const de = (list, k, min) => list.map((x, i) => i && x.price >= min && !x.leg && !x.myth ? k * 1000 + i : 0).filter(Boolean);
  const pools = [de(WEAPONS, 0, 3000), de(ARMORS, 1, 3000), de(JEWELRY, 2, 900)];
  const got = new Set(pools.map(q => pick(q))); got.add(pick(pick(pools))); if (rnd() < .6) got.add(3000 + PERG);
  return [...got];
}
function mercLugar(v) {
  for (let r = 4; r < 11; r++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = v.x + a * r, y = v.y + b * r, i = at(x, y); if (inside(x, y) && free(i) && free(i - 1) && free(i + 1) && [shopSpot(v), tavernSpot(v)].every(s => s < 0 || Math.hypot(X(s) - x, Y(s) - y) >= 3)) return i; }
  return -1;
}
function mercTick() {
  if (G.t % 20) return; const M = G.mer || (G.mer = { p: G.t + 1200 });
  if (M.i !== undefined) { if (G.t >= M.f) { G.mer = { p: G.t + MERC_VOLTA }; event('O mercador viajante foi embora', '#c79bff'); } return; }
  if (G.t < M.p || !vils.size) return;
  let list = [...vils.values()]; const h = heroes(); if (h.length) { const u = pick(h).u; list = list.sort((a, b) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y)).slice(0, 4); }
  const v = pick(list), i = mercLugar(v); if (i < 0) return;
  G.mer = { i, f: G.t + MERC_FICA, it: mercEstoque() };
  event(`Um mercador viajante chegou perto de ${v.n} com itens raros`, '#c79bff'); marca(X(i), Y(i), `Mercador viajante perto de ${v.n}`);
}
const mercPerto = u => !!(u && G.mer && G.mer.i !== undefined && !roomOf(u) && Math.hypot(X(G.mer.i) + .5 - u.x, Y(G.mer.i) + .5 - u.y) <= SHOP_R);
function mercCompra(p, u, c) {
  if (!mercPerto(u)) return tell(p, 'Chegue perto do mercador viajante'); const k = G.mer.it.indexOf(c); if (k < 0) return tell(p, 'Esse item já foi vendido');
  const { t, i } = mercItem(c), price = mercPreco(c); if (p.gold < price) return tell(p, `Faltam ${Math.ceil(price - p.gold)} de ouro`);
  if (!(t === 'w' || t === 'a' ? gainGear(p, u, t, i, true) : addItem(p, t, i))) return tell(p, 'Mochila cheia. Venda algo antes');
  p.gold -= price; G.mer.it.splice(k, 1); tell(p, `Comprado: ${itemName({ t, i })}`);
}
