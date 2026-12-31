// Fase 3: mundo vivo. Memória dos NPCs, reputação, interações, casamento, eventos, cidades, casa e mercado.
// Tudo é opcional no save: campos ausentes valem o padrão, então jogos antigos abrem normalmente.
const MEM_MAX = 80; // quantos NPCs guardam lembranças; o mais antigo esquece
const limita = (n, a, b) => Math.max(a, Math.min(b, n));
const memDe = (w, pid) => (w && w.m && w.m[pid]) || null;
function lembra(w, pid) {
  const l = G.memL || (G.memL = []); if (!w.m) w.m = {};
  if (!w.m[pid]) { w.m[pid] = { c: 0, f: 0, e: '', pr: 0, dg: 0, ca: 0 }; if (!l.includes(w.id)) l.push(w.id); while (l.length > MEM_MAX) { const o = byId.get(l.shift()); if (o) delete o.m; } }
  return w.m[pid];
}
function memoria(w, pid, c, f = 0, e = '') { const m = lembra(w, pid); m.c = limita(m.c + c, -100, 100); m.f = limita(m.f + f, 0, 100); if (e) m.e = e; return m; }
// reputação por povo: c = confiança (-100 a 100), f = medo (0 a 100)
const repDe = (pid, r) => ((G.rep || (G.rep = {}))[pid] || (G.rep[pid] = [0, 1, 2, 3].map(() => ({ c: 0, f: 0 }))))[r];
function reputa(pid, r, c, f = 0) {
  if (r > 3) return; const q = repDe(pid, r), antes = q.c; q.c = limita(q.c + c, -100, 100); q.f = limita(q.f + f, 0, 100);
  const p = PL.get(pid); if (p && antes > -50 && q.c <= -50) tell(p, `Você agora é procurado pelos ${RACES[r].n}`);
}
const nomeRep = c => c <= -50 ? 'Procurado' : c <= -20 ? 'Malvisto' : c < 20 ? 'Neutro' : c < 60 ? 'Respeitado' : 'Herói';
const procurado = (s, w) => s.job === 'soldado' && !s.pl && !!w.pl && s.k < 4 && !!G.rep && !!G.rep[w.pl] && G.rep[w.pl][s.k].c <= -50;
const hostilNpc = (w, u) => { const m = u && u.pl && memDe(w, u.pl); return !!m && m.c <= -40; };
function falaMemoria(w, u) {
  const m = u && u.pl && memDe(w, u.pl); if (!m) return '';
  if (m.f >= 40) return 'Por favor, não me machuque!';
  if (m.c <= -40) return 'Eu não esqueci o que você fez';
  if (m.e === 'salvo') return 'Devo minha vida a você';
  if (m.c >= 40) return 'Que bom ver você!';
  return '';
}
// ---- acontecimentos entre o jogador e os NPCs ----
function mundoFeito(p, u, k, n = 1) {
  if (k === 'chefe' || k === 'casa') { if (u.party) for (const w of members(u.party)) if (w !== u && !w.pl) { const m = lembra(w, p.id); if (k === 'chefe') m.dg++; else m.ca = 1; m.c = limita(m.c + 8, -100, 100); } }
  if (k === 'presente') reputa(p.id, u.k, 2); else if (k === 'troca') reputa(p.id, u.k, 1);
}
function mundoGolpe(a, b) {
  if (!a.pl || b.pl || b.k > 3 || a.party && a.party === b.party) return;
  if (G.t < (b.ferido || 0)) return; b.ferido = G.t + 200;
  if (atWar(a.k, b.k) && !b.m) return; // inimigo de guerra comum não precisa lembrar
  memoria(b, a.pl, -40, 45, 'ferido'); reputa(a.pl, b.k, -4, 3);
}
function mundoMorte(a, b) {
  if (!a.pl) return;
  if (b.k < 4 && !b.pl && !b.mal && !b.den) { reputa(a.pl, b.k, atWar(a.k, b.k) ? -3 : -15, 8); if (a.k !== b.k && atWar(a.k, b.k)) reputa(a.pl, a.k, 2); for (const w of units) if (w.k === b.k && !w.pl && w !== b && dist(w.x, w.y, b.x, b.y) < 5) memoria(w, a.pl, -15, 30, 'viu'); }
  if (b.k > 3 && isMon(b.k)) { const w = b.foe && byId.get(b.foe); if (w && w.k < 4 && !w.pl && w.hp > 0) { memoria(w, a.pl, 25, -30, 'salvo'); reputa(a.pl, w.k, 3); emote(w, 'feliz'); } const v = vilNear(b.x, b.y, 12); if (v && v.r < 4 && G.t >= (b.boss ? 0 : v.agr || 0)) { v.agr = G.t + 100; reputa(a.pl, v.r, 1); } }
}
// NPC anda mais devagar dentro da própria cidade, fora de emergência
const passo = u => u.k < 4 && !u.pl && !u.hero && u.v && !u.raid && !u.foe && !(u.flee > 0) && !u.marcha && !u.party && !u.fol && !u.trade && own[at(u.x, u.y)] === u.v && !(vils.get(u.v)?.alarme > G.t) ? .7 : 1;
// quem tem medo do herói foge dele
function temeHeroi(u) {
  if (!u.m || u.job === 'soldado' || u.party) return false;
  for (const pid in u.m) { if (u.m[pid].f < 40) continue; const p = PL.get(pid), h = p && byId.get(p.uid); if (h && dist(u.x, u.y, h.x, h.y) < 3.5) { u.flee = 40; u.fx = u.x + (u.x - h.x) * 5; u.fy = u.y + (u.y - h.y) * 5; emote(u, 'medo', .3); return true; } }
  return false;
}
// ---- casamento: duas masmorras juntos no grupo, uma casa erguida no grupo e três presentes ----
const casaReq = m => ({ pr: m ? m.pr : 0, dg: m ? m.dg : 0, ca: m ? m.ca : 0 });
const podeCasar = m => !!m && m.pr >= 3 && m.dg >= 2 && m.ca > 0 && m.c > -20;
const faltaCasar = m => { const q = casaReq(m); return `Para casar: presentes ${Math.min(q.pr, 3)}/3, masmorras juntos no grupo ${Math.min(q.dg, 2)}/2, casa feita no grupo ${q.ca ? '1' : '0'}/1`; };
// ---- menu do NPC: x = id * 10 + ação ----
const TROCA_OFICIO = { mineiro: [() => ORE0, 35], cacador: [() => 0, 30], lenhador: [() => COGU, 18], campones: [() => ERVA, 14] };
const trocaDe = w => TROCA_OFICIO[w.job] || TROCA_OFICIO.campones;
function npcCmd(p, u, x) {
  const w = byId.get(Math.floor(x / 10)), a = x % 10; if (!w || w === u || w.k > 3 || w.pl || w.hp <= 0) return;
  if (dist(u.x, u.y, w.x, w.y) > 5) return tell(p, 'Chegue mais perto');
  if (hostilNpc(w, u) && a !== 3) { emote(w, 'bravo'); return tell(p, `${w.n} não quer nada com você. Um presente ajuda`); }
  if (a === 6) {
    if (u.cd) return; u.cd = 8; const [it, base] = trocaDe(w), i = it(), preco = Math.round(base * fatorCompra(vils.get(w.v), u));
    if (p.gold < preco) return tell(p, `${w.n} pede ${preco} de ouro`); if (!addItem(p, 'm', i)) return tell(p, 'Mochila cheia');
    p.gold -= preco; memoria(w, p.id, 3, 0, 'troca'); quest(u, 'troca'); return tell(p, `${w.n} vendeu ${MATS[i][0]} por ${preco} de ouro`);
  }
  if (a === 3) { // presente direto: um material da mochila ou 20 de ouro
    if (u.cd) return; const k = bagOf(p).findIndex(it => it.t === 'm' && it.i !== PERG); if (k < 0 && p.gold < 20) return tell(p, 'Precisa de um material ou 20 de ouro');
    u.cd = 8; if (k >= 0) takeOne(p, k); else p.gold -= 20; memoria(w, p.id, 15, -25, 'presente').pr++; w.like = Math.min(.5, (w.like || 0) + .15); w.hun = 0; shift(u.k, w.k, 1); quest(u, 'presente'); emote(w, 'feliz'); puff(w.x, w.y - .7, '#ff7aa8', 4, .8); return tell(p, `${w.n} agradece o presente`);
  }
  p.npc = w; command(p, u, vils.get(u.v), at(u.x, u.y), ['', '', '', '', 'grupo', 'casar', '', 'recrutar'][a]); delete p.npc;
}
// ---- mercado: vender muito derruba o preço; reputação e humor da cidade mexem no que se paga ----
const mercado = i => limita(1 - (((G.mkt || {})[i]) || 0) * .025, .5, 1);
function vendeu(i, n) { const m = G.mkt || (G.mkt = {}); m[i] = Math.min(20, (m[i] || 0) + n); }
function fatorCompra(v, u) { let f = 1; if (u && u.pl && v && v.r < 4) f -= limita(repDe(u.pl, v.r).c, -60, 60) * .0025; if (v && v.hum !== undefined) f += (60 - v.hum) * .002; return limita(f, .8, 1.3); }
// ---- acontecimentos do mundo ----
const marca = (x, y, txt, ouro = 0) => { const l = G.marcas || (G.marcas = []); l.push({ x, y, t: G.t, txt, ouro }); if (l.length > 8) l.shift(); };
const herois = () => [...PL.values()].map(p => [p, byId.get(p.uid)]).filter(q => q[1] && q[1].hp > 0);
const longe = (x, y) => herois().every(([, u]) => dist(u.x, u.y, x, y) > 30);
function restos(x, y, n) { for (let t = 0, f = 0; t < 30 && f < n; t++) { const a = x + (rnd() * 7 - 3 | 0), b = y + (rnd() * 7 - 3 | 0); if (inside(a, b) && free(at(a, b)) && !own[at(a, b)]) { obj[at(a, b)] = OB.BONES; redraw(a, b, 1); f++; } } }
// ataque longe do jogador: resolvido por conta, sem criar monstros; muralha e guardas reduzem a perda
function ataqueLonge(v) {
  const guardas = units.filter(w => w.v === v.id && (w.job === 'soldado' || w.soldado)).length, def = Math.max(v.muro || 0, v.forte > G.t ? 1 : 0) * .2 + Math.min(.5, guardas * .08), dano = Math.max(0, 1 - def - rnd() * .3);
  if (dano < .2) { event(`${v.n} rechaça um ataque`, '#8fd14f'); return marca(v.x, v.y, `${v.n} resistiu a um ataque`); }
  v.food = Math.max(0, v.food * (1 - dano * .5)); v.wood = Math.max(0, v.wood * (1 - dano * .4)); if (v.hum !== undefined) v.hum = limita(v.hum - dano * 15, 0, 100);
  const c = units.filter(w => w.v === v.id && !w.pl && !w.party && !w.fol && !w.av && w.job !== 'soldado' && !monarcas.has(w.id)); if (dano > .6 && c.length > 6) pick(c).hp = 0;
  restos(v.x, v.y, Math.ceil(dano * 4)); event(`${v.n} foi atacada`); marca(v.x, v.y, `${v.n} foi saqueada há pouco`, 0);
}
function caravana() {
  const l = [...vils.values()]; if (l.length < 2) return; const a = pick(l), b = pick(l.filter(v => v !== a));
  const x = (a.x + b.x) / 2 | 0, y = (a.y + b.y) / 2 | 0; if (!inside(x, y)) return;
  a.food = Math.max(0, a.food - 10); restos(x, y, 3); event(`Caravana de ${a.n} atacada na estrada`); marca(x, y, 'Destroços de uma caravana', 40 + (rnd() * 80 | 0));
}
EVENTS.push(
  [1.6, 0, () => caravana()],
  [1, 10, () => { const v = someVil(); if (!v) return; event(`Um dragão sobrevoa ${v.n}`, '#ff8a2b'); for (const w of units) if (w.v === v.id && !w.pl && w.job !== 'soldado') { w.flee = 120; w.fx = w.x + (rnd() - .5) * 12; w.fy = w.y + (rnd() - .5) * 12; } }],
  [1.4, 0, () => { const v = someVil(); if (!v) return; v.food += 8; v.gold += 10; event(`Um viajante chega a ${v.n} com notícias e mercadorias`, '#f2c53d'); marca(v.x, v.y, `Um viajante deixou um presente em ${v.n}`, 25); }],
  [1.4, 15, () => { const v = someVil(); if (!v) return; if (longe(v.x, v.y)) return ataqueLonge(v); event(`${v.n} está sob ataque!`); const i = nearVil(10); for (let n = 0; n < Math.max(2, 5 - (v.muro || 0)); n++) spawn(K.SKEL, X(i), Y(i)); }],
  [.8, 8, () => { const k = pick([K.BEAR, K.DEER, K.WOLF]), i = randomSpot(kind(k).bio || [4, 5, 6]); if (i < 0) return; const w = spawn(k, X(i), Y(i)); if (w) { w.eterno = 1; w.boss = 1; w.hp = maxHp(w); } event(`Uma criatura rara foi vista: ${kind(k).sg} gigante`, '#b7a0ff'); }]
);
// ---- cidades ----
const administra = (pid, u, v) => !!u && !!v && (v.dono === pid || v.r !== FREE && (v.rei === u.id || isKing(u) && v.r === u.k));
const IMPOSTOS = ['baixo', 'médio', 'alto'];
function cidadeCmd(p, u, x) { // x = id da vila * 10 + ação
  const v = vils.get(Math.floor(x / 10)), a = x % 10; if (!administra(p.id, u, v)) return tell(p, 'Você não administra esta cidade');
  const paga = (ouro, mad = 0, ped = 0) => { if (p.gold < ouro || v.wood < mad || v.stone < ped) { tell(p, `Pede ${ouro} de ouro${mad ? `, ${mad} de madeira` : ''}${ped ? `, ${ped} de pedra` : ''} (na cidade)`); return false; } p.gold -= ouro; v.wood -= mad; v.stone -= ped; return true; };
  if (v.hum === undefined) v.hum = 60;
  if (a === 1) { v.taxa = ((v.taxa ?? 1) + 1) % 3; return tell(p, `Impostos: ${IMPOSTOS[v.taxa]}`); }
  if (a === 2 && v.minha) return tell(p, 'Na sua vila, a muralha é feita pelo menu Construir');
  if (a === 2) { const n = (v.muro || 0) + 1; if (n > 3) return tell(p, 'Muralhas no máximo'); if (paga(50 * n, 0, 20 * n)) { v.muro = n; tell(p, `Muralhas nível ${n}`); } return; }
  if (a === 3) { const c = units.find(w => w.v === v.id && w.age >= ADULT && !w.pl && w.job !== 'soldado' && !w.party && !w.av && !monarcas.has(w.id)); if (!c) return tell(p, 'Não há quem recrutar'); if (paga(60)) { c.job = 'soldado'; tell(p, `${c.n} agora é guarda`); } return; }
  if (a === 4) { if (paga(20, 20)) { roads(v); v.hum = limita(v.hum + 5, 0, 100); tell(p, 'Estradas abertas'); } return; }
  if (a === 5) { if (paga(40)) { v.food += 40; v.hum = limita(v.hum + 4, 0, 100); tell(p, 'Celeiros abastecidos'); } return; }
  if (a === 6) { const n = Math.floor(v.cofre || 0); if (!n) return tell(p, 'O cofre está vazio'); p.gold += n; v.cofre = 0; return tell(p, `Você recolheu ${n} de ouro em impostos`); }
  if (a === 7) { const t = units.filter(w => w.v === v.id && w.job === 'soldado' && !w.pl && !w.fol && !w.party && !w.marcha).slice(0, 4); if (!t.length) return tell(p, 'A cidade não tem guardas livres'); for (const w of t) { w.fol = u.id; w.folT = G.t + YEAR * 2; w.path = null; w.act = ''; } return tell(p, `${t.length} guardas seguem você`); }
}
function anoNasCidades() {
  for (const k in G.mkt || {}) G.mkt[k] = Math.max(0, G.mkt[k] - 6);
  for (const v of vils.values()) {
    if (v.hum === undefined) continue; // só cidades administradas
    const imp = v.taxa ?? 1; if (!v.minha) v.cofre = Math.min(5000, (v.cofre || 0) + v.pop * [.5, 1.5, 3][imp]);
    v.hum = limita(v.hum + [8, 0, -10][imp] + (v.food > v.pop ? 3 : -8), 0, 100);
    if (v.hum < 25) { const c = units.find(w => w.v === v.id && !w.pl && !w.party && !w.fol && !monarcas.has(w.id)); if (c) { c.v = 0; c.home = 0; say(`Moradores descontentes deixam ${v.n}`, '#c9bfd6'); } }
  }
  for (const id in G.casas || {}) { const c = G.casas[id]; if (c.horta) c.bau[ERVA] = Math.min(99, (c.bau[ERVA] || 0) + 2); }
}
// ---- casa própria: baú, oficina, horta e moradores. x = ação ----
const casaDe = i => (G.casas || (G.casas = {}))[i] || (G.casas[i] = { bau: {}, oficina: 0, horta: 0 });
const minhaCasa = (p, u) => { const r = roomOf(u); return r && r.k === 'casa' && (G.myHouses || {})[r.i] === p.id ? r : null; };
const oficinaEmCasa = u => { const r = u.pl && roomOf(u); return !!r && r.k === 'casa' && !!((G.casas || {})[r.i] || {}).oficina; };
// onde o móvel cai: logo acima do herói, dentro das paredes
const destino = (r, u, w, h) => [limita(Math.round(u.x - roomX(r.slot) - w / 2), 1, ROOM_W - 1 - w), limita(Math.floor(u.y - ROOM_Y) - h, 1, ROOM_H - 1 - h)];
const cruza = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
function moveMovel(p, u, r) {
  const L = layoutDe(r), hx = u.x - roomX(r.slot), hy = u.y - ROOM_Y;
  if (r.held == null) {
    let n = -1, bd = 2.5; L.forEach(([k, x, y, w, h], i) => { const d = Math.hypot(Math.max(x - hx, 0, hx - x - w), Math.max(y - hy, 0, hy - y - h)) + (k === 'rug' ? 1.5 : 0); if (d < bd) { bd = d; n = i; } });
    if (n < 0) return tell(p, 'Chegue perto de um móvel'); p.bed = null; u.lie = false; r.held = n; return tell(p, 'Ande até o lugar e toque em Soltar móvel');
  }
  const [k, , , w, h] = L[r.held], [x, y] = destino(r, u, w, h), novo = [x, y, w, h];
  if (k !== 'rug' && (L.some((m, i) => i !== r.held && m[0] !== 'rug' && cruza(novo, m.slice(1, 5))) || cruza(novo, [8, ROOM_H - 3, 2, 3]) || cruza(novo, [hx - .1, hy - .1, .2, .2]))) return tell(p, 'Não cabe aí');
  r.mov[r.held] = [x, y]; r.held = null; buildRoom(r.slot, r); tell(p, 'Móvel no lugar');
}
function casaCmd(p, u, x) {
  const r = minhaCasa(p, u); if (!r) return tell(p, 'Entre numa casa sua'); const c = casaDe(r.i); bagOf(p);
  if (x === 6) return moveMovel(p, u, r);
  if (x === 7) { for (const k in r.mov) delete r.mov[k]; r.held = null; buildRoom(r.slot, r); return tell(p, 'Móveis de volta ao lugar'); }
  if (x === 1) { let n = 0; p.bag = p.bag.filter(it => { if (it.t !== 'm' || it.i === PERG) return true; c.bau[it.i] = (c.bau[it.i] || 0) + it.n; n += it.n; return false; }); return tell(p, n ? `${n} materiais guardados no baú` : 'Não há materiais na mochila'); }
  if (x === 2) { let n = 0; for (const i in c.bau) while (c.bau[i] > 0 && addItem(p, 'm', +i)) { c.bau[i]--; n++; } return tell(p, n ? `${n} materiais retirados do baú` : 'Baú vazio ou mochila cheia'); }
  if (x === 3 && !c.oficina) { if (p.gold < 150 || countMat(p, ORE0) < 5) return tell(p, 'Pede 150 de ouro e 5 de ferro'); for (let q = 0; q < 5; q++) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === ORE0)); p.gold -= 150; c.oficina = 1; return tell(p, 'Oficina montada: agora dá para forjar em casa'); }
  if (x === 4 && !c.horta) { if (p.gold < 80) return tell(p, 'Pede 80 de ouro'); p.gold -= 80; c.horta = 1; return tell(p, 'Horta plantada: ervas chegam ao baú todo ano'); }
  if (x === 5) { const w = units.find(w => !w.pl && w.k < 4 && w.home !== r.i && (memDe(w, p.id) || { c: 0 }).c >= 20 && dist(w.x, w.y, r.back ? r.back[0] : u.x, r.back ? r.back[1] : u.y) < 200); if (!w) return tell(p, 'Ninguém confia em você o bastante para morar aqui'); w.v = own[r.i] || w.v; w.home = r.i; w.path = null; return tell(p, `${w.n} agora mora aqui`); }
}
function mundoTick() {
  if (G.t % 20 === 0) for (const [p, u] of herois()) {
    for (const s of units) if (s.k < 4 && !s.foe && procurado(s, u) && dist(s.x, s.y, u.x, u.y) < 7) { s.foe = u.id; s.hunt = 80; emote(s, 'bravo', .5); }
    const l = G.marcas || []; const i = l.findIndex(m => dist(u.x, u.y, m.x, m.y) < 8); if (i >= 0) { const m = l.splice(i, 1)[0]; if (m.ouro) p.gold += m.ouro; tell(p, `${m.txt}${m.ouro ? `: você achou ${m.ouro} de ouro` : ''}`); }
  }
  if (G.t % YEAR === 0) { anoNasCidades(); for (const id of G.memL || []) { const w = byId.get(id); if (w && w.m) for (const k in w.m) w.m[k].f = Math.max(0, w.m[k].f - 10); } }
  if (G.events && G.t % 1500 === 750) { const l = [...vils.values()].filter(v => v.r < 4 && longe(v.x, v.y)); if (rnd() < .5) caravana(); else if (l.length && year() > 10) ataqueLonge(pick(l)); }
}
