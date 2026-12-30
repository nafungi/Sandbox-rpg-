// Fase 5: mapas independentes (ilha, floresta mágica, anões, Reino Alto), cidades muradas na superfície, mini-chefes e trilhas de mineração.
// Cada mapa ocupa um bloco MW x MH abaixo do subsolo. Os moradores só existem enquanto há um herói dentro.
// Não usa a tela fora de drawDeco, então também roda em Node.
const MW = 80, MH = 48, NMAPAS = 9;
const MAPAS = ['Ilha das Sombras', 'Floresta da Bruxa', 'Reino sob a Montanha', 'Reino Alto', 'Cidade dos Humanos', 'Cidade dos Elfos', 'Cidade dos Anões', 'Cidade dos Orcs', 'Salão das Divindades'];
const regAt = (x, y) => y < MY ? -1 : ((y - MY) / MH | 0) * 4 + (x / MW | 0);
const regX = n => n % 4 * MW, regY = n => MY + (n >> 2) * MH;
const camadaDe = (x, y) => y >= MY ? 3 + regAt(x, y) : y >= UY ? 1 : y >= SH ? 2 : 0;
const DC = { COGU: 0, COGU2: 1, COGUP: 2, ESPINHO: 3, FLORM: 4, ARVORE: 5, BRUXA: 6, CASA0: 7, CASTELO0: 11, LOJA: 15, FONTE: 16, PILAR: 17, NINHO: 18, ESTATUA: 19, PONTE: 20, PAREDE: 33, ARCOQ: 34, CASAQ: 35, TORREQ: 36, COLUNA: 37, ENTULHO: 38, CASTELOQ: 39, LAJE: 40, VULCAO: 42 }; // 26..32 são da fase6

// ---- montagem ----
function makeMaps() {
  const M = G.mapas = { porta: [], sai: [], trilhas: [], mini: {}, noite: 0, v: 5 };
  units = units.filter(u => u.y < MY);
  for (const n of [0, 1, 2, 3, 8]) montaMapa(n, M);
  for (let n = 0; n < 4; n++) portaSuperficie(n, M);
  trilhasMineracao(M); passagensMontanha(); riosEPontes(); cidadeTick(); terrDirty = true;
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
    reinoCaido(x0, y0, R, set, put); deco(69, 18, DC.ESTATUA); deco(69, 27, DC.ESTATUA); entra = [9, 24]; sai = [7, 24];
  } else if (n === 1) { // floresta da bruxa: o bloco inteiro é mata fechada, com clareiras; casa da bruxa ao norte
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) set(x, y, x < 2 || x > MW - 3 || y < 2 || y > MH - 3 ? TER.PEAK : TER.WOODS);
    for (const [x, y, a, b] of [[40, 24, 10, 7], [40, 11, 8, 5], [29, 28, 7, 5], [52, 18, 6, 5], [19, 14, 7, 4], [62, 33, 7, 5], [16, 34, 6, 4], [64, 11, 6, 4]]) bolha(x, y, a, b, TER.GRASS, .2);
    bolha(52, 33, 5, 3, TER.SHOAL, .1); reta(40, 43, 40, 11, TER.DRY, 0); reta(40, 24, 19, 14, TER.DRY, 0); reta(40, 24, 62, 33, TER.DRY, 0);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if ((x < 2 || x > MW - 3 || y < 2 || y > MH - 3) && R() < .35) deco(x, y, DC.ARVORE);
    espalha(330, OB.OAK, undefined, [TER.WOODS]); espalha(170, OB.PINE, undefined, [TER.WOODS]); espalha(90, OB.DARKTREE, undefined, [TER.WOODS]); espalha(45, OB.DECO, DC.ARVORE, [TER.WOODS]);
    espalha(40, OB.DECO, DC.COGU, [TER.WOODS, TER.GRASS]); espalha(40, OB.DECO, DC.COGU2, [TER.WOODS]); espalha(120, OB.DECO, DC.COGUP, [TER.GRASS, TER.WOODS]); espalha(90, OB.DECO, DC.FLORM, [TER.GRASS]); espalha(25, OB.BUSH, 3, [TER.GRASS]);
    for (let y = 9; y < 44; y++) for (let a = -1; a <= 1; a++) obj[at(x0 + 40 + a, y0 + y)] = 0;
    deco(40, 9, DC.BRUXA); entra = [40, 40]; sai = [40, 43];
  } else if (n === 2) { // reino dos anões: salão com cidade e galerias de minério
    for (let y = 12; y < 40; y++) for (let x = 22; x < 58; x++) set(x, y, TER.CAVE);
    reta(40, 46, 40, 39, TER.CAVE, 2); reta(22, 20, 8, 10, TER.CAVE); reta(8, 10, 8, 38, TER.CAVE); reta(8, 38, 22, 32, TER.CAVE); reta(58, 20, 72, 10, TER.CAVE); reta(72, 10, 72, 38, TER.CAVE); reta(72, 38, 58, 32, TER.CAVE);
    for (const [x, y] of [[8, 24], [8, 10], [72, 24], [72, 38]]) bolha(x, y, 5, 4, TER.CAVE);
    for (let k = 0; k < 70; k++) { const lado = R() < .5 ? 8 : 72, x = lado + (R() * 9 - 4 | 0), y = 7 + (R() * 34 | 0); put(x, y, OB.ORE, pick([1, 2, 2, 3], R)); }
    espalha(30, OB.CRYSTAL, undefined, [TER.CAVE]);
    espalha(22, OB.ORE, () => pick([1, 2, 3], R), [TER.CAVE]); // mais minério nas galerias
    espalha(16, OB.DECO, DC.COGU2, [TER.CAVE]); espalha(12, OB.DECO, DC.PILAR, [TER.CAVE]); espalha(8, OB.BONES, undefined, [TER.CAVE]); // cogumelos, pilares e ossos de antigos mineiros
    for (const [x, y] of [[26, 17], [32, 17], [48, 17], [54, 17], [26, 34], [32, 34], [48, 34], [54, 34]]) deco(x, y, DC.CASA0 + 2);
    deco(40, 16, DC.CASTELO0 + 2); deco(33, 26, DC.LOJA); deco(47, 26, DC.ESTATUA); put(40, 26, OB.WELL);
    for (const x of [23, 31, 49, 57]) { put(x, 13, OB.TORCH); put(x, 38, OB.TORCH); }
    for (let y = 20; y < 45; y++) put(40, y, OB.ROAD);
    for (const [x, y] of [[25, 23], [55, 23], [25, 29], [55, 29], [29, 14], [35, 14], [45, 14], [51, 14], [29, 37], [35, 37], [45, 37], [51, 37], [6, 24], [74, 24]]) deco(x, y, DC.CASA0 + 2); // mais casas
    for (const [x, y, id] of [[29, 22, 43], [51, 22, 43], [28, 30, 43], [36, 31, 44], [44, 31, 44], [52, 30, 44], [37, 19, 45], [43, 19, 45], [38, 34, 45], [42, 34, 45], [30, 26, DC.PILAR], [50, 26, DC.PILAR], [34, 20, DC.ESTATUA], [46, 20, DC.ESTATUA]]) deco(x, y, id);
    // Forja Abissal: sala distante ao norte, alcançada pela galeria oeste
    reta(8, 10, 8, 5, TER.CAVE); reta(8, 5, 31, 5, TER.CAVE); bolha(42, 6, 13, 4, TER.CAVE, .1);
    for (const x of [33, 39, 45, 51]) { deco(x, 3, 45); deco(x, 9, x % 2 ? DC.PILAR : 45); }
    for (const [x, y] of [[50, 6], [53, 5], [36, 8], [48, 9]]) put(x, y, OB.BONES);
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
  }
  // ninguém nasce em cima da saída
  for (const [x, y] of [entra, sai]) { const i = at(x0 + x, y0 + y); if (!walk(i, 0)) set(x, y, n === 2 ? TER.CAVE : TER.DRY); obj[i] = 0; }
  const s = at(x0 + sai[0], y0 + sai[1]); obj[s] = OB.PORTAL; od[s] = 8 + n;
  M.sai[n] = [x0 + entra[0], y0 + entra[1]];
}
// o reino que caiu em volta do trono do Rei Afogado: castelo, avenida, muralha rachada e bairros em ruínas
function reinoCaido(x0, y0, R, set, put) {
  const terra = (x, y) => [TER.GRASS, TER.WOODS, TER.SWAMP, TER.GRAVE, TER.DRY, TER.SAND, TER.CAVE].includes(ter[at(x0 + x, y0 + y)]);
  const piso = (x, y, p) => { if (terra(x, y) && R() < p) { set(x, y, TER.DRY); put(x, y, OB.DECO, DC.LAJE + (R() < .3)); } }; // calçamento antigo
  const ruina = (x, y, id) => { if (terra(x, y)) put(x, y, OB.DECO, id); };
  for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++) if (Math.hypot(x / 8, y / 6) < 1) piso(64 + x, 23 + y, .92); // pátio do trono
  for (let x = 10; x < 57; x++) for (let a = -1; a <= 1; a++) piso(x, Math.round(24 - (x - 9) / 28) + a, a ? .45 : .9); // avenida real
  for (const [cx_, cy_] of [[21, 19], [31, 30], [34, 17], [44, 15], [47, 31]]) { // bairros
    for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) if (terra(cx_ + x, cy_ + y)) { const j = at(x0 + cx_ + x, y0 + cy_ + y); obj[j] = 0; piso(cx_ + x, cy_ + y, .35); }
    for (const [x, y, id] of [[-3, -2, DC.CASAQ], [2, -2, DC.CASAQ], [-1, 2, DC.CASAQ], [4, 1, DC.PAREDE], [-5, 0, DC.PAREDE], [3, 3, DC.ARCOQ], [0, -3, DC.COLUNA], [-4, 3, DC.ENTULHO], [1, 0, DC.ENTULHO], [5, -2, DC.ENTULHO]]) ruina(cx_ + x, cy_ + y, id);
  }
  for (let y = 9; y <= 39; y += 2) if ((y < 20 || y > 26) && R() < .8) ruina(55, y, R() < .75 ? DC.PAREDE : DC.ENTULHO); // muralha
  ruina(55, 19, DC.TORREQ); ruina(55, 27, DC.TORREQ);
  for (let x = 37; x <= 53; x += 4) for (const s of [-3, 3]) ruina(x, 23 + s, R() < .6 ? DC.COLUNA : DC.ENTULHO);
  for (const [x, y, id] of [[65, 18, DC.CASTELOQ], [59, 17, DC.TORREQ], [71, 20, DC.TORREQ], [60, 28, DC.ARCOQ], [68, 29, DC.PAREDE], [58, 20, DC.COLUNA], [58, 27, DC.COLUNA]]) ruina(x, y, id);
  for (let k = 0; k < 45; k++) ruina(12 + (R() * 60 | 0), 9 + (R() * 30 | 0), R() < .8 ? DC.ENTULHO : DC.PAREDE);
}
// entulho em volta do castelo destruído que leva à ilha
function ruinaPorta(i) {
  if (i === undefined) return;
  disc(X(i), Y(i), 4, j => { const d = dist(X(j), Y(j), X(i), Y(i)); if (d < 2.5 || ter[j] < 3 || obj[j] && obj[j] !== OB.DARKTREE || rnd() > .4) return; obj[j] = OB.DECO; od[j] = pick([DC.ENTULHO, DC.ENTULHO, DC.PAREDE, DC.COLUNA]); });
  redraw(X(i), Y(i), 6);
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
  } else if (n === 1) { // um trecho de mata fechada: pisar no meio dela leva ao mapa da bruxa
    i = achaTile(j => conta(X(j), Y(j), 4, [TER.WOODS]) > 20); if (i < 0) i = achaTile(() => true);
    if (i >= 0) mataDaBruxa(i);
  } else { // ao pé da montanha: anões onde há mais morro, Reino Alto junto aos picos mais altos
    let melhor = 0; for (let t = 0; t < 5000; t++) { const j = rnd() * W * SH | 0; if (!chaoLivre(j)) continue; const s = n === 2 ? conta(X(j), Y(j), 2, [TER.HILL]) : conta(X(j), Y(j), 6, [TER.PEAK]); if (s > melhor) { melhor = s; i = j; } }
    if (i < 0) i = achaTile(() => true);
  }
  if (i < 0) return;
  if (n > 1) limpaVolta(i, 1);
  obj[i] = OB.PORTAL; od[i] = n; M.porta[n] = i; if (!n) ruinaPorta(i); if (n === 1) enfeitaBruxa(); redraw(X(i), Y(i), 6);
}
function mataDaBruxa(i) {
  const cxx = X(i), cyy = Y(i);
  disc(cxx, cyy, 10, j => {
    if (ter[j] < 3 || ter[j] === TER.HILL || ter[j] === TER.PEAK || own[j] || obj[j] === OB.CAMP || obj[j] === OB.HOUSE || obj[j] === OB.STAIRS) return;
    const d = dist(X(j), Y(j), cxx, cyy), r = rnd(); ter[j] = TER.WOODS; obj[j] = 0; od[j] = rnd() * 250;
    if (d < 2.5) { if (r < .25) { obj[j] = OB.DECO; od[j] = DC.COGUP; } }
    else if (r < .5) obj[j] = pick([OB.OAK, OB.OAK, OB.PINE]);
    else if (r < .6) { obj[j] = OB.DECO; od[j] = pick([DC.COGU, DC.COGU2, DC.ARVORE]); }
    else if (r < .7) { obj[j] = OB.DECO; od[j] = DC.COGUP; }
  });
  redraw(cxx, cyy, 12);
}
// ---- cidades: muralha em volta da vila e castelo no meio; o tamanho acompanha a população do reino ----
const muroR = v => v.raio || MURO_R;
const noCastelo = (dx, dy) => Math.abs(dx) <= 4 && dy >= -7 && dy <= 1;
function enfeitaCidade(v, pop) {
  const R = muroR(v), quer = Math.max(8, Math.min(70, Math.round(pop / 4))), marcaF = 100000 + R * 100 + quer + ([0, 2, 3, 1][v.r] || 0) * 100000; // refaz quando a forma da muralha muda
  if (v.feito === marcaF) return; v.feito = marcaF;
  const vx = v.x | 0, vy = v.y | 0, loja = shopSpot(v), tav = tavernSpot(v);
  const livre = j => ter[j] >= 3 && ter[j] <= 7 && !fire[j] && (!own[j] || own[j] === v.id);
  const solto_ = j => !obj[j] || isTree(obj[j]) || obj[j] === OB.FLOWER || obj[j] === OB.BUSH || obj[j] === OB.ROCK;
  const casa = j => obj[j] === OB.HOUSE || obj[j] === OB.DECO && od[j] >= DC.CASA0 && od[j] < DC.CASA0 + 4;
  const longeLoja = j => [loja, tav].every(s => s < 0 || Math.abs(X(j) - X(s)) > 2 || Math.abs(Y(j) - Y(s)) > 1);
  let casas = 0; const lotes = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const h = formaMuro(v.r, dx, dy); if (Math.round(h) > R || !inside(vx + dx, vy + dy) || vy + dy >= SH) continue; const j = at(vx + dx, vy + dy);
    if (casa(j)) casas++;
    const borda = Math.round(h) === R;
    if (borda || noCastelo(dx, dy) && (dx || dy)) { if (isTree(obj[j]) || obj[j] === OB.FLOWER || obj[j] === OB.BUSH || obj[j] === OB.DECO) obj[j] = 0; continue; }
    if ((Math.abs(dx) <= 1 || Math.abs(dy) <= 1) && (dx || dy)) { if ((!dx || !dy) && livre(j) && solto_(j)) { obj[j] = OB.ROAD; od[j] = 0; } continue; }
    if (h <= R - 2 && (dx + 64) % 4 === 3 && (dy + 63) % 3 === 0) lotes.push(j);
  }
  lotes.sort((a, b) => dist(X(a), Y(a), vx, vy) - dist(X(b), Y(b), vx, vy));
  for (const j of lotes) { if (casas >= quer) break; if (livre(j) && solto_(j) && roomy(j) && longeLoja(j)) { obj[j] = OB.DECO; od[j] = DC.CASA0 + (v.r < 4 ? v.r : 0); own[j] = v.id; casas++; } }
  for (let dy = 1 - R; dy < R; dy++) for (let dx = 1 - R; dx < R; dx++) {
    if (formaMuro(v.r, dx, dy) > R - 1 || !inside(vx + dx, vy + dy) || vy + dy >= SH || noCastelo(dx, dy) || Math.abs(dx) <= 1 || Math.abs(dy) <= 1) continue;
    const j = at(vx + dx, vy + dy), r = h2(vx + dx, vy + dy, 41);
    if (obj[j] || !livre(j) || !longeLoja(j) || casa(j - 1) || casa(j + 1)) continue;
    if (r < .17) obj[j] = h2(vx + dx, vy + dy, 42) < .65 ? OB.OAK : OB.PINE; else if (r < .27) obj[j] = OB.FLOWER; else if (r < .31) { obj[j] = OB.BUSH; od[j] = 0; } else continue;
    od[j] = h2(vx + dx, vy + dy, 43) * 250;
  }
  terrDirty = true; redraw(vx, vy, R + 2);
}
// cidade e vila não têm cemitério nem pântano dentro (nem o covil que os povoa)
function limpaBiomas(v) {
  const R = muroR(v) + 2, vx = v.x | 0, vy = v.y | 0; if (vy >= SH) return; let mudou = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (formaMuro(v.r, dx, dy) > R && Math.hypot(dx, dy) > R || !inside(vx + dx, vy + dy) || vy + dy >= SH) continue; const j = at(vx + dx, vy + dy);
    if (ter[j] !== TER.GRAVE && ter[j] !== TER.SWAMP) continue;
    ter[j] = TER.GRASS; mudou = 1; if (obj[j] === OB.TOMB || obj[j] === OB.BONES || obj[j] === OB.REED || obj[j] === OB.DARKTREE) obj[j] = 0;
  }
  (G.lairs || []).forEach((l, n) => { if (!l.off && l.b !== 1 && dist(l.x, l.y, vx, vy) <= R + 3) { l.off = 1; units = units.filter(u => u.lair !== n + 1); } });
  if (mudou) { terrDirty = true; redraw(vx, vy, R + 2); }
}
// nem montanha dentro nem em volta. Limpa uma vez por tamanho de vila: o que o Criador pintar depois fica
function limpaMontes(v) {
  const R = muroR(v) + 4, vx = v.x | 0, vy = v.y | 0; if (vy >= SH || v.semMonte >= R) return; v.semMonte = R; let mudou = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (Math.hypot(dx, dy) > R || !inside(vx + dx, vy + dy) || vy + dy >= SH) continue; const j = at(vx + dx, vy + dy);
    if (ter[j] !== TER.HILL && ter[j] !== TER.PEAK || (G.marcos.length || G.saga) && ter[j] === TER.PEAK) continue; // no mapa principal os picos ficam
    ter[j] = TER.GRASS; mudou = 1; if (obj[j] === OB.ROCK) obj[j] = 0;
  }
  if (mudou) { terrDirty = true; redraw(vx, vy, R + 2); }
}
function cidadeTick() {
  const reino = {}; for (const v of vils.values()) reino[v.r] = (reino[v.r] || 0) + (v.pop || 0);
  for (const v of vils.values()) {
    if (!cidade(v)) { limpaBiomas(v); limpaMontes(v); continue; }
    const alvo = Math.max(8, Math.min(16, Math.round(6 + Math.sqrt(reino[v.r] || 0) * .6)));
    if (!v.raio || alvo > v.raio || alvo < v.raio - 2) v.raio = alvo;
    limpaBiomas(v); limpaMontes(v); enfeitaCidade(v, reino[v.r] || 0);
  }
}
// jogos salvos antes: tira os portais de cidade e refaz a floresta da bruxa
function mapasV2(M) {
  M.v = 2; const troca = [1, 4, 5, 6, 7];
  for (let n = 4; n < 8; n++) { const i = M.porta[n]; if (i !== undefined && obj[i] === OB.PORTAL) obj[i] = 0; delete M.porta[n]; }
  units = units.filter(u => !(u.reg && troca.includes(u.reg - 1)));
  const j = M.porta[1];
  for (const u of units) if (u.y >= MY && troca.includes(regAt(u.x, u.y))) {
    const n = regAt(u.x, u.y), v = vils.get(n === 4 && G.central ? G.central.v : n >= 4 && G.realms[n - 4] && G.realms[n - 4].cap) || vils.values().next().value;
    if (n === 1 && j !== undefined) { u.x = X(j) + .5; u.y = Y(j) + 7.5; } else if (v) { u.x = v.x + .5; u.y = v.y + 2.5; }
    u.path = null; u.foe = 0; u.fora = 0;
  }
  montaMapa(1, M);
  if (j !== undefined) { disc(X(j), Y(j), 6, k => { if (obj[k] === OB.DECO && od[k] === DC.ESPINHO) obj[k] = 0; }); mataDaBruxa(j); obj[j] = OB.PORTAL; od[j] = 1; }
  for (const n of [0, 2, 3, 8]) for (let y = regY(n); y < regY(n) + MH; y++) for (let x = regX(n); x < regX(n) + MW; x++) if (obj[at(x, y)] === OB.PORTAL) od[at(x, y)] = 8 + n;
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
// locais para subir nas montanhas: corredores retos de 2 a 12 tiles de montanha, de um lado ao outro da serra
function passagensMontanha() {
  const monte = j => ter[j] === TER.HILL || ter[j] === TER.PEAK;
  for (let t = 0, feitas = 0; t < 6000 && feitas < 4; t++) {
    const i = rnd() * W * SH | 0, x = X(i), y = Y(i);
    if (x < 6 || y < 6 || x > W - 7 || y > SH - 7 || !(ter[i] >= 4 && ter[i] <= 7) || vilNear(x, y, 14)) continue;
    const [a, b] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    let s = 1; while (s < 16 && monte(at(x + a * s, y + b * s))) s++;
    const n = s - 1; if (n < 2 || n > 12 || s >= 16) continue;
    const fim = at(x + a * s, y + b * s); if (!(ter[fim] >= 3 && ter[fim] <= 7)) continue;
    for (let k = 1; k < s; k++) { const j = at(x + a * k, y + b * k); if (fire[j]) continue; ter[j] = TER.DRY; obj[j] = 0; od[j] = rnd() * 250; }
    redraw(x + a * (s >> 1), y + b * (s >> 1), 14); feitas++;
  }
}
function minerio(x, y) { let q = 0; disc(x, y, 2, j => { if (q < 4 && ter[j] === TER.DRY && !obj[j] && rnd() < .5) { obj[j] = OB.ORE; od[j] = pick([2, 2, 3]); q++; } }); }

// rios da montanha ao mar, com pontes de madeira, pedra e corda (também completa mundos já salvos)
function riosEPontes() {
  const M = G.mapas; M.rios = 1; let feitos = 0, pontes = 0;
  const proibido = (x, y) => { if (x < 3 || y < 3 || x > W - 4 || y > SH - 4) return true; const i = at(x, y), o = obj[i]; return own[i] || o === OB.HOUSE || o === OB.CAMP || o === OB.STAIRS || o === OB.PORTAL || o === OB.DECO || o >= OB.HOSPITAL && o <= OB.WELL || !!vilNear(x, y, 10) || M.porta.some(p => p !== undefined && dist(x, y, X(p), Y(p)) < 7) || (G.dens || []).some(d => dist(x, y, d.x, d.y) < 5); };
  for (let t = 0; t < 3000 && feitos < (G.saga ? 0 : G.shape === 'principal' ? 7 : 5); t++) {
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
      ultima = k; pontes++; break; // uma ponte por rio: antes saíam várias lado a lado
    }
    for (const [a, b] of passos) redraw(a, b, 3);
    feitos++;
  }
  consertaPontes(); terrDirty = true;
}
// toda ponte precisa de duas margens alcançáveis a pé: abre passagem na montanha ou, se não der, tira a ponte
function consertaPontes() {
  G.mapas.pontes = 2;
  const ponte = i => obj[i] === OB.DECO && od[i] >= DC.PONTE && od[i] < DC.PONTE + 6;
  const amplo = i => { const visto = new Set([i]), fila = [i]; for (let k = 0; k < fila.length && fila.length < 150; k++) for (let d = 0; d < 4; d++) { const x = X(fila[k]) + DX[d], y = Y(fila[k]) + DY[d], j = at(x, y); if (inside(x, y) && y < SH && !visto.has(j) && !ponte(j) && walk(j, 0)) { visto.add(j); fila.push(j); } } return fila.length >= 150; };
  const margem = (x, y, dx, dy) => { const ini = at(x, y); for (let s = 0; s < 14; s++, x += dx, y += dy) { const j = at(x, y); if (!inside(x, y) || y >= SH || ter[j] <= 2 || ponte(j)) return false; if (!walk(j, 0)) { ter[j] = TER.SAND; obj[j] = 0; redraw(x, y, 1); } if (walk(ini, 0) && amplo(ini)) return true; } return false; };
  for (let i = 0; i < W * SH; i++) {
    if (!ponte(i)) continue;
    const dx = (od[i] - DC.PONTE) & 1 ? 0 : 1, dy = 1 - dx, x = X(i), y = Y(i), outro = at(x + dx, y + dy);
    if (!ponte(outro)) continue;
    if (margem(x - dx, y - dy, -dx, -dy) && margem(x + 2 * dx, y + 2 * dy, dx, dy)) continue;
    for (const j of [i, outro]) { ter[j] = TER.SHOAL; obj[j] = 0; redraw(X(j), Y(j), 1); }
  }
  terrDirty = true;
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
  const M = G.mapas;
  if (n === 0) {
    for (const [x, y] of [[22, 20], [30, 30], [42, 16], [52, 30], [60, 18]]) bando(n, K.GHOST, 2, x, y, { n: 'Espectro das Brumas' });
    for (const [x, y] of [[36, 26], [48, 22], [58, 28]]) bando(n, K.CAVALEIRO, 2, x, y);
  } else if (n === 1) {
    M.irritou = 0;
    for (const [x, y] of [[29, 27], [52, 19], [30, 16]]) bando(n, K.GOBLIN, 3, x, y);
    for (const [x, y] of [[19, 14], [62, 33], [16, 34]]) bando(n, K.GOBLIN, 2, x, y);
    for (const [x, y] of [[46, 34], [32, 20], [50, 26], [64, 11]]) bando(n, K.FADA, 2, x, y);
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
  }
  chefesDoMapa(n);
}
// chefes de cada mapa. Menores voltam em 5 min e grandes em 10 min (a 1×: 1 min = 10 anos)
const VOLTA_MENOR = YEAR * 50, VOLTA_MAIOR = YEAR * 100;
function chefesDoMapa(n) {
  const morto = G.mapas.morto || (G.mapas.morto = {});
  for (const [mapa, id, k, x, y, nome, vida, o, marca] of [
    [0, 'rei', 'SOBERANO', 65, 22, 'Diego, o Rei Afogado', 1.6, { ilha: 1 }, 'ilha'], [1, 'cogu', 'COGUMELO', 55, 24, 'Cogumelo Colossal', 1.2, { mini: 1 }, 'mini'],
    [1, 'bruxa', 'BRUXA', 40, 13, 'Morwenna, a bruxa', 1.5, { bruxa: 1 }, 'bruxa'], [3, 'dragao', 'DRAGON', 64, 36, 'Dragão Ancião', 2.4, { anciao: 1 }, 'anciao'], [2, 'colosso', 'DEMON', 43, 6, 'Balbog, o Colosso das Cinzas', 1, { abis: 1 }, 'abis']])
    if (mapa === n && !(morto[id] > G.t) && !units.some(u => u.reg === n + 1 && u[marca] && u.hp > 0)) { delete morto[id]; chefe(n, K[k], x, y, nome, vida, o); }
}
const heroisEm = () => { const s = new Set(); for (const u of units) if (u.pl && u.hp > 0 && u.y >= MY) s.add(regAt(u.x, u.y)); if (G.olha !== undefined) s.add(G.olha); return s; };
const povoado = n => units.some(u => u.reg === n + 1);
function esvazia(ativos) { const antes = units.length; units = units.filter(u => !u.reg || ativos.has(u.reg - 1)); if (G.inv && G.inv.dentro !== undefined && !ativos.has(G.inv.dentro)) delete G.inv.dentro; if (units.length !== antes) index(); }

// ---- entrar e sair (chamado por gate em deep.js) ----
const RAIO_PORTA = [2.5, 4, 1.6, 1.6]; // quão perto pisar para entrar em cada mapa
function passaMapa(p, u, i) {
  const M = G.mapas; if (!M) return;
  if (u.y >= MY) {
    if (obj[i] !== OB.PORTAL) return; u.gate = G.t + 40;
    const n = regAt(u.x, u.y), j = M.porta[n], volta = n === 8 && p.ad && p.ad.volta;
    if (volta) teleport(u, volta[0], volta[1]); else if (j === undefined) { const v = vils.values().next().value; if (v) teleport(u, v.x, v.y); }
    else { const r = RAIO_PORTA[n] + 1, q = find(j, 0, k => walk(k, 0) && dist(X(k), Y(k), X(j), Y(j)) > r, 600), k = q ? q[q.length - 1] : j; teleport(u, X(k), Y(k)); }
    u.fora = 0; esvazia(heroisEm()); tell(p, 'Você volta ao mundo'); return true;
  }
  const n = [0, 1, 2, 3].find(k => M.porta[k] !== undefined && dist(u.x, u.y, X(M.porta[k]) + .5, Y(M.porta[k]) + .5) <= RAIO_PORTA[k]);
  if (n === undefined) { u.fora = 1; return; }
  if (!u.fora) return; // só entra quem chega de fora
  u.fora = 0; u.gate = G.t + 40; const [x, y] = M.sai[n];
  if (!povoado(n)) popula(n);
  teleport(u, x, y); index(); puff(u.x, u.y - .5, '#b7f0ff', 16, 1.5);
  tell(p, `Você entrou: ${MAPAS[n]}`);
  if (n === 3 && !(p.alto >= 0)) { p.alto = 0; tell(p, 'Missão do Reino Alto: derrote 6 harpias'); }
  return true;
}

// ---- combates especiais, recompensas e mini-chefes ----
const MINIS = [ // id, criatura, nome, chão, só de noite, chance, força
  ['sapo', 'SAPO', 'Sapo Gigante', [TER.SWAMP], 1, .4, 1.3], ['fantasma', 'CAVFANTASMA', 'Cavaleiro Fantasma', [TER.GRAVE], 1, .4, 1.3],
  ['lobo', 'LOBOG', 'Lobo Gigante', [TER.WOODS], 0, 1, 1.2], ['ente', 'ENTE', 'Ente Ancião', [TER.DARK], 0, 1, 1.2], ['escorpiao', 'ESCORPIAO', 'Escorpião Gigante', [TER.SAND], 0, 1, 1.2],
  ['yeti', 'YETI', 'Ieti', [TER.SNOW], 0, 1, 1.2], ['javali', 'JAVALI', 'Javali Colossal', [TER.DRY, TER.GRASS], 0, 1, 1]
];
function minisTick() {
  const M = G.mapas, noite = nightness() > 0;
  for (const [id, k, nome, ts, soNoite, chance, forca] of MINIS) {
    const u = units.find(w => w.mini === id && w.hp > 0);
    if (u) { M.mini[id] = G.t + VOLTA_MENOR; if (soNoite && !noite && !u.foe) u.hp = 0, u.porPL = 1, M.mini[id] = 0; continue; } // o relógio de 5 min começa quando ele cai
    if (soNoite && !noite || G.t < (M.mini[id] || 0)) continue;
    for (let t = 0; t < 900; t++) {
      const i = rnd() * W * SH | 0, x = X(i), y = Y(i);
      if (!ts.includes(ter[i]) || own[i] || vilNear(x, y, 22) || conta(x, y, 2, ts) < 8 || units.some(w => w.pl && dist(w.x, w.y, x, y) < 16)) continue;
      const m = spawn(K[k], x, y, { n: nome, boss: 1, mini: id, home: [x, y], age: 2 }); m.pow = (m.pow || 1) * forca; m.hp = maxHp(m); M.mini[id] = G.t + VOLTA_MENOR; break;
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
    if (u.abis && u.hp > 0) colossoTick(u);
    if ((u.mini || u.abis) && u.home && u.foe && dist(u.x, u.y, u.home[0], u.home[1]) > 12) { u.foe = 0; u.path = null; u.x = u.home[0] + .5; u.y = u.home[1] + .5; }
    if (u.bruxa && u.hp > 0) { if ((G.t + u.id) % 10 === 0) { const z = u.zona; if (z && G.t >= z.t) chefeFase(u); else bruxaGolpe(u); } }
  }
  if (G.t % 20 === 0) { const ativos = heroisEm(); esvazia(ativos); for (const n of ativos) if (!povoado(n)) popula(n); else chefesDoMapa(n); }
  if (G.t % 100 === 0) cidadeTick();
  if (G.t % 200 === 0) minisTick();
  if (G.t % (YEAR * 8) === 0) for (const [, , x, y] of G.mapas.trilhas) minerio(x, y);
}
function mapasMorte(a, b) {
  const M = G.mapas; if (!M) return;
  const morto = M.morto || (M.morto = {}), p = a.pl && PL.get(a.pl);
  if (b.bruxa) { morto.bruxa = G.t + VOLTA_MAIOR; event(`${b.n} foi derrotada`, '#8dff9a'); if (p) { premio(p, a, 500, 'A bruxa caiu'); if (rnd() < .5) ganhaPet(p, 'fadinha'); else tell(p, 'Nenhum pet desta vez. A bruxa volta um dia'); } }
  if (b.ilha) { morto.rei = G.t + VOLTA_MAIOR; event('Diego voltou às profundezas', '#8dd0c0'); if (p) { premio(p, a, 800, 'Diego caiu'); if (gainGear(p, a, 'j', AMULETO_BRUMAS)) tell(p, 'Você achou o Amuleto das Brumas'); addItem(p, 'm', PEROLA); if (gainGear(p, a, 'w', ESPADA_REI)) tell(p, 'Você achou a Espada do Rei Afogado'); else tell(p, 'A Espada do Rei Afogado ficou para trás: sua mochila está cheia'); } }
  if (b.anciao) { morto.dragao = G.t + VOLTA_MAIOR; event(`${b.n} foi derrotado`, '#ffd23f'); if (p) { premio(p, a, 800, 'O dragão caiu'); if (rnd() < .4) ganhaPet(p, 'dragao'); else tell(p, 'O filhote do ninho fugiu. Tente de novo quando o dragão voltar'); } }
  if (b.abis) colossoCaiu(a, b);
  if (b.mini === 1) morto.cogu = G.t + VOLTA_MENOR;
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
const AMULETO_BRUMAS = JEWELRY.push({ n: 'Amuleto das Brumas', ico: 'amulet', slot: 'n', mod: [6, 3, 4, 5, 2, 0], price: 0, leg: 1, col: '#6fe0d0', d: 'Lendário: só Diego o carrega' }) - 1;
const PEROLA = MATS.push(['Pérola sombria', 120]) - 1;
PET_TIPOS.fadinha = ['Fada do bosque', 'FADA', 0, 'Cura você aos poucos'];
PET_TIPOS.dragao = ['Filhote de dragão', 'DRAGON', 0, 'Cospe fogo ao seu lado'];

// ---- desenho dos enfeites ----
let decoArt = null;
// estruturas das passagens: od 0-3 na superfície, 8+mapa na saída de cada um
const portaArt = {};
function estrutura(k) {
  if (portaArt[k]) return portaArt[k];
  if (!k) return portaArt[k] = casteloRuina(true);
  const c = document.createElement('canvas'); c.width = 24; c.height = 28; const g = c.getContext('2d'), b = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const bloco = (col, x, y, w, h) => { b(OUT, x - 1, y - 1, w + 2, h + 2); b(col, x, y, w, h); b('rgba(255,255,255,.25)', x, y, w, 1); };
  if (k === 2 || k === 10) { // portão de pedra dos anões
    bloco('#6e6a7e', 2, 10, 20, 17); bloco('#8a8598', 5, 6, 14, 4); bloco('#1c1018', 7, 15, 10, 12); for (const x of [3, 19]) { bloco('#aaa3bd', x, 11, 2, 16); b('#ffb02e', x, 8, 2, 3); } b('#ffd23f', 11, 8, 2, 2);
  } else if (k === 3 || k === 11) { // escadaria para as nuvens
    for (let s = 0; s < 6; s++) bloco('#dfe6f0', 3 + s * 2, 25 - s * 4, 18 - s * 4 + 2, 3); b('#ffffff', 4, 1, 16, 5); b('#ffffff', 7, 0, 9, 8); b('#c4e4fa', 4, 5, 16, 1);
  } else if (k === 8) { // barco da volta
    bloco('#8a5a30', 4, 22, 16, 4); bloco('#b5763f', 2, 20, 20, 2); b(OUT, 11, 6, 2, 14); bloco('#e8dcc0', 13, 7, 7, 9);
  } else if (k === 9) { // placa no fim da trilha
    bloco('#8a5a30', 11, 15, 2, 12); bloco('#b5763f', 4, 12, 16, 7); b('#4a2f22', 6, 15, 10, 1); b('#4a2f22', 14, 14, 1, 3);
  } else { // arco de ruínas
    bloco('#9aa0b2', 3, 9, 4, 18); bloco('#9aa0b2', 17, 9, 4, 18); bloco('#9aa0b2', 5, 5, 14, 4); b('#6fe0d0', 11, 6, 2, 2); b('#3f9a57', 3, 12, 2, 5); b('#3f9a57', 16, 8, 3, 2);
  }
  return portaArt[k] = c;
}
// casinha da bruxa no meio da mata: marca onde fica o acesso ao mapa dela
let casaBruxa_ = null;
function casaBruxa() {
  return casaBruxa_ || (casaBruxa_ = tela(32, 32, b => {
    b(OUT, 21, 3, 6, 12); b('#6a6f84', 22, 4, 4, 10); // chaminé
    for (let n = 0; n < 13; n++) { const w = 4 + n * 2 + (n > 10 ? 4 : 0), x = 16 - (w >> 1) - (n < 4 ? 4 - n : 0); b(OUT, x - 1, 3 + n, w + 2, 2); } // chapéu torto
    for (let n = 0; n < 13; n++) { const w = 4 + n * 2 + (n > 10 ? 4 : 0), x = 16 - (w >> 1) - (n < 4 ? 4 - n : 0); b(n % 4 === 3 ? '#35204a' : '#6a3f86', x, 3 + n, w, 1); }
    b(OUT, 5, 16, 22, 16); b('#6a5a50', 6, 16, 20, 15); for (const y of [19, 23, 27]) b('#4a3d38', 6, y, 20, 1);
    b(OUT, 12, 20, 8, 12); b('#2a1420', 13, 21, 6, 10); b('#8dff5a', 17, 26, 1, 1); // porta
    for (const x of [7, 21]) { b(OUT, x - 1, 20, 6, 6); b('#8dff5a', x, 21, 4, 4); b(OUT, x + 2, 21, 1, 4); }
  }));
}
function drawPorta(i, x, y) { const k = od[i] & 31; if (k === 1) { const s = casaBruxa(), px = x * T + 4 - 16, py = y * T + 8 - 32; cx.fillStyle = 'rgba(30,20,60,.3)'; cx.fillRect(px + 4, py + 30, 24, 3); cx.drawImage(s, px, py); for (let n = 0; n < 3; n++) { const q = (frame / 90 + n / 3) % 1; cx.globalAlpha = 1 - q; cx.fillStyle = '#c9a6e8'; cx.fillRect(Math.round(px + 23 + Math.sin(q * 7 + n) * 3), Math.round(py + 3 - q * 16), 2, 2); } cx.globalAlpha = 1; return; } const s = estrutura(k); cx.drawImage(s, x * T + 4 - (s.width >> 1), y * T + 8 - s.height); }
// ruínas do reino caído: pedra quebrada, musgo e entulho
function tela(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), b = (col, x, y, l, a) => { g.fillStyle = col; g.fillRect(x, y, l, a); };
  // parede com o topo quebrado: cada faixa de 2px termina numa altura própria
  const muro = (x, base, alturas) => alturas.forEach((a, n) => { const px = x + n * 2; b(OUT, px - 1, base - a - 1, 4, a + 2); }) || alturas.forEach((a, n) => { const px = x + n * 2; b('#8f95a8', px, base - a, 2, a); b('#c3c8d6', px, base - a, 2, 1); for (let y = base - 4; y > base - a; y -= 4) b('#6a6f84', px, y, 2, 1); if (n % 3 === 1) b('#3f9a57', px, base - a + 1, 1, 3); });
  const pedra = (x, y, l = 3) => { b(OUT, x - 1, y - 1, l + 2, 4); b('#8f95a8', x, y, l, 2); b('#c3c8d6', x, y, l - 1, 1); };
  pinta(b, muro, pedra); return c;
}
function casteloRuina(brilho) {
  return tela(48, 40, (b, muro, pedra) => {
    muro(4, 37, [30, 32, 27, 29, 22]); muro(34, 37, [13, 17, 12, 19, 15]); // torre em pé e torre caída
    muro(14, 37, [18, 16, 19, 12, 9, 14, 13, 8, 11, 7]);
    b(OUT, 18, 25, 12, 12); b(OUT, 20, 22, 8, 3); b(brilho ? '#2a8f96' : '#1c1018', 20, 25, 8, 12); if (brilho) { b('#6fe0d0', 22, 27, 4, 9); b('#dffff8', 23, 30, 2, 4); }
    b(OUT, 7, 14, 3, 5); b(OUT, 7, 25, 3, 5); b(OUT, 40, 27, 3, 4);
    b('#4a3a5a', 12, 9, 1, 14); b('#2f7a8a', 13, 10, 5, 5); b('#2f7a8a', 13, 15, 2, 3); b('#ffd23f', 14, 11, 2, 2); // estandarte rasgado
    for (const [x, y, l] of [[2, 36, 4], [13, 37, 3], [31, 36, 5], [42, 37, 3], [27, 38, 3], [38, 34, 3]]) pedra(x, y, l);
  });
}
function artesRuina() {
  return [
    tela(14, 14, (b, muro, pedra) => { muro(2, 12, [9, 11, 7, 8, 4]); pedra(10, 11); }),
    tela(18, 18, (b, muro, pedra) => { muro(2, 16, [13, 15]); muro(12, 16, [9, 7]); b(OUT, 5, 2, 6, 5); b('#8f95a8', 4, 3, 6, 3); b('#c3c8d6', 4, 3, 6, 1); pedra(8, 14); }),
    tela(20, 18, (b, muro, pedra) => { muro(2, 16, [12, 14, 9, 6, 5, 7, 10, 6]); b('#1c1018', 8, 12, 4, 4); b('#7a4a30', 3, 3, 7, 2); b('#7a4a30', 8, 5, 3, 2); pedra(14, 15); }),
    tela(14, 28, (b, muro, pedra) => { muro(3, 26, [21, 24, 18, 14]); b(OUT, 5, 9, 2, 4); pedra(1, 25); pedra(9, 26); }),
    tela(10, 16, (b, muro, pedra) => { pedra(1, 13, 7); muro(3, 13, [10, 7]); pedra(6, 14); }),
    tela(12, 8, (b, muro, pedra) => { pedra(2, 5, 4); pedra(7, 5); pedra(4, 2); }),
    casteloRuina(false), ...[0, 1].map(v => tela(8, 8, b => {
      b('#8d8894', 0, 0, 8, 8); b('#a9a4ae', 0, 0, 7, 3); b('#a9a4ae', 0, 4, 3, 3); b('#a9a4ae', 4, 4, 4, 3);
      if (v) { b('#5c8a4a', 0, 3, 3, 1); b('#5c8a4a', 5, 6, 2, 2); b('#6a6672', 4, 1, 1, 3); }
    }))
  ];
}
// castelo do centro da cidade, na cor de cada povo
const castelos = [];
function casteloCidade(r) {
  if (castelos[r]) return castelos[r];
  const [pedra, luz, telha, telhaL] = [['#c9c4d8', '#eceaf6', '#c0394b', '#e8606e'], ['#cfe0c0', '#eef7e0', '#2f7a52', '#57b07a'], ['#a8a0a0', '#ccc4c4', '#35618f', '#5b8ac0'], ['#a87c4a', '#c99c66', '#4a2a2a', '#7a3a32']][r] || ['#c9c4d8', '#eceaf6', '#c0394b', '#e8606e'];
  const c = document.createElement('canvas'); c.width = 64; c.height = 60; const g = c.getContext('2d'), b = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const muro = (x, y, w, h) => { b(OUT, x - 1, y - 1, w + 2, h + 2); b(pedra, x, y, w, h); b(luz, x, y, 2, h); b('rgba(30,20,60,.3)', x + w - 3, y, 3, h); for (let l = 0; l * 4 + 3 < h; l++) { b('rgba(30,20,60,.25)', x, y + l * 4 + 3, w, 1); for (let a = l % 2 ? 2 : 6; a < w; a += 8) b('rgba(30,20,60,.25)', x + a, y + l * 4, 1, 3); } };
  const ameias = (x, y, w) => { for (let a = 0; a + 3 <= w; a += 5) { b(OUT, x + a - 1, y - 4, 5, 4); b(luz, x + a, y - 3, 3, 3); } };
  const cone = (m, y, meia, alt) => { for (let l = 0; l < alt; l++) { const w = Math.max(1, Math.round(meia * (l + 1) / alt)); b(OUT, m - w - 1, y - alt + l, w * 2 + 2, 1); b(telha, m - w, y - alt + l, w * 2, 1); b(telhaL, m - w, y - alt + l, Math.ceil(w / 2), 1); } b(OUT, m, y - alt - 6, 1, 6); b('#ffd23f', m + 1, y - alt - 6, 5, 3); };
  const janela = (x, y) => { b(OUT, x - 1, y - 1, 5, 7); b('#ffd98a', x, y, 3, 5); b(OUT, x + 1, y, 1, 5); };
  if (r === 1) { // elfos: torres finas e altas, cúpulas de folhas
    const copa = (m, y, meia) => { for (let l = 0; l < meia * 2; l++) { const w = Math.max(1, Math.round(Math.sin((l + 1) / (meia * 2 + 1) * 3.14) * meia)); b(OUT, m - w - 1, y + l, w * 2 + 2, 1); b(l < meia ? telhaL : telha, m - w, y + l, w * 2, 1); } b(telhaL, m, y - 5, 1, 5); };
    for (const [x, y] of [[8, 24], [27, 10], [46, 24]]) { muro(x + 1, y + 8, 8, 58 - y - 8); copa(x + 5, y - 4, 7); janela(x + 3, y + 14); }
    muro(16, 44, 32, 14); for (let x = 16; x < 48; x += 4) b('#57b07a', x, 42 + (x / 4 % 2), 3, 3);
    b(OUT, 27, 46, 10, 12); b(OUT, 29, 44, 6, 2); b('#8a6a3a', 28, 47, 8, 11); b('#8a6a3a', 30, 45, 4, 2); b('#b7e05a', 31, 50, 2, 2);
  } else if (r === 2) { // anões: fortaleza baixa e larga, blocos grandes e portão de ferro
    muro(14, 28, 36, 30); ameias(14, 28, 36); for (const x of [2, 46]) { muro(x, 36, 16, 22); b(OUT, x - 2, 32, 20, 5); b('#d9782b', x - 1, 33, 18, 3); }
    b(OUT, 22, 20, 20, 9); b(pedra, 23, 21, 18, 7); b('#d9782b', 23, 21, 18, 2); b(OUT, 24, 41, 16, 17); b('#3a3440', 25, 42, 14, 16); for (let x = 27; x < 39; x += 3) b('#8a8598', x, 42, 1, 16); b('#ffb02e', 30, 23, 4, 3);
    for (const x of [7, 54]) janela(x, 44);
  } else if (r === 3) { // orcs: paliçada de troncos, tendas de couro e presas
    const tronco = (x, y, h) => { b(OUT, x - 1, y, 6, h); b(pedra, x, y, 4, h); b(luz, x, y, 1, h); b(OUT, x, y - 2, 4, 2); b(OUT, x + 1, y - 4, 2, 2); b(luz, x + 1, y - 2, 2, 2); };
    const tenda = (m, y, meia, alt) => { for (let l = 0; l < alt; l++) { const w = Math.max(1, Math.round(meia * (l + 1) / alt)); b(OUT, m - w - 1, y + l, w * 2 + 2, 1); b(l % 5 === 4 ? telha : telhaL, m - w, y + l, w * 2, 1); } b('#54301f', m - 3, y - 4, 1, 6); b('#54301f', m + 2, y - 4, 1, 6); };
    tenda(32, 12, 17, 28); tenda(12, 24, 9, 18); tenda(52, 24, 9, 18);
    for (let x = 4; x < 58; x += 5) if (x < 24 || x > 38) tronco(x, 40 + (x % 2) * 3, 18 - (x % 2) * 3);
    for (const x of [21, 39]) tronco(x, 32, 26);
    b('#fff5d6', 24, 42, 3, 8); b('#fff5d6', 37, 42, 3, 8); b('#fff5d6', 28, 33, 8, 6); b('#fff5d6', 30, 39, 4, 2); b(OUT, 29, 35, 2, 2); b(OUT, 33, 35, 2, 2);
  } else {
    muro(19, 22, 26, 24); ameias(19, 22, 26); cone(32, 18, 13, 14); janela(24, 27); janela(37, 27); janela(30, 26); // torre de menagem
    muro(9, 38, 46, 20); ameias(9, 38, 46); // muralha da frente
    for (const x of [3, 49]) { muro(x, 28, 12, 30); b(OUT, x - 2, 25, 16, 4); b(luz, x - 1, 26, 14, 2); cone(x + 6, 25, 9, 17); janela(x + 5, 34); janela(x + 5, 46); }
    b(OUT, 25, 45, 14, 13); b(OUT, 27, 43, 10, 2); b('#5a3222', 26, 46, 12, 12); b('#5a3222', 28, 44, 8, 2); for (const x of [29, 32, 35]) b('#3a2018', x, 45, 1, 13); b('#ffd23f', 30, 52, 1, 2); b('#ffd23f', 33, 52, 1, 2); // portão
    for (const x of [19, 41]) { b(telha, x, 42, 4, 8); b('#ffd23f', x + 1, 44, 2, 2); }
  }
  return castelos[r] = c;
}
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
    ...[0, 1, 2, 3].map(r => S.build[r][1]), ...[0, 1, 2, 3].map(r => S.castle[r]), S.shop, S.square, pilar, ninho, estatua, ...artePontes(), ...fase6Sprites(), ...artesRuina()];
}
// pontes (8x8): madeira, pedra e corda, cada uma deitada (rio N-S) e em pé (rio L-O)
function artePontes() {
  const P = { m: '#b5763f', M: '#8a5a30', p: '#c9ced8', P: '#8a8fa3', c: '#e8d29a', k: '#4a2f22' };
  const em = rows => rows[0].split('').map((_, x) => rows.map(r => r[x]).join(''));
  return [['kkkkkkkk', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'mmMmmMmm', 'kkkkkkkk'],
    ['PPPPPPPP', 'PPPPPPPP', 'pppPpppP', 'PPPPPPPP', 'pPpppPpp', 'PPPPPPPP', 'PPPPPPPP', 'PPPPPPPP'],
    ['c..c..c.', 'cccccccc', 'm.mm.mm.', 'm.mm.mm.', 'm.mm.mm.', 'm.mm.mm.', 'cccccccc', 'c..c..c.']].flatMap(r => [spr(r, P, false), spr(em(r), P, false)]);
}
// vulcão em pixel art: o desenho é montado uma vez; brilho, fumaça e brasas animam por cima
let vulcaoArt = null;
// vulcões já desenhados: em volta deles não nascem enfeites (troncos, cogumelos, pedrinhas)
const vulcoes = new Set();
function vulcaoPerto(x, y) {
  for (const i of vulcoes) { if (obj[i] !== OB.DECO || od[i] !== DC.VULCAO) vulcoes.delete(i); else if (Math.abs(x - X(i)) < 8 && y - Y(i) < 7 && Y(i) - y < 6) return true; }
  return false;
}
function vulcaoSprite() {
  const c = document.createElement('canvas'), LW = 112, LH = 76, CX = 56, TOPO = 14, R = rng(4177); c.width = LW; c.height = LH;
  const g = c.getContext('2d'), px = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const onda = (v, s) => { const i = Math.floor(v), f = v - i; return h2(i, s, 91) * (1 - f) + h2(i + 1, s, 91) * f; };
  // chão queimado, se desfazendo nas bordas
  for (let y = 16; y < LH; y++) for (let x = 0; x < LW; x++) {
    const d = Math.hypot((x - CX) / 55, (y - 48) / (y < 48 ? 30 : 27)) + (onda(x / 5, y >> 2) - .5) * .35 + (onda(y / 4, 33) - .5) * .2;
    if (d < .93 || d < 1.12 && (x + y) % 2 === 0 && h2(x, y, 5) > d - .55) px(x, y, d < .6 ? 'rgba(48,32,40,.85)' : d < .93 ? 'rgba(62,42,46,.7)' : 'rgba(62,42,46,.55)');
    if (d < 1 && h2(x, y, 23) > .985) px(x, y, h2(x, y, 24) > .7 ? '#ff8a2b' : '#8a5a4a');
  }
  // montanha: silhueta irregular, luz pela esquerda, sulcos descendo da cratera
  const tom = ['#b8937f', '#977269', '#7a5a62', '#5f4555', '#483249', '#35233c'], m = new Uint8Array(LW * LH);
  const base = x => 62 + Math.round((onda(x / 6, 3) - .5) * 7 + (onda(x / 2.3, 4) - .5) * 3 - Math.pow(Math.abs(x - CX) / 48, 2) * 7);
  for (let y = TOPO; y < LH; y++) {
    const t = (y - TOPO) / 48, meia = 12 + 34 * Math.pow(t, 1.3), e = meia + (onda(y / 4, 1) - .5) * 7, d = meia + (onda(y / 4, 2) - .5) * 7;
    for (let x = 0; x < LW; x++) {
      if (x < CX - e || x > CX + d || y > base(x)) continue; m[y * LW + x] = 1;
      const u = (x - CX) / meia, sulco = onda(u * 6 + onda(y / 7, 8) * 1.4 + 20, 7), dobra = onda(u * 6 + onda(y / 7, 8) * 1.4 + 20.35, 7);
      let v = 2.3 + u * 1.7 + (dobra - sulco) * 4.5 + t * .5 + (h2(x, y, 9) - .5) * .9;
      px(x, y, tom[Math.max(0, Math.min(5, Math.round(v)))]);
    }
  }
  for (let y = TOPO; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) { const i = y * LW + x; if (m[i] && (!m[i - 1] || !m[i + 1] || !m[i + LW])) px(x, y, OUT); }
  // cristas e valas na rocha: um fio escuro com a beirada clara do lado da luz
  for (const [x0, y0, vx] of [[-11, 6, -.75], [-6, 17, -.45], [-2, 30, -.15], [6, 12, .45], [10, 7, .85], [5, 28, .25], [-18, 34, -.5], [19, 32, .55]]) {
    for (let y = TOPO + y0, x = CX + x0; y < LH; y++) {
      x += vx + (R() - .5) * 1.3; const X = Math.round(x); if (!m[y * LW + X] || !m[y * LW + X - 2] || !m[y * LW + X + 2]) break;
      px(X, y, '#35233c', 2, 1); px(X - 1, y, x0 < 0 ? '#b8937f' : '#7a5a62');
    }
  }
  // lava escorrendo: caminhos tortos que afinam
  const fios = [], corre = (x, y, fim, vx, larg) => {
    const p = [];
    for (; y < fim; y++) {
      if (R() < .14) vx += (R() - .5) * .9; x += vx * .7 + (R() - .5) * .8;
      const q = (y - TOPO) / (fim - TOPO), w = Math.max(1, Math.round(larg * (1 - q * .6) + (R() - .5))), X = Math.round(x - w / 2);
      if (!m[y * LW + Math.round(x)]) break;
      px(X - 1, y, '#8e2430'); px(X + w, y, '#8e2430'); px(X, y, q < .4 ? '#ff8a2b' : q < .75 ? '#f0602a' : '#c93a2c', w, 1);
      if (w > 1 && q < .55) px(X + (w >> 1), y, '#ffd23f');
      p.push([Math.round(x), y]);
    }
    const [ex, ey] = p[p.length - 1] || [0, 0]; if (ex) { px(ex - 2, ey, '#8e2430', 5, 2); px(ex - 1, ey, '#f0602a', 3, 1); }
    fios.push(p);
  };
  corre(CX - 8, TOPO + 4, 49, -1.25, 3); corre(CX + 1, TOPO + 5, 61, .1, 4); corre(CX + 8, TOPO + 4, 44, 1.15, 3); corre(CX + 1, TOPO + 25, 54, .8, 2);
  // cratera: borda quebrada, parede escura e poço de lava
  const oval = (cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2))); px(CX - w, cy + y, col, w * 2, 1); } };
  oval(TOPO, 14, 5, OUT); oval(TOPO, 13, 4, '#977269'); oval(TOPO, 11, 3, '#35233c'); oval(TOPO + 1, 9, 2, '#c93a2c'); oval(TOPO + 1, 7, 1, '#ff8a2b'); px(CX - 4, TOPO + 1, '#ffd23f', 8, 1); px(CX - 1, TOPO + 1, '#fff5c0', 3, 1);
  for (const [dx, dy, w, h] of [[-13, -3, 3, 3], [-9, -6, 4, 3], [7, -5, 3, 2], [11, -3, 3, 4]]) { px(CX + dx - 1, TOPO + dy - 1, OUT, w + 2, h + 1); px(CX + dx, TOPO + dy, '#977269', w, h); px(CX + dx + w - 1, TOPO + dy, '#5f4555', 1, h); }
  for (const x of [CX - 7, CX + 1, CX + 8]) { px(x - 1, TOPO + 3, '#ff8a2b', 3, 3); px(x, TOPO + 3, '#ffd23f', 1, 2); }
  // pedras soltas no pé
  for (const [x, y, r] of [[13, 61, 4], [24, 66, 3], [39, 65, 2], [68, 66, 3], [83, 63, 5], [97, 60, 3], [53, 68, 2]]) {
    for (let b = -r; b <= r * .6; b++) { const w = Math.round(Math.sqrt(r * r - b * b)); px(x - w - 1, y + b, OUT, w * 2 + 2, 1); px(x - w, y + b, b < -r / 3 ? '#977269' : '#5f4555', w * 2, 1); }
    px(x - r, y + Math.ceil(r * .6), OUT, r * 2, 1); px(x - r + 1, y - r + 1, '#b8937f', 2, 1);
  }
  return { c, fios, CX, TOPO };
}
function drawVulcao(x, y) {
  vulcoes.add(at(x, y));
  const A = vulcaoArt || (vulcaoArt = vulcaoSprite()), ox = x * T + 4 - A.CX, oy = y * T + 36 - A.c.height, tx = ox + A.CX, ty = oy + A.TOPO;
  const R = (x0, y0, w, h, col) => { cx.fillStyle = col; cx.fillRect(Math.round(x0), Math.round(y0), w, h); };
  const bola = (bx, by, r, col) => { for (let b = -r; b <= r; b++) { const w = Math.round(Math.sqrt(r * r - b * b) + .3); R(bx - w, by + b, w * 2, 1, col); } };
  cx.drawImage(A.c, ox, oy);
  cx.globalAlpha = .18 + .1 * Math.sin(frame / 14); bola(tx, ty, 9, '#ff8a2b'); cx.globalAlpha = 1;
  A.fios.forEach((p, n) => { for (let k = 0; k < 2; k++) { const q = p[((frame >> 3) + n * 7 + k * 17) % (p.length + 6)]; if (q) R(ox + q[0], oy + q[1], 1, 2, '#ffe98a'); } });
  for (const b of G.brechas || []) { // brecha na lateral: lava desce da cratera até o furo
    if (b.v !== at(x, y)) continue; const bx = b.x * T, by = b.y * T, n = 14;
    for (let k = 3; k <= n; k++) { const q = k / n, lx = tx + (bx - tx) * q + Math.sin(k * 2.3) * 1.5, ly = ty + (by - ty) * q; R(lx - 2, ly, 5, 4, '#8e2430'); R(lx - 1, ly, 3, 4, (k + (frame >> 3)) % 5 ? '#f0602a' : '#ffd23f'); }
    bola(bx, by, 4, '#35233c'); bola(bx, by, 3, '#ff8a2b'); bola(bx, by, 1, '#ffd23f');
  }
  for (let n = 0; n < 7; n++) {
    const q = (frame / 170 + n / 7) % 1, r = 3 + q * 6 | 0, sx = tx + Math.sin(q * 7 + n * 2) * 3 + q * q * 18, sy = ty - 4 - q * 38;
    cx.globalAlpha = Math.min(.92, (1 - q) * 1.5); bola(sx, sy, r, '#4a3a52'); bola(sx - 1, sy - 1, r - 1, q < .18 ? '#b0603a' : '#75667e'); bola(sx - 2, sy - 2, Math.max(1, r - 3), q < .18 ? '#ff8a2b' : '#9a8da2');
  }
  for (let n = 0; n < 6; n++) { const q = (frame / 55 + n / 6) % 1, dx = (n - 2.5) * 9; cx.globalAlpha = 1 - q * q; R(tx + dx * q, ty - Math.sin(q * 2.6) * (16 + n * 2), 2, 2, q < .5 ? '#ffd23f' : '#ff6a2b'); }
  cx.globalAlpha = 1;
}
function drawDeco(i, x, y) {
  if (od[i] === DC.VULCAO) return drawVulcao(x, y);
  if (od[i] >= DC.PONTE && od[i] < DC.PONTE + 6) { const s_ = (decoArt || (decoArt = decoSprites()))[od[i]]; cx.fillStyle = '#2f8bbd'; cx.fillRect(x * T, y * T, T, T); if (s_) cx.drawImage(s_, x * T, y * T); return; }
  const d = od[i], s = (decoArt || (decoArt = decoSprites()))[d]; if (!s || d === DC.COGUP && natMata(i) < 2) return;
  if (d === DC.LAJE || d === DC.LAJE + 1) { cx.drawImage(s, x * T, y * T); return; }
  const solto_ = d === DC.ESPINHO, px = x * T + 4 - (s.width >> 1), py = y * T + 8 - s.height;
  if ((d === DC.COGU || d === DC.COGU2) && cogumeloGigante(i)) { cx.drawImage(s, x * T + 4 - s.width, y * T + 8 - s.height * 2, s.width * 2, s.height * 2); return; } // cogumelos gigantes da mata da bruxa
  if (!solto_) { cx.fillStyle = 'rgba(30,20,60,.22)'; cx.fillRect(px + 1, py + s.height - 2, s.width - 2, 2); }
  cx.drawImage(s, px, py);
  if (d === DC.FLORM || d === DC.COGU2 || d === DC.BRUXA) { const q = (frame / 60 + h2(x, y, 3)) % 1; cx.fillStyle = d === DC.FLORM ? '#bff8ff' : '#e6b0ff'; cx.globalAlpha = 1 - q; cx.fillRect(Math.round(x * T + 4 + Math.sin(q * 9 + x) * 4), Math.round(y * T - q * 14), 1, 1); cx.globalAlpha = 1; }
}
