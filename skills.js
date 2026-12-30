// Poderes dos personagens: sorteados, do simples (nível 1) ao lendário (nível 4). Números aqui.
const TIER = ['', 'Comum', 'Raro', 'Épico', 'Lendário'];
const SKILLS = { // nome, nível, recarga em segundos, descrição
  golpe: ['Golpe forte', 1, 5, 'Um ataque com o dobro da força'], cura: ['Cura leve', 1, 12, 'Recupera parte da própria saúde'], corrida: ['Corrida', 1, 12, 'Anda muito mais rápido por um tempo'], pedrada: ['Pedrada', 1, 4, 'Acerta um inimigo à distância'], grito: ['Grito', 1, 15, 'Assusta os inimigos próximos'],
  barreira: ['Barreira', 2, 14, 'Um escudo que impede qualquer dano por um tempo'],
  fogo: ['Bola de fogo', 2, 8, 'Queima um inimigo distante'], gelo: ['Raio de gelo', 2, 10, 'Fere e congela um inimigo'], dreno: ['Dreno de vida', 2, 10, 'Tira saúde do inimigo para você'], teia: ['Teia', 2, 14, 'Prende os inimigos ao redor'], bencao: ['Cura em grupo', 2, 16, 'Cura os aliados próximos'],
  corrente: ['Corrente elétrica', 3, 12, 'O raio salta entre quatro inimigos'], lobos: ['Chamar lobos', 3, 30, 'Dois lobos lutam ao seu lado'], salto: ['Teleporte', 3, 8, 'Some e reaparece mais à frente'], nevasca: ['Nevasca', 3, 22, 'Congela e fere tudo ao redor'],
  meteoros: ['Chuva de meteoros', 4, 35, 'Meteoros caem sobre todos os inimigos'], dragao: ['Sopro do dragão', 4, 30, 'Um fogo enorme varre os inimigos'], exercito: ['Exército dos mortos', 4, 45, 'Cinco esqueletos obedecem você'], tempo: ['Parar o tempo', 4, 60, 'Todos os inimigos ficam parados'], milagre: ['Milagre', 4, 60, 'Cura por completo e protege os aliados']
,
  flecha: ['Flecha', 1, 4, 'Uma flecha que alcança longe'], foco: ['Foco', 1, 25, 'Recupera mana ou energia'],
  veneno: ['Nuvem venenosa', 2, 14, 'Envenena e adoece os inimigos ao redor'], duplo: ['Golpe duplo', 2, 8, 'Dois ataques seguidos no mesmo alvo'],
  furacao: ['Furacão', 3, 16, 'Cria um tornado que persegue e arrasta os inimigos'], chuva: ['Chuva curativa', 3, 25, 'Cura os aliados e apaga o fogo em volta'], guardiao: ['Guardião de pedra', 3, 45, 'Um golem luta ao seu lado'],
  tremor: ['Tremor', 3, 18, 'O chão treme: fere e atordoa quem está perto'],
  tempestade: ['Tempestade de raios', 4, 40, 'Raios atingem todos os inimigos à vista'], imortal: ['Fúria imortal', 4, 60, 'Cura, escudo e velocidade ao mesmo tempo']
};
function rollSkill(min, max = min, have = []) { const c = Object.keys(SKILLS).filter(k => !k.includes(':') && SKILLS[k][1] >= min && SKILLS[k][1] <= max && !have.includes(k)); return pick(c.length ? c : Object.keys(SKILLS)); }
const npcSkill = () => { const r = rnd(), t = r < .7 ? 1 : r < .92 ? 2 : r < .99 ? 3 : 4; return rollSkill(t); };
function learn(u, id) {
  u.skills = u.skills || []; if (u.skills.includes(id)) return false;
  if (u.pl) { // herói: tudo o que ganha fica guardado; equipa se houver vaga
    const k = knownOf(u); if (k.includes(id)) return false; k.push(id); if (u.skills.length < 4) u.skills.push(id); const q = PL.get(u.pl); if (q) tell(q, `Novo poder ${TIER[SKILLS[id][1]].toLowerCase()}: ${SKILLS[id][0]}`); return true;
  }
  if (u.skills.length < 4) u.skills.push(id); else { let w = 0; u.skills.forEach((s, i) => { if (SKILLS[s][1] < SKILLS[u.skills[w]][1]) w = i; }); if (SKILLS[id][1] < SKILLS[u.skills[w]][1]) return false; u.skills[w] = id; }
  const p = u.pl && PL.get(u.pl); if (p) tell(p, `Novo poder ${TIER[SKILLS[id][1]].toLowerCase()}: ${SKILLS[id][0]}`); return true;
}
function levelSkill(u) {
  if (u.pl) return; // herói aprende pela árvore
  const l = u.lvl; if (![4, 8, 12, 16, 20].includes(l) && !(l > 20 && l % 6 === 0)) return;
  const [a, b] = l === 4 ? [1, 2] : l === 8 ? [2, 2] : l === 12 ? [2, 3] : l === 16 ? [3, 3] : [3, 4];
  learn(u, rnd() < .08 ? rollSkill(4, 4, u.known || u.skills) : rollSkill(a, b, u.known || u.skills));
}
function summon(u, k, n, secs, hpk = 1) { for (let a = 0; a < n; a++) { const x = u.x + rnd() * 2 - 1 | 0, y = u.y + rnd() * 2 - 1 | 0, ok = inside(x, y) && walk(at(x, y), k), w = spawn(k, ok ? x : u.x | 0, ok ? y : u.y | 0, { age: 1 }); w.hp = maxHp(w) * hpk; w.ally = u.id; w.ttl = G.t + secs * 20; byId.set(w.id, w); puff(w.x, w.y - .4, '#b7a0ff', 8, 1); } }
function cast(u, id) {
  const S_ = SKILLS[id]; if (!S_) return false; if (u.pl && typeof sfx === 'function') sfx('spell');
  if (id.includes(':')) return castTree(u, id);
  const power = u.k < 4 ? 5 + u.st[3] * .5 + (u.lvl || 1) * 1.2 : kind(u.k).atk * 1.3, atk = atkOf(u);
  const aim = u.pl && PL.get(u.pl) ? PL.get(u.pl).target : 0;
  const foes = r => units.filter(w => w.hp > 0 && hostile(u, w) && dist(u.x, u.y, w.x, w.y) < r).sort((a, b) => (b.id === aim) - (a.id === aim) || dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y));
  const friends = r => units.filter(w => w.hp > 0 && !hostile(u, w) && (w === u || w.ally === u.id || w.k < 4 && !isMon(u.k)) && dist(u.x, u.y, w.x, w.y) < r);
  const tg = [], start = { x: u.x, y: u.y }, mark = l => (tg.push(...l), l);
  const hit = (w, d) => { conflict(u, w); hurt(w, d); if (w.hp <= 0) kill(u, w); };
  const one = (r, f) => { const w = foes(r)[0]; if (!w) return false; tg.push(w); f(w); return true; };
  const all = (r, f) => { const l = mark(foes(r)); l.forEach(f); return l.length > 0; };
  let ok = true;
  if (id === 'flecha') ok = one(8, w => { hit(w, atk * 1.2); });
  else if (id === 'foco') { if (u.k > 3 || mpOf(u) >= maxMp(u) * .9) return false; u.mp = Math.min(maxMp(u), mpOf(u) + maxMp(u) * .5); }
  else if (id === 'veneno') ok = all(4.5, w => { if (w.k < 4) w.sick = 1; hit(w, power); });
  else if (id === 'duplo') ok = one(rangeOf(u) + .8, w => { hit(w, atk * 1.4); if (w.hp > 0) hit(w, atk * 1.4); });
  else if (id === 'furacao') { // um tornado de verdade: nasce à frente e caça os inimigos de quem lançou
    const f = foes(8)[0]; if (!f && !u.pl) return false;
    const [dx, dy] = f ? [f.x - u.x, f.y - u.y] : [[1, 0], [0, 1], [-1, 0], [0, -1]][u.dir || 0], d = Math.hypot(dx, dy) || 1;
    haz.push({ k: 't', own: u.id, dmg: power * .45, x: u.x + dx / d * 1.2, y: u.y + dy / d * 1.2, vx: dx / d * .1, vy: dy / d * .1, t: 200 });
  }
  else if (id === 'chuva') { const n = reviver(u, 7, 1), l = friends(7).filter(w => w.hp < maxHp(w) * .95); ok = n > 0 || l.length > 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const x = (u.x | 0) + a, y = (u.y | 0) + b; if (inside(x, y) && fire[at(x, y)]) { fire[at(x, y)] = 1; ok = true; } } mark(l).forEach(w => { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * .4); w.sick = 0; }); }
  else if (id === 'guardiao') { if (units.some(w => w.ally === u.id)) return false; summon(u, K.GOLEM, 1, 30); }
  else if (id === 'tremor') { ok = all(5.5, w => { w.frozen = G.t + 40; hit(w, power * 1.5); }); if (ok) G.shake = 14; }
  else if (id === 'tempestade') ok = all(10, w => { puff(w.x, w.y - .6, '#ffe14a', 12, 2); hit(w, power * 2.8); G.shake = 8; });
  else if (id === 'imortal') { u.hp = maxHp(u); u.shield = G.t + 140; u.haste = G.t + 200; u.sick = 0; }
  else if (id === 'barreira') u.shield = G.t + 90;
  else if (id === 'golpe') ok = one(rangeOf(u) + .8, w => { hit(w, atk * 2.2); puff(w.x, w.y - .5, '#fff5d6', 10, 1); });
  else if (id === 'cura') { if (u.hp >= maxHp(u) * .95) return false; u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .35); puff(u.x, u.y - .5, '#8fe36a', 10, 1); }
  else if (id === 'corrida') { u.haste = G.t + 120; puff(u.x, u.y, '#fff5e4', 8, .5); }
  else if (id === 'pedrada') ok = one(6, w => { hit(w, atk * 1.1); });
  else if (id === 'grito') { ok = all(4, w => { if (w.boss || w.pl) return; w.flee = 60; w.foe = 0; w.fx = w.x + (w.x - u.x) * 6; w.fy = w.y + (w.y - u.y) * 6; }); }
  else if (id === 'fogo') ok = one(7.5, w => { ignite(at(w.x, w.y), 20); hit(w, power * 1.5); });
  else if (id === 'gelo') ok = one(6.5, w => { w.frozen = G.t + 60; hit(w, power); });
  else if (id === 'dreno') ok = one(4.5, w => { u.hp = Math.min(maxHp(u), u.hp + power); hit(w, power); });
  else if (id === 'teia') ok = all(4.5, w => { w.frozen = G.t + (u.k === K.SPIDER ? 30 : 80); puff(w.x, w.y - .3, '#ffffff', 8, .3); });
  else if (id === 'bencao') { const l = friends(4.5).filter(w => w.hp < maxHp(w) * .9); ok = l.length > 0; mark(l).forEach(w => { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * .35); w.sick = 0; puff(w.x, w.y - .5, '#8fe36a', 5, .8); }); }
  else if (id === 'corrente') { const l = foes(7).slice(0, 4); ok = l.length > 0; l.forEach(w => { hit(w, power * 1.3); }); }
  else if (id === 'lobos') { if (units.some(w => w.ally === u.id)) return false; summon(u, K.BLACKWOLF, 2, 20); }
  else if (id === 'salto') { const p = u.pl && PL.get(u.pl); let a = p ? +p.x || 0 : 0, b = p ? +p.y || 0 : 0; if (Math.hypot(a, b) < .2) a = u.dir ? -1 : 1; const m = Math.hypot(a, b); ok = false; for (let d = 7; d >= 2; d--) { const x = u.x + a / m * d, y = u.y + b / m * d; if (inside(x, y) && walk(at(x, y), u.k)) { puff(u.x, u.y - .4, '#b7a0ff', 10, 1); u.x = x; u.y = y; u.path = null; puff(x, y - .4, '#b7a0ff', 10, 1); ok = true; break; } } }
  else if (id === 'nevasca') { ok = all(6, w => { w.frozen = G.t + 60; puff(w.x, w.y - .6, '#d9f2ff', 8, .8); hit(w, power * 1.3); }); if (ok) for (let n = 0; n < 40; n++) puff(u.x + rnd() * 12 - 6, u.y + rnd() * 10 - 5, '#ffffff', 1, .5); }
  else if (id === 'meteoros') ok = all(9, w => { puff(w.x, w.y - .5, '#ff8a2b', 16, 2); ignite(at(w.x, w.y), 25); hit(w, power * 2.6); explode(w.x, w.y, 1); G.shake = 10; });
  else if (id === 'dragao') ok = all(7.5, w => { puff(w.x, w.y - .4, '#ffd23f', 12, 2); ignite(at(w.x, w.y), 30); hit(w, power * 3); });
  else if (id === 'exercito') { if (units.some(w => w.ally === u.id)) return false; summon(u, K.SKEL, 5, 30); }
  else if (id === 'tempo') { ok = all(14, w => { w.frozen = G.t + 120; puff(w.x, w.y - .6, '#b7a0ff', 4, .3); }); }
  else if (id === 'milagre') { mark(friends(8)).forEach(w => { w.hp = maxHp(w); w.sick = 0; w.hun = 0; w.shield = G.t + 100; puff(w.x, w.y - .5, '#ffe98a', 8, 1); }); }
  if (ok && (id === 'lobos' || id === 'exercito' || id === 'guardiao')) mark(units.filter(w => w.ally === u.id && w.hp > 0));
  if (ok) { u.hit = G.t; spellFx(id, u, start, tg); } return ok;
}
function useSkill(p, u, slot) {
  const id = (u.skills || [])[slot]; if (!id || u.wp === ESPADA) return; u.cds = u.cds || {}; if ((u.cds[id] || 0) > G.t) return;
  const cost = SKILL_COST[SKILLS[id][1]]; if (!enough(p, u, cost)) return;
  const mp = mpOf(u); if (cast(u, id)) u.mp = mp - cost, quest(u, 'magia'), u.cds[id] = G.t + SKILLS[id][2] * 20; else { u.cds[id] = G.t + 10; tell(p, `${SKILLS[id][0]}: ninguém ao alcance`); }
}
