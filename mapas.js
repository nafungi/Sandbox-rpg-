// Fase 5: mapas independentes (ilha, floresta mágica, anões, Reino Alto, cidades), mini-chefes e trilhas de mineração.
// Cada mapa ocupa um bloco MW x MH abaixo do subsolo. Os moradores só existem enquanto há um herói dentro.
// Não usa a tela fora de drawDeco, então também roda em Node.
const MW = 80, MH = 48, NMAPAS = 9;
const MAPAS = ['Ilha das Brumas', 'Bosque dos Espinhos', 'Reino sob a Montanha', 'Reino Alto', 'Cidade dos Humanos', 'Cidade dos Elfos', 'Cidade dos Anões', 'Cidade dos Orcs', 'Salão das Divindades'];
const regAt = (x, y) => y < MY ? -1 : ((y - MY) / MH | 0) * 4 + (x / MW | 0);
const regX = n => n % 4 * MW, regY = n => MY + (n >> 2) * MH;
const camadaDe = (x, y) => y >= MY ? 3 + regAt(x, y) : y >= UY ? 1 : y >= SH ? 2 : 0;
const DC = { COGU: 0, COGU2: 1, COGUP: 2, ESPINHO: 3, FLORM: 4, ARVORE: 5, BRUXA: 6, CASA0: 7, CASTELO0: 11, LOJA: 15, FONTE: 16, PILAR: 17, NINHO: 18, ESTATUA: 19, PONTE: 20 };

// ---- montagem ----
function makeMaps() {
  const M = G.mapas = { porta: [], sai: [], trilhas: [], mini: {}, noite: 0 };
  units = units.filter(u => u.y < MY);
  for (let n = 0; n < NMAPAS; n++) montaMapa(n, M);
  for (let n = 0; n < 4; n++) portaSuperficie(n, M);
  trilhasMineracao(M); riosEPontes(); portasCidades(); terrDirty = true;
}
function montaMapa(n, M) {
  const x0 = regX(n), y0 = regY(n), R = rng(hashStr(G.seed + ':mapa' + n));
  const set = (x, y, t) => { if (x > 0 && y > 0 && x < MW - 1 && y < MH - 1) { const i = at(x0 + x, y0 + y); ter[i] = t; obj[i] = 0; od[i] = R() * 250; } };
  const put = (x, y, o, d) => { if (x < 0 || y < 0 || x >= MW || y >= MH) return; const i = at(x0 + x, y0 + y); if (walk(i, 0) || o === OB.DECO) { obj[i] = o; od[i] = d === undefined ? R() * 250 : d; } };
  const deco = (x, y, id) => put(x, y, OB.DECO, id);
  const fundo = [TER.SEA, TER.PEAK, TER.ROCKU, TER.ABYSS][n] ?? (n === 8 ? TER.ABYSS : TER.ROCKU);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = at(x0 + x, y0 + y); ter[i] = fundo; obj[i] = 0; od[i] = R() * 250; own[i] = 0; fire[i] = 0; }
  const bolha = (cx_, cy_, rx, ry, t, ruido = .3) => { for (let y = cy_ - ry - 3; y <= cy_ + ry + 3; y++) for (let x = cx_ - rx - 3; x <= cx_ + rx + 3; x++) if (Math.hypot((x - cx_) / rx, (y - cy_) / ry) < 1 + (noise(x / 4, y / 4, 500 + n) - .5) * ruido * 2) set(x, y, t); };
  const reta = (x1, y1, x2, y2, t, l = 1) => { const k = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) || 1; for (let s = 0; s <= k; s++) { const x = Math.round(x1 + (x2 - x1) * s / k), y = Math.round(y1 + (y2 - y1) * s / k); for (let b = -l; b <= l; b++) for (let a = -l; a <= l; a++) set(x + a, y + b, t); } };
  const espalha = (q, o, d, ts) => { for (let k = 0, f = 0; k < q * 12 && f < q; k++) { const x = R() * MW | 0, y = R() * MH | 0, i = at(x0 + x, y0 + y); if (ts.includes(ter[i]) && !obj[i]) { obj[i] = o; od[i] = d === undefined ? R() * 250 : typeof d === 'function' ? d() : d; f++; } } };
  let entra, sai;
  if (n === 0) { // ilha: costa sombria, pântanos, ruínas e o trono do Rei Afogado no leste
    bolha(40, 24, 34, 20, TER.SAND); bolha(40, 24, 31, 17, TER.GRASS); bolha(27, 17, 9, 6, TER.SWAMP); bolha(50, 31, 10, 6, TER.WOODS); bolha(64, 22, 8, 8, TER.GRAVE, .15); reta(8, 24, 64, 22, TER.DRY, 0);
    espalha(150, OB.DARKTREE, undefined, [TER.GRASS, TER.WOODS]); espalha(30, OB.REED, undefined, [TER.SWAMP]); espalha(25, OB.TOMB, undefined, [TER.GRAVE]); espalha(14, OB.BONES, undefined, [TER.GRAVE, TER.GRASS]); espalha(8, OB.DECO, DC.ESTATUA, [TER.GRASS]); espalha(12, OB.BUSH, 3, [TER.GRASS]);
    deco(69, 18, DC.ESTATUA); deco(69, 27, DC.ESTATUA); entra = [9, 24]; sai = [7, 24];
  } else if (n === 1) { // floresta mágica cercada de espinhos, uma entrada só; casa da bruxa ao norte
    bolha(40, 24, 24, 19, TER.GRASS, .18); bolha(29, 27, 9, 6, TER.WOODS); bolha(52, 19, 8, 6, TER.WOODS); bolha(52, 32, 5, 3, TER.SHOAL, .1); reta(40, 45, 40, 30, TER.GRASS, 1); reta(40, 30, 40, 11, TER.DRY, 0);
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (ter[at(x0 + x, y0 + y)] === TER.PEAK) { let perto = false; for (let d = 0; d < 8; d++) if (walk(at(x0 + x + DX[d], y0 + y + DY[d]), 0)) perto = true; if (perto) deco(x, y, DC.ESPINHO); else if (R() < .35) deco(x, y, DC.ESPINHO); }
    espalha(14, OB.DECO, DC.COGU, [TER.GRASS]); espalha(12, OB.DECO, DC.COGU2, [TER.WOODS, TER.GRASS]); espalha(40, OB.DECO, DC.COGUP, [TER.GRASS, TER.WOODS]); espalha(60, OB.DECO, DC.FLORM, [TER.GRASS]); espalha(40, OB.OAK, undefined, [TER.WOODS]); espalha(10, OB.BUSH, 3, [TER.GRASS]);
    deco(40, 9, DC.BRUXA); entra = [40, 42]; sai = [40, 45];
  } else if (n === 2) { // reino dos anões: salão com cidade e galerias de minério
    for (let y = 12; y < 40; y++) for (let x = 22; x < 58; x++) set(x, y, TER.CAVE);
    reta(40, 46, 40, 39, TER.CAVE, 2); reta(22, 20, 8, 10, TER.CAVE); reta(8, 10, 8, 38, TER.CAVE); reta(8, 38, 22, 32, TER.CAVE); reta(58, 20, 72, 10, TER.CAVE); reta(72, 10, 72, 38, TER.CAVE); reta(72, 38, 58, 32, TER.CAVE);
    for (const [x, y] of [[8, 24], [8, 10], [72, 24], [72, 38]]) bolha(x, y, 5, 4, TER.CAVE);
    for (let k = 0; k < 70; k++) { const lado = R() < .5 ? 8 : 72, x = lado + (R() * 9 - 4 | 0), y = 7 + (R() * 34 | 0); put(x, y, OB.ORE, pick([1, 2, 2, 3], R)); }
    espalha(30, OB.CRYSTAL, undefined, [TER.CAVE]);
    for (const [x, y] of [[26, 17], [32, 17], [48, 17], [54, 17], [26, 34], [32, 34], [48, 34], [54, 34]]) deco(x, y, DC.CASA0 + 2);
    deco(40, 16, DC.CASTELO0 + 2); deco(33, 26, DC.LOJA); deco(47, 26, DC.ESTATUA); put(40, 26, OB.WELL);
    for (const x of [23, 31, 49, 57]) { put(x, 13, OB.TORCH); put(x, 38, OB.TORCH); }
    for (let y = 20; y < 45; y++) put(40, y, OB.ROAD);
    entra = [40, 43]; sai = [40, 46];
  } else if (n === 3) { // Reino Alto: ilhas no céu ligadas por pontes
    bolha(22, 28, 17, 13, TER.SNOW, .2); bolha(22, 28, 14, 10, TER.GRASS, .2); bolha(55, 14, 13, 9, TER.SNOW, .25); bolha(64, 36, 11, 8, TER.SNOW, .3); reta(30, 24, 50, 16, TER.SAND); reta(55, 14, 64, 36, TER.SAND); reta(36, 32, 60, 36, TER.SAND);
    for (const [x, y] of [[13, 24], [31, 23], [14, 34], [30, 35]]) deco(x, y, DC.CASA0 + 1);
    deco(22, 20, DC.CASTELO0 + 1); deco(16, 28, DC.PILAR); deco(28, 28, DC.PILAR); put(22, 29, OB.WELL); deco(27, 25, DC.LOJA); deco(66, 34, DC.NINHO); deco(61, 39, DC.NINHO);
    espalha(30, OB.PINE, undefined, [TER.SNOW]); espalha(20, OB.FLOWER, undefined, [TER.GRASS]); espalha(14, OB.CRYSTAL, undefined, [TER.SNOW]); espalha(10, OB.BUSH, 3, [TER.GRASS]);
    entra = [22, 37]; sai = [22, 39];
  } else if (n === 8) { // dimensão das divindades: três estátuas e inscrições; o resto fica para depois
    bolha(40, 24, 15, 11, TER.SNOW, .1); bolha(40, 24, 11, 7, TER.CAVE, .1); reta(40, 24, 40, 40, TER.CAVE, 1);
    for (const x of [33, 40, 47]) deco(x, 19, DC.ESTATUA); for (const x of [32, 48]) for (const y of [24, 29]) deco(x, y, DC.PILAR);
    for (const x of [35, 45]) deco(x, 23, INSCRICAO); espalha(14, OB.CRYSTAL, undefined, [TER.SNOW]); entra = [40, 36]; sai = [40, 40];
  } else { // cidade de um povo: muralha, castelo ao norte, ruas, casas, lojas e praça
    const r = n - 4, chao = [TER.GRASS, TER.WOODS, TER.DRY, TER.DRY][r], rua = [TER.DRY, TER.GRASS, TER.GRAVE, TER.SAND][r];
    for (let y = 5; y < 44; y++) for (let x = 14; x < 66; x++) set(x, y, r === 1 && noise(x / 5, y / 5, 9) < .55 ? TER.GRASS : chao);
    reta(40, 46, 40, 10, rua, 1); reta(18, 25, 62, 25, rua, 1);
    for (let x = 13; x <= 66; x++) for (const y of [4, 44]) if (Math.abs(x - 40) > 1) deco(x, y, r === 1 ? DC.ARVORE : r === 3 ? DC.ESPINHO : DC.PILAR);
    for (let y = 6; y < 44; y += r === 1 ? 2 : 3) for (const x of [13, 66]) deco(x, y, r === 1 ? DC.ARVORE : r === 3 ? DC.ESPINHO : DC.PILAR);
    deco(40, 9, DC.CASTELO0 + r);
    for (const [x, y] of r === 1 ? [[20, 13], [30, 17], [52, 13], [60, 20], [19, 34], [28, 38], [50, 37], [59, 32]] : r === 3 ? [[21, 15], [28, 12], [55, 16], [60, 30], [22, 33], [30, 39], [49, 33], [56, 40]] : [[20, 16], [27, 16], [53, 16], [60, 16], [20, 34], [27, 34], [53, 34], [60, 34]]) deco(x, y, DC.CASA0 + r);
    deco(31, 22, DC.LOJA); deco(49, 22, DC.LOJA); put(46, 29, OB.WELL); deco(34, 29, r === 0 ? DC.FONTE : DC.ESTATUA);
    if (r === 1) espalha(60, OB.OAK, undefined, [TER.GRASS]); else if (r === 3) espalha(20, OB.BONES, undefined, [TER.DRY]); else if (r === 2) espalha(18, OB.ROCK, undefined, [TER.DRY]); else espalha(24, OB.FLOWER, undefined, [TER.GRASS]);
    entra = [40, 42]; sai = [40, 45];
  }
  // ninguém nasce em cima da saída
  for (const [x, y] of [entra, sai]) { const i = at(x0 + x, y0 + y); if (!walk(i, 0)) set(x, y, n === 2 ? TER.CAVE : TER.DRY); obj[i] = 0; }
  obj[at(x0 + sai[0], y0 + sai[1])] = OB.PORTAL;
  M.sai[n] = [x0 + entra[0], y0 + entra[1]];
}
// ---- entradas na superfície ----
const chaoLivre = i => { const x = X(i), y = Y(i); return x > 4 && y > 4 && x < W - 5 && y < SH - 6 && ter[i] >= 3 && ter[i] <= 7 && obj[i] !== OB.CAMP && obj[i] !== OB.HOUSE && obj[i] !== OB.STAIRS && !own[i] && !vilNear(x, y, 14) && !(G.mapas.porta || []).some(p => p !== undefined && dist(x, y, X(p), Y(p)) < 30); };
function achaTile(test, tries = 6000) { for (let n = 0; n < tries; n++) { const i = rnd() * W * SH | 0; if (chaoLivre(i) && test(i)) return i; } return -1; }
const conta = (x, y, r, ts) => { let c = 0; disc(x, y, r, j => { if (ts.includes(ter[j])) c++; }); return c; };
function limpaVolta(i, r, t) { disc(X(i), Y(i), r, j => { if (ter[j] >= 3 && ter[j] !== TER.PEAK && ter[j] !== TER.HILL && obj[j] !== OB.CAMP && obj[j] !== OB.HOUSE) { obj[j] = 0; if (t !== undefined) { ter[j] = t; od[j] = rnd() * 250; } } }); }
function portaSuperficie(n, M) {
  let i = -1;
  if (n === 0) { // ilhota no mar, ligada à costa por um banco de areia
    for (let t = 0; t < 4000 && i < 0; t++) {
      const x = 8 + rnd() * (W - 16) | 0, y = 8 + rnd() * (SH - 16) | 0; if (ter[at(x, y)] > 2 || conta(x, y, 4, [0, 1, 2]) < 45 || vilNear(x, y, 16)) continue;
      let alvo = null; for (let r = 5; r < 26 && !alvo; r++) for (let a = 0; a < 6.3; a += .35) { const bx = Math.round(x + Math.cos(a) * r), by = Math.round(y + Math.sin(a) * r); if (inside(bx, by) && by < SH && ter[at(bx, by)] >= 3 && ter[at(bx, by)] <= 7) { alvo = [bx, by]; break; } }
      if (!alvo) continue; i = at(x, y);
      const k = Math.max(Math.abs(alvo[0] - x), Math.abs(alvo[1] - y)); for (let s = 0; s <= k; s++) { const j = at(Math.round(x + (alvo[0] - x) * s / k), Math.round(y + (alvo[1] - y) * s / k)); if (ter[j] <= 2) { ter[j] = TER.SAND; obj[j] = 0; } }
      disc(x, y, 3, j => { ter[j] = TER.SAND; obj[j] = 0; own[j] = 0; }); disc(x, y, 2, j => { ter[j] = TER.SWAMP; obj[j] = rnd() < .25 ? OB.DARKTREE : 0; }); obj[i] = 0;
    }
    if (i < 0) i = achaTile(() => true);
  } else if (n === 1) { // clareira fechada por espinhos, com uma abertura ao sul
    i = achaTile(j => conta(X(j), Y(j), 4, [TER.WOODS]) > 20); if (i < 0) i = achaTile(() => true);
    if (i >= 0) { limpaVolta(i, 4, TER.GRASS); for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const d = Math.round(Math.hypot(a, b)), j = at(X(i) + a, Y(i) + b); if (d === 4 && !(b > 0 && Math.abs(a) <= 1) && ter[j] >= 3) { obj[j] = OB.DECO; od[j] = DC.ESPINHO; } } }
  } else { // ao pé da montanha: anões onde há mais morro, Reino Alto junto aos picos mais altos
    let melhor = 0; for (let t = 0; t < 5000; t++) { const j = rnd() * W * SH | 0; if (!chaoLivre(j)) continue; const s = n === 2 ? conta(X(j), Y(j), 2, [TER.HILL]) : conta(X(j), Y(j), 6, [TER.PEAK]); if (s > melhor) { melhor = s; i = j; } }
    if (i < 0) i = achaTile(() => true);
  }
  if (i < 0) return;
  if (n > 1) limpaVolta(i, 1);
  obj[i] = OB.PORTAL; od[i] = n; M.porta[n] = i; redraw(X(i), Y(i), 6);
}
// a entrada de cada cidade acompanha a capital do povo
function portasCidades() {
  const M = G.mapas; if (!M) return;
  for (let r = 0; r < 4; r++) {
    const q = G.realms[r], v = vils.get(!r && G.central ? G.central.v : q && q.cap), n = 4 + r, old = M.porta[n];
    if (old !== undefined && obj[old] === OB.PORTAL && v && dist(X(old), Y(old), v.x, v.y) <= 7) continue;
    if (old !== undefined) { if (obj[old] === OB.PORTAL) obj[old] = 0; delete M.porta[n]; }
    if (!v) continue;
    const p = find(at(v.x, v.y + 2), 0, j => dist(X(j), Y(j), v.x, v.y) >= 2 && Y(j) < SH && (!obj[j] || obj[j] === OB.FLOWER || obj[j] === OB.BUSH || obj[j] === OB.ROAD), 200);
    if (p) { const i = p[p.length - 1]; obj[i] = OB.PORTAL; od[i] = n; M.porta[n] = i; }
  }
}
// caminhos abertos montanha adentro, com minério raro no fim
function trilhasMineracao(M) {
  for (let t = 0; t < 4000 && M.trilhas.length < 8; t++) {
    const i = rnd() * W * SH | 0, x = X(i), y = Y(i); if (x < 5 || y < 5 || x > W - 6 || y > SH - 6 || !(ter[i] >= 4 && ter[i] <= 7) || conta(x, y, 5, [TER.HILL, TER.PEAK]) < 30 || M.trilhas.some(([a, b]) => dist(a, b, x, y) < 25) || vilNear(x, y, 14)) continue;
    let dx = 0, dy = 0, best = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = conta(x + a * 5, y + b * 5, 3, [TER.HILL, TER.PEAK]); if (s > best) best = s, dx = a, dy = b; }
    if (!best) continue; let cx_ = x, cy_ = y;
    for (let s = 0; s < 11; s++) { cx_ += dx + (dy && rnd() < .3 ? pick([-1, 1]) : 0); cy_ += dy + (dx && rnd() < .3 ? pick([-1, 1]) : 0); if (!inside(cx_, cy_) || cy_ >= SH - 1) break; for (const [a, b] of [[0, 0], [dy, dx]]) { const j = at(cx_ + a, cy_ + b); if (ter[j] >= 8 && ter[j] <= 9) { ter[j] = TER.DRY; obj[j] = 0; od[j] = rnd() * 250; } } }
    M.trilhas.push([x, y, cx_, cy_]); minerio(cx_, cy_); redraw(cx_, cy_, 14); redraw(x, y, 14);
  }
}
function minerio(x, y) { let q = 0; disc(x, y, 2, j => { if (q < 4 && ter[j] === TER.DRY && !obj[j] && rnd() < .5) { obj[j] = OB.ORE; od[j] = pick([2, 2, 3]); q++; } }); }

// rios da montanha ao mar, com pontes de madeira, pedra e corda (também completa mundos já salvos)
function riosEPontes() {
  const M = G.mapas; M.rios = 1; let feitos = 0, pontes = 0;
  const proibido = (x, y) => { if (x < 3 || y < 3 || x > W - 4 || y > SH - 4) return true; const i = at(x, y), o = obj[i]; return own[i] || o === OB.HOUSE || o === OB.CAMP || o === OB.STAIRS || o === OB.PORTAL || o === OB.DECO || o >= OB.HOSPITAL && o <= OB.WELL || !!vilNear(x, y, 10) || M.porta.some(p => p !== undefined && dist(x, y, X(p), Y(p)) < 7) || (G.dens || []).some(d => dist(x, y, d.x, d.y) < 5); };
  for (let t = 0; t < 3000 && feitos < 5; t++) {
    let x = rnd() * W | 0, y = rnd() * SH | 0; if (ter[at(x, y)] < 4 || ter[at(x, y)] > 7 || conta(x, y, 4, [TER.HILL, TER.PEAK]) < 8 || proibido(x, y)) continue;
    let alvo = null; for (let a = 0; a < 300 && !alvo; a++) { const bx = rnd() * W | 0, by = rnd() * SH | 0, d = dist(x, y, bx, by); if (ter[at(bx, by)] <= 1 && d > 25 && d < 80) alvo = [bx, by]; }
    if (!alvo) continue;
    const passos = []; let ok = false, run = 0, dx = 0, dy = 0;
    for (let s = 0; s < 200; s++) {
      if (run <= 0) { const ax = alvo[0] - x, ay = alvo[1] - y, horiz = rnd() * (Math.abs(ax) + Math.abs(ay)) < Math.abs(ax); dx = horiz ? Math.sign(ax) : 0; dy = horiz ? 0 : Math.sign(ay); run = 5 + (rnd() * 4 | 0); if (!dx && !dy) break; }
      x += dx; y += dy; run--;
      if (!inside(x, y) || y >= SH) break;
      if (ter[at(x, y)] <= 2) { ok = passos.length > 18; break; }
      if (proibido(x, y) || proibido(x + Math.abs(dy), y + Math.abs(dx))) break;
      passos.push([x, y, dx, dy]);
    }
    if (!ok) continue;
    for (const [a, b, ex, ey] of passos) for (const [c, d] of [[a, b], [a + Math.abs(ey), b + Math.abs(ex)]]) { const j = at(c, d); ter[j] = TER.SHOAL; obj[j] = 0; od[j] = rnd() * 250; }
    let ultima = -6;
    for (let k = 3; k < passos.length - 3; k++) {
      const [a, b, ex, ey] = passos[k]; if (k - ultima < 9 || !passos.slice(k - 2, k + 3).every(q => q[2] === ex && q[3] === ey)) continue;
      const px = Math.abs(ey), py = Math.abs(ex), estilo = DC.PONTE + pontes % 3 * 2 + (ex ? 1 : 0);
      for (const n of [0, 1]) { const j = at(a + px * n, b + py * n); ter[j] = TER.SAND; obj[j] = OB.DECO; od[j] = estilo; }
      for (const n of [-1, 2]) { const j = at(a + px * n, b + py * n); if (ter[j] < 3 || ter[j] === TER.HILL || ter[j] === TER.PEAK) ter[j] = TER.SAND; obj[j] = 0; }
      ultima = k; pontes++;
    }
    for (const [a, b] of passos) redraw(a, b, 3);
    feitos++;
  }
  terrDirty = true;
}
// ---- invasão dentro da cidade: só depois que a muralha cai ----
const vilaDoMapa = n => n >= 4 ? vils.get(n === 4 && G.central ? G.central.v : G.realms[n - 4] && G.realms[n - 4].cap) : null;
const heroiDentro = v => units.some(u => u.pl && u.hp > 0 && u.y >= MY && vilaDoMapa(regAt(u.x, u.y)) === v);
function invasaoDentro(n) {
  const I = G.inv, v = vilaDoMapa(n); if (!I || !v || I.v !== v.id || I.limpo) return;
  const p = [...PL.values()].filter(q => { const u = byId.get(q.uid); return u && u.y >= MY && regAt(u.x, u.y) === n; });
  if (muroDe(v) && muroVida(v) > 0) { if (!I.aviso) { I.aviso = 1; for (const q of p) tell(q, 'Os monstros batem na muralha. Se ela cair, eles entram'); } return; }
  if (I.dentro === n) { if (!units.some(u => u.invd === v.id && u.hp > 0)) I.limpo = 1; return; }
  I.dentro = n; for (let a = 0; a < 8; a++) { const u = nasce(n, a === 7 ? K.OGRE : K.SKEL, 36 + a, 38 + a % 3, { invd: v.id }); if (u) u.home = [regX(n) + 40, regY(n) + 25]; }
  event(`Os monstros entraram em ${v.n}!`, '#ff6f91'); index();
}

// ---- quem vive em cada mapa ----
function nasce(n, k, x, y, o = {}) {
  const X_ = regX(n) + x, Y_ = regY(n) + y; let i = at(X_, Y_);
  if (!walk(i, k)) { const p = find(i, 0, j => walk(j, k) && regAt(X(j), Y(j)) === n, 300) || [i]; i = p[p.length - 1]; }
  return spawn(k, X(i), Y(i), { reg: n + 1, age: k < 4 ? ADULT + 6 : 2, home: [X(i), Y(i)], ...o });
}
function bando(n, k, q, x, y, o) { for (let a = 0; a < q; a++) { const u = nasce(n, k, x + (rnd() * 7 - 3 | 0), y + (rnd() * 5 - 2 | 0), o); if (u) u.hp = maxHp(u); } }
function chefe(n, k, x, y, nome, vida, o = {}) { const u = nasce(n, k, x, y, { n: nome, boss: 1, ...o }); if (!u) return; u.pow = vida; u.hp = maxHp(u); return u; }
function moradores(n, r, pts) { pts.forEach(([x, y, job], a) => { const u = nasce(n, r, x, y, { job: job || '', trait: a % 3 ? 'bondoso' : 'corajoso' }); if (u) { u.st = rollStats(r); u.hp = maxHp(u); } }); }
function popula(n) {
  const M = G.mapas, morto = (M.morto || (M.morto = {})), vivo = k => !(morto[k] > G.t);
  if (n === 0) {
    for (const [x, y] of [[22, 20], [30, 30], [42, 16], [52, 30], [60, 18]]) bando(n, K.GHOST, 2, x, y, { n: 'Espectro das Brumas' });
    for (const [x, y] of [[36, 26], [48, 22], [58, 28]]) bando(n, K.CAVALEIRO, 2, x, y);
    if (vivo('rei')) chefe(n, K.SOBERANO, 65, 22, 'O Rei Afogado', 1.6, { ilha: 1 });
  } else if (n === 1) {
    for (const [x, y] of [[29, 27], [52, 19], [30, 16]]) bando(n, K.GOBLIN, 3, x, y);
    for (const [x, y] of [[46, 34], [32, 20], [50, 26]]) bando(n, K.FADA, 2, x, y);
    if (vivo('cogu')) chefe(n, K.COGUMELO, 55, 24, 'Cogumelo Colossal', 1.2, { mini: 1 });
    if (vivo('bruxa')) chefe(n, K.BRUXA, 40, 13, 'Morwenna, a bruxa', 1.5, { bruxa: 1 });
  } else if (n === 2) {
    moradores(n, 2, [[30, 22], [50, 22], [34, 30], [46, 30], [40, 20, 'soldado'], [37, 38, 'soldado'], [43, 38, 'soldado'], [33, 27, 'artesao'], [26, 26, 'mineiro']]);
    const corr = G.evil ? (G.evil.pc || 0) : 0, forte = 1 + corr / 50;
    for (const [x, y] of [[8, 12], [8, 34], [72, 12], [72, 34]]) for (let a = 0; a < 3; a++) { const u = nasce(n, pick([K.BAT, K.SPIDER, corr > 30 ? K.DEMON : K.GOBLIN]), x, y + a - 1); if (u) { u.pow *= forte; u.hp = maxHp(u); } }
    if (corr >= 20) for (let y = 4; y < 44; y++) for (let x = 2; x < 78; x++) if ((x < 18 || x > 62) && ter[at(regX(n) + x, regY(n) + y)] === TER.CAVE && noise(x / 3, y / 3, 77) < corr / 130) ter[at(regX(n) + x, regY(n) + y)] = TER.DARK;
    redraw(regX(n) + 40, regY(n) + 24, 40);
  } else if (n === 3) {
    moradores(n, 1, [[18, 26], [26, 30], [22, 24, 'mago'], [20, 35, 'soldado'], [26, 35, 'soldado'], [27, 27, 'artesao']]);
    for (const [x, y] of [[52, 14], [58, 16], [50, 33], [62, 34]]) bando(n, K.HARPIA, 2, x, y);
    bando(n, K.GRIFO, 2, 55, 12);
    if (vivo('dragao')) chefe(n, K.DRAGON, 64, 36, 'Dragão Ancião', 2.4, { anciao: 1 });
  } else if (n < 8) {
    const r = n - 4; moradores(n, r, [[36, 13, 'soldado'], [44, 13, 'soldado'], [37, 41, 'soldado'], [43, 41, 'soldado'], [31, 24, 'artesao'], [49, 24, 'artesao'], [24, 20], [56, 20], [24, 30, 'campones'], [56, 30, 'campones'], [36, 27], [44, 31, 'mago'], [30, 36, 'lenhador'], [50, 14, 'mineiro']]);
    bando(n, [K.HEN, K.HARE, K.SHEEP, K.WOLF][r], r === 3 ? 0 : 3, 22, 38);
  }
}
const heroisEm = () => { const s = new Set(); for (const u of units) if (u.pl && u.hp > 0 && u.y >= MY) s.add(regAt(u.x, u.y)); return s; };
const povoado = n => units.some(u => u.reg === n + 1);
function esvazia(ativos) { const antes = units.length; units = units.filter(u => !u.reg || ativos.has(u.reg - 1)); if (G.inv && G.inv.dentro !== undefined && !ativos.has(G.inv.dentro)) delete G.inv.dentro; if (units.length !== antes) index(); }

// ---- entrar e sair (chamado por gate em deep.js) ----
function passaMapa(p, u, i) {
  const M = G.mapas; if (!M) return; u.gate = G.t + 40;
  if (u.y >= MY) {
    const n = regAt(u.x, u.y), j = M.porta[n], volta = n === 8 && p.ad && p.ad.volta;
    if (volta) teleport(u, volta[0], volta[1]); else if (j === undefined) { const v = vils.values().next().value; if (v) teleport(u, v.x, v.y); } else teleport(u, X(j), Y(j) + (walk(at(X(j), Y(j) + 1), u.k) ? 1 : 0));
    u.gate = G.t + 40; esvazia(heroisEm()); return tell(p, 'Você volta ao mundo');
  }
  const n = M.porta.indexOf(i); if (n < 0) return; const [x, y] = M.sai[n];
  if (!povoado(n)) popula(n);
  teleport(u, x, y); index(); puff(u.x, u.y - .5, '#b7f0ff', 16, 1.5);
  tell(p, `Você entrou: ${MAPAS[n]}`);
  if (n === 3 && !(p.alto >= 0)) { p.alto = 0; tell(p, 'Missão do Reino Alto: derrote 6 harpias'); }
}

// ---- combates especiais, recompensas e mini-chefes ----
const MINIS = [ // id, criatura, nome, chão, só de noite, chance, força
  ['sapo', 'SAPO', 'Sapo Gigante', [TER.SWAMP], 1, .4, 1.3], ['fantasma', 'CAVFANTASMA', 'Cavaleiro Fantasma', [TER.GRAVE], 1, .4, 1.3],
  ['lobo', 'LOBOG', 'Lobo Gigante', [TER.WOODS], 0, 1, 1.2], ['ente', 'ENTE', 'Ente Ancião', [TER.DARK], 0, 1, 1.2], ['escorpiao', 'ESCORPIAO', 'Escorpião Gigante', [TER.SAND], 0, 1, 1.2],
  ['yeti', 'YETI', 'Ieti', [TER.SNOW], 0, 1, 1.2], ['javali', 'JAVALI', 'Javali Colossal', [TER.DRY, TER.GRASS], 0, 1, 1]
];
function minisTick() {
  const M = G.mapas, noite = nightness() > 0, virou = noite && !M.noite; M.noite = noite ? 1 : 0;
  for (const [id, k, nome, ts, soNoite, chance, forca] of MINIS) {
    const u = units.find(w => w.mini === id && w.hp > 0);
    if (u) { if (soNoite && !noite && !u.foe) u.hp = 0, u.porPL = 1; continue; }
    if (soNoite ? !virou : G.t < (M.mini[id] || 0)) continue;
    if (rnd() >= chance) continue;
    for (let t = 0; t < 900; t++) {
      const i = rnd() * W * SH | 0, x = X(i), y = Y(i);
      if (!ts.includes(ter[i]) || own[i] || vilNear(x, y, 22) || conta(x, y, 2, ts) < 8 || units.some(w => w.pl && dist(w.x, w.y, x, y) < 16)) continue;
      const m = spawn(K[k], x, y, { n: nome, boss: 1, mini: id, home: [x, y], age: 2 }); m.pow = (m.pow || 1) * forca; m.hp = maxHp(m); M.mini[id] = G.t + 3000; break;
    }
  }
}
function bruxaGolpe(u) { // três ataques em rodízio: poça venenosa, lacaios e maldição à distância
  if (G.t < (u.golpeT || 0)) return;
  const alvos = units.filter(w => w.k < 4 && w.hp > 0 && dist(w.x, w.y, u.x, u.y) < 9 && hostile(u, w)); if (!alvos.length) return;
  const t = pick(alvos), a = u.ataque = ((u.ataque || 0) + 1) % 3; u.golpeT = G.t + (u.hp < maxHp(u) * .5 ? 80 : 130);
  if (a === 0) { u.zona = { x: t.x, y: t.y, t: G.t + 30, ef: 'ven', c: '#8dff5a' }; vfx('ring', t.x, t.y, '#8dff5a', { r: 2.5, t: 30 }); }
  else if (a === 1) { if (units.filter(w => w.ally === u.id && w.hp > 0).length < 4) summon(u, K.GOBLIN, 2, 30); puff(u.x, u.y - 1, '#c04dff', 20, 1.5); }
  else { for (const w of alvos) { hurt(w, maxHp(w) * .08); aplica(w, 'mald', 5, maxHp(w) * .01, u); puff(w.x, w.y - .6, '#c04dff', 8, 1); } }
}
function mapasTick() {
  if (!G.mapas) return;
  for (const u of units) {
    if (u.mini && u.home && u.foe && dist(u.x, u.y, u.home[0], u.home[1]) > 12) { u.foe = 0; u.path = null; u.x = u.home[0] + .5; u.y = u.home[1] + .5; }
    if (u.bruxa && u.hp > 0) { if ((G.t + u.id) % 10 === 0) { const z = u.zona; if (z && G.t >= z.t) chefeFase(u); else bruxaGolpe(u); } }
  }
  if (G.t % 20 === 0) { const ativos = heroisEm(); esvazia(ativos); for (const n of ativos) { if (!povoado(n)) popula(n); if (n >= 4) invasaoDentro(n); } }
  if (G.t % 100 === 0) portasCidades();
  if (G.t % 200 === 0) minisTick();
  if (G.t % (YEAR * 8) === 0) for (const [, , x, y] of G.mapas.trilhas) minerio(x, y);
}
function mapasMorte(a, b) {
  const M = G.mapas; if (!M) return;
  const morto = M.morto || (M.morto = {}), p = a.pl && PL.get(a.pl);
  if (b.bruxa) { morto.bruxa = G.t + YEAR * 20; event(`${b.n} foi derrotada`, '#8dff9a'); if (p) { premio(p, a, 500, 'A bruxa caiu'); if (rnd() < .5) ganhaPet(p, 'fadinha'); else tell(p, 'Nenhum pet desta vez. A bruxa volta um dia'); } }
  if (b.ilha) { morto.rei = G.t + YEAR * 20; event('O Rei Afogado voltou às profundezas', '#8dd0c0'); if (p) { premio(p, a, 800, 'O Rei Afogado caiu'); if (gainGear(p, a, 'j', AMULETO_BRUMAS)) tell(p, 'Você achou o Amuleto das Brumas'); addItem(p, 'm', PEROLA); } }
  if (b.anciao) { morto.dragao = G.t + YEAR * 20; event(`${b.n} foi derrotado`, '#ffd23f'); if (p) { premio(p, a, 800, 'O dragão caiu'); if (rnd() < .4) ganhaPet(p, 'dragao'); else tell(p, 'O filhote do ninho fugiu. Tente de novo quando o dragão voltar'); } }
  if (b.mini === 1) morto.cogu = G.t + YEAR * 5;
  if (p && b.k === K.CAVALEIRO && rnd() < .15) addItem(p, 'm', PEROLA);
  if (p && b.k === K.HARPIA && p.alto >= 0 && p.alto < 6 && ++p.alto === 6) premio(p, a, 600, 'Missão do Reino Alto cumprida');
}
function ganhaPet(p, t) { p.pets = p.pets || {}; if (p.pets[t] !== undefined) return tell(p, `${PET_TIPOS[t][0]}: você já tem`); p.pets[t] = 0; tell(p, `Novo pet: ${PET_TIPOS[t][0]}. Chame no painel de pets`); }
// moradores de mapa: andam devagar perto de casa
function regThink(u) {
  if (!u.home) return wander(u, 3);
  if (dist(u.x, u.y, u.home[0], u.home[1]) > 6) return go(u, find(at(u.x, u.y), u.k, j => dist(X(j), Y(j), u.home[0], u.home[1]) < 3, 900), 'voltar') || wander(u, 3);
  u.act = 'andar'; u.w = 20 + rnd() * 60; u.path = null; if (rnd() < .7) return; u.act = ''; return wander(u, 3);
}
const AMULETO_BRUMAS = JEWELRY.push({ n: 'Amuleto das Brumas', ico: 'amulet', slot: 'n', mod: [6, 3, 4, 5, 2, 0], price: 0, leg: 1, col: '#6fe0d0', d: 'Lendário: só o Rei Afogado o carrega' }) - 1;
const PEROLA = MATS.push(['Pérola sombria', 120]) - 1;
PET_TIPOS.fadinha = ['Fada do bosque', 'FADA', 0, 'Cura você aos poucos'];
PET_TIPOS.dragao = ['Filhote de dragão', 'DRAGON', 0, 'Cospe fogo ao seu lado'];

// ---- desenho dos enfeites ----
let decoArt = null;
function decoSprites() {
  const cogu = (c, l) => spr(['.....rrrrrr.....', '...rrrwwrrrrr...', '..rwwrrrrrrwwr..', '.rrwwrrrrrrrrrr.', 'rrrrrrrwwrrrrrrr', 'rrrrrrrwwrrrwwrr', '.llllllllllllll.', '.....bbbbbb.....', '......bbbb......', '......bbbb......', '.....bbbbbb.....'], { r: c, w: '#fff5e4', l, b: '#e8dcc0' });
  const espinho = spr(['.k..k.k.', 'kggkgggk', '.gGggGg.', 'kggkggkk', '.gggGggk', 'kkgkkgk.'], { k: '#d9c9e8', g: '#2c4a38', G: '#4a6a3a' });
  const flor = spr(['.p.', 'pyp', '.p.', '.g.'], { p: '#7fe8ff', y: '#ffffff', g: '#3f9a57' }, false);
  const arvore = spr(['....gggggg....', '..ggllggggg...', '.gllggggggdgg.', 'gglgggggggggdg', 'gggggggggggddg', '.gggdggggdddg.', '..dddttttddd..', '......ttt.....', '......ttt.....', '.....ttTtt....', '....tt.T.tt...'], { l: '#b7e05a', g: '#3f9a57', d: '#1f6a52', t: '#7a5238', T: '#5a3222' });
  const bruxa = spr(['.........k.....', '.......kkkk....', '.....kkkkkkk...', '...kkkkkkkkkk..', '.kkkkkkkkkkkkk.', 'kkkkkkkkkkkkkkk', '..wwwwwwwwwww..', '..wyywwwwwgww..', '..wyywdddwggw..', '..wwwwdddwwww..', '..wwwwdddwwww..'], { k: '#4b2f5e', w: '#6a5a50', y: '#8dff5a', g: '#c04dff', d: '#1c1018' });
  const pilar = spr(['aaaaaa', '.abba.', '.abba.', '.abba.', '.abba.', '.abba.', 'aaaaaa'], { a: '#dfe6f0', b: '#aab4ca' });
  const ninho = spr(['...e..e.....', '..eee.eee...', 't.eeeteeet.t', 'tttttttttttt', '.tttttttttt.'], { e: '#f2e6c0', t: '#8a5a30' });
  const estatua = spr(['..aa..', '.aaaa.', '..aa..', 'aaaaaa', '.aaaa.', '.a..a.', 'bbbbbb'], { a: '#9aa0b2', b: '#5b5f74' });
  return [cogu('#e8404f', '#f2b8a0'), cogu('#8f52c8', '#d79bff'), spr(['.rr.', 'rwrr', '.bb.'], { r: '#e8404f', w: '#fff5e4', b: '#e8dcc0' }), espinho, flor, arvore, bruxa,
    ...[0, 1, 2, 3].map(r => S.build[r][2]), ...[0, 1, 2, 3].map(r => S.castle[r]), S.shop, S.square, pilar, ninho, estatua, ...artePontes(), ...fase6Sprites()];
}
// pontes (8x8): madeira, pedra e corda, cada uma deitada (rio N-S) e em pé (rio L-O)
function artePontes() {
  const P = { m: '#b5763f', M: '#8a5a30', p: '#c9ced8', P: '#8a8fa3', c: '#e8d29a', k: '#4a2f22' };
  const em = rows => rows[0].split('').map((_, x) => rows.map(r => r[x]).join(''));
  return [['kkkkkkkk', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'kkkkkkkk'],
    ['PPPPPPPP', 'PPPPPPPP', 'pppPpppP', 'PPPPPPPP', 'pPpppPpp', 'PPPPPPPP', 'PPPPPPPP', 'PPPPPPPP'],
    ['c..c..c.', 'cccccccc', 'm.mm.mm.', 'm.mm.mm.', 'm.mm.mm.', 'm.mm.mm.', 'cccccccc', 'c..c..c.']].flatMap(r => [spr(r, P, false), spr(em(r), P, false)]);
}
function drawDeco(i, x, y) {
  if (od[i] >= DC.PONTE && od[i] < DC.PONTE + 6) { const s_ = (decoArt || (decoArt = decoSprites()))[od[i]]; cx.fillStyle = '#2f8bbd'; cx.fillRect(x * T, y * T, T, T); if (s_) cx.drawImage(s_, x * T, y * T); return; }
  const d = od[i], s = (decoArt || (decoArt = decoSprites()))[d]; if (!s) return;
  const solto_ = d === DC.ESPINHO, px = x * T + 4 - (s.width >> 1), py = y * T + 8 - s.height;
  if (!solto_) { cx.fillStyle = 'rgba(30,20,60,.22)'; cx.fillRect(px + 1, py + s.height - 2, s.width - 2, 2); }
  cx.drawImage(s, px, py);
  if (d === DC.FLORM || d === DC.COGU2 || d === DC.BRUXA) { const q = (frame / 60 + h2(x, y, 3)) % 1; cx.fillStyle = d === DC.FLORM ? '#bff8ff' : '#e6b0ff'; cx.globalAlpha = 1 - q; cx.fillRect(Math.round(x * T + 4 + Math.sin(q * 9 + x) * 4), Math.round(y * T - q * 14), 1, 1); cx.globalAlpha = 1; }
}
