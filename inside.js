// Interiores: taverna, loja, hospital, ferraria, celeiro e a casa que você construiu. Lógica (roda no anfitrião).
const INNS = [ // um jeito por povo (o último vale para vilas livres)
  { pub: 'Estalagem do Cervo', drink: 'cerveja da casa', wall: '#8a5a3c', floor: '#c99a62', trim: '#ffd23f' },
  { pub: 'Salão das Folhas', drink: 'néctar de flores', wall: '#3f7a5c', floor: '#cfe0b0', trim: '#8df0d0' },
  { pub: 'Cervejaria da Montanha', drink: 'hidromel forte', wall: '#6b6f7e', floor: '#8d7a68', trim: '#ff8a2b' },
  { pub: 'Toca do Javali', drink: 'grogue fumegante', wall: '#5c3a2e', floor: '#7a5a40', trim: '#ff4a5e' },
  { pub: 'Taverna da Encruzilhada', drink: 'suco de frutas', wall: '#5a4a6e', floor: '#b08d6f', trim: '#b7a0ff' }
];
const RUMORS = ['Dizem que há uma saída no fundo das masmorras.', 'A cada mil anos uma criatura mítica desperta.', 'As armas lendárias mudam de povo para povo.', 'O rei do mal nunca para de espalhar a corrupção.', 'O baú da masmorra rende mais prêmios para quem vai em grupo.'];
const innOf = v => INNS[v && v.r < 4 ? v.r : 4];
function tavernSpot(v) {
  if (v._inn !== undefined && free(v._inn)) return v._inn;
  const s = shopSpot(v);
  for (let r = 3; r < 10; r++) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [-1, 1], [1, -1], [0, 1], [-1, -1], [1, 1]]) {
    const x = v.x + a * r, y = v.y + b * r; if (inside(x, y) && free(at(x, y)) && free(at(x, y) - 1) && free(at(x, y) + 1) && (s < 0 || dist(x, y, X(s), Y(s)) > 2)) return v._inn = at(x, y);
  }
  return v._inn = -1;
}
// pode entrar na casa: quem construiu, o cônjuge ou o grupo
function canHome(p, u, i) {
  const o = obj[i] === OB.HOUSE && G.myHouses && G.myHouses[i]; if (!o) return false; if (o === p.id) return true;
  const q = PL.get(o), w = q && byId.get(q.uid); return !!w && (u.mate === w.id || !!u.party && u.party === w.party);
}
const BUILDING = { [OB.HOSPITAL]: 'hospital', [OB.SMITHY]: 'ferraria', [OB.BARN]: 'celeiro' };
// o prédio em que dá para entrar a partir de onde o herói está. homes: casas liberadas para ele
function placeNear(u, homes) {
  if (!u || u.y >= SH) return null;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = (u.x | 0) + a, y = (u.y | 0) + b; if (!inside(x, y)) continue; const i = at(x, y), k = obj[i] === OB.HOUSE && homes.includes(i) ? 'casa' : BUILDING[obj[i]]; if (k) return { k, i, v: vils.get(own[i]) }; }
  for (const v of vils.values()) for (const [k, i] of [['taverna', tavernSpot(v)], ['loja', shopSpot(v)]]) if (i >= 0 && Math.hypot(X(i) + .5 - u.x, Y(i) + .5 - u.y) < 2.2) return { k, i, v };
  return null;
}
const lying = (p, i) => !!(p && p.bed && p.bed.i === i && p.bed.t > G.t);
// cônjuge que está na cama junto: outro jogador deitado, ou o cônjuge do jogo que esteja por perto
function bedMate(p, u, i) {
  const w = u.mate && byId.get(u.mate); if (!w || w.hp <= 0) return null;
  if (w.pl) return lying(PL.get(w.pl), i) ? w : null;
  return dist(w.x, w.y, X(i), Y(i)) < 14 ? w : null;
}
// o que a tela precisa saber (também vai para os convidados)
function roomState(p) {
  const u = p && byId.get(p.uid); if (!u) return { homes: [] };
  const homes = Object.keys(G.myHouses || {}).map(Number).filter(i => canHome(p, u, i)), i = p.bed && p.bed.t > G.t ? p.bed.i : -1, w = i >= 0 && bedMate(p, u, i);
  return { homes, bed: i, mate: w ? w.id : 0 };
}
// ações: 1 beber, 2 curar, 3 boato, 4 deitar/levantar, 5 interação do casal, 6 lanche
function roomAct(p, u, x) {
  const a = x / 1000000 | 0, i = x % 1000000, here = placeNear(u, roomState(p).homes); if (!here || here.i !== i) return tell(p, 'Chegue mais perto do prédio');
  const pay = g => p.gold >= g ? (p.gold -= g, true) : (tell(p, `Faltam ${Math.ceil(g - p.gold)} de ouro`), false);
  const heal = f => { u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * f); puff(u.x, u.y - .7, '#8fd14f', 8); };
  if (a === 1 && here.k === 'taverna') { if (!pay(5)) return; heal(.3); u.mp = maxMp(u); return tell(p, `Você bebeu ${innOf(here.v).drink}: vida e energia de volta`); }
  if (a === 2 && here.k === 'hospital') { if (!pay(15)) return; heal(1); return tell(p, 'Você foi curado'); }
  if (a === 3) return tell(p, pick(RUMORS));
  if (a === 6 && here.k === 'celeiro') { if (u.snack > G.t) return tell(p, 'Você acabou de comer'); u.snack = G.t + 600; heal(.15); return tell(p, 'Um lanche do celeiro'); }
  if (here.k !== 'casa') return;
  if (a === 4) { p.bed = lying(p, i) ? null : { i, t: G.t + 2400 }; if (p.bed) heal(.25); return; }
  if (a === 5 && lying(p, i)) {
    const w = bedMate(p, u, i); if (!w) return tell(p, 'Seu par precisa estar aqui');
    if (w.pl) { const q = PL.get(w.pl); q.ask = { from: p.id, name: u.n, kind: 'bebe', i, t: G.t + 1200 }; return tell(p, `Pedido enviado a ${w.n}`); }
    return newBaby(p, u, w, i);
  }
}
function newBaby(p, u, w, i) {
  if (u.mate !== w.id || u.age < ADULT || w.age < ADULT) return;
  if (u.babyY > year() - 5 || w.babyY > year() - 5) return tell(p, 'Ainda é cedo para outro filho');
  const k = rnd() < .5 ? u.k : w.k, o = k === u.k ? w.k : u.k;
  const skills = [...new Set([...(u.known || u.skills || (u.sk ? [u.sk] : [])), ...(w.known || w.skills || (w.sk ? [w.sk] : []))])];
  const cls = rnd() < .5 ? u.cls || w.cls : w.cls || u.cls, rank = [0, 1, 2].map(n => Math.max((u.rank || [])[n] || 0, (w.rank || [])[n] || 0)); if (!rank.some(Boolean)) rank[0] = 1;
  const st = u.st.map((s, n) => Math.max(rollStats(k, u, w)[n], Math.round((s + w.st[n]) / 2)));
  const c = spawn(k, X(i), Math.min(SH - 1, Y(i) + 1), { age: 0, v: u.v, hun: 0, st, mix: o !== k ? o : -1, par: u.id, par2: w.id, skills, sk: skills[0], cls, rank: cls ? rank : undefined, story: [[year(), 'Nasceu em casa']] });
  u.babyY = w.babyY = year(); child(u); child(w); if (o !== k) G.mixed++; emote(u, '❤️'); emote(w, '❤️');
  const msg = `Nasceu ${c.n}${o !== k ? `, ${RACES[k].meio.toLowerCase()} com sangue de ${RACES[o].sg.toLowerCase()}` : ''}, com as habilidades dos pais`;
  tell(p, msg); if (w.pl) tell(PL.get(w.pl), msg);
}
