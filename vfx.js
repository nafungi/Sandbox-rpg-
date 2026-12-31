// Animações das magias e habilidades. Cada efeito é pequeno (tipo, posição, cor, duração) e viaja pela rede;
// as partículas nascem em cada tela a partir dele, então quem entrou na sala vê o mesmo.
function vfx(v, x, y, c, o = {}) { const t = o.t || 30; big({ k: 'v', v, x: +x.toFixed(2), y: +y.toFixed(2), c, t, m: t, ...o }); }
const C_ = { fire: '#ff8a2b', gold: '#ffe98a', ice: '#bfeaff', green: '#8fe36a', red: '#e8404f', purple: '#b7a0ff', dark: '#4a4260', acid: '#a5d84f', white: '#ffffff', sand: '#c9a15a', stone: '#9aa3b5' };

// receita de cada magia. f: de quem lança; t: alvos (inimigos ou aliados)
const at_ = (list, fn) => list.slice(0, 7).forEach(fn);
const proj = (kind, f, t, c) => at_(t, w => vfx('proj', f.x, f.y - .5, c, { x2: +w.x.toFixed(2), y2: +(w.y - .4).toFixed(2), s: kind, t: 18 }));
const boom = (t, c, c2) => at_(t, w => vfx('boom', w.x, w.y - .3, c, { c2, t: 34, d: 14 }));
const ring = (p, c, r = 3, t = 32) => vfx('ring', p.x, p.y, c, { r, t });
const bubble = (t, c) => at_(t, w => vfx('bubble', w.x, w.y - .5, c, { t: 55 }));
const heal = (t, c) => at_(t, w => vfx('heal', w.x, w.y, c, { t: 50 }));
const rain = (p, s, c, r, t = 50) => vfx('rain', p.x, p.y, c, { s, r, t });
const circle = (p, c) => vfx('circle', p.x, p.y, c, { t: 55 });
const slash = (t, c) => at_(t, w => vfx('slash', w.x, w.y - .5, c, { t: 16 }));
const trail = (a, b, c) => vfx('trail', a.x, a.y - .4, c, { x2: +b.x.toFixed(2), y2: +(b.y - .4).toFixed(2), t: 24 });
const smoke = (p, c = C_.dark) => vfx('smoke', p.x, p.y - .4, c, { t: 40 });
const bolts = (f, t, c) => { let from = f; at_(t, w => { vfx('bolt', from.x, from.y - .5, c, { x2: +w.x.toFixed(2), y2: +(w.y - .5).toFixed(2), t: 22 }); from = w; }); };
const drain = (f, t, c) => at_(t, w => vfx('proj', w.x, w.y - .4, c, { x2: +f.x.toFixed(2), y2: +(f.y - .5).toFixed(2), s: 'orbs', t: 34 }));
const skyfall = (t, c) => at_(t, (w, n) => vfx('meteor', w.x, w.y - .2, c, { t: 24 + n * 4, m: 24 + n * 4 }));

const SPELL = { // u = quem lança, o = onde estava antes de lançar, t = alvos
  guerreiro0: (u, o, t) => { vfx('spin', u.x, u.y - .4, C_.white, { r: 2.2, t: 26 }); slash(t, C_.gold); },
  guerreiro1: (u, o, t) => { trail(o, u, C_.red); slash(t, C_.white); ring(u, C_.red, 1.6, 20); },
  guerreiro2: (u, o, t) => { ring(u, '#ffb02e', 5); ring(u, C_.gold, 3, 22); bubble(t, '#ffb02e'); },
  arqueiro0: (u, o, t) => { proj('arrow', u, t, C_.gold); boom(t, C_.gold, C_.white); },
  arqueiro1: (u, o, t) => at_(t, w => rain(w, 'arrow', C_.sand, 1.3, 36)),
  arqueiro2: (u, o, t) => { ring(u, C_.sand, 5); at_(t, w => vfx('trap', w.x, w.y, C_.stone, { t: 70 })); },
  mago0: (u, o, t) => { proj('fire', u, t, C_.fire); boom(t, C_.fire, C_.gold); at_(t, w => ring(w, C_.fire, 1.8, 24)); },
  mago1: (u, o, t) => { rain(u, 'snow', C_.white, 6, 70); ring(u, C_.ice, 6); at_(t, w => vfx('ice', w.x, w.y, C_.ice, { t: 60 })); },
  mago2: (u, o, t) => { circle(u, C_.purple); skyfall(t, C_.purple); },
  clerigo0: (u, o, t) => { proj('orbs', u, t, C_.green); heal(t, C_.green); },
  clerigo1: (u, o, t) => { ring(u, C_.gold, 6); bubble(t, C_.gold); },
  clerigo2: (u, o, t) => { vfx('pillar', u.x, u.y, C_.gold, { t: 50 }); ring(u, C_.white, 8, 45); heal(t, C_.gold); at_(t, w => vfx('pillar', w.x, w.y, C_.white, { t: 40 })); },
  necromante0: (u, o, t) => { drain(u, t, C_.red); boom(t, C_.dark, C_.red); },
  necromante1: (u, o, t) => { circle(u, C_.acid); at_(t, w => { smoke(w, C_.dark); vfx('pillar', w.x, w.y, C_.acid, { t: 30 }); }); },
  necromante2: (u, o, t) => { ring(u, C_.acid, 5.5, 40); at_(t, w => smoke(w, C_.acid)); drain(u, t, C_.acid); },
  invocador0: (u, o, t) => { circle(u, C_.purple); at_(t, w => smoke(w, C_.dark)); },
  invocador1: (u, o, t) => { circle(u, C_.ice); at_(t, w => vfx('pillar', w.x, w.y, C_.ice, { t: 36 })); },
  invocador2: (u, o, t) => { circle(u, C_.gold); ring(u, C_.stone, 4); at_(t, w => smoke(w, C_.sand)); },
  assassino0: (u, o, t) => { smoke(o); smoke(u); trail(o, u, C_.dark); slash(t, C_.red); boom(t, C_.red, C_.dark); },
  assassino1: (u) => { smoke(u); ring(u, C_.purple, 1.8, 24); },
  assassino2: (u, o, t) => { slash(t, C_.red); slash(t, C_.white); boom(t, C_.red, C_.red); },
  // poderes sorteados
  barreira: u => { bubble([u], C_.ice); ring(u, C_.ice, 1.8, 24); },
  golpe: (u, o, t) => { slash(t, C_.white); boom(t, C_.gold, C_.white); },
  cura: u => heal([u], C_.green),
  corrida: u => { ring(u, C_.white, 1.5, 20); vfx('aura', u.x, u.y, C_.white, { t: 50 }); },
  pedrada: (u, o, t) => { proj('rock', u, t, C_.stone); boom(t, C_.stone, C_.sand); },
  grito: u => { ring(u, C_.gold, 4, 24); ring(u, C_.white, 2.5, 18); },
  fogo: (u, o, t) => SPELL.mago0(u, o, t),
  gelo: (u, o, t) => { proj('ice', u, t, C_.ice); at_(t, w => vfx('ice', w.x, w.y, C_.ice, { t: 60 })); },
  dreno: (u, o, t) => SPELL.necromante0(u, o, t),
  teia: (u, o, t) => at_(t, w => vfx('web', w.x, w.y - .4, C_.white, { t: 80 })),
  bencao: (u, o, t) => { ring(u, C_.green, 4.5); heal(t, C_.green); },
  corrente: (u, o, t) => { bolts(u, t, C_.gold); boom(t, C_.gold, C_.white); },
  lobos: (u, o, t) => SPELL.invocador0(u, o, t),
  salto: (u, o) => { smoke(o, C_.purple); trail(o, u, C_.purple); ring(u, C_.purple, 1.6, 20); },
  nevasca: (u, o, t) => SPELL.mago1(u, o, t),
  meteoros: (u, o, t) => skyfall(t, C_.fire),
  dragao: (u, o, t) => { at_(t, w => { vfx('proj', u.x, u.y - .6, C_.fire, { x2: +w.x.toFixed(2), y2: +(w.y - .4).toFixed(2), s: 'breath', t: 34 }); }); boom(t, C_.fire, C_.gold); },
  exercito: (u, o, t) => SPELL.necromante1(u, o, t),
  tempo: (u, o, t) => { vfx('clock', u.x, u.y - .5, C_.purple, { t: 70 }); ring(u, C_.purple, 12, 60); at_(t, w => vfx('aura', w.x, w.y, C_.purple, { t: 70 })); },
  milagre: (u, o, t) => SPELL.clerigo2(u, o, t),
  flecha: (u, o, t) => { proj('arrow', u, t, C_.white); },
  foco: u => { ring(u, C_.ice, 2, 26); heal([u], C_.ice); },
  veneno: (u, o, t) => { ring(u, C_.green, 4.5, 30); bubble(t, C_.green); },
  duplo: (u, o, t) => { slash(t, C_.gold); slash(t, C_.red); },
  furacao: (u, o, t) => { vfx('spin', u.x, u.y - .4, C_.white, { r: 4.5, t: 34 }); ring(u, C_.ice, 5, 30); },
  chuva: (u, o, t) => { rain(u, 'water', C_.ice, 5, 60); heal(t, C_.green); },
  guardiao: u => { ring(u, C_.stone, 2.5, 30); },
  tremor: (u, o, t) => { ring(u, C_.sand, 5.5, 26); ring(u, C_.stone, 3.5, 34); boom(t, C_.sand, C_.stone); },
  tempestade: (u, o, t) => { boom(t, C_.gold, C_.white); SPELL.corrente(u, o, t); },
  imortal: u => { ring(u, C_.red, 3, 36); ring(u, C_.gold, 2, 28); bubble([u], C_.gold); },
  // heroicas (h) e especiais de raça (e), pela raça 0..3
  h0: (u, o, t) => { ring(u, C_.gold, 4); bubble(t, C_.gold); },
  h1: (u, o) => { trail(o, u, '#8df0d0'); heal([u], '#8df0d0'); },
  h2: u => { bubble([u], C_.stone); ring(u, C_.stone, 1.8, 24); },
  h3: (u, o) => { trail(o, u, C_.red); ring(u, C_.red, 1.8, 22); },
  e0: (u, o, t) => { ring(u, C_.gold, 5); heal(t, C_.gold); },
  e1: (u, o, t) => { proj('arrow', u, t, '#8df0d0'); boom(t, '#8df0d0', C_.white); },
  e2: u => { ring(u, C_.sand, 3, 24); vfx('boom', u.x, u.y, C_.sand, { c2: C_.stone, t: 36, d: 28 }); },
  e3: u => { vfx('aura', u.x, u.y, C_.red, { t: 90 }); ring(u, C_.red, 2, 24); },
};
function spellFx(key, u, from, targets) { const f = SPELL[key]; if (!f) return; vfx('flash', u.x, u.y - .4, C_.white, { t: 14 }); f(u, from, [...new Set(targets || [])]); }

// ---- animação (roda em cada tela) ----
const spark = (x, y, col, vx, vy, t = 22, g = .002) => { if (fx.length < 1600) fx.push({ k: 'p', x, y, vx, vy, col, t, g }); };
const rr = a => (rnd() - .5) * a;
function stepSpell(f) {
  const age = f.m - f.t, q = age / f.m;
  if (f.v === 'boom' && age === 1) { fx.push({ k: 'v', v: 'flash', x: f.x, y: f.y, c: f.c, t: 14, m: 14, r: 2 }, { k: 'v', v: 'ring', x: f.x, y: f.y, c: f.c2 || f.c, r: 1.8, t: 18, m: 18 }); for (let n = 0; n < (f.d || 14) * 2.5; n++) { const a = rnd() * 6.3, s = .02 + rnd() * .13; spark(f.x, f.y, n % 3 === 0 ? '#ffffff' : n % 2 ? f.c : f.c2, Math.cos(a) * s, Math.sin(a) * s - .03, 18 + rnd() * 26); } }
  else if (f.v === 'proj') { const k = f.s === 'breath' || f.s === 'orbs' ? 3 : 2; for (let n = 0; n < k; n++) { const p = Math.max(0, q - rnd() * .12), w = f.s === 'breath' ? p * 1.6 : .15; spark(f.x + (f.x2 - f.x) * p + rr(w), f.y + (f.y2 - f.y) * p + rr(w), f.s === 'fire' || f.s === 'breath' ? (n ? '#ffd23f' : f.c) : f.c, rr(.02), rr(.02), 8 + rnd() * 10, 0); } }
  else if (f.v === 'bolt' || f.v === 'slash') { if (age === 2) for (let n = 0; n < 8; n++) spark(f.x2 ?? f.x, f.y2 ?? f.y, n % 2 ? f.c : '#ffffff', rr(.14), rr(.14), 14); }
  else if (f.v === 'heal') { if (age % 4 === 0) spark(f.x + rr(.9), f.y + rr(.3), f.c, 0, -.035, 26, -.0005); }
  else if (f.v === 'aura' || f.v === 'circle' || f.v === 'pillar') { if (age % 2 === 0) { const r = f.v === 'circle' ? 1.3 : f.v === 'pillar' ? .35 : .5, a = rnd() * 6.3; spark(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * (f.v === 'circle' ? .5 : .3), f.c, 0, -.02 - rnd() * .03, 24, -.0004); } }
  else if (f.v === 'spin') { const a = age * .6; spark(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r * .6, f.c, -Math.sin(a) * .05, Math.cos(a) * .03, 12, 0); }
  else if (f.v === 'ring') { if (age === 1) for (let n = 0; n < 16; n++) { const a = n * .39, s = f.r / f.m; spark(f.x, f.y, f.c, Math.cos(a) * s, Math.sin(a) * s, f.m * .8, 0); } }
  else if (f.v === 'smoke') { if (age < 10) for (let n = 0; n < 3; n++) spark(f.x + rr(.8), f.y + rr(.6), f.c, rr(.02), -.01 - rnd() * .02, 20 + rnd() * 20, -.0003); }
  else if (f.v === 'trail') { if (age < 8) for (let n = 0; n < 6; n++) { const p = rnd(); spark(f.x + (f.x2 - f.x) * p + rr(.3), f.y + (f.y2 - f.y) * p + rr(.3), f.c, 0, -.005, 14 + rnd() * 10, 0); } }
  else if (f.v === 'ice' || f.v === 'bubble' || f.v === 'web' || f.v === 'trap') { if (age % 9 === 0) spark(f.x + rr(1), f.y + rr(.9), '#ffffff', 0, -.008, 12, 0); }
  else if (f.v === 'rain') { if (f.t > 14) for (let n = 0; n < (f.s === 'snow' ? 5 : 2); n++) vfxDrop(f); }
  else if (f.v === 'meteor') { spark(f.x + (f.t * .09) + rr(.2), f.y - f.t * .19 + rr(.2), rnd() < .5 ? f.c : '#ffd23f', rr(.02), rr(.02), 12, 0); if (f.t === 1) { fx.push({ k: 'v', v: 'boom', x: f.x, y: f.y, c: f.c, c2: '#ffd23f', t: 34, m: 34, d: 22 }, { k: 'r', x: f.x, y: f.y, t: 18, m: 18 }); G.shake = 8; } }
}
function vfxDrop(f) { const x = f.x + rr(f.r * 2), y = f.y + rr(f.r * 1.4); if (fx.length < 900) fx.push({ k: 'v', v: 'drop', s: f.s, x, y, c: f.c, t: 12, m: 12 }); }

function drawSpell(f) {
  const x = f.x * T, y = f.y * T, X2 = (f.x2 || 0) * T, Y2 = (f.y2 || 0) * T, age = f.m - f.t, q = age / f.m, fade = Math.min(1, f.t / 10);
  const px = (a, b, w = 2, h = 2) => cx.fillRect(Math.round(a), Math.round(b), w, h);
  const line = (a, b, c, d, w = 2) => { const n = Math.max(1, Math.hypot(c - a, d - b) / 2 | 0); for (let i = 0; i <= n; i++) px(a + (c - a) * i / n - w / 2, b + (d - b) * i / n - w / 2, w, w); };
  const oval = (r, ry = r, dash = 0) => { cx.lineWidth = 2; cx.setLineDash(dash ? [4, 3] : []); cx.beginPath(); cx.ellipse(x, y, r, ry, 0, 0, 7); cx.stroke(); cx.setLineDash([]); };
  cx.save(); cx.globalAlpha = fade; cx.fillStyle = cx.strokeStyle = f.c;
  // brilho somado em volta do efeito
  const glow = (a, b, r) => { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = f.c; for (const k of [1, .65, .35]) { cx.globalAlpha = fade * .16; cx.beginPath(); cx.arc(a, b, r * k, 0, 7); cx.fill(); } cx.restore(); };
  if (f.v === 'proj' && f.s !== 'arrow') glow(x + (X2 - x) * q, y + (Y2 - y) * q - (f.s === 'fire' ? Math.sin(q * Math.PI) * 14 : 0), 14); // flecha sem brilho: parecia um sol
  else if (f.v === 'flash') glow(x, y, (f.r || 1) * 10 * (.5 + q));
  else if (f.v === 'pillar' || f.v === 'circle' || f.v === 'aura') glow(x, y, 18);
  else if (f.v === 'bolt') { glow(x, y, 9); glow(X2, Y2, 16); }
  else if (f.v === 'meteor') glow(x + f.t * .09 * T, y - f.t * .19 * T, 18);
  if (f.v === 'proj') { const a = x + (X2 - x) * q, b = y + (Y2 - y) * q - (f.s === 'arrow' || f.s === 'fire' ? Math.sin(q * Math.PI) * 14 : 0), d = Math.hypot(X2 - x, Y2 - y) || 1, ux = (X2 - x) / d, uy = (Y2 - y) / d;
    if (f.s === 'arrow') { // flecha de pixel voando na direção do tiro: haste, ponta de aço e penas
      const pxy = (i, c, w = 1) => { cx.fillStyle = c; px(a - ux * i - w / 2, b - uy * i - w / 2, w, w); };
      for (let i = 1; i <= 6; i++) pxy(i, '#8a5a30');
      pxy(-1, '#e8eef6', 2); pxy(-2, '#e8eef6', 2); // ponta de aço na frente
      for (const sg of [-1, 1]) { cx.fillStyle = '#ff4a5e'; px(a - ux * 7 - uy * sg * 2 - 1, b - uy * 7 + ux * sg * 2 - 1, 2, 2); } // penas
    }
    else if (f.s === 'fire') { px(a - 4, b - 3, 8, 6); px(a - 3, b - 4, 6, 8); cx.fillStyle = '#ffd23f'; px(a - 2, b - 2, 4, 4); }
    else if (f.s === 'ice') { line(a - ux * 7, b - uy * 7, a, b, 3); cx.fillStyle = '#ffffff'; px(a - 2, b - 2, 4, 4); }
    else if (f.s === 'rock') { px(a - 3, b - 3 - Math.sin(q * 3.14) * 10, 6, 6); }
    else if (f.s === 'orbs') for (let n = 0; n < 3; n++) { const p = Math.max(0, Math.min(1, q * 1.3 - n * .12)), w = Math.sin(p * 9 + n * 2) * 4; px(x + (X2 - x) * p - uy * w - 2, y + (Y2 - y) * p + ux * w - 2, 4, 4); } }
  else if (f.v === 'ring') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1 - q; oval(q * f.r * T, q * f.r * T * .7); cx.globalAlpha = (1 - q) * .5; oval(q * f.r * T * .8, q * f.r * T * .56); }
  else if (f.v === 'spin') for (let n = 0; n < 3; n++) { const a = age * .6 + n * 2.1; for (let s = 0; s < 8; s++) { cx.globalAlpha = fade * (1 - s / 9); px(x + Math.cos(a - s * .18) * f.r * T * .7 - 1, y + Math.sin(a - s * .18) * f.r * T * .45 - 1, 3, 3); } }
  else if (f.v === 'slash') { const k = Math.min(1, q * 2); line(x - 6, y - 6, x - 6 + 12 * k, y - 6 + 12 * k, 2); cx.fillStyle = '#ffffff'; line(x - 4, y - 6, x - 4 + 10 * k, y - 6 + 10 * k, 1); }
  else if (f.v === 'bolt') { let a = x, b = y; for (let n = 1; n <= 7; n++) { const p = n / 7, j = n === 7 ? 0 : ((n * 7 + age) % 5 - 2) * 3, c = x + (X2 - x) * p + j, d = y + (Y2 - y) * p - j * .6; cx.fillStyle = f.c; line(a, b, c, d, 3); cx.fillStyle = '#ffffff'; line(a, b, c, d, 1); a = c; b = d; } }
  else if (f.v === 'trail') { cx.globalAlpha = (1 - q) * .8; line(x, y, X2, Y2, 3); }
  else if (f.v === 'bubble') { const r = 8 + Math.sin(age * .2); cx.globalAlpha = fade * .22; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.globalAlpha = fade; oval(r); cx.fillStyle = '#ffffff'; px(x - 4, y - 5, 2, 2); }
  else if (f.v === 'heal') for (let n = 0; n < 2; n++) { const p = (age * .03 + n * .5) % 1, a = x + (n ? 5 : -6), b = y - p * 14; cx.globalAlpha = fade * (1 - p); px(a - 1, b - 3, 2, 6); px(a - 3, b - 1, 6, 2); }
  else if (f.v === 'circle') { const r = Math.min(1, q * 4) * 13; oval(r, r * .5); oval(r * .65, r * .33, 1); for (let n = 0; n < 6; n++) { const a = age * .05 + n * 1.05; px(x + Math.cos(a) * r - 1, y + Math.sin(a) * r * .5 - 1, 3, 3); } }
  else if (f.v === 'pillar') { const w = 8 * (1 - q) + 2; cx.globalAlpha = fade * .45; cx.fillRect(x - w / 2, y - 60, w, 62); cx.globalAlpha = fade; cx.fillStyle = '#ffffff'; cx.fillRect(x - 1, y - 60, 2, 62); }
  else if (f.v === 'aura') { cx.globalAlpha = fade * (.55 + .3 * Math.sin(age * .3)); oval(6, 3); oval(8 + Math.sin(age * .2) * 2, 4); }
  else if (f.v === 'ice') { cx.globalAlpha = fade * .85; const g = Math.min(1, q * 5); for (const [a, h] of [[-6, 7], [-2, 11], [3, 9], [6, 5]]) { cx.fillStyle = f.c; px(x + a - 1, y + 2 - h * g, 3, h * g); cx.fillStyle = '#ffffff'; px(x + a - 1, y + 2 - h * g, 1, h * g * .6); } }
  else if (f.v === 'web') { const r = 9 * Math.min(1, q * 6); for (let n = 0; n < 4; n++) { const a = n * .785; line(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, 1); } cx.lineWidth = 1; for (const k of [.5, .9]) { cx.beginPath(); cx.arc(x, y, r * k, 0, 7); cx.stroke(); } }
  else if (f.v === 'trap') { const g = Math.min(1, q * 6); for (let n = -2; n <= 2; n++) { px(x + n * 3 - 1, y + 2 - 5 * g, 2, 5 * g); px(x + n * 3 - 1, y + 2 - 5 * g - 1, 1, 1); } cx.fillStyle = '#5a3a22'; px(x - 8, y + 2, 16, 2); }
  else if (f.v === 'clock') { oval(16); oval(19, 19, 1); line(x, y, x + Math.sin(age * .25) * 12, y - Math.cos(age * .25) * 12, 2); line(x, y, x + Math.sin(age * .03) * 8, y - Math.cos(age * .03) * 8, 2); }
  else if (f.v === 'drop') { const h = f.t * 3.5; if (f.s === 'snow') px(x + Math.sin(f.t) * 2, y - h, 2, 2); else { line(x + h * .25, y - h - 7, x + h * .25 - 2, y - h, 1); cx.fillStyle = '#ffffff'; px(x + h * .25 - 3, y - h - 1, 2, 2); } }
  else if (f.v === 'meteor') { const a = x + f.t * .09 * T, b = y - f.t * .19 * T; px(a - 4, b - 4, 8, 8); cx.fillStyle = '#ffffff'; px(a - 2, b - 2, 4, 4); cx.fillStyle = f.c; cx.globalAlpha = fade * .5; line(a, b, a + 10, b - 21, 4); }
  cx.restore();
}
