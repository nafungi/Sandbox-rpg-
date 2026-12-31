// Torre da Estrela: construção única com a biblioteca do velho, que passa as missões que liberam as criações.
// A torre fica em G.torre; o andamento fica em p.torre = { tut: 0|1|2, mortos: [] }; enfeites vestidos em p.enf.
const SEM_CRIA = 'O Poder de Criador está desligado neste mundo';
const TORRE_NIVEL = 20, TORRE_ENFEITES = 5;
const torreDe = p => p.torre || (p.torre = { tut: 0, mortos: [] });

LAYOUT.estrela = [['shelf', 2, 1, 4, 2, 0], ['shelf', 7, 1, 4, 2, 0], ['shelf', 12, 1, 4, 2, 0], ['shelf', 1, 4, 2, 3, 1], ['shelf', 15, 4, 2, 3, 1],
  ['table', 3, 8, 3, 1, 1], ['table', 12, 8, 3, 1, 1], ['chair', 6, 8, 1, 1, 0], ['chair', 11, 8, 1, 1, 0], ['velho', 8, 4, 2, 2, 1, [11]]];
ROOM_NAME.estrela = 'Torre da Estrela';

// ---- onde fica ----
function torreLivre(x, y) {
  for (let b = -2; b <= 1; b++) for (let a = -2; a <= 2; a++) {
    const j = at(x + a, y + b), o = obj[j];
    if (typeof dentroDeVila === 'function' && dentroDeVila(j, 1) || ter[j] < 3 || ter[j] > 7 || own[j] || o && !isTree(o) && o !== OB.BUSH && o !== OB.FLOWER && o !== OB.ROCK) return false;
  }
  return true;
}
function torrePor() {
  const lista = [...vils.values()], cx0 = lista.length ? lista[0].x : W >> 1, cy0 = lista.length ? lista[0].y : SH >> 1;
  for (let longe = 14; longe >= 4; longe -= 5) // prefere longe das vilas; num mundo apertado, chega mais perto
    for (let r = 8; r < 140; r++) for (let n = 0; n < r * 6; n++) {
      const t = n / (r * 6) * Math.PI * 2, x = Math.round(cx0 + Math.cos(t) * r), y = Math.round(cy0 + Math.sin(t) * r);
      if (x < 6 || y < 10 || x > W - 7 || y > SH - 4 || lista.some(v => Math.hypot(v.x - x, v.y - y) < longe) || !torreLivre(x, y)) continue;
      for (let b = -2; b <= 1; b++) for (let a = -2; a <= 2; a++) { const j = at(x + a, y + b); if (obj[j]) { obj[j] = 0; redraw(x + a, y + b, 1); } }
      return { x, y };
    }
  return null;
}
const torreOcupa = j => !!(G.torre && j < W * SH && Math.abs(X(j) - G.torre.x) <= 2 && Y(j) - G.torre.y <= 1 && G.torre.y - Y(j) <= 3);
// clareira: a arte da torre sobe 8 casas e é larga; nada de árvore, moita ou pedra em volta
const torreLimpa = j => !!(G.torre && j < W * SH && Math.abs(X(j) - G.torre.x) <= 4 && Y(j) >= G.torre.y - 9 && Y(j) <= G.torre.y + 3);
function torreClareira() {
  const t = G.torre;
  for (let y = t.y - 9; y <= t.y + 3; y++) for (let x = t.x - 4; x <= t.x + 4; x++) {
    if (!inside(x, y)) continue; const j = at(x, y), o = obj[j];
    if (o && (isTree(o) || o === OB.BUSH || o === OB.ROCK || o === OB.DARKTREE || o === OB.REED || o === OB.FLOWER)) { obj[j] = 0; redraw(x, y, 1); }
  }
}
function torreAqui(u) { // para o botão "Entrar"
  const t = G.torre; if (!t || u.y >= SH || Math.hypot(t.x + .5 - u.x, t.y + .5 - u.y) > 2.4) return null;
  return { k: 'estrela', i: at(t.x, t.y) };
}
// direção a partir do herói, para quem procura a torre
function torreRumo(u) {
  const t = G.torre; if (!t || !u || u.y >= SH) return '';
  const dx = t.x - u.x, dy = t.y - u.y, d = Math.round(Math.hypot(dx, dy)); if (d < 3) return 'A torre está bem aqui.';
  const v = Math.abs(dy) > Math.abs(dx) * .4 ? (dy < 0 ? 'norte' : 'sul') : '', h = Math.abs(dx) > Math.abs(dy) * .4 ? (dx < 0 ? 'oeste' : 'leste') : '';
  const rumo = v && h ? `o ${v === 'norte' ? 'nor' : 'su'}${h === 'leste' ? (v === 'norte' ? 'deste' : 'deste') : (v === 'norte' ? 'oeste' : 'doeste')}` : `o ${v || h}`;
  return `A torre fica a ${d} passos, para ${rumo}.`;
}
function torreTick() {
  criadorTick(); // o que o Criador libera vale mesmo em mundo sem Poder de Criador
  if (G.semCria) return;
  if (!G.torre) { if (!G.central) return; if (G.t % 50 === 0 || !G.torreTentou) { G.torreTentou = 1; const t = torrePor(); if (t) G.torre = t; } return; }
  if (G.t % 20) return;
  torreClareira(); // vale também para torres de jogos já salvos
  for (const p of PL.values()) {
    const u = p.uid && byId.get(p.uid); if (!u) continue;
    if (u.lvl >= TORRE_NIVEL && !torreDe(p).avisou) { p.torre.avisou = 1; tell(p, 'A porta da Torre da Estrela agora se abre para você'); }
  }
}

// ---- derrotados por tipo ----
const torreAnimais = () => BEASTS.map((B, i) => ({ c: 'a' + (i + 4), n: B.sg, g: B.g, cria: B.cria })).filter(a => !a.cria && (a.g === 'presa' || a.g === 'pred'));
function torreChave(b) {
  if (b.cri) return null;
  const c = bestChave(b); if (c) return c;
  return b.k > 3 && !b.ally && !b.totem && (kind(b.k).g === 'presa' || kind(b.k).g === 'pred') ? 'a' + b.k : null;
}
function torreMorte(p, b) { const c = torreChave(b); if (c && !torreDe(p).mortos.includes(c)) p.torre.mortos.push(c); }
function torreMissoes(p) {
  const m = torreDe(p).mortos, l = bestLista();
  const conta = lista => ({ feito: lista.filter(e => m.includes(e.c)).length, total: lista.length, falta: lista.filter(e => !m.includes(e.c)).map(e => e.n) });
  return { animais: conta(torreAnimais()), monstros: conta(l.filter(e => !e.chefe)), chefes: conta(l.filter(e => e.chefe && e.c !== 'mal')) };
}

// ---- o que já está liberado para criar (no modo Criador e com o código CRIADOR, tudo) ----
const minhaVilaMaior = p => [...vils.values()].filter(v => v.minha && v.dono === p.id).sort((a, b) => (b.nivel || 0) - (a.nivel || 0))[0];
function torreLiberado(tipo, sub) {
  if (net.guest) return '';
  if (mode !== 'aventura') return perfilTem(tipo === 'ser' ? (sub === 'chefe' ? 'chefe' : sub === 'predador' || sub === 'monstro' ? 'monstro' : 'animal') : tipo === 'visual' ? sub : tipo) ? '' : SEM_PERFIL;
  const p = PL.get('eu'), u = p && byId.get(p.uid); if (!p || !u) return 'Entre no jogo com um personagem';
  if (p.criaTudo) return '';
  const t = torreDe(p), m = torreMissoes(p);
  if (tipo === 'enfeite') return t.tut ? '' : 'Aceite o tutorial do velho, na Torre da Estrela';
  if (tipo === 'item') return t.tut === 2 && u.lvl >= TORRE_NIVEL && ofEscolhido(p, 'ferreiro') ? '' : `Pede o tutorial da torre, nível ${TORRE_NIVEL} e o ofício de ferreiro`;
  if (tipo === 'construcao') return minhaVilaMaior(p) ? '' : 'Funde a sua vila para criar construções';
  if (tipo === 'pet' || tipo === 'montaria' || tipo === 'visual') {
    const o = sub || tipo, tem = o === 'pet' ? p.pets && Object.keys(p.pets).length : p.ad && p.ad.mt && Object.keys(p.ad.mt).length;
    return t.tut === 2 && tem ? '' : `Pede o tutorial da torre e um${o === 'pet' ? ' pet' : 'a montaria'} seu`;
  }
  const qual = sub === 'chefe' ? ['chefes', 'chefe'] : sub === 'predador' || sub === 'monstro' ? ['monstros', 'monstro'] : ['animais', 'animal'], x = m[qual[0]];
  return t.tut === 2 && x.feito === x.total ? '' : `Libera na Torre da Estrela: derrote um de cada ${qual[1]} (${x.feito}/${x.total})`;
}

// ---- desenho ----
let torreArte = null;
function torreSprite() {
  return torreArte || (torreArte = igTela(36, 62, (r, trap, bola) => {
    const pedra = '#d9d3e6', luz = '#f4f0ff', sombra = '#a79fc0', telha = '#3f5bb8', telha2 = '#2e428c', ouro = '#ffd84a', vid = '#ffe27a', porta = '#7a4a2a';
    // estrela
    r(ouro, 17, 0, 2, 3); r(ouro, 13, 3, 10, 2); r(ouro, 15, 5, 6, 2); r(ouro, 14, 7, 3, 2); r(ouro, 19, 7, 3, 2); r('#fff8c4', 17, 3, 2, 3);
    r('#8b8796', 17, 9, 2, 3);
    // telhado em cone
    trap(telha, 18, 11, 24, 1, 12); for (let y = 14; y <= 23; y += 3) trap(telha2, 18, y, y, Math.round(1 + 11 * (y - 11) / 13), Math.round(1 + 11 * (y - 11) / 13)); r(ouro, 6, 24, 24, 1);
    // andar da biblioteca, com sacada
    r(pedra, 9, 25, 18, 12); r(sombra, 23, 25, 4, 12); r(luz, 9, 25, 2, 12);
    for (const x of [12, 17, 22]) { r('#3a2440', x, 28, 3, 6); r(vid, x, 29, 3, 4); r('#3a2440', x + 1, 29, 1, 4); }
    r(sombra, 6, 37, 24, 2); for (let x = 7; x < 30; x += 3) r(sombra, x, 35, 1, 2); r(luz, 6, 37, 24, 1);
    // corpo de pedra
    r(pedra, 11, 39, 14, 18); r(sombra, 22, 39, 3, 18); r(luz, 11, 39, 2, 18);
    for (const [x, y] of [[14, 41], [19, 44], [13, 48], [20, 50], [14, 54]]) r(sombra, x, y, 3, 1);
    r('#3a2440', 16, 41, 4, 4); r(vid, 17, 42, 2, 2);
    // porta e base
    r('#3a2440', 14, 49, 8, 8); r('#3a2440', 15, 48, 6, 1); r(porta, 15, 50, 6, 7); r(porta, 16, 49, 4, 1); r(ouro, 19, 53, 1, 1); r('#3a2440', 18, 49, 1, 8);
    r(sombra, 8, 57, 20, 3); r(pedra, 6, 60, 24, 1);
  }));
}
function drawTorre(y, x0, x1, y1) {
  const t = G.torre; if (!t || y !== Math.min(t.y, y1) || t.x < x0 - 3 || t.x > x1 + 3) return;
  const s = torreSprite(), px = t.x * T + 4 - (s.width >> 1), py = t.y * T + 8 - s.height;
  cx.fillStyle = 'rgba(20,10,40,.28)'; cx.fillRect(px + 4, t.y * T + 5, s.width - 6, 4);
  cx.drawImage(s, px, py);
  const q = .35 + .3 * Math.sin(frame / 12); cx.globalAlpha = q; cx.fillStyle = '#fff2a0'; cx.fillRect(px + 17, py - 3, 2, 14); cx.fillRect(px + 11, py + 3, 14, 2); cx.globalAlpha = 1;
}
let velhoArte = null;
function drawVelho(x, y, w) {
  velhoArte = velhoArte || spr(['...pp...', '..pppp..', '.pppppp.', '..ssss..', '.wesewd.', '.wwsswwd', 'ppwwwwpd', 'pppwwppd', '.ppwwpp.', '.pppppp.', '.pp..pp.'], { p: '#5a3f9c', s: '#eec19a', e: '#241626', w: '#f4f1ea', d: '#8a5a30' });
  const s = velhoArte; cx.drawImage(s, x + (w - s.width) / 2, y + 2 + (frame >> 5 & 1));
  cx.fillStyle = '#ffd84a'; cx.fillRect(x + (w >> 1) - 1, y - 2 + (frame >> 5 & 1), 2, 2);
}

// ---- enfeites vestidos (grade 16x16: o boneco ocupa as colunas 4-11 e as linhas 7-13) ----
function drawEnfeites(enf, vira, x, y, h) {
  const ox = x - 8, oy = y - h - 4;
  for (const e of Object.values(enf)) for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const c = e.r[j][i]; if (c !== '.') { cx.fillStyle = e.c[c]; cx.fillRect(ox + (vira ? 15 - i : i), oy + j, 1, 1); } }
}
function torreVestir(id, c) { if (G.semCria) return SEM_CRIA; // veste ou tira (um por lugar)
  if (net.guest) return 'Só o anfitrião por enquanto';
  const p = PL.get('eu'), u = p && byId.get(p.uid); if (!u) return 'Entre no jogo com um personagem';
  const erro = torreLiberado('enfeite'); if (erro) return erro;
  const lugar = c.enfeite.lugar, enf = { ...(p.enf || {}) }, tira = enf[lugar] && enf[lugar].id === id;
  if (tira) delete enf[lugar];
  else enf[lugar] = { id, ...criaDadosVisual(c) };
  p.enf = enf; criaVest()[u.id] = { ...(criaVest()[u.id] || {}), enf }; criaAplica(p, u);
  return tira ? `${c.nome}: guardado` : `${c.nome}: vestido`;
}

// código de teste: libera toda a criação no nível máximo
CODIGOS.CRIADOR = (p, u) => {
  if (G.semCria) return SEM_CRIA;
  p.criaTudo = 1; if (u.lvl < TORRE_NIVEL) { u.sharing = 1; for (let n = 0; n < 400 && u.lvl < TORRE_NIVEL; n++) gain(u, xpNeed(u.lvl) / 2); u.sharing = 0; u.hp = maxHp(u); }
  const t = torreDe(p); t.tut = 2; t.avisou = 1; if (!(p.ofs || (p.ofs = [])).includes('ferreiro')) p.ofs.push('ferreiro'); p.gold += 5000;
  return 'Criação toda liberada: abra o botão Criação';
};
// código GOD na Aventura: libera a criação como o CRIADOR e guarda o perfil (vale também no modo Criador)
CODIGOS.GOD = (p, u) => { perfilGuarda(['god']); return CODIGOS.CRIADOR(p, u); };
CODIGOS.TORRE = (p, u) => { if (G.semCria) return SEM_CRIA; if (!G.torre) return 'A torre ainda não apareceu'; teleport(u, G.torre.x, G.torre.y + 1); return 'Você está diante da Torre da Estrela'; };
