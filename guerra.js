// Fase 4: exércitos, totens de domínio, muralhas, invasões e guerras entre nações.
// Tudo é opcional no save: campos ausentes valem o padrão, então jogos antigos abrem normalmente.
const EXERCITO_MAX = 40, MURO_R = 7;
const ehReal = w => monarcas.has(w.id) || reiMenor(w);
const tropaDe = pid => units.filter(w => w.ex === pid && w.hp > 0);
const donoDe = u => u.ex ? (PL.get(u.ex) && byId.get(PL.get(u.ex).uid)) : null;
function alista(w, pid, u) { w.ex = pid; w.fol = u.id; w.folT = 1e12; w.raid = 0; w.trade = 0; w.marcha = 0; w.path = null; w.act = ''; }
function solta(w) { delete w.ex; w.fol = 0; w.path = null; }
// domínio sobre um povo: parte das vilas dele que o jogador administra
function dominio(pid, u, r) {
  const l = [...vils.values()].filter(v => v.r === r); if (!l.length) return 0;
  return Math.round(l.filter(v => v.dono === pid || v.rei === u.id).length / l.length * 100) + (G.realms[r].king === u.id ? 100 : 0);
}
const DOMINIO_REI = 50, MISSOES_REI = 3;
// x = id do morador * 10 + ação (1 alistar, 2 pedir tropas ao rei, 3 convocar o rei, 4 dispensar o exército)
function tropaCmd(p, u, x) {
  const a = x % 10;
  if (a === 4) { const t = tropaDe(p.id); for (const w of t) solta(w); return tell(p, t.length ? 'Exército dispensado' : 'Você não tem exército'); }
  const w = byId.get(Math.floor(x / 10)); if (!w || w.k > 3 || w.pl || w.hp <= 0) return;
  if (dist(u.x, u.y, w.x, w.y) > 6) return tell(p, 'Chegue mais perto');
  if (hostilNpc(w, u) || atWar(u.k, w.k)) return tell(p, `${w.n} não segue um inimigo`);
  const tem = tropaDe(p.id).length;
  if (a === 1) {
    if (ehReal(w)) return tell(p, 'Reis e rainhas não se alistam'); if (w.age < ADULT) return tell(p, `${w.n} ainda é criança`); if (w.ex === p.id) return tell(p, 'Já está no seu exército');
    if (tem >= EXERCITO_MAX) return tell(p, 'O exército está completo'); if (p.gold < 30) return tell(p, 'Alistar custa 30 de ouro');
    p.gold -= 30; alista(w, p.id, u); quest(u, 'recruta'); return tell(p, `${w.n} entrou no seu exército (${tem + 1})`);
  }
  if (!ehReal(w)) return tell(p, 'Só um rei ou rainha manda tropas');
  const r = w.k;
  if (a === 3) {
    if (dominio(p.id, u, r) < DOMINIO_REI) return tell(p, `O rei só marcha com você tendo ${DOMINIO_REI}% de domínio sobre os ${RACES[r].n} (hoje ${dominio(p.id, u, r)}%)`);
    alista(w, p.id, u); return say(`${w.n} marcha ao lado de ${u.n}`, RACES[r].col);
  }
  if ((p.done || 0) < MISSOES_REI) return tell(p, `Cumpra ${MISSOES_REI} missões antes de pedir tropas (${p.done || 0})`);
  if (repDe(p.id, r).c < 10 && r !== u.k) return tell(p, `Os ${RACES[r].n} ainda não confiam em você (confiança 10)`);
  const q = G.mob || (G.mob = {}); if (G.t < (q[p.id + r] || 0)) return tell(p, 'As tropas ainda se recompõem. Volte depois');
  const n = Math.min(8, EXERCITO_MAX - tem); if (n <= 0) return tell(p, 'O exército está completo');
  q[p.id + r] = G.t + YEAR * 3;
  const livres = units.filter(c => c.v === w.v && c.k === r && !c.pl && !c.ex && !c.party && !c.fol && !c.av && c.age >= ADULT && !ehReal(c) && c.id !== w.id).sort((a, b) => (b.job === 'soldado') - (a.job === 'soldado'));
  for (let i = 0; i < n; i++) {
    let c = livres.length > 4 ? livres.shift() : null;
    if (!c) c = spawn(r, w.x | 0, w.y | 0, { v: w.v, age: ADULT + 4, st: rollStats(r), trait: 'corajoso' });
    c.job = 'soldado'; byId.set(c.id, c); alista(c, p.id, u);
  }
  say(`${w.n} mobiliza ${n} soldados para ${u.n}`, RACES[r].col); return tell(p, `${n} soldados marcham com você`);
}
// ---- totens de domínio ----
function totemDominio(x, y, id) {
  let i = at(x, y); if (!walk(i, K.SKEL)) { const p = find(i, K.GHOST, j => walk(j, K.SKEL) && !obj[j], 120); if (p) i = p[p.length - 1]; }
  const t = totem(X(i), Y(i)); t.dom = id; t.n = 'Totem de Domínio'; return t;
}
const totemDe = id => units.find(u => u.dom === id && u.hp > 0);
// quem morre perto de um totem (gente ou bicho) volta como espectro
function espectro(u) {
  if (u.mal || u.totem || u.pl || isMon(u.k) || u.y >= SH) return;
  const t = units.find(w => w.totem && w.hp > 0 && dist(w.x, w.y, u.x, u.y) < 10);
  if (!t || units.filter(w => w.espec && w.hp > 0).length >= 12) return;
  const s = spawn(K.GHOST, u.x | 0, u.y | 0, { mal: 1, espec: 1, tot: t.id, n: 'Espectro' }); puff(s.x, s.y - .6, '#c04dff', 8, 1);
}
// o Rei do Mal fica mais forte quando as tropas o atacam e ergue como espectro o soldado que mata
function reiFuria(a, b) { if (b.evil && a.k < 4 && !a.pl) { if (!(b.furia > G.t)) event(`${b.n} se enfurece contra as tropas!`, '#c04dff'); b.furia = G.t + 300; } }
function cavaleiroEspectro(a, b) {
  if (!a.evil || b.k > 3 || b.pl || !(b.job === 'soldado' || b.soldado) || units.filter(w => w.espec && w.hp > 0).length >= 16) return;
  spawn(K.GHOST, b.x | 0, b.y | 0, { mal: 1, espec: 1, n: 'Cavaleiro Espectro' }); puff(b.x, b.y - .6, '#c04dff', 10, 1);
}
// ---- orcs dominados: a cidade fica de pé e serve ao Rei do Mal ----
const orcServo = i => { for (const v of vils.values()) if (v.serv && dist(X(i), Y(i), v.x, v.y) < 9) return true; return false; };
function dominaOrcs(v) {
  v.serv = 1; v.tot = totemDominio(v.x | 0, v.y | 0, v.id).id;
  if (G.dark) G.dark.taken[v.id] = 1;
  event(`Os orcs de ${v.n} agora servem ao Rei do Mal. Destrua o totem para libertá-los`, '#c04dff');
}
function libertaOrcs(v) {
  delete v.serv; delete v.tot; if (G.dark) delete G.dark.taken[v.id]; v.livreAte = G.t + YEAR * 10;
  for (const u of units) if (u.v === v.id && u.k === 3) u.mal = 0;
  disc(v.x | 0, v.y | 0, 12, j => { if (tainted(j)) { ter[j] = TER.GRASS; obj[j] = 0; od[j] = rnd() * 250; redraw(X(j), Y(j), 1); } }); terrDirty = true;
  event(`Os orcs de ${v.n} foram libertados`, '#8fd14f');
  for (const [p, u] of herois()) if (dist(u.x, u.y, v.x, v.y) < 14) {
    reputa(p.id, 3, 20); for (let r = 0; r < 3; r++) { reputa(p.id, r, -10, 0); shift(3, r, -5); }
    premio(p, u, 120, 'Você libertou os orcs. Os outros povos desconfiam de você');
  }
}
// uma batalha vencida conta como missão
function premio(p, u, ouro, texto) { p.done = (p.done || 0) + 1; p.gold += ouro; gainSolo(u, 60 + u.lvl * 14); tell(p, `${texto} (+${ouro} de ouro, missão cumprida)`); }
function dominioExtra() {
  const E = G.evil;
  if (E && G.t % 200 === 100) for (const v of vils.values()) if (v.r === 3 && !v.serv && !protegidas.has(v.id) && !(G.t < (v.livreAte || 0))) {
    let n = 0; disc(v.x | 0, v.y | 0, 9, j => { if (tainted(j)) n++; }); if (n > 12) dominaOrcs(v);
  }
  for (const v of vils.values()) if (v.serv) {
    if (!totemDe(v.id)) libertaOrcs(v);
    else for (const u of units) if (u.v === v.id && u.k === 3 && !u.pl && !u.ex) u.mal = 1;
  }
  for (const t of [...(G.tomadas || [])]) {
    if (!t.tot) { if (E) t.tot = totemDominio(t.x, t.y, t.id).id; continue; }
    if (totemDe(t.id)) continue; // destruído o totem, a região é purificada
    const perto = heroes().filter(h => dist(h.u.x, h.u.y, t.x, t.y) < 14);
    if (!perto.length && E && !G.dark && E.pc >= 30) continue; // com o mal forte, só um jogador retoma a vila
    retomaVila(t); for (const u of units) if (u.tot === t.tot) u.hp = 0;
    for (const { p, u } of perto) { quest(u, 'retoma'); premio(p, u, 120, `Você retomou ${t.n}`); }
  }
}
// ---- missão secreta: dez de cada povo e inimigo de todos ----
const SECRETA = 10;
function secreta(a, b) {
  const p = a.pl && PL.get(a.pl); if (!p || p.sombrio || b.k > 3 || b.pl || b.mal) return;
  const c = p.caca || (p.caca = [0, 0, 0, 0]); c[b.k]++;
  if (c.every(n => n >= SECRETA) && [0, 1, 2, 3].every(r => repDe(p.id, r).c <= -50)) { p.sombrio = 1; a.sombrio = 1; p.done = (p.done || 0) + 1; tell(p, 'Missão secreta cumprida: o exército do mal aceita você. Os totens não o atacam mais'); event(`${a.n} se juntou ao Rei do Mal`, '#c04dff'); }
}
function guerraMorte(a, b) {
  secreta(a, b); cavaleiroEspectro(a, b);
  const d = donoDe(a), h = d || (a.pl ? a : null); if (!h) return;
  const p = PL.get(h.pl); if (!p) return;
  if (d && b.boss) premio(p, h, 80, 'Suas tropas derrubaram um chefe');
  else if (b.k < 4 && atWar(h.k, b.k)) { p.batalha = (p.batalha || 0) + 1; if (p.batalha >= 5) { p.batalha = 0; premio(p, h, 90, 'Batalha vencida'); } }
}
// ---- cidades e muralhas ----
// a cidade central de cada reino (sede) é escolhida uma vez e nunca troca. Só ela tem muralha, castelo e templo completo.
// Se for destruída, outra vira capital (q.cap), mas sem essas estruturas.
function fixaSedes() {
  const refaz = !G.sedeSep; // jogos salvos: separa uma vez as capitais que nasceram uma dentro da outra
  G.realms.forEach((q, r) => {
    if (r && (!G.central || !vils.has(G.central.v))) return;
    let v = vils.get(q.sede); if (q.sede && !(refaz && r && v && !longeSedes(v, r) && !G.saga)) return;
    v = v || vils.get(!r ? G.central && G.central.v : q.cap); if (!v) return;
    if (r && !G.saga && !longeSedes(v, r)) v = outraSede(r) || v;
    q.sede = q.cap = v.id;
  });
  if (G.central && vils.has(G.central.v)) G.sedeSep = 1;
}
const longeSedes = (v, r) => G.realms.every((q, i) => { const s = i !== r && vils.get(i ? q.sede : G.central && G.central.v); return !s || dist(v.x, v.y, s.x, s.y) >= SEDE_SEP; });
// a maior vila do povo longe das outras capitais; sem nenhuma, funda uma nova
function outraSede(r) {
  let v = null; for (const w of vils.values()) if (w.r === r && longeSedes(w, r) && (!v || w.pop > v.pop)) v = w;
  if (v) return v;
  for (let n = 0; n < 300; n++) { const i = goodSpot(RACES[r], true); if (i >= 0 && longeSedes({ x: X(i), y: Y(i) }, r)) { v = band(r, i, 8); index(); return v; } }
  return null;
}
const cidade = v => !!v && G.realms.some(q => q.sede === v.id);
const muroDe = v => Math.max(v.muro || 0, cidade(v) ? 1 : 0, v.forte > G.t ? 1 : 0); // forte: levantada quando o Rei do Mal chega perto
const muroMax = v => 150 * muroDe(v) * (cidade(v) ? 3 : 1); // pedra das capitais aguenta 3x a madeira das outras vilas
const muroVida = v => v.mhp === undefined ? muroMax(v) : Math.min(v.mhp, muroMax(v));
// muralha redonda de pé barra monstros e tropas do mal (o Rei do Mal e a guarda dele passam)
const centroMuro = v => [(v.x | 0) + .5, (v.y | 0) + .5];
// forma da muralha de cada povo: humanos redonda, elfos hexágono, anões e orcs quadrada
const formaMuro = (r, dx, dy) => r === 1 ? Math.max(Math.abs(dy) / .866, Math.abs(dx) + Math.abs(dy) / 1.732) : r === 2 || r === 3 ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy);
const distMuro = (v, x, y) => { const [a, b] = centroMuro(v); return formaMuro(v.r, x - a, y - b); };
const intruso = u => (u.mal || isMon(u.k)) && u.k !== K.DRAGON && !u.pl && !u.ally && !u.evil && !u.escolta && !u.totem && !u.deus && !u.myth && u.y < SH;
function muroEm(x, y, folga) {
  for (const v of vils.values()) { if (!muroDe(v) || muroVida(v) <= 0) continue; const [a, b] = centroMuro(v), R = muroR(v) + folga; if (Math.abs(x - a) <= R && Math.abs(y - b) <= R && distMuro(v, x, y) <= R) return v; }
  return null;
}
function danoMuro(u, v) {
  if ((G.t + u.id) % 20) return;
  v.mhp = muroVida(v) - (u.k === K.OGRE ? 8 : 3); u.hit = G.t; puff(u.x, u.y - .4, '#c9bfa8', 4, .8);
  if (v.mhp <= 0) { v.mhp = 0; v.caiu = G.t + 2400; event(`A muralha de ${v.n} caiu!`, '#ff6f91'); }
}
function barraMuro(u, nx, ny) {
  if (!intruso(u)) return false;
  for (const v of vils.values()) {
    if (!muroDe(v) || muroVida(v) <= 0) continue; const [a, b] = centroMuro(v), R = muroR(v) + .5; if (Math.abs(nx - a) > R || Math.abs(ny - b) > R) continue;
    const d = distMuro(v, nx, ny); if (d > R || d >= distMuro(v, u.x, u.y)) continue; // sair pode
    if (u.mal) { u.act = 'atacar a muralha'; danoMuro(u, v); }
    return true;
  }
  return false;
}
// quem nasceu ou pulou para dentro volta para fora
function expulsaMuro(u) {
  if (!intruso(u)) return; const v = muroEm(u.x, u.y, 0); if (!v) return;
  const [a, b] = centroMuro(v), g = Math.atan2(u.y - b, u.x - a);
  for (let n = 0; n < 16; n++) { const t = g + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .4, q = (muroR(v) + 1.5) / formaMuro(v.r, Math.cos(t), Math.sin(t)), x = a + Math.cos(t) * q, y = b + Math.sin(t) * q; if (inside(x, y) && y < SH && walk(at(x, y), u.k)) { u.x = x; u.y = y; u.path = null; u.foe = 0; return; } }
}
const OFENSIVA = 40, ofensivaRei = () => !G.dark && !!G.evil && (G.evil.pc || 0) >= OFENSIVA;
// exércitos que lutam contra o Rei do Mal: +10% de força a cada 1% de domínio dele
const exercitoBem = u => u.k < 4 && !u.mal && !u.pl && !!(u.soldado || u.job === 'soldado' || u.marcha);
const forcaContraRei = () => 1 + .1 * (G.evil && G.evil.pc || 0);
// ---- catapultas: baratas para as vilas (madeira e pedra), caras para o Rei do Mal ----
const CATA_CUSTO = [10, 5], CATA_ALCANCE = 18, CATA_ESPERA = 6000, CATA_VIDA = 200, CATA_DURA = 2400;
const cataPos = v => [(v.x | 0) + 3.5, (v.y | 0) + 2.5];
const pedrada = (x, y, x2, y2) => { big({ k: 'z', x, y: y - .5, x2, y2: y2 - .4, t: 12, m: 12, c: 2 }); puff(x2, y2 - .4, '#8f95a8', 10, 1.2); };
const cataRei = (x, y) => ({ x, y, hp: CATA_VIDA, fim: G.t + CATA_DURA });
function catapultaRei() {
  const E = G.evil; if (!E) return;
  const C = E.cat;
  if (C) { // derruba muralhas; heróis e soldados em cima dela a destroem
    C.hp -= units.filter(u => u.k < 4 && !u.mal && u.hp > 0 && dist(u.x, u.y, C.x, C.y) < 2).length * 10;
    if (C.hp <= 0 || G.t > C.fim) { if (C.hp <= 0) event('A catapulta do Rei do Mal foi destruída', '#8fd14f'); delete E.cat; return; }
    if (G.t % 100) return;
    let v = null, bd = CATA_ALCANCE; for (const w of vils.values()) if (muroDe(w) && muroVida(w) > 0) { const d = dist(w.x, w.y, C.x, C.y); if (d < bd) bd = d, v = w; }
    if (!v) return;
    pedrada(C.x, C.y, v.x + .5, v.y + .5); v.mhp = muroVida(v) - 25;
    if (v.mhp <= 0) { v.mhp = 0; v.caiu = G.t + 2400; event(`A muralha de ${v.n} caiu!`, '#ff6f91'); }
    return;
  }
  if (!ofensivaRei() || G.t < (E.cataT || 0)) return;
  let v = null, bd = 1e9; for (const w of vils.values()) if (!w.serv && muroDe(w) && muroVida(w) > 0) { const d = dist(w.x, w.y, E.x, E.y); if (d < bd) bd = d, v = w; }
  E.cataT = G.t + 400; if (!v) return;
  for (let n = 0; n < 60; n++) {
    const a = Math.atan2(E.y - v.y, E.x - v.x) + (rnd() - .5) * 2, x = v.x + Math.cos(a) * 13 | 0, y = v.y + Math.sin(a) * 13 | 0;
    if (!inside(x, y) || y >= SH || !walk(at(x, y), K.OGRE) || muroEm(x, y, 1)) continue;
    E.cat = cataRei(x + .5, y + .5); E.cataT = G.t + CATA_ESPERA; return event(`O Rei do Mal ergueu uma catapulta contra ${v.n}`, '#ff6f91');
  }
}
// vilas ameaçadas: catapultas com 60% de domínio do rei, balões com bombas com 70%
const CATA_DOMINIO = 60, BALAO_DOMINIO = 70, BALAO_PASSO = .07, BOMBA_CADA = 100;
const dominioRei = () => G.evil && G.evil.pc || 0;
const alvoDoMal = u => u.mal && !u.wb && !u.totem && u.hp > 0 && u.y < SH;
function balaoTick() { // v.bx/v.by em 1/16 de casa (vão inteiros pela rede); 0 = sem balão
  const ativo = dominioRei() >= BALAO_DOMINIO;
  for (const v of vils.values()) {
    if (!ativo || v.serv || !(v.forte > G.t)) { if (v.bx) v.bx = v.by = 0; continue; }
    if (!v.bx) { v.bx = (v.x | 0) * 16 + 8; v.by = (v.y | 0) * 16 + 8; }
    let f = v.balF && byId.get(v.balF);
    if (G.t % 20 === 0 && (!f || !alvoDoMal(f))) { f = units.find(u => alvoDoMal(u) && dist(u.x, u.y, v.x, v.y) < 30); v.balF = f ? f.id : 0; }
    const vivo = f && alvoDoMal(f), tx = vivo ? f.x : v.x + .5, ty = vivo ? f.y : v.y + .5, x = v.bx / 16, y = v.by / 16, d = dist(x, y, tx, ty), p = Math.min(1, BALAO_PASSO / (d || 1));
    if (d > .1) { v.bx = Math.round((x + (tx - x) * p) * 16); v.by = Math.round((y + (ty - y) * p) * 16); }
    if (!vivo || d > 1.5 || (G.t + v.id) % BOMBA_CADA) continue;
    big({ k: 'z', x, y: y - 3, x2: f.x, y2: f.y, t: 12, m: 12, c: 2 }); puff(f.x, f.y - .3, '#ff8a2b', 14, 1.4);
    for (const u of units) if (alvoDoMal(u) && dist(u.x, u.y, f.x, f.y) < 1.8) hurt(u, 40 * forcaContraRei());
  }
}
// clérigo da guarnição: cura, ergue escudos nos aliados em combate e limpa a corrupção em volta
const CLERIGO_ALCANCE = 6, ESCUDO_DURA = 100, ESCUDO_ESPERA = 600;
function clerigoTick() {
  if (G.t % 40) return;
  for (const c of units) {
    if (!c.clerigo || c.hp <= 0 || !units.some(m => m.mal && m.hp > 0 && dist(m.x, m.y, c.x, c.y) < 10)) continue; // só age em batalha
    const aliados = units.filter(w => w.k < 4 && !w.mal && !w.sombrio && w.hp > 0 && dist(w.x, w.y, c.x, c.y) <= CLERIGO_ALCANCE);
    for (const w of aliados) if (w.hp < maxHp(w)) { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * .12); puff(w.x, w.y - .5, '#8fe06a', 4, .6); }
    if (!(c.escT > G.t) && aliados.some(w => w.foe)) { c.escT = G.t + ESCUDO_ESPERA; for (const w of aliados) { w.shield = G.t + ESCUDO_DURA; puff(w.x, w.y - .5, '#ffe98a', 5, .7); } }
    let n = 0; disc(c.x | 0, c.y | 0, CLERIGO_ALCANCE, j => { if (n < 1 && tainted(j)) { n++; ter[j] = TER.GRASS; obj[j] = 0; od[j] = rnd() * 250; redraw(X(j), Y(j), 1); } });
    if (n) terrDirty = true;
  }
}
function catapultaTick() {
  clerigoTick();
  balaoTick();
  if (G.t % 20) return; catapultaRei();
  for (const v of vils.values()) {
    if (!(v.forte > G.t) || v.serv || dominioRei() < CATA_DOMINIO) continue;
    const [x, y] = cataPos(v), assalto = units.filter(u => u.mal && u.hp > 0 && dist(u.x, u.y, x, y) < 1.6).length;
    if (!(v.cat > 0)) { if (!assalto && v.wood >= CATA_CUSTO[0] && v.stone >= CATA_CUSTO[1]) { v.wood -= CATA_CUSTO[0]; v.stone -= CATA_CUSTO[1]; v.cat = 100; } continue; }
    if (assalto) { v.cat = Math.max(0, v.cat - assalto * 10); continue; }
    if (G.t % 100) continue;
    const C = G.evil && G.evil.cat; if (C && dist(x, y, C.x, C.y) < CATA_ALCANCE) { pedrada(x, y, C.x, C.y); C.hp -= 40; continue; }
    const f = units.find(u => u.mal && !u.wb && !u.totem && u.hp > 0 && u.y < SH && dist(u.x, u.y, x, y) < CATA_ALCANCE);
    if (!f) continue;
    pedrada(x, y, f.x, f.y); for (const u of units) if (u.mal && !u.wb && !u.totem && u.hp > 0 && dist(u.x, u.y, f.x, f.y) < 1.5) hurt(u, 30 * forcaContraRei());
  }
}
// ---- invasões: primeiro a muralha, depois os moradores, por último os animais ----
function invade(v, n, by) {
  if (!v || G.inv || !G.evil && by !== 'guerra') return false;
  let ok = 0;
  for (let t = 0; t < 120 && ok < n; t++) {
    const a = rnd() * 6.283, r = muroR(v) + 3 + rnd() * 3, x = v.x + Math.cos(a) * r | 0, y = v.y + Math.sin(a) * r | 0;
    if (!inside(x, y) || y >= SH || !walk(at(x, y), K.SKEL)) continue;
    const u = spawn(ok % 6 === 5 && (by !== 'ia' || G.evil.pc >= 30) ? K.OGRE : K.SKEL, x, y, { mal: 1, inv: v.id }); byId.set(u.id, u); ok++;
    if (by === 'ia') { u.pow = Math.max(.6, (u.pow || 1) * forcaDom()); u.hp = maxHp(u); } // tropa do rei mais fraca no começo
  }
  if (!ok) return false;
  G.inv = { v: v.id, t: G.t + 3600, by }; event(`${v.n} está sendo invadida!`, '#ff6f91'); return true;
}
function invasor(u, i) {
  const v = vils.get(u.inv); if (!v || u.rally && G.t < u.rally.t) return false; // ordem do rei vale mais
  const [cmx, cmy] = centroMuro(v), d = distMuro(v, u.x, u.y);
  if (muroDe(v) && muroVida(v) > 0 && d > muroR(v)) {
    u.path = null; u.foe = 0;
    if (d > muroR(v) + 1.6) { if (stepTo(u, cmx, cmy, speedOf(u)) === null) return false; u.moving = true; return true; }
    u.moving = false; u.act = 'atacar a muralha'; danoMuro(u, v);
    return true;
  }
  if ((G.t + u.id) % 10 === 0) { const gente = near(u, 9, w => w.k < 4 && !w.mal && !w.bardo && w.hp > 0 && !(w.hidden > G.t)) || near(u, 9, w => w.k > 3 && !isMon(w.k) && w.hp > 0); u.foe = gente ? gente.id : 0; }
  const f = u.foe && byId.get(u.foe);
  if (f && f.hp > 0) { if (dist(u.x, u.y, f.x, f.y) < 1.4) { u.path = null; if (!u.cd) strike(u, f); return true; } return stepTo(u, f.x, f.y, speedOf(u)) !== null; }
  if (d > 2) return stepTo(u, v.x + .5, v.y + .5, speedOf(u)) !== null;
  return false;
}
function invasaoTick() {
  catapultaTick();
  const E = G.evil;
  const feroz = ofensivaRei(); // com 40% do domínio: invasões mais frequentes, de dia ou de noite
  if (E && !G.dark && G.events && G.t % (feroz ? 1200 : 3000) === (feroz ? 600 : 1500) && year() > 12 && (E.pc || 0) >= 20 && (feroz || nightness() > 0)) { // antes de 20% de domínio não há invasão
    const l = [...vils.values()].filter(v => v.r < 4 && !v.serv).sort((a, b) => dist(a.x, a.y, E.x, E.y) - dist(b.x, b.y, E.x, E.y)), v = l[rnd() * Math.min(3, l.length) | 0];
    if (v) { if (longe(v.x, v.y)) { v.mhp = Math.max(0, muroVida(v) - 80 * forcaDom()); ataqueLonge(v); } else invade(v, 3 + Math.min(11, E.pc / 8 | 0), 'ia'); }
  }
  if (G.t % 20 === 0) for (const v of vils.values()) if (v.mhp !== undefined && !(v.caiu > G.t) && (!G.inv || G.inv.v !== v.id)) { v.mhp = Math.min(muroMax(v), v.mhp + 1); if (v.mhp >= muroMax(v)) delete v.mhp; }
  const I = G.inv; if (!I || G.t % 20) return;
  const v = vils.get(I.v), vivos = units.filter(u => (u.inv === I.v || u.invd === I.v) && u.hp > 0);
  if (!v || !vivos.length || G.t > I.t) {
    if (v && !vivos.length) { event(`${v.n} resistiu à invasão`, '#8fd14f'); for (const [p, u] of herois()) if (dist(u.x, u.y, v.x, v.y) < 16 && !u.sombrio) { reputa(p.id, v.r, 8); premio(p, u, 100, `Você defendeu ${v.n}`); } }
    for (const u of vivos) delete u.inv; G.inv = null; return;
  }
  // moradores: soldados e quem tem classe lutam; o medo dos outros é decidido em mente.js (reage)
  for (const w of units) if (w.v === v.id && !w.pl && !w.mal && w.hp > 0 && !w.party && !w.ex) {
    const f = near(w, w.job === 'soldado' || w.cls ? 12 : 6, q => q.inv === v.id); if (!f) continue;
    if (w.job === 'soldado' || w.cls) { w.foe = f.id; w.hunt = 60; }
  }
}
// ---- guerras entre nações longe do jogador: resolvidas por conta ----
const forcaVila = v => units.reduce((s, u) => s + (u.v === v.id && u.age >= ADULT ? (u.job === 'soldado' ? 2 : 1) : 0), 0) + muroDe(v) * 3;
function batalhaLonge() {
  const guerras = Object.keys(G.war); if (!guerras.length) return;
  const [a, b] = pick(guerras).split('-').map(Number), de = pick([[a, b], [b, a]]);
  const atacantes = [...vils.values()].filter(v => v.r === de[0] && !v.serv && longe(v.x, v.y)); if (!atacantes.length) return;
  const A = pick(atacantes), alvos = [...vils.values()].filter(v => v.r === de[1] && !v.serv && longe(v.x, v.y) && dist(v.x, v.y, A.x, A.y) < 75); if (!alvos.length) return;
  const B = alvos.reduce((m, v) => dist(v.x, v.y, A.x, A.y) < dist(m.x, m.y, A.x, A.y) ? v : m);
  const fa = forcaVila(A) * (.6 + rnd()), fb = forcaVila(B) * (.8 + rnd()), perdedor = fa > fb ? B : A;
  const civis = units.filter(u => u.v === perdedor.id && !u.pl && !u.party && !u.fol && !u.av && !ehReal(u));
  for (let n = 1 + (rnd() * 3 | 0); n > 0 && civis.length > 4; n--) civis.splice(rnd() * civis.length | 0, 1)[0].hp = 0;
  if (perdedor === A) return marca(A.x, A.y, `Os soldados de ${A.n} voltaram derrotados`);
  B.food *= .7; B.wood *= .7; B.mhp = Math.max(0, muroVida(B) - 90);
  let casas = 2; disc(B.x | 0, B.y | 0, 6, j => { if (casas > 0 && obj[j] === OB.HOUSE && own[j] === B.id && rnd() < .2) { obj[j] = OB.RUIN; casas--; redraw(X(j), Y(j), 1); } });
  if (!protegidas.has(B.id) && !B.dono && fa > fb * 1.6 && civis.length <= 10) {
    const r = A.r, antes = RACES[B.r].n; for (const u of civis) u.v = 0; B.r = r; B.rei = 0;
    for (let n = 0; n < 4; n++) spawn(r, B.x, B.y, { v: B.id, age: ADULT + 3, st: rollStats(r), trait: pick(Object.keys(TRAITS)) });
    disc(B.x | 0, B.y | 0, 9, j => { if (own[j] === B.id && obj[j] === OB.HOUSE) od[j] = (od[j] & ~7) | r; }); terrDirty = true; redraw(B.x, B.y, 10);
    event(`Os ${RACES[r].n} conquistaram ${B.n} dos ${antes}`, RACES[r].col);
  } else event(`Batalha em ${B.n}: ${RACES[A.r].n} vencem`, RACES[A.r].col);
  marca(B.x, B.y, `Houve uma batalha em ${B.n}`, 20 + (rnd() * 40 | 0));
}
function guerraTick() {
  if (G.t % 20 === 0) {
    for (const [p, u] of herois()) {
      u.sombrio = p.sombrio || 0;
      if (p.sombrio) for (const w of units) if (w.mal && !w.totem && !w.wb && !w.escolta && !w.inv && dist(w.x, w.y, u.x, u.y) < 8) w.rally = { x: u.x | 0, y: u.y | 0, t: G.t + 100 }; // as tropas do mal seguem você
      const alvo = near(u, 8, q => hostile(u, q) && (isMon(q.k) || q.k < 4));
      for (const w of units) if (w.ex === p.id && w.hp > 0) { if (u.y < SH && dist(w.x, w.y, u.x, u.y) > 30) { w.x = u.x; w.y = u.y; w.path = null; } if (w.fol !== u.id) alista(w, p.id, u); else if (alvo && hostile(w, alvo)) { w.foe = alvo.id; w.hunt = 60; } }
    }
    dominioExtra();
  }
  invasaoTick();
  if (G.events && G.t % 900 === 450 && year() > 14) batalhaLonge();
}
