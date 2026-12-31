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
  if (typeof ehCentral === 'function' && ehCentral(v) && v.quartel && free(vaga(MERCADO.taverna, v))) return v._inn = vaga(MERCADO.taverna, v);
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
  const torre = typeof torreAqui === 'function' && torreAqui(u); if (torre) return torre;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = (u.x | 0) + a, y = (u.y | 0) + b; if (!inside(x, y)) continue; const i = at(x, y), k = obj[i] === OB.HOUSE && homes.includes(i) ? 'casa' : ehTorre(i) ? 'torre' : BUILDING[obj[i]]; if (k) return { k, i, v: vils.get(own[i]) }; }
  for (const v of vils.values()) for (const [k, i] of [['taverna', tavernSpot(v)], ['loja', shopSpot(v)]]) if (i >= 0 && Math.hypot(X(i) + .5 - u.x, Y(i) + .5 - u.y) < 2.2) return { k, i, v };
  return null;
}
const lying = (p, i) => !!(p && p.bed && p.bed.i === i && p.bed.t > G.t);
// cônjuge que está na cama junto: outro jogador deitado, ou o cônjuge do jogo que esteja por perto
function bedMate(p, u, i) {
  const w = u.mate && byId.get(u.mate); if (!w || w.hp <= 0) return null;
  if (w.pl) return lying(PL.get(w.pl), i) ? w : null;
  return roomOf(w) && roomOf(w) === roomOf(u) || dist(w.x, w.y, X(i), Y(i)) < 14 ? w : null;
}
// ---- as salas: ficam numa faixa do mapa entre a superfície e o subsolo, e você anda nelas ----
const ROOM_Y = SH + 1, ROOM_W = 18, ROOM_H = 13, ROOM_GAP = 19, SLOTS = Math.floor((W - 1) / ROOM_GAP);
// móveis: [tipo, x, y, largura, altura, bloqueia, ações (só no móvel que se usa)]
const LAYOUT = {
  taverna: [['counter', 2, 4, 5, 1, 1, [1, 3]], ['shelf', 2, 1, 5, 2, 0], ['fireplace', 12, 1, 3, 2, 0], ['table', 10, 5, 2, 1, 1], ['chair', 9, 5, 1, 1, 0], ['chair', 12, 5, 1, 1, 0], ['table', 4, 8, 2, 1, 1], ['chair', 3, 8, 1, 1, 0], ['chair', 6, 8, 1, 1, 0], ['table', 12, 9, 2, 1, 1], ['chair', 14, 9, 1, 1, 0], ['barrel', 15, 3, 1, 1, 1], ['barrel', 15, 4, 1, 1, 1], ['rug', 7, 9, 4, 3, 0]],
  hospital: [['counter', 7, 4, 4, 1, 1, [2, 3]], ['sickbed', 2, 4, 2, 2, 1], ['sickbed', 2, 8, 2, 2, 1], ['sickbed', 14, 4, 2, 2, 1], ['sickbed', 14, 8, 2, 2, 1], ['cross', 8, 1, 2, 2, 0], ['shelf', 2, 1, 4, 2, 0], ['shelf', 12, 1, 4, 2, 0], ['plant', 5, 10, 1, 1, 1], ['plant', 12, 10, 1, 1, 1]],
  torre: [['counter', 6, 5, 6, 1, 1, [9, 3]], ['shelf', 2, 1, 5, 2, 0], ['shelf', 11, 1, 5, 2, 0], ['cauldron', 2, 5, 2, 2, 1], ['crystal', 14, 5, 2, 2, 1], ['table', 3, 9, 2, 1, 1], ['plant', 15, 10, 1, 1, 1], ['rug', 6, 7, 6, 3, 0]],
  ferraria: [['counter', 9, 5, 4, 1, 1, [3, 9]], ['forge', 2, 3, 3, 2, 1], ['anvil', 6, 5, 1, 1, 1], ['rack', 8, 1, 4, 2, 0], ['rack', 13, 1, 3, 2, 0], ['barrel', 15, 8, 1, 1, 1], ['crate', 2, 9, 2, 2, 1], ['anvil', 5, 8, 1, 1, 1]],
  loja: [['counter', 6, 5, 6, 1, 1, [9, 3]], ['shelf', 2, 1, 5, 2, 0], ['shelf', 11, 1, 5, 2, 0], ['crate', 2, 5, 2, 2, 1], ['crate', 14, 5, 2, 2, 1], ['barrel', 2, 9, 1, 1, 1], ['barrel', 3, 10, 1, 1, 1], ['plant', 15, 10, 1, 1, 1], ['rug', 6, 7, 6, 3, 0]],
  celeiro: [['hay', 2, 3, 3, 2, 1, [6]], ['hay', 13, 3, 3, 2, 1], ['hay', 2, 8, 2, 2, 1], ['crate', 13, 8, 2, 2, 1], ['barrel', 6, 3, 1, 1, 1], ['barrel', 7, 3, 1, 1, 1], ['rack', 9, 1, 4, 2, 0]],
  casa: [['bed', 2, 4, 4, 3, 1, [4, 5]], ['wardrobe', 7, 1, 2, 3, 0], ['fireplace', 12, 1, 3, 2, 0], ['table', 11, 6, 3, 1, 1], ['chair', 10, 6, 1, 1, 0], ['chair', 14, 6, 1, 1, 0], ['crib', 3, 9, 2, 1, 1], ['shelf', 2, 1, 3, 2, 0], ['plant', 15, 10, 1, 1, 1], ['rug', 8, 8, 5, 3, 0]]
};
// planta da sala: na casa, os móveis que o dono mudou de lugar ficam em r.mov
const layoutDe = r => r.mov ? LAYOUT[r.k].map((m, n) => r.mov[n] ? [m[0], ...r.mov[n], ...m.slice(3)] : m) : LAYOUT[r.k];
const roomX = slot => 1 + slot * ROOM_GAP;
const roomOf = u => u && u.y >= SH && u.y < UY && G.rooms ? G.rooms[Math.floor((u.x - 1) / ROOM_GAP)] || null : null;
function buildRoom(slot, r) {
  const x0 = roomX(slot);
  for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < ROOM_W; x++) { const i = at(x0 + x, ROOM_Y + y); ter[i] = x > 0 && x < ROOM_W - 1 && y > 2 && y < ROOM_H - 1 ? TER.CAVE : TER.ROCKU; obj[i] = 0; fire[i] = 0; own[i] = 0; }
  for (const x of [8, 9]) ter[at(x0 + x, ROOM_Y + ROOM_H - 1)] = TER.CAVE; // porta
  for (const [, x, y, w, h, solid] of layoutDe(r)) if (solid) for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) ter[at(x0 + a, ROOM_Y + b)] = TER.ROCKU;
  redraw(x0 + 9, ROOM_Y + 6, 12);
}
// ação disponível: a do móvel que está ao alcance
function spotNear(u, r) {
  const x0 = roomX(r.slot);
  for (const [, x, y, w, h, , acts] of layoutDe(r)) if (acts && u.x > x0 + x - 1.6 && u.x < x0 + x + w + 1.6 && u.y > ROOM_Y + y - 1 && u.y < ROOM_Y + y + h + 1.8) return acts;
  return [];
}
function enterHouse(p, u, here) {
  G.rooms = G.rooms || {}; let slot = -1;
  for (let n = 0; n < SLOTS; n++) if (G.rooms[n] && G.rooms[n].i === here.i && G.rooms[n].k === here.k) slot = n;
  if (slot < 0) for (let n = 0; n < SLOTS && slot < 0; n++) if (!units.some(w => w.pl && roomOf(w) && roomOf(w) === G.rooms[n])) slot = n;
  if (slot < 0) return tell(p, 'Está cheio demais agora');
  if (!G.rooms[slot] || G.rooms[slot].i !== here.i || G.rooms[slot].k !== here.k) { G.rooms[slot] = { slot, k: here.k, i: here.i, v: here.v ? here.v.id : 0, r: here.v ? here.v.r : 4 }; buildRoom(slot, G.rooms[slot]); }
  if (here.k === 'casa') { const R_ = G.rooms[slot], c = casaDe(here.i); R_.mov = c.mov || (c.mov = {}); R_.held = null; buildRoom(slot, R_); }
  p.back = [u.x | 0, u.y | 0]; const mate = here.k === 'casa' && u.mate && byId.get(u.mate);
  const bring = mate && !mate.pl && dist(mate.x, mate.y, u.x, u.y) < 14 ? mate : null; if (bring) bring.back = [bring.x | 0, bring.y | 0];
  teleport(u, roomX(slot) + 8, ROOM_Y + ROOM_H - 3); if (bring) { bring.x = roomX(slot) + 9.5; bring.y = ROOM_Y + 8.5; bring.path = null; bring.act = ''; bring.w = 600; }
  u.gate = G.t + 20; p.walk = 0;
}
function exitHouse(p, u) {
  const r = roomOf(u); if (!r) return; const [x, y] = p.back || [vils.values().next().value.x, vils.values().next().value.y];
  teleport(u, x, y); u.gate = G.t + 30; p.bed = null; p.walk = 0; u.lie = false;
  if (!units.some(w => w.pl && roomOf(w) === r)) for (const w of units) if (!w.pl && w.back && roomOf(w) === r) { w.x = w.back[0] + .5; w.y = w.back[1] + .5; w.back = null; w.w = 0; w.path = null; w.lie = false; }
}
// o que a tela precisa saber (também vai para os convidados)
function roomState(p) {
  const u = p && byId.get(p.uid); if (!u) return { homes: [] };
  const homes = Object.keys(G.myHouses || {}).map(Number).filter(i => canHome(p, u, i)), i = p.bed && p.bed.t > G.t ? p.bed.i : -1, w = i >= 0 && bedMate(p, u, i);
  return { homes, bed: i, mate: w ? w.id : 0, in: roomOf(u) };
}
// ações: 1 beber, 2 curar, 3 conversar, 4 deitar/levantar, 5 interação do casal, 6 lanche, 7 entrar, 8 sair
function roomAct(p, u, x) {
  const a = x / 1000000 | 0, r = roomOf(u);
  if (a === 7) { const here = !r && placeNear(u, roomState(p).homes); if (!here || here.i !== x % 1000000) return tell(p, 'Chegue mais perto do prédio'); if (here.k === 'estrela' && u.lvl < TORRE_NIVEL) return tell(p, `A porta só abre no nível ${TORRE_NIVEL}`); return enterHouse(p, u, here); }
  if (!r) return; if (a === 8) return exitHouse(p, u);
  if (a === 10) { if (r.k !== 'hospital' || !spotNear(u, r).includes(2)) return tell(p, 'Chegue mais perto do balcão'); p.rp = { t: 'hosp', i: r.i }; return tell(p, 'Você passa a renascer neste hospital'); }
  if (!spotNear(u, r).includes(a)) return tell(p, 'Chegue mais perto');
  const i = r.i, pay = g => p.gold >= g ? (p.gold -= g, true) : (tell(p, `Faltam ${Math.ceil(g - p.gold)} de ouro`), false);
  const heal = f => { u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * f); puff(u.x, u.y - .7, '#8fd14f', 8); };
  if (a === 1) { if (!pay(5)) return; heal(.3); u.mp = maxMp(u); return tell(p, `Você bebeu ${innOf(vils.get(r.v)).drink}: vida e energia de volta`); }
  if (a === 2) { if (!pay(15)) return; heal(1); return tell(p, 'Você foi curado'); }
  if (a === 3) return tell(p, pick(RUMORS));
  if (a === 6) { if (u.snack > G.t) return tell(p, 'Você acabou de comer'); u.snack = G.t + 600; heal(.15); return tell(p, 'Um lanche do celeiro'); }
  if (a === 4) { // deitar: o corpo vai para a cama (sem corpo em pé); levantar: sai para o lado
    const x0 = roomX(r.slot), w = bedMate(p, u, i), lie = !lying(p, i), [, bx, by] = layoutDe(r)[0], cama = x0 + bx, pe = ROOM_Y + by; // a cama é o primeiro móvel da casa
    p.bed = lie ? { i, t: G.t + 2400 } : null; u.lie = lie; u.path = null; u.act = ''; u.w = 0;
    if (lie) { heal(.25); u.x = cama + 1.5; u.y = pe + 1.5; } else { u.x = x0 + 9.5; u.y = ROOM_Y + 8.5; }
    if (w && !w.pl) { w.lie = lie; w.path = null; w.act = ''; w.w = 0; if (lie) { w.x = cama + 2.5; w.y = pe + 1.5; } else { w.x = x0 + 10.5; w.y = ROOM_Y + 8.5; } }
    return;
  }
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
  u.babyY = w.babyY = year(); child(u); child(w); if (o !== k) G.mixed++; emote(u, 'coracao'); emote(w, 'coracao');
  const msg = `Nasceu ${c.n}${o !== k ? `, ${RACES[k].meio.toLowerCase()} com sangue de ${RACES[o].sg.toLowerCase()}` : ''}, com as habilidades dos pais`;
  tell(p, msg); if (w.pl) tell(PL.get(w.pl), msg);
}
