// Enfeites da natureza: só desenho, calculados pela posição (valem em mundos salvos e no multiplayer).
let natArt = null;
function natSprites() {
  const copa = ['...gggg...', '..gllggg..', '.gllgggdg.', '.glgggggd.', 'gglgggdggd', 'ggggggggdd', '.dggdggdd.', '..dddddd..', '....tT....', '....tT....'];
  const gig = ['......ggggg.......', '....gglllggggg....', '...gllllggglllg...', '..glllgggggllggd..', '.gllggggdgggggdgg.', '.glggglllggggdgdd.', 'ggggglllggdggggddd', 'gllggggggddglllgdd', 'glllggdggggllggddd', 'gglgggddgglggggddd', '.ggggdddggggggddd.', '.dgggddggdggddddd.', '..ddggggddddggdd..', '...ddddddddddddd..', '.....dd.tTT.dd....', '.......ttTT.......', '.......ttTT.......', '.......tTTT.......', '......tttTTT......', '.....ttt.T.TT.....'];
  const t = { t: '#7a4a2a', T: '#54301f' };
  const cores = [['#ffc1de', '#f07ab0', '#b84a86'], ['#ffd27a', '#f08a2e', '#b8561c'], ['#fff3a0', '#efc92f', '#b08a1a'], ['#d9b8ff', '#9a68d8', '#66429c'], ['#ff9a86', '#e04438', '#96242c'], ['#b8fff0', '#3fc4b4', '#22807e']].map(([l, g, d]) => ({ l, g, d, ...t }));
  const verde = { l: '#8fd14f', g: '#4fa83d', d: '#2f7a3b', ...t };
  const viva = [
    '...........llgg...',
    '.r........lgggggd.',
    'r.r......lggglgggd',
    '.rrhhhhhhtgglgggdd',
    '..rtttTttttgggggdd',
    '.rrTTTTTTTTdggddd.',
    'r.r.........dddd..'];
  const morta = [
    '............b.....',
    '.r.......b..b...b.',
    'r.r.......b.b..b..',
    '.rrhhhhhhhhbbbbbbb',
    '..rtttTtttttb.....',
    '.rrTTTTTTTTT.b....',
    'r.r...........bb..'];
  const c = (cap, p) => spr(['.' + cap.repeat(2) + '.', cap + 'w' + cap + cap, '.ss.', '.ss.'], { ...p, w: '#ffffff', s: '#eee2c4' });
  natArt = {
    cores: cores.map(p => spr(copa, p)),
    gigantes: [verde, { ...verde, l: '#6cc06a', g: '#36935a', d: '#1f6a52' }, ...cores.slice(0, 3)].map(p => spr(gig, p)),
    caidas: [spr(viva, { ...verde, r: '#8a5a30', h: '#a8713f' }), spr(morta, { r: '#7d6e60', h: '#c2b29a', t: '#9a8a78', T: '#6e6054', b: '#8a7a68' })],
    cogus: [c('r', { r: '#e8402a' }), c('v', { v: '#c8283c' })]
  };
  return natArt;
}
function natArvore(o, i, x, y) {
  if (o !== OB.OAK && o !== OB.PINE) return null;
  const A = natArt || natSprites(), r = h2(x, y, 71);
  if (r < .008) return A.gigantes[h2(x, y, 73) * A.gigantes.length | 0];
  const q = h2(x, y, 72); // nas matas as coloridas são mais raras
  return q < (ter[i] === TER.WOODS ? .045 : .1) ? A.cores[h2(x, y, 74) * A.cores.length | 0] : null;
}
// árvores em volta: cogumelo pequeno só nasce no meio delas, nunca em campo aberto
const natMata = i => [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].filter(d => isTree(obj[i + d]) || obj[i + d] === OB.DARKTREE).length;
function natChao(i, x, y) {
  const t = ter[i]; if (t < TER.SAND || t > TER.HILL || own[i]) return;
  const A = natArt || natSprites(), r = h2(x, y, 81), k = h2(x, y, 82), mata = t === TER.WOODS;
  const cai = mata ? .022 : t === TER.GRASS ? .004 : t === TER.SNOW || t === TER.DRY ? .002 : 0;
  if (r < cai) { const s = A.caidas[t === TER.DRY || k < .45 ? 1 : 0]; cx.drawImage(s, x * T + 4 - (s.width >> 1), y * T + 8 - s.height); return; }
  const n = natMata(i), bosque = mata ? n >= 2 : t === TER.GRASS && n >= 3; // fora das matas há poucos; nunca na neve nem na areia
  if (bosque ? r < (mata ? .28 : .105) : (mata || t === TER.GRASS || t === TER.DRY || t === TER.HILL) && r >= cai && r < cai + .019) {
    for (let n = 0; n < 1 + (k * 3 | 0); n++) cx.drawImage(A.cogus[h2(x, y, 83) * A.cogus.length | 0], x * T + (h2(x, y, 84 + n) * 4 | 0) - 2 + n * 3, y * T + (h2(x, y, 88 + n) * 4 | 0));
  } else if (r > .94) {
    for (let n = 0; n < 2 + (k * 3 | 0); n++) { const px = x * T + (h2(x, y, 90 + n) * 7 | 0), py = y * T + (h2(x, y, 95 + n) * 7 | 0); cx.fillStyle = '#666c84'; cx.fillRect(px, py + 1, 2, 1); cx.fillStyle = n & 1 ? '#c9cedb' : '#949bb0'; cx.fillRect(px, py, 2, 1); }
  }
}
