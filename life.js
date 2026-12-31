// A vida das pessoas: épocas, ofícios, rotina do dia, história, humor e falas. Números aqui.
const DAY = 4800;
// ---- história de cada um ----
function chronicle(u, text) { if (!u || u.k > 3) return; const s = u.story || (u.story = []); s.push([year(), text]); if (s.length > 6) s.shift(); }
// os filhos ficam numa linha só, para não encher a história
function child(u) { u.kids = (u.kids || 0) + 1; if (u.story) u.story = u.story.filter(e => !/^Teve /.test(e[1])); chronicle(u, u.kids > 1 ? `Teve ${u.kids} filhos` : 'Teve um filho'); }
// ---- ofícios: subclasses dentro de cada povo ----
const JOBS = ['', 'campones', 'lenhador', 'mineiro', 'soldado', 'artesao', 'mago', 'cacador'];
const JOB_NAME = { campones: 'Camponês', lenhador: 'Lenhador', mineiro: 'Mineiro', soldado: 'Guerreiro', artesao: 'Construtor', mago: 'Mago', cacador: 'Caçador' };
const peaceful = u => u.job === 'campones' || u.job === 'lenhador' || u.job === 'artesao';
function professions(v) {
  if (v.minha) return; // na vila do jogador é ele quem pede as funções (obras.js)
  const adults = units.filter(u => u.v === v.id && u.k < 4 && u.age >= ADULT && !u.pl && !u.hero && !u.av); if (!adults.length) return;
  const share = { campones: .3, lenhador: .12, mineiro: v.r === 2 ? .2 : .08, soldado: v.r === 3 || typeof ehCentral === 'function' && ehCentral(v) ? .22 : .13, artesao: .08, cacador: .06 };
  for (const [job, part] of Object.entries(share)) {
    let need = Math.max(job === 'soldado' ? 3 : 0, Math.ceil(adults.length * part)) - adults.filter(u => u.job === job).length;
    for (const u of adults) { if (need <= 0) break; if (!u.job && !u.bardo) { u.job = job; need--; chronicle(u, `Virou ${JOB_NAME[job].toLowerCase()} em ${v.n}`); } }
  }
  // um bardo por vila: toca na praça e junta gente para conversar
  if (adults.length >= 6 && !adults.some(u => u.bardo)) { const c = adults.filter(u => u.job !== 'soldado' && !u.of); if (c.length) { const u = pick(c.filter(u => !u.job).length ? c.filter(u => !u.job) : c); u.bardo = 1; u.job = ''; chronicle(u, `É bardo em ${v.n}`); } }
  // moradores com ofício (ver oficios.js, ofNpcPerto): cada um aparece em metade das vilas
  for (const id of ['ferreiro', 'alquimista', 'cozinheiro', 'encantador', 'arqueologo', 'mago']) {
    if (rnd() > .5 || adults.some(u => u.of === id)) continue;
    const c = adults.filter(u => !u.of && u.job !== 'soldado'); if (!c.length) continue;
    const u = pick(c); u.of = id; chronicle(u, `É ${OFICIOS[id][0].toLowerCase()} em ${v.n}`);
  }
}
// ---- rotina: café, trabalho, almoço, trabalho, passeio, conversa e sono ----
const clock = () => (G.t % DAY) / DAY;
const nightness = () => { const c = clock(); return c > .55 ? Math.min(1, (c - .55) * 14) : c < .03 ? 1 - c * 33 : 0; };
// escuridão na tela: o anoitecer começa antes da hora em que os monstros saem
const darkness = () => { const c = clock(); return c > .5 ? Math.min(1, (c - .5) * 10) : c < .06 ? 1 - c / .06 : 0; };
// estações: cada uma dura dois dias
const SEASONS = ['Primavera', 'Verão', 'Outono', 'Inverno'], SEASON_LEN = DAY * 2;
const season = () => (G.t / SEASON_LEN | 0) % 4;
function homeOf(u, v) {
  if (u.home && obj[u.home] === OB.HOUSE && own[u.home] === v.id) return u.home;
  const l = []; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) if (inside(v.x + a, v.y + b)) { const j = at(v.x + a, v.y + b); if (obj[j] === OB.HOUSE && own[j] === v.id) l.push(j); }
  return u.home = l.length ? l[u.id % l.length] : at(v.x, v.y);
}
const goNear = (u, i, j, r, act, w) => dist(u.x, u.y, X(j) + .5, Y(j) + .5) <= r ? (u.act = act, u.w = w, u.path = null, true) : go(u, find(i, u.k, t => dist(X(t), Y(t), X(j), Y(j)) <= r, 2500), act, w);
// lugares da vila por onde os moradores circulam (refeito de tempos em tempos)
function lugares(v) {
  if (v._pts && G.t < v._ptsT) return v._pts;
  const l = [at(v.x, v.y)]; for (const o of [OB.WELL, OB.SMITHY, OB.BARN, OB.HOSPITAL]) { const j = findAll(v, o); if (j >= 0) l.push(j); }
  const t = tavernSpot(v); if (t >= 0) l.push(t);
  for (let n = 0; n < 6; n++) { const a = n * 1.047, x = v.x + Math.cos(a) * 6 | 0, y = v.y + Math.sin(a) * 6 | 0; if (inside(x, y) && walk(at(x, y), v.r % 4)) l.push(at(x, y)); }
  v._ptsT = G.t + 600; return v._pts = l;
}
// crianças: de dia correm umas atrás das outras pela cidade, à noite dormem em casa
function brinca(u, v, i) {
  const c = clock();
  if ((c > .6 || c < .02) && goNear(u, i, homeOf(u, v), 1, 'dormir', 60)) return true;
  const a = near(u, 10, w => w.v === u.v && w.k < 4 && w.age < ADULT && !(w.hidden > G.t));
  const cx = a ? a.x : v.x, cy = a ? a.y : v.y, x = cx + (rnd() * 5 - 2.5) | 0, y = cy + (rnd() * 5 - 2.5) | 0;
  if (rnd() < .12) emote(u, pick(['balao', 'feliz', 'nota']));
  if (inside(x, y) && dist(x, y, v.x, v.y) <= 7 && walk(at(x, y), u.k) && go(u, find(i, u.k, j => j === at(x, y), 300), 'brincar', 4 + rnd() * 10)) return true;
  return wander(u, 3);
}
// lugar aberto perto do centro, sem prédio na frente, para o bardo aparecer
function praca(v) {
  const livre = j => !obj[j] || obj[j] === OB.ROAD || obj[j] === OB.FLOWER, banca = [shopSpot(v), tavernSpot(v)].filter(t => t >= 0), ok = j => walk(j, v.r % 4) && [0, W, 2 * W, W - 1, W + 1, 2 * W - 1, 2 * W + 1, -1, 1].every(d => livre(j + d)) && !banca.some(t => dist(X(j), Y(j), X(t), Y(t)) <= 2);
  if (v._praca && ok(v._praca)) return v._praca;
  for (let r = 1; r <= 7; r++) for (let b = r; b >= -r; b--) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inside(v.x + a, v.y + b) && ok(at(v.x + a, v.y + b))) return v._praca = at(v.x + a, v.y + b);
  return at(v.x, v.y);
}
function routine(u, v, i) {
  if (u.bardo && u.job) u.job = ''; // bardos de saves antigos deixam o outro ofício
  if (temeHeroi(u)) return true;
  if (u.job === 'soldado') {
    const m = near(u, VILA_R + 6, w => (isMon(w.k) || isPred(w.k)) && !w.den && hostile(u, w)); if (m) { u.foe = m.id; u.hunt = 80; u.act = ''; u.path = null; return true; }
    if (typeof treina === 'function' && treina(u, v, i)) return true;
    const noite = clock() > .55 || clock() < .05; // de noite todos ficam de prontidão
    if (noite || rnd() < .5) { const c = find(at(v.x, v.y), u.k, t => { const d = dist(X(t), Y(t), v.x, v.y); return d >= VILA_R - 1 && d <= VILA_R + 2 && rnd() < .05; }, 1200); if (c) return goNear(u, i, c[c.length - 1], 1, 'vigiar', 30); if (noite) { u.act = 'vigiar'; u.w = 30; u.path = null; return true; } }
    return false;
  }
  // cada um tem o seu horário: os trabalhadores madrugam, os preguiçosos se atrasam
  const c = (clock() + (u.id % 17) / 500 + (u.trait === 'trabalhador' ? .015 : u.trait === 'preguicoso' ? -.02 : 0) + 1) % 1;
  if (c >= .02 && c < .07) { u.hun = 0; return goNear(u, i, homeOf(u, v), 1, 'comer', 30); }
  if (c > .6 || c < .02) { const left = Math.min(200, Math.ceil(((1.02 - c) % 1) * DAY) + 10); if (goNear(u, i, homeOf(u, v), 1, 'dormir', left)) { u.hp = Math.min(maxHp(u), u.hp + 1); if (u.act === 'dormir') emote(u, 'zzz', .25); return true; } return false; }
  if (c > .28 && c < .33) { u.hun = 0; if (rnd() < .15) emote(u, 'pao'); return goNear(u, i, at(v.x, v.y), 3, 'comer', 35); }
  if (u.bardo && c > .1) { const l = lugares(v), k = ((G.t / 500 | 0) + u.id) % (l.length + 2), t = c > .54 && tavernSpot(v) >= 0 ? tavernSpot(v) : k < l.length ? l[k] : praca(v); if (rnd() < .5) emote(u, 'nota'); return goNear(u, i, t, 2, 'tocar', 60); }
  if (typeof ehCentral === 'function' && ehCentral(v) && compras(u, v, i)) return true;
  if (c > .48 ? u.id % 3 === 0 : rnd() < .04) { const b = near(u, 18, w => w.bardo && w.v === u.v && w.act === 'tocar'); if (b) { if (rnd() < .15) emote(u, pick(['fala', 'nota', 'feliz'])); return goNear(u, i, at(b.x, b.y), 2, 'conversar', 40); } }
  if (c > .48 && c <= .54) { const l = lugares(v); if (rnd() < .06) emote(u, pick(['nota', 'feliz', 'fala'])); return goNear(u, i, l[(u.id * 7 + (G.t / 250 | 0)) % l.length], 2, 'passear', 25 + u.id % 20); }
  if (c > .54 && u.id % 2) { const t = tavernSpot(v); if (t >= 0) { if (rnd() < .12) emote(u, 'cerveja'); return goNear(u, i, t, 2, 'conversar', 40); } }
  if (c > .54) { if (rnd() < .12) emote(u, pick(['fala', 'nota', 'feliz', 'cerveja'])); return goNear(u, i, at(v.x, v.y), 3, 'conversar', 40); }
  if (u.job === 'campones') return farm(u, v, i);
  if (u.job === 'cacador' && v.minha) { const s = near(u, 14, w => isPrey(w.k) && !kind(w.k).water); if (s) { u.foe = s.id; u.act = 'caçar'; u.w = 0; u.path = null; u.hunt = 90; return true; } return false; }
  if (u.job === 'mineiro' && v.mina) return goNear(u, i, v.mina, 1, 'minerar', 40);
  if (u.job === 'lenhador') return catarTronco(u, i) || go(u, find(i, u.k, j => isTree(obj[j]) && !fire[j] && (!own[j] || own[j] === v.id), 1100), 'cortar', 28);
  if (u.job === 'mineiro') return go(u, find(i, u.k, mineable, 1200), 'minerar', 34);
  if ((u.job === 'artesao' || u.job === 'mago') && rnd() < .4) { const j = findAll(v, u.job === 'mago' ? OB.HOSPITAL : OB.SMITHY, u.job === 'mago' ? 1 : 0); if (j >= 0) return goNear(u, i, j, 2, 'trabalhar', 50); }
  return false;
}
// ---- humor, ícones e falas (raras) ----
function mood(u, me) {
  if (u.act === 'dormir') return ['zzz', 'dormindo'];
  if (me && u.k < 4 && atWar(u.k, me.k) || u.anger > G.t) return ['bravo', 'com raiva'];
  if (u.sick) return ['doente', 'doente'];
  if (u.flee > 0 || u.act === 'fugir' || u.hp < maxHp(u) * .4) return ['medo', 'com medo'];
  if (u.hun > 100) return ['triste', 'com fome'];
  if (me && (u.like > 0 || u.fol === me.id || u.mate === me.id)) return ['feliz', 'gosta de você'];
  if (me && u.k < 4 && relOf(u.k, me.k) < -30) return ['desconfiado', 'desconfiado'];
  return u.trait === 'bondoso' ? ['bem', 'bem'] : ['calmo', 'tranquilo'];
}
function bubble_(u, text, t, ic) { if (fx.filter(f => f.k === 'bal').length < 8 && !fx.some(f => f.k === 'bal' && f.id === u.id)) big({ k: 'bal', id: u.id, x: u.x, y: u.y, txt: text, ic, t }); }
function emote(u, e, chance = 1) { if (rnd() < chance) bubble_(u, '', 130, e); }
const LINES = {
  campones: ['A colheita vai ser boa', 'Preciso regar aquele canto', 'Minhas costas doem'], lenhador: ['Essa árvore é teimosa', 'Lenha para o inverno'], mineiro: ['Ouvi dizer que há prata no fundo', 'Pedra, pedra e mais pedra'],
  soldado: ['De olho no horizonte', 'Ninguém passa por aqui', 'Meu avô lutou nestas terras'], cacador: ['Compro peles e presas', 'A caça está arisca hoje'], artesao: ['Falta madeira de novo', 'Esta casa vai durar cem anos'], mago: ['Os ventos mudaram', 'Silêncio, estou lendo'], '': ['Que dia bonito', 'Você viu meu irmão?', 'Saudade de casa'],
};
const lineOf = u => u.sick ? 'Não me sinto bem' : u.hun > 100 ? 'Que fome…' : u.act === 'dormir' ? 'Zzz…' : pick(LINES[u.job] || LINES['']);
function chatter() {
  if (G.t % 80) return;
  const near_ = p => units.filter(w => w.k < 4 && !w.pl && w.age >= ADULT && w.hp > 0 && dist(w.x, w.y, p.x, p.y) < 7);
  const eyes = [...PL.values()].map(p => byId.get(p.uid)).filter(Boolean);
  for (const me of eyes.length ? eyes : [null]) {
    if (rnd() > .3) continue; const w = pick(me ? near_(me) : units.filter(w => w.k < 4 && !w.pl && w.age >= ADULT)); if (!w) continue;
    const m = me && mood(w, me); if (me && (m[0] === 'bravo' || m[0] === 'feliz') && rnd() < .7) emote(w, m[0]); else bubble_(w, lineOf(w), 220);
  }
}
function talk(p, u, w) {
  if (!w || w === u || w.k > 3 || w.pl) return; if (dist(u.x, u.y, w.x, w.y) > 4) return tell(p, 'Chegue mais perto para conversar');
  const [e, how] = mood(w, u); w.dir = u.x < w.x ? 2 : 0; if (w.act !== 'dormir') { w.path = null; w.act = 'conversar'; w.w = 40; }
  const hostile_ = e === 'bravo' || hostilNpc(w, u); bubble_(w, falaTitulo(p, w) || falaMemoria(w, u) || (hostile_ ? 'Não tenho nada para falar com você' : lineOf(w)), 240, e); tell(p, `Humor de ${w.n}: ${how}`);
  if (!hostile_ && G.t >= (w.talked || 0)) { w.talked = G.t + YEAR; w.like = Math.min(.5, (w.like || 0) + .03); }
}

// ---- equipamento dos NPCs: a armadura acompanha a época e a arma acompanha o ofício ----
// roupa de campo de cada ofício: tinge o corpo do povo
const JOB_COL = { campones: '#c9a15a', lenhador: '#6b4a2b', mineiro: '#5a5068', artesao: '#3d7fd6', cacador: '#2f6b4f' };
const TOOL_OF = { campones: 1, lenhador: 2, mineiro: 3, artesao: 4 }, TOOL_NAME = { campones: 'Enxada', lenhador: 'Machado', mineiro: 'Picareta', artesao: 'Martelo' };
const NPC_WEAPONS = [[2, 4], [3, 8], [4, 2], [4, 2]]; // humanos, elfos, anões, orcs
function equipNpc(u) {
  if (u.k > 3 || u.pl || u.hero || u.av) return;
  // só soldados e magos andam armados; camponeses, lenhadores e artesãos vão com as mãos vazias
  const tier = [1, 2, 2, 3][Math.min(3, eraOf())], soldier = u.job === 'soldado';
  u.geared = u.job || '';
  u.tool = TOOL_OF[u.job] || 0; // ferramenta de trabalho: enxada, machado, picareta ou martelo
  u.ar = u.job === 'mago' ? 4 : soldier ? Math.min(3, tier + (rnd() < .5 ? 1 : 0)) : 0;
  u.wp = u.job === 'mago' ? pick([5, 9, 10]) : soldier ? pick(NPC_WEAPONS[u.k]) : u.job === 'cacador' ? 3 : 0;
}

// ---- bênçãos e maldições: mudam os atributos por alguns anos, com partículas ----
const BLESS = [['Abençoado', [0, 0, 0, 0, 2, 2], 1], ['Forte', [2, 2, 0, 0, 0, 0], 1], ['Sábio', [0, 0, 0, 3, 0, 0], 1], ['Protegido', [0, 0, 3, 0, 0, 0], 1]];
const CURSE = [['Amaldiçoado', [-2, -2, -2, -2, -2, -2], 0], ['Fraco', [0, -3, 0, 0, 0, 0], 0], ['Tonto', [0, 0, 0, -3, 0, 0], 0], ['Lento', [0, 0, 0, 0, -3, 0], 0]];
function affect(u, list, years = 3) {
  const [n, mod, good] = pick(list); u.buff = { n, mod, good, t: G.t + YEAR * years }; chronicle(u, `${good ? 'Recebeu a bênção' : 'Foi amaldiçoado'}: ${n}`);
  if (u.pl) tell(PL.get(u.pl), `${good ? 'Bênção' : 'Maldição'}: ${n}`); return n;
}
function affects() {
  if (G.t % 20) return;
  for (const u of units) {
    if (u.k > 3 || u.hp <= 0) continue;
    if (u.buff && u.buff.t < G.t) { u.buff = null; continue; }
    if (u.buff && rnd() < .3) puff(u.x, u.y - .9, u.buff.good ? '#ffe98a' : '#9b5cc8', 1, .6);
    if (u.sick && rnd() < .3) puff(u.x, u.y - .9, '#8fd14f', 1, .5);
    if (!u.buff && rnd() < .02) affect(u, rnd() < .6 ? BLESS : CURSE);
  }
}
