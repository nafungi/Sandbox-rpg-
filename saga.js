// Saga "O Coração de Brasa": tema de fantasia original, com mapa desenhado e capítulos
const SAGA = {
  king: 'Vharzul, o Olho Insone', castle: [294, 90],
  costa: [[0, 58], [14, 46], [24, 30], [32, 44], [46, 40], [56, 56], [64, 48], [74, 70], [84, 66], [92, 96], [100, 92], [112, 108]], // [linha, onde o mar acaba]
  // [nome, povo, x, y]
  towns: [['Vale Manso', 0, 82, 46], ['Duramar', 2, 126, 36], ['Lúmea', 1, 192, 32], ['Rhodan', 0, 150, 92], ['Cidade Alva', 0, 212, 80], ['Gorvath', 3, 252, 92], ['Uzgash', 3, 292, 72]],
  chapters: [ // [texto, x, y, raio]
    ['Cap. 1: busque o Coração de Brasa no Vale Manso (oeste)', 82, 46, 5],
    ['Cap. 2: atravesse o passo das Minas de Duramar (a leste)', 154, 42, 5],
    ['Cap. 3: leve o Coração ao conselho dos elfos em Lúmea (nordeste)', 192, 32, 7],
    ['Cap. 4: chame os cavaleiros de Rhodan (ao sul)', 150, 92, 7],
    ['Cap. 5: defenda a Cidade Alva do cerco (a leste)', 212, 80, 8],
    ['Cap. 6: cruze o Portão Negro e lance o Coração no Monte Brasal', 272, 80, 3]
  ]
};
// relevo: mar a oeste com golfos, serra de norte a sul, floresta grande a leste dela, planícies no meio,
// terra sombria (Morhun) cercada de montanhas no sudeste, gelo ao norte e terras quentes ao sul
function paintSaga() {
  const s = hashStr(G.seed), jit = (x, y, k, a = 11) => (noise(x / 9, y / 9, s + k) - .5) * a + (noise(x / 3, y / 3, s + k + 9) - .5) * a * .3;
  const el = (x, y, cx_, cy_, rx, ry) => ((x - cx_) / rx) ** 2 + ((y - cy_) / ry) ** 2;
  const costa = y => { const C = SAGA.costa; let k = 1; while (k < C.length - 1 && C[k][0] < y) k++; const [y0, x0] = C[k - 1], [y1, x1] = C[k]; return x0 + (x1 - x0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); };
  for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = x + jit(x, y, 1), b = y + jit(x, y, 2), wet = fbm(x / 20, y / 20, s + 500);
    // mar: a costa oeste, o golfo do norte, o golfo do sul e as bordas
    let mar = Math.max(costa(b) - a, 3 - b, b - (SH - 4), a - (W - 4)) ;
    mar = Math.max(mar, a < 104 ? 3.5 + (104 - a) / 14 - Math.abs(b - 38 - Math.sin(x / 11) * 3) : -9, 6 - Math.hypot((a - 132) / 2.2, b - 100), b > 98 && a > 92 && a < 140 ? 2 : -9);
    if (Math.min(Math.hypot(a - 18, b - 58), Math.hypot(a - 26, b - 88) * .8) < 6) mar = -1; // ilhas do oeste
    let t = b < 15 ? TER.SNOW : b > 96 ? (wet < .48 ? TER.SAND : TER.DRY) : b > 84 ? (wet > .56 ? TER.GRASS : TER.DRY) : wet > .6 ? TER.WOODS : TER.GRASS;
    if (a > 222 && b < 62 && t === TER.GRASS) t = wet < .5 ? TER.DRY : TER.GRASS; // estepes do leste
    if (el(a, b, 190, 36, 19, 27) < 1) t = TER.WOODS; // a grande floresta
    if (el(a, b, 72, 30, 13, 12) < 1) t = TER.WOODS;
    if (el(a, b, 206, 66, 13, 8) < 1) t = TER.SWAMP;
    if (el(a, b, 112, 56, 16, 9) < 1 && wet > .45) t = TER.HILL; // colinas do meio
    // serra grande, de norte a sul, com dois passos
    const eixo = 152 + Math.sin(y / 14) * 8, serra = Math.abs(a - eixo);
    if (b > 9 && b < 78 && serra < 9 && Math.abs(y - 42) > 2 && Math.abs(y - 66) > 2) t = serra < 5 ? TER.PEAK : TER.HILL;
    // serra branca do sul e montanhas do gelo
    const sul = Math.abs(b - 77 - Math.sin(x / 13) * 3);
    if (a > 112 && a < 176 && sul < 4.5 && Math.abs(x - 134) > 2) t = sul < 2 ? TER.PEAK : TER.HILL;
    const norte = Math.abs(b - 9 - Math.sin(x / 17) * 2);
    if (a > 118 && a < 232 && norte < 3.5 && Math.abs(x - 175) > 3) t = norte < 1.5 ? TER.PEAK : TER.HILL;
    // rio do leste da serra, com vaus
    const rio = 170 + Math.sin(y / 8) * 4 - (y > 70 ? (y - 70) * 1.1 : 0);
    if (y > 12 && Math.abs(x - rio) < 1.6 && y % 22 > 3) t = TER.SHOAL;
    // mar interior do leste
    const lago = el(a, b, 290, 36, 15, 11); if (lago < 1) t = lago < .6 ? TER.SEA : TER.SHOAL;
    // terra sombria: cercada por montanhas, aberta só no portão do noroeste
    if (a > 230 && a < 310 && b > 62 && b < 103) {
      const borda = Math.min(a - 230, b - 62, 103 - b, (310 - a) * 1.4), portao = Math.hypot(x - 234, y - 68) < 6;
      t = borda < 7 && !portao ? (borda > 1.5 && borda < 5 ? TER.PEAK : TER.HILL) : TER.DARK;
    }
    const m = el(x, y, 272, 80, 8, 7); // Monte Brasal, aberto pelo oeste
    if (m < 1) t = m > .3 && !(x < 272 && Math.abs(y - 80) < 3) ? (m > .65 ? TER.HILL : TER.PEAK) : TER.DARK;
    if (mar > 0) t = mar < 2.5 ? TER.SHOAL : mar < 14 ? TER.SEA : TER.ABYSS;
    else if (mar > -1.6 && t > TER.SAND && t < TER.HILL && t !== TER.SNOW) t = TER.SAND;
    ter[i] = t; obj[i] = od[i] = 0;
    if (t === TER.DARK) { const r = noise(x * 3.7, y * 3.1, s); obj[i] = m < 1 ? 0 : r > .8 ? OB.DARKTREE : r < .14 ? OB.BONES : 0; }
    else growWild(i, h2(x, y, s + 7), h2(x, y, s + 8), noise(x / 5, y / 5, s + 700));
  }
  obj[at(272, 80)] = OB.CRYSTAL;
  G.name = 'Terras do Coração';
}
function sagaPopulate() {
  SAGA.towns.forEach(([n, r, x, y], k) => {
    for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const i = at(x + a, y + b); if (r === 3) { if (Math.hypot(a, b) < 5) ter[i] = TER.DRY; } else ter[i] = r === 1 ? (Math.abs(a) < 3 && Math.abs(b) < 3 ? TER.GRASS : TER.WOODS) : TER.GRASS; if (Math.abs(a) < 3 && Math.abs(b) < 3) obj[i] = 0; }
    const v = band(r, at(x, y), r === 3 ? 7 : 9); v.n = n; if (!k) G.saga.home = v.id;
  });
  G.home = { 0: 1, 1: 1, 2: 1, 3: 1, wild: 1 }; for (let k = 4; k < 11; k++) for (let g = 0; g < (k === 4 ? 4 : 2); g++) herd(k, isPred(k) ? 2 : 4);
}
// cidade que caiu enquanto o mundo se formava volta: a história precisa das sete
function sagaRepoe() { for (const [n, r, x, y] of SAGA.towns) if (![...vils.values()].some(v => v.n === n)) { const v = band(r, at(x, y), 9); v.n = n; } }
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
  if (t && u.mal && u.k > 3 && dist(u.x, u.y, t.x, t.y) > 3 && ofensivaRei() && stepTo(u, t.x, t.y, speedOf(u)) !== null) return;
  return wander(u, 6);
}
function sagaTick() {
  const S_ = G.saga; if (!S_ || G.t % 20) return;
  if (!S_.next) { S_.next = G.t + 1800; S_.wave = 0; horde_(262, 76, 10, 14, 1); horde_(288, 92, 8, 10, 1); } // guarnição de Morhun
  if (G.evil && G.t >= S_.next) { // nova onda pelo Portão Negro
    S_.next = G.t + 2400;
    if (units.filter(u => u.war).length < 70) { S_.wave++; horde_(240, 72, 8 + Math.min(S_.wave, 6), 6, S_.wave % 2 ? 0 : 1); event(`Uma onda de orcs${S_.wave % 2 ? '' : ' e um dragão'} sai do Portão Negro!`, '#ff4a5e'); }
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
  event('O Coração de Brasa arde no Monte Brasal!', '#ff8a2b'); G.shake = 36; big({ k: 'b', x: 272.5, y: 80.5, t: 9, s: rnd() * 1e6 | 0 });
  const v = villain(); if (v) v.hp = 0, v.porPL = 1;
}
const sagaText = () => { const C = G.saga && SAGA.chapters[G.saga.ch]; return C ? C[0] : ''; };


// ---- Mapa principal: o mundo "ipê-2026" enriquecido (super mapa), com lugares marcantes para descobrir ----
const MARCOS = [ // [nome, x, y, tipo]
  ['Vulcão Adormecido', 70, 26, 'vulcao'], ['Monte das Cinzas', 252, 84, 'vulcao'], ['Floresta Anciã', 128, 78, 'anciã'],
  ['Ruínas de Aldor', 190, 40, 'ruinas'], ['Círculo das Pedras', 100, 56, 'circulo'], ['Oásis de Jade', 36, 90, 'oasis'],
  ['Ninho do Dragão', 284, 28, 'ninho'], ['Lago Espelho', 176, 72, 'lago'], ['Vigias de Pedra', 46, 76, 'estatuas'],
  ['Geleira de Cristal', 156, 16, 'geleira'], ['Campo dos Ossos', 232, 60, 'ossos']
];
function paintSuper() {
  G.marcos = [];
  const seco = i => ter[i] >= TER.SAND && ter[i] <= TER.PEAK;
  const perto = (x, y) => { for (let r = 0; r < 60; r++) for (let a = 0; a < 6.3; a += r ? 2 / r : 7) { const u = Math.round(x + Math.cos(a) * r), v = Math.round(y + Math.sin(a) * r); if (u < 12 || v < 12 || u > W - 13 || v > SH - 13) continue; let n = 0; for (let b = -6; b <= 6; b += 3) for (let c = -6; c <= 6; c += 3) n += seco(at(u + c, v + b)); if (n >= 22) return [u, v]; } return null; };
  for (const [n, mx, my, tipo] of MARCOS) {
    const p = perto(mx, my); if (!p) continue; const [x, y] = p;
    const chao = (r, t, f) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot(a, b) / r; if (d > 1 + (noise((x + a) / 3, (y + b) / 3, 77) - .5) * .5 || !inside(x + a, y + b) || y + b >= SH) continue; const i = at(x + a, y + b); if (t !== undefined) { ter[i] = t; obj[i] = 0; od[i] = 0; } if (f) f(i, d, a, b); } };
    const deco = (a, b, id) => { const i = at(x + a, y + b); if (ter[i] >= TER.SAND) { obj[i] = OB.DECO; od[i] = id; } };
    const poe = (i, o) => { obj[i] = o; od[i] = rnd() * 250; };
    if (tipo === 'vulcao') { chao(7, TER.HILL, (i, d) => { if (d > .75) ter[i] = TER.DRY; else if (rnd() < .1) poe(i, OB.ROCK); }); deco(0, 0, DC.VULCAO); }
    else if (tipo === 'anciã') chao(13, TER.WOODS, (i, d, a, b) => { const r = rnd(); if (Math.abs(a) < 2 || Math.abs(b) < 2) return; if (r < .1) { obj[i] = OB.DECO; od[i] = DC.ARVORE; } else if (r < .45) poe(i, r < .3 ? OB.OAK : OB.PINE); else if (r < .5) poe(i, OB.FLOWER); });
    else if (tipo === 'ruinas') { chao(8, TER.DRY, i => { if (rnd() < .08) { obj[i] = OB.DECO; od[i] = pick([DC.PAREDE, DC.COLUNA, DC.ENTULHO, DC.LAJE]); } }); deco(0, -2, DC.ARCOQ); deco(-4, 1, DC.TORREQ); deco(4, 1, DC.COLUNA); }
    else if (tipo === 'circulo') { chao(6, TER.GRASS); for (let k = 0; k < 8; k++) deco(Math.round(Math.cos(k * .785) * 4), Math.round(Math.sin(k * .785) * 4), DC.PILAR); poe(at(x, y), OB.CRYSTAL); }
    else if (tipo === 'oasis') { chao(8, TER.SAND, (i, d) => { if (d < .35) ter[i] = TER.SHOAL; else if (d < .65 && rnd() < .35) poe(i, OB.PALM); }); deco(0, -4, DC.FONTE); }
    else if (tipo === 'ninho') { chao(7, TER.HILL, (i, d, a, b) => { if (d < .5 || b > 0 && Math.abs(a) < 2) { ter[i] = TER.DRY; if (rnd() < .15) poe(i, OB.BONES); } }); deco(0, 0, DC.NINHO); }
    else if (tipo === 'lago') chao(10, TER.SEA, (i, d) => { if (d > .7) ter[i] = TER.SHOAL; if (d < .15) ter[i] = TER.SAND; });
    else if (tipo === 'estatuas') { chao(5, TER.GRASS, (i, d, a) => { if (Math.abs(a) < 2) ter[i] = TER.DRY; }); deco(-3, 0, DC.ESTATUA); deco(3, 0, DC.ESTATUA); }
    else if (tipo === 'geleira') chao(9, TER.SNOW, (i, d) => { const r = rnd(); if (r < .06) poe(i, OB.CRYSTAL); else if (r < .12) poe(i, OB.PINE); });
    else chao(8, TER.DRY, i => { const r = rnd(); if (r < .14) poe(i, OB.BONES); else if (r < .18) poe(i, OB.TOMB); });
    G.marcos.push({ n, x, y: tipo === 'lago' ? y - 2 : y, v: 0 });
  }
  terrDirty = true;
}
// o primeiro herói a chegar em cada lugar ganha a recompensa
function marcosTick() {
  if (!G.marcos || !G.marcos.length || G.t % 20) return;
  for (const M of G.marcos) { if (M.v) continue; const h = heroes().find(q => dist(q.u.x, q.u.y, M.x, M.y) < 8); if (!h) continue; M.v = 1; h.p.gold += 60; gainSolo(h.u, 80); tell(h.p, `Você descobriu: ${M.n}! +60 de ouro e XP`); }
}
