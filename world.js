// Geração do mundo. Não usa a tela, então também roda fora do navegador.
// superfície nas linhas 0..SH-1; o subterrâneo começa em UY, com uma faixa de separação
// abaixo do subsolo (MY) ficam os mapas independentes (mapas.js)
const W = 320, SH = 112, UY = 128, MY = UY + 64, H = MY + 144, N = W * H;
const TER = { ABYSS: 0, SEA: 1, SHOAL: 2, SAND: 3, DRY: 4, GRASS: 5, WOODS: 6, SNOW: 7, HILL: 8, PEAK: 9, ROCKU: 10, CAVE: 11, GRAVE: 12, DARK: 13, SWAMP: 14, CRATERA: 15 };
const TNAME = ['Mar profundo', 'Mar', 'Águas rasas', 'Areia', 'Savana', 'Campo', 'Mata', 'Neve', 'Montanha', 'Pico', 'Rocha', 'Caverna', 'Cemitério', 'Floresta negra', 'Pântano', 'Cratera'];
const OB = { NONE: 0, OAK: 1, PINE: 2, PALM: 3, CACTUS: 4, BUSH: 5, ROCK: 6, FLOWER: 7, FARM: 8, HOUSE: 9, CAMP: 10, RUIN: 11, WALL: 12, CHEST: 13, TORCH: 14, FLOOR: 15, STAIRS: 16, EXIT: 17, TOMB: 18, DARKTREE: 19, WEB: 20, REED: 21, CRYSTAL: 22, BONES: 23, ORE: 24, HOSPITAL: 25, BARN: 26, SMITHY: 27, WELL: 28, ROAD: 29, PORTAL: 30, DECO: 31 };
const ter = new Uint8Array(N), obj = new Uint8Array(N), od = new Uint8Array(N), fire = new Uint8Array(N), own = new Int16Array(N);
const isTree = o => o >= 1 && o <= 3;
const G = { t: 0, seed: '', name: '', shape: 'continente', nextU: 1, nextV: 1, war: {}, log: [] };

function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h2(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ s; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y, s) {
  const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h2(X, Y, s), b = h2(X + 1, Y, s), c = h2(X, Y + 1, s), d = h2(X + 1, Y + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o = 5) { let a = .5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * noise(x, y, s + i * 101); n += a; a *= .5; x *= 2; y *= 2; } return r / n; }

const SHAPES = {
  continente: { land: .46, f: 34, edge: .9 },
  arquipelago: { land: .36, f: 17, edge: .45 },
  pangeia: { land: .62, f: 44, edge: 1.2 }
};
function generate(seed, shape) {
  const s = hashStr(seed), R = rng(s), P = SHAPES[shape] || SHAPES.continente;
  const h = new Float32Array(W * SH), land = new Float32Array(W * SH);
  for (let y = 0; y < SH; y++) for (let x = 0; x < W; x++) {
    const dx = Math.abs(x / (W - 1) * 2 - 1), dy = Math.abs(y / (SH - 1) * 2 - 1);
    const rim = Math.max(dx, dy), rad = Math.min(1.3, Math.hypot(dx, dy));
    h[y * W + x] = fbm(x / P.f, y / P.f, s) - P.edge * .32 * rad * rad - (rim > .88 ? (rim - .88) * 6 : 0);
  }
  // nível do mar por quantil: a proporção de terra é sempre a pedida
  const q = Float32Array.from(h).sort(), sea = q[Math.floor(W * SH * (1 - P.land))];
  for (let i = 0; i < W * SH; i++) { const x = i % W, y = i / W | 0; land[i] = h[i] + .2 * Math.abs(fbm(x / 15, y / 15, s + 900) - .5) + .12 * fbm(x / 9, y / 9, s + 950, 3); }
  const lq = Float32Array.from(land.filter((_, i) => h[i] > sea)).sort(), hill = lq[Math.floor(lq.length * .885)], peak = lq[Math.floor(lq.length * .97)];
  for (let i = 0; i < W * SH; i++) {
    const x = i % W, y = i / W | 0, e = h[i] - sea; let t;
    if (e <= 0) t = e > -.028 ? TER.SHOAL : e > -.13 ? TER.SEA : TER.ABYSS;
    else {
      const temp = y / SH + (fbm(x / 26, y / 26, s + 300, 3) - .5) * .7, wet = fbm(x / 22, y / 22, s + 500, 4);
      if (land[i] > peak) t = TER.PEAK; else if (land[i] > hill) t = TER.HILL;
      else if (e < .014 && temp > .25) t = TER.SAND;
      else if (temp < .2) t = TER.SNOW;
      else if (temp > .8) t = wet < .45 ? TER.SAND : wet < .56 ? TER.DRY : TER.GRASS;
      else t = wet > .53 ? TER.WOODS : wet < .41 && temp > .55 ? TER.DRY : TER.GRASS;
    }
    ter[i] = t; obj[i] = od[i] = fire[i] = 0; own[i] = 0;
  }
  for (let i = W * SH; i < N; i++) { ter[i] = i < W * (SH + 8) ? TER.ABYSS : TER.ROCKU; obj[i] = od[i] = fire[i] = 0; own[i] = 0; }
  for (let i = 0; i < W * SH; i++) { const r = R(), k = R(), x = i % W, y = i / W | 0, clump = noise(x / 5, y / 5, s + 700); growWild(i, r, k, clump); }
  Object.assign(G, { replanta: [], lava: {}, lavaBase: {}, cic: {}, vulcoes: [], brechaT: {}, t: 0, seed: String(seed), shape, name: worldName(R), nextU: 1, nextV: 1, war: {}, log: [] });
}
function growWild(i, r, k, clump) {
  const t = ter[i]; let o = 0;
  if (t === TER.WOODS) o = r < .12 + clump * .55 ? (k < .8 ? OB.OAK : OB.PINE) : r > .955 ? OB.BUSH : 0;
  else if (t === TER.GRASS) o = r < (clump > .62 ? .22 : .025) ? OB.OAK : r > .97 ? OB.BUSH : r > .93 ? OB.FLOWER : 0;
  else if (t === TER.SNOW) o = r < .02 + clump * .2 ? OB.PINE : r > .987 ? OB.BUSH : r > .975 ? OB.ROCK : 0;
  else if (t === TER.DRY) o = r < .03 ? OB.OAK : r > .98 ? OB.BUSH : r > .965 ? OB.ROCK : 0;
  else if (t === TER.SAND) o = r < .02 + (clump > .7 ? .08 : 0) ? OB.PALM : r > .985 ? OB.CACTUS : 0;
  else if (t === TER.HILL) o = r < .06 ? OB.ROCK : 0;
  obj[i] = o; od[i] = o === OB.BUSH ? 3 : k * 250;
}
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const cap = s => s[0].toUpperCase() + s.slice(1);
function worldName(r) { return cap(pick(['var', 'el', 'tor', 'mira', 'bru', 'cala', 'nor', 'ara', 'ipê', 'zan'], r) + pick(['dor', 'lua', 'mar', 'vale', 'thas', 'rion', 'guar', 'nira'], r)); }
if (typeof module !== 'undefined') Object.assign(globalThis, { W, H, SH, UY, MY, N, TER, TNAME, OB, ter, obj, od, fire, own, isTree, G, generate, growWild, pick, cap, rng, h2, noise, hashStr });
