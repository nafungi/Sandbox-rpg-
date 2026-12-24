// Interiores: o botão "Entrar", o desenho da sala e as ações.
let room = null, roomKey = '';
const myRoom = () => (net.guest ? (net.p && net.p.room) : roomState(PL.get('eu'))) || { homes: [] };
const ROOM_NAME = { loja: 'Loja', hospital: 'Hospital', ferraria: 'Ferraria', celeiro: 'Celeiro', casa: 'Sua casa' };
const roomTitle = r => r.k === 'taverna' ? innOf(r.v).pub : r.k === 'loja' ? (STOCK[r.v && r.v.r] || { n: 'Loja da cidade' }).n : ROOM_NAME[r.k];
function drawRoom(u, st) {
  const c = $('roomcv'), g = c.getContext('2d'), I = innOf(room.v), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.imageSmoothingEnabled = false;
  R(0, 0, 120, 44, I.wall); R(0, 44, 120, 36, I.floor); R(0, 42, 120, 2, I.trim);
  for (let x = 8; x < 120; x += 16) R(x, 44, 1, 36, '#00000022');
  R(52, 10, 16, 14, '#2a2340'); R(54, 12, 12, 10, nightness() > 0 ? '#1c2350' : '#9fd8ff'); R(59, 12, 2, 10, '#2a2340'); // janela
  const person = (w, x, y) => { const s = (w.ar ? S.gear[w.k][w.ar] : w.mix >= 0 && S.mix[w.k][w.mix] || S.unit[w.k])[0]; g.drawImage(s, x - s.width, y - s.height * 2 + 2, s.width * 2, s.height * 2); };
  const head_ = (w, x, y) => { const s = (w.mix >= 0 && S.mix[w.k][w.mix] || S.unit[w.k])[0]; g.drawImage(s, 0, 0, s.width, 7, x - s.width, y, s.width * 2, 14); };
  const table = (x, y) => { R(x, y, 18, 4, '#8a5a30'); R(x + 2, y + 4, 2, 8, '#6b4423'); R(x + 14, y + 4, 2, 8, '#6b4423'); R(x + 6, y - 4, 4, 4, I.trim); };
  if (room.k === 'taverna') { R(6, 14, 34, 3, '#6b4423'); for (let n = 0; n < 5; n++) R(8 + n * 6, 7, 4, 7, [I.trim, '#e8404f', '#8fd14f'][n % 3]); R(4, 46, 40, 10, '#8a5a30'); R(4, 46, 40, 2, I.trim); table(84, 56); person({ k: room.v && room.v.r < 4 ? room.v.r : 0, mix: -1 }, 24, 50); person(u, 68, 70); }
  else if (room.k === 'casa') {
    const lie = st.bed === room.i, mate = lie && st.mate && byId.get(st.mate);
    R(8, 20, 16, 22, '#6b4423'); R(10, 22, 12, 8, '#8a5a30'); table(92, 54); // armário e mesa
    R(36, 34, 48, 34, '#6b4423'); R(38, 36, 44, 30, '#f4f1ea'); R(42, 38, 16, 8, '#ffffff'); R(62, 38, 16, 8, '#ffffff');
    if (lie) { head_(u, 50, 36); if (mate) head_(mate, 70, 36); R(38, 49, 44, 17, I.trim); R(38, 49, 44, 3, '#ffffff'); if (mate) { g.fillStyle = '#ff5a8a'; g.font = '8px sans-serif'; g.fillText('❤', 56, 30 - (performance.now() / 300 % 4)); } }
    else { R(38, 49, 44, 17, I.trim); person(u, 100, 76); const w = u.mate && byId.get(u.mate); if (w && dist(w.x, w.y, u.x, u.y) < 8) person(w, 20, 76); }
    const baby = units.find(w => (w.par === u.id || w.par2 === u.id) && w.age < 3);
    if (baby) { R(96, 30, 18, 10, '#8a5a30'); R(98, 28, 14, 5, '#f4f1ea'); head_(baby, 105, 18); }
  } else {
    R(30, 46, 60, 10, '#8a5a30'); R(30, 46, 60, 2, I.trim);
    if (room.k === 'hospital') { R(10, 12, 14, 14, '#f4f1ea'); R(15, 14, 4, 10, '#e8404f'); R(12, 17, 10, 4, '#e8404f'); }
    else if (room.k === 'ferraria') { R(8, 16, 22, 26, '#3a3340'); R(12, 28, 14, 12, '#ff8a2b'); R(15, 33, 8, 7, '#ffd23f'); for (let n = 0; n < 4; n++) { R(80 + n * 8, 10, 2, 18, '#dfe6f0'); R(78 + n * 8, 26, 6, 2, '#8a5a30'); } }
    else if (room.k === 'celeiro') { for (const [x, y] of [[8, 52], [20, 52], [14, 42], [94, 54]]) { R(x, y, 14, 12, '#e0b84a'); R(x, y + 5, 14, 2, '#b8860b'); } }
    else { for (let n = 0; n < 6; n++) { R(8 + n * 18, 28, 10, 2, '#6b4423'); R(10 + n * 18, 21, 6, 7, [I.trim, '#e8404f', '#7fd4ff'][n % 3]); } }
    person({ k: room.v && room.v.r < 4 ? room.v.r : 0, mix: -1 }, 60, 52); person(u, 96, 76);
  }
}
function roomButtons(u, st) {
  const acts = [], go = a => () => cmd('sala', a * 1000000 + room.i), add = (id, label, fn) => { const b = el('button', '', label); b.type = 'button'; b.id = id; b.onclick = fn; acts.push(b); };
  if (room.k === 'taverna') { add('rdrink', `Beber ${innOf(room.v).drink} (5)`, go(1)); add('rrumor', 'Ouvir boatos', go(3)); }
  if (room.k === 'hospital') add('rheal', 'Curar (15)', go(2));
  if (room.k === 'celeiro') add('rsnack', 'Fazer um lanche', go(6));
  if ((room.k === 'loja' || room.k === 'ferraria') && shopNear(u)) add('rshop', 'Ver o que vende', () => { leaveBuilding(); openPane('shop'); });
  if (room.k === 'ferraria') add('rtalk', 'Conversar com o ferreiro', go(3));
  if (room.k === 'casa') { const lie = st.bed === room.i; add('rbed', lie ? 'Levantar' : 'Deitar na cama', go(4)); if (lie && st.mate) add('rlove', 'Ter um bebê', go(5)); }
  add('rout', 'Sair', leaveBuilding); return acts;
}
function leaveBuilding() { if (room && room.k === 'casa' && myRoom().bed === room.i) cmd('sala', 4000000 + room.i); room = null; $('inside').hidden = true; }
$('enter').onclick = () => { const u = meUnit(), here = u && placeNear(u, myRoom().homes); if (!here) return; room = here; roomKey = ''; $('inside').hidden = false; roomTick(); };
function roomTick() {
  const u = mode === 'aventura' && meUnit(), st = u ? myRoom() : null, here = u && placeNear(u, st.homes);
  $('enter').hidden = !here || !!room; if (here && !room) $('enter').textContent = `Entrar: ${roomTitle(here)}`;
  if (!room) return;
  if (!u || !here || here.i !== room.i) return leaveBuilding();
  $('roomname').textContent = roomTitle(room); drawRoom(u, st);
  const key = [room.k, st.bed, st.mate, !!shopNear(u)].join(); if (key !== roomKey) { roomKey = key; $('roomacts').replaceChildren(...roomButtons(u, st)); }
}
setInterval(roomTick, 300);
