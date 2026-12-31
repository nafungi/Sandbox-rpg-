// Aventureiros: NPCs que jogam como players (masmorras, duplas, trocas, evolução).
const AV_MAX = 24; // no mapa inteiro
const avs = () => units.filter(u => u.av && u.hp > 0);
function avSpawn(onde) { // onde: [x, y] escolhido no modo Criador
  const v = onde ? vilNear(onde[0], onde[1], 999) || pick([...vils.values()]) : pick([...vils.values()]); if (!v) return;
  const r = v.r < 4 ? v.r : rnd() * 4 | 0, i = find(onde ? at(onde[0], onde[1]) : at(v.x, v.y), r, j => walk(j, r) && !obj[j] && !fire[j], 200); if (!i) return;
  const j = i[i.length - 1], u = spawn(r, X(j), Y(j), { av: 1, v: v.id, age: 17 + rnd() * 8, trait: 'corajoso', gold: 30, loot: [{ t: pick(['w', 'a']), i: 1 + (rnd() * 3 | 0), req: 1 }], avl: 1 });
  setClass(u, pick(Object.keys(CLASSES))); u.job = u.cls === 'mago' ? 'mago' : ''; u.wp = CLASSES[u.cls].wp; u.ar = 0; u.hp = maxHp(u);
}
// dois aventureiros próximos trocam itens e podem formar dupla (ou entrar no grupo do outro)
function avMeet(u) {
  const w = near(u, 5, w => w.av && w.hp > 0 && !hostile(u, w) && (!w.party || w.party.startsWith('av:'))); if (!w) return;
  if (rnd() < .5) avSwap(u, w);
  if (u.party || rnd() > (w.party ? .08 : .4)) return;
  const key = w.party || 'av:' + w.id;
  if (!w.party || members(key).length < PARTY_MAX) { u.party = w.party = key; emote(u, 'aperto'); }
}
function avTick() {
  if (G.t % 60) return; for (const u of avs()) if (u.y < SH && (!u.party || u.party.startsWith('av:'))) avMeet(u); for (const u of avs()) if (u.y >= UY && u.hp < maxHp(u) * .4 && u.act !== 'voltar') { u.path = null; u.act = ''; } const n = avs().length; if (n < AV_MAX && rnd() < (n < 6 ? .5 : .12)) avSpawn(); }

// ---- itens ----
const avScore = (u, t, i) => t === 'w' ? WEAPONS[i].atk + (!!WEAPONS[i].magic === !!CLASSES[u.cls].magic ? 4 : 0) : t === 'a' ? ARMORS[i].def : JEWELRY[i].mod.reduce((s, x) => s + x, 0);
const avSlot = i => JEWELRY[i].slot === 'n' ? 'nk' : 'rg'; // colar ou anel
const avCur = (u, t, i) => t === 'w' ? u.wp : t === 'a' ? u.ar : (u[avSlot(i)] || 0) - 1;
const avBetter = (u, t, i) => { const c = avCur(u, t, i); return c < 0 || avScore(u, t, i) > avScore(u, t, c); };
// recebe um item: veste se for melhor, senão guarda para trocar
function avGet(u, t, i, req = 1) {
  const l = u.loot || (u.loot = []);
  if (avBetter(u, t, i)) { const c = avCur(u, t, i); if (c > 0 || t === 'j' && c === 0) l.push({ t, i: c, req: 1 }); if (t === 'w') u.wp = i; else if (t === 'a') u.ar = i; else u[avSlot(i)] = i + 1; }
  else l.push({ t, i, req });
  if (l.length > 6) { const it = l.shift(); u.gold += sellPrice(it); }
}
function avSwap(a, b) {
  const give = (x, y) => { const k = (x.loot || []).findIndex(it => avBetter(y, it.t, it.i)); if (k < 0) return null; const [it] = x.loot.splice(k, 1); avGet(y, it.t, it.i, it.req); return it; };
  const x = give(a, b), y = give(b, a); if (!x && !y) return;
  emote(a, 'aperto'); if (rnd() < .3) say(`${a.n} e ${b.n} trocaram itens`, '#8df0d0');
}
// oferta vinda de um jogador: recebe de presente, compra ou troca
function avDeal(p, u, w, k, mode) {
  const it = bagOf(p)[k]; if (!it) return;
  const m = { t: it.t, i: it.i, req: it.req }, gear = it.t === 'w' || it.t === 'a' || it.t === 'j';
  let back = null;
  if (mode === 1 || mode === 2) {
    const price = sellPrice(m) * mode;
    if (mode === 2 && !(gear && avBetter(w, m.t, m.i))) return tell(p, `${w.n} não quer pagar tanto`);
    if (w.gold < price) return tell(p, `${w.n} não tem ouro suficiente`);
    w.gold -= price; p.gold += price; tell(p, `${w.n} comprou por ${price} de ouro`);
  } else if (mode === 3) {
    const j = (w.loot || []).findIndex(o => sellPrice(o) <= sellPrice(m) * 1.25); if (j < 0) return tell(p, `${w.n} não tem nada para dar em troca`);
    [back] = w.loot.splice(j, 1);
  }
  takeOne(p, k); if (gear) avGet(w, m.t, m.i, m.req);
  if (back) { addItem(p, back.t, back.i, back.req); tell(p, `Troca feita: você recebeu ${itemName(back)}`); }
  else if (!mode) { w.like = (w.like || 0) + .25; tell(p, `${w.n} agradeceu o presente`); }
  emote(w, 'feliz');
}

// ---- comportamento ----
const avLead = u => u.party.startsWith('av:') ? byId.get(+u.party.slice(3)) : null;
const avWalk = (u, i, j, act, d = 1.6, max = N) => go(u, find(i, u.k, q => dist(X(q), Y(q), X(j), Y(j)) < d, max), act, 2);
function avGrow(u) {
  while (u.avl < u.lvl) { u.avl++; const s = [u.main, (u.main + 1) % 3, (u.main + 2) % 3].find(s => u.rank[s] < MAXRANK && u.lvl >= needLevel(s, u.rank[s] + 1, u.main)); if (s !== undefined) u.rank[s]++; }
}
function avChest(u, n, d, i) {
  const gold = 60 + d.lvl * 30, team = units.filter(w => w.hp > 0 && (w === u || u.party && w.party === u.party && w.av && dist(u.x, u.y, w.x, w.y) < 10));
  obj[i] = 0; d.full = false; d.back = year() + 15; redraw(X(i), Y(i), 2);
  const pool = lootPool(150);
  for (const w of team) { const [t, k] = pick(pool); avGet(w, t, k); w.gold += Math.floor(gold / team.length); gain(w, (40 + n * 30) * 1.2 / team.length); }
  say(`${u.n}${team.length > 1 ? ' e companhia' : ''} saquearam: ${DEN_NAME[n]}`, '#b7a0ff');
  teleport(u, d.x, d.y + 1); for (const w of team) { w.x = u.x; w.y = u.y; w.goal = 'vila'; w.gn = 0; } // sai pela porta ao lado do baú
}
function avDen(u, i) {
  const n = X(i) / SLOT | 0, d = G.dens[n]; if (!d) return false;
  const boss = units.find(w => w.den === n + 1 && w.boss && w.hp > 0);
  let chest = -1; for (let y = UY; y < MY && chest < 0; y++) for (let x = n * SLOT; x < (n + 1) * SLOT; x++) if (obj[at(x, y)] === OB.CHEST) { chest = at(x, y); break; }
  const flee = u.hp < maxHp(u) * .4;
  if (!flee && boss) { if (dist(u.x, u.y, boss.x, boss.y) < 7) { u.foe = boss.id; u.hunt = 80; return true; } if (avWalk(u, i, at(boss.x, boss.y), 'explorar', 5, 6000)) return true; }
  if (!flee && !boss && chest >= 0 && !heroiLaDentro(n)) { if (dist(u.x, u.y, X(chest) + .5, Y(chest) + .5) < 2.2) { avChest(u, n, d, chest); return true; } if (avWalk(u, i, chest, 'explorar', 2, 6000)) return true; }
  const out = at(d.ux, d.uy);
  if (dist(u.x, u.y, d.ux + .5, d.uy + .5) < 2 || !avWalk(u, i, out, 'voltar', 2, 6000)) { teleport(u, d.x, d.y + 1); u.goal = 'vila'; u.gn = 0; }
  return true;
}
function avThink(u, i) {
  if (u.equipe) { // equipe de socorro: marcha até a vila atacada e fica lutando por perto
    const a = vils.get(u.equipe); if (!a) { u.equipe = 0; u.guarnicao = 1; return; }
    if (dist(u.x, u.y, a.x, a.y) <= 6) { u.act = 'guardar'; return wander(u, 3); }
    if (!(G.t < u.semRota) && go(u, find(i, u.k, j => dist(X(j), Y(j), a.x, a.y) < 4, 9000), 'marchar', 2)) return;
    u.semRota = G.t < u.semRota ? u.semRota : G.t + 100; u.act = 'marchar'; stepTo(u, a.x + .5, a.y + .5, speedOf(u)); return;
  }
  if (u.guarnicao) { // guarnição: fica na vila; o combate é tratado antes
    const v = vils.get(u.v); if (!v) { delete u.guarnicao; return; }
    if (dist(u.x, u.y, v.x, v.y) > 6 && (go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 4, 6000), 'guardar', 2) || stepTo(u, v.x + .5, v.y + .5, speedOf(u)) !== null)) return;
    u.act = 'guardar'; return wander(u, 3);
  }
  if (u.reforco) { // reforço da divisa: fica parado no posto; só volta se for empurrado
    const p = u.posto; if (!p) return; const dx = p[0] + .5 - u.x, dy = p[1] + .5 - u.y, d = Math.hypot(dx, dy); if (d > 1.5) { const k = Math.min(speedOf(u), d) / d; u.x += dx * k; u.y += dy * k; } u.act = "guardar"; u.path = null; return;
  }
  avGrow(u);
  const l = u.party && avLead(u);
  if (l === u && (G.t + u.id) % 100 === 0 && members(u.party).length < 2) u.party = '';
  if (u.party && u.party.startsWith('av:') && l !== u) { // segue o líder da dupla ou do grupo
    if (!l || l.hp <= 0 || l.party !== u.party) u.party = '';
    else {
      if (dist(u.x, u.y, l.x, l.y) > 26 || (u.y >= UY) !== (l.y >= UY)) { u.x = l.x; u.y = l.y; u.path = null; return; }
      if (dist(u.x, u.y, l.x, l.y) > 2.5 && avWalk(u, i, at(l.x, l.y), 'seguir', 2, 900)) return;
      u.act = 'seguir'; u.w = 6; u.path = null; return;
    }
  }
  if (i >= W * UY && i < W * MY) { if (avDen(u, i)) return; const v = vils.get(u.v); if (v) { u.x = v.x + .5; u.y = v.y + .5; u.path = null; } return; }
  if (i >= W * SH) return void wander(u, 3);
  const v = vils.get(u.v) || [...vils.values()][0]; if (!v) return void wander(u, 6); u.v = v.id;
  if (u.hp < maxHp(u) * .6) u.goal = 'vila';
  if (!u.goal || (u.gn = (u.gn || 0) + 1) > 60) { const r = rnd(); u.goal = r < (u.party || u.lvl > 2 ? .5 : .05) && G.dens.length ? 'masmorra' : r < .8 ? 'caca' : 'viagem'; u.gn = 0; u.dn = rnd() * G.dens.length | 0; u.to = pick([...vils.keys()]); }
  if (u.goal === 'masmorra') {
    const d = G.dens[u.dn];
    if (d && dist(u.x, u.y, d.x + .5, d.y + .5) < 2) { if (!d.full && !heroiLaDentro(u.dn)) fillDen(d, u.dn); teleport(u, d.ux, d.uy + 2); u.goal = ''; return; }
    if (d && avWalk(u, i, at(d.x, d.y), 'viajar')) return;
    u.goal = 'caca';
  }
  if (u.goal === 'caca') { const m = near(u, 18, m => m.k > 3 && !m.ally && !m.wb && (isPred(m.k) || isPrey(m.k) && u.hun > 40 || isMon(m.k) && m.hp < maxHp(u) * 2)); if (m) { u.foe = m.id; u.hunt = 100; u.act = 'caçar'; return; } return void wander(u, 9); }
  if (u.goal === 'viagem') { const t = vils.get(u.to); if (t && dist(u.x, u.y, t.x, t.y) > 4 && avWalk(u, i, at(t.x, t.y), 'viajar', 3)) return; if (t) u.v = t.id; u.goal = ''; return; }
  // na vila: descansa e compra arma melhor
  if (dist(u.x, u.y, v.x, v.y) > 4 && avWalk(u, i, at(v.x, v.y), 'voltar', 3)) return;
  u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .2); u.hun = 0; u.act = 'descansar'; u.w = 40; u.path = null;
  if (u.hp >= maxHp(u) * .9) u.goal = '';
  const buy = WEAPONS.map((x, k) => k).filter(k => WEAPONS[k].price && WEAPONS[k].price <= u.gold && avBetter(u, 'w', k))[0];
  if (buy !== undefined) { u.gold -= WEAPONS[buy].price; avGet(u, 'w', buy); }
}
