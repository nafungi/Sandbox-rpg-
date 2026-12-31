// Inteligência de NPCs e monstros: alvo, grupo, fuga e cura, memória curta, perigo e estilo dos bichos. Não usa a tela.
const RAIVA_T = 1200; // memória curta: 1 min a 1×
const chefao = u => !!(u.boss || u.wb || u.evil || u.escolta || u.totem || u.champ || u.eterno || u.deus);
const lobo = u => u.k === K.WOLF || u.k === K.BLACKWOLF;
// quem está atacando um morador vira alvo dele e dos guardas por perto, por pouco tempo
function agredido(a, b) {
  if (b.k > 3 || b.pl || b.av || a.k > 3 || a === b || b.party && b.party === a.party || a.id === b.ally) return;
  if (!a.pl && (a.v === b.v || a.av)) return;
  if (a.pl && (memDe(b, a.pl)?.c >= 40)) return; // amigo: perdoa o esbarrão
  const r = [a.id, G.t + RAIVA_T], alerta = !b.raiva || b.raiva[0] !== a.id || b.raiva[1] < G.t + RAIVA_T - 100;
  b.raiva = r; if (!alerta) return;
  near(b, 10, w => { if (w.job === 'soldado' && !w.pl && w !== a && w.v === b.v) { w.raiva = r; if (!w.foe) { w.foe = a.id; w.hunt = 80; w.chamadoT = G.t + 120; w.path = null; emote(w, 'bravo', .5); } } return false; });
}
// escolhe o inimigo: perto, ferido, curandeiro ou quem o atacou há pouco
function escolheAlvo(u, r) {
  let best = null, bs = 1e9;
  near(u, r, w => {
    const d = dist(u.x, u.y, w.x, w.y);
    if (d - (arcane(w) ? 1.5 : 0) - (w.id === u.foe ? 1 : 0) - (u.raiva && u.raiva[0] === w.id ? 2 : 0) - 2.5 > bs + .001) return false; // nem ferido ele ganharia: nem calcula a vida
    let s = d - (1 - w.hp / maxHp(w)) * 2.5 - (arcane(w) ? 1.5 : 0) - (w.id === u.foe ? 1 : 0) - (u.raiva && u.raiva[0] === w.id ? 2 : 0);
    if (s < bs && hostile(u, w)) { bs = s; best = w; }
    return false;
  });
  return best;
}
// ao entrar numa briga, chama os companheiros (matilha, mesmo bicho ou mesma vila)
function chama(u, f) {
  if (u.chamouT > G.t || u.pl || u.av || u.party || u.ally || u.raid) return;
  u.chamouT = G.t + 200; let n = 0; const m = u.k > 3;
  near(u, lobo(u) ? 12 : 8, w => {
    if (n < 4 && !w.foe && !w.pl && !w.ally && !w.party && !w.raid && !w.bardo && (m ? w.k === u.k && !chefao(w) : w.v === u.v && w.k < 4 && w.age >= ADULT && !peaceful(w)) && hostile(w, f)) { w.foe = f.id; w.hunt = 60; w.chamadoT = G.t + 80; w.path = null; n++; }
    return false;
  });
  if (n && !m) emote(u, 'aviso', .5);
}
function curaAliado(u) {
  if (u.curaT > G.t) return;
  const s = near(u, 7, w => w.k < 4 && w.hp > 0 && w.hp < maxHp(w) * .45 && !hostile(u, w) && !(u.raiva && u.raiva[0] === w.id));
  if (s) { u.curaT = G.t + 200; s.hp = Math.min(maxHp(s), s.hp + maxHp(s) * .3); puff(s.x, s.y - .5, '#b7f0ff', 6, .8); }
}
// com pouca vida recua para o curandeiro, um aliado ou a vila
function recua(u, f) {
  if (u.k > 3 || u.fugiuT > G.t || u.ally || u.party || u.raid || u.marcha || chefao(u) || u.mal) return false;
  const lim = u.trait === 'corajoso' ? 0 : u.trait === 'medroso' ? .6 : .3;
  if (u.hp >= maxHp(u) * lim) return false;
  let d = null;
  d = near(u, 16, w => w.k < 4 && arcane(w) && !hostile(u, w)) || near(u, 12, w => w.k < 4 && w.hp > maxHp(w) * .7 && w.v === u.v && !hostile(u, w));
  const v = vils.get(u.v); if (!d && v) d = v;
  if (d && dist(d.x, d.y, f.x, f.y) > dist(u.x, u.y, f.x, f.y) + 1) { u.fx = d.x; u.fy = d.y; u.flee = 60; }
  else { u.fx = u.x + (u.x - f.x) * 6; u.fy = u.y + (u.y - f.y) * 6; u.flee = 30; }
  u.foe = 0; u.path = null; u.fugiuT = G.t + 400; emote(u, 'medo', .5);
  return true;
}
// aproximação: corpo a corpo cerca o alvo; arqueiros e magos recuam enquanto recarregam
function posiciona(u, f, sp) {
  const R = rangeOf(u); if (R < 3 || !(u.cd > 2) || chefao(u) || dist(u.x, u.y, f.x, f.y) >= 2.2) return;
  const x = u.x + (u.x - f.x), y = u.y + (u.y - f.y); if (inside(x, y) && walk(at(x, y), u.k)) { u.moving = true; stepTo(u, x, y, sp); u.dir = f.x < u.x ? 2 : 0; }
}
function mira(u, f) {
  if (rangeOf(u) > 1.3 || dist(u.x, u.y, f.x, f.y) < 1.8) return f;
  const a = u.id * 2.4, x = f.x + Math.cos(a) * .9, y = f.y + Math.sin(a) * .9;
  return inside(x, y) && walk(at(x, y), u.k) ? { x, y } : f;
}
// monstros e chefes recuperam 2% da vida por segundo depois de 5 s sem apanhar e sem alvo
function cura(u) {
  if (u.hp <= 0 || u.foe || u.apanhou > G.t || u.totem || !(u.k > 3 && !isPrey(u.k) || u.boss || u.wb || u.evil)) return;
  const m = maxHp(u); if (u.hp >= m) return;
  u.hp = Math.min(m, u.hp + m * .001); if (u.hp >= m) u.fase = u.virou = 0;
}
// áreas perigosas deste instante: golpes de chefe, meteoros, tornados e vulcões
let perigos = [];
function perigosTick() {
  perigos = [];
  for (const u of units) if (u.zona) for (const [x, y] of u.zona.pts || [[u.zona.x, u.zona.y]]) perigos.push([x, y, (u.zona.r || 2.5) + .6, u]);
  for (const h of haz) if (h.k === 't' || h.k === 'v') { const o = h.own && byId.get(h.own); if (!h.own || o) perigos.push([h.x, h.y, h.k === 'v' ? 7 : 3, o]); }
  for (const f of fx) if (f.k === 'm') perigos.push([f.x, f.y, 4, null]);
}
function desvia(u, i, sp) {
  if (u.pl || u.frozen > G.t || chefao(u) || u.voa || u.y >= SH && u.y < UY) return false;
  if ((G.t + u.id) % 4 === 0) {
    let dx = 0, dy = 0;
    if (u.id % 5) for (const [x, y, r, dono] of perigos) if (dist(u.x, u.y, x, y) < r && (!dono || hostile(dono, u))) { dx = u.x - x || .5; dy = u.y - y || .5; break; }
    if (!dx && !dy && fire[i] && !kind(u.k).burn) for (let d = 0; d < 8; d++) { const x = (u.x | 0) + DX[d], y = (u.y | 0) + DY[d]; if (inside(x, y) && !fire[at(x, y)] && walk(at(x, y), u.k)) { dx = DX[d]; dy = DY[d]; break; } }
    if (dx || dy) { u.dv = [dx, dy]; u.dvT = G.t + 8; }
  }
  if (!(u.dvT > G.t)) return false;
  const n = Math.hypot(u.dv[0], u.dv[1]) || 1; u.moving = true;
  if (stepTo(u, u.x + u.dv[0] / n * 2, u.y + u.dv[1] / n * 2, sp * 1.4) === null) { u.dvT = 0; return false; }
  return true;
}
// lobos andam em matilha; aranhas ficam de tocaia
function estiloBicho(u, i) {
  if (chefao(u) || u.mal || u.war || u.wave || u.ally) return false;
  if (u.k === K.SPIDER && rnd() < .85) { u.path = null; u.act = 'espreitar'; u.w = 40 + rnd() * 60; return true; }
  if (lobo(u) && !near(u, 5, lobo)) { const w = near(u, 24, lobo); if (w) return go(u, find(i, u.k, j => dist(X(j), Y(j), w.x, w.y) < 3, 1500), 'passear', 5); }
  return false;
}
// medo e coragem dos moradores: em ataque ou invasão cada um luta, se abriga em casa ou foge. Nada de histórico.
const civil = u => u.k < 4 && u.v && vils.has(u.v) && u.y < SH && !(u.pl || u.av || u.party || u.ally || u.ex || u.fol || u.raid || u.trade || u.marcha || u.mal || u.coveiro || u.hero || u.fixo || u.deus || u.boss || u.wb || u.champ || u.escolta || u.reg || u.lair || u.den);
const real = u => monarcas.has(u.id) || !!u.eterno;
function coragem(u) {
  if (u.bardo) return 0; // bardo sempre foge
  if (real(u) && u.age >= ADULT) return 1; // reis e rainhas lutam
  if (u.job === 'soldado' && u.age >= ADULT && u.hp >= maxHp(u) * .25) return 1; // guerreiro não se esconde
  let c = .5 + (u.trait === 'corajoso' ? .35 : u.trait === 'medroso' ? -.35 : 0) + ((u.id * 37) % 21 - 10) / 50;
  c += u.job === 'soldado' || u.cls ? .4 : u.job === 'cacador' ? .2 : u.job === 'mago' ? .15 : u.job === 'mineiro' ? .1 : 0;
  if (u.age < ADULT) c -= .6;
  if (u.hp < maxHp(u) * .5) c -= .3;
  return c;
}
const ameaca = (u, w) => (isMon(w.k) || isPred(w.k) || w.mal || w.inv || w.raid && atWar(u.k, w.k)) && !w.den && hostile(u, w);
// crianças ficam longe dos mortos (corpos e ossadas no chão)
const mortoPerto = (x, y, r) => (G.restos || []).find(q => !q.tr && dist(q.x, q.y, x, y) < r) || units.find(w => w.corpo && dist(w.x, w.y, x, y) < r);
// ---- fogo na vila: buscar água no rio (ou no poço) e apagar ----
const agua = j => [1, -1, W, -W].some(d => ter[j + d] === TER.SEA || ter[j + d] === TER.SHOAL);
function fogoPerto(u, v) {
  let best = -1, bd = 14;
  for (const j of burning) { if (!fire[j]) continue; const d = dist(u.x, u.y, X(j), Y(j)); if (d < bd && (own[j] === v.id || dist(X(j), Y(j), v.x, v.y) <= VILA_R + 3)) { bd = d; best = j; } }
  return best;
}
function buscaAgua(u, i) {
  const p = find(i, u.k, agua, 2500) || find(i, u.k, j => [1, -1, W, -W].some(d => obj[j + d] === OB.WELL), 2500);
  if (!p) return false;
  u.path = p; u.pi = 1; u.act = 'buscar água'; u.balde = 1; return true;
}
// um passo do balde: 1 indo à água, 2 levando ao fogo
function balde(u, v, i, sp) {
  if (u.path && u.pi < u.path.length) { const t = u.path[u.pi]; u.moving = true; const r = stepTo(u, X(t) + .5, Y(t) + .5, sp * 1.2); if (r) u.pi++; else if (r === null) u.balde = 0; if (u.balde === 2 && G.t % 10 === 0) puff(u.x, u.y - .5, '#7fc8ff', 1, .3); return true; }
  const j = fogoPerto(u, v); if (j < 0) { u.balde = 0; u.act = ''; return false; }
  if (u.balde === 1) {
    const p = find(i, u.k, t => !fire[t] && dist(X(t), Y(t), X(j), Y(j)) <= 1, 2500); if (!p) { u.balde = 0; return false; }
    u.path = p; u.pi = 1; u.act = 'apagar fogo'; u.balde = 2; return true;
  }
  if (dist(u.x, u.y, X(j) + .5, Y(j) + .5) <= 2.2) {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = X(j) + a, y = Y(j) + b; if (inside(x, y) && fire[at(x, y)]) { fire[at(x, y)] = 0; burning.delete(at(x, y)); } }
    puff(X(j) + .5, Y(j) + .5, '#7fc8ff', 14, 1); u.balde = 0; u.act = ''; return true;
  }
  u.balde = 0; u.act = ''; return false;
}
// ---- cemitério: à noite os moradores passam longe ----
const temeCova = u => nightness() > 0 && u.job !== 'soldado' && civil(u);
// ---- festa noturna: noite sim, noite não, em cada vila com bardo ----
const horaFesta = v => { const c = clock(); return c > .58 && c < .76 && ((G.t / DAY | 0) + v.id) % 2 === 0; };
const bardoDe = (u, v) => u.bardo ? u : near(u, 30, w => w.bardo && w.v === v.id);
function festaDaVez(u, v, chuva) {
  if (!horaFesta(v) || chuva || G.inv && G.inv.v === v.id || u.age < ADULT || u.job === 'soldado' || real(u) || !(u.bardo || u.id % 3 === 0)) return false;
  return !!bardoDe(u, v);
}
// dança em roda: o bardo toca na praça e os outros giram em volta dele
function danca(u, v, i, sp) {
  const b = bardoDe(u, v); if (!b) { u.festa = 0; return false; }
  u.hun = 0; let x, y, r = 1;
  if (u === b) { const p = praca(v); x = X(p) + .5; y = Y(p) + .5; if (v.festaDia !== (G.t / DAY | 0)) { v.festaDia = G.t / DAY | 0; say(`Festa em ${v.n}: o bardo chamou todos para dançar`, POVO(v.r).col); } if (rnd() < .02) emote(u, 'nota'); }
  else { r = 1.6 + u.id % 3 * .7; const a = G.t / 90 + u.id * 2.4; x = b.x + Math.cos(a) * r; y = b.y + Math.sin(a) * r * .7; if (rnd() < .004) emote(u, pick(['nota', 'feliz', 'cerveja'])); }
  if (dist(u.x, u.y, x, y) > 3) { // longe: vai pela rua até a festa
    if (!(u.act === 'ir à festa' && u.path && u.pi < u.path.length) && !go(u, find(i, u.k, j => dist(X(j) + .5, Y(j) + .5, x, y) <= 2, 4000), 'ir à festa')) { u.festa = 0; return false; }
    const t = u.path[u.pi]; u.moving = true; const q = stepTo(u, X(t) + .5, Y(t) + .5, sp); if (q) u.pi++; return true;
  }
  u.path = null; u.act = 'dançar'; u.moving = dist(u.x, u.y, x, y) > .15; if (u.moving) stepTo(u, x, y, sp * .7); else u.dir = (G.t >> 4) + u.id & 1 ? 2 : 0;
  return true;
}
// sem ataque: cemitério à noite, fogo na vila, festa e chuva
function sossego(u, v, i) {
  if (temeCova(u) && ter[i] === TER.GRAVE) { u.abrigo = u.balde = 0; u.path = null; u.flee = 30; u.fx = v.x + .5; u.fy = v.y + .5; emote(u, 'medo', .4); return; }
  if (u.balde) return;
  const chuva = chovendo();
  if (!chuva && u.age >= ADULT && burning.size && fogoPerto(u, v) >= 0) { u.abrigo = 0; if (buscaAgua(u, i)) { emote(u, 'aviso', .3); return; } }
  // noite de festa: alguns se reúnem em volta do bardo e dançam antes de dormir
  if (festaDaVez(u, v, chuva)) { u.festa = G.t + 10; u.abrigo = 0; return; }
  // na chuva vão para casa; guerreiros e quem tem ofício de atendimento continuam fora
  // à noite cada um entra em casa (some) até amanhecer; só os guerreiros ficam fora
  const c = (clock() + (u.id % 17) / 1000) % 1, noite = c > .6 || c < .02;
  if ((noite || chuva && !u.of && !u.carry) && (u.job !== 'soldado' || real(u))) {
    const h = homeOf(u, v), d = dist(u.x, u.y, X(h) + .5, Y(h) + .5); if (fire[h] || d > 40) return;
    if (!(u.abrigo > G.t)) { u.path = d > 1.5 ? find(i, u.k, j => dist(X(j), Y(j), X(h), Y(h)) <= 1, noite ? 5000 : 2500) : null; u.pi = 1; u.act = 'abrigar'; }
    u.abrigo = G.t + 40;
  }
}
// devolve true quando o medo, o fogo ou a chuva estão comandando o morador neste instante
function reage(u, i, sp) {
  if (!civil(u)) { u.abrigo = 0; return false; }
  // Pedro e Gabrielle não saem da cidade para lutar
  const cid = u.eterno && vils.get(u.v), RC = cid ? Math.max(VILA_R, muroR(cid)) : 0;
  if (cid) {
    const f = u.foe && byId.get(u.foe); if (f && dist(f.x, f.y, cid.x, cid.y) > RC) u.foe = 0;
    if (dist(u.x, u.y, cid.x, cid.y) > RC) {
      u.foe = u.abrigo = u.flee = 0;
      if (!(u.act === 'voltar' && u.path && u.pi < u.path.length) && !go(u, find(i, u.k, j => dist(X(j), Y(j), cid.x, cid.y) < 4, N), 'voltar')) return false;
      const t = u.path[u.pi]; u.moving = true; const r = stepTo(u, X(t) + .5, Y(t) + .5, sp); if (r) u.pi++; return true;
    }
  }
  if ((G.t + u.id) % 8 === 0 && !(u.act === 'caçar')) {
    const v = vils.get(u.v), crianca = u.age < ADULT, m = near(u, crianca || G.inv && G.inv.v === u.v ? 10 : 6, w => (ameaca(u, w) || crianca && w !== u && w.hit && G.t - w.hit < 100) && (!cid || dist(w.x, w.y, cid.x, cid.y) <= RC));
    if (m) {
      v.alarme = G.t + 300; u.festa = 0; if (u.bardo) u.perigoT = G.t + 200;
      const c = u.bardo ? 0 : coragem(u) + (near(u, 6, w => w.job === 'soldado' && w.v === u.v) ? .15 : 0) - (chefao(m) && u.job !== 'soldado' ? .3 : 0);
      if (u.act === 'dormir' || u.act === 'comer' || u.act === 'conversar' || u.act === 'passear') { u.act = ''; u.path = null; }
      if (c >= .7) { u.abrigo = 0; if (!u.foe) { u.foe = m.id; u.hunt = 60; u.path = null; emote(u, 'bravo', .3); } return false; }
      u.foe = 0;
      const h = homeOf(u, v), hx = X(h) + .5, hy = Y(h) + .5;
      // casa serve de abrigo se não está em chamas e a ameaça não está no caminho
      if (!fire[h] && (crianca ? dist(u.x, u.y, hx, hy) < 30 : c >= .3 && dist(u.x, u.y, hx, hy) < 16 && dist(hx, hy, m.x, m.y) > dist(u.x, u.y, hx, hy) * .6)) {
        if (!(u.abrigo > G.t)) { u.path = dist(u.x, u.y, hx, hy) > 1.5 ? find(i, u.k, j => dist(X(j), Y(j), X(h), Y(h)) <= 1, 2500) : null; u.pi = 1; u.act = 'abrigar'; }
        u.abrigo = G.t + 200; u.flee = 0;
      } else { u.abrigo = 0; u.path = null; u.flee = 30; u.fx = u.x + (u.x - m.x || .5) * 5; u.fy = u.y + (u.y - m.y || .5) * 5; emote(u, 'medo', .3); }
      u.balde = 0;
    } else if (!(u.flee > 0)) {
      const d = crianca && !(u.hidden > G.t) && mortoPerto(u.x, u.y, 5);
      if (d) { u.abrigo = u.balde = 0; u.path = null; u.act = 'fugir'; u.flee = 30; u.fx = u.x + (u.x - d.x || .5) * 5; u.fy = u.y + (u.y - d.y || .5) * 5; emote(u, 'medo', .3); }
      else sossego(u, v, i);
    }
  }
  if (u.festa > G.t && !(u.flee > 0) && !u.foe) { const v = vils.get(u.v); if (!(G.inv && G.inv.v === v.id) && danca(u, v, i, sp)) return true; u.festa = 0; u.act = ''; }
  if (u.balde && !(u.flee > 0)) { u.abrigo = 0; if (balde(u, vils.get(u.v), i, sp)) return true; }
  if (u.abrigo) {
    const h = u.home;
    if (G.t >= u.abrigo || fire[h]) { u.abrigo = 0; u.act = ''; return false; }
    if (dist(u.x, u.y, X(h) + .5, Y(h) + .5) <= 1.5) { u.hun = 0; u.hidden = G.t + 3; u.act = 'abrigar'; u.moving = false; u.path = null; u.foe = 0; return true; }
    if (u.path && u.pi < u.path.length) { const t = u.path[u.pi]; u.moving = true; const r = stepTo(u, X(t) + .5, Y(t) + .5, sp * 1.2); if (r) u.pi++; return true; }
    u.abrigo = 0; u.act = ''; return false; // não achou caminho
  }
  if (u.flee > 0 && !u.foe) { u.flee--; u.moving = true; u.act = 'fugir'; if (stepTo(u, u.fx, u.fy, sp * 1.2) === null) u.flee = 0; if (!u.flee) u.act = ''; return true; }
  return false;
}
