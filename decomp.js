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
  if (u.pl || u.totem || u.ttl || u.k === K.GHOST || kind(u.k).water) return; // jogador tem o próprio corpo (G.corpos)
  const i = at(u.x, u.y); if (ter[i] <= TER.SHOAL) return;
  decNovo({ x: Math.round(u.x * 10) / 10, y: Math.round(u.y * 10) / 10, k: u.k, m: u.mix >= 0 ? u.mix : -1, t: G.t });
}
function decompTick() {
  if (G.t % 20 || !G.restos || !G.restos.length) return;
  G.restos = G.restos.filter(r => decIdade(r) < DEC_FIM);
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

// ---------- desenho ----------
let decArt = null;
function decSprites() {
  const o = { o: '#efe9d6', s: '#b9b09a', e: '#2a2440' };
  return decArt = {
    ossos: spr(['.o....o.', '.soooos.', '.o....o.', '...ss...'], o),
    cranio: spr(['.ooo.....', 'oeoeo..o.', '.ooo.ooos', '.s.s..o..'], o),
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
  const f = ((G.t + (G.apod || 0)) / DEC_TRONCO + h2(x, y, 61)) % 1;
  const b = f < .85 ? decTronco(s, f < .45 ? 0 : f < .65 ? 1 : 2) : (decArt || decSprites()).broto;
  cx.drawImage(b, x * T + 4 - (b.width >> 1), y * T + 8 - b.height);
}
function drawResto(r) {
  const A = decArt || decSprites(), a = decIdade(r), x = Math.round(r.x * T), y = Math.round(r.y * T);
  const poe = (s, dy = 0) => cx.drawImage(s, x - (s.width >> 1), y + 2 - s.height + dy);
  if (a >= decEspera(r)) { // adubo
    const i = at(r.x, r.y), t = ter[i]; if (obj[i] || t < TER.DRY || t > TER.HILL && t < TER.GRAVE) return;
    return poe(A.flora[(r.t + (r.y * 10 | 0)) % 3]);
  }
  if (r.tr) { if (a > 30) { const s = (natArt || natSprites()).caidas[0]; poe(decTronco(s, a < 900 ? 0 : a < 2400 ? 1 : 2), 1); } return; }
  if (a >= DEC_CORPO) { cx.globalAlpha = a > DEC_OSSO - 400 ? .6 : 1; poe(r.k < 4 ? A.cranio : A.ossos); cx.globalAlpha = 1; return; }
  const f = (r.m >= 0 && S.mix[r.k] && S.mix[r.k][r.m] || S.unit[r.k])[0];
  cx.fillStyle = 'rgba(30,20,60,.3)'; cx.fillRect(x - 6, y, 12, 2);
  cx.save(); cx.translate(x, y - (f.width >> 1) + 2); cx.rotate(-Math.PI / 2); cx.globalAlpha = a < 600 ? .9 : .65; cx.drawImage(f, -(f.width >> 1), -(f.height >> 1)); cx.restore();
  if (a > 500) { cx.fillStyle = '#1f1a2b'; for (let n = 0; n < 3; n++) cx.fillRect(x + Math.round(Math.sin(frame / 7 + n * 2) * 5), y - 6 + Math.round(Math.cos(frame / 5 + n * 3) * 3), 1, 1); }
  if (decTemCorvo(r) && a > 150) { const b = (frame >> 3) + (r.t & 7); poe(A.corvo[b % 4 ? 0 : 1], -2); }
}
