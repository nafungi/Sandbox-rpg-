// Decomposição: corpo, ossos, adubo (flores, capim, cogumelo), troncos que apodrecem e carniceiros.
// G.restos = [{x, y, k, m, t, c, tr}]: a fase sai da idade (G.t - t + c), sem mexer a cada tick.
const DEC_CORPO = 800, DEC_OSSO = 3400, DEC_FIM = 8200, DEC_MAX = 700, DEC_TRONCO = 9600;
const decIdade = r => G.t - r.t + (r.c || 0);
const decEspera = r => r.tr === 5 || r.tr === 7 ? 1200 : r.tr === 4 ? 300 : r.tr === 3 ? 500 : r.tr ? 3600 : DEC_OSSO;
const decTemCorvo = r => !r.tr && (r.t + (r.x * 10 | 0)) % 3 === 0;
function decNovo(r) { const l = G.restos || (G.restos = []); l.push(r); if (l.length > DEC_MAX) l.splice(Math.max(0, l.findIndex(q => decIdade(q) >= decEspera(q))), 1); } // cheio: some o adubo antes de um esqueleto
// pela rede vai cada resto como lista curta
const decPacote = () => (G.restos || []).map(r => [r.x, r.y, r.k, r.m, r.t, r.c || 0, r.tr || 0]);
const decAbre = l => (l || []).map(([x, y, k, m, t, c, tr]) => ({ x, y, k, m, t, c, tr }));
function deixaResto(u) {
  if (u.coveiro) { if (!Array.isArray(G.coveiroT)) G.coveiroT = []; G.coveiroT[u.k] = G.t + 1200; }
  const x = Math.round(u.x * 10) / 10, y = Math.round(u.y * 10) / 10;
  if (u.k < 4 && !u.pl && !u.coveiro && !u.evil && ter[at(x, y)] === TER.GRAVE && decAssombra(u)) return; // morreu no cemitério: vira fantasma
  if (u.evil) return decNovo({ x, y, k: u.k, m: -1, t: G.t, tr: 2 }); // o Rei do Mal vira escuridão
  // jogador tem o próprio corpo (G.corpos); fantasmas e espectros não deixam nada; caça de morador é levada
  if (u.pl || u.totem || u.ttl || u.sumido || u.k === K.GHOST || u.k === K.CAVFANTASMA || kind(u.k).water) return;
  const i = at(u.x, u.y); if (ter[i] <= TER.SHOAL) return;
  if (u.k > 3 && !u.boss && rnd() >= .5) return; // só metade dos mobs deixa resto (senão a tela lota em batalhas grandes)
  if (u.k === K.SLIME) return decNovo({ x, y, k: u.k, m: u.mini || u.boss ? -2 : -1, t: G.t, tr: 4 }); // slime só vira gosma
  decNovo({ x, y, k: u.k, m: u.k < 4 ? (u.mix >= 0 ? u.mix : -1) : u.mini || u.boss ? -2 : -1, t: G.t });
  if (!u.almas && y < SH) almasJunta(x, y);
}

// ---------- o Rei das Almas: muitos mortos no mesmo lugar ----------
const ALMAS_MIN = 8, ALMAS_RAIO = 6, ALMAS_VIDA = 260;
function almasJunta(x, y) {
  if (G.t < (G.almasT || 0) || units.some(w => w.almas && w.hp > 0)) return;
  const perto = G.restos.filter(r => !r.tr && decIdade(r) < DEC_OSSO && dist(r.x, r.y, x, y) <= ALMAS_RAIO);
  if (perto.length < ALMAS_MIN || rnd() >= .1 + .05 * (perto.length - ALMAS_MIN)) return; // 10%, mais 5% por morto a mais
  const u = spawn(K.SKEL, x | 0, y | 0, { almas: 1, boss: 1, remonta: 2, n: 'Rei das Almas', home: [x | 0, y | 0] });
  u.pow = 3; u.hp = maxHp(u); byId.set(u.id, u); G.almasT = G.t + 6000;
  G.restos = G.restos.filter(r => !perto.includes(r)); // os ossos viram o corpo dele
  for (const r of perto) puff(r.x, r.y - .3, '#e6dccb', 6, 1);
  event('Os ossos se juntam: o Rei das Almas se ergueu!', '#9ff0d8'); G.shake = 14;
}
// derrubado, ele desmorona e se remonta (duas vezes)
function almasRemonta(u) {
  if (u.hp > 0 || !(u.remonta > 0)) return;
  u.remonta--; u.hp = maxHp(u) * .5; u.frozen = u.shield = G.t + 60; u.zona = null;
  puff(u.x, u.y - .5, '#e6dccb', 16, 1.5); say('O Rei das Almas desmorona... e os ossos voltam a se mexer!', '#9ff0d8');
}
const ehAlmas = u => u.almas || u.k === K.SKEL && u.ar === 255; // 255: aviso que vai pela rede
let almasArt = null;
function almasSprites() {
  const c = { b: '#cbc2a8', s: '#a1977f', d: '#2b2233', w: '#e6dfc8', g: '#6dffd0' };
  return almasArt = {
    cabeca: spr(['....w.w.w....', '....wwwww....', '...bbbbbbb...', '..bbbbbbbbb..', '..bddbbbddb..', '..bdgbbbgdb..', '..bbbbdbbbb..', '....sssss....'], c),
    queixo: spr(['bwbwbwb', '.sssss.'], c),
    tronco: spr(['bb.bsb.bb', 'bbbbsbbbb', '.bbbsbbb.', '..b.s.b..', '.bbbsbbb.', '..b.s.b..', '...bsb...', '.bbbbbbb.', '..bb.bb..'], c),
    braco: spr(['bbb', 'bb.', 'bs.', 'bs.', 'bb.', '.bs', '.bs', 'www', 'w.w'], c),
    perna: spr(['bb.', 'bs.', 'bs.', 'bbb', '.bs', '.bs', 'bbbb'], c)
  };
}
// esqueleto em partes: pernas e braços balançam ao andar, o queixo bate e o braço da frente golpeia ao atacar
function drawAlmas(u) {
  const x = Math.round(u.x * T), y = Math.round(u.y * T), A = almasArt || almasSprites();
  cx.fillStyle = 'rgba(30,20,60,.3)'; cx.fillRect(x - 10, y, 21, 3);
  if (u.frozen > G.t) { const e = decOssada(K.OGRE, 0); cx.drawImage(e, x - e.width, y - e.height + 2, e.width * 2, e.height * 2); return; } // desmontado no chão
  const anda = u.moving, golpe = u.hit && G.t - u.hit < 5, f = (frame + u.id * 7) / 7, p = anda ? Math.sin(f) : 0;
  const sobe = anda ? Math.round(Math.abs(Math.cos(f)) * 2) : Math.round((Math.sin(frame / 22) + 1) / 2);
  const h = 48, lado = u.dir === 2 ? -1 : 1;
  cx.save(); cx.translate(x, y + 2); cx.scale(lado * 2, 2); // desenhado olhando para a direita
  const peca = (img, px, py, ang, ox) => { cx.save(); cx.translate(px, py); cx.rotate(ang); cx.drawImage(img, -ox, 0); cx.restore(); };
  for (const n of [-1, 1]) peca(A.perna, n * 2, -7 - Math.max(0, n * Math.cos(f)) * (anda ? 2 : 0), -n * p * .55, 1); // passada
  cx.translate(anda ? Math.round(p) : 0, -sobe);
  peca(A.braco, -4, -15, .25 + p * .6, 1);
  cx.drawImage(A.tronco, -4, -15);
  cx.drawImage(A.cabeca, -6, -22 - (anda && Math.abs(p) > .7 ? 1 : 0));
  cx.drawImage(A.queixo, -3, -15 + (golpe || Math.sin(frame / 9) > .6 ? 1 : 0));
  peca(A.braco, 4, -15, golpe ? -2.2 + (G.t - u.hit) * .4 : -.25 - p * .6, 1);
  cx.restore();
  for (let n = 0; n < 6; n++) { const q = (frame / 60 + n / 6) % 1; cx.globalAlpha = 1 - q; cx.fillStyle = '#9ff0d8'; cx.fillRect(Math.round(x + Math.sin(n * 2.4 + frame / 25) * 16), Math.round(y - q * h), 1, 2); } cx.globalAlpha = 1;
  const v = Math.max(0, Math.min(1, u.hp / maxHp(u)));
  cx.fillStyle = OUT; cx.fillRect(x - 13, y - h - 3, 26, 4); cx.fillStyle = '#e8404f'; cx.fillRect(x - 12, y - h - 2, Math.round(24 * v), 2);
  cx.font = '5px sans-serif'; cx.textAlign = 'center'; cx.fillStyle = OUT; cx.fillText('Rei das Almas', x + 1, y - h - 5); cx.fillStyle = '#9ff0d8'; cx.fillText('Rei das Almas', x, y - h - 6);
}
function decAssombra(u) {
  if (units.filter(w => w.alma && w.hp > 0).length >= 15) return false; // teto para o cemitério não lotar o mapa
  const s = spawn(K.GHOST, u.x | 0, u.y | 0, { alma: 1, n: `Fantasma de ${u.n}` }); s.hp = maxHp(s); puff(s.x, s.y - .6, '#cfe8ff', 10, 1); return true;
}
function decompTick() {
  if (G.t % 20) return;
  covNasce();
  if (!G.restos || !G.restos.length) return;
  for (const r of G.restos) if (r.tr === 5 && decIdade(r) >= 1200) covBrota(r);
  G.restos = G.restos.filter(r => decIdade(r) < ([0, DEC_FIM, 2400, 4200, 300, 1200, 4800, 1200][r.tr || 0] || DEC_FIM));
  const lobos = units.filter(u => (u.k === K.WOLF || u.k === K.BLACKWOLF) && u.hp > 0 && !u.foe && !u.mal && !u.pl && !u.ally && !u.reg);
  for (const r of G.restos) {
    if (r.tr || decIdade(r) >= DEC_CORPO) continue;
    if (decTemCorvo(r) && decIdade(r) > 100) r.c = (r.c || 0) + 12; // os corvos bicam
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
// um coveiro por povo, cada um com o próprio jeito de cuidar dos mortos
const COV_NOMES = ['Tião, o coveiro', 'Faelar, o semeador', 'Durim, o pedreiro dos mortos', 'Grok, o queimador'];
const COV_RESTO = [3, 5, 6, 7]; // covinha, muda, pedras, pira
const COV_FALAS = [
  ['Mais um para a terra…', 'Descanse em paz, amigo.', 'Os fantasmas? Jogo cartas com eles.', 'Cova rasa dá retorno. Literalmente.', 'Essa pá já viu de tudo.'],
  ['Volte para a floresta.', 'De uma vida nasce outra.', 'Cresça forte, pequenina.'],
  ['Pedra sobre pedra.', 'Que a montanha o guarde.', 'Isso aqui brilha ou é impressão?'],
  ['Fogo limpa.', 'Vai como guerreiro!', 'Nada de mosca no meu turno.']
];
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
const COV_PIADAS_POVO = [COV_PIADAS,
  ['Meu trabalho dá frutos. Alguns, literalmente.', 'Plantei um bardo. Nasceu um salgueiro que não para de se lamentar.', 'Tenho paciência: meus clientes viram sombra daqui a cem anos.'],
  ['Cavei um túmulo e achei ouro. Melhor cliente que já tive.', 'Lápide de anão é pesada. Ninguém volta para reclamar.', 'Meu avô dizia: enterre fundo. Depois cavou demais e achou o avô dele.'],
  ['Pira boa é pira alta. O resto é churrasco.', 'Ninguém reclama do calor duas vezes.', 'Luto orc dura pouco. A fogueira dura mais.']
];
let covPiada = 0;
let covPerto = 0; // povo do coveiro com quem o herói está falando
const covFala = () => COV_PIADAS_POVO[covPerto][covPiada % COV_PIADAS_POVO[covPerto].length];
const covOutra = () => { covPiada++; };
const covEu = k => { const u = byId.get((G.coveiros || [])[k]); return u && u.hp > 0 ? u : null; };
const covTodos = () => [0, 1, 2, 3].map(covEu).filter(Boolean);
const covDaVila = (k, v) => v.r === k || k === 0 && v.r > 3; // Tião também cuida das cidades livres
function covChao(x, y, k = 0) {
  x |= 0; y |= 0;
  for (let r = 0; r < 12; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inside(x + a, y + b) && walk(at(x + a, y + b), k)) return [x + a, y + b];
  return null;
}
function covNasce() {
  const l = G.coveiros || (G.coveiros = []), espera = Array.isArray(G.coveiroT) ? G.coveiroT : (G.coveiroT = []);
  if (G.coveiroId) { l[0] = G.coveiroId; G.coveiroId = 0; } // mundo salvo com um coveiro só
  for (let k = 0; k < 4; k++) {
    if (covEu(k) || G.t < (espera[k] || 0)) continue;
    const v = [...vils.values()].find(v => covDaVila(k, v)); if (!v) continue;
    const p = covChao(v.x + 2, v.y + 2, k); if (!p) continue;
    const u = spawn(k, p[0], p[1], { coveiro: 1, n: COV_NOMES[k], age: 40, mix: -1, sk: 0 }); if (k === 3) u.lvl = 8; u.hp = maxHp(u); l[k] = u.id; byId.set(u.id, u);
  }
}
const covCorpo = (r, v) => !r.tr && decIdade(r) > 100 && decIdade(r) < DEC_CORPO + 600 && dist(r.x, r.y, v.x, v.y) < 14;
// quando apanha, o coveiro quase sempre foge; de vez em quando revida
function covReage(u) {
  if (!(u.apanhou > G.t) || u.reagiuT > G.t) return;
  const f = (u.raiva && G.t < u.raiva[1] && byId.get(u.raiva[0])) || near(u, 6, w => w.foe === u.id || hostile(w, u)); if (!f || f.hp <= 0) return;
  u.raiva = [f.id, G.t + 200];
  u.reagiuT = G.t + 160; u.path = null; u.act = '';
  if (rnd() < (u.k === 3 ? .8 : .25)) { u.brigando = G.t + 160; u.flee = 0; u.foe = f.id; u.hunt = 60; bubble_(u, ['Vai levar uma pazada!', 'Não toque nas minhas mudas!', 'Prove a minha picareta!', 'Grok gosta de briga!'][u.k], 160); }
  else { u.brigando = 0; u.foe = 0; u.flee = 70; u.fx = Math.max(1, Math.min(W - 2, u.x + (u.x - f.x) * 6)); u.fy = Math.max(1, u.y + (u.y - f.y) * 6); bubble_(u, pick(['Socorro!', 'Eu só enterro!', 'Ainda não é a minha vez!']), 160); }
}
function covThink(u, i) {
  u.hun = u.sick = 0;
  if (rnd() < .06) bubble_(u, pick(COV_FALAS[u.k]), 200);
  let alvo = null, vila = null, d = 1e9;
  for (const r of G.restos || []) for (const v of vils.values()) if (covDaVila(u.k, v) && covCorpo(r, v)) { const q = dist(u.x, u.y, r.x, r.y); if (q < d) { d = q; alvo = r; vila = v; } break; }
  if (!alvo) return wander(u, 4);
  if (d < 1.6) return covEnterra(u, alvo, vila);
  if (d > 30) { const p = covChao(vila.x, vila.y, u.k); if (p) { puff(u.x, u.y - .5, '#8a8296', 8, 1); u.x = p[0] + .5; u.y = p[1] + .5; u.path = null; puff(u.x, u.y - .5, '#8a8296', 8, 1); return; } }
  if (!go(u, find(i, u.k, j => dist(X(j) + .5, Y(j) + .5, alvo.x, alvo.y) < 1.4, 2500), 'cova')) wander(u, 6);
}
function covEnterra(u, r, v) {
  G.restos.splice(G.restos.indexOf(r), 1); decNovo({ x: r.x, y: r.y, k: u.k, m: -1, t: G.t, tr: COV_RESTO[u.k] });
  puff(r.x, r.y - .2, ['#8a5a30', '#8fd14f', '#9aa3b5', '#ff8a2a'][u.k], 8, .8); u.act = 'cova'; u.w = 30; u.path = null;
  if (u.k === 2 && rnd() < .2) { v.stone += 6; bubble_(u, 'Olha só, minério!', 160); }
}
// a muda do elfo vira árvore de verdade
function covBrota(r) {
  const i = at(r.x, r.y); if (!obj[i] && (ter[i] === TER.GRASS || ter[i] === TER.WOODS)) { obj[i] = OB.OAK; od[i] = rnd() * 250 | 0; }
}
const COV_ART = [];
function drawCoveiro(u) {
  const f = (COV_ART[u.k] || covSprite(u.k))[u.moving ? (G.t >> 2) % 2 : 0], x = Math.round(u.x * T), y = Math.round(u.y * T);
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 4, y, 9, 2); cx.drawImage(f, x - (f.width >> 1), y - f.height + 1); if (typeof nomeFixo === 'function') nomeFixo('Coveiro', x, y - f.height);
}
function covSprite(k) {
  const p = { k: '#1d1826', s: '#d9b08c', e: '#241626', b: '#c9c4cf', c: '#4f5a4a', d: '#353f33', p: '#3a3150', m: '#aeb6c6', w: '#8a5a30' };
  const artes = [
    [p, ['..kkkk....', '.kkkkkk..m', 'kkkkkkkkmm', '..sese..mm', '..bbbb...w', '.cbbbbc..w', 'ccccccccsw', 'sdccccd..w', '.dccccd..w'], '..p..p...w', '...pp....w'],
    [{ ...p, k: '#2f6b3f', s: '#f2cf9f', b: '#e8e2b0', c: '#4fa86a', d: '#2f7a4b', l: '#8fd14f', p: '#5a4630' }, ['...kk.....', '..kkkk..l.', '.kbbbbk.ll', 'sbseseb..w', '.bssssb..w', '..cccc...w', '.ccddccsww', '.sccccs..w', '..cddc...w', '..cccc...w'], '..p..p...w', '...pp....w'],
    [{ ...p, k: '#7a7f8e', c: '#7a4a2f', d: '#53311f', b: '#d8892f' }, ['..kkkk....', '.kkkkkk.mm', 'kkmkkkk.wm', '.sesses.w.', 'sbbbbbbsw.', 'cbbbbbbcw.', 'ccbbbbccs.', 'dccbbccd..'], '.pp..pp...', '..pppp....'],
    [{ ...p, k: '#2a1f1f', s: '#7ba84a', c: '#8a2f2a', d: '#5a1f22', t: '#f0ead0', f: '#ff8a2a', y: '#ffe25a' }, ['...kk....y', '..kkkk..yf', '.ssssss.ff', '.sesses..w', 'sstsstss.w', '.scsscs..w', 'ssccccsssw', 'ssccccss.w', '.sddddcs.w', '..cccc...w'], '.pp..pp..w', '..pppp...w']
  ];
  const [pal, topo, a, b] = artes[k];
  return COV_ART[k] = [spr([...topo, a], pal), spr([...topo, b], pal)];
}
// muda do elfo, monte de pedras do anão e pira do orc
let decMudas = null;
function decMuda(a, x, y) {
  const p = { l: '#c4f27a', g: '#57b84a', d: '#2f7a3b', t: '#7a4a2a' };
  const l = decMudas || (decMudas = [
    spr(['ll.ll', '.lgl.', '..t..', '..t..'], p),
    spr(['..ll...', 'll.gl..', '.ggtgll', '...tgg.', '...t...', '...t...'], p),
    spr(['...llg...', '..llgggd.', '.llgggggd', '.lgggggdd', '..ggggdd.', '....tt...', '....tt...'], p)
  ]);
  const s = l[a < 400 ? 0 : a < 800 ? 1 : 2];
  const C = decTumulos || decArtes();
  cx.drawImage(C.anel, x - (C.anel.width >> 1), y + 4 - C.anel.height);
  cx.drawImage(s, x - (s.width >> 1), y + 2 - s.height);
  for (let n = 0; n < 3; n++) { const f = (frame / 70 + n / 3) % 1; cx.fillStyle = n & 1 ? '#fff7d6' : '#c4f27a'; cx.fillRect(x + Math.round(Math.sin(n * 2.1 + f * 3) * 6), y - Math.round(f * 12), 1, 1); }
}
function decPedras(x, y) {
  const C = decTumulos || decArtes(), s = C.pedras;
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 7, y + 2, 15, 2);
  cx.drawImage(s, x - (s.width >> 1), y + 4 - s.height);
}
let decLenha = null, decCinzas = null;
function decPira(a, x, y) {
  if (a < 240) {
    // lenha cruzada com a mesma chama dos outros fogos do jogo
    const l = decLenha || (decLenha = spr(['.TTt......tTT.', '.tTTTt..tTTTt.', '...tTTTTTTt...', '.tTTTt..tTTTt.', 'gTTt.gggg.tTTg'], { t: '#8a5a30', T: '#5a3222', g: '#a8aec0' }));
    cx.drawImage(l, x - (l.width >> 1), y + 3 - l.height);
    const fogo = (dx, dy, g, f) => { const s = S.fire[((frame >> 3) + f) % 2]; cx.drawImage(s, x + dx - (s.width * g >> 1), y + dy - s.height * g, s.width * g, s.height * g); };
    if (a < 180) { fogo(-4, 0, 1, 1); fogo(4, 0, 1, 0); fogo(0, 0, 2, 0); } else fogo(0, 0, 1, 0);
    for (let n = 0; n < 3; n++) { const f = (frame / 40 + n / 3) % 1; cx.fillStyle = f < .5 ? '#ffd23f' : '#ff8a2b'; cx.fillRect(x + Math.round(Math.sin(n * 2.4 + f * 5) * 4), y - 10 - Math.round(f * 9), 1, 1); }
    return;
  }
  const cinza = decCinzas || (decCinzas = spr(['......cC......', '...ccCCCccc...', '.TcCCcccCCccT.', 'gTTccccccccTTg', '..g.cccccc.g..'], { c: '#77707c', C: '#aaa3b0', T: '#2a2024', g: '#8b90a0' }));
  cx.save(); cx.globalAlpha = a > 900 ? Math.max(0, (1200 - a) / 300) : 1;
  cx.drawImage(cinza, x - (cinza.width >> 1), y + 4 - cinza.height);
  if (a < 700) { // brasas e um fio de fumaça
    for (let n = 0; n < 4; n++) if (((frame >> 4) + n) % 3) { cx.fillStyle = n & 1 ? '#ff8a2b' : '#e8402a'; cx.fillRect(x - 4 + n * 3, y + (n & 1), 1, 1); }
    for (let n = 0; n < 3; n++) { const f = (frame / 90 + n / 3) % 1; cx.globalAlpha = .5 * (1 - f); cx.fillStyle = '#c9c4cf'; cx.fillRect(x + Math.round(Math.sin(f * 6 + n) * 2), y - 3 - Math.round(f * 12), 2, 2); }
  }
  cx.restore();
}

// ---------- desenho ----------
// ossadas espalhadas no chão: peças soltas e tortas (caveira, costelas curvas, ossos compridos), sem contorno
const OSSO = {
  cranio: ['.bbb.', 'bbbbb', 'bdbdb', '.bbb.', '.s.s.'],
  elfo: ['.bb.', 'bbbb', 'dbdb', 'bbbb', '.bb.', '.ss.'],
  anao: ['.bbbb.', 'bbbbbb', 'bddbdd', 'bbbbbb', '.s.s.s'],
  orc: ['.bbbb.', 'bbbbbb', 'bdbbdb', 'wbbbbw', 'wsssww'],
  chifres: ['w.....w', 'wbbbbbw', '.bbbbb.', '.bdbdb.', '..bbb..', '..s.s..'],
  fera: ['bb......', 'bbbbb...', 'bbdbbbbb', '.bbbsbbs', '..s.s.s.'],
  galhada: ['w.w.....', '.ww.....', 'bbwbb...', 'bbdbbbbb', '.bbbsbbs', '..s.s...'],
  dragao: ['ww..........', '.wbbbb......', '.bbbbbbbbbb.', 'bbbdbbbbbbdb', '.bbbbwswswsw', '..sssss.....'],
  bico: ['.bb..', 'bdbss', '.b...'],
  costelas: ['.bb.bb.bb', 'b..b..b..', 'b..b..b..', '.b..b..s.'],
  costelinha: ['.b.b', 'b.b.', '.s.s'],
  deita: ['bb......', 'bsss....', '....sssb', '......bb'],
  sobe: ['......bb', '....sssb', 'bsss....', 'bb......'],
  reto: ['b.....b', 'sssssss', 'b.....b'],
  asa: ['b.........', '.s.bbbbbb.', '..s......b', '.b.s......', 'b...s.....'],
  patas: ['s...s', '.s.s.', 'bb.bb', '.s.s.', 's...s'],
  gosma: ['...gggg....', '.gggggggg..', 'gggggggdggg', '.ggggggggg.', '...gggg....'],
  pedra: ['.bb.', 'bbbs', '.ss.']
};
// [peça, x, y]
const OSSADAS = {
  gente: [['reto', 9, 0], ['cranio', 0, 1], ['costelas', 5, 3], ['deita', 9, 6], ['sobe', 11, 3], ['reto', 2, 7]],
  elfo: [['reto', 10, 0], ['elfo', 0, 1], ['costelas', 5, 3], ['deita', 11, 5], ['sobe', 13, 2], ['reto', 2, 7]],
  anao: [['reto', 8, 0], ['anao', 0, 1], ['costelas', 6, 2], ['sobe', 9, 4], ['reto', 1, 7]],
  orc: [['reto', 10, 0], ['orc', 0, 1], ['costelas', 6, 3], ['deita', 10, 6], ['sobe', 13, 3], ['reto', 1, 7]],
  fera: [['fera', 0, 0], ['costelas', 7, 2], ['deita', 3, 5], ['sobe', 11, 5], ['costelinha', 16, 1]],
  veado: [['galhada', 0, 0], ['costelas', 8, 3], ['deita', 3, 6], ['sobe', 12, 6]],
  miudo: [['bico', 0, 1], ['costelinha', 4, 1], ['reto', 3, 3]],
  grande: [['reto', 14, 0], ['anao', 0, 2], ['costelas', 7, 3], ['costelas', 13, 5], ['deita', 16, 9], ['sobe', 18, 4], ['reto', 2, 10], ['deita', 7, 8]],
  chifres: [['chifres', 0, 1], ['asa', 8, 0], ['costelas', 7, 5], ['deita', 14, 7], ['sobe', 15, 3], ['reto', 2, 8]],
  dragao: [['asa', 10, 0], ['asa', 21, 1], ['dragao', 0, 4], ['costelas', 11, 6], ['costelas', 19, 7], ['reto', 26, 10], ['deita', 6, 11], ['sobe', 22, 11]],
  bicho: [['patas', 0, 0], ['patas', 6, 2], ['costelinha', 4, 6]],
  poca: [['gosma', 0, 0], ['bico', 3, 1], ['costelinha', 6, 2]],
  pedras: [['pedra', 4, 0], ['pedra', 0, 3], ['pedra', 8, 2], ['pedra', 4, 4], ['pedra', 11, 5]]
};
const OSSO_COR = { b: '#cbc2a8', s: '#a1977f', d: '#3b3040', w: '#e6dfc8', g: '#5f8a45' };
const DEC_OSSADAS = new Map();
function decTipo(k) {
  if (k < 4) return ['gente', 'elfo', 'anao', 'orc'][k];
  if (k === K.SKEL || k === K.GOBLIN) return 'gente';
  if (k === K.DRAGON || k === K.GRIFO || k === K.HARPIA) return 'dragao';
  if (k === K.SPIDER || k === K.ESCORPIAO) return 'bicho';
  if (k === K.SLIME) return 'poca';
  if (k === K.GOLEM) return 'pedras';
  if (k === K.DEMON) return 'chifres';
  if (k === K.OGRE || k === K.YETI || k === K.ENTE || k === K.COGUMELO) return 'grande';
  if (k === K.HEN || k === K.HARE || k === K.BAT || k === K.FADA || k === K.SAPO) return 'miudo';
  if (k === K.DEER) return 'veado';
  return kind(k).g === 'monstro' && ![K.LOBOG, K.BLACKWOLF, K.JAVALI].includes(k) ? 'gente' : 'fera';
}
function decOssada(k, vira) {
  const t = decTipo(k), id = k + ':' + vira; let c = DEC_OSSADAS.get(id); if (c) return c;
  const l = OSSADAS[t]; c = document.createElement('canvas');
  c.width = Math.max(...l.map(([p, x]) => x + OSSO[p][0].length)); c.height = Math.max(...l.map(([p, , y]) => y + OSSO[p].length));
  // cada povo tem o próprio tom de osso
  const cor = k === 1 ? { ...OSSO_COR, b: '#d5d8d2', s: '#a7ada6' } : k === 2 ? { ...OSSO_COR, b: '#cdb98e', s: '#a08c66' } : k === 3 ? { ...OSSO_COR, b: '#b9bd98', s: '#8c9072' } : k === K.GOLEM ? { b: '#8b90a0', s: '#666c80' } : OSSO_COR;
  const g = c.getContext('2d');
  for (const [p, px, py] of l) OSSO[p].forEach((r, y) => [...r].forEach((ch, x) => { if (cor[ch]) { g.fillStyle = cor[ch]; g.fillRect(vira ? c.width - 1 - px - x : px + x, py + y, 1, 1); } }));
  DEC_OSSADAS.set(id, c); return c;
}
// o que sobra do slime: uma gosma que se espalha e some em 15 segundos
function decGosma(x, y, a, g) {
  const e = Math.min(1, .6 + a / 100) * g;
  cx.save(); cx.globalAlpha = a > 180 ? Math.max(0, (300 - a) / 120) * .85 : .85;
  // em pixel arte: cada mancha é desenhada com blocos de 2x2 px alinhados na grade
  const P = 2, snap = v => Math.round(v / P) * P;
  const poca = (dx, dy, rx, ry, c) => {
    const cxp = x + dx * e, cyp = y + dy * e, RX = rx * e, RY = ry * e;
    cx.fillStyle = c;
    if (RX < P || RY < P) return cx.fillRect(snap(cxp), snap(cyp), P, P);
    for (let py = cyp - RY; py <= cyp + RY; py += P) for (let px = cxp - RX; px <= cxp + RX; px += P) {
      const ux = (px + P / 2 - cxp) / RX, uy = (py + P / 2 - cyp) / RY;
      if (ux * ux + uy * uy <= 1) cx.fillRect(snap(px), snap(py), P, P);
    }
  };
  poca(0, 0, 7, 3, '#3f9a68'); poca(5, 1, 2.5, 1.5, '#3f9a68'); poca(-6, -1, 2, 1, '#3f9a68'); poca(-1, -.5, 5, 2, '#62c88a'); poca(-2, -1, 1.5, .8, '#c4f2d4');
  cx.restore();
}
// covinha do coveiro: buraco, montinho de terra e depois flores ou cogumelos por cima
let decTumulos = null;
function decArtes() {
  const t = { t: '#7a5134', T: '#5a3a28', l: '#a8784a', L: '#c49862', k: '#241812', g: '#a8aec0', v: '#4fa83d', V: '#8fd14f' };
  const p = { a: '#aab0bf', A: '#d4d9e4', b: '#7c8192', B: '#5c6072', y: '#ffd23f' };
  return decTumulos = {
    // buraco aberto com a terra tirada ao lado
    buraco: spr(['...llll.........', '.tTkkkkTt...L...', 'tTkkkkkkTt.lLl..', 'tTkkkkkkTtlllll.', '.tTTTTTTt.ttttTt', '...tttt....TTT..'], t),
    monte: spr(['......LL......', '....LLllLl....', '..Lllltllllt..', '.llltlllTlltt.', 'glttTtlttttTtg', '..TTTTTTTTTT..'], t),
    canteiro: spr(['..vtttttv..', '.tlltlltlt.', 'gTTTTTTTTTg'], t),
    anel: spr(['...g.ttttt.g...', '.v.ttlllllt.v..', 'gVttlllllllttVg', '..gtTTTTTTTtg..', '....g.ttt.g....'], t),
    pedras: spr(['......AA......', '.....AaaB.....', '.....aabB.....', '...AAaBbAAa...', '..AaaabBAaab..', '..aabbbBaybb..', '.AAaBBAAaBbAa.', 'AaaabBaaabBaab', '.bbbBB.bbbBBb.'], p)
  };
}
function decCova(r, a, x, y, A) {
  const C = decTumulos || decArtes();
  const poe = (s, dy = 0) => cx.drawImage(s, x - (s.width >> 1), y + 4 - s.height + dy);
  if (a < 700) {
    cx.save(); if (a > 500) cx.globalAlpha = (700 - a) / 200;
    poe(a < 80 ? C.buraco : C.monte);
    cx.restore();
  }
  if (a < 500 || obj[at(r.x, r.y)]) return;
  const s = A.flora[r.t % 2 ? 0 : 2];
  poe(C.canteiro);
  for (const [dx, dy] of a < 900 ? [[0, -1]] : [[-4, -1], [4, -1], [0, 1]]) cx.drawImage(s, x + dx - (s.width >> 1), y + dy + 2 - s.height);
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
  if (r.tr === 3) return decCova(r, a, x, y, A);
  if (r.tr === 4) return decGosma(x, y, a, r.m === -2 ? 1.6 : 1);
  if (r.tr === 5) return decMuda(a, x, y);
  if (r.tr === 6) return decPedras(x, y);
  if (r.tr === 7) return decPira(a, x, y);
  if (a >= decEspera(r)) { // adubo
    const i = at(r.x, r.y), t = ter[i]; if (obj[i] || t < TER.DRY || t > TER.HILL && t < TER.GRAVE) return;
    return poe(A.flora[(r.t + (r.y * 10 | 0)) % 3]);
  }
  if (r.tr) { if (a > 32) { const s = (natArt || natSprites()).caidas[0]; cx.save(); cx.translate(x, 0); cx.scale(r.m === -3 ? -1 : 1, 1); cx.translate(5 - x, 0); poe(decTronco(s, a < 900 ? 0 : a < 2400 ? 1 : 2), 1); cx.restore(); } return; }
  const f = (r.m >= 0 && S.mix[r.k] && S.mix[r.k][r.m] || S.unit[r.k])[0], g = r.m === -2 ? 1.5 : 1;
  if (a >= DEC_CORPO) {
    const e = decOssada(r.k, (r.t + (r.x * 10 | 0)) & 1), w = e.width * g, h = e.height * g; cx.globalAlpha = a > DEC_OSSO - 400 ? .55 : 1;
    cx.fillStyle = 'rgba(45,28,30,.16)'; cx.beginPath(); cx.ellipse(x, y + 1, w * .5, h * .42, 0, 0, 6.29); cx.fill(); cx.drawImage(e, x - (w >> 1), y - (h >> 1), w, h); cx.globalAlpha = 1; return;
  }
  cx.fillStyle = 'rgba(30,20,60,.3)'; cx.fillRect(x - 6, y, 12, 2);
  cx.save(); cx.translate(x, y - (f.width >> 1) + 2); cx.scale(g, g); cx.rotate(-Math.PI / 2); cx.globalAlpha = a < 400 ? .9 : .65; cx.drawImage(f, -(f.width >> 1), -(f.height >> 1)); cx.restore();
  // entre os animais, só metade junta moscas
  if (a > 330 && (r.k < 4 || isMon(r.k) || h2(r.x * 10 | 0, r.t, 9) < .5)) { cx.fillStyle = '#1f1a2b'; for (let n = 0; n < 3; n++) cx.fillRect(x + Math.round(Math.sin(frame / 7 + n * 2) * 5), y - 6 + Math.round(Math.cos(frame / 5 + n * 3) * 3), 1, 1); }
  if (decTemCorvo(r) && a > 100) { const b = (frame >> 3) + (r.t & 7); poe(A.corvo[b % 4 ? 0 : 1], -2); }
}
