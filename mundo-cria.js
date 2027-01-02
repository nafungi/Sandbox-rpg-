// Criações no mundo: seres, armas e armaduras, casas, visual de pet e montaria, multiplayer.
// O mundo guarda uma cópia em G.cria = [{ id, c, solto }] e o que cada boneco veste em G.vest = { uid: { enf, mont, pet } }.
// Só dados conferidos por Cria.conferir entram aqui.
const CRIA_MUNDO_MAX = 300000, CRIA_VIVOS = 40;
const BASE_BICHOS = BEASTS.length, BASE_ARMAS = WEAPONS.length, BASE_ROUPAS = ARMORS.length;
let criaChave = '', criaArteCache = new Map(), criaEnviado = '', criaConv = new Map();

const criaLista = () => G.cria || (G.cria = []);
const criaPorId = id => criaLista().find(x => x.id === id);
const criaIndice = id => criaLista().filter(x => x.c.tipo === 'ser').findIndex(x => x.id === id);
const CRIA_VEL = [.04, .06, .08, .1, .13];

// camadas achatadas (a de cima cobre a de baixo)
function criaLinhas(c, q = 0) {
  const cam = c.quadros[q % c.quadros.length].camadas;
  return Array.from({ length: c.tam }, (_, y) => Array.from({ length: c.tam }, (_, x) => { for (let k = cam.length - 1; k >= 0; k--) if (cam[k][y][x] !== '.') return cam[k][y][x]; return '.'; }).join(''));
}
function criaQuadros(c) { // canvas de cada quadro: [normal, espelhado]
  const chave = JSON.stringify([c.cores, c.quadros]);
  let q = criaArteCache.get(chave);
  if (!q) criaArteCache.set(chave, q = c.quadros.map((_, i) => { const a = spr(criaLinhas(c, i), c.cores); return [a, flip(a)]; }));
  return q;
}

// ---- registrar seres, armas e armaduras nas tabelas do jogo ----
function criaSync(forcar) {
  const l = criaLista(), chave = l.map(x => x.id + (x.rev || 0)).join() + '|' + BEASTS.length + '|' + WEAPONS.length + '|' + ARMORS.length;
  if (!forcar && chave === criaChave) { criaUnidades(); return; }
  BEASTS.length = BASE_BICHOS; WEAPONS.length = BASE_ARMAS; ARMORS.length = BASE_ROUPAS;
  if (S.unit) S.unit.length = Math.min(S.unit.length, BASE_BICHOS + 4);
  for (const x of l) {
    const c = x.c, e = c[c.tipo];
    if (c.tipo === 'ser') {
      const comp = e.comportamento, q = criaQuadros(c), a = q[0][0], b = (q[1] || q[0])[0];
      BEASTS.push({ sg: c.nome, pl: c.nome, g: comp === 'animal' ? 'presa' : comp === 'predador' ? 'pred' : comp === 'npc' ? 'npc' : 'monstro', life: comp === 'npc' ? 999 : 20, hp: e.vida, atk: comp === 'animal' || comp === 'npc' ? 0 : e.ataque, sp: CRIA_VEL[e.velocidade - 1] * (e.efeito === 'veloz' ? 1.4 : 1), max: 40, bio: [], meat: comp === 'animal' ? 3 : 0, cria: x.id, cacador: comp === 'predador', dados: c });
      if (S.unit) S.unit[BEASTS.length + 3] = [a, b, q[0][1], (q[1] || q[0])[1]];
    } else if (c.tipo === 'item' && e.classe === 'arma') {
      WEAPONS.push({ n: c.nome, atk: e.ataque, price: 0, cria: x.id, ef: e.efeito, ico: 'sword', col: Object.values(c.cores)[0] });
      if (S.wp) { const m = document.createElement('canvas'), a = criaQuadros(c)[0][0]; m.width = m.height = 9; const g = m.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a, 0, 0, 9, 9); S.wp[WEAPONS.length - 1] = m; }
    } else if (c.tipo === 'item' && e.classe === 'armadura') {
      ARMORS.push({ n: c.nome, def: e.defesa, price: 0, cria: x.id, ef: e.efeito, col: Object.values(c.cores)[0] });
      if (S.gear) S.gear.forEach((g, k) => { g[ARMORS.length - 1] = S.unit[k]; });
    }
  }
  criaChave = l.map(x => x.id + (x.rev || 0)).join() + '|' + BEASTS.length + '|' + WEAPONS.length + '|' + ARMORS.length;
  criaUnidades();
}
// cada ser criado vivo aponta para o seu tipo (o número muda se a lista mudar)
function criaUnidades() {
  if (net.guest) return;
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i]; if (!u.cri) continue;
    const k = BASE_BICHOS + 4 + criaIndice(u.cri);
    if (criaIndice(u.cri) < 0) units.splice(i, 1); else if (u.k !== k) u.k = k;
  }
}
// ao abrir um jogo salvo: se o jogo ganhou bichos/armas novos desde então, desloca os números guardados
function criaCarrega() {
  const b = G.base;
  if (b) {
    const dw = BASE_ARMAS - b[1], da = BASE_ROUPAS - b[2], muda = (o, k, lim, d) => { if (o && d && o[k] >= lim) o[k] += d; };
    for (const o of [...units, ...PL.values()]) { muda(o, 'wp', b[1], dw); muda(o, 'sh', b[1], dw); muda(o, 'ar', b[2], da); for (const it of o.bag || []) muda(it, 'i', it.t === 'w' ? b[1] : it.t === 'a' ? b[2] : 1e9, it.t === 'w' ? dw : da); }
  }
  G.base = [BASE_BICHOS, BASE_ARMAS, BASE_ROUPAS];
  criaSync(true);
}

// ---- efeitos especiais (liberados por conquistas na Aventura) ----
const CRIA_FEITO = { fogo: 'dragoes', 'roubar vida': 'espectros', veneno: 'masmorras', cura: 'elfos', veloz: 'cavaleiro', luz: 'historia' };
const CRIA_COR = { fogo: '#ff8a1f', veneno: '#6fd23a', cura: '#8dff9a', luz: '#ffe98a', 'roubar vida': '#d81e3c', veloz: '#8fe0ff' };
const criaEf = c => (c[c.tipo] && c[c.tipo].efeito) || 'nenhum';
const criaEfTrava = (c, p) => { const id = CRIA_FEITO[criaEf(c)]; return id && !(p ? p.criaTudo || temFeito(p, id) : perfilTem('ef:' + criaEf(c))) ? `O efeito "${criaEf(c)}" pede a conquista "${FEITOS[id][0]}": ${FEITOS[id][1].toLowerCase()}` : ''; };
function criaBate(a, b, ef) { // o efeito do atacante no alvo
  const d = Math.min(atkOf(a) * .15, maxHp(b) * .03);
  if (ef === 'fogo' && rnd() < .35) aplica(b, 'queim', 4, d, a);
  else if (ef === 'veneno' && rnd() < .35) aplica(b, 'ven', 4, d, a);
  else if (ef === 'cura' && rnd() < .35) aplica(a, 'regen', 3, maxHp(a) * .02);
  else if (ef === 'roubar vida') a.hp = Math.min(maxHp(a), a.hp + d);
  else if (ef === 'veloz' && rnd() < .25) hurt(b, d * 3);
}
// Habilidade declarativa limitada: efeito apenas uma vez, no servidor, ao morrer.
function criaAoMorrer(u) {
  if (net.guest || !u || !u.cri || u.expFeita) return false;
  const c = criaPorId(u.cri)?.c?.ser;
  if (!c || c.aoMorrer !== 'explodir') return false;
  u.expFeita = 1;
  const r = Math.max(1, Math.min(4, c.raioExplosao | 0));
  const dano = Math.max(1, Math.min(30, c.danoExplosao | 0));
  puff(u.x, u.y, '#ff8a2b', 10 + r * 4, 1);
  for (const alvo of units) {
    if (alvo === u || alvo.hp <= 0) continue;
    const dist = Math.max(Math.abs(alvo.x - u.x), Math.abs(alvo.y - u.y));
    if (dist <= r) hurt(alvo, dano * (1 - dist / (r + 1)));
  }
  return true;
}
function criaGolpe(a, b) { // chamado a cada golpe do jogo
  if (a.cri && BEASTS[a.k - 4]) criaBate(a, b, BEASTS[a.k - 4].dados.ser.efeito);
  const w = a.wp && WEAPONS[a.wp]; if (w && w.ef) criaBate(a, b, w.ef);
  const r = b.ar && ARMORS[b.ar]; // armadura: cura quem veste ou devolve o efeito
  if (r && r.ef) { if (r.ef === 'cura' && rnd() < .3) aplica(b, 'regen', 3, maxHp(b) * .02); else if ((r.ef === 'fogo' || r.ef === 'veneno') && rnd() < .2) criaBate(b, a, r.ef); }
}
// brilho em volta de quem tem efeito
function criaBrilho(ef, x, y, r) {
  const cor = CRIA_COR[ef]; if (!cor) return;
  cx.globalAlpha = (ef === 'luz' ? .22 : .14) + .06 * Math.sin(frame / 10); cx.fillStyle = cor; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.globalAlpha = 1;
}

// ---- colocar no mundo ----
// devolve '' ou o motivo da recusa
function criaGuardar(id, c) {
  const l = criaLista(), velho = l.find(x => x.id === id);
  const novo = { id, c, rev: velho ? (velho.rev || 0) + 1 : 0, solto: velho ? velho.solto : 0 };
  if (velho && velho.c.tipo !== c.tipo) return 'Mude o tipo numa cópia: esta já existe no mundo';
  if (JSON.stringify([...l.filter(x => x.id !== id), novo]).length > CRIA_MUNDO_MAX) return 'O mundo já tem criações demais (300 KB)';
  if (velho) Object.assign(velho, novo); else l.push(novo);
  G.base = [BASE_BICHOS, BASE_ARMAS, BASE_ROUPAS];
  criaSync(true); return '';
}
// no modo Criador vale o que o perfil já conquistou
const criaTravaCriador = (c, tipo, sub) => mode === 'aventura' ? '' : torreLiberado(tipo, sub) || criaEfTrava(c);
// limites de força na Aventura (o código CRIADOR e o modo Criador tiram os limites)
function criaForca(c, u, p, convidado) {
  if (mode !== 'aventura' && !convidado || p.criaTudo) return '';
  const efeito = criaEfTrava(c, p); if (efeito) return efeito;
  const L = u.lvl;
  if (c.tipo === 'ser') {
    const e = c.ser;
    if (e.aoMorrer === 'explodir' && (L < 10 || e.danoExplosao > 4 + L)) return 'Explosão pede nível 10 e dano máximo de 4 + seu nível';
    if ((e.comportamento === 'animal' || e.comportamento === 'npc') && e.vida > 80) return 'Animais e moradores criados têm no máximo 80 de vida';
    if (e.comportamento === 'predador' || e.comportamento === 'monstro') { const v = 20 + 8 * L, a = 2 + (L >> 1); if (e.vida > v || e.ataque > a) return `No nível ${L}: vida até ${v} e ataque até ${a}`; }
    if (e.comportamento === 'chefe' && (e.vida > 300 || e.ataque > 2 + (L >> 1))) return `No nível ${L}: ataque de chefe até ${2 + (L >> 1)}`;
  }
  if (c.tipo === 'item') {
    const forca = stat(u, 0), topo = l => Math.max(...l.slice(0, l === WEAPONS ? BASE_ARMAS : BASE_ROUPAS).filter(w => w.price).map(w => w.atk || w.def || 0));
    const max = c.item.classe === 'arma' ? Math.min(topo(WEAPONS), Math.floor(forca / 2)) : Math.min(topo(ARMORS), Math.floor(forca / 3));
    const v = c.item.classe === 'arma' ? c.item.ataque : c.item.defesa;
    if (v > max) return `Com Força ${Math.round(forca)}, ${c.item.classe === 'arma' ? 'o ataque vai até' : 'a defesa vai até'} ${max}`;
  }
  return '';
}
const criaHeroi = () => { const p = PL.get('eu'), u = p && byId.get(p.uid); return p && u ? { p, u } : null; };

// ---- criar no domínio do Rei do Mal (Aventura e Multiplayer): sai corrompido ----
const criaCorrompe = h => !!h && mode !== 'criar' && tainted(at(h.u.x | 0, h.u.y | 0));
function criaPurifica(p, u) { // bênção do templo ou sino da igreja
  if (!p.mald || !p.mald.length) return false;
  p.mald = []; if (u) u.maldAtk = 0; tell(p, 'A maldição dos seus itens se desfez'); return true;
}
function criaMaldicao() { // item amaldiçoado equipado: mais forte, mas drena a vida (nunca abaixo de 30%)
  for (const p of PL.values()) {
    const u = byId.get(p.uid); if (!u || u.hp <= 0 || !p.mald) continue;
    const w = WEAPONS[u.wp], a = ARMORS[u.ar], tem = !!(w && w.cria && p.mald.includes(w.cria) || a && a.cria && p.mald.includes(a.cria));
    u.maldAtk = tem ? 1 : 0;
    if (tem && u.hp > maxHp(u) * .3) u.hp -= maxHp(u) * .01;
  }
}
function criaNasce(x, px, py) {
  const i = criaIndice(x.id); if (i < 0) return null;
  if (units.filter(u => u.cri).length >= CRIA_VIVOS) return null;
  const k = BASE_BICHOS + 4 + i, c = x.c, e = c.ser; if (!inside(px, py) || !walk(at(px, py), k)) return null;
  return spawn(k, px, py, { cri: x.id, n: c.nome, boss: e.comportamento === 'chefe' ? 1 : 0, age: 1, ...(x.mal ? { mal: 1 } : {}) });
}
const criaDoBioma = b => ({ campo: [TER.GRASS], floresta: [TER.WOODS], 'floresta negra': [TER.DARK], pantano: [TER.SWAMP], deserto: [TER.SAND, TER.DRY], neve: [TER.SNOW], montanha: [TER.DRY], cemiterio: [TER.GRAVE], caverna: [TER.CAVE] })[b];
function criaNoBioma(x) {
  const ters = criaDoBioma(x.c.ser.bioma);
  for (let n = 0; n < 400; n++) {
    const i = rnd() * N | 0, px = X(i), py = Y(i); if (py >= SH && py < UY) continue;
    if (ters.includes(ter[i]) && !obj[i] && !own[i]) { const u = criaNasce(x, px, py); if (u) return u; }
  }
  return null;
}
// soltar no mundo: no Criador, perto de onde a câmera está; na Aventura, no bioma dele
function criaSoltar(id, c) {
  if (G.semCria) return SEM_CRIA;
  if (net.guest) return criaEnviar(id, c);
  const h = mode === 'aventura' && criaHeroi();
  if (mode === 'aventura') {
    if (!h) return 'Entre no jogo com um personagem';
    const erro = torreLiberado('ser', c.ser.comportamento) || criaForca(c, h.u, h.p); if (erro) return erro;
  } else { const erro = criaTravaCriador(c, 'ser', c.ser.comportamento); if (erro) return erro; }
  const erro = criaGuardar(id, c); if (erro) return erro;
  const x = criaPorId(id); x.solto = 1; x.mal = criaCorrompe(h) ? 1 : 0;
  if (x.mal) { const w = criaNasce(x, h.u.x | 0, (h.u.y | 0) + 2) || criaNasce(x, h.u.x | 0, h.u.y | 0) || criaNoBioma(x); return w ? `${c.nome} nasceu corrompido e serve ao Rei do Mal` : `${c.nome} está no mundo, corrompido`; }
  // na Aventura, solta junto do herói (se o chão não der, procura no bioma dele)
  const u = mode === 'aventura' ? (h && (criaNasce(x, h.u.x | 0, (h.u.y | 0) + 2) || criaNasce(x, h.u.x | 0, h.u.y | 0))) || criaNoBioma(x) : criaNasce(x, cam.x / T | 0, cam.y / T | 0) || criaNoBioma(x);
  return u ? `${c.nome} agora vive no mundo (${c.ser.bioma})` : `${c.nome} está no mundo, mas não achei lugar no bioma "${c.ser.bioma}" agora`;
}
function criaPovoar() {
  if (G.semCria) return;
  for (const x of criaLista()) {
    if (x.c.tipo !== 'ser' || !x.solto) continue;
    if (x.mal && !G.evil && !G.dark) x.mal = 0; // o rei caiu
    const alvo = x.c.ser.comportamento === 'chefe' || x.c.ser.comportamento === 'npc' ? 1 : 3;
    if (units.filter(u => u.cri === x.id).length < alvo) criaNoBioma(x);
  }
}

// ---- forjar arma e armadura ----
function criaCusto(c) { const v = c.item.classe === 'arma' ? c.item.ataque : c.item.defesa; return { ouro: 50 + 30 * v, ferro: 1 + (v >> 2) }; }
function criaForjar(id, c, quem) {
  if (G.semCria) return SEM_CRIA;
  if (net.guest) return criaEnviar(id, c);
  const h = quem || criaHeroi(), av = !!quem || mode === 'aventura'; if (!h) return 'Entre no jogo com um personagem';
  const { p, u } = h;
  if (c.item.classe !== 'arma' && c.item.classe !== 'armadura') return 'Por enquanto só armas e armaduras são forjadas';
  if (av) {
    const erro = (quem ? '' : torreLiberado('item')) || criaForca(c, u, p, !!quem); if (erro) return erro;
    const { ouro, ferro } = criaCusto(c);
    if (!p.criaTudo) {
      if (p.gold < ouro) return `Forjar pede ${ouro} de ouro`;
      if (countMat(p, ORE0) < ferro) return `Forjar pede ${ferro} de ferro (e ${ouro} de ouro)`;
    }
    const erro2 = criaGuardar(id, c); if (erro2) return erro2;
    if (!p.criaTudo) { p.gold -= ouro; gastaMat(p, ORE0, ferro); }
  } else { const erro2 = criaTravaCriador(c, 'item') || criaGuardar(id, c); if (erro2) return erro2; }
  const t = c.item.classe === 'arma' ? 'w' : 'a', i = (t === 'w' ? WEAPONS : ARMORS).findIndex(w => w.cria === id);
  if (!addItem(p, t, i)) return 'Mochila cheia';
  if (av && criaCorrompe(h)) { p.mald = [...new Set([...(p.mald || []), id])]; return `${c.nome} forjada e amaldiçoada. Um templo ou uma igreja purifica`; }
  if (p.mald) p.mald = p.mald.filter(m => m !== id);
  return `${c.nome} forjada: está na mochila`;
}

// ---- visual de pet, montaria e enfeites ----
function criaVest() { return G.vest || (G.vest = {}); }
const criaDadosVisual = c => ({ c: c.cores, r: criaLinhas(c) });
function criaVisual(id, c, onde, quem) { // onde: 'mont' ou 'pet'
  if (G.semCria) return SEM_CRIA;
  if (net.guest) return criaEnviar(id, c);
  const h = quem || criaHeroi(); if (!h) return 'Entre no jogo com um personagem';
  const { p, u } = h;
  if (!quem && mode === 'aventura' && !p.criaTudo) {
    const erro = torreLiberado('visual', onde === 'pet' ? 'pet' : 'montaria'); if (erro) return erro;
  }
  if (!quem) { const erro = criaTravaCriador(c, 'visual', onde === 'pet' ? 'pet' : 'montaria'); if (erro) return erro; }
  const chave = 'skin' + onde, tira = p[chave] && p[chave].id === id;
  p[chave] = tira ? null : { id, ...criaDadosVisual(c) };
  criaAplica(p, u);
  return tira ? `${c.nome}: tirado` : `${c.nome}: aplicado ao seu ${onde === 'pet' ? 'pet' : 'animal de montaria'}`;
}
function criaAplica(p, u) {
  const v = criaVest(), eu = v[u.id] || (v[u.id] = {});
  if (p.enf) eu.enf = p.enf;
  eu.mont = p.skinmont || null;
  for (const w of units) if (w.pet && w.dono === p.id) v[w.id] = { pet: p.skinpet || null };
}
function criaDesenhaDados(d, x, y, vira, escala = 1) {
  const chave = 'v' + JSON.stringify([d.c, d.r]); let q = criaArteCache.get(chave);
  if (!q) { const a = spr(d.r, d.c); criaArteCache.set(chave, q = [a, flip(a)]); }
  const s = q[vira ? 1 : 0], w = s.width * escala, h = s.height * escala;
  cx.drawImage(s, Math.round(x - w / 2), Math.round(y - h + 2), w, h);
}

// ---- desenho dos seres criados ----
function drawCriatura(u) {
  const B = BEASTS[u.k - 4], c = B.dados, q = criaQuadros(c), x = Math.round(u.x * T), y = Math.round(u.y * T);
  const i = u.moving && q.length > 1 ? Math.floor(frame * c.fps / 60 + u.id) % q.length : 0, s = q[i][u.dir === 2 ? 1 : 0];
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - (s.width >> 2), y, s.width >> 1, 2);
  criaBrilho(c.ser.efeito, x, y - (s.height >> 1), s.width * .7);
  cx.drawImage(s, x - (s.width >> 1), y - s.height + 2);
  if (u.hp < maxHp(u) && u.hp > 0) { const w = Math.max(10, s.width - 2); cx.fillStyle = OUT; cx.fillRect(x - w / 2 - 1, y - s.height - 3, w + 2, 3); cx.fillStyle = '#e8404f'; cx.fillRect(x - w / 2, y - s.height - 2, Math.round(w * u.hp / maxHp(u)), 1); }
  const chefe = c.ser.comportamento === 'chefe', npc = c.ser.comportamento === 'npc';
  if (!chefe && !npc) return;
  const h = criaHeroi(), perto = h && Math.abs(h.u.x - u.x) < 6 && Math.abs(h.u.y - u.y) < 5;
  const falas = c.ser.falas || [], fala = npc && perto && falas.length ? falas[Math.floor(frame / 240 + u.id) % falas.length] : '';
  cx.font = '5px sans-serif'; cx.textAlign = 'center';
  const t = fala || c.nome, ty = y - s.height - 5;
  cx.fillStyle = 'rgba(28,14,40,.8)'; const lw = cx.measureText(t).width; cx.fillRect(x - lw / 2 - 2, ty - 5, lw + 4, 7);
  cx.fillStyle = chefe ? '#ff8a2b' : '#fff5e4'; cx.fillText(t, x, ty);
}

// ---- multiplayer ----
// o anfitrião manda as criações do mundo quando elas mudam (ou chega alguém); o convidado confere de novo
function criaRede() {
  if (!net.room) { criaEnviado = ''; criaConv.clear(); criaPend.length = 0; return; }
  if (net.guest) return;
  if (!net.criaOuve) { net.criaOuve = net.room; net.off.push(net.room.on(TOPIC, m => criaRecebe(m), () => { })); }
  if (net.criaOuve !== net.room) { net.criaOuve = net.room; net.off.push(net.room.on(TOPIC, m => criaRecebe(m), () => { })); }
  const conv = [...PL.values()].filter(p => p.peer).map(p => p.peer).join(), chave = conv + '|' + criaChave + '|' + G.semCria + '|' + JSON.stringify([...PL.values()].map(p => p.poder)) + '|' + JSON.stringify([criaVest(), G.predios]).length;
  if (conv && chave !== criaEnviado) { criaEnviado = chave; sendBig('CR', { poder: Object.fromEntries([...PL.values()].filter(p => p.peer && p.key && p.poder).map(p => [p.key, p.poder])), semCria: G.semCria, cria: criaLista(), vest: criaVest(), predios: G.predios || [] }); }
}
function criaRecebeMundo(o) { // no convidado
  const l = [];
  for (const x of Array.isArray(o.cria) ? o.cria.slice(0, 200) : []) { const r = x && Cria.conferir(x.c); if (r && r.ok && typeof x.id === 'string') l.push({ id: x.id, c: r.c, rev: x.rev | 0 }); }
  if (o.poder) perfilGuarda(o.poder[meuCodigo()]);
  G.semCria = o.semCria ? 1 : 0; G.cria = l; G.vest = criaVestSeguro(o.vest); criaSync(true);
  G.predios = (Array.isArray(o.predios) ? o.predios.slice(0, PREDIOS_MAX) : []).filter(b => b && Number.isInteger(b.i) && b.i >= 0 && b.i < W * SH && criaPorId(b.id) && criaPorId(b.id).c.tipo === 'construcao');
}
function criaVestSeguro(v) { // só letras e cores conferidas chegam ao desenho
  const ok = d => d && typeof d.c === 'object' && Array.isArray(d.r) && d.r.length <= 32 && d.r.every(l => typeof l === 'string' && l.length <= 32 && /^[a-p.]+$/.test(l)) && Object.values(d.c).every(k => /^#[0-9a-f]{6}$/i.test(k));
  const out = {};
  for (const [uid, e] of Object.entries(v || {})) {
    const s = {}; for (const k of ['mont', 'pet']) if (ok(e && e[k])) s[k] = e[k];
    if (e && e.enf) s.enf = Object.fromEntries(Object.entries(e.enf).filter(([, d]) => ok(d) && d.r.length === 16));
    out[uid] = s;
  }
  return out;
}
// convidado: manda uma criação para o anfitrião (ele só aceita se ligou "Convidados podem criar")
async function criaEnviar(id, c) {
  const d = b64(await gz(JSON.stringify({ id, c }))), n = Math.ceil(d.length / LIM), seq = ++net.seq;
  for (let i = 0; i < n; i++) net.room.emit(TOPIC, { k: 'CG', seq, i, n, d: d.slice(i * LIM, (i + 1) * LIM), to: net.hostPeer }).catch(() => { });
  return 'Enviado ao anfitrião';
}
// o anfitrião aplica o que o convidado mandou, com as regras da Aventura (nível, força, conquistas e custos)
function criaDoConvidado(h, id, c) {
  if (G.semCria) return SEM_CRIA;
  const { p, u } = h;
  if (c.tipo === 'item') return criaForjar(id, c, h);
  if (c.tipo === 'construcao') return criaConstruir(id, c, h);
  if (c.tipo === 'pet' || c.tipo === 'montaria') return criaVisual(id, c, c.tipo === 'pet' ? 'pet' : 'mont', h);
  if (c.tipo === 'enfeite') { p.enf = { ...(p.enf || {}), [c.enfeite.lugar]: { id, ...criaDadosVisual(c) } }; criaAplica(p, u); return `${c.nome}: vestido`; }
  const erro = criaForca(c, u, p, true) || criaGuardar(id, c); if (erro) return erro;
  const x = criaPorId(id); x.solto = 1; x.mal = criaCorrompe(h) ? 1 : 0; criaNasce(x, u.x | 0, (u.y | 0) + 1) || criaNoBioma(x);
  return `${c.nome} entrou no mundo`;
}
async function criaRecebe(m) { // no anfitrião
  const d = m && m.data; if (!d || d.k !== 'CG') return;
  const p = PL.get('p' + m.peer), u = p && byId.get(p.uid);
  const recusa = t => { if (d.i === 0 && net.room) net.room.emit(TOPIC, { k: 'C', n: 'Anfitrião', t, to: m.peer }).catch(() => { }); if (d.i === 0) toast(t, true); }; // nunca mais some em silêncio
  if (d.i === 0 && (!p || !u) && Number.isInteger(d.n)) recusa(`${p ? p.name : 'Um convidado'} precisa estar vivo para criar algo agora`);
  if (!u || !Number.isInteger(d.n) || d.n < 1 || d.n > 30 || !(d.i >= 0 && d.i < d.n) || typeof d.d !== 'string' || d.d.length > LIM + 10) return;
  const chave = m.peer + ':' + d.seq, partes = criaConv.get(chave) || []; criaConv.set(chave, partes); partes[d.i] = d.d;
  if (criaConv.size > 20) criaConv.delete(criaConv.keys().next().value);
  if (partes.filter(x => x !== undefined).length < d.n) return;
  criaConv.delete(chave);
  if (u && !G.convCria) { // avisa o convidado e o anfitrião, em vez de descartar sem resposta
    net.room.emit(TOPIC, { k: 'C', n: 'Anfitrião', t: 'O anfitrião não aceita criações agora (ligue "Convidados podem criar")', to: m.peer }).catch(() => { });
    toast('Um convidado tentou criar algo, mas "Convidados podem criar" está desligado', true); return;
  }
  try {
    const texto = await ungz(un64(partes.join(''))); if (texto.length > 70000) return;
    const o = JSON.parse(texto), r = Cria.conferir(o.c); if (!r.ok) return recusa(`Criação recusada: ${r.erro}`); if (!/^c[a-z0-9]{4,30}$/.test(o.id)) return recusa('Criação recusada: identificador inválido');
    criaPend.push({ peer: m.peer, id: o.id, c: r.c, quem: p.name || 'Convidado' }); if (criaPend.length > 10) criaPend.shift(); // espera o anfitrião decidir
    criaPendUI(); toast(`${p.name || 'Um convidado'} quer criar ${r.c.nome || 'algo'}: veja em Pedidos`, true);
  } catch { recusa('Não consegui ler a criação do convidado'); }
}
// pedidos de convidados que esperam o anfitrião (só no anfitrião)
const criaPend = [];
let criaPendBtn = null, criaPendDlg = null;
function criaAprova(i, ok) {
  const x = criaPend.splice(i, 1)[0]; if (!x) return criaPendUI();
  const p = PL.get('p' + x.peer), u = p && byId.get(p.uid);
  let msg = ok ? 'Pedido recusado pelo anfitrião' : '';
  if (ok && u && G.convCria) msg = criaDoConvidado({ p, u }, x.id + 'g' + x.peer.slice(0, 6).replace(/[^a-z0-9]/gi, ''), x.c) || `${x.c.nome} criado`; // mesmas regras da Aventura
  else if (ok && !u) msg = 'O convidado saiu da sala';
  else if (ok) msg = 'O anfitrião não aceita criações agora';
  if (msg && p) tell(p, msg);
  if (net.room) net.room.emit(TOPIC, { k: 'C', n: 'Anfitrião', t: msg || 'Pedido decidido', to: x.peer }).catch(() => { });
  criaPendUI();
}
function criaPendUI() {
  if (!net.room || net.guest) return;
  if (!criaPendBtn) {
    criaPendBtn = document.createElement('button'); criaPendBtn.type = 'button'; criaPendBtn.id = 'pedbtn'; criaPendBtn.className = 'box';
    criaPendBtn.onclick = () => criaPendDlg.showModal();
    criaPendDlg = document.createElement('dialog'); criaPendDlg.id = 'peddlg'; criaPendDlg.className = 'box';
    document.body.append(criaPendDlg); $('cfgpanel').append(criaPendBtn);
  }
  criaPendBtn.hidden = !criaPend.length; criaPendBtn.textContent = `Pedidos (${criaPend.length})`;
  const lista = criaPend.map((x, i) => {
    const row = document.createElement('div'), b = document.createElement('b'), ok = document.createElement('button'), no = document.createElement('button');
    b.textContent = `${x.quem} quer criar ${x.c.nome || 'algo'}`; ok.type = no.type = 'button'; ok.textContent = 'Aprovar'; no.textContent = 'Recusar';
    ok.onclick = () => criaAprova(i, true); no.onclick = () => criaAprova(i, false);
    row.append(b, ok, no); return row;
  });
  const fechar = document.createElement('button'); fechar.type = 'button'; fechar.textContent = 'Fechar'; fechar.onclick = () => criaPendDlg.close();
  criaPendDlg.replaceChildren(document.createElement('h2'), ...lista, fechar);
  criaPendDlg.firstChild.textContent = 'Pedidos dos convidados';
  if (!lista.length) criaPendDlg.close();
}

// ---- casas ----
const CASAS_NIVEL = [[8, 1], [16, 2], [16, 4], [32, 6]]; // [tamanho máximo, quantos modelos]
function criaCasaSprite(i) {
  const v = vils.get(own[i]); if (!v || !v.modelos || !v.modelos.length) return null;
  const x = criaPorId(v.modelos[i % v.modelos.length]); return x ? criaQuadros(x.c)[0][0] : null;
}
function criaUsarCasa(v, id, c) { // liga/desliga um modelo de casa numa vila sua
  if (G.semCria) return SEM_CRIA;
  if (net.guest) return 'Só o anfitrião por enquanto';
  const h = criaHeroi(), livre = mode !== 'aventura'; // no Criador, vale a vila mais perto da câmera, sem limite de tamanho
  if (livre) v = [...vils.values()].sort((a, b) => Math.hypot(a.x - cam.x / T, a.y - cam.y / T) - Math.hypot(b.x - cam.x / T, b.y - cam.y / T))[0];
  if (!v || !livre && (!h || v.dono !== h.p.id)) return 'Só na sua vila';
  if (!c.construcao || c.construcao.funcao !== 'casa') return 'Escolha uma criação do tipo casa';
  const [tam, max] = livre ? [32, 6] : CASAS_NIVEL[v.nivel || 0];
  v.modelos = (v.modelos || []).filter(m => criaPorId(m));
  if (v.modelos.includes(id)) { v.modelos = v.modelos.filter(m => m !== id); terrDirty = true; return `${c.nome}: tirado da vila`; }
  if (livre) { const e = criaTravaCriador(c, 'construcao'); if (e) return e; }
  if (!livre && !h.p.criaTudo && c.tam > tam) return `${NIVEIS[v.nivel || 0][0]} aceita casas até ${tam}x${tam}`;
  if (v.modelos.length >= max) return `${NIVEIS[v.nivel || 0][0]} aceita ${max} modelo(s). Tire um antes`;
  const erro = criaGuardar(id, c); if (erro) return erro;
  v.modelos.push(id); terrDirty = true; return `${c.nome}: as casas da vila usam este modelo`;
}

// ---- construções soltas pelo mapa (em qualquer lugar livre, menos dentro de outra vila) ----
const PREDIO_CUSTO = { 8: [10, 5], 16: [30, 20], 32: [80, 60] }, PREDIOS_MAX = 40;
const predioLargo = t => t / 8;
const predioTiles = (x, y, t) => { const w = predioLargo(t), l = []; for (let a = 0; a < w; a++) l.push([x - (w >> 1) + a, y]); return l; };
// área que o desenho de uma construção criada cobre (w casas de largura e de altura), com 1 de folga
const predioArea = (x, y, t) => { const w = predioLargo(t), x0 = x - (w >> 1); return { x0: x0 - 1, x1: x0 + w, y0: y - w, y1: y + 1 }; };
function predioOcupa(j) {
  if (!G.predios || j >= W * SH) return false;
  return G.predios.some(b => { const x = criaPorId(b.id); if (!x) return false; const r = predioArea(X(b.i), Y(b.i), x.c.tam); return X(j) >= r.x0 && X(j) <= r.x1 && Y(j) >= r.y0 && Y(j) <= r.y1; });
}

// ---- casas e estruturas: nada uma em cima da outra, nem em cima de árvore ----
const decoCasa = j => obj[j] === OB.DECO && (od[j] >= DC.CASA0 && od[j] < DC.CASTELO0 + 4 || od[j] === DC.LOJA || od[j] === DC.FONTE);
const temEstrutura = j => obj[j] === OB.HOUSE || obj[j] === OB.CAMP || isBuilding(obj[j]) || decoCasa(j);
function areaTomada(r) { // para uma construção nova: há algo pronto ou em obra nessa área?
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
    if (!inside(x, y)) continue; const j = at(x, y);
    if (temEstrutura(j) || predioOcupa(j) || torreOcupa(j) || igrejaOcupa(j)) return true;
  }
  if ([...vils.values()].some(v => (v.obras || []).some(o => X(o.i) >= r.x0 - 1 && X(o.i) <= r.x1 + 1 && Y(o.i) >= r.y0 && Y(o.i) <= r.y1 + 1))) return true;
  for (let y = r.y0; y <= r.y1 + 7; y++) for (let x = r.x0 - 4; x <= r.x1 + 4; x++) { // castelos são bem maiores que a casa onde ficam
    if (inside(x, y) && obj[at(x, y)] === OB.DECO && od[at(x, y)] >= DC.CASTELO0 && od[at(x, y)] < DC.CASTELO0 + 4) return true;
  }
  return false;
}
// toda estrutura do mapa (vila, ruína, masmorra, portal, decoração do mundo) reserva um espaço sem mata
const DECO_NATURAL = [DC.COGU, DC.COGU2, DC.COGUP, DC.ESPINHO, DC.FLORM, DC.ARVORE];
const OBJ_ESTRUTURA = [OB.HOUSE, OB.CAMP, OB.RUIN, OB.WALL, OB.CHEST, OB.STAIRS, OB.EXIT, OB.TOMB, OB.HOSPITAL, OB.BARN, OB.SMITHY, OB.WELL, OB.PORTAL, OB.DECO];
function folgaDe(j) { // [para os lados, para cima, para baixo] ou null
  const o = obj[j]; if (!OBJ_ESTRUTURA.includes(o)) return null;
  if (o === OB.PORTAL) return [2, 4, 1];
  if (o !== OB.DECO) return o === OB.TOMB || o === OB.CHEST ? [1, 1, 1] : [1, 2, 1];
  const d = od[j]; if (DECO_NATURAL.includes(d)) return null;
  if (d >= DC.CASTELO0 && d < DC.CASTELO0 + 4 || d === DC.CASTELOQ) return [4, 7, 1];
  return d === DC.TORREQ || d === DC.CASAQ || d === DC.VULCAO ? [2, 4, 1] : [1, 2, 1];
}
const reservaMato = new Uint8Array(W * SH); // onde a mata não volta a crescer
function reservaArea(x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y) && y < SH) {
    const j = at(x, y); reservaMato[j] = 1;
    if (isTree(obj[j]) || obj[j] === OB.BUSH || obj[j] === OB.DARKTREE || obj[j] === OB.DECO && od[j] === DC.ARVORE) { obj[j] = 0; redraw(x, y, 1); }
  }
}
function limpaEstruturas() { // vale também para o que já está no mapa e para mata que cresceu depois
  reservaMato.fill(0);
  for (let j = 0; j < W * SH; j++) { const f = folgaDe(j); if (f) reservaArea(X(j) - f[0], Y(j) - f[1], X(j) + f[0], Y(j) + f[2]); }
  for (const v of vils.values()) {
    if (cidade(v)) reservaArea((v.x | 0) - 4, (v.y | 0) - 7, (v.x | 0) + 4, (v.y | 0) + 1); // castelo da capital
    if (typeof igCasa === 'function' && igCasa(v)) reservaArea(X(v.ig) - (igCidade(v) ? 3 : 2), Y(v.ig) - 4, X(v.ig) + IG_PADRE + 1, Y(v.ig) + 1);
  }
  for (const b of G.predios || []) { const x = criaPorId(b.id); if (x) { const r = predioArea(X(b.i), Y(b.i), x.c.tam); reservaArea(r.x0, r.y0, r.x1, r.y1); } }
}
function criaConstruir(id, c, quem) {
  if (G.semCria) return SEM_CRIA;
  if (net.guest) return criaEnviar(id, c);
  const h = quem || criaHeroi(), av = !!quem || mode === 'aventura'; if (av && !h) return 'Entre no jogo com um personagem';
  const x0 = av ? h.u.x | 0 : cam.x / T | 0, y0 = av ? (h.u.y | 0) - 1 : cam.y / T | 0;
  const livre = !av || !!quem || h.p.criaTudo, v = h && minhaVilaMaior(h.p); // o convidado não tem custo, mas tem limite
  if (quem) { if ((G.predios || []).filter(b => b.dono === h.p.id).length >= 3) return 'Convidados podem ter 3 construções'; const e = criaEfTrava(c, h.p); if (e) return e; }
  if (av && !quem && !h.p.criaTudo) { const e = criaEfTrava(c, h.p); if (e) return e; }
  if (!av) { const e = criaTravaCriador(c, 'construcao'); if (e) return e; }
  if (!livre) {
    const erro = torreLiberado('construcao'); if (erro) return erro;
    if (c.tam > CASAS_NIVEL[v.nivel || 0][0]) return `${NIVEIS[v.nivel || 0][0]} aceita construções até ${CASAS_NIVEL[v.nivel || 0][0]}x${CASAS_NIVEL[v.nivel || 0][0]}`;
  }
  if ((G.predios || []).length >= PREDIOS_MAX) return `Limite de ${PREDIOS_MAX} construções criadas no mundo`;
  for (const [a, b] of predioTiles(x0, y0, c.tam)) {
    if (!inside(a, b) || b >= SH) return 'Não dá para construir aqui';
    const j = at(a, b), o = obj[j];
    if (ter[j] < 3 || ter[j] > 7 && ter[j] < 12) return 'Precisa de terra firme aqui';
    if (own[j] && (!v || own[j] !== v.id) && av) return 'Aqui é território de outra vila';
    if (o && !isTree(o) && o !== OB.BUSH && o !== OB.FLOWER) return 'O lugar não está livre';
  }
  const area = predioArea(x0, y0, c.tam); if (areaTomada(area)) return 'Muito perto de outra construção';
  const [mad, ped] = PREDIO_CUSTO[c.tam];
  if (!livre && (v.wood < mad || v.stone < ped)) return `${v.n} precisa de ${mad} de madeira e ${ped} de pedra`;
  const erro = criaGuardar(id, c); if (erro) return erro;
  if (!livre) { v.wood -= mad; v.stone -= ped; }
  for (const [a, b] of predioTiles(x0, y0, c.tam)) if (obj[at(a, b)]) { obj[at(a, b)] = 0; redraw(a, b, 1); }
  reservaArea(area.x0, area.y0, area.x1, area.y1);
  if (av && criaCorrompe(h)) { totem(x0, y0).n = `Totem: ${c.nome}`; return `${c.nome} virou um totem do Rei do Mal`; }
  (G.predios || (G.predios = [])).push({ i: at(x0, y0), id, dono: h ? h.p.id : '' });
  return `${c.nome} construída`;
}
function criaDemolir() { // tira a construção criada mais perto do herói
  const h = criaHeroi(), px = h && mode === 'aventura' ? h.u.x : cam.x / T, py = h && mode === 'aventura' ? h.u.y : cam.y / T;
  const l = G.predios || [], k = l.findIndex(b => Math.hypot(X(b.i) + .5 - px, Y(b.i) - py) < 4);
  if (k < 0) return 'Nenhuma construção sua aqui perto';
  l.splice(k, 1); return 'Construção demolida';
}
function drawPredios(y, x0, x1, y1) {
  for (const b of G.predios || []) {
    const bx = X(b.i), by = Y(b.i); if (Math.min(by, y1) !== y || bx < x0 - 4 || bx > x1 + 4) continue;
    const x = criaPorId(b.id); if (!x) continue;
    const s = criaQuadros(x.c)[0][0], px = bx * T + (predioLargo(x.c.tam) % 2 ? 4 : 0) - (s.width >> 1), py = by * T + 8 - s.height + 1;
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px + 2, by * T + 6, s.width - 4, 3); cx.drawImage(s, px, py);
    criaBrilho(x.c.construcao.funcao === 'luz' ? 'luz' : x.c.construcao.efeito, px + s.width / 2, py + s.height / 2, s.width * .8);
  }
}

function criaTick() {
  if (G.t % 10 === 0) { criaSync(); criaRede(); if (!net.guest) for (const p of PL.values()) { const u = byId.get(p.uid); if (u && (p.enf || p.skinmont || p.skinpet)) criaAplica(p, u); } }
  if (!net.guest && G.t % 40 === 0) criaMaldicao();
  if (!net.guest && G.central && G.mapas && !(G.foraOk >= 2)) foraDasVilas();
  if (!net.guest && G.t % 100 === 0) limpaEstruturas();
  if (!net.guest && G.t % 300 === 0) criaPovoar();
  if (!net.guest && G.t % 40 === 0) for (const b of G.predios || []) { // construção com cura
    const x = criaPorId(b.id); if (!x || x.c.construcao.efeito !== 'cura') continue;
    for (const p of PL.values()) { const u = byId.get(p.uid); if (u && u.hp > 0 && Math.abs(u.x - X(b.i)) < 4 && Math.abs(u.y - Y(b.i)) < 4) aplica(u, 'regen', 2, maxHp(u) * .03); }
  }
}
{ // ao restaurar um jogo salvo, os seres criados voltam a existir antes de qualquer desenho
  const antes = restore; restore = d => { const ok = antes(d); if (ok) criaCarrega(); return ok; };
}

// ---- conquistas do perfil (guardadas no aparelho): o modo Criador só cria o que já foi liberado jogando ----
const PERFIL = 'sandbox-poder', SEM_PERFIL = 'Ainda bloqueado: entre na Aventura ou no Multiplayer para liberar. Itens pedem o tutorial da Torre, nível 20 e o ofício de ferreiro.';
function perfilLe() { try { const l = JSON.parse(localStorage.getItem(PERFIL)); return new Set(Array.isArray(l) ? l : []); } catch { return new Set(); } }
function perfilGuarda(l) { if (!Array.isArray(l)) return; const s = perfilLe(), n = s.size; for (const k of l) if (typeof k === 'string' && k.length < 40) s.add(k); if (s.size > n) try { localStorage.setItem(PERFIL, JSON.stringify([...s])); } catch { } }
const perfilTem = k => { const s = perfilLe(); return s.has('god') || s.has(k); };
// o que ver (ou enfrentar) um ser libera na paleta do Criador
function chavesDe(w) {
  if (w.k < 4) return ['p:' + w.k, ...(w.job === 'mago' ? ['u:mago'] : w.job === 'soldado' ? ['u:soldado'] : []), ...(w.av ? ['u:aventureiro'] : [])];
  const nome = w.wb ? (w.evil ? 'Rei do Mal' : WBOSS[w.k] && WBOSS[w.k].n) : w.k === K.SOBERANO ? 'Diego, o Rei Afogado' : w.k === K.BRUXA ? 'Morwenna, a bruxa' : w.k === K.COGUMELO ? 'Cogumelo Colossal' : w.anciao ? 'Dragão Ancião' : '';
  return nome ? ['u:' + w.k, 'ch:' + nome] : ['u:' + w.k];
}
function marcaVisto(p, k) { const v = p.vistos || (p.vistos = []); if (!v.includes(k)) v.push(k); }
function doBestiario(c) { // o que já estava no bestiário de um jogo salvo também vale
  if (c === 'anciao') return ['ch:Dragão Ancião'];
  if (c === 'mal') return ['ch:Rei do Mal'];
  const m = /^(k|wb)(\d+)$/.exec(c); if (!m) return [];
  return chavesDe({ k: +m[2], wb: m[1] === 'wb' });
}
let guerrasVistas = null, mundoVisto = '';
function acontecendo() { // eventos no mapa agora
  const h = k => haz.some(x => x.k === k && !x.own), f = k => bigFx.some(x => x.k === k), recente = t => t <= G.t && t > G.t - 40;
  const l = Object.entries({ rain: chovendo(), bolt: f('b') || h('s'), burn: burning.size, meteor: f('m'), tornado: h('t'), volcano: h('v'), portal: h('p'), quake: recente(G.tremeuT), cata: recente(G.cataT), plague: units.some(u => u.sick > 0), chefe: units.some(u => u.wb && !u.evil), mal: G.evil || G.dark }).filter(e => e[1]).map(e => 'pw:' + e[0]);
  const guerras = Object.keys(G.war).filter(k => G.war[k] > G.t);
  if (guerrasVistas && mundoVisto === G.seed && guerrasVistas.some(k => !guerras.includes(k))) l.push('pw:peace');
  guerrasVistas = guerras; mundoVisto = G.seed;
  return l;
}
function criadorTick() {
  if (G.t % 4) return;
  const herois = [...PL.values()].map(p => [p, p.uid && byId.get(p.uid)]).filter(h => h[1] && h[1].hp > 0); if (!herois.length) return;
  const ev = acontecendo();
  for (const [p] of herois) for (const k of ev) marcaVisto(p, k);
  if (G.t % 20) return;
  for (const [p, u] of herois) {
    for (const w of units) if (w.hp > 0 && Math.abs(w.x - u.x) < BEST_RAIO && Math.abs(w.y - u.y) < BEST_RAIO) for (const k of chavesDe(w)) marcaVisto(p, k);
    for (const c of p.best || []) for (const k of doBestiario(c)) marcaVisto(p, k);
    if ((minhaVilaMaior(p)?.nivel || 0) >= 1) marcaVisto(p, 'pw:evolve');
    const l = G.semCria ? p.vistos || [] : [...(p.vistos || []), ...liberadas(p, u)];
    if (p.peer) p.poder = l; else if (p.id === 'eu' && mode === 'aventura') perfilGuarda(l);
  }
}
// trava da paleta do Criador: terreno e Apagar são livres, o resto pede ter visto na Aventura
const PERFIL_LIVRE = ['sea', 'sand', 'grass', 'snow', 'hill', 'wood', 'erase', 'look'];
function criadorTrava(t) {
  if (mode !== 'criar' || PERFIL_LIVRE.includes(t.id)) return '';
  let k = null, m;
  if (m = /^r(\d)$/.exec(t.id)) k = 'p:' + m[1];
  else if (m = /^b(\d+)$/.exec(t.id)) k = 'u:' + m[1];
  else if (t.id === 'mago') k = 'u:mago';
  else if (/^c-\d+$/.test(t.id)) k = 'ch:' + t.n;
  else if (t.id === 'x-soldado' || t.id === 'x-aventureiro') k = 'u:' + t.id.slice(2);
  else if (/^x-/.test(t.id)) { const b = TST_BICHOS.find(b => 'x-' + b[0] === t.id); if (b) k = 'u:' + (typeof b[1] === 'string' ? K[b[1]] : b[1]); }
  else if (TABS.poderes[1].some(x => x.id === t.id)) k = 'pw:' + t.id;
  if (!k || perfilTem(k)) return '';
  return `${t.n}: ${k[1] === 'w' ? 'veja isso acontecer na Aventura ou no Multiplayer para liberar' : 'encontre na Aventura ou no Multiplayer para liberar'}`;
}
if (typeof document !== 'undefined' && document.head) document.head.append(Object.assign(document.createElement('style'), { textContent: '.tool.trancado{opacity:.35;filter:grayscale(1)}' }));
function liberadas(p, u) {
  const t = torreDe(p), m = torreMissoes(p), tudo = p.criaTudo, tut = t.tut === 2, fim = x => tut && x.feito === x.total;
  const l = { enfeite: t.tut, item: tut && u.lvl >= TORRE_NIVEL && ofEscolhido(p, 'ferreiro'), construcao: minhaVilaMaior(p), pet: tut && p.pets && Object.keys(p.pets).length, montaria: tut && p.ad && p.ad.mt && Object.keys(p.ad.mt).length, animal: fim(m.animais), monstro: fim(m.monstros), chefe: fim(m.chefes) };
  for (const [ef, f] of Object.entries(CRIA_FEITO)) l['ef:' + ef] = temFeito(p, f);
  return Object.keys(l).filter(k => tudo || l[k]);
}

// ---- estruturas do mundo (portais, floresta da bruxa, masmorras, torre) nunca dentro de vila ----
const raioVila = v => typeof ehCentral === 'function' && ehCentral(v) ? RAIO_CENTRAL : cidade(v) ? 16 : 10;
const dentroDeVila = (i, folga) => [...vils.values()].some(v => Math.max(Math.abs(X(i) - v.x), Math.abs(Y(i) - v.y)) <= raioVila(v) + folga);
const pertoPortal = i => ((G.mapas && G.mapas.porta) || []).some(j => j !== undefined && j < W * SH && Math.max(Math.abs(X(i) - X(j)), Math.abs(Y(i) - Y(j))) < 14);
function foraDasVilas() { // muda de lugar o que ficou dentro de uma vila (mundo novo ou jogo salvo)
  G.foraOk = 2; const M = G.mapas;
  for (let n = 0; n < 4; n++) {
    const j = M.porta[n]; if (j === undefined || !dentroDeVila(j, n === 1 ? 11 : 3)) continue;
    disc(X(j), Y(j), n === 1 ? 10 : 4, k => { if (obj[k] === OB.PORTAL && od[k] === n || obj[k] === OB.DECO && [DC.COGU, DC.COGU2, DC.COGUP, DC.ARVORE, DC.ENTULHO, DC.PAREDE, DC.COLUNA].includes(od[k]) && (n === 1 || n === 0)) obj[k] = 0; });
    redraw(X(j), Y(j), 12); delete M.porta[n]; portaSuperficie(n, M);
  }
  for (const d of G.dens || []) {
    const j = at(d.x, d.y); if (!dentroDeVila(j, 3)) continue;
    const novo = achaTile(() => true); if (novo < 0) continue;
    if (obj[j] === OB.STAIRS) obj[j] = 0; redraw(d.x, d.y, 2); d.x = X(novo); d.y = Y(novo); obj[novo] = OB.STAIRS; redraw(d.x, d.y, 2);
  }
  if (G.torre && dentroDeVila(at(G.torre.x, G.torre.y), 3)) G.torre = null;
  const c = G.central && vils.get(G.central.v); // nenhuma sobra de floresta dentro da cidade central
  if (c) for (let y = (c.y | 0) - RAIO_CENTRAL; y <= (c.y | 0) + RAIO_CENTRAL; y++) for (let x = (c.x | 0) - RAIO_CENTRAL; x <= (c.x | 0) + RAIO_CENTRAL; x++) {
    if (!inside(x, y) || y >= SH) continue; const k = at(x, y), mata = ter[k] === TER.WOODS;
    if (obj[k] === OB.DECO && [DC.COGU, DC.COGU2, DC.COGUP, DC.ARVORE].includes(od[k]) || mata && isTree(obj[k])) { obj[k] = 0; redraw(x, y, 1); }
    if (mata) { ter[k] = TER.GRASS; redraw(x, y, 1); }
  }
  terrDirty = true;
}
