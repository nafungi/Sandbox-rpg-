// Personagem encarnado: movimento, ações, missões, morte e renascimento.
const PL = new Map();
function tell(p, text) { if (!p) return; p.n = (p.n || 0) + 1; p.msg = text; }
function quest(u, k, n = 1) { if (u.pl) misAdd(k, n); const p = u.pl && PL.get(u.pl); if (p) mainAdd(p, k, n), provaAdd(p, k, n), mundoFeito(p, u, k, n); if (p && typeof diarioAdd === 'function') diarioAdd(p, u, k, n); if (!p || !p.quest || p.quest.k !== k) return; p.quest.c += n; if (p.quest.c >= p.quest.m) { p.done = (p.done || 0) + 1; const prize = p.quest.pay || 25; p.gold += prize; reputa(p.id, p.quest.own >= 0 ? p.quest.own : p.race, 6); newQuest(p); tell(p, `Missão cumprida! +${prize} de ouro. Nova: ${p.quest.t}`); gain(u, 16 + u.lvl * 14); } }
// só números, cores e letras conhecidas: é o que chega pela rede para o desenho dos outros
function limpaAp(a) {
  if (!a || typeof a !== 'object') return null;
  const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  if (!Array.isArray(a.c) || a.c.length !== 5 || !a.c.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))) return null;
  const d = Array.isArray(a.d) && a.d.length >= 5 && a.d.length <= 12 && a.d.every(l => typeof l === 'string' && /^[.shecpbwijklmnoq]{10}$/.test(l)) ? a.d.slice() : null;
  const k = Array.isArray(a.k) && a.k.length === 8 && a.k.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? a.k.slice() : null;
  return { p: n(a.p, 8), b: n(a.b, 3), h: n(a.h, 2), c: a.c.slice(), d, k, x: typeof a.x === 'string' && /^[0-5]{256}$/.test(a.x) ? a.x : null };
}
function addPlayer(id, name, race, peer = '', style = 'linhagem', cls = 'guerreiro', special = null) { const p = { style, cls: CLASSES[cls] ? cls : 'guerreiro', party: '', inv: null, gold: 20, cd2: 0, special: null, hero: null, id, name: String(name || 'Jogador').slice(0, 16), race, uid: 0, x: 0, y: 0, hold: 0, q: [], score: 0, lives: 0, legacy: 0, wait: 0, cd: 0, last: 0, home: 0, peer }; p.special = SKILLS[special] ? special : null; newQuest(p); PL.set(id, p); embody(p); return p; }
// ficha do convidado: fica salva no mundo do anfitrião e volta quando o mesmo aparelho entra de novo
function fichaDe(p) {
  const u = !p.dead && byId.get(p.uid), c = (G.corpos || []).find(c => c.pid === p.id);
  return { p: { ...p, q: [], x: 0, y: 0, hold: 0, peer: '', party: '' }, u: u && u.hp > 0 ? { ...u, pl: 0, party: '', path: null, act: '', foe: 0, flee: 0 } : null, c: c || null, main: G.main[p.id], side: G.side[p.id], trono: G.trono[p.id] };
}
function voltaFicha(id, key, peer) {
  const f = G.fichas[key]; if (!f) return null; delete G.fichas[key];
  const p = { ...f.p, id, peer, key, q: [], seqIn: 0, snapAt: 0 }; PL.set(id, p);
  for (const k of ['main', 'side', 'trono']) if (f[k]) G[k][id] = f[k];
  if (f.u) { const u = { ...f.u, pl: id, shield: G.t + 80 }; units.push(u); byId.set(u.id, u); p.uid = u.id; }
  else { p.uid = 0; if (p.dead && f.c) (G.corpos || (G.corpos = [])).push({ ...f.c, pid: id }); else { p.dead = 0; embody(p); } }
  return p;
}
function dropPlayer(id) {
  const p = PL.get(id); if (!p) return; const u = byId.get(p.uid);
  if (p.key) { // o corpo sai do mundo junto com o convidado
    G.fichas[p.key] = fichaDe(p); if (u) { units = units.filter(w => w !== u); byId.delete(u.id); }
    G.corpos = (G.corpos || []).filter(c => c.pid !== id); for (const k of ['main', 'side', 'trono']) delete G[k][id];
    const l = Object.keys(G.fichas); if (l.length > 40) delete G.fichas[l[0]];
  } else if (u) { u.pl = 0; u.party = ''; }
  PL.delete(id); for (const w of units) if (w.party === id && !w.pl) leaveParty(w);
}
// dá ao corpo a classe, o equipamento e o grupo que são do jogador
function outfit(p, u) {
  const C = CLASSES[p.cls]; if (!p.inv) { p.wp = C.wp; p.ar = 0; p.inv = { w: [0, C.wp], a: [0] }; p.bag = []; }
  setClass(u, p.cls, p.prog); u.wp = p.wp; u.sh = p.sh || 0; u.ar = p.ar || 0; u.nk = p.nk || 0; u.rg = p.rg || 0; u.party = p.party || ''; u.job = p.cls === 'mago' ? 'mago' : ''; u.hp = maxHp(u);
}
// no personagem novo, o aviso de entrada diz qual habilidade foi sorteada
const mainText = (p, u) => p.prog ? '' : `. Habilidade principal: ${CLASSES[u.cls].sk[u.main][0]}`;
function embodyHero(p) {
  const r = p.race, v = G.saga && !p.lives && vils.get(G.saga.home) || vils.get(G.realms[r].cap) || [...vils.values()].find(v => v.r === r) || vils.get(p.home);
  let i = v ? find(at(v.x, v.y), r, j => walk(j, r) && !obj[j] && !fire[j], 200) : null; i = i ? i[i.length - 1] : goodSpot(RACES[r], false); if (i < 0) i = randomSpot([3, 4, 5, 6]);
  if (p.lives) { const s = respawnSpot(p, r); if (s >= 0) i = s; }
  if (!p.hero) p.hero = { n: p.name, st: RACES[r].st.map(x => x + 4), trait: 'corajoso', lvl: 1, xp: 0, pts: 2 };
  const u = spawn(r, X(i), Y(i), { ...p.hero, st: [...p.hero.st], age: 22, v: v ? v.id : 0, hero: 1, pl: p.id }); u.shield = G.t + 80; outfit(p, u); p.uid = u.id; p.lives++; p.home = u.v; byId.set(u.id, u);
  if (!u.known && (!u.skills || !u.skills.length)) u.skills = [p.special || rollSkill(1)]; knownOf(u); u.skills = [...(u.skills || [])]; u.cds = {}; puff(u.x, u.y - .5, '#ffffff', 16, 1); tell(p, p.lives > 1 ? `${u.n} renasce${mainText(p, u)}` : `Você é ${u.n}, herói dos ${RACES[r].n}${mainText(p, u)}`);
}
function embody(p) { return embodyHero(p); }
function buried(u) {
  if (u.wb) bossDown(u);
  if (u.k < 4 && G.realms[u.k].king === u.id && G.realms[u.k].lvl) say(`Morre ${u.n}, líder dos ${RACES[u.k].n}`, '#c9bfd6');
  const p = u.pl && PL.get(u.pl); if (!p) return; outOfRound(p); p.uid = 0; p.last = u.id; p.prog = u.cls ? { cls: u.cls, main: u.main, rank: u.rank, cp: u.cp } : p.prog; u.puri = null;
  if (u.hero) { p.hero = { classed: 1, n: u.n, st: u.st, skills: u.skills, known: u.known, srk: u.srk, trait: u.trait, lvl: u.lvl, xp: u.xp, pts: u.pts }; p.home = u.v; }
  else { p.home = u.v; p.legacy = u.lvl - 1 + u.pts; }
  // o corpo fica no lugar até o jogador escolher viver de novo, ou alguém o reviver
  p.dead = 1; G.corpos = (G.corpos || []).filter(c => c.pid !== p.id); G.corpos.push({ pid: p.id, x: u.x, y: u.y, k: u.k, mix: u.mix, n: u.n, u });
  tell(p, `${u.n} ${u.old ? 'morreu de velhice' : 'caiu'}. Você quer viver?`);
  if (typeof prendeAlma === 'function') prendeAlma(p, u);
}
// vila do herói dominada, ou o povo dele extinto: ele pode nascer em outro povo
const semPovo = r => ![...vils.values()].some(v => v.r === r) && !units.some(u => u.k === r && !u.pl && u.hp > 0);
const racasPara = p => p.exilio || semPovo(p.race) ? [0, 1, 2, 3].filter(r => r !== p.race && [...vils.values()].some(v => v.r === r)) : [];
// x: 1 viver de novo (como antes: renasce ou assume outro), 0 continuar como espírito, 2 + povo nasce nesse povo
function viver(p, x) {
  if (!p.dead) return; if (!x) { p.dead = 2; return; }
  if (p.out) return tell(p, 'Você está fora até a rodada acabar');
  if (x > 1) { const r = x - 2; if (!racasPara(p).includes(r)) return; p.race = r; p.home = 0; p.last = 0; }
  p.exilio = 0;
  p.dead = 0; p.wait = 1; G.corpos = (G.corpos || []).filter(c => c.pid !== p.id); p.sp = null;
}
// espírito: anda pelo mapa sem ser atacado; longe demais do corpo vira um espectro do mal
const AVISO_ESPIRITO = 30, LIMITE_ESPIRITO = 45;
function spiritTick(p) {
  const c = (G.corpos || []).find(c => c.pid === p.id); if (!c) { p.sp = null; return; }
  const s = p.sp || (p.sp = { x: c.x, y: c.y }); let a = +p.x || 0, b = +p.y || 0; const m = Math.hypot(a, b);
  if (m > .15) { a *= .22 / Math.max(1, m); b *= .22 / Math.max(1, m); const x = s.x + a, y = s.y + b; if (inside(x, y) && (y >= SH) === (c.y >= SH) && (y >= UY) === (c.y >= UY)) { s.x = x; s.y = y; } }
  const d = dist(s.x, s.y, c.x, c.y);
  if (d > LIMITE_ESPIRITO) {
    const g = spawn(K.GHOST, s.x | 0, s.y | 0, { n: `Espectro de ${c.n || 'um herói'}`, pow: 1.6 }); if (g) { g.hp = maxHp(g); puff(g.x, g.y - .5, '#8dff9a', 20, 1.2); }
    G.corpos = G.corpos.filter(w => w !== c); p.sp = null; p.dead = 1; tell(p, 'Você se afastou demais do corpo e virou um espectro do mal. Escolha viver de novo');
  } else if (d > AVISO_ESPIRITO) { if (!s.warn) { s.warn = 1; tell(p, 'Volte: longe demais do corpo você vira um espectro do mal'); } } else s.warn = 0;
}
// acampamento do jogador: vale como ponto de renascimento 10 vezes
const CAMP_PRICE = 50, CAMP_USES = 10;
function acampar(p, u) {
  if (u.y >= SH && u.y < MY) return tell(p, 'Não dá para acampar dentro de casas ou no subsolo');
  // vale no mundo e nos mapas; se o herói estiver sobre um mato ou pedra, monta no chão livre ao lado
  const livre = j => !obj[j] && !fire[j] && ter[j] > 2 && walk(j, u.k), i = (find(at(u.x | 0, u.y | 0), u.k, livre, 40) || []).pop();
  if (i === undefined) return tell(p, 'Não há chão livre por perto para o acampamento');
  if (p.gold < CAMP_PRICE) return tell(p, `Faltam ${Math.ceil(CAMP_PRICE - p.gold)} de ouro`);
  const dono = p.key || p.id, id = `${dono}:${G.t}`; p.gold -= CAMP_PRICE;
  G.camps = (G.camps || []).filter(c => c.dono !== dono); G.camps.push({ id, dono, k: u.k | 0, x: X(i) + .5, y: Y(i) + .5, n: CAMP_USES });
  p.rp = { t: 'camp', id }; tell(p, `Acampamento montado: você renasce aqui (${CAMP_USES} vezes)`);
}
// onde renascer: acampamento ou hospital escolhido; -1 usa a vila, como sempre
function respawnSpot(p, r) {
  const q = p.rp; if (!q) return -1; let i = -1;
  if (q.t === 'camp') { const c = (G.camps || []).find(c => c.id === q.id); if (c) { i = at(c.x | 0, c.y | 0); if (--c.n <= 0) { G.camps = G.camps.filter(w => w !== c); p.rp = null; tell(p, 'O acampamento se desfez no último renascimento'); } return i; } }
  else if (obj[q.i] === OB.HOSPITAL) { const path = find(q.i, r, j => walk(j, r) && !obj[j] && !fire[j], 200); if (path) return path[path.length - 1]; return -1; }
  p.rp = null; tell(p, 'Seu ponto de renascimento não existe mais'); return -1;
}
// magias de cura e reviver: quem estava caído levanta no mesmo lugar, com o que tinha. Devolve quantos levantaram
function reviver(by, r, max) {
  let n = 0;
  for (const c of [...(G.corpos || [])]) {
    const p = PL.get(c.pid), u = c.u; if (n >= max || !p || p.uid || dist(by.x, by.y, c.x, c.y) > r && !(p.sp && dist(by.x, by.y, p.sp.x, p.sp.y) <= r) || hostile(by, u)) continue;
    Object.assign(u, { x: c.x, y: c.y, pl: p.id, foe: 0, flee: 0, path: null, act: '', w: 0, sick: 0, hun: 0, shield: G.t + 60 }); if (u.old) { u.old = 0; u.age = Math.min(u.age, 30); } u.hp = maxHp(u) * .4;
    units.push(u); byId.set(u.id, u); p.uid = u.id; p.dead = 0; p.sp = null; p.out = 0; p.legacy = 0; n++; if (typeof soltaAlma === 'function') soltaAlma(a => a.uid === u.id); G.corpos = G.corpos.filter(w => w !== c);
    puff(u.x, u.y - .5, '#fff5c0', 20, 1.2); tell(p, `${by.n || 'Alguém'} trouxe você de volta`);
  }
  return n;
}
function players() {
  if (G.corpos) G.corpos = G.corpos.filter(c => PL.has(c.pid));
  for (const p of PL.values()) {
    if (p.cd > 0) p.cd--; if (p.cd2 > 0) p.cd2--;
    if (!p.uid && p.dead) {
      while (p.q.length) { const [c, x] = p.q.shift(); if (c === 'viver') viver(p, x); }
      if (p.dead === 2) spiritTick(p);
      const c = p.dead === 2 && G.t % 40 === 0 && (G.corpos || []).find(c => c.pid === p.id);
      if (c) { const h = units.find(w => !w.pl && w.cls === 'clerigo' && w.hp > 0 && (dist(w.x, w.y, c.x, c.y) < 5 || p.sp && dist(w.x, w.y, p.sp.x, p.sp.y) < 5) && !hostile(w, c.u)); if (h) reviver(h, 5, 1); }
      continue;
    }
    if (!p.uid && !p.out && --p.wait <= 0) embody(p);
  }
}
const envoy = (u, race) => near(u, 6, w => w.k === race && !w.pl && !w.ally && w.hp > 0 && w.age >= ADULT);
const person = (u, r = 2.4) => near(u, r, w => w.k < 4 && !isMon(w.k) && w.fol !== u.id && !hostile(u, w)) || near(u, r, w => w.k < 4 && !hostile(u, w));

// toque no mapa: acha o caminho até o ponto (ou o tile andável mais perto dele)
function goTo(p, u, t) {
  p.walk = null; if (!(t >= 0 && t < N)) return;
  let best = 1e9; const tx = X(t), ty = Y(t), path = find(at(u.x, u.y), u.k, j => { const d = (X(j) - tx) ** 2 + (Y(j) - ty) ** 2; if (d < best) best = d; return d === 0; }, 8000)
    || find(at(u.x, u.y), u.k, j => (X(j) - tx) ** 2 + (Y(j) - ty) ** 2 <= best, 8000);
  if (path) { if (p.target) setTarget(p, u, 0); p.walk = path.slice(1); p.wd = 99; p.stuck = 0; if (!p.walk.length) p.walk = null; }
}
// pedidos entre jogadores (grupo e casamento): quem recebe vê os botões Aceitar e Recusar
const playerNear = u => near(u, 5, w => w.pl && w.k < 4 && w.hp > 0 && !hostile(u, w));
function askPlayer(p, u, w, kind) {
  const q = PL.get(w.pl); if (!q) return;
  if (p.ask && p.ask.from === q.id && p.ask.kind === kind && p.ask.t > G.t) return answer(p, u, 1);
  q.ask = { from: p.id, name: u.n, kind, t: G.t + 1200 }; tell(q, `${u.n} ${kind === 'casar' ? 'pediu você em casamento' : 'convidou você para o grupo'}`); tell(p, `Pedido enviado a ${w.n}`);
}
// x = posição na mochila + 100 * jeito (0 dar, 1 vender barato, 2 vender pelo preço cheio, 3 trocar)
function offer(p, u, x) {
  const k = x % 100, mode = x / 100 | 0, it = bagOf(p)[k], w = playerNear(u) || near(u, 5, w => w.av && w.hp > 0 && !hostile(u, w)); if (!it) return;
  if (w && w.av && !w.pl) return avDeal(p, u, w, k, mode);
  if (!w) return tell(p, 'Chegue perto do outro jogador'); const q = PL.get(w.pl); if (!q) return;
  const price = mode === 1 ? sellPrice(it) : mode === 2 ? sellPrice(it) * 2 : 0;
  q.ask = { from: p.id, name: u.n, kind: mode === 3 ? 'troca' : 'item', it: { t: it.t, i: it.i }, req: it.req, price, t: G.t + 1200 };
  tell(q, `${u.n} ofereceu ${itemName(it)}`); tell(p, `Oferta enviada a ${w.n}`);
}
// passa o item: quem recebe paga o preço ou, na troca, entrega o item "back" da própria mochila
function deal(p, u, back) {
  const a = p.ask; if (!a || a.t <= G.t || a.kind !== (back === undefined ? 'item' : 'troca')) return;
  const q = PL.get(a.from), w = q && byId.get(q.uid); if (!w || w.hp <= 0 || dist(u.x, u.y, w.x, w.y) > 8) return tell(p, 'Fiquem perto um do outro');
  const k = bagOf(q).findIndex(it => it.t === a.it.t && it.i === a.it.i && it.req === a.req); if (k < 0) { p.ask = null; return tell(p, 'O item não está mais disponível'); }
  const mine = back === undefined ? null : bagOf(p)[back]; if (back !== undefined && !mine) return;
  if (p.gold < a.price) return tell(p, `Faltam ${Math.ceil(a.price - p.gold)} de ouro`);
  const stacks = (who, it) => (it.t === 'm' || it.t === 'p') && bagOf(who).some(o => o.t === it.t && o.i === it.i);
  if (!mine && bagOf(p).length >= bagMax(p) && !stacks(p, a.it)) return tell(p, 'Sua mochila está cheia');
  takeOne(q, k); if (mine) { const m = { t: mine.t, i: mine.i, req: mine.req }; takeOne(p, back); addItem(p, a.it.t, a.it.i, a.req); addItem(q, m.t, m.i, m.req); tell(q, `Troca feita: você recebeu ${itemName(m)}`); }
  else { addItem(p, a.it.t, a.it.i, a.req); p.gold -= a.price; q.gold += a.price; tell(q, a.price ? `${u.n} comprou por ${a.price} de ouro` : `${u.n} recebeu o item`); }
  p.ask = null; tell(p, `Você recebeu ${itemName(a.it)}`);
}
function answer(p, u, yes) {
  if (yes && p.ask && p.ask.kind === 'item') return deal(p, u);
  const a = p.ask; p.ask = null; if (!a || a.t <= G.t) return;
  const q = PL.get(a.from), w = q && byId.get(q.uid); if (!w || w.hp <= 0) return tell(p, 'Quem pediu não está mais aqui');
  if (!yes) return tell(q, `${u.n} recusou`);
  if (a.kind === 'bebe') { if (lying(p, a.i) && lying(q, a.i)) newBaby(p, u, w, a.i); return; }
  if (a.kind === 'casar') {
    if (u.mate && byId.has(u.mate) || w.mate && byId.has(w.mate)) return tell(p, 'Um de vocês já é casado');
    marry(u, w); quest(u, 'casar'); quest(w, 'casar'); tell(q, `${u.n} aceitou o casamento`); return tell(p, `Você casou com ${w.n}`);
  }
  const key = w.party || q.id; if (members(key).length >= PARTY_MAX) return tell(p, 'O grupo está cheio');
  q.party = w.party = key; p.party = u.party = key; tell(q, `${u.n} entrou no grupo`); tell(p, `Você entrou no grupo de ${w.n}`);
}
function playerLive(u, i, sp) {
  const p = PL.get(u.pl); if (!p) { u.pl = 0; return; }
  if (!u.cls) outfit(p, u);
  gate(p, u); i = at(u.x, u.y);
  if (u.frozen > G.t) return;
  const v = vils.get(u.v), dry = walk(i, u.k), swim = !dry && i < W * SH && ter[i] <= 2; let s = sp * 1.7 * (u.carry ? .9 : 1) * fase6Vel(p, u); if (!swim) u.boat = 0; else if (!u.boat && pertoDoBarco(u)) { u.boat = 1; tell(p, 'Você pegou um barco'); } if (!dry && !passaVoando(u, u.x, u.y)) { s *= u.boat ? 1.3 : swim ? .55 : .4; if (!u.boat && (!swim || ter[i] === 0)) u.hp -= .04; } u.swim = swim;
  let a = +p.x || 0, b = +p.y || 0; if (Math.hypot(a, b) > .15 || p.hold) p.walk = null;
  else if (p.walk) { // caminha até o ponto tocado
    const t = p.walk[0], dx = X(t) + .5 - u.x, dy = Y(t) + .5 - u.y, d = Math.hypot(dx, dy);
    if (d < .35 || (p.stuck = d < p.wd - .01 ? 0 : p.stuck + 1) > 30) { p.walk.shift(); if (!p.walk.length) p.walk = null; p.wd = 99; p.stuck = 0; } else { p.wd = d; const k = Math.min(1, d / s); a = dx / d * k; b = dy / d * k; }
  }
  const m = Math.hypot(a, b); u.moving = m > .15;
  if (u.moving) {
    if (u.lie) { u.lie = false; p.bed = null; } // andar é levantar da cama
    a *= s / Math.max(1, m); b *= s / Math.max(1, m); if (u.w > 0) { u.w = 0; u.act = ''; } if (Math.abs(a) > .01) u.dir = a < 0 ? 2 : 0;
    const ok = (x, y) => inside(x, y) && y < SH === u.y < SH && (walk(at(x, y), u.k) || passaVoando(u, x, y) || !dry || y < SH && ter[at(x, y)] <= 2); /* nadando não se sai da superfície */ if (ok(u.x + a, u.y)) u.x += a; if (ok(u.x, u.y + b)) u.y += b;
  }
  if (!v) { const w = vilNear(u.x, u.y, 4, u.k); if (w) { u.v = w.id; tell(p, `Você agora mora em ${w.n}`); } }
  else if (u.carry && (dist(u.x, u.y, v.x + .5, v.y + .5) < 2.6 || obj[i] === OB.HOUSE && own[i] === v.id || roomOf(u))) { u.act = 'entregar'; p.gold += u.cn; arrive(u); puff(u.x, u.y - .7, '#8fd14f', 3); }
  if (u.w > 0 && u.act) { u.w -= 1 + u.st[3] * .04; if (u.w <= 0) { const t = u.tile, q = [u.x, u.y]; u.x = X(t) + .5; u.y = Y(t) + .5; if (u.act === 'extrair') extract(p, u, t); else { if (u.act === 'plantar') quest(u, 'planta'); arrive(u); } [u.x, u.y] = q; u.act = ''; } else return; }
  while (p.q.length) { const [c, x] = p.q.shift(); command(p, u, v, i, c, x); }
  p.lx = u.x; p.ly = u.y;
  if (u.puri) { // andar ou apanhar interrompe
    if (Math.hypot(u.x - u.puri.x, u.y - u.puri.y) > .3 || u.apanhou > G.t) { u.puri = null; tell(p, 'Descorrupção interrompida'); }
    else if (G.t >= u.puri.t) { u.puri = null; purificarArea(u); }
    else { if (G.t % 10 === 0) puff(u.x, u.y - .4, '#ffe98a', 3, .8); regen(u); curaBarraca(u); return; }
  }
  petTick(p, u);
  if (p.auto) autoTick(p, u, i);
  chase(p, u, i, s); regen(u); curaBarraca(u);
  if (p.hold && !u.cd && !u.w) use1(p, u, v, i);
}
// corpo a corpo acerta o alvo e todos os inimigos colados
function golpear(u, f, mul = 1) {
  if (rangeOf(u) <= 2 && !isPrey(f.k)) for (const w of units.filter(w => w !== f && w.hp > 0 && !isPrey(w.k) && hostile(u, w) && dist(u.x, u.y, w.x, w.y) < 1.7)) strike(u, w, .8);
  strike(u, f, mul);
}
// combate automático (p.auto: 1 ataque, 2 revide, 4 masmorra). Só age quando o jogador não está conduzindo
function autoTick(p, u, i) {
  if (u.moving || p.walk || p.hold || u.w > 0 || u.puri || u.hidden > G.t || (G.t + u.id) % 5) return;
  const den = p.auto & 4 && u.y >= UY && u.y < MY, atk = p.auto & 1 || den; let t = p.target && byId.get(p.target);
  if (!t || t.hp <= 0 || dist(u.x, u.y, t.x, t.y) > 22) {
    const reach = den ? 22 : 8; let best = reach; t = null;
    for (const w of units) {
      if (w.hp <= 0 || w === u || isPrey(w.k) || w.hidden > G.t || (w.y >= UY) !== (u.y >= UY) || !hostile(u, w) || !(atk || u.por && u.por[w.id] > G.t)) continue;
      const d = dist(u.x, u.y, w.x, w.y); if (d < best) { best = d; t = w; }
    }
    p.target = t ? t.id : 0;
  }
  if (!t) {
    if (den) { const c = around(u, i, j => obj[j] === OB.CHEST); if (c >= 0) openChest(p, u, c); }
    return;
  }
  if ((G.t + u.id) % 20 || !u.cls || dist(u.x, u.y, t.x, t.y) > Math.max(2.5, rangeOf(u)) || u.wp === ESPADA) return;
  for (let s = 2; s >= 0; s--) if (u.rank[s] && !((u.ccd[s] || 0) > G.t) && mpOf(u) >= CLASS_COST[s]) return useClass(p, u, s);
  const n = (u.skills || []).findIndex(id => !((u.cds || {})[id] > G.t) && mpOf(u) >= SKILL_COST[SKILLS[id][1]]); if (n >= 0) useSkill(p, u, n);
}
function around(u, i, test) { let best = -1, bd = 1.9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = X(i) + a, y = Y(i) + b; if (!inside(x, y)) continue; const j = at(x, y), d = Math.hypot(x + .5 - u.x, y + .5 - u.y); if (d < bd && test(j)) { bd = d; best = j; } } return best; }
function use1(p, u, v, i) {
  if (cavaFerramenta(p, u, i)) return;
  if (escavar(p, u)) return;
  const chest = around(u, i, j => obj[j] === OB.CHEST); if (chest >= 0) return openChest(p, u, chest);
  const tg = p.target && byId.get(p.target), alvo = tg && tg.hp > 0 && (hostile(u, tg) || isPrey(tg.k)) && dist(u.x, u.y, tg.x, tg.y) <= Math.max(1.7, rangeOf(u)) + .5 ? tg : null; // o alvo marcado tem prioridade
  const f = alvo || near(u, Math.max(1.7, rangeOf(u)), w => hostile(u, w) && !(isPrey(w.k))) || near(u, Math.max(1.6, u.k === 1 ? 3 : 0), w => isPrey(w.k));
  if (f) {
    return golpear(u, f, isPrey(f.k) ? 1.5 : 1);
  }
  if (tainted(i)) { if (!u.puri) { u.puri = { t: G.t + PURI_T, x: u.x, y: u.y }; p.target = 0; p.walk = null; tell(p, 'Descorrompendo: fique parado por 5 segundos'); } return; }
  const work = (act, w, test) => { const j = around(u, i, test); if (j < 0) return false; if (u.carry) { p.gold += u.cn; u.carry = 0; u.cn = 0; } /* a carga anterior é paga, sem bloquear a ação */ u.act = act; u.w = w; u.tile = j; u.dir = X(j) + .5 < u.x ? 2 : 0; return true; };
  const ob = obraPerto(u); if (ob) { u.act = 'erguer'; u.w = 20; u.tile = ob.i; return; }
  // quem está numa missão de madeira corta a árvore antes de colher a moita do lado
  const wood = (G.mis && G.mis.k === 'madeira' || p.quest && p.quest.k === 'madeira');
  if (wood && work('cortar', 18, j => isTree(obj[j]) || obj[j] === OB.DARKTREE)) return;
  if (work('colher', 9, j => obj[j] === OB.BUSH && od[j] > 0 || obj[j] === OB.FARM && od[j] >= 200 && own[j] === u.v)) return;
  if (work('extrair', ORE_TIME, j => obj[j] === OB.ORE)) return;
  if (work('cortar', 18, j => isTree(obj[j]) || obj[j] === OB.DARKTREE)) return; if (work('minerar', 24, j => obj[j] === OB.ROCK || obj[j] === OB.CRYSTAL || ter[j] >= 8 && ter[j] <= 10)) return;
  u.cd = 6; u.hit = G.t;
}
// códigos secretos (caixa nas Opções); só valem para o dono do mapa
const CODIGOS = {
  ARSENAL: (p, u) => { WEAPONS.forEach((w, i) => { if (w.myth && i !== ESPADA && !bagOf(p).some(it => it.t === 'w' && it.i === i)) bagOf(p).push({ t: 'w', i, n: 1 }); }); return 'Armas épicas na mochila, sem nível'; },
  LENDA: (p, u) => { const l = Object.keys(SKILLS).filter(k => SKILLS[k][1] === 4 && !k.includes(':')), k = knownOf(u); for (const id of l) if (!k.includes(id)) k.push(id); u.skills = l.slice().sort(() => rnd() - .5).slice(0, 4); u.cds = {}; if (u.rank) u.rank = [MAXRANK, MAXRANK, MAXRANK]; return 'Poderes lendários liberados'; },
  MALAKAR: (p, u) => { bagOf(p).push({ t: 'w', i: ESPADA, n: 1 }); return 'Espada de Malakar na mochila'; },
  DIEGO: (p, u) => { bagOf(p).push({ t: 'w', i: ESPADA_REI, n: 1 }); return 'Espada do Rei Afogado na mochila'; },
  OURO: p => { p.gold += 100000; return '+100000 de ouro'; },
  NIVEL: (p, u) => { const alvo = u.lvl + 10; u.sharing = 1; for (let n = 0; n < 200 && u.lvl < alvo; n++) gain(u, xpNeed(u.lvl) / 3); u.sharing = 0; u.hp = maxHp(u); return `Nível ${u.lvl}`; },
  IMORTAL: (p, u) => { u.deus = u.deus ? 0 : 1; u.hp = maxHp(u); return u.deus ? 'Imortal ligado' : 'Imortal desligado'; }
};
// "tpa" liga e desliga o teletransporte (3 toques na tela no lugar desejado)
function codigo(p, u, x) {
  if (p !== PL.get('eu')) return;
  const c = String(x).trim().toUpperCase();
  if (c === 'TPA') { p.tpaOk = !p.tpaOk; return tell(p, p.tpaOk ? 'Teletransporte ligado: com a câmera livre, toque no lugar' : 'Teletransporte desligado'); }
  const f = CODIGOS[c]; if (f) tell(p, f(p, u));
}
// 3 toques no mesmo ponto da superfície (com "tpa" ligado): o herói vai para lá
function teleTap(p, u, i) {
  if (!p || !p.tpaOk || !u) return; i = +i;
  if (!(i >= 0 && i < W * SH)) return;
  if (!walk(i, u.k) || obj[i] || fire[i]) return tell(p, 'Não dá para ir aí');
  teleport(u, X(i), Y(i)); tell(p, 'Teleportado');
}
function command(p, u, v, i, c, x) {
  if (c === 'nome') return rename(p, x);
  if (c === 'codigo') return codigo(p, u, x);
  if (c === 'tele') return teleTap(p, u, x);
  if (c === 'npc') return npcCmd(p, u, x);
  if (c === 'cidade') return cidadeCmd(p, u, x);
  if (c === 'fundar' || c === 'obra' || c === 'desobra' || c === 'funcao' || c === 'saque' || c === 'guerra' || c === 'vitoria' || c === 'cofre') return vilaCmd(p, u, c, x);
  if (c === 'tropa') return tropaCmd(p, u, x);
  if (c === 'casa') return casaCmd(p, u, x);
  if (c === 'ir') return goTo(p, u, x);
  if (c === 'aprender') return learnNode(p, u, x);
  if (c === 'nivelar') return upNode(p, u, x);
  if (c === 'vestir') return wearSkill(p, u, x);
  if (c === 'skill') return useSkill(p, u, x);
  if (c === 'alvo') return setTarget(p, u, x);
  if (c === 'mirar') return setTarget(p, u, x, 1);
  if (c === 'auto') { p.auto = x & 7; if (!p.auto) p.target = 0; return; }
  if (c === 'falar') return talk(p, u, byId.get(x));
  if (c === 'trono' || c === 'guerra' || c === 'paz' || c === 'romper' || c === 'pacto') return royal(p, u, c, x);
  if (c === 'equipar') return equip(p, u, x);
  if (c === 'joia') return buy(p, u, 'j', x);
  if (c === 'vender') return sell(p, u, x);
  if (c === 'vendertudo') return sellLoot(p, u);
  if (c === 'usar') return drink(p, u, x);
  if (c === 'pmago') return buyMage(p, u, x);
  if (c === 'forjar') return forjar(p, u, x);
  if (c === 'encantar') return encantar(p, u, x);
  if (c === 'pet') return petCmd(p, u, x);
  if (c === 'av') return avCmd(p, u, x);
  if (c === 'ordem') { if (ORDENS[x]) p.ordem = x; return; }
  if (c === 'oficio') { if (!servicoPerto(u, 'mestre')) return tell(p, 'Converse com o Mestre de ofícios'); return escolheOficio(p, x); }
  if (c === 'magoq') return missaoMago(p, u);
  if (c === 'aprendermago') return aprenderMago(p, u, x);
  if (c === 'tarot') return lerTarot(p, u);
  if (c === 'fabricar') return fabricar(p, u, x);
  if (c === 'acampar') return acampar(p, u);
  if (c === 'pocao') return buy(p, u, 'p', 0);
  if (c === 'classe') return useClass(p, u, x);
  if (c === 'subir') return upgrade(p, u, x);
  if (c === 'comprar') return buy(p, u, 'w', x);
  if (c === 'merc') return mercCompra(p, u, x);
  if (c === 'armadura') return buy(p, u, 'a', x);
  if (c === 'mochila') return buyPack(p, u);
  if (c === 'grupo') return groupAction(p, u);
  if (c === 'aceitar') return answer(p, u, x);
  if (c === 'sala') return roomAct(p, u, x);
  if (c === 'geral') return mainCmd(p, u, x);
  if (c === 'fe') return bencaoFe(p, u);
  if (c === 'purifica') return feVila(u) && criaPurifica(p, u);
  if (c === 'lado') return sideCmd(p, u, x);
  if (c === 'coroa') return coroaCmd(p, u, x);
  if (c === 'oferta') return offer(p, u, x);
  if (c === 'trocar') return deal(p, u, x);
  if (c === 'heroica') return heroic(p, u);
  if (c === 'peixe') return pescar(p, u, x);
  if (c === 'dados') return jogarDados(p, u, x);
  if (c === 'agir') { if (!u.cd) use1(p, u, v, i); return; }
  if (c === 'ponto') { if (u.pts > 0 && x >= 0 && x < 6) { u.pts--; u.st[x]++; if (!x) u.hp += 1.6; } return; }
  if (c === 'especial') { if (p.cd > 0) return; p.cd = 240; return special(p, u); }
  if (c === 'construir') {
    if (!v) return tell(p, 'Abra Construir para fundar a sua vila');
    const goal = topLevel(v), h = around(u, i, j => obj[j] === OB.HOUSE && own[j] === v.id && od[j] >> 3 < goal);
    if (h >= 0) { if (v.wood < 6 || v.stone < 4) return tell(p, 'Melhorar a casa pede 6 de madeira e 4 de pedra na vila'); v.wood -= 6; v.stone -= 4; u.act = 'melhorar'; u.w = 30; u.tile = h; return; }
    if (v.minha) return tell(p, 'Na sua vila, use o menu Construir');
    if (own[i] !== v.id && own[i] || dist(u.x, u.y, v.x, v.y) > 14) return tell(p, 'Construa perto da sua vila'); if (!buildable(i)) return tell(p, 'Não dá para construir aqui');
    if (typeof predioOcupa === 'function' && predioOcupa(i)) return tell(p, 'Já tem uma construção aqui');
    if (roomy(i)) { if (v.wood < 5) return tell(p, 'A vila precisa de 5 de madeira'); v.wood -= 5; u.act = 'construir'; } else if (ter[i] !== 3) u.act = 'plantar'; else return tell(p, 'Muito perto de outra casa');
    u.w = 30; u.tile = i; return;
  }
  const w = p.npc ? p.npc : c === 'aliar' && x ? envoy(u, x - 1) : c === 'casar' && playerNear(u) || person(u); if (!w) return tell(p, 'Ninguém por perto para conversar'); const o = vils.get(w.v), charm = u.st[5] * .02 + (w.trait === 'bondoso' ? .15 : 0) - (w.trait === 'agressivo' ? .15 : 0); if (u.cd) return; u.cd = 12;
  if (c === 'presentear') {
    if (!v) return tell(p, 'Você precisa de uma vila'); if (v !== o && o && v.food >= 8) { v.food -= 8; comercio(u, v, o, 'food', 8); return tell(p, `Troca feita com ${o.n}. ${POVO(o.r).n} gostam mais do seu povo`); }
    if (v.food < 3) return tell(p, 'A vila está sem comida para presentear'); v.food -= 3; w.hun = 0; w.like = (w.like || 0) + .25; memoria(w, p.id, 15, -25, 'presente').pr++; shift(u.k, w.k, 2); gain(u, 4); quest(u, 'presente'); emote(w, 'feliz'); puff(w.x, w.y - .7, '#ff7aa8', 4, .8); return tell(p, `${w.n} agradece o presente`);
  }
  if (c === 'recrutar') {
    if (w.pl) return tell(p, 'Essa pessoa já tem dono do próprio destino'); if (ehReal(w)) return tell(p, 'Reis e rainhas não seguem recrutadores'); if (w.age < ADULT) return tell(p, `${w.n} ainda é criança`); if (units.filter(q => q.fol === u.id && !q.ex).length >= 2 + (u.st[5] / 4 | 0)) return tell(p, 'Seu carisma não segura mais gente');
    if (rnd() < .3 + charm + (w.like || 0) + (w.k === u.k ? .2 : -.1)) { w.fol = u.id; w.folT = G.t + YEAR * 8; w.path = null; w.act = ''; w.raid = 0; gain(u, 5); quest(u, 'recruta'); emote(w, 'aperto'); return tell(p, `${w.n} agora segue você`); } emote(w, 'nao'); return tell(p, `${w.n} não quis ir. Tente um presente`);
  }
  if (c === 'casar') {
    if (u.mate && byId.has(u.mate)) return tell(p, 'Você já é casado'); if (w.mate && byId.has(w.mate) || w.age < ADULT) return tell(p, `${w.n} não está disponível`); if (w.id === u.par || w.id === u.par2 || w.par === u.id || w.par2 === u.id || u.par && w.par === u.par) return tell(p, 'Vocês são da mesma família'); if (w.pl) return askPlayer(p, u, w, 'casar');
    if (podeCasar(memDe(w, p.id))) { marry(u, w); quest(u, 'casar'); gain(u, 15); return tell(p, `${w.n} aceitou! Os filhos podem herdar sua história`); } emote(w, 'suor'); return tell(p, faltaCasar(memDe(w, p.id)));
  }
  if (c === 'aliar') {
    if (w.k === u.k) return tell(p, 'Procure alguém de outro povo'); if (allied(u.k, w.k)) return tell(p, 'Os povos já são aliados'); const r = relOf(u.k, w.k), boss = G.realms[u.k].king === u.id || G.realms[w.k].king === w.id;
    if (G.t < (p.pact || 0)) return tell(p, 'Espere um pouco antes de propor de novo'); p.pact = G.t + 300;
    if (r + u.st[5] * 1.5 + (boss ? 20 : 0) + rnd() * 20 > 45) { if (atWar(u.k, w.k)) setWar(u.k, w.k, false); G.ally[key(u.k, w.k)] = 1; G.rel[key(u.k, w.k)] = Math.max(45, r); quest(u, 'alianca'); gain(u, 40); say(`${u.n} sela a aliança entre ${RACES[u.k].n} e ${RACES[w.k].n}`, '#8fd14f'); return tell(p, 'Aliança selada!'); } shift(u.k, w.k, 3); return tell(p, 'Ainda falta confiança entre os povos. Troque presentes');
  }
}
function special(p, u) {
  const foes = r => units.filter(w => dist(u.x, u.y, w.x, w.y) < r && hostile(u, w)); u.hit = G.t; const tg = u.k === 0 ? units.filter(w => w.k < 4 && dist(u.x, u.y, w.x, w.y) < 5 && !hostile(u, w)) : u.k === 1 ? foes(7).slice(0, 5) : [];
  if (u.k === 0) for (const w of units) { if (w.k < 4 && dist(u.x, u.y, w.x, w.y) < 5 && !hostile(u, w)) { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * .5); w.sick = 0; w.rage = G.t + 60; puff(w.x, w.y - .5, '#ffe98a', 4, .8); } }
  else if (u.k === 1) for (const w of tg) strike(u, w, 1.6);
  else if (u.k === 2) { G.shake = 6; for (const w of foes(3)) { conflict(u, w); hurt(w, atkOf(u) * 1.8); w.cd = 30; if (w.hp <= 0) kill(u, w); } }
  else { u.rage = G.t + 140; puff(u.x, u.y - .5, '#e8404f', 14, 1); }
  spellFx('e' + u.k, u, u, tg);
}
