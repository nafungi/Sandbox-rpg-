// Sprites em texto: cada letra é um pixel, "." é transparente.
const OUT = '#231530', PEOPLE = [];
function spr(rows, pal, outline = true) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length, o = outline ? 1 : 0;
  const c = document.createElement('canvas'); c.width = w + o * 2; c.height = h + o * 2;
  const g = c.getContext('2d'), on = (x, y) => rows[y] && rows[y][x] && rows[y][x] !== '.';
  for (let y = -o; y < h + o; y++) for (let x = -o; x < w + o; x++) {
    if (on(x, y)) g.fillStyle = pal[rows[y][x]] || '#f0f';
    else if (o && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillStyle = OUT;
    else continue;
    g.fillRect(x + o, y + o, 1, 1);
  }
  return c;
}
const flip = s => { const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d'); g.translate(s.width, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); return c; };
// quatro quadros: [direita passo A, direita passo B, esquerda A, esquerda B]
function walker(body, legsA, legsB, pal) { if (PEOPLE.length < 4) PEOPLE.push([body, legsA, legsB, pal]); const a = spr([...body, legsA], pal), b = spr([...body, legsB], pal); return [a, b, flip(a), flip(b)]; }

// mestiços: corpo de um povo com pele e cabelo do outro
function mixed(k, m) { const [body, a, b, pal] = PEOPLE[k], q = PEOPLE[m][3]; return walker(body, a, b, { ...pal, s: q.s, h: k === 3 || m === 3 ? pal.h : q.h }); }
// prédios de cada era, montados por partes: nível 1 a 3 e o castelo da capital (nível 4)
const ROOF = [{ r: '#d9503f', R: '#f27a5e', w: '#e6dccb', W: '#b9ad9c', g: '#ffd23f' }, { r: '#3cc2a0', R: '#8df0d0', w: '#f3f6df', W: '#bccba4', g: '#b7f0ff' }, { r: '#7d4a8c', R: '#a56bb5', w: '#a8aec0', W: '#848aa0', g: '#ff8a2b' }, { r: '#8c5236', R: '#b5764a', w: '#a08a72', W: '#7a6552', g: '#ff4a5e' }];
// prédios de vila de cada povo: telhado, parede e enfeites mudam com a espécie
const VB_SIZE = { hospital: [15, 5, 9], smithy: [13, 5, 9], well: [11, 4, 6], barn: [15, 6, 10], castle: [28, 8, 16] }; // largura, telhado, parede
const VB_WALL = ['#e9dfcc', '#d6efe0', '#b7b3a8', '#7a5a3c'], VB_WALL_E = ['#b9ad9c', '#9cc7aa', '#7d7a70', '#4f3a26'];
function roofLine(race, W0, j, rh) {
  const t = j / rh; let s;
  if (race === 0) { const ind = Math.round((rh - 1 - j) * (W0 / 2) / rh); s = '.'.repeat(ind) + 'r'.repeat(W0 - 2 * ind) + '.'.repeat(ind); } // telhado de duas águas
  else if (race === 1) { const ind = Math.round(Math.pow(1 - t, 1.8) * (W0 / 2 - 1)); s = '.'.repeat(ind) + 'r'.repeat(Math.max(1, W0 - 2 * ind)) + '.'.repeat(ind); } // torre esguia
  else if (race === 2) s = [...'r'.repeat(W0)].map((c, i) => (i + j) % 4 === 0 ? 'R' : c).join(''); // telhado baixo e largo, listrado
  else s = [...'r'.repeat(W0)].map((c, i) => j === 0 ? (i % 2 ? '.' : 'b') : c).join(''); // ameias com chifres de osso
  return ('.'.repeat((W0 - s.length) >> 1) + s).padEnd(W0, '.');
}
function vbody(kind, race, W0, wh) {
  const fill = kind === 'well' ? 'S' : 'w', rows = Array.from({ length: wh }, () => Array(W0).fill(fill));
  if (kind !== 'well') for (const r of rows) { r[0] = 'W'; r[W0 - 1] = 'W'; }
  const put = (x, y, c) => { if (y >= 0 && y < wh && x >= 0 && x < W0) rows[y][x] = c; }, mid = W0 >> 1;
  const rect = (x, y, a, b, c) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, c); };
  if (kind === 'hospital') { put(mid, 1, 'c'); rect(mid - 1, 2, 3, 1, 'c'); put(mid, 3, 'c'); rect(2, 2, 2, 2, 'y'); rect(W0 - 4, 2, 2, 2, 'y'); rect(mid - 1, wh - 4, 3, 4, 'd'); }
  if (kind === 'smithy') { rect(2, wh - 6, 4, 3, 'k'); rect(3, wh - 3, 2, 1, 'o'); rect(7, wh - 2, 3, 1, 'k'); rect(W0 - 6, 2, 2, 2, 'y'); rect(W0 - 4, wh - 4, 3, 4, 'd'); }
  if (kind === 'well') { for (let y = 1; y < wh - 1; y++) { put(1, y, 'k'); put(W0 - 2, y, 'k'); } rect(3, wh - 2, W0 - 6, 1, 'w'); put(mid, 2, 'b'); put(mid, 3, 'b'); rect(3, 1, W0 - 6, 1, 'k'); }
  if (kind === 'barn') { for (let x = 2; x < W0 - 2; x += 3) for (let y = 0; y < wh; y++) put(x, y, 'W'); rect(mid - 2, wh - 5, 4, 5, 'd'); rect(mid - 1, 2, 2, 2, 'y'); }
  if (kind === 'castle') { for (let x = 0; x < W0; x += 2) put(x, 0, 'S'); for (let x = 2; x < W0 - 2; x += 5) rect(x, 3, 2, 2, 'y'); rect(mid - 2, wh - 5, 5, 5, 'd'); }
  return rows;
}
// torre do mago: uma por povo, nas cores das casas dele, sempre com roxo (P/q) para marcar que é do mago
function torresMago() {
  const P = '#c04dff', q = '#7b2d9e';
  return [
    // humanos: torre enxaimel, telhado vermelho pontudo, orbe e estandarte roxos
    spr(['.......PP.......', '......PPPP......', '.......kk.......', '.......rr.......', '......rRrr......', '.....rrRRrr.....', '....rrrRRrrr....', '...rrrrrrrrrr...', '..rrrrrrrrrrrr..', '..kkkkkkkkkkkk..', '...kwwwPPwwwk...', '...kwwPPPPwwk...', '...kkkkkkkkkk...', '...kwkwwwwkwk...', '...kwwkPPkwwk...', '...kwwkPPkwwk...', '...kkkkqqkkkk...', '...kwwwwwwwwk...', '...kwwkddkwwk...', '...kwwddddwwk...', '...kwwddddwwk...'], { ...CASA_PAL[0], P, q }),
    // elfos: árvore-torre esguia de copas em camadas, janelas em arco e cristal roxo
    spr(['.......P........', '......PPP.......', '......qPq.......', '.......t........', '.....ttttt......', '...tttTTtttt....', '..ttTTttttTTt...', '...TTTTTTTTT....', '......wwww......', '.....wwPPww.....', '..tt.wwPPwW.....', '.ttttwwwwwWtt...', '..TT.wwwwWtttt..', '......wwwW.TT...', '.....wwPPwW.....', '.....wwPPwW.....', '....wwwwwwWW....', '....wwwddwWW....', '...wwwddddwWW...', '...wWwddddwWW...', '..TTwwddddwwTT..'], { ...CASA_PAL[1], P, q }),
    // anões: bastião largo de blocos de pedra com ameias, fogo de forja e grandes cristais roxos
    spr(['.......PP.........', '...P..PPPq....P...', '..PPq.PPPq...PPq..', '..PPq.PPqq...PPq..', 'ss.ss.ss.ss.ss.ss.', 'ssssssssssssssssss', 'SSSSSSSSSSSSSSSSSS', '.sssSsssssSssssSs.', '.sSsssPPPPPPsssss.', '.sssssPkPPkPssSss.', '.SSSSSSSSSSSSSSSS.', '.syySsssssssSsyys.', '.syysssddddsssyys.', '.ssssSddddddSssss.', 'SSSSSddddddddSSSSS', 'sssSsddddddddsSsss', 'sSsssddddddddsssSs'], { ...CASA_PAL[2], P, q }),
    // orcs: tenda alta de couro com estacas, presas, caveira e chamas roxas
    spr(['.k......P......k.', '..k....PPP....k..', '...k...PqP...k...', '....k...k...k....', '.....k..k..k.....', 'b.....nnnnn.....b', 'bb...nnNNNnn...bb', '.bb.nnnNNNnnn.bb.', '....nnbbbbbnn....', '...nnbbbbbbbnn...', '...nNbPPbPPbNn...', '..nnNbbbkbbbNnn..', '..nnNNbkbkbNNnn..', 'P.nnnnnnnnnnnnn.P', 'PnnmnnndddnnnmnnP', 'qnnnnndddddnnnnnq', 'knnnndddddddnnnnk', 'knnnndddddddnnnnk'], { ...CASA_PAL[3], P, q })
  ];
}
function vilBuilding(kind, race) {
  const [W0, rh, wh] = VB_SIZE[kind], top = [];
  if (kind === 'castle') { const f = Array(W0).fill('.'); f[W0 >> 1] = 'k'; f[(W0 >> 1) + 1] = 'f'; f[(W0 >> 1) + 2] = 'f'; top.push(f.join('')); }
  for (let j = 0; j < rh; j++) top.push(roofLine(race, W0, j, rh));
  const body = vbody(kind, race, W0, wh).map(r => r.join(''));
  return spr([...top, ...body], { ...ROOF[race], w: VB_WALL[race], W: VB_WALL_E[race], S: '#9aa0b2', y: '#ffe27a', d: '#4a2a22', k: '#3a2a20', c: '#ff3b4e', o: '#ff7a1f', f: RACES[race].col, b: '#e8dcc0' });
}
// casa de cada povo, com formato próprio; níveis maiores juntam anexos
const CASAS = [
  // humanos: enxaimel, telhado de duas águas e chaminé
  ['...........kk...', '.......rr..kk...', '.....rrRRrrkk...', '...rrrRRrrrrr...', '.rrrrrrrrrrrrrr.', 'rrrrrrrrrrrrrrrr', '.kwwwwwkkwwwwwk.', '.kwyywkwwkwyywk.', '.kwyykwwwwkyywk.', '.kkkkkkkkkkkkkk.', '.kwwwkddddkwwwk.', '.kwwwkddddkwwwk.', '.kwwwkddddkwwwk.'],
  // elfos: casa-árvore alta, copa redonda e janelas em arco
  ['......tt......', '....tttttt....', '..ttttTTtttt..', '.tttTTttttTTt.', 'tttttttttttttt', '.TTttTTTTttTT.', '...twwwwwwt...', '....wwyywW....', '....wyyyyW....', '.t..wwwwwW..t.', '.tt.wwwwwW.tt.', '..t.wwddwW.t..', '...twddddWt...', '....wddddW....', '...TTddddTT...'],
  // anões: casa baixa escavada na rocha, porta redonda e forja
  ['............kk....', '...sssssssssskks..', '..sSsssSssssSkkss.', '.ssssSssssSsssssss', 'gggggggggggggggggg', 'GsSssSssSssSssSssG', 'sssyssddddddssyss.', 'sSyysddddddddsyySs', 'ssssddddkkddddssss', 'SssSddddddddddSssS', 'sssSddddddddddSsss'],
  // orcs: tenda de couro com estacas, presas e caveira
  ['..k.........k...', '...k.......k....', '....k.....k.....', '.....nnnnnn.....', '....nnnNNnnn....', '...nnnbbbbNnn...', '..nnnbkbbkbNnn..', '..nNNnbbbbnNNn..', '.nnnnnnbbnnnnnn.', '.nnmnnddddnnmnn.', 'bnnnnddddddnnnnb', 'bbnnnddddddnnnbb', '.bbnddddddddnbb.']];
const CASA_PAL = [{ r: '#d9503f', R: '#f27a5e', w: '#fbe9c6', k: '#6b4a2b', y: '#ffe27a', d: '#5a3222' },
  { t: '#3cc2a0', T: '#1f8f83', w: '#f3f6df', W: '#bccba4', y: '#ffe27a', d: '#5a3222' },
  { s: '#a8aec0', S: '#848aa0', g: '#7d4a8c', G: '#a56bb5', k: '#4a4f63', y: '#ffb02e', d: '#4a2f22' },
  { n: '#b5764a', N: '#8c5236', b: '#fff5d6', k: '#54301f', m: '#d6203a', d: '#2f1a1c' }];
// anões: toda casa já sai com o visual da vila mais alta (três casas juntas) e guardas na porta
let guardaAnao_ = null;
const guardaAnao = () => guardaAnao_ || (guardaAnao_ = spr(['.kkkk.', 'kKKKKk', '.wwww.', '.sSSs.', 'sSsSSs', '.s..s.', '.s..s.'], { k: '#c9a24a', K: '#ffd23f', w: '#f1d2a0', s: '#8a8598', S: '#b8b2c6' }));
function building(race, lvl) {
  if (race === 2) lvl = 3;
  const casa = spr(CASAS[race], CASA_PAL[race]); if (lvl < 2) return casa;
  const anexo = S.house[race], partes = lvl === 2 ? [anexo, casa] : lvl === 3 ? [anexo, casa, anexo] : [casa, casa, casa];
  const passo = p => p.width - 4, c = document.createElement('canvas');
  c.width = partes.reduce((a, p) => a + passo(p), 4); c.height = casa.height + 3; const g = c.getContext('2d');
  let x = 0; const pos = partes.map((p, i) => { const q = [p, x, c.height - p.height - (lvl === 4 && i === 1 ? 0 : p === casa ? 2 : 0)]; x += passo(p); return q; });
  for (const q of [...pos].sort((a, b) => a[2] + a[0].height - b[2] - b[0].height)) g.drawImage(...q);
  if (race === 2) for (const dx of [c.width / 2 - 13, c.width / 2 + 6]) g.drawImage(guardaAnao(), Math.round(dx), c.height - guardaAnao().height);
  return c;
}
const S = {};
const DRESS = [null, // cor principal, cor de detalhe, cor das botas
  ['#a5764a', '#5c3a24', '#5c3a24'], ['#b4bccd', '#6f778c', '#4a3f52'], ['#e8eef7', '#7d8aa8', '#aab4ca'], ['#6a48c8', '#ffd23f', '#6a48c8'], ['#3a3356', '#7a1f4a', '#231d38'], ['#c23b4e', '#ffd23f', '#7b2246'],
  ['#2f6b4f', '#8a6a3a', '#3a2a1e'], ['#8a3b2e', '#d9a441', '#3a2320'], ['#4f7d9c', '#cfe4f2', '#2e4152'], ['#2b2440', '#7a5ad0', '#171224'], ['#7fc9a0', '#f2ffd9', '#3f7a5c'],
  ['#e8b92e', '#c8283c', '#8a5a10'], ['#4fa8ff', '#fff0b0', '#2a4a8c'], ['#ff6a2b', '#ffe14a', '#7a2418']];
function dress(k, n) {
  const [body, legA, legB, pal] = PEOPLE[k], from = k === 1 ? 4 : 3, rows = body.map(r => [...r]); if (k === 2) rows.push([...'.cccccc.']);
  for (let y = from; y < rows.length; y++) {
    const r = rows[y], full = r.map((c, x) => c !== '.' ? x : -1).filter(x => x >= 0), L = full[0], R = full[full.length - 1], last = y === rows.length - 1;
    for (const x of full) {
      const c = r[x]; if (!(c === 'c' || c === 'g' || c === 'b' || c === 's' && k === 3 && x > L && x < R)) continue;
      r[x] = n === 2 ? ((x + y) % 2 ? 'B' : 'A') : n === 1 ? (last ? 'B' : 'A') : n === 3 ? (y === from + 1 || x === 3 && y > from ? 'B' : 'A') : n === 4 ? (x === 3 ? 'B' : 'A') : n === 5 ? (last ? 'B' : 'A') : (x === 3 || x === 4) && y === from + 1 ? 'B' : 'A';
    }
    const out = ch => { if (L > 0) r[L - 1] = ch; if (R < r.length - 1) r[R + 1] = ch; };
    if ((n === 3 || n === 6) && y === from) out(n === 6 ? 'B' : 'A'); // ombreiras
    if (n === 5 || n === 4 && last || n === 6 && y > from) out(n === 4 ? 'A' : 'B'); // capa, barra do manto, asas
  }
  const boots = s => n === 4 ? '.AAAAAA.' : s.replace(/[^.]/g, 'C'), [A, B, C] = DRESS[n] || ARMORS[n].dr;
  return walker(rows.map(r => r.join('')), boots(legA), boots(legB), { ...pal, A, B, C });
}
// acessório que a arma põe na roupa: atrás do corpo (aljava) ou na frente
function lookBack(g, u, x, y, left) { if (u.wp === 3) g.drawImage(S.quiver, x + (left ? 1 : -6), y - 11); }
function lookFront(g, u, x, y, left) {
  const w = u.wp; if (w === 2 || w === 6) g.drawImage(S.shield, x + (left ? 1 : -7), y - 5);
  else if (w === 4 || w === 7) g.drawImage(S.pad, x + (left ? 0 : -6), y - 5);
  else if (w === 1 || w === 8) g.drawImage(S.scarf, x - 3, y - 4);
  else if (w === 5 || w >= 9 && w <= 11) g.drawImage(S.sash, x - 2, y - 5);
}
function buildSprites() {
  S.unit = [
    walker(['..hhhh..', '..hhss..', '..hese..', '..cccc..', '.sccccs.', '..cbbc..'], '..p..p..', '...pp...', { h: '#7a4526', s: '#f2c08d', e: '#2a1a2e', c: '#3d7fd6', b: '#f1d36b', p: '#3a3150' }),
    walker(['..hhhh..', '..hhss..', '.shese..', '..hsss..', '..cccc..', '.scgccs.', '..cccc..'], '..p..p..', '...pp...', { h: '#f6e08a', s: '#fbdcb8', e: '#1f4a3a', c: '#2f9e6b', g: '#c9f27b', p: '#6b4a2b' }),
    walker(['..mmmm..', '.mMMmmm.', '.sesess.', '.shnhhs.', '.chhhhc.'], '.bb..bb.', '..bbbb..', { m: '#9aa3b5', M: '#f0f4fa', h: '#e06d2e', s: '#f2bf94', n: '#c98a5e', e: '#2a1a2e', c: '#7d4a8c', b: '#4a2f22' }),
    walker(['..ssss..', '.sssese.', '..stst..', '.ssccss.', 'ssccccss', 's.cccc.s'], '..p..p..', '...pp...', { s: '#7fae3f', e: '#d6203a', t: '#fff5d6', c: '#6e3a2a', p: '#3b2320' }),
    walker(['..wwwww.', '.wwWwwff', '.wwwwwfe', '..wwwww.'], '..f...f.', '...f.f..', { w: '#f7f2e6', W: '#ffffff', f: '#4b3f52', e: '#ffffff' }),
    walker(['......g.', 'g....ggg', '.gggggeg', '..ggGg..'], '..g..g..', '...gg...', { g: '#6c7286', G: '#9aa1b5', e: '#ffd23f' })
  ];
  S.unit.push(
    walker(['..wwwwwbw', '.wbbwwwww', '.wwbbwwpp', '.wwwwww..'], '..d...d..', '...d.d...', { w: '#fbf4ea', b: '#5a4038', p: '#f2a7a0', d: '#5a4038' }),
    walker(['.....rr.', 'T...wewy', 'TT..wwr.', '.wwoowww', '..wwwww.'], '...y.y..', '....y...', { w: '#fff8ea', T: '#1f8a70', o: '#d9822b', r: '#ff2a2a', e: '#1a1020', y: '#ffb81f' }),
    walker(['...b.b', '...bbb', 'wbbbbe', '.bbbbb'], '..b..b', '.b..b.', { b: '#b08d6f', w: '#ffffff', e: '#3a2430' }),
    walker(['.....h.h', '.....hhh', '.....bbe', 'wbbbbbb.', '.bwbwb..'], '.b..b...', '..bb....', { b: '#b5703a', w: '#fbe9c6', h: '#7a4a2a', e: '#2a1a2e' }),
    walker(['......b.b.', '..bbbbbbb.', '.bbbbbbbeb', 'bbbbbbbbtt', 'bbbBbbbB..', '.bBbbbBb..'], '.bb...bb..', '..bb.bb...', { b: '#6e4630', B: '#553423', t: '#c89a70', e: '#1c1018' }),
    walker(['..wwww..', '..wewe..', '..wwww..', '...gg...', '.wwwwww.', '...gg..w', '..wwww..'], '..w..w..', '...ww...', { w: '#efe8d6', e: '#7a1f3a', g: '#b3a98f' }),
    walker(['...gggg..', '..gGGggg.', '.gGgeggeg', '.gggggggg', 'gggggmmgg'], 'ggggggggg', '.ggggggg.', { g: '#58c98b', G: '#b9f5d0', e: '#1c4a3a', m: '#2c7a58' }),
    walker(['....ssss...', '...sssese..', '...ssttst..', '.sssssssss.', 'ssSccccSsss', 'ss.cccc.ssk', 'ss.cccc..kk', '...cccc..kk'], '...ss.ss..k', '....sss...k', { s: '#c98a5a', S: '#a56b42', c: '#5a4a6e', t: '#fff5d6', e: '#1c1018', k: '#7a4a2a' }),
    walker(['..h....h...', '..hh..hh...', 'w..rrrr..w.', 'ww.ryry.ww.', 'wwwrrrrwwww', 'ww.rRRr.ww.', '.w.rrrr.w..', '...rRRr....'], '...r..r....', '....rr.....', { h: '#fff5d6', r: '#c8283c', R: '#8f1b33', w: '#5c1a3e', y: '#ffe14a' }),
    walker(['.........w..........', '....w...www.........', '...www.wwwww...hh.h.', '..wwwwwwwwwwwggggg..', '.wwwWwwWwwwwgggegggo', 'g..gggggggggggg.ggoo', 'gg.gGGGGGGGgggg.....', '.gggyyyyyyggg.......', '..gggggggggg........'], '....gg...gg.........', '...gg.....gg........', { g: '#c23b4e', G: '#e0606a', w: '#7b2246', W: '#a2355a', y: '#f2c98a', h: '#fff5d6', e: '#ffe14a', o: '#ff8a2b' }));
  S.unit.push(
    walker(['..wwww..', '.wwwwww.', '.wkwwkw.', '.wwwwww.', '.wwkkww.', 'wwwwwwww', 'wwwwwwww'], 'w.ww.ww.', '.ww.ww.w', { w: '#dff6ff', k: '#3a5a78' }),
    walker(['...pppp...', '..pppppp..', '.ppprprpp.', '.pppppppp.', '..pppppp..'], 'p.p.pp.p.p', '.p.p..p.p.', { p: '#4b2f5e', r: '#ff3b4e' }),
    walker(['......k.k.', 'k....kkkk.', '.kkkkkkrk.', '..kkKkkkww'], '..k..k..', '...kk...', { k: '#2b2538', K: '#4a4260', r: '#ff3b4e', w: '#fff5e4' }),
    walker(['......g.....', 'g....ggg....', 'gg.gggggggg.', '.ggggggggkgg', 'gg.gwwwwwwr.'], '...g...g....', '..g...g.....', { g: '#5f7b94', w: '#e8f2f8', k: '#14101c', r: '#b0303c' }),
    walker(['.......tttt.', '......tttete', '......tttttr', '.....ttt....', '.tt..ttt....', 'tttt.tttt...', 't.ttttytt...'], '...ttttt....', '....ttttt...', { t: '#2f9c8a', y: '#f2e58a', e: '#ffe14a', r: '#ff4f6d' }),
    walker(['........', 'o..ooo..', 'oooooeo.', 'o..ooo..'], '........', '........', { o: '#ff9a4a', e: '#14101c' }),
    walker(['m......m', 'mm.kk.mm', 'mmmrkrmm', 'm.mkkm.m'], '...kk...', '........', { m: '#6a4a86', k: '#2b2038', r: '#ff3b4e' }),
    walker(['....ssss....', '...sseses...', '...sssssss..', 'sssSsssssSss', 'ss.ssccss.ss', 'ss.sscsss.ss', 'sS.ssssss.Ss', '...ssSsss...'], '...ss..ss...', '....sss.....', { s: '#8d8a9e', S: '#6c6980', c: '#6fe0d0', e: '#ffd23f' }));
  S.unit.push( // criaturas dos mapas novos, na ordem de K.FADA..K.JAVALI
    walker(['w......w', 'ww.pp.ww', 'wwwsswww', '.w.pp.w.', '...pp...'], '........', '...p....', { w: '#c9f4ff', p: '#ff8ad0', s: '#fbdcb8' }),
    walker(['g.....g.', 'gg.ggg.g', '.ggeger.', '..gggg..', '..bbbbk.', '.gbbbb.k'], '..g..g..', '...gg...', { g: '#8fae3f', e: '#ffe14a', r: '#ffe14a', b: '#6e3a2a', k: '#c9ced8' }),
    walker(['....kk.....', '...kkkk....', '..kkkkkk...', 'kkkkkkkkkk.', '...gege....', '...gggg..y.', '..pppppp.b.', '.ppppppppb.', '.pp.pp.pp..'], '...p..p....', '....pp.....', { k: '#4b2f5e', g: '#9fce7a', e: '#c04dff', p: '#3a2050', y: '#8dff5a', b: '#7a4a2a' }),
    walker(['...rr...', '..aaaa..', '..akak..', '..aaaa.s', 'caaaaaas', 'caaaaa.s', 'c.aaaa..'], '..a..a..', '...aa...', { r: '#c8283c', a: '#4a4f66', k: '#7fffd0', c: '#3a1a3e', s: '#9fe8d8' }),
    walker(['.y.y.y.y..', '.yyyyyyy..', '..gggggg..', '..gegegg..', '..gggggg.t', 'ttggggggtt', 'ttttcctt.t', '.ttttttt.t', '.ttttttt.t'], '..tt..tt..', '...tttt...', { y: '#d8c060', g: '#8fd0b8', e: '#ffffff', t: '#1f5a5a', c: '#ffd23f' }),
    walker(['w........w', 'ww..hh..ww', 'wwwhsshwww', '.wwwsswww.', '..w.bb.w..', '....bb....'], '...y..y...', '....yy....', { w: '#b08d6f', h: '#4a2f22', s: '#f2c08d', b: '#8a5a7a', y: '#ffb81f' }),
    walker(['.ww.....ww.', '.www...hhh.', '..www..heyy', '...wwwhhhy.', 'tbbbbbbbh..', 't.bbbbbb...'], '..y....y...', '...y..y....', { w: '#f7f2e6', h: '#fff8ea', e: '#1a1020', y: '#ffb81f', b: '#c08a3a', t: '#8a5a30' }),
    walker(['....ee..ee..', '...ekke.ekk.', '..gggggggggg', '.ggGggggGggg', 'gggggggggggg', 'ggyyyyyyyygg', '.gyrrrrrryg.'], 'gg.gg..gg.gg', '.gg.g..g.gg.', { e: '#ffe14a', k: '#14101c', g: '#4f9a3f', G: '#2f6a2a', y: '#d8e07a', r: '#b0303c' }),
    walker(['....bb.....', '...aaaa....', '...akak....', '..caaaacs..', '.cc.aa..s..', '..bbbbbbsb.', '.bbbbbbbbbb', '.b.b..b.b..'], '.b.....b...', '..b...b....', { a: '#cfe8ff', k: '#3a5a78', c: '#6a8ab0', s: '#ffffff', b: '#8aa0c0' }),
    walker(['.........k.k', 'k.......kkkk', 'kk.....kkkek', '.kkkkkkkkkkw', '..kkKKKkkk..', '..kk....kk..'], '..k......k..', '...k....k...', { k: '#4a4f60', K: '#7a8098', e: '#ffd23f', w: '#fff5e4' }),
    walker(['...rrrrrr...', '.rrwwrrrrrr.', 'rrwwrrrrwwrr', 'rrrrrwwrrrrr', '.llllllllll.', '...beebbee..', '...bbbbbb...', 'bb.bbkkbb.bb', '.bbbbbbbbbb.'], '..bb....bb..', '...bb..bb...', { r: '#c8406a', w: '#fff5e4', l: '#f2b8c0', b: '#e8dcc0', e: '#2a1a2e', k: '#8a5a30' }),
    walker(['..gg.ggg.gg.', '.ggggggggggg', 'gggtttttttgg', '.g.tettet.g.', 't..ttttttt..t', 'tt.ttkktt.tt', '.ttttttttttt', '...ttttttt..'], '..tt...tt..', '...tt.tt...', { g: '#3f9a57', t: '#7a5238', e: '#ffe14a', k: '#2a1a12' }),
    walker(['.ss.........', 's..s........', '...s........', '...ss.....c.', '....ssssss.c', 'c..ssesesscc', 'cc.ssssssss.', '.cc.s.s.s...'], '..s.s.s.s...', '.s.s.s.s....', { s: '#c9782b', e: '#14101c', c: '#e8a04a' }),
    walker(['..hwwwwh..', '.hwwwwwwh.', '..wkwwkw..', '.wwwwwwww.', 'wwwwmmwwww', 'wwwwwwwwww', 'ww.wwww.ww', '...wwww...'], '..ww..ww..', '...wwww...', { h: '#8a7a60', w: '#e8f4ff', k: '#1a3050', m: '#7a3040' }),
    walker(['..kkkkkk....', '.kkkkkkkkk..', 'kkbbbbbbbbbb.', 'bbbbbbbbbebb', 'bbbbbbbbbbbpp', 'bbbBBbbbbbww.', '.bbbbbbbbb..'], '.bb....bb...', '..bb..bb....', { k: '#3a2418', b: '#8a5a3a', B: '#6a4228', e: '#ff3b4e', p: '#c98a7a', w: '#fff5d6' }));
  S.unit.push(walker(['..kkkk....', '.kkkkkkk..', 'kkkekkkkek.', 'kkkkkkkkkkk', '.kkkkkkkkk.', '.k.k.k.k.k.'], 'k.k.k.k.k.k', '.k.k.k.k.k.', { k: '#3d4f9a', e: '#ffe14a' })); // Kraken (K.KRAKEN)
  // armaduras: cada uma é uma roupa diferente por cima do corpo de cada povo
  S.gear = [0, 1, 2, 3].map(k => ARMORS.map((A, n) => n ? dress(k, n) : S.unit[k]));
  S.quiver = spr(['w.w', 'rwr', '.kk', '.kk', '.kk'], { w: '#fff5d6', r: '#e8404f', k: '#8a5a30' });
  S.shield = spr(['aaaa', 'arra', 'arra', '.aa.'], { a: '#dfe6f0', r: '#3d7fd6' });
  S.pad = spr(['.aa.', 'aaaa'], { a: '#8a8fa3' });
  S.scarf = spr(['rrrr', '...r', '...r'], { r: '#e8404f' });
  S.sash = spr(['y...', '.y..', '..y.', '...g'], { y: '#ffd23f', g: '#7fe8ff' }, false);
  S.helm = { mail: spr(['.aaaa.', 'aaaaaa', 'a....a'], { a: '#9aa3b5' }), plate: spr(['..rr..', '.aaaa.', 'aaaaaa', 'a.aa.a'], { a: '#dfe6f0', r: '#e8404f' }), hood: spr(['..aa..', '.aaaa.', 'aaaaaa', 'aa...a'], { a: '#2e2844' }), hat: spr(['..aa..', '..aa..', '.aaaa.', 'aayyaa'], { a: '#6a48c8', y: '#ffe14a' }), dragon: spr(['w....w', 'ww..ww', '.aaaa.', 'aaaaaa'], { a: '#c23b4e', w: '#fff5d6' }) };
  const steel = { a: '#f4f7fc', b: '#a9b2c9', k: '#8a5a30', y: '#ffd23f', g: '#7fe8ff', p: '#c07bff', r: '#e8404f' };
  S.wp = [null, ['..a', '.a.', 'k..'], ['...a', '..a.', '.a..', 'yy..', 'k...'], ['kk..', 'a.k.', 'a..k', 'a.k.', 'kk..'], ['.aab', '.aka', '.k..', 'k...'], ['.g.', 'gyg', '.k.', '.k.', '.k.'], ['...g', '..g.', '.g..', 'yy..', 'k...'], ['...r', '..ra', '.ra.', 'yy..', 'k...'], ['a.a', 'a.a', 'k.k'], ['..p', '.k.', 'k..'], ['.y.', 'yyy', '.k.', '.k.', '.k.'], ['pppp', 'pyyp', 'pppp', 'aaaa']].map(r => r && spr(r, steel));
  S.wp.push(...[[['yyyy', 'yaay', 'yyyy', '.k..', '.k..'], '#ffe14a'], [['.yy.', 'a..y', 'a..y', 'a..y', '.yy.'], '#8df0d0'], [['.yyyy', 'y..k.', '...k.', '..k..', '.k...'], '#b7a0ff'], [['...yy', '..yy.', '.yy..', 'aa...', 'k....'], '#bfeaff'], [['...yy', '..yay', '.yay.', 'aa...', 'k....'], '#ff8a2b'], [['yyy', 'yay', 'yyy', '.k.', '.k.'], '#c04dff']].map(([r, y]) => spr(r, { ...steel, y })));
  S.wp.push(...[[['..a', '.ak', '.k.', 'k..', 'k..'], '#c9d0e0'], [['aaa', 'aaa', '.k.', '.k.', '.k.'], '#9aa3b5'], [['....a', '...a.', '..a..', '.a...', 'k....'], '#e8f0ff'], [['.aa', 'aak', '.k.', '.k.', '.k.'], '#b9c0cf'], [['a...', 'akk.', 'akk.', 'a...'], '#b98a52'], [['aaaa', 'aaaa', '.kk.', '.kk.', '.kk.'], '#8a93a8'], [['aaaa', 'a..k', '...k', '..k.', '.k..'], '#c9d0e0'], [['.yy.', 'yyyy', '.yy.', '.kk.', '.k..'], '#7f9cff'], [['...y', '..y.', '.y..', 'kk..', 'k...'], '#ffd86b'], [['kkk..', 'a..k.', 'a...k', 'a..k.', 'kkk..'], '#e0b070']].map(([r, y]) => spr(r, { ...steel, a: y, y })));
  S.wp.push(...[[['...a', '..ay', '.ay.', 'yy..', 'k...'], '#fff2a0'], [['.yy.', 'a..y', 'a..y', 'a..y', '.yy.'], '#9fe8ff'], [['.yy.', 'yggy', '.yy.', '.kk.', '.k..'], '#d06bff'], [['yyyy', 'yaay', 'yyyy', '.kk.', '.kk.'], '#ffb02e'], [['y.y', 'y.y', 'k.k'], '#ff5a9a'], [['..a', '.aa', '.k.', 'k..', 'k..'], '#bfeaff']].map(([r, y]) => spr(r, { ...steel, a: y, y })));
  S.wp.push(spr(['...pp', '..pkp', '.pkp.', 'pppk.', 'k.p..'], { ...steel, p: '#c04dff', k: '#1c0d2e' })); // Espada de Malakar
  S.wp[WEAPONS.findIndex(w => w.myth === 'chicote')] = spr(['.yaa.', 'a...a', '...a.', '..a..', '.k...', 'k....'], { a: '#ff6a1f', y: '#ffd23f', k: '#5a2a1a' });
  S.tavern = spr(['......rrrr......', '....rrrrrrrr....', '..rrrrrrrrrrrr..', 'rrrrrrrrrrrrrrrr', '.wwwwwwwwwwwwww.', '.wyywwkkkkwwyyw.', '.wyywwkyykwwyyw.', '.wwwwwwwwwwwwww.', '.wyywwddddwwbbw.', '.wwwwwddddwwbbw.', '.wwwwwddddwwwww.'], { r: '#7a3f2a', w: '#e6d3b0', y: '#ffd23f', k: '#5a3a20', d: '#5c3a24', b: '#8a5a30' });
  S.shop = spr(['.kkkkkkkkkkkkkk.', 'krrwwrrwwrrwwrrk', 'krrwwrrwwrrwwrrk', '.rr.ww.rr.ww.rr.', '.b............b.', '.b...yy..gg...b.', '.b..yyyy.gg.r.b.', 'bbbbbbbbbbbbbbbb', 'bBBBBByyyBBBBBBb', 'bBBBBByByBBBBBBb', 'bbbbbbbbbbbbbbbb'], { k: '#2a1b30', r: '#e8404f', w: '#fff5e4', b: '#8a5a30', B: '#b5763f', y: '#ffd23f', g: '#8fd14f' });
  S.merc = spr(['.kkkkkkkkkkkkkk.', 'krrwwrrwwrrwwrrk', 'krrwwrrwwrrwwrrk', '.rr.ww.rr.ww.rr.', '.b............b.', '.b...yy..gg...b.', '.b..yyyy.gg.r.b.', 'bbbbbbbbbbbbbbbb', 'bBBBBByyyBBBBBBb', 'bBBBBByByBBBBBBb', 'bbbbbbbbbbbbbbbb'], { k: '#2a1b30', r: '#7b3fc4', w: '#ffd23f', b: '#5a3a70', B: '#8a5aa8', y: '#6fe8d8', g: '#ff6ad5' });
  S.ore = ['#c98a6a', '#e8f0ff', '#ffd23f', '#6fe8d8'].map(c => spr(['...aa...', '.aacaaa.', 'aaaaacaa', 'acaaaaaa', 'aaaacaab', 'bbbbbbbb'], { a: '#8a8296', b: '#5a5068', c }));
  S.straw = spr(['.yyyy.', 'yyyyyy'], { y: '#f1d36b' }, false);
  S.hospital = spr(['.....rrrrr.....', '...rrrrrrrrr...', '.rrrrrrrrrrrrr.', 'rrrrrrrrrrrrrrr', '.wwwwwwrwwwwww.', '.wyywwrrrwwyyw.', '.wyywwwrwwwyyw.', '.wwwwwwwwwwwww.', '.wyywwdddwwyyw.', '.wyywwdddwwyyw.', '.wwwwwdddwwwww.'], { r: '#e8404f', w: '#f4f1ea', y: '#7fd4ff', d: '#6b4a2b' });
  S.barn = spr(['......kk......', '....kkrrkk....', '..kkrrrrrrkk..', 'kkrrrrrrrrrrkk', '.rrrrwwwwrrrr.', '.rrrrwyywrrrr.', '.rrrrrrrrrrrr.', '.rrwwwwwwwwrr.', '.rrwddwwddwrr.', '.rrwdwddwdwrr.', '.rrwddwwddwrr.'], { k: '#5c3a24', r: '#b5473a', w: '#f1d36b', y: '#8a5a30', d: '#6b4a2b' });
  S.smithy = spr(['........ss..', '........ss..', '..kkkkkkss..', 'kkkkkkkkkkkk', '.aaaaaaaaaa.', '.addaaaaoaa.', '.addaaaoyoa.', '.addaggggga.', '.addaaagaaa.'], { k: '#3a3150', s: '#8a8296', a: '#a9a2b8', d: '#4a2f22', o: '#ff7a1f', y: '#ffd23f', g: '#2a2038' });
  S.well = spr(['..rrrrrr..', 'rrrrrrrrrr', '.k......k.', '.k..bb..k.', '.ssssssss.', '.sSwwwwSs.', '.sSsSsSss.'], { r: '#8c5236', k: '#5c3a24', b: '#c98a4a', s: '#c9ced8', S: '#9aa0b2', w: '#3aa6d8' });
  S.soldier = spr(['.aaaa.', 'aaaaaa'], { a: '#aab4ca' }, false);
  S.miner = spr(['.wwww.', 'yyyyyy'], { y: '#ffb02e', w: '#fff5d6' }, false);
  S.cap = spr(['.bbbb.', 'bbbbbb'], { b: '#3d7fd6' }, false);
  S.tool = [null, spr(['.a', '.k', 'k.'], { a: '#c9a15a', k: '#6b4a2b' }, false), spr(['aa', 'ak', '.k'], { a: '#c9ced8', k: '#6b4a2b' }, false), spr(['aa', '.k', 'k.'], { a: '#9aa3b5', k: '#6b4a2b' }, false), spr(['aa', 'k.'], { a: '#c9ced8', k: '#6b4a2b' }, false)];
  S.stairs = spr(['....ssssss....', '..sSSssssSSs..', '.sSskkkkkksSs.', '.ssskkkkkkssss', 'sSskkkkkkkksSs', 'ssskkddddkksss', 'sSskddddddksSs', 'ssskssssssksss', 'sSsSSSSSSSSsSs'], { s: '#a8a2b8', S: '#7c7690', k: '#140c20', d: '#3a2e4e' });
  S.exit = spr(['.yyyyyyyyyy.', '.ywwwwwwwwy.', '.k........k.', '.kkkkkkkkkk.', '.k........k.', '.kkkkkkkkkk.', '.k........k.', '.kkkkkkkkkk.', '.k........k.'], { y: '#ffe98a', w: '#ffffff', k: '#b98246' });
  S.tomb = [spr(['.ssss.', 'sSSSSs', 'sSkkSs', 'sSSSSs', 'sSkkSs', 'sSSSSs'], { s: '#c9ced8', S: '#9aa0b2', k: '#5b5f74' }), spr(['..ss..', '.sSSs.', 'ssSSss', '..Ss..', '..Ss..', '..Ss..'], { s: '#c9ced8', S: '#9aa0b2' })];
  S.dark = [spr(['...gggg...', '..gllggg..', '.gllgggdg.', 'gglgggdggd', 'ggggggggdd', '.dggdggdd.', '..dddddd..', '....tT....', '...ttTT...'], { l: '#4a6a62', g: '#2b4744', d: '#1a2e32', t: '#3a2a34', T: '#241822' }), spr(['t...t...t.', '.t..t..t..', '..t.t.t...', '...ttt..t.', 't...tT.t..', '.tt.tTt...', '...ttT....', '....tT....', '...ttTT...'], { t: '#4a3544', T: '#2e1f2c' })];
  S.reed = spr(['.b...b.', '.b.b.b.', '.g.b.g.', '.g.g.g.', 'gg.g.g.'], { b: '#8a5a30', g: '#9ab04a' });
  S.web = spr(['w..w..w.', '.w.w.w..', '..www...', 'wwwwwww.', '..www...', '.w.w.w..', 'w..w..w.'], { w: 'rgba(240,240,255,.75)' }, false);
  S.bones = spr(['........', '.w......', '.ww..ww.', '..wwww..', '...ww...', '..w..ww.', '........'], { w: '#e6dccb' }, false);
  S.crystal = [['#7fe8ff', '#3aa6d8'], ['#d79bff', '#8f52c8']].map(([a, b]) => spr(['...a...', '..aab..', 'a.aab..', 'ab.ab.a', 'ab.ab.b', 'abbabbb'], { a, b }));
  S.mix = [0, 1, 2, 3].map(k => [0, 1, 2, 3].map(m => k === m ? null : mixed(k, m)));
  S.hat = spr(['.vv.', 'vVvv', 'vvvv'], { v: '#5b46c9', V: '#8f7df0' }, false);
  S.crown = spr(['y.y.y', 'yyyyy', 'yryby'], { y: '#ffd23f', r: '#e8402a', b: '#4fb0ff' });
  S.portal = [0, 1].map(f => spr(['...pppppp...', '..pPPmmPPp..', '.pPmm..mmPp.', 'pPm..' + (f ? 'wm' : 'mw') + '..mPp', 'pPm.wmmw.mPp', 'pPm.mwwm.mPp', 'pPm..' + (f ? 'mw' : 'wm') + '..mPp', '.pPmm..mmPp.', '..pPPmmPPp..', '...pppppp...'], { p: '#5c1a3e', P: '#c8283c', m: '#ff4a8e', w: '#ffe1f0', '.': '#2a0f1a' }));
  const leaf = { l: '#8fd14f', g: '#4fa83d', d: '#2f7a3b', t: '#7a4a2a', T: '#54301f' };
  const oak = ['...gggg...', '..gllggg..', '.gllgggdg.', '.glgggggd.', 'gglgggdggd', 'ggggggggdd', '.dggdggdd.', '..dddddd..', '....tT....', '....tT....'];
  S.oak = [spr(oak, leaf), spr(oak, { ...leaf, l: '#a9dc5a', g: '#69b848', d: '#3e8a40' }), spr(oak, { ...leaf, l: '#6cc06a', g: '#36935a', d: '#1f6a52' })];
  const pine = ['....g....', '...gld...', '...ggd...', '..glgdd..', '...ggd...', '..glggd..', '.glgggdd.', '...ggdd..', '.gglggdd.', 'ggggggddd', '....T....', '....T....'];
  const pp = { l: '#5fb58a', g: '#2f8068', d: '#1c5650', T: '#54301f' };
  S.pine = [spr(pine, pp), spr(pine, { ...pp, l: '#ffffff', g: '#3f8f80' })];
  S.palm = spr(['..gg..gg..', '.gllgglgg.', 'gg.gllg.gg', 'g..gtgg..g', '....t..g..', '....tT....', '.....t....', '.....tT...', '.....tT...'], { ...leaf, l: '#b7e05a', g: '#5cb545', t: '#b98246', T: '#8a5a30' });
  S.cactus = spr(['..gl..', 'g.gl..', 'g.gl.g', 'ggglgg', '..gl..', '..gl..'], { g: '#3f9a57', l: '#86cf6b' });
  const bush = ['..ggg...', '.glrgrg.', 'gglggggd', 'grggrgdd', '.dddddd.'];
  S.bush = [spr(bush, { ...leaf, r: '#4fa83d' }), spr(bush, { ...leaf, r: '#ff4f6d' })];
  S.rock = spr(['..lgg..', '.lggggd', 'lgggddd', 'gggdddd'], { l: '#c9cedb', g: '#949bb0', d: '#666c84' });
  S.flower = [['#ff7aa8'], ['#fff2a8'], ['#c79bff']].map(([p]) => spr(['.p...', 'pyp.p', '.p.p.', '.g..g'], { p, y: '#ffd23f', g: '#2f7a3b' }, false));
  S.farm = [
    spr(['bBbBbBbB', 'bbbbbbbb', 'BbBbBbBb', 'bbbbbbbb', 'bBbBbBbB', 'bbbbbbbb'], { b: '#7c4f30', B: '#5f3a26' }, false),
    spr(['bgbbgbbg', 'bbbbbbbb', 'gbbgbbgb', 'bbbbbbbb', 'bgbbgbbg', 'bbbbbbbb'], { b: '#7c4f30', g: '#7ccf4c' }, false),
    spr(['ybygbygy', 'gbgbgbgb', 'ygybygyb', 'gbgbgbgb', 'ybygbygy', 'gbgbgbgb'], { b: '#7c4f30', g: '#5cae3c', y: '#a5d84f' }, false),
    spr(['yYyyYyyY', 'yyoyyoyy', 'YyyYyyYy', 'oyyoyyoy', 'yYyyYyyY', 'yobyobyo'], { b: '#7c4f30', y: '#f2c53d', Y: '#ffe98a', o: '#d08f2a' }, false)];
  // lavouras de cada povo: trigo (humanos), canteiros floridos (elfos), cogumelos (anões), abóboras (orcs)
  const roca = (soil, ridge, a, b, c, ripe) => {
    const p = { s: soil, S: ridge, a, b, c };
    return [['sSsSsSsS', 'ssssssss', 'SsSsSsSs', 'ssssssss', 'sSsSsSsS', 'ssssssss'],
      ['sassassa', 'ssssssss', 'assassas', 'ssssssss', 'sassassa', 'ssssssss'],
      ['sasbsasb', 'saasaasa', 'bsasbsas', 'asaasaas', 'sasbsasb', 'saasaasa'], ripe].map(r => spr(r, p, false));
  };
  S.farms = [S.farm,
    roca('#4a5a36', '#38482c', '#46c9a0', '#7fe3c0', '#ff9ad5', ['scsssbss', 'cacsbaba', 'scassbas', 'sbsscssa', 'babcacsb', 'sbasscas']),
    roca('#6b6478', '#514b5e', '#d8cfc0', '#b06bd6', '#ff9a3a', ['sbbsssccs', 'bbbbscccc', 'saassssaa', 'sssccsbbs', 'sccccsbbb', 'ssaasssas']),
    roca('#4d3426', '#35231a', '#6f9a2e', '#c0391f', '#ff8a1f', ['sascssas', 'sccccsbs', 'cccccbbb', 'sccccsbs', 'sassasas', 'bbsascca'])];
  // enfeite ao lado do celeiro da roça
  S.rocaProp = [
    spr(['..yyy..', '.yyyyy.', '..sks..', '.ksssk.', 'rrrrrrr', 'k.rrr.k', '..rrr..', '...k...', '...k...'], { y: '#e0b040', s: '#f0c890', k: '#6b4a2b', r: '#c8483a' }),
    spr(['..lll..', '.lLLLl.', '..lll..', '...w...', '.p.w...', 'ppwwwpp', '.p.w.p.', '...w...', '..www..'], { l: '#3cc2a0', L: '#d8fff0', w: '#8a6a4a', p: '#ff9ad5' }),
    spr(['.......', '.ggg...', 'ggggg..', 'kbbbbbk', 'kBBBBBk', 'kbbbbbk', '.kbbbk.', '.o...o.'], { g: '#ffd23f', b: '#8a5a32', B: '#6b4020', k: '#4a4f63', o: '#2a2a34' }),
    spr(['.bbb.', 'bkbkb', 'bbbbb', '.b.b.', 'r.w.r', 'rrwrr', '..w..', '..w..', '.www.'], { b: '#fff0d0', k: '#2f1a1c', r: '#d6203a', w: '#6b4020' })];
  const W = { y: '#ffe27a', d: '#5a3222' };
  S.house = [
    spr(['....rrrr....', '...rrRRrr...', '..rrrrrrrr..', '.rrRRrrrRRr.', 'rrrrrrrrrrrr', '.wwwwwwwwwW.', '.wywwddwywW.', '.wywwddwywW.', '.wwwwddwwwW.'], { ...W, r: '#d9503f', R: '#f27a5e', w: '#fbe9c6', W: '#d9bd91' }),
    spr(['.....t......', '....ttT.....', '....ttT.....', '...tttTT....', '..ttttTTT...', '.tttttTTTT..', '..wwwwwwW...', '..wywddwW...', '..wywddwW...', '..wwwddwW...'], { ...W, t: '#3cc2a0', T: '#1f8f83', w: '#f3f6df', W: '#bccba4' }),
    spr(['........kk..', '..gggggggk..', '.gGggGgggGg.', 'gggggggggggg', 'sSssSssSssSs', 'ssyssddssyss', 'sSyssddSsySs', 'SsssSddssSss'], { ...W, k: '#4a4f63', g: '#7d4a8c', G: '#a56bb5', s: '#a8aec0', S: '#848aa0' }),
    spr(['.....bb.....', '....nbbn....', '....nnNn....', '...nnnNNn...', '...nmnNNn...', '..nnndnNNn..', '..nnddNNNn..', '.nnndddNNNn.', '.nnndddNNNn.'], { ...W, b: '#fff5d6', n: '#b5764a', N: '#8c5236', m: '#d6203a', d: '#2f1a1c' })];
  S.build = [0, 1, 2, 3].map(r => [S.house[r], building(r, 1), building(r, 2), building(r, 3)]); S.castle = [0, 1, 2, 3].map(r => vilBuilding('castle', r));
  S.vb = { hospital: [0, 1, 2, 3].map(r => vilBuilding('hospital', r)), smithy: [0, 1, 2, 3].map(r => vilBuilding('smithy', r)), well: [0, 1, 2, 3].map(r => vilBuilding('well', r)), barn: [0, 1, 2, 3].map(r => vilBuilding('barn', r)) };
  S.vb.torre = torresMago();
  S.square = spr(['.....b......', '....bwb.....', '...b.w.b....', '..bbbwbbb...', '.ssbbbbbbss.', 'sSbbwbbwbbSs', 'sSSbbbbbbSSs', '.sssssssss..'], { s: '#d9d2c4', S: '#a8a092', b: '#5fc4ea', w: '#e9fbff' });
  S.floor = spr(['aaaaaaab', 'aaaaaaab', 'aaacaaab', 'bbbbbbbb', 'aaabaaaa', 'aaabaaaa', 'aaabaaca', 'bbbbbbbb'], { a: '#8a8398', b: '#716a82', c: '#9d97ab' }, false);
  S.wall = spr(['llllllll', 'lLlllLll', 'aaabaaab', 'aaabaaab', 'bbbbbbbb', 'abaaabaa', 'abaaabaa', 'bbbbbbbb', 'dddbdddb', 'dddbdddb', 'bbbbbbbb', 'kkkkkkkk'], { l: '#b9b3c6', L: '#d6d1e0', a: '#77708a', b: '#4a4260', d: '#625a76', k: '#2e2640' }, false);
  S.chest = spr(['.gggggg.', 'gwwyywwg', 'gwwyywwg', 'yyyKKyyy', 'gwwKKwwg', 'gwwwwwwg'], { g: '#7a4a2a', w: '#b5763f', y: '#ffd23f', K: '#2a1a2e' });
  S.torch = ['..o.', '.oy.'].map(t => spr(['...' + t + '.', '...oyo..', '...yy...', '...kk...', '...kk...', '...kk...', '..kkkk..'], { o: '#ff8a2b', y: '#ffd23f', k: '#54301f' }, false));
  S.ruin = spr(['..k.....k...', '..kk...kk...', '.kkkk.kkkkk.', 'kKkkkkkKkkkk'], { k: '#57506a', K: '#78708c' });
  S.camp = spr(['..t..t..', 'gttTTttg', 'g.gggg.g'], { t: '#8a5a30', T: '#5a3222', g: '#a8aec0' });
  S.fire = [['...r....', '..ror...', '..royr..', '.royyor.', '.ryywyr.', '..ryyr..'], ['....r...', '...ror..', '..ryor..', '.royyor.', '.rywyyr.', '..ryyr..']].map(r => spr(r, { r: '#e8402a', o: '#ff8a2b', y: '#ffd23f', w: '#fff7d6' }, false));
  // ícones das ferramentas
  const ic = (rows, pal) => spr(rows, pal);
  S.icon = {
    look: ic(['...ww.....', '...ww.....', '...wwww...', '...wwwwww.', 'ww.wwwwww.', 'wwwwwwwww.', '.wwwwwwww.', '..wwwwwW..', '..wwwwwW..', '...wwwW...'], { w: '#fff5e4', W: '#d9bda8' }),
    rain: ic(['...www....', '.wwwwwww..', 'wwwwwwwwww', '.WWWWWWWW.', '..b..b..b.', '.b..b..b..', '..b..b..b.'], { w: '#e6f2ff', W: '#a9c4e0', b: '#4fb0ff' }),
    bolt: ic(['....yyy.', '...yyy..', '..yyy...', '.yyyyyy.', '...yyy..', '..yyy...', '..yy....', '.y......'], { y: '#ffe14a' }),
    burn: ic(['....r....', '...ror...', '..rroor..', '.rooyoor.', '.royyyor.', '.ryywyyr.', '..ryyyr..'], { r: '#e8402a', o: '#ff8a2b', y: '#ffd23f', w: '#fff' }),
    meteor: ic(['........oy', '.....ooyy.', '...rooy...', '..krroo...', '.kKkkr....', 'kKkkkk....', 'kkkkKk....', '.kkkk.....'], { r: '#e8402a', o: '#ff8a2b', y: '#ffd23f', k: '#6b4a5a', K: '#94707f' }),
    bless: ic(['....y....', '....y....', '..y.w.y..', '...www...', 'yywwwwwyy', '...www...', '..y.w.y..', '....y....', '....y....'], { y: '#ffe98a', w: '#ffffff' }),
    evolve: ic(['....y....', '...yyy...', '..yyyyy..', '.yyywyyy.', '...ywy...', '...yyy...', '.........', '...yyy...', '...yyy...'], { y: '#8fe36a', w: '#fff' }),
    peace: ic(['.....www.', '....wwewy', 'w...www..', 'ww.wwww..', '.wwwwww..', '..wwww.g.', '...ww.gg.', '..w..g...'], { w: '#fff', e: '#2a1a2e', y: '#ffb02e', g: '#5cae3c' }),
    plague: ic(['..wwwww..', '.wwwwwww.', '.wggwggw.', '.wggwggw.', '.wwwdwww.', '..wwwww..', '..w.w.w..'], { w: '#dff0b8', g: '#4f7a2a', d: '#4f7a2a' }),
    tornado: ic(['wwwwwwwww', '.WWWWWWW.', '..wwwwww.', '...WWWW..', '...www...', '..WWW....', '...ww....', '....W....'], { w: '#e6f2ff', W: '#a9b8cc' }),
    quake: ic(['.........', 'bbbb.bbbb', 'bbbk.kbbb', 'bbk..bbbb', 'bbbk..kbb', 'BBk..BBBB', 'BBBk.kBBB', 'BBBB.BBBB'], { b: '#c98a5a', B: '#8a5a3a', k: '#3a2430' }),
    volcano: ic(['...o.y...', '..y.oo.o.', '...oyo...', '...ror...', '..kroyk..', '..kkrkk..', '.kkkkrkk.', 'kkkkkkkkk'], { o: '#ff8a2b', y: '#ffd23f', r: '#e8402a', k: '#6b5a70' }),
    act: ic(['.......ww', '......wwW', '.....wwW.', 'y...wwW..', '.y.wwW...', '..ywW....', '..kyy....', '.kk..y...', 'kk.......'], { w: '#f4f7fc', W: '#a9b2c9', y: '#ffd23f', k: '#8a5a30' }),
    build: ic(['.ssssss..', 'sSSSSSSs.', '.ssssss..', '...kk....', '...kk....', '...kk....', '...kk....', '...kk....'], { s: '#c9cedb', S: '#8a90a6', k: '#b98246' }),
    gift: ic(['..yy.yy..', '...yyy...', 'rrrryrrrr', 'rrrryrrrr', '.RRRyRRR.', '.RRRyRRR.', '.RRRyRRR.'], { y: '#ffe27a', r: '#ff6f91', R: '#d9446a' }),
    recruit: ic(['..bbbbb.', '.bbbbbbb', 'kbbbwbbb', 'kbbwwwbb', 'kbbbwbbb', 'kbbbbbb.', 'k.......', 'k.......', 'k.......'], { b: '#4fb0ff', w: '#fff', k: '#b98246' }),
    heart: ic(['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'], { r: '#ff5a86', w: '#ffd0dc' }),
    ally: ic(['ss.....SS', 'sss...SSS', '.sssSSSS.', '..ssSSS..', '..SSsss..', '...SSs...'], { s: '#fbdcb8', S: '#b5703a' }),
    power: ic(['....y....', '....yy...', 'y..yyy..y', '.y.ywy.y.', '..yywyy..', '.yywwwyy.', '..yywyy..', '.y.yyy.y.'], { y: '#ffb02e', w: '#fff' }),
    bag: ic(['..kkk..', '.k...k.', 'bbbbbbb', 'bBBBBBb', 'bbbybbb', 'bbbbbbb', '.bbbbb.'], { b: '#b5763f', B: '#8a5a30', y: '#ffd23f', k: '#5a3a22' }),
    erase: ic(['.....pp..', '....pppp.', '...pppppp', '..wwpppp.', '.wwwwpp..', 'wwwwww...', '.wwww....', '..ww.....'], { p: '#ff6f91', w: '#fff5e4' })
  };
  const tile = (a, b, c) => ic(['aabaaaca', 'abaaaaaa', 'aaaacaab', 'baaaaaba', 'aacaaaaa', 'aaaabaac', 'cabaaaaa', 'aaaaacba'], { a, b, c });
  S.icon.sea = tile('#2f8fc4', '#7fd3e6', '#2577ad'); S.icon.sand = tile('#f0d79a', '#fbe9bd', '#d9b875');
  S.icon.grass = tile('#7cc653', '#a4e06d', '#5fae45'); S.icon.wood = S.oak[0]; S.icon.snow = tile('#eef6fb', '#ffffff', '#c7dcea');
  S.icon.hill = ic(['....w.....', '...www....', '...wgwd...', '..lggdd.d.', '..lgggddd.', '.lgggggddd', 'lgggggdddd'], { w: '#fff', l: '#b9bfd0', g: '#8a90a6', d: '#5f647c' });
}

// ícones dos menus, no mesmo traço do resto do jogo
const PIX = {
  feliz: ['...kkkk...', '..kyyyyk..', '.kykyykyk.', 'kykykkykyk', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kykyyyykyk', '.kykkkkyk.', '..kyyyyk..', '...kkkk...'],
  bem: ['...kkkk...', '..kyyyyk..', '.kyyyyyyk.', 'kyykyykyyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kykwwwwkyk', '.kykkkkyk.', '..kyyyyk..', '...kkkk...'],
  riso: ['...kkkk...', '..kyyyyk..', '.kyyyyyyk.', 'kyykyykyyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kykkkkkkyk', '.kyRRRRyk.', '..kyyyyk..', '...kkkk...'],
  calmo: ['...kkkk...', '..kyyyyk..', '.kyyyyyyk.', 'kyykyykyyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kykyyyykyk', '.kykkkkyk.', '..kyyyyk..', '...kkkk...'],
  bravo: ['...kkkk...', '..krrrrk..', '.kkrrrrkk.', 'krrkrrkrrk', 'krrkrrkrrk', 'krrrrrrrrk', 'krrrrrrrrk', '.krkkkkrk.', '..krrrrk..', '...kkkk...'],
  medo: ['...kkkk...', '..kyyyyk..', '.byyyyyyk.', 'kbwwyywwyk', 'kywkyykwyk', 'kyyyyyyyyk', 'kyyykkyyyk', '.kyykkyyk.', '..kyyyyk..', '...kkkk...'],
  triste: ['...kkkk...', '..kyyyyk..', '.kyyyyyyk.', 'kyykyykyyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kyykkkkyyk', '.kkyyyykk.', '..kyyyyk..', '...kkkk...'],
  doente: ['...kkkk...', '..kvvvvk..', '.kvvvvvvk.', 'kvkvkkvkvk', 'kvvkvvkvvk', 'kvvyvvyvvk', 'kvvkvkvkvk', '.kkvkvkvk.', '..kvvvvk..', '...kkkk...'],
  desconfiado: ['...kkkk...', '..kyyyyk..', '.kyyyyyyk.', 'kykkyykkyk', 'kyykyyykyk', 'kyyyyyyyyk', 'kyyyyyyyyk', '.kykkkkyk.', '..kyyyyk..', '...kkkk...'],
  suor: ['...kkkk...', '..kyyyykb.', '.kyyyyyybb', 'kyykyykybb', 'kykykkykyk', 'kyyyyyyyyk', 'kykkkkkkyk', '.kywwwwyk.', '..kyyyyk..', '...kkkk...'],
  coracao: ['..........', '.rr....rr.', 'rwrr..rrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rrrrrr..', '...rrrr...', '....rr....', '..........'],
  aperto: ['..........', 'bb......rr', 'bbyy..nnrr', 'bbyyyynnrr', 'bbyyynnnrr', '..ynynyn..', '...ynyn...', '....yn....', '..........', '..........'],
  fala: ['.wwwwwwww.', 'wwwwwwwwww', 'wwwwwwwwww', 'wwkwwkwwkw', 'wwwwwwwwww', 'wwwwwwwwww', '.wwwwwwww.', '...ww.....', '..ww......', '.w........'],
  zzz: ['.....bbbbb', '........b.', '.......b..', '......bbbb', '..........', 'bbbb......', '..b.......', '.b........', 'bbbb......', '..........'],
  cerveja: ['..wwww....', '.wwwwww...', '.wwwwwwgg.', '.yyyyyyg.g', '.ywyyyyg.g', '.ywyyyyg.g', '.ywyyyygg.', '.yyyyyy...', '.nnnnnn...', '..........'],
  nota: ['...bbbbbbb', '...bbbbbbb', '...b.....b', '...b.....b', '...b.....b', '...b.....b', '.bbb...bbb', 'bbbb..bbbb', '.bb....bb.', '..........'],
  pao: ['..........', '...nnnn...', '.nnyyyynn.', 'nyywyywyyn', 'nyyyyyyyyn', 'nnyyyyyynn', '.nnnnnnnn.', '..........', '..........', '..........'],
  aviso: ['........yy', '......yyww', '....yywwww', 'rryywwwwww', 'rryywwwwww', 'rryywwwwww', '....yywwww', '..nn..yyww', '..nn....yy', '..nn......'],
  nao: ['...rrrr...', '.rr....rr.', '.rrr....r.', 'r.rrr....r', 'r..rrr...r', 'r...rrr..r', 'r....rrr.r', '.r....rrr.', '.rr....rr.', '...rrrr...'],
  balao: ['...rrrr...', '..rwrrrr..', '.rwrrrrrr.', '.rrrrrrrr.', '.rrrrrrrr.', '..rrrrrr..', '...rrrr...', '....rr....', '....k.....', '.....k....'],
  casa: ['....rr....', '...rrrr...', '..rrrrrr..', '.rrrrrrrr.', 'rrrrrrrrrr', '.wwwwwwww.', '.wbbwwnnw.', '.wbbwwnnw.', '.wwwwwnnw.', '..........'],
  anel: ['....bb....', '...bwbb...', '....bb....', '...yyyy...', '..yy..yy..', '.yy....yy.', '.y......y.', '.yy....yy.', '..yy..yy..', '...yyyy...'],
  brilho: ['....y.....', '....y.....', '...yyy....', '.yyywyyy..', '...yyy....', '....y..y..', '....y.yyy.', '.......y..', '..y.......', '..........'],
  pessoa: ['...yyyy...', '...yyyy...', '...yyyy...', '....yy....', '..bbbbbb..', '.bbbbbbbb.', 'bbbbbbbbbb', 'bbbbbbbbbb', 'bbbbbbbbbb', '..........'],
  voltar: ['..........', '...ww.....', '..www.....', '.wwwwwwwww', 'wwwwwwwwww', '.wwwwwwwww', '..www.....', '...ww.....', '..........', '..........'],
  estrela: ['....yy....', '....yy....', '...yyyy...', 'yyyyyyyyyy', '.yyyyyyyy.', '..yyyyyy..', '..yyyyyy..', '.yyy..yyy.', '.y......y.', '..........'],
  gear: ['....gg....', '.gg.gg.gg.', '.gggggggg.', '..ggGGgg..', 'ggGG..GGgg', 'ggGG..GGgg', '..ggGGgg..', '.gggggggg.', '.gg.gg.gg.', '....gg....'],
  book: ['.rrrrrrrr.', 'rRwwwwwwr.', 'rRwkkkkwr.', 'rRwwwwwwr.', 'rRwkkkwwr.', 'rRwwwwwwr.', 'rRwkkkkwr.', 'rRwwwwwwr.', 'rrrrrrrrr.', '.RRRRRRRR.'],
  phone: ['..kkkkkk..', '..kbbbbk..', '..kbbybk..', '..kbyyyk..', '..kyyyyyk.', '..kbyyybk.', '..kbbybbk.', '..kbbbbbk.', '..kkkwkkk.', '..kkkkkkk.'],
  refresh: ['...bbbb...', '.bbbbbbb..', '.bb...bbbb', 'bb.....bb.', 'bb......b.', 'bb........', 'bb......bb', '.bb....bb.', '.bbbbbbbb.', '...bbbb...'],
  close: ['rr......rr', 'rrr....rrr', '.rrr..rrr.', '..rrrrrr..', '...rrrr...', '...rrrr...', '..rrrrrr..', '.rrr..rrr.', 'rrr....rrr', 'rr......rr'],
  signal: ['........gg', '........gg', '......yygg', '......yygg', '....yyyygg', '....yyyygg', '..rryyyygg', '..rryyyygg', 'rrrryyyygg', 'rrrryyyygg'],
  lupa: ['..wwww....', '.wbbbbw...', 'wbwbbbbw..', 'wbbbbbbw..', 'wbbbbbbw..', '.wbbbbw...', '..wwwwnn..', '......nnn.', '.......nnn', '........nn'],
  crown: ['..........', 'y...yy...y', 'yy..yy..yy', 'yyy.yy.yyy', 'yyyyyyyyyy', 'yyryyyyryy', 'yyyyybyyyy', 'yyyyyyyyyy', 'nnnnnnnnnn', '..........'],
  swords: ['ww......ww', 'www....www', '.www..www.', '..wwwwww..', '...wwww...', '...wwww...', '.ywwwwwwy.', '.yyw..wyy.', 'nnyy..yynn', 'nn......nn'],
  cartas: ['kkkkk.....', 'kbbbk.....', 'kbbbkkkkk.', 'kbbbkwwwk.', 'kbbbkwrwk.', 'kbbbkwwwk.', 'kkkkkwwwk.', '....kkkkk.', '..........', '..........']
};
const PIX_COR = { g: '#c9c2da', G: '#8f86a8', r: '#e8404f', R: '#a82a3a', w: '#fff5e4', k: '#6b5a70', b: '#4fb0ff', y: '#ffd23f', n: '#8a5a3a', v: '#8fe36a' };
const pixIcon = n => { const c = spr(PIX[n], n === 'signal' ? { ...PIX_COR, g: '#8fe36a' } : PIX_COR); c.className = 'pix'; c.setAttribute('aria-hidden', 'true'); return c; };
