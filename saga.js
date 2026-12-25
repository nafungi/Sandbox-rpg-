// Saga "O Coração de Brasa": tema de fantasia original, com mapa desenhado e capítulos
const SAGA = {
  king: 'Vharzul, o Olho Insone', castle: [291, 44],
  // [nome, povo, x, y]
  towns: [['Vale Manso', 0, 42, 48], ['Duramar', 2, 80, 64], ['Lúmea', 1, 132, 36], ['Rhodan', 0, 176, 80], ['Cidade Alva', 0, 216, 64], ['Gorvath', 3, 262, 30], ['Uzgash', 3, 280, 84]],
  chapters: [ // [texto, x, y, raio]
    ['Cap. 1: busque o Coração de Brasa no Vale Manso (oeste)', 42, 48, 5],
    ['Cap. 2: atravesse o passo das Minas de Duramar (a leste)', 96, 58, 5],
    ['Cap. 3: leve o Coração ao conselho dos elfos em Lúmea', 132, 36, 7],
    ['Cap. 4: chame os cavaleiros de Rhodan (sudeste)', 176, 80, 7],
    ['Cap. 5: defenda a Cidade Alva do cerco (a leste)', 216, 64, 8],
    ['Cap. 6: cruze o Portão Negro e lance o Coração no Monte Brasal', 268, 62, 3]
  ]
};
function paintSaga() {
  const s = hashStr(G.seed), jit = (x, y, k) => (noise(x / 7, y / 7, s + k) - .5) * 9;
  const near_ = (x, y, cx_, cy_, rx, ry) => ((x - cx_) / rx) ** 2 + ((y - cy_) / ry) ** 2;
  for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = x + jit(x, y, 1), b = y + jit(x, y, 2); let t = TER.GRASS;
    if (a < 16 || b < 5 || b > SH - 6 || a > W - 5 || near_(a, b, 120, 112, 45, 24) < 1) t = a < 8 || b < 2 || b > SH - 3 ? TER.SEA : TER.SHOAL;
    else if (near_(a, b, 132, 36, 30, 22) < 1) t = TER.WOODS;
    else if (near_(a, b, 176, 82, 34, 20) < 1) t = noise(x / 11, y / 11, s) > .55 ? TER.DRY : TER.GRASS;
    else if (near_(a, b, 185, 28, 24, 14) < 1) t = TER.SWAMP;
    else if (b < 18) t = TER.SNOW;
    else if (noise(x / 13, y / 13, s + 5) > .64) t = TER.WOODS;
    // Cordilheira Cinzenta, com o passo das minas
    const ridge = Math.abs(a - 96 - Math.sin(y / 17) * 4);
    if (t > TER.SHOAL && ridge < 6 && Math.abs(y - 58) > 3 && b < 92) t = ridge < 2.5 ? TER.PEAK : TER.HILL;
    // Rio de Prata, com dois vaus
    if (t > TER.SHOAL && Math.abs(x - 201 - Math.sin(y / 9) * 3) < 2 && Math.abs(y - 68) > 3 && Math.abs(y - 30) > 3) t = TER.SHOAL;
    // Morhun, a terra sombria cercada por montanhas, com o Portão Negro a oeste
    if (a > 240 && b > 16 && b < 98 && t > TER.SHOAL) {
      const wall = a < 248 || b < 23 || b > 91;
      t = wall && !(a < 248 && Math.abs(y - 56) < 5) ? (a < 244 || b < 19 || b > 95 ? TER.HILL : TER.PEAK) : TER.DARK;
    }
    const m = near_(x, y, 268, 62, 9, 8); // Monte Brasal
    if (m < 1) t = m > .3 && !(x < 268 && Math.abs(y - 62) < 3) ? (m > .65 ? TER.HILL : TER.PEAK) : TER.DARK;
    ter[i] = t; obj[i] = od[i] = 0;
    if (t === TER.DARK) { const r = noise(x * 3.7, y * 3.1, s); obj[i] = m < 1 ? 0 : r > .8 ? OB.DARKTREE : r < .14 ? OB.BONES : 0; }
    else growWild(i, h2(x, y, s + 7), h2(x, y, s + 8), noise(x / 5, y / 5, s + 700));
  }
  obj[at(268, 62)] = OB.CRYSTAL;
  G.name = 'Terras do Coração';
}
function sagaPopulate() {
  SAGA.towns.forEach(([n, r, x, y], k) => {
    for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const i = at(x + a, y + b); if (r !== 3) ter[i] = r === 1 ? (Math.abs(a) < 3 && Math.abs(b) < 3 ? TER.GRASS : TER.WOODS) : TER.GRASS; if (Math.abs(a) < 3 && Math.abs(b) < 3) obj[i] = 0; }
    const v = band(r, at(x, y), r === 3 ? 7 : 9); v.n = n; if (!k) G.saga.home = v.id;
  });
  G.home = { 0: 1, 1: 1, 2: 1, 3: 1, wild: 1 }; for (let k = 4; k < 11; k++) for (let g = 0; g < (k === 4 ? 4 : 2); g++) herd(k, isPred(k) ? 2 : 4);
}
// hordas de Morhun: orcs do mal, monstros e dragões marcham contra as cidades
function evilOrc(x, y) { const u = spawn(3, x, y, { mal: 1, war: 1, age: 24, n: 'Orc sombrio' }); u.lvl = 4; u.st = u.st.map(q => q + 3); u.wp = 2; u.ar = 1; u.hp = maxHp(u); byId.set(u.id, u); return u; }
function horde_(x, y, orcs, beasts, dragons) {
  const spot = () => { for (let t = 0; t < 30; t++) { const a = x + (rnd() * 9 - 4 | 0), b = y + (rnd() * 9 - 4 | 0); if (inside(a, b) && walk(at(a, b), 3)) return [a, b]; } return [x, y]; };
  for (let n = 0; n < orcs; n++) evilOrc(...spot());
  for (let n = 0; n < beasts; n++) byId.set(...(u => [u.id, u])(spawn(pick([K.SKEL, K.BLACKWOLF, K.OGRE, K.SKEL, K.DEMON]), ...spot(), { mal: 1, war: 1 })));
  for (let n = 0; n < dragons; n++) spawn(K.DRAGON, ...spot(), { mal: 1, war: 1 });
}
// atacam o herói mais perto; sem herói, a vila mais próxima que não seja de orcs
function raider(u, i) {
  let t = null, bd = 35; for (const h of heroes()) { const d = dist(u.x, u.y, h.u.x, h.u.y); if (d < bd) { bd = d; t = h.u; } }
  if (!t) { let vd = 1e9; for (const v of vils.values()) { if (v.r === 3) continue; const d = dist(u.x, u.y, v.x, v.y); if (d < vd) { vd = d; t = v; } } }
  if (t && dist(u.x, u.y, t.x, t.y) > 3 && go(u, find(i, u.k, j => dist(X(j), Y(j), t.x, t.y) < 3, 9000), 'marchar', 4)) return;
  return wander(u, 6);
}
function sagaTick() {
  const S_ = G.saga; if (!S_ || G.t % 20) return;
  if (!S_.next) { S_.next = G.t + 1800; S_.wave = 0; horde_(266, 40, 10, 14, 1); horde_(272, 76, 8, 10, 1); } // guarnição de Morhun
  if (G.evil && G.t >= S_.next) { // nova onda pelo Portão Negro
    S_.next = G.t + 2400;
    if (units.filter(u => u.war).length < 70) { S_.wave++; horde_(250, 56, 8 + Math.min(S_.wave, 6), 6, S_.wave % 2 ? 0 : 1); event(`Uma onda de orcs${S_.wave % 2 ? '' : ' e um dragão'} sai do Portão Negro!`, '#ff4a5e'); }
  }
  const C = SAGA.chapters[S_.ch]; if (!C) return;
  const [, x, y, r] = C, here = heroes().filter(h => dist(h.u.x, h.u.y, x, y) < r);
  if (S_.ch === 4) { // cerco: vencer os atacantes
    if (!S_.siege) { if (!here.length) return; S_.siege = 1; for (let n = 0; n < 10; n++) { const k = pick([K.SKEL, K.SKEL, K.BLACKWOLF, K.OGRE]); spawn(k, x + 9 + (rnd() * 3 | 0), y - 5 + n, { wave: 1, cerco: 1 }); } return event('O cerco à Cidade Alva começou!', '#ff4a5e'); }
    if (units.some(u => u.cerco && u.hp > 0)) return;
  } else if (!here.length) return;
  S_.ch++;
  for (const { p, u } of heroes()) { p.gold += 100; gainSolo(u, 120); tell(p, 'Capítulo concluído! +100 de ouro e XP'); }
  if (S_.ch < SAGA.chapters.length) return event(SAGA.chapters[S_.ch][0], '#ffcf5a');
  event('O Coração de Brasa arde no Monte Brasal!', '#ff8a2b'); G.shake = 36; big({ k: 'b', x: 268.5, y: 62.5, t: 9, s: rnd() * 1e6 | 0 });
  const v = villain(); if (v) v.hp = 0, v.porPL = 1;
}
const sagaText = () => { const C = G.saga && SAGA.chapters[G.saga.ch]; return C ? C[0] : ''; };
