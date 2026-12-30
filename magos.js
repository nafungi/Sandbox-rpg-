// Magos de cada povo, pergaminhos das masmorras e compradores especializados
const PERG = MATS.push(['Pergaminho', 40]) - 1;
const MAGO_NIVEL = 10, MAGO_ALVO = 8, ALTA = 1.6; // nível da missão, monstros pedidos, preço do comprador certo
const COMPRADOR = { mago: [4, 3], cacador: [0, 5], ferreiro: [ORE0, ORE0 + 1, ORE0 + 2, ORE0 + 3, 6] }; // materiais
const oficialPerto = (u, job) => units.find(w => w.job === job && !w.pl && w.k < 4 && w !== u && w.hp > 0 && dist(u.x, u.y, w.x, w.y) < 4.5 && !hostile(u, w));
function compraMais(u) { // materiais que alguém por perto paga melhor
  const q = roomOf(u), s = new Set();
  if (mageNear(u)) COMPRADOR.mago.forEach(i => s.add(i));
  if (oficialPerto(u, 'cacador')) COMPRADOR.cacador.forEach(i => s.add(i));
  if (q && q.k === 'ferraria' || oficialPerto(u, 'artesao')) COMPRADOR.ferreiro.forEach(i => s.add(i));
  return s;
}
const precoVenda = (s, it) => it.t === 'm' ? Math.max(1, Math.round(sellPrice(it) * (s.has(it.i) ? ALTA : 1) * mercado(it.i))) : sellPrice(it);
// povo do mago que está atendendo (o da torre é o da vila)
function povoMago(u) { const q = roomOf(u), v = q && vils.get(q.v), w = oficialPerto(u, 'mago'); return v ? v.r % 4 : w ? w.k : u.k; }
// cada povo ensina um quarto das habilidades especiais
const licoes = r => Object.keys(SKILLS).filter(k => !k.includes(':')).filter((_, n) => n % 4 === r).sort((a, b) => SKILLS[a][1] - SKILLS[b][1]);
const emPerg = id => [1, 2, 3, 5][SKILLS[id][1] - 1], emOuro = id => [200, 600, 1500, 3000][SKILLS[id][1] - 1]; // todo feitiço pede pergaminho e ouro
function pergChefe(p) { if (p && rnd() < .5 && addItem(p, 'm', PERG)) tell(p, 'O chefe deixou um pergaminho. Leve à torre do mago'); }
function missaoMago(p, u) {
  if (p.mago) return; if (!mageNear(u)) return tell(p, 'Chegue perto de um mago');
  if (u.lvl < MAGO_NIVEL) return tell(p, `Volte no nível ${MAGO_NIVEL}`);
  if (p.magoQ === undefined) { p.magoQ = 0; return tell(p, `Missão do mago: derrote ${MAGO_ALVO} monstros e volte`); }
  if (p.magoQ < MAGO_ALVO) return tell(p, `Faltam ${MAGO_ALVO - p.magoQ} monstros`);
  p.mago = 1; addItem(p, 'm', PERG); tell(p, 'O mago agora ensina você. Tome o primeiro pergaminho');
}
function magoAbate(p) { if (p && !p.mago && p.magoQ !== undefined && p.magoQ < MAGO_ALVO && ++p.magoQ === MAGO_ALVO) tell(p, 'Missão do mago cumprida: volte a um mago'); }
// x = posição na lista do povo * 2
function aprenderMago(p, u, x) {
  if (!p.mago) return; if (!mageNear(u)) return tell(p, 'Chegue perto de um mago');
  const id = licoes(povoMago(u))[x >> 1]; if (!id) return; if (knownOf(u).includes(id)) return tell(p, 'Você já sabe essa');
  bagOf(p);
  const n = emPerg(id), g = emOuro(id); if (countMat(p, PERG) < n) return tell(p, `Pede ${n} pergaminho${n > 1 ? 's' : ''}. Chefes e masmorras guardam pergaminhos`);
  if (p.gold < g) return tell(p, `Faltam ${Math.ceil(g - p.gold)} de ouro`);
  if (learn(u, id)) { p.gold -= g; for (let q = 0; q < n; q++) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === PERG)); }
}
// painel do mago na loja
function mageLessons(p, u) {
  if (!p.mago) {
    const q = p.magoQ, b = el('button', 'wide', u.lvl < MAGO_NIVEL ? `Missão do mago: nível ${MAGO_NIVEL}` : q === undefined ? 'Aceitar missão do mago' : q < MAGO_ALVO ? `Missão: ${q}/${MAGO_ALVO} monstros` : 'Entregar missão');
    b.type = 'button'; b.id = 'magoq'; b.disabled = u.lvl < MAGO_NIVEL || q < MAGO_ALVO; b.onclick = () => { cmd('magoq'); bagKey = ''; };
    return [head('Ensinamentos'), b];
  }
  const r = povoMago(u), tem = countMat(p, PERG);
  return [head(`Ensinamentos (${RACES[r].n}). Pergaminhos: ${tem}`), ...licoes(r).map((id, k) => {
    const S_ = SKILLS[id], sabe = (u.known || u.skills || []).includes(id), n = emPerg(id), g = emOuro(id);
    const d = el('div', 'ivbox', el('b', '', S_[0]), el('small', '', `${TIER[S_[1]]}: ${S_[3]}`)); d.id = 'box-ens' + k;
    const acts = el('div', 'acts'), bot = (t, x, off, bid) => { const b = el('button', '', t); b.type = 'button'; b.id = bid; b.disabled = off; b.onclick = () => { cmd('aprendermago', x); bagKey = ''; }; acts.append(b); };
    if (sabe) bot('Você já sabe', 0, true, 'ens' + k); else bot(`${n} pergaminho${n > 1 ? 's' : ''} + ${g} de ouro`, k * 2, tem < n || p.gold < g, 'ens' + k);
    d.append(acts); return d;
  })];
}
