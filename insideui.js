// Prédios: o botão "Entrar", e os botões do móvel que está ao alcance quando você está lá dentro.
let roomKey = '';
const myRoom = () => (net.guest ? (net.p && net.p.room) : roomState(PL.get('eu'))) || { homes: [] };
const ROOM_NAME = { loja: 'Loja', hospital: 'Hospital', torre: 'Torre do mago', ferraria: 'Ferraria', celeiro: 'Celeiro', casa: 'Sua casa' };
const roomTitle = (k, v) => k === 'taverna' ? innOf(v).pub : k === 'loja' ? (STOCK[v && v.r] || { n: 'Loja da cidade' }).n : ROOM_NAME[k];
function roomButtons(u, st, r) {
  const acts = [], go = a => () => cmd('sala', a * 1000000), add = (id, label, fn) => { const b = el('button', '', label); b.type = 'button'; b.id = id; b.onclick = fn; acts.push(b); };
  for (const a of spotNear(u, r)) {
    if (a === 1) add('rdrink', `Beber ${innOf(vils.get(r.v)).drink} (5)`, go(1));
    if (a === 2) { add('rheal', 'Curar (15)', go(2)); add('rrest', 'Renascer aqui', go(10)); }
    if (a === 3) add('rtalk', r.k === 'taverna' ? 'Ouvir boatos' : 'Conversar', go(3));
    if (a === 6) add('rsnack', 'Fazer um lanche', go(6));
    if (a === 9 && shopNear(u)) add('rshop', 'Ver o que vende', () => openPane('shop'));
    if (a === 9 && r.k === 'torre') add('rmago', 'Poções e feitiços', () => openPane('shop'));
    if (a === 11) add('rvelho', 'Falar com o velho', () => torreDialogo());
    if (a === 4) add('rbed', st.bed === r.i ? 'Levantar' : 'Deitar na cama', go(4));
    if (a === 5 && st.bed === r.i && st.mate) add('rlove', 'Ter um bebê', go(5));
  }
  if (r.k === 'taverna') { add('rkeeper', 'Falar com o taberneiro', () => abrirFixo('tab')); for (const g of [10, 50]) add('rdados' + g, `Jogar dados (${g})`, () => cmd('dados', g)); }
  add('rout', 'Sair', go(8)); return acts;
}
$('enter').onclick = () => { const u = meUnit(), here = u && placeNear(u, myRoom().homes); if (here) cmd('sala', 7000000 + here.i); };
function roomTick() {
  const u = mode === 'aventura' && meUnit(), st = u ? myRoom() : null;
  if (net.guest && st && st.in) G.rooms = { [st.in.slot]: st.in };
  const r = u && roomOf(u), here = u && !r && placeNear(u, st.homes);
  $('enter').hidden = !here; if (here) $('enter').textContent = `Entrar: ${roomTitle(here.k, here.v)}${here.k === 'estrela' && u.lvl < TORRE_NIVEL ? ` (nível ${TORRE_NIVEL})` : ''}`;
  $('inside').hidden = !r; if (!r) { roomKey = ''; return; }
  $('roomname').textContent = roomTitle(r.k, vils.get(r.v));
  const key = [r.k, r.slot, st.bed, st.mate, spotNear(u, r).join(), !!shopNear(u)].join(); if (key !== roomKey) { roomKey = key; $('roomacts').replaceChildren(...roomButtons(u, st, r)); }
}
setInterval(roomTick, 250);
