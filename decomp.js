// Decomposição: corpo, ossos, adubo (flores, capim, cogumelo), troncos que apodrecem e carniceiros.
// G.restos = [{x, y, k, m, t, c, tr}]: a fase sai da idade (G.t - t + c), sem mexer a cada tick.
const DEC_CORPO = 1200, DEC_OSSO = 3800, DEC_FIM = 8600, DEC_MAX = 700, DEC_TRONCO = 9600;
const decIdade = r => G.t - r.t + (r.c || 0);
const decEspera = r => r.tr ? 3600 : DEC_OSSO;
const decTemCorvo = r => !r.tr && (r.t + (r.x * 10 | 0)) % 3 === 0;
function decNovo(r) { const l = G.restos || (G.restos = []); l.push(r); if (l.length > DEC_MAX) l.splice(Math.max(0, l.findIndex(q => decIdade(q) >= decEspera(q))), 1); } // cheio: some o adubo antes de um esqueleto
// pela rede vai cada resto como lista curta
const decPacote = () => (G.restos || []).map(r => [r.x, r.y, r.k, r.m, r.t, r.c || 0, r.tr || 0]);
const decAbre = l => (l || []).map(([x, y, k, m, t, c, tr]) => ({ x, y, k, m, t, c, tr }));
function deixaResto(u) {
  if (u.coveiro) G.coveiroT = G.t + 1200;
  const x = Math.round(u.x * 10) / 10, y = Math.round(u.y * 10) / 10;
  if (u.k < 4 && !u.pl && !u.coveiro && !u.evil && ter[at(x, y)] === TER.GRAVE && decAssombra(u)) return; // morreu no cemitério: vira fantasma
  if (u.evil) return decNovo({ x, y, k: u.k, m: -1, t: G.t, tr: 2 }); // o Rei do Mal vira escuridão
  // jogador tem o próprio corpo (G.corpos); fantasmas e espectros não deixam nada; caça de morador é levada
  if (u.pl || u.totem || u.ttl || u.sumido || u.k === K.GHOST || u.k === K.CAVFANTASMA || kind(u.k).water) return;
  const i = at(u.x, u.y); if (ter[i] <= TER.SHOAL) return;
  decNovo({ x, y, k: u.k, m: u.k < 4 ? (u.mix >= 0 ? u.mix : -1) : u.mini || u.boss ? -2 : -1, t: G.t });
}
function decAssombra(u) {
  if (units.filter(w => w.alma && w.hp > 0).length >= 15) return false; // teto para o cemitério não lotar o mapa
  const s = spawn(K.GHOST, u.x | 0, u.y | 0, { alma: 1, n: `Fantasma de ${u.n}` }); s.hp = maxHp(s); puff(s.x, s.y - .6, '#cfe8ff', 10, 1); return true;
}
function decompTick() {
  if (G.t % 20) return;
  covNasce();
  if (!G.restos || !G.restos.length) return;
  G.restos = G.restos.filter(r => decIdade(r) < (r.tr === 2 ? 2400 : DEC_FIM));
  const lobos = units.filter(u => (u.k === K.WOLF || u.k === K.BLACKWOLF) && u.hp > 0 && !u.foe && !u.mal && !u.pl && !u.ally && !u.reg);
  for (const r of G.restos) {
    if (r.tr || decIdade(r) >= DEC_CORPO) continue;
    if (decTemCorvo(r) && decIdade(r) > 150) r.c = (r.c || 0) + 12; // os corvos bicam
    let w = null, d = 11, n = -1;
    lobos.forEach((l, j) => { const q = dist(l.x, l.y, r.x, r.y); if (q < d) { d = q; w = l; n = j; } });
    if (!w) continue;
    lobos.splice(n, 1);
    if (d < 1.5) { w.hun = 0; w.path = null; w.act = 'carnica'; w.w = 18; r.c = (r.c || 0) + 120; puff(r.x, r.y - .2, '#8f2b3a', 3, .4); }
    else if (w.act !== 'carnica' || !w.path) go(w, find(at(w.x, w.y), w.k, j => dist(X(j) + .5, Y(j) + .5, r.x, r.y) < 1.2, 400), 'carnica');
  }
}

// ---------- lenhador e árvores caídas ----------
const decCiclo = (x, y) => ((G.t + (G.apod || 0)) / DEC_TRONCO + h2(x, y, 61)) % 1;
const decColhida = i => G.colhidas && G.colhidas[i] !== undefined && G.t - G.colhidas[i] < DEC_TRONCO;
// há um tronco do cenário nesta casa? (mesma conta do desenho, em natureza.js)
function decTemCaida(i) {
  const t = ter[i]; if (i >= W * SH || obj[i] || own[i] || t < TER.SAND || t > TER.HILL || decColhida(i)) return false;
  const x = X(i), y = Y(i), cai = t === TER.WOODS ? .022 : t === TER.GRASS ? .004 : t === TER.SNOW || t === TER.DRY ? .002 : 0;
  return h2(x, y, 81) < cai && decCiclo(x, y) < .85;
}
// de dia o lenhador busca o tronco caído mais perto antes de cortar árvore em pé
function catarTronco(u, i) {
  if (darkness() >= .4) return false;
  const soltos = new Set((G.restos || []).filter(r => r.tr === 1 && decIdade(r) > 30 && decIdade(r) < decEspera(r)).map(r => at(r.x, r.y)));
  return go(u, find(i, u.k, j => !fire[j] && (soltos.has(j) || decTemCaida(j)), 1100), 'catar', 28);
}
function pegaTronco(u, i) {
  const n = (G.restos || []).findIndex(r => r.tr === 1 && at(r.x, r.y) === i && decIdade(r) < decEspera(r));
  if (n >= 0) G.restos.splice(n, 1);
  else if (decTemCaida(i)) { const c = G.colhidas || (G.colhidas = {}); for (const k in c) if (G.t - c[k] >= DEC_TRONCO) delete c[k]; c[i] = G.t; }
  else return; // outro chegou primeiro
  u.carry = 1; u.cn = 3; puff(u.x, u.y - .3, '#b98246', 6, .8);
}

// ---------- o coveiro ----------
const COV_NOME = 'Tião, o coveiro';
const COV_FALAS = ['Mais um para a terra…', 'Descanse em paz, amigo.', 'Os fantasmas? Jogo cartas com eles.', 'Cova rasa dá retorno. Literalmente.', 'Essa pá já viu de tudo.'];
const COV_PIADAS = [
  'Meu trabalho vai muito bem: estou sempre por cima. Os clientes é que ficam por baixo.',
  'Por que o esqueleto não foi à festa? Porque não tinha corpo para ir com ele.',
  'Nunca um cliente meu reclamou. Nenhum voltou para isso.',
  'O fantasma não mente bem: dá para ver através dele.',
  'Perguntaram se meu serviço é fundo. Sete palmos, garantido.',
  'O que o zumbi vegetariano come? Grãos… de cérebro de couve-flor.',
  'Os fantasmas do cemitério não me atacam. Devem saber quem arruma a casa deles.',
  'Aqui ninguém fura fila. Todo mundo espera deitado.'
];
let covPiada = 0;
const covFala = () => COV_PIADAS[covPiada % COV_PIADAS.length];
const covOutra = () => { covPiada++; };
const covEu = () => { const u = byId.get(G.coveiroId); return u && u.hp > 0 ? u : null; };
function covChao(x, y) {
  x |= 0; y |= 0;
  for (let r = 0; r < 12; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inside(x + a, y + b) && walk(at(x + a, y + b), 0)) return [x + a, y + b];
  return null;
}
function covNasce() {
  if (covEu() || G.t < (G.coveiroT || 0) || !vils.size) return;
  const v = vils.values().next().value, p = covChao(v.x + 2, v.y + 2); if (!p) return;
  const u = spawn(0, p[0], p[1], { coveiro: 1, n: COV_NOME, age: 40, mix: -1, sk: 0 }); u.hp = maxHp(u); G.coveiroId = u.id;
}
const covCorpo = (r, v) => !r.tr && decIdade(r) > 100 && decIdade(r) < DEC_CORPO && dist(r.x, r.y, v.x, v.y) < 14;
function covThink(u, i) {
  u.hun = u.sick = 0;
  if (rnd() < .06) bubble_(u, pick(COV_FALAS), 200);
  let alvo = null, vila = null, d = 1e9;
  for (const r of G.restos || []) for (const v of vils.values()) if (covCorpo(r, v)) { const q = dist(u.x, u.y, r.x, r.y); if (q < d) { d = q; alvo = r; vila = v; } break; }
  if (!alvo) return wander(u, 4);
  if (d < 1.6) { G.restos.splice(G.restos.indexOf(alvo), 1); puff(alvo.x, alvo.y - .2, '#8a5a30', 8, .8); u.act = 'cova'; u.w = 30; u.path = null; return; }
  if (d > 30) { const p = covChao(vila.x, vila.y); if (p) { puff(u.x, u.y - .5, '#8a8296', 8, 1); u.x = p[0] + .5; u.y = p[1] + .5; u.path = null; puff(u.x, u.y - .5, '#8a8296', 8, 1); return; } }
  if (!go(u, find(i, 0, j => dist(X(j) + .5, Y(j) + .5, alvo.x, alvo.y) < 1.4, 2500), 'cova')) wander(u, 6);
}
let covArt = null;
function drawCoveiro(u) {
  const f = (covArt || covSprite())[u.moving ? (G.t >> 2) % 2 : 0], x = Math.round(u.x * T), y = Math.round(u.y * T);
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 4, y, 9, 2); cx.drawImage(f, x - (f.width >> 1), y - f.height + 1); if (typeof nomeFixo === 'function') nomeFixo('Coveiro', x, y - f.height);
}
function covSprite() {
  const p = { k: '#1d1826', h: '#4a3f55', s: '#d9b08c', e: '#241626', b: '#c9c4cf', c: '#4f5a4a', d: '#353f33', p: '#3a3150', m: '#aeb6c6', w: '#8a5a30' };
  const topo = ['..kkkk....', '.kkkkkk..m', 'kkkkkkkkmm', '..sese..mm', '..bbbb...w', '.cbbbbc..w', 'ccccccccsw', 'sdccccd..w', '.dccccd..w'];
  return covArt = [spr([...topo, '..p..p...w'], p), spr([...topo, '...pp....w'], p)];
}

// ---------- desenho ----------
const DEC_ESQ = new Map();
// esqueleto tirado do próprio boneco: cabeça inteira, corpo em costelas, contorno escuro
function decEsqueleto(f) {
  let c = DEC_ESQ.get(f); if (c) return c;
  c = document.createElement('canvas'); const w = c.width = f.width, h = c.height = f.height, g = c.getContext('2d'); g.drawImage(f, 0, 0);
  const im = g.getImageData(0, 0, w, h), p = im.data, a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && p[(y * w + x) * 4 + 3] > 128;
  const borda = []; let topo = h, fim = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a(x, y)) { topo = Math.min(topo, y); fim = Math.max(fim, y); borda[y * w + x] = !a(x - 1, y) || !a(x + 1, y) || !a(x, y - 1) || !a(x, y + 1); }
  // caveira com dois olhos, costelas, bacia e duas pernas
  const alt = fim - topo + 1, pesc = topo + Math.round(alt * .45), bacia = topo + Math.round(alt * .72), meio = w >> 1, olho = topo + Math.round(alt * .22);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x, o = q * 4; if (p[o + 3] <= 128) { p[o + 3] = 0; continue; }
    const espinha = x === meio || x === meio - 1, rib = (y - pesc) % 2 === 1;
    if (y > bacia && x !== meio - 2 && x !== meio + 1 && y !== fim || y >= pesc && y < bacia && rib && !espinha) { p[o + 3] = 0; continue; }
    let cor = borda[q] && y < pesc ? [120, 108, 100] : [232, 226, 206];
    if ((y === olho || y === olho + 1) && (x === meio - 2 || x === meio + 1)) cor = [40, 30, 52];
    p.set(cor, o); p[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); DEC_ESQ.set(f, c); return c;
}
// o que sobra do Rei do Mal: uma poça de escuridão fumegante que se desfaz
function decTrevas(x, y, a) {
  const r = Math.min(14, 4 + a / 10), some = a > 1800 ? (2400 - a) / 600 : 1;
  cx.save(); cx.globalAlpha = .75 * some; cx.fillStyle = '#120a1e'; cx.beginPath(); cx.ellipse(x, y, r, r * .45, 0, 0, 6.29); cx.fill();
  for (let n = 0; n < 14; n++) { const f = (frame / 60 + n * .137) % 1; cx.globalAlpha = (1 - f) * some; cx.fillStyle = n % 3 ? '#1d0f30' : '#7a2fb8'; const s = n % 4 ? 2 : 3; cx.fillRect(x + Math.round(Math.sin(n * 2.4 + f * 4) * r * .8), y - Math.round(f * 20), s, s); }
  cx.restore();
}
let decArt = null;
function decSprites() {
  return decArt = {
    corvo: [spr(['..kk..', 'ykkk..', '.kkkkk', '..yy..'], { k: '#2b2638', y: '#d9a441' }), spr(['......', '..kk..', 'ykkkkk', '.kyy..'], { k: '#2b2638', y: '#d9a441' })],
    flora: [
      spr(['..r..', '.rwr.', '..s..'], { r: '#e8402a', w: '#ffffff', s: '#eee2c4' }),
      spr(['g...g', 'lg.gl', '.lgl.'], { g: '#4fa83d', l: '#8fd14f' }),
      spr(['.p...y.', 'pyp.ywy', '.g...g.', '.g.g.g.'], { p: '#ff8fc7', y: '#ffe25a', w: '#ffffff', g: '#3f9438' })
    ],
    broto: spr(['.ll.', 'lggl', '.gg.', '.tt.'], { l: '#8fd14f', g: '#4fa83d', t: '#7a4a2a' })
  };
}
const DEC_FASES = new Map();
// tronco: 0 fresco, 1 escuro, 2 com musgo
function decTronco(s, fase) {
  if (!fase) return s;
  let l = DEC_FASES.get(s); if (!l) DEC_FASES.set(s, l = []);
  if (l[fase]) return l[fase];
  const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d');
  g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(25,14,30,.45)'; g.fillRect(0, 0, c.width, c.height);
  if (fase === 2) for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const q = h2(x, y, 5); if (q < (y < c.height / 2 + 2 ? .34 : .14)) { g.fillStyle = q < .09 ? '#8fd14f' : '#4c8a35'; g.fillRect(x, y, 1, 1); } }
  return l[fase] = c;
}
// troncos caídos do cenário: ciclo calculado pela posição e pelo tempo, sem salvar nada
function decCaida(s, x, y) {
  if (decColhida(y * W + x)) return;
  const f = decCiclo(x, y);
  const b = f < .85 ? decTronco(s, f < .45 ? 0 : f < .65 ? 1 : 2) : (decArt || decSprites()).broto;
  cx.drawImage(b, x * T + 4 - (b.width >> 1), y * T + 8 - b.height);
}
function drawResto(r) {
  const A = decArt || decSprites(), a = decIdade(r), x = Math.round(r.x * T), y = Math.round(r.y * T);
  const poe = (s, dy = 0) => cx.drawImage(s, x - (s.width >> 1), y + 2 - s.height + dy);
  if (r.tr === 2) return decTrevas(x, y, a);
  if (a >= decEspera(r)) { // adubo
    const i = at(r.x, r.y), t = ter[i]; if (obj[i] || t < TER.DRY || t > TER.HILL && t < TER.GRAVE) return;
    return poe(A.flora[(r.t + (r.y * 10 | 0)) % 3]);
  }
  if (r.tr) { if (a > 30) { const s = (natArt || natSprites()).caidas[0]; poe(decTronco(s, a < 900 ? 0 : a < 2400 ? 1 : 2), 1); } return; }
  const f = (r.m >= 0 && S.mix[r.k] && S.mix[r.k][r.m] || S.unit[r.k])[0], g = r.m === -2 ? 1.5 : 1;
  if (a >= DEC_CORPO) {
    // deitado visto de cima, cabeça para o norte, sobre uma mancha de terra
    const e = decEsqueleto(f), w = e.width * g, h = e.height * g; cx.globalAlpha = a > DEC_OSSO - 400 ? .65 : 1;
    cx.fillStyle = 'rgba(60,35,25,.35)'; cx.fillRect(x - (w >> 1), y + 3 - h * .7, w, h * .7); cx.drawImage(e, x - (w >> 1), y + 3 - h, w, h); cx.globalAlpha = 1; return;
  }
  cx.fillStyle = 'rgba(30,20,60,.3)'; cx.fillRect(x - 6, y, 12, 2);
  cx.save(); cx.translate(x, y - (f.width >> 1) + 2); cx.scale(g, g); cx.rotate(-Math.PI / 2); cx.globalAlpha = a < 600 ? .9 : .65; cx.drawImage(f, -(f.width >> 1), -(f.height >> 1)); cx.restore();
  if (a > 500) { cx.fillStyle = '#1f1a2b'; for (let n = 0; n < 3; n++) cx.fillRect(x + Math.round(Math.sin(frame / 7 + n * 2) * 5), y - 6 + Math.round(Math.cos(frame / 5 + n * 3) * 3), 1, 1); }
  if (decTemCorvo(r) && a > 150) { const b = (frame >> 3) + (r.t & 7); poe(A.corvo[b % 4 ? 0 : 1], -2); }
}
