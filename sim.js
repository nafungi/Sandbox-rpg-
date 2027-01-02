// Regras do mundo: vida, trabalho, brigas, natureza e fogo. Não usa a tela.
const YEAR = 120, ADULT = 14, MAXPOP = 420;
let units = [], vils = new Map(), fx = [], bigFx = [], haz = [], terrDirty = true;
const big = f => { if (f.k === 'v' && !OPT.particulas) return; fx.push(f); if (bigFx.length < 60) bigFx.push({ ...f }); }; // efeitos grandes também vão para os amigos conectados
const rnd = Math.random, year = () => Math.floor(G.t / YEAR) + 1;
const X = i => i % W, Y = i => i / W | 0, at = (x, y) => (y | 0) * W + (x | 0), inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const dist = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
const walk = (i, k) => {
  const t = ter[i]; if (i >= W * SH) return i < W * MY ? t === TER.CAVE : t === TER.SAND || t === TER.DRY || t === TER.GRASS || t === TER.WOODS || t === TER.SNOW || t === TER.CAVE || t >= TER.GRAVE;
  const B = k > 3 && BEASTS[k - 4]; if (B) { if (B.water) return t <= 2; if (B.fly) return true; }
  return t >= 3 && t <= 7 || t >= TER.GRAVE || t === TER.ROCKU && i < W * SH || k === 2 && t === 8;
};
const buildable = i => ter[i] >= 3 && ter[i] <= 7 && obj[i] < OB.FARM && !fire[i];
function say(text, col) { G.log.unshift({ y: year(), text, col }); if (G.log.length > 40) G.log.pop(); }
function puff(x, y, col, n = 4, up = .3) { if (fx.length < 500) for (let i = 0; i < n; i++) fx.push({ k: 'p', x: x + (rnd() - .5) * .6, y: y + (rnd() - .5) * .5, vx: (rnd() - .5) * .06, vy: -rnd() * up * .2, col, t: 14 + rnd() * 14 }); }

// busca em largura: acha o tile mais próximo que passa no teste e devolve o caminho até ele
const mark = new Int32Array(N), par = new Int32Array(N), que = new Int32Array(N); let stamp = 0;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
function find(start, k, test, max = 900) {
  stamp++; let a = 0, b = 0; que[b++] = start; mark[start] = stamp; par[start] = -1;
  while (a < b && a < max) {
    const i = que[a++];
    if (test(i)) { const p = []; for (let j = i; j !== -1; j = par[j]) p.push(j); return p.reverse(); }
    const x = X(i), y = Y(i), off = rnd() * 4 | 0;
    for (let d = 0; d < 8; d++) {
      const e = d < 4 ? (d + off) % 4 : d, nx = x + DX[e], ny = y + DY[e]; if (!inside(nx, ny)) continue;
      const j = ny * W + nx; if (mark[j] === stamp || !walk(j, k)) continue;
      if (d > 3 && !(walk(y * W + nx, k) && walk(ny * W + x, k))) continue;
      mark[j] = stamp; par[j] = i; que[b++] = j;
    }
  }
  return null;
}
// ---- atributos ----
// chefes ganham nível matando NPCs (u.nv): +8% de vida e de dano por nível, até o 20
const forcaNv = u => u.nv > 1 && !u.evil ? 1 + .08 * (u.nv - 1) : 1; // o Rei do Mal não sobe de nível
const ehChefe = u => !!(u.boss || u.wb || u.mini || u.myth);
const ehFera = u => u.k > 3 && ehChefe(u) && !u.mal && !u.evil && !u.ally && !u.pl;
// monstros comuns do Rei do Mal: +10% de vida e de ataque
const malForte = u => u.mal && u.k > 3 && !u.wb && !u.escolta && !u.totem && !u.abis && !u.almas ? 1.1 : 1;
const maxHp = u => (u.nv > 1 ? forcaNv(u) * vidaBase(u) : vidaBase(u)) * malForte(u);
const vidaBase = u => u.totem ? TOTEM_VIDA : u.escolta ? GUARDA_VIDA * forcaRei(u) * vidaJog() : u.abis ? 14000 : u.almas ? ALMAS_VIDA : u.wb ? (u.hpm || WBOSS[u.k].hp) * (u.evil ? vidaRei() : 1) : u.k < 4 ? 8 + stat(u, 0) * 1.6 + (u.eterno ? 600 : 0) + (u.hero || u.av ? 25 : 0) + (u.champ ? u.lvl * 12 : 0) : kind(u.k).hp * (u.pow || 1) * forcaRei(u);
// monstros e predadores são mais fortes nas regiões perigosas
const zonePow = i => i >= W * UY ? 1.4 : ter[i] === TER.DARK ? 1.5 : ter[i] === TER.GRAVE ? 1.35 : ter[i] === TER.SWAMP ? 1.25 : ter[i] === TER.SNOW || ter[i] === TER.HILL || ter[i] === TER.PEAK ? 1.2 : 1;
const GUARDA_VIDA = 3000, TOTEM_VIDA = 3000;
const forcaRei = u => u.mal && typeof reiForca === 'function' ? reiForca(u) : 1; // melhorias da árvore do Rei do Mal
const speedOf = u => (u.k < 4 ? .065 + Math.min(stat(u, 4), 26) * .006 : kind(u.k).sp) * (u.sick ? .7 : 1) * (u.haste > G.t ? 1.6 : 1) * (obj[at(u.x, u.y)] === OB.ROAD ? 1.3 : 1) * (typeof passoChao === 'function' ? passoChao(u) : 1) * (u.mal && typeof reiPassoMal === 'function' ? reiPassoMal(u) : 1) * .6;
const realmOf = r => G.realms[r] || { lvl: 0 };
const arcane = u => u.job === 'mago';
const rangeOf = u => u.evil ? 4 : u.feit ? 6 : u.wp && WEAPONS[u.wp].range ? WEAPONS[u.wp].range : u.cls && CLASSES[u.cls].range ? CLASSES[u.cls].range : arcane(u) ? 5 : u.k === 1 && u.st ? 3.4 : kind(u.k).range || 1.15;
const atkOf = u => atkBase(u) * (u.feAte > G.t ? u.feAtk : 1) * (u.maldAtk ? 1.2 : 1) * (u.pl ? forjaArma(u) : u.afin ? 1 + .08 * afinNv(u) : 1);
function atkBase(u) {
  if (u.k > 3) return malForte(u) * forcaNv(u) * forcaRei(u) * (u.evil || u.escolta ? forcaDom() : 1) * (u.bencao > G.t ? 1.5 : 1) * (bravo(u) ? 1.5 : 1) * (u.almas ? .4 : 1) * (u.abis ? 32 :u.wb ? WBOSS[u.k].atk : kind(u.k).atk * (1 + ((u.pow || 1) - 1) * .5)) * (scales(u) ? 1 + (threat(u) - 1) * (u.wb ? .25 : .6) : 1);
  const v = vils.get(u.v), w = WEAPONS[u.wp || 0]; let a = (arcane(u) || w.magic || u.cls && CLASSES[u.cls].magic ? stat(u, 3) * .5 : stat(u, 1) * .42) + w.atk;
  if (u.trait === 'corajoso' || u.trait === 'agressivo') a *= 1.15; if (u.rage > G.t) a *= 2;
  return a * (1 + (v ? v.arms * .08 : 0) + realmOf(u.k).lvl * .08) * (u.pl ? 1.35 : 1);
}
const xpNeed = l => 40 + l * l * 22;
function gain(u, n) {
  if (u.k > 3) return;
  if (u.pl && !u.sharing) { const grp = u.party ? members(u.party).filter(w => w.pl && dist(u.x, u.y, w.x, w.y) < 16) : [], team = grp.length > 1 && grp.includes(u) ? grp : units.filter(w => w.pl && w.hp > 0 && (w === u || !hostile(u, w) && dist(u.x, u.y, w.x, w.y) < 16)); if (team.length > 1) { for (const w of team) { w.sharing = 1; gain(w, n * 1.2 / team.length); w.sharing = 0; } return; } }
  n *= (1 + u.st[3] * .02) * (u.trait === 'ambicioso' ? 1.4 : 1); u.xp += n;
  const p = u.pl && PL.get(u.pl); if (p) p.score += n;
  while (u.xp >= xpNeed(u.lvl)) {
    u.xp -= xpNeed(u.lvl); u.lvl++; puff(u.x, u.y - .6, '#ffe98a', 8, 1);
    if (p) { u.pts += 2; tell(p, `Nível ${u.lvl}! Você ganhou 2 pontos de atributo`); } else for (let n = 0; n < 2; n++) u.st[rnd() * 6 | 0]++;
    levelSkill(u); if (u.cls && u.pl) u.cp++; u.hp = maxHp(u);
  }
}
function rollStats(k, ma, pa) { return RACES[k].st.map((b, i) => Math.max(1, Math.round((ma && pa ? (ma.st[i] + pa.st[i]) / 2 * .5 + b * .5 : b) + (rnd() + rnd() - 1) * 4 + (ma && pa && ma.k !== pa.k ? 1 : 0)))); }
function spawn(k, x, y, o = {}) {
  const u = { id: G.nextU++, k, x: x + .5, y: y + .5, n: k < 4 ? pick(NAMES[k]) : kind(k).sg, age: k < 4 ? ADULT + rnd() * 14 : 1 + rnd() * 5, hp: 1, hun: rnd() * 40, v: 0, act: '', w: 0, carry: 0, cn: 0, raid: 0, cd: 0, dir: 0, ...o };
  if (k < 4) Object.assign(u, { st: rollStats(k), trait: pick(Object.keys(TRAITS)), lvl: 1, xp: 0, pts: 0, mate: 0, mix: -1 }, o);
  if (k < 4 && !u.sk && rnd() < .2) u.sk = npcSkill();
  if (k > 3 && !u.wb) { const g = kind(k).g; if (g === 'monstro' || g === 'pred') u.pow = (g === 'monstro' ? 1.6 : 1.3) * zonePow(at(u.x, u.y)) * (u.boss ? 1.5 : 1); }
  u.hp = maxHp(u);
  units.push(u); return u;
}
function vilName(r) { const R = POVO(r); let n, g = 0; do { const a = pick(R.a), b = pick(R.b); n = r === 0 || r === FREE ? a + ' ' + b : a + b; } while (g++ < 12 && [...vils.values()].some(v => v.n === n)); return n; }
function found(u, r = u.k) {
  const i = at(u.x, u.y), v = { id: G.nextV++, r, n: vilName(r), x: X(i), y: Y(i), food: 14, wood: 8, stone: 0, gold: 5, cap: 0, arms: 0, houses: 0, pop: 1, born: year(), next: G.t + 500 + rnd() * 400, trade: G.t + 300 + rnd() * 500, block: [] };
  vils.set(v.id, v); if (typeof limpaMontes === 'function') limpaMontes(v); obj[i] = OB.CAMP; od[i] = u.k; claim(v, i, 5); u.v = v.id;
  say(r === FREE ? `Os povos fundam a cidade livre de ${v.n}` : `${RACES[u.k].n} fundam ${v.n}`, POVO(r).col); return v;
}
function claim(v, i, r) {
  const x = X(i), y = Y(i);
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1 && inside(x + a, y + b)) { const j = at(x + a, y + b); if (!own[j] && ter[j] > 2) own[j] = v.id; }
  terrDirty = true;
}
const vilNear = (x, y, d, r = -1) => { let best = null, bd = d; for (const v of vils.values()) if (r < 0 || v.r === r) { const e = dist(x, y, v.x, v.y); if (e < bd) { bd = e; best = v; } } return best; };
const atWar = (a, b) => a !== b && !!G.war[a < b ? a + '-' + b : b + '-' + a];
const freeAt = i => { const v = vils.get(own[i]); return !!v && v.r === FREE; };
const inFree = u => { const v = vils.get(u.v); return !!v && v.r === FREE; };
const side = x => { const p = x.party && PL.get(x.party); return p ? p.race : x.k; };
function hostile(u, w) {
  if (w.hp <= 0 || u === w || w.hidden > G.t) return false;
  if (u.alma || w.alma) return almaHostil(u, w);
  if (w.bardo && (isMon(u.k) || isPred(u.k) || u.mal)) return false; // monstros não caçam bardos
  if (w.sh && torchShy(u, w)) return false; // tocha na segunda mão: monstros menores não chegam perto (noite ou floresta)
  if (u.coveiro) return u.brigando > G.t && !!u.raiva && u.raiva[0] === w.id; // só revida
  if (w.coveiro && (u.k === K.GHOST || u.k === K.CAVFANTASMA)) return false;
  // Floresta da Bruxa: só a bruxa ataca; o Cogumelo Colossal entra depois que ela for atacada
  if (u.reg === 2 && w.k < 4 && !u.bruxa && !(u.k === K.COGUMELO && G.mapas && G.mapas.irritou)) return false;
  if ((u.y >= SH && u.y < UY) !== (w.y >= SH && w.y < UY)) return false; // dentro dos prédios ninguém de fora alcança
  if (u.party && u.party === w.party) return false;
  if (w.mal && !w.evil && ehFera(u) || u.mal && !u.evil && ehFera(w)) return true; // chefes e feras grandes brigam com os monstros do Rei
  if (ehFera(u) && (isPrey(w.k) || isPred(w.k))) return false; // e não atacam animais
  if (u.raiva && u.raiva[0] === w.id && G.t < u.raiva[1]) return true; // memória curta de quem atacou
  if (u.sombrio && (w.mal || w.evil) || w.sombrio && (u.mal || u.evil)) return false; // recrutado pelo exército do mal
  if (u.ex && (w.ex === u.ex || w.pl === u.ex) || w.ex && u.pl === w.ex) return false;
  if (procurado(u, w) || procurado(w, u)) return true;
  // invocações contam como o dono: nada de fogo amigo no grupo
  const du = u.ally && byId.get(u.ally) || u, dw = w.ally && byId.get(w.ally) || w; if (du === dw || du.party && du.party === dw.party) return false;
  const eu = u.mal && u.k < 4, ew = w.mal && w.k < 4; // orcs do mal são aliados dos monstros
  if (eu || ew) { if (eu && ew) return false; const o = eu ? w : u; return !(o.mal || isMon(o.k) && !o.ally); }
  if (u.pl && isMon(w.k) && vilNear(w.x, w.y, VILA_R)) return false; // monstros dentro da muralha da vila não são alvo do jogador
  if (u.pl) { const p = PL.get(u.pl); if (p && p.target === w.id) return true; } // alvo marcado pelo jogador
  if (u.ally) { if (w.id === u.ally || w.ally === u.ally) return false; const o = byId.get(u.ally); return isMon(w.k) && !w.ally || !!o && w.k < 4 && hostile(o, w); }
  // criaturas do mar pegam quem entra na água (e heróis na praia); moradores de bioma só defendem o território
  if (u.k > 3 && kind(u.k).water && isMon(u.k) && !w.pl && ter[at(w.x, w.y)] > 2) return false;
  if (u.lair) { const l = G.lairs[u.lair - 1]; if (l && dist(w.x, w.y, l.x, l.y) > BIOMES[l.b].r * (w.pl ? 1.2 : .6)) return false; }
  if (w.ally) { if (w.ally === u.id) return false; if (isMon(u.k)) return true; const o = byId.get(w.ally); return !!o && o !== u && hostile(u, o); }
  if (isMon(u.k)) return !isMon(w.k);
  if (isMon(w.k)) return u.k < 4;
  if (isPrey(u.k)) return false;
  if (isPred(u.k)) return isPrey(w.k) ? u.hun > 45 : w.k < 4 && u.hun > 85;
  if (isPred(w.k)) return w.foe > 0 || dist(u.x, u.y, w.x, w.y) < 2.5;
  // quem está em um grupo conta, na guerra, como o povo do líder
  if (w.k > 3 || !atWar(side(u), side(w)) || inFree(u) || inFree(w)) return false;
  return !freeAt(at(w.x, w.y)) && !freeAt(at(u.x, u.y)); // na cidade livre ninguém briga
}

const CS = 6, CW = Math.ceil(W / CS), CH = Math.ceil(H / CS); let cells = [];
function near(u, r, test) {
  let best = null, bd = r; const cx = u.x / CS | 0, cy = u.y / CS | 0, m = Math.ceil(r / CS);
  for (let b = -m; b <= m; b++) for (let a = -m; a <= m; a++) {
    const x = cx + a, y = cy + b; if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
    for (const w of cells[y * CW + x]) { const d = dist(u.x, u.y, w.x, w.y); if (d < bd && w !== u && test(w)) { bd = d; best = w; } }
  }
  return best;
}
function go(u, path, act, w = 0) { if (!path || u.k < 4 && path.some(j => ter[j] === TER.GRAVE) && temeCova(u)) return false; u.path = path; u.pi = 1; u.act = act; u.w = w; return true; }
function wander(u, r = 5) {
  // gente com casa não fica só andando: para, conversa, e criança brinca
  if (u.k < 4 && u.v && !u.pl && rnd() < .65) {
    const w = u.age >= ADULT && near(u, 3, w => w.k < 4 && !w.pl && !w.foe);
    u.path = null; u.w = 40 + rnd() * 60; u.act = u.age < ADULT ? 'brincar' : w ? 'conversar' : 'descansar'; if (w) { u.dir = w.x < u.x ? 2 : 0; emote(u, pick(['fala', 'feliz', 'nota']), .04); } else if (u.age < ADULT) emote(u, 'balao', .03); return;
  }
  let cx_ = u.x, cy_ = u.y, far = 200;
  if (u.k > 3 && PASTO[u.k]) { const h = pastoOf(u), R = PASTO[u.k]; if (dist(u.x, u.y, h[0], h[1]) > R * 2) far = 2500; cx_ = h[0]; cy_ = h[1]; r = R; }
  const x = cx_ + (rnd() * 2 - 1) * r | 0, y = cy_ + (rnd() * 2 - 1) * r | 0;
  if (inside(x, y) && walk(at(x, y), u.k)) { const t = at(x, y); if (go(u, find(at(u.x, u.y), u.k, i => i === t, far), 'passear', 10 + rnd() * 25)) return; }
  u.act = 'descansar'; u.w = 15 + rnd() * 30; u.path = null;
}
// perto de um herói, monstros e feras acompanham o nível dele
function threat(u) {
  let l = 0; for (const p of PL.values()) { const h = p.uid && byId.get(p.uid); if (h && h.hp > 0 && h.lvl > l && dist(h.x, h.y, u.x, u.y) < 30) l = h.lvl; }
  return l ? Math.min(6, 1.4 + (l - 1) * .15) * diff()[1] : 1;
}
// dificuldade escolhida por quem criou o mapa
const DIFFS = [['Fácil', .7, 320], ['Normal', 1, 400], ['Difícil', 1.4, 130], ['Pesadelo', 1.9, 90]]; // nome, força dos inimigos, ritmo da corrupção
const diff = () => DIFFS[G.diff ?? 1];
// criaturas do Rei do Mal na terra sombria ou perto do castelo: batem e resistem 50% a mais
const bravo = u => !!(u.mal && !u.wb && !u.escolta && G.evil && u.y < SH && (ter[at(u.x, u.y)] === TER.DARK || dist(u.x, u.y, G.evil.x, G.evil.y) < G.evil.r + 10));
const scales = u => u.k > 3 && !u.ally && (u.wb || kind(u.k).g === 'monstro' || kind(u.k).g === 'pred');
// monstros do mato: nunca entram nas vilas (os de eventos e do Rei do Mal entram)
const VILA_R = 9;
const solto = u => u.k > 3 && !u.ally && !u.wb && !u.mal && !u.war && !u.wave && !u.den && !u.lair && !u.boss && !u.myth && u.y < SH;
const barrado = (u, x, y) => { if (!isMon(u.k) && !isPred(u.k) || u.k === K.DRAGON || !solto(u)) return false; const v = vilNear(x, y, VILA_R); return !!v && dist(x, y, v.x, v.y) < dist(u.x, u.y, v.x, v.y); };
// efeitos de combate: u.ef[id] = [até quando, força, quem aplicou]. Força = dano (ou cura) por segundo
const EFEITOS = { sang: ['Sangramento', '#d81e3c'], ven: ['Veneno', '#6fd23a'], queim: ['Queimadura', '#ff8a1f'], gelo: ['Congelamento', '#8fe0ff'], atord: ['Atordoamento', '#ffe14a'], mald: ['Maldição', '#a04dff'], regen: ['Regeneração', '#5dffb0'] };
const temEf = (u, id) => !!(u.ef && u.ef[id] && u.ef[id][0] > G.t);
function aplica(u, id, secs, pow = 0, src = null) {
  if (!u || u.hp <= 0 || id !== 'regen' && (u.shield > G.t || u.deus)) return;
  if (u.boss || u.myth) secs = id === 'atord' || id === 'gelo' ? secs * .3 : secs * .6;
  const e = (u.ef || (u.ef = {}))[id], on = e && e[0] > G.t;
  u.ef[id] = [Math.max(on ? e[0] : 0, G.t + secs * 20 | 0), Math.max(on ? e[1] : 0, pow), src ? src.id : 0];
  if (id === 'atord' || id === 'gelo') u.frozen = Math.max(u.frozen || 0, u.ef[id][0]);
}
function efeitos(u) { // uma vez por segundo
  for (const id in u.ef) {
    const [t, pow, src] = u.ef[id]; if (t <= G.t) { delete u.ef[id]; continue; }
    if (id === 'regen') u.hp = Math.min(maxHp(u), u.hp + pow);
    else if (id === 'sang' || id === 'ven' || id === 'queim') { hurt(u, pow); if (u.hp <= 0) { const a = byId.get(src); if (a && a.hp > 0) kill(a, u); return; } }
  }
}
function hurt(u, d) { if (u.shield > G.t || u.deus || u.bardo && u.perigoT > G.t) return; if (u.pl) d *= forjaDef(u); d = fase6Def(u, d); if (temEf(u, 'mald')) d *= 1.25; if (scales(u)) d /= threat(u); if (u.myth) d /= 8; if (u.furia > G.t) d *= .7; if (bravo(u)) d /= 1.5; if (u.marcha) d /= u.cerco === undefined ? 3 : 7; u.hp -= d; u.apanhou = G.t + 100; if (u.bruxa && G.mapas) G.mapas.irritou = 1; puff(u.x, u.y - .4, '#e8404f', 2); if (u.almas) almasRemonta(u);
  if (d >= .8) fx.push({ k: 'n', x: u.x, y: u.y, t: 40, m: 40, v: String(Math.round(d)), c: u.k < 4 ? '#ffffff' : '#ffb0a0' }); // número do dano
  if (d >= 3 && typeof meUnit === 'function' && meUnit() === u) G.shake = Math.max(G.shake, Math.min(10, d / 3 | 0)); } // a tela treme quando o seu personagem apanha
// onde está acontecendo alguma coisa: o território da vila (ou o ponto, no mato) fica vermelho por uns segundos
const HOT = 200;
function flare(i) {
  const id = own[i], x = X(i), y = Y(i), h = G.hot || (G.hot = {}); if (y >= SH) return;
  h[id && vils.has(id) ? 'v' + id : 'c' + (x >> 3) + '.' + (y >> 3)] = [x, y, G.t + HOT];
}
// só conta luta que envolve gente: entre povos, ou contra monstros (caça e bichos não contam)
// quem atacou o chefe (ou o pet dele) participa da luta por um minuto
const lutou = (b, p) => b.part?.[p] !== undefined && G.t - b.part[p] < 1200;
function conflict(a, b) { const pl = a.pl || a.ally && byId.get(a.ally)?.pl; if (pl && ehChefe(b)) (b.part || (b.part = {}))[pl] = G.t; if (b.k < 4 && (a.k < 4 || isMon(a.k)) || a.k < 4 && isMon(b.k)) flare(at(b.x, b.y)); }
// o golpe básico pode deixar um efeito, conforme a classe ou o bicho
const GOLPE_EF = { guerreiro: ['sang', .2], assassino: ['sang', .25], arqueiro: ['ven', .15], mago: ['queim', .15], necromante: ['mald', .15] };
function golpeEf(a, b) {
  const e = a.cls ? GOLPE_EF[a.cls] : a.k === K.SPIDER ? ['ven', .2] : a.k === K.DRAGON || a.k === K.DEMON ? ['queim', .25] : null;
  if (e && rnd() < e[1]) aplica(b, e[0], 4, Math.min(atkOf(a) * .15, maxHp(b) * .03), a);
}
function strike(a, b, mul = 1) {
  if (b.bardo && !a.pl && (a.k > 3 || a.mal)) return;
  if (b.evil && a.cerco !== undefined && b.hp < maxHp(b) * .3) { a.hit = G.t; a.cd = 9; return; }
  conflict(a, b); mundoGolpe(a, b); reiFuria(a, b); if (a.furia > G.t) mul *= 1.4; if (b.wb && a.pl) (b.hit_ = b.hit_ || {})[a.pl] = 1;
  const R = rangeOf(a), far = dist(a.x, a.y, b.x, b.y) > 1.3;
  const voa = far && FIS('projetil');
  if ((b.mt === 7 || typeof moradorBalao === 'function' && moradorBalao(b)) && !a.pl && R < 2) { a.cd = 9; return; } // quem está no balão não é atingido por monstro corpo a corpo
  if (b.mal && exercitoBem(a)) mul *= forcaContraRei(); else if (a.mal && exercitoBem(b)) mul /= forcaContraRei();
  if (far && !voa) big({ k: 'z', x: a.x, y: a.y - .4, x2: b.x, y2: b.y - .4, t: 6, m: 6, c: arcane(a) || a.feit || a.totem ? 1 : a.k === 15 ? 2 : 0 });
  if (a.pl && b.k < 4 && !b.pl) { b.anger = G.t + YEAR * 3; emote(b, 'bravo'); }
  a.hit = G.t; a.cd = arcane(a) || a.feit ? 15 : 9; a.dir = b.x < a.x ? 2 : 0;
  if (voa) disparo(a, b, mul); else golpeia(a, b, mul);
}
function golpeia(a, b, mul) {
  if (b.hp <= 0) return;
  if (b.k < 4 && rnd() < Math.min(.4, stat(b, 4) * .012)) { puff(b.x, b.y - .6, '#ffffff', 1); return; } // esquiva
  const def = b.k < 4 ? 10 / (10 + stat(b, 2) * .5 + ARMORS[b.ar || 0].def + (b.pl ? 4 : 0)) : 1; a.hidden = 0; const dano = atkOf(a) * (.6 + rnd() * .8) * def * mul * fase6Golpe(a, b); hurt(b, dano); fase6Feriu(a, b, dano); if (a.wp && WEAPONS[a.wp].myth) mythStrike(a, b);
  agredido(a, b); const br = kind(a.k).burn; if (br && rnd() < br) ignite(at(b.x, b.y), 22);
  golpeEf(a, b); if (typeof criaGolpe === 'function') criaGolpe(a, b); encantoGolpe(a, b);
  if (b.pl) (b.por || (b.por = {}))[a.id] = G.t + 200;
  if (b.k < 4 && !b.pl && !b.foe && b.age >= ADULT) { b.foe = a.id; b.hunt = 40; } if (isPrey(b.k)) b.path = null, b.act = '';
  if (b.hp <= 0) kill(a, b);
  else if (dano >= maxHp(b) * .18 || a.boss || a.wb || mul >= 1.5) empurra(b, a.x, a.y, dist(a.x, a.y, b.x, b.y) > 1.3 ? .6 : 1.2);
}
// monstro mais forte (dungeon, Rei do Mal) dá mais XP: a força é a vida máxima em relação à base da espécie
const forcaMon = b => Math.min(4, maxHp(b) / kind(b.k).hp);
// cavaleiro que mata um monstro dentro da terra corrompida a purifica (até 2 casas por morte)
function purificarMorte(a, b) { // monstro morto por um jogador: a casa onde ele cai é purificada
  const x = b.x | 0, y = b.y | 0, i = at(x, y); if (b.y >= SH || !tainted(i)) return;
  ter[i] = TER.GRASS; obj[i] = 0; od[i] = rnd() * 250; redraw(x, y, 1); terrDirty = true; puff(b.x, b.y - .5, '#ffe98a', 6, 1); if (PL.get(a.pl)) tell(PL.get(a.pl), 'Você purificou a terra corrompida');
}
function purificar(a) {
  if (a.y >= SH || ter[at(a.x | 0, a.y | 0)] !== TER.DARK || od[at(a.x | 0, a.y | 0)] !== TAINT) return;
  let n = 0; disc(a.x | 0, a.y | 0, 2, j => { if (n < 2 && ter[j] === TER.DARK && od[j] === TAINT) { n++; ter[j] = TER.GRASS; obj[j] = 0; od[j] = rnd() * 250; redraw(X(j), Y(j), 1); } });
  if (n) { terrDirty = true; puff(a.x, a.y - .5, '#ffe98a', 6, 1); if (a.pl && PL.get(a.pl)) tell(PL.get(a.pl), 'Você purificou a terra corrompida'); }
}
// quem fica parado dentro da terra corrompida também a purifica (2 casas a cada 40 ticks, como as tropas em marcha)
const PURI_T = 100; // 5 s
const tainted = i => i >= 0 && i < W * SH && ter[i] === TER.DARK && od[i] === TAINT;
function purificarArea(a) {
  disc(a.x | 0, a.y | 0, 5, j => { if (tainted(j)) { ter[j] = TER.GRASS; obj[j] = 0; od[j] = rnd() * 250; redraw(X(j), Y(j), 1); } });
  terrDirty = true; puff(a.x, a.y - .5, '#ffe98a', 24, 2); if (a.pl && PL.get(a.pl)) tell(PL.get(a.pl), 'Região descorrompida');
}
// quem derrota um chefe sobe de nível e pode ficar com a arma dele; o chefe que mata um NPC fica mais forte
function chefeNivel(a, b) {
  if (ehChefe(a) && !a.evil && b.k < 4 && !b.pl && (a.nv || 1) < 20) { const antes = maxHp(a); a.nv = (a.nv || 1) + 1; a.hp = Math.min(maxHp(a), a.hp + maxHp(a) - antes); puff(a.x, a.y - .8, '#e8404f', 8, 1); }
  if (!ehChefe(b)) return;
  // jogador que lutou leva a arma, mesmo sem dar o golpe final (chefes do mundo e míticos já premiam em bossDown e mythDown)
  const luta = b.wb || b.myth ? [] : heroes().filter(h => h.p.id === a.pl || lutou(b, h.p.id));
  for (const { p, u } of luta) {
    if (b.mini && rnd() > .35) continue;
    const i = b.wp || pick(MYTHS); if (!gainGear(p, u, 'w', i)) p.gold += 300;
    tell(p, bagOf(p).some(s => s.t === 'w' && s.i === i) || u.wp === i ? `Você levou do chefe: ${WEAPONS[i].n}` : 'Mochila cheia: você levou 300 de ouro do chefe');
  }
  // morador ou aventureiro só se beneficia se nenhum jogador lutou nem está por perto
  if (a.k > 3 || a.pl || heroes().some(h => lutou(b, h.p.id) || dist(h.u.x, h.u.y, b.x, b.y) < 16)) return;
  const nome = b.wb ? WBOSS[b.k].n : b.myth || b.mini ? b.n : `um chefe (${kind(b.k).sg})`;
  for (let n = b.wb || b.myth ? 3 : b.mini ? 1 : 2; n > 0; n--) gain(a, xpNeed(a.lvl) - a.xp);
  a.cacou = 1;
  const w = b.wp || pick(MYTHS), ganhou = WEAPONS[w].atk > WEAPONS[a.wp || 0].atk && (b.wb || rnd() < .6);
  if (ganhou) a.wp = w;
  chronicle(a, `Derrotou ${nome}`);
  say(`${a.n} derrotou ${nome}, chegou ao nível ${a.lvl}${ganhou ? ` e pegou: ${WEAPONS[w].n}` : ''}`, '#ffe98a');
}
function kill(a, b) {
  if (a.ally) { a.foe = 0; a = byId.get(a.ally) || a; }
  a.kills = (a.kills || 0) + 1; a.foe = 0;
  if (a.pl) b.porPL = 1; else if (b.evil) return; // só um jogador derruba o Rei do Mal
  if (a.k < 4 && !a.pl && b.k > 3 && !isMon(b.k)) b.sumido = 1; // bicho caçado por morador é levado inteiro
  if (b.myth) mythDown(b);
  if (b.alma) { if (a.pl) gain(a, xpNeed(a.lvl) * .1); return; } // derrotar uma alma a liberta, sem crime nem saque
  if (a.pl && typeof bestVer === 'function') { const p = PL.get(a.pl); if (p) bestVer(p, b); }
  chefeNivel(a, b); afinAbate(a); mundoMorte(a, b); guerraMorte(a, b); mapasMorte(a, b); fase6Morte(a, b);
  if (a.k < 4 && isMon(b.k)) { if (!a.pl) misAdd('monstro'); if (b.horda) misAdd('horda'); }
  if (a.pl) { if (isMon(b.k)) magoAbate(PL.get(a.pl)); ofCaca(PL.get(a.pl), b); petAbate(a); dropLoot(a, b); lootGear(a, b); blood(a, b); if (b.boss) { pergChefe(PL.get(a.pl)); quest(a, 'chefe'); gain(a, xpNeed(a.lvl) * .2); } if (isPrey(b.k) || isPred(b.k)) quest(a, 'caca'); }
  if (b.k < 4 || isMon(b.k)) { if (a.k < 4) { chronicle(a, b.k < 4 ? `Venceu ${b.n} em combate` : `Matou um ${kind(b.k).sg.toLowerCase()}`); } for (const w of units) if (w !== a && w.k < 4 && !w.pl && dist(w.x, w.y, b.x, b.y) < 4) emote(w, b.k < 4 ? 'medo' : 'riso', .4); }
  if (a.pl) payGroup(a, isMon(b.k) ? Math.ceil(kind(b.k).xp / 2) * (b.boss ? 2 : 1) : b.k < 4 ? 6 : 2);
  if (a.pl && (b.mal || isMon(b.k))) purificarMorte(a, b); else if (isMon(b.k) && (a.av || a.hero)) purificar(a);
  if (a.k < 4) {
    gain(a, isMon(b.k) ? kind(b.k).xp * forcaMon(b) * (b.boss ? 1 : .5) : b.k < 4 ? 14 + b.lvl * 3 : isPred(b.k) ? 10 : 3);
    if (b.k < 4 || isMon(b.k)) quest(a, 'luta'); if (isMon(b.k)) quest(a, 'monstro');
    if (isPrey(b.k) || isPred(b.k)) { a.carry = 2; a.cn = kind(b.k).meat; a.act = ''; a.path = null; quest(a, 'comida', a.cn); }
    if (b.k === 15) { say(`${a.n} matou o dragão!`, '#ffe98a'); const v = vils.get(a.v); if (v) v.gold += 60; }
    if (b.k < 4 && b.k !== a.k) shift(a.k, b.k, -1);
  } else if (isPred(a.k)) { a.hun = 0; a.act = ''; }
}

// chefes: menores têm 2 ataques e os grandes 3, em rodízio; a cada fase (abaixo de 66% e de 33% de vida) atacam mais depressa.
// Tipos: zona (um círculo), chuva (três círculos), onda (em volta do chefe), pulo (salta no alvo) e servos.
// A área perigosa é avisada com um círculo e só fere 1,5 s depois
const ATAQUES = {
  sapo: ['zona:ven', 'pulo:atord'], fantasma: ['pulo:sang', 'onda:mald'], lobo: ['pulo:sang', 'servos:BLACKWOLF'], ente: ['onda:atord', 'zona:ven'],
  escorpiao: ['zona:ven', 'pulo:sang'], yeti: ['onda:gelo', 'chuva:gelo'], javali: ['pulo:atord', 'onda:sang'], cogumelo: ['onda:ven', 'chuva:ven'],
  SKEL: ['servos:SKEL', 'zona:mald'], SPIDER: ['servos:SPIDER', 'zona:ven'], DEMON: ['chuva:queim', 'onda:queim'], GOLEM: ['onda:atord', 'zona:atord'],
  OGRE: ['pulo:atord', 'onda:sang'], GHOST: ['zona:mald', 'onda:mald'], DRAGON: ['chuva:queim', 'pulo:queim'],
  colosso: ['chuva:queim', 'linha:queim', 'pulo:sang', 'onda:atord'], // brasas, chicotada, golpe da espada e abalo
  almas: ['servos:SKEL', 'zona:mald', 'onda:atord'],
  dragao: ['chuva:queim', 'pulo:atord', 'onda:queim'], afogado: ['onda:gelo', 'pulo:sang', 'servos:SKEL'], rei: ['zona:mald', 'chuva:queim', 'onda:mald']
};
const ataquesDe = u => ATAQUES[u.abis ? 'colosso' : u.almas ? 'almas' : u.evil ? 'rei' : u.anciao ? 'dragao' : u.ilha ? 'afogado' : u.mini === 1 ? 'cogumelo' : u.mini || Object.keys(K).find(n => K[n] === u.k)] || ['zona:sang', 'pulo:sang'];
const ZONA = { zona: [2.5, .18], chuva: [1.8, .12], onda: [4, .12], pulo: [2.2, .15], linha: [1.3, .16] }; // raio, dano (fração da vida)
function chefeFase(u) {
  const foes = r => units.filter(w => w.k < 4 && w.hp > 0 && dist(w.x, w.y, u.x, u.y) < r && hostile(u, w));
  const z = u.zona;
  if (z && G.t >= z.t) {
    u.zona = null; const pts = z.pts || [[z.x, z.y]], r = z.r || 2.5;
    if (z.pulo && inside(z.x, z.y) && walk(at(z.x, z.y), u.k)) { puff(u.x, u.y - .5, z.c, 12, 1.5); u.x = z.x; u.y = z.y; u.path = null; }
    for (const [x, y] of pts) vfx('ring', x, y, z.c, { r, t: 16 });
    for (const w of units.filter(w => w.k < 4 && w.hp > 0 && pts.some(([x, y]) => dist(w.x, w.y, x, y) < r) && hostile(u, w))) { hurt(w, maxHp(w) * (z.d || .18) * forcaNv(u)); empurra(w, z.pulo ? z.x : u.x, z.pulo ? z.y : u.y, 1.8); aplica(w, z.ef, z.ef === 'atord' ? 1.5 : 4, maxHp(w) * .02, u); if (w.hp <= 0) kill(u, w); }
  }
  if (u.bruxa || u.zona) return; // a bruxa tem os três ataques dela em mapas.js
  const alvos = foes(9); if (!alvos.length) return;
  const f = u.hp / maxHp(u), fase = f < .33 ? 3 : f < .66 ? 2 : 1;
  if (f < .5 && !u.virou) { u.virou = 1; u.haste = G.t + 400; say(`${u.n || kind(u.k).sg} parte para cima dos mais fracos!`, '#ff8a5a'); }
  if (fase > (u.fase || 1)) { u.fase = fase; say(`${u.n || kind(u.k).sg} ${fase === 3 ? 'está furioso' : 'mudou de tática'}!`, '#ff8a5a'); }
  if (G.t < (u.golpeT || 0)) return;
  if (u.abis) say(['Chuva de brasas!', 'Chicotada de fogo!', 'A lâmina cai!', 'Abalo da forja!'][((u.ataque ?? -1) + 1) % 4], '#ff8a2b');
  u.golpeT = G.t + (fase === 3 ? 100 : fase === 2 ? 150 : 200);
  const lista = ataquesDe(u); let n = u.ataque = ((u.ataque ?? -1) + 1) % lista.length, [tipo, ef] = lista[n].split(':');
  if (tipo === 'servos') {
    if (units.filter(w => w.ally === u.id && w.hp > 0).length < 4) return summon(u, K[ef], 2 + (fase === 3), 30);
    [tipo, ef] = lista[(n + 1) % lista.length].split(':');
  }
  const t = f < .5 ? alvos.reduce((a, b) => b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a) : pick(alvos), c = EFEITOS[ef][1], [r, d] = ZONA[tipo];
  const pts = tipo === 'linha' ? [1, 2, 3, 4, 5].map(i => [u.x + (t.x - u.x) * i / 4, u.y + (t.y - u.y) * i / 4]) : tipo === 'onda' ? [[u.x, u.y]] : tipo === 'chuva' ? [0, 1, 2].map(i => { const w = i ? pick(alvos) : t; return [w.x + (i ? rnd() * 5 - 2.5 : 0), w.y + (i ? rnd() * 5 - 2.5 : 0)]; }) : [[t.x, t.y]];
  u.zona = { x: pts[0][0], y: pts[0][1], pts, r, d, pulo: tipo === 'pulo', t: G.t + 30, ef, c }; for (const [x, y] of pts) vfx('ring', x, y, c, { r, t: 30 });
}
function think(u) {
  const i = at(u.x, u.y);
  if (u.coveiro) return covThink(u, i);
  if (u.alma) return regThink(u);
  if (u.geared !== u.job && u.age >= ADULT && u.k < 4) equipNpc(u);
  if (u.party && !u.pl && companion(u, i)) return;
  if (u.champ && champThink(u, i)) return;
  if (u.inv && invasor(u, i)) return;
  if (u.av) return avThink(u, i);
  if (u.k < 4 && (marchar(u, i) || ficaNoReino(u, i))) return;
  if (u.ally) { const o = byId.get(u.ally); if (o && dist(u.x, u.y, o.x, o.y) > 2.5 && go(u, find(i, u.k, j => dist(X(j) + .5, Y(j) + .5, o.x, o.y) < 2, 500), 'seguir', 2)) return; u.act = 'seguir'; u.w = 6; u.path = null; return; }
  if (u.reg && !u.ally && !isMon(u.k)) return regThink(u);
  if (u.k < 4 && i >= W * UY && i < W * MY && !u.fol) { const v = vils.get(u.v) || vils.values().next().value; if (v) { u.x = v.x + .5; u.y = v.y + .5; u.path = null; } return; }
  if (u.mal && u.k < 4) { u.hun = 0; return raider(u, i); }
  if (isMon(u.k)) return monster(u, i);
  if (u.k > 3) {
    if (isPrey(u.k) && u.hun > 50 && ter[i] >= 4 && ter[i] <= 7) { u.hun = 0; u.act = 'pastar'; u.w = 30; u.path = null; return; }
    return wander(u, 6);
  }
  const v = vils.get(u.v); if (!v) { u.v = 0; u.raid = 0; return settle(u, i); }
  if (u.fol) { const f = byId.get(u.fol); if (!f || f.hp <= 0 || G.t > u.folT) u.fol = 0; else { const p = dist(u.x, u.y, f.x, f.y) > 2 ? find(i, u.k, j => dist(X(j) + .5, Y(j) + .5, f.x, f.y) < 1.6, 700) : null; if (p) return go(u, p, 'seguir', 2); u.act = 'seguir'; u.w = 4; u.path = null; return; } }
  if (u.trade) return trader(u, v, i);
  if (u.raid) {
    const t = vils.get(u.raid);
    if (!t || !atWar(u.k, t.r) || G.t > u.rt) { u.raid = 0; return go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 3, N), 'voltar') || wander(u); }
    if (dist(u.x, u.y, t.x, t.y) > 7) return go(u, find(i, u.k, j => dist(X(j), Y(j), t.x, t.y) < 4, N), 'marchar') || (u.raid = 0, v.block.push(t.id), wander(u));
    return go(u, find(i, u.k, j => obj[j] === OB.HOUSE && own[j] === t.id && !fire[j], 250), 'incendiar', 20) || wander(u, 4);
  }
  if (u.carry) return go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 2 || obj[j] === OB.HOUSE && own[j] === v.id, 3000), 'entregar') || (u.carry = 0, wander(u));
  if (u.age >= ADULT && rnd() < .9 && routine(u, v, i)) return;
  if (u.age < ADULT) return dist(u.x, u.y, v.x, v.y) > 7 ? go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 4, 3000), 'voltar') || wander(u) : brinca(u, v, i);
  const r = rnd();
  if (u.trait === 'preguicoso' && r < .3) return wander(u, 3);
  if (arcane(u) && r < .5) { const s = near(u, 8, w => w.k < 4 && (w.sick || w.hp < maxHp(w) * .6) && !hostile(u, w)); if (s) { s.sick = 0; s.hp = maxHp(s); puff(s.x, s.y - .5, '#b7f0ff', 6, .8); gain(u, 3); u.act = 'curar'; u.w = 20; u.path = null; return; } }
  if (v.minha && r < .6 && v.food >= v.pop && ajudaObra(u, v, i)) return;
  if (v.food < v.pop * 1.6 + 6 || r < .3) if (food(u, v, i)) return;
  if (!v.minha && v.cap < v.pop + 3 && v.wood >= 5) {
    const site = find(at(v.x, v.y), v.r, j => buildable(j) && (own[j] === v.id || !own[j]) && roomy(j), 700);
    if (site) { const t = site[site.length - 1]; if (go(u, find(i, u.k, j => j === t, 3000), 'construir', 45)) { v.wood -= 5; return; } }
  }
  const goal = topLevel(v);
  if (goal && r < .5 && v.wood >= 6 && v.stone >= 4) { const p = find(i, u.k, j => obj[j] === OB.HOUSE && own[j] === v.id && od[j] >> 3 < goal && !fire[j], 1500); if (p && go(u, p, 'melhorar', 45)) { v.wood -= 6; v.stone -= 4; return; } }
  if (goal && v.stone < 12 && r < .75) if (go(u, find(i, u.k, mineable, 1200), 'minerar', 34)) return;
  if (v.wood < 14 + v.pop || r < .62) if (go(u, find(i, u.k, j => isTree(obj[j]) && !fire[j] && (!own[j] || own[j] === v.id), 1100), 'cortar', 28)) return;
  if ((u.k === 2 || r < .75) && v.arms < 5) if (go(u, find(i, u.k, mineable, 900), 'minerar', 40)) return;
  if (r < .9 && food(u, v, i)) return;
  if (dist(u.x, u.y, v.x, v.y) > 9) return go(u, find(i, u.k, j => dist(X(j), Y(j), v.x, v.y) < 4, 3000), 'voltar') || wander(u);
  wander(u);
}
const topLevel = v => !v ? 0 : v.r === FREE ? Math.max(0, ...G.realms.map(q => q.lvl)) : Math.min(cidade(v) ? 3 : 1, realmOf(v.r).lvl); // só as capitais evoluem até torre
const mineable = j => obj[j] === OB.ROCK || ter[j] !== 8 && (ter[j + 1] === 8 || ter[j - 1] === 8);
function roomy(j) {
  if (typeof reservado === 'function' && reservado(j)) return false;
  if (typeof igrejaOcupa === 'function' && igrejaOcupa(j)) return false;
  if (typeof torreOcupa === 'function' && torreOcupa(j)) return false;
  if (typeof predioOcupa === 'function' && predioOcupa(j)) return false;
  if (X(j) < 1 || Y(j) < 2 || X(j) > W - 2 || Y(j) > SH - 2) return false;
  for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) { const o = obj[j + b * W + a]; if (o === OB.HOUSE || o === OB.CAMP || isBuilding(o) || typeof decoCasa === 'function' && decoCasa(j + b * W + a)) return false; }
  for (const v of vils.values()) for (const o of v.obras || []) if (Math.abs(X(o.i) - X(j)) < 3 && Math.abs(Y(o.i) - Y(j)) < 2) return false; // obra em andamento
  return true;
}
function food(u, v, i) {
  const p = find(i, u.k, j => (obj[j] === OB.BUSH && od[j] > 0 || obj[j] === OB.FARM && od[j] >= 200 && own[j] === v.id) && !fire[j], 700);
  if (p && p.length < 16) return go(u, p, 'colher', 14);
  const s = near(u, u.k === 3 ? 14 : 8, w => isPrey(w.k) && !kind(w.k).water); if (s) { u.foe = s.id; u.act = 'caçar'; u.w = 0; u.path = null; u.hunt = 90; return true; }
  let farms = 0; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) if (inside(v.x + a, v.y + b)) { const j = at(v.x + a, v.y + b); if (obj[j] === OB.FARM && own[j] === v.id) farms++; }
  if (farms < v.pop * .9 + 2) { const q = find(at(v.x, v.y), v.r, j => own[j] === v.id && ter[j] !== 3 && obj[j] !== OB.BUSH && buildable(j) && dist(X(j), Y(j), v.x, v.y) > 2, 500); if (q) { const t = q[q.length - 1]; if (go(u, find(i, u.k, j => j === t, 2000), 'plantar', 25)) return true; } }
  return p ? go(u, p, 'colher', 14) : false;
}
function settle(u, i) {
  const v = vilNear(u.x, u.y, 14, u.k);
  if (v && v.pop < 40 && find(i, u.k, j => j === at(v.x, v.y), 1500)) { u.v = v.id; v.pop++; return wander(u, 3); }
  if (u.age >= ADULT && !(G.evil && G.evil.pc >= 30) && buildable(i) && !own[i] && !(typeof predioOcupa === 'function' && predioOcupa(i)) && !vilNear(u.x, u.y, 13) && !(typeof pertoPortal === 'function' && pertoPortal(i)) && !G.realms.some(q => { const s = vils.get(q.sede); return s && dist(u.x, u.y, s.x, s.y) < 22; }) && !lairNear(u.x, u.y, 16) && RACES[u.k].home.includes(ter[i])) { found(u); return wander(u, 2); }
  const p = find(i, u.k, j => buildable(j) && !own[j] && RACES[u.k].home.includes(ter[j]) && !vilNear(X(j), Y(j), 13) && !vilNear(X(j), Y(j), 14), 6000);
  go(u, p, 'procurar terra', 5) || wander(u, 8);
}
function arrive(u) {
  const i = at(u.x, u.y), v = vils.get(u.v), a = u.act; u.act = ''; const smart = u.st && rnd() < u.st[3] * .03 ? 1 : 0;
  if (a === 'cortar' || a === 'colher' || a === 'minerar' || a === 'plantar') gain(u, 1.2);
  if (u.pl && typeof coletaPocao === 'function') { coletaPocao(u, a); ofColeta(u, a); }
  if (a === 'catar') pegaTronco(u, i);
  if (a === 'erguer') avancaObra(u, i);
  if (a === 'cortar' && (isTree(obj[i]) || obj[i] === OB.DARKTREE)) { obj[i] = 0; if (u.k === 1 && rnd() < .7) { const j = i + pick([1, -1, W, -W]); if (j > 0 && j < N && ter[j] >= 5 && ter[j] <= 7 && !obj[j]) { obj[j] = ter[j] === 7 ? OB.PINE : OB.OAK; od[j] = rnd() * 250; } } const got = 3 + smart; u.cn = (u.pl && u.carry === 1 ? u.cn : 0) + got; u.carry = 1; quest(u, 'madeira', got); puff(u.x, u.y, '#8fd14f', 4); paraMinhaVila(u, 'wood', got); }
  else if (a === 'colher') { if (obj[i] === OB.BUSH && od[i]) { od[i]--; u.carry = 2; u.cn = 3 + smart; quest(u, 'comida', u.cn); if (u.pl) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .08); } else if (obj[i] === OB.FARM && od[i] >= 200) { od[i] = 0; u.carry = 2; u.cn = 5 + smart; quest(u, 'comida', u.cn); } }
  else if (a === 'minerar') { u.carry = 3; u.cn = (u.k === 2 ? 4 : 2) + smart; quest(u, 'pedra', u.cn); if (obj[i] === OB.ROCK && rnd() < .3) obj[i] = 0; puff(u.x, u.y, '#c9cedb', 4); paraMinhaVila(u, 'stone', u.cn); }
  else if (a === 'cultivar' && obj[i] === OB.FARM) { od[i] = Math.min(255, od[i] + 40); puff(u.x, u.y, '#8fd14f', 2); }
  else if (a === 'plantar' && buildable(i)) { obj[i] = OB.FARM; od[i] = 0; }
  else if (a === 'construir' && v) { if (buildable(i) && roomy(i)) { obj[i] = OB.HOUSE; od[i] = u.k; v.houses++; v.cap += 4; if (u.pl) (G.myHouses || (G.myHouses = {}))[i] = u.pl; claim(v, i, 5); gain(u, 6); quest(u, 'casa'); puff(u.x, u.y, '#fff5d6', 8); } else v.wood += 5; }
  else if (a === 'melhorar' && obj[i] === OB.HOUSE && od[i] >> 3 < topLevel(v)) { od[i] += 8; if (v) v.cap += 2; gain(u, 7); quest(u, 'casa'); puff(u.x, u.y - .5, '#ffe98a', 8, .8); }
  else if (a === 'incendiar' && obj[i] === OB.HOUSE) { if (rnd() < .35) ignite(i); }
  else if (a === 'entregar' && v) {
    if (u.carry === 1) v.wood += u.cn; else if (u.carry === 2) v.food += u.cn;
    else { v.stone += u.cn; if (v.stone >= 25 * (v.arms + 1) && v.arms < 5) { v.stone = 0; v.arms++; } }
    u.carry = 0;
  }
}
function stepTo(u, tx, ty, sp) {
  const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < sp) { u.x = tx; u.y = ty; return true; }
  const nx = u.x + dx / d * sp, ny = u.y + dy / d * sp; if (Math.abs(dx) > .05) u.dir = dx < 0 ? 2 : 0;
  if (!inside(nx, ny) || !walk(at(nx, ny), u.k) && walk(at(u.x, u.y), u.k) || u.k > 3 && barrado(u, nx, ny) || typeof barraMuro === 'function' && barraMuro(u, nx, ny)) { u.path = null; return null; }
  u.x = nx; u.y = ny; return false;
}
let byId = new Map();
// demônio voador: passa por cima de água e montanha, mergulha em quem chega perto e volta a rondar o castelo
function voar(u, sp) {
  const E = G.evil; u.sick = u.hun = 0;
  if ((G.t + u.id) % 10 === 0) { const w = near(u, 12, w => w.k < 4 && !w.mal && w.hp > 0); u.foe = w ? w.id : 0; }
  const f = u.foe && byId.get(u.foe); let x, y; u.moving = true;
  if (f && f.hp > 0) { if (dist(u.x, u.y, f.x, f.y) < 1.4) { if (!u.cd) strike(u, f); return; } x = f.x; y = f.y; }
  else { u.foe = 0; if (!E) return; const a = G.t / 220 + u.id, R = u.rally && G.t < u.rally.t ? u.rally : null; x = (R || E).x + Math.cos(a) * (R ? 2 : 8); y = (R || E).y + Math.sin(a) * (R ? 2 : 8); }
  const dx = x - u.x, dy = y - u.y, n = Math.hypot(dx, dy); if (n < .1) return; const v = Math.min(n, sp * 1.6);
  if (typeof barraMuro === 'function' && barraMuro(u, u.x + dx / n * v, u.y + dy / n * v)) return;
  u.x = Math.max(1, Math.min(W - 2, u.x + dx / n * v)); u.y = Math.max(1, Math.min(SH - 2, u.y + dy / n * v)); u.dir = dx < 0 ? 2 : 0;
}
// ---- LOD: longe de todos os jogadores, a unidade em paz só "pensa" em 1 de cada LOD_K ticks; idade, fome e passos continuam a cada tick ----
let LOD_K = 6, olhos = []; const LOD_X = 32, LOD_Y = 24, lodVel = new WeakMap(); // lodVel fica fora da unidade: nada novo no save
function olhosTick() { // onde há alguém olhando: heróis e o Deus convidado; sem ninguém, tudo roda completo
  olhos = [];
  if (typeof PL !== 'undefined') for (const p of PL.values()) { const u = byId.get(p.uid); if (u) olhos.push(u.x, u.y); }
  if (typeof net !== 'undefined' && net.godPeer && net.godView) olhos.push(net.godView[0], net.godView[1]);
}
function lodLonge(u) {
  if (!olhos.length || LOD_K < 2) return false;
  for (let n = 0; n < olhos.length; n += 2) if (Math.abs(u.x - olhos[n]) < LOD_X && Math.abs(u.y - olhos[n + 1]) < LOD_Y) return false;
  return true;
}
function lodLeve(u, i) { // dá para fazer só o passo barato neste tick?
  if (!olhos.length || (G.t + u.id) % LOD_K === 0 || !lodVel.has(u)) return false; // os múltiplos de 6 e 12 (procurar briga) caem sempre no tick completo
  if (u.pl || u.foe || u.flee > 0 || u.sick || u.ef || u.rg || u.hidden > G.t || u.frozen > G.t || u.apanhou > G.t || u.hero || u.deus || u.av || u.party || u.fol || u.ally || u.raid || u.marcha || u.escolta || u.coveiro || u.almas || u.totem || u.voa || u.boat || u.boss || u.wb || u.mal || u.champ || u.bardo || u.hp <= 0 || u.hun > 150 || fire[i] || !walk(i, u.k)) return false;
  return lodLonge(u);
}
function lodPasso(u, i) {
  u.age += 1 / YEAR; u.hun += .22; if (u.cd > 0) u.cd--;
  if (u.den || u.lair || u.reg || kind(u.k).water) u.hun = 0;
  if (u.ttl && G.t > u.ttl) { u.hp = 0; return; }
  if (u.k >= 4) { if (G.evil && ter[i] === TER.DARK && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .00075); cura(u); }
  if (G.t % 20 === 0 && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + .3);
  if ((G.t + u.id) % 10 === 0 && typeof expulsaMuro === 'function') expulsaMuro(u);
  u.moving = false;
  if (u.path && u.pi < u.path.length) {
    u.moving = true; const t = u.path[u.pi], jx = .3 + (u.id * 7 % 10) * .04, jy = .3 + (u.id * 3 % 10) * .04;
    const r = stepTo(u, X(t) + jx, Y(t) + jy, lodVel.get(u) * (u.carry ? .85 : u.act === 'brincar' ? 1.5 : 1)); if (r) u.pi++; else if (r === null) u.act = '';
  } else if (u.act && u.w > 0) u.w -= u.st ? (.7 + u.st[3] * .035) * (u.trait === 'trabalhador' ? 1.35 : 1) : 1;
}
function live(u) {
  const i = at(u.x, u.y);
  if (lodLeve(u, i)) return lodPasso(u, i);
  const Q = kind(u.k), sp = speedOf(u) * passo(u); lodVel.set(u, sp);
  if (u.k < 4 && u.rg) { const R_ = JEWELRY[u.rg - 1]; if (R_.sumir && !u.foe) u.hidden = G.t + 2; if (R_.cura && u.hp > 0) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .002 * R_.cura); if (R_.idade) u.age -= (1 - R_.idade) / YEAR; if (R_.cansaco) u.hun = Math.max(0, u.hun - .2); }
  u.age += 1 / YEAR; u.hun += .22; if (u.cd > 0) u.cd--; if (u.deus || u.marcha || u.escolta) u.sick = u.hun = 0;
  if (!u.hero && !u.den && !u.reg && !u.lair && !u.wb && !u.escolta && !u.totem && !u.mal && !u.coveiro && !u.almas && !Q.water && u.age > Q.life * (.85 + (u.id % 10) * .04)) { u.hp = 0; u.old = 1; return; }
  if (fire[i] && !Q.burn) hurt(u, .5);
  if (u.ef && (G.t + u.id) % 20 === 0) { efeitos(u); if (u.hp <= 0) return; }
  if (u.sick) { u.hp -= .022; if (--u.sick % 25 === 0) { const w = near(u, 1.6, w => w.k < 4 && !w.sick && !w.imm); if (w && rnd() < .22) { w.sick = 420; w.imm = 1; } puff(u.x, u.y - .7, '#a5d84f', 1); } }
  if (u.den || u.lair || u.reg || u.almas || Q.water) u.hun = 0;
  if (u.ttl && G.t > u.ttl) { u.hp = 0; return; }
  // monstro dentro do domínio do Rei do Mal se cura (1,5% por segundo) se não apanha há 5 s
  if (u.k >= 4 && !u.totem && G.evil && ter[i] === TER.DARK && !(u.apanhou > G.t) && u.hp > 0 && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .00075);
  cura(u);
  if ((u.boss && !u.bruxa || u.wb && !(u.evil && G.dark)) && (G.t + u.id) % 10 === 0) chefeFase(u);
  if ((G.t + u.id) % 10 === 0 && typeof expulsaMuro === 'function') expulsaMuro(u);
  if (u.frozen > G.t) { u.moving = false; return; }
  if (u.voa) return voar(u, sp);
  if (u.totem) return totemLive(u);
  // o feiticeiro, lutando, levanta um esqueleto de vez em quando
  if (u.feit && u.foe && (G.t + u.id) % 300 === 0 && units.filter(w => w.mal && w.ttl).length < 8) { spawn(K.SKEL, u.x | 0, u.y | 0, { mal: 1, ttl: G.t + 1200 }); puff(u.x, u.y - .6, '#c04dff', 10, 1); }
  if (u.foe && !u.pl && (G.t + u.id) % 25 === 0 && !(u.cdT > G.t)) { const s = u.sk || Q.sk; if (s && cast(u, s)) u.cdT = G.t + SKILLS[s][2] * 40; }
  if (u.party && !u.pl && (G.t + u.id) % 20 === 0) companionCast(u);
  if (u.champ && u.foe && (G.t + u.id) % 20 === 0) champCast(u);
  if (u.pl) return playerLive(u, i, sp);
  if (desvia(u, i, sp)) return;
  if (u.k < 4 && navega(u, sp)) return;
  if (!walk(i, u.k)) { // caiu na água ou ficou preso na rocha
    if (!u.deus) u.hp -= .12; u.moving = true; let best = -1, bd = 99;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (inside(u.x + a, u.y + b)) { const j = at(u.x + a, u.y + b), d = a * a + b * b; if (walk(j, u.k) && d < bd) { bd = d; best = j; } }
    if (best >= 0) stepTo(u, X(best) + .5, Y(best) + .5, .05); u.path = null; u.act = 'nadar'; u.w = 1; return;
  }
  if (u.hun > 60) {
    const v = vils.get(u.v);
    if (v && v.food >= 1 && (u.raid || dist(u.x, u.y, v.x, v.y) < 18)) { v.food--; u.hun = 0; }
    else if (u.k < 4 && u.carry === 2) { u.carry = 0; u.hun = 0; }
    else if (u.k < 4 && obj[i] === OB.BUSH && od[i]) { od[i]--; u.hun = 0; }
  }
  if (u.hun > 160) u.hp -= .03; else if (!u.sick && G.t % 20 === 0 && u.hp < maxHp(u)) u.hp = Math.min(maxHp(u), u.hp + .3);
  if (u.coveiro) covReage(u);
  if (u.k < 4 && !u.alma && reage(u, i, sp)) return;
  // briga
  if ((G.t + u.id) % 6 === 0 && ((G.t + u.id) % 12 === 0 || u.foe || !lodLonge(u)) && !u.bardo && !isPrey(u.k) && (u.age >= ADULT || u.k > 3)) {
    const f = escolheAlvo(u, u.alma ? 7 : u.raid || u.fol ? 6 : u.k === K.SPIDER && !u.foe ? 3.5 : u.k > 3 ? 7 : arcane(u) ? 6 : 4);
    if (f) { if (u.k === K.SPIDER && !u.foe) u.haste = G.t + 30; u.foe = f.id; u.hunt = 40; chama(u, f); } else if (u.act !== 'caçar' && !(u.chamadoT > G.t)) u.foe = 0;
    if (arcane(u)) curaAliado(u);
    if (f) recua(u, f);
  }
  if (u.flee > 0) { u.flee--; u.moving = true; u.act = 'fugir'; if (stepTo(u, u.fx, u.fy, sp * 1.2) === null) u.flee = 0; if (!u.flee) u.act = ''; return; }
  u.moving = false;
  if (u.ally) { // invocados acompanham o dono; longe demais ou presos, reaparecem ao lado
    const o = byId.get(u.ally), d = o && o.hp > 0 ? dist(u.x, u.y, o.x, o.y) : 0;
    if (d > (u.foe ? 6 : 2.5)) {
      u.foe = 0; u.path = null; u.act = ''; u.moving = true;
      if (d > 12 || stepTo(u, o.x, o.y, Math.max(sp, speedOf(o)) * 1.3) === null) { // tile andável mais perto do dono
        let bx = 0, by = 0, bd = 99; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (a * a + b * b < bd && inside(o.x + a, o.y + b) && walk(at(o.x + a, o.y + b), u.k)) { bd = a * a + b * b; bx = o.x + a; by = o.y + b; }
        if (bd < 99) { u.x = bx; u.y = by; puff(u.x, u.y - .4, '#b7a0ff', 6, 1); }
      }
      return;
    }
  }
  if (u.foe) {
    const f = byId.get(u.foe);
    if (!f || f.hp <= 0 || --u.hunt < 0 || u.escolta && G.evil && dist(f.x, f.y, G.evil.rx || f.x, G.evil.ry || f.y) > 9) { u.foe = 0; if (u.act === 'caçar') u.act = ''; }
    else {
      if (dist(u.x, u.y, f.x, f.y) < rangeOf(u)) { if (!u.cd) strike(u, f); else posiciona(u, f, sp); if (f.hp <= 0) { u.foe = 0; if (u.act === 'caçar') u.act = ''; } }
      else if (u.evil) u.foe = 0; else { u.moving = true; const m = mira(u, f); if (stepTo(u, m.x, m.y, sp * 1.15) === null) { u.foe = 0; u.act = ''; } }
      return;
    }
  }
  if (u.path && u.pi < u.path.length) {
    u.moving = true; const t = u.path[u.pi], jx = .3 + (u.id * 7 % 10) * .04, jy = .3 + (u.id * 3 % 10) * .04;
    const r = stepTo(u, X(t) + jx, Y(t) + jy, sp * (u.carry ? .85 : u.act === 'brincar' ? 1.5 : 1)); if (r) u.pi++; else if (r === null) u.act = '';
    return;
  }
  if (u.act && u.w > 0) { u.w -= u.st ? (.7 + u.st[3] * .035) * (u.trait === 'trabalhador' ? 1.35 : 1) : 1; if (u.act === 'cortar' && (u.w | 0) % 9 === 0) puff(u.x + .2, u.y, '#b98246', 1); return; }
  if (u.act) { arrive(u); u.path = null; if (u.act) return; }
  think(u);
}
// onde a corrupção saiu, as árvores que havia voltam em cerca de 1 minuto
function rebrota() {
  if (!G.matas) { G.matas = []; for (let i = 0; i < W * SH; i++) if (obj[i] === OB.DARKTREE) G.matas.push(i); }
  const m = G.matas;
  for (let n = Math.ceil(m.length / 1200); n > 0 && m.length; n--) {
    const k = rnd() * m.length | 0, i = m[k]; if (ter[i] === TER.DARK) continue;
    if (!isTree(obj[i])) { if (own[i] || obj[i] && obj[i] !== OB.FLOWER || ter[i] < TER.DRY) continue; obj[i] = ter[i] === TER.SNOW ? OB.PINE : OB.OAK; od[i] = rnd() * 250; redraw(X(i), Y(i), 1); }
    m[k] = m[m.length - 1]; m.pop();
  }
}
function nature() {
  rebrota();
  const chuva = typeof chovendo === 'function' && chovendo(); // na chuva plantas crescem 3x mais rápido
  for (let n = 0; n < (chuva ? 210 : 70); n++) {
    const i = rnd() * W * SH | 0, t = ter[i], o = obj[i];
    if (n >= 70 && (o === OB.RUIN || t === TER.SNOW || t === TER.SAND)) continue;
    if (o === OB.FARM) { const v = vils.get(own[i]); if (!v) { if (rnd() < .1) obj[i] = 0; } else od[i] = Math.min(255, od[i] + 45 * [1, 1.2, .9, .4][season()] * POVO(v.r).farm * (1 + (v.r === FREE ? 0 : realmOf(v.r).lvl * .1))); }
    else if (o === OB.BUSH) { if (od[i] < 3 && rnd() < .5) od[i]++; }
    else if (o === OB.RUIN) { if (rnd() < .04) obj[i] = 0; }
    else if (!o && !own[i] && rnd() < .035 && !(typeof matoBarrado !== 'undefined' && matoBarrado[i]) && !(typeof torreLimpa === 'function' && torreLimpa(i)) && !(typeof reservaMato !== 'undefined' && reservaMato[i])) { const x = X(i), y = Y(i); let c = 0; for (let d = 0; d < 8; d++) if (inside(x + DX[d], y + DY[d]) && isTree(obj[at(x + DX[d], y + DY[d])])) c++; if (c > 0 && c < 5 && t >= 5 && t <= 7) { obj[i] = t === 7 ? OB.PINE : OB.OAK; od[i] = rnd() * 250; } else if (rnd() < .05 && t >= 4 && t <= 6) { obj[i] = OB.BUSH; od[i] = 1; } }
  }
}
const burns = o => o >= OB.HOSPITAL && o <= OB.SMITHY || isTree(o) || o === OB.BUSH || o === OB.FARM || o === OB.HOUSE || o === OB.FLOWER || o === OB.DARKTREE || o === OB.WEB || o === OB.REED;
const burning = new Set();
function ignite(i, t = 40) { if (i >= 0 && i < N && ter[i] > 2 && !fire[i]) { fire[i] = t; burning.add(i); if (own[i]) flare(i); } }
function fires() {
  if (G.t % 10 === 0) for (let i = 0; i < N; i++) if (fire[i]) burning.add(i);
  const fis = FIS('fogo'), V = vento(), chuva = fis && chovendo();
  for (const i of burning) {
    if (!fire[i]) { burning.delete(i); continue; }
    const ar = fis && i < W * SH;
    if (ar && chuva && rnd() < .06) { fire[i] = 0; burning.delete(i); puff(X(i) + .5, Y(i), '#d8dee8', 4, 1); continue; }
    if (rnd() < .12) { puff(X(i) + .5, Y(i), rnd() < .5 ? '#5a5068' : '#8a8296', 1, 1); if (ar && fx.length) fx[fx.length - 1].vx += V.x * V.f * .08; }
    for (let d = 0; d < 4; d++) { const x = X(i) + DX[d], y = Y(i) + DY[d], m = ar ? Math.max(.2, 1 + 2 * V.f * (DX[d] * V.x + DY[d] * V.y)) : 1; if (inside(x, y) && rnd() < .0085 * m && burns(obj[at(x, y)])) ignite(at(x, y)); }
    if (ar && rnd() < .006 * V.f) { const x = X(i) + Math.round(V.x * 2), y = Y(i) + Math.round(V.y * 2); if (inside(x, y) && burns(obj[at(x, y)])) ignite(at(x, y)); } // fagulha levada pelo vento
    if (--fire[i] === 0) { burning.delete(i); const o = obj[i]; if (o === OB.HOUSE || isBuilding(o)) obj[i] = OB.RUIN; else if (burns(o)) obj[i] = 0; }
  }
}
function census() { // conta casas e vagas de cada vila
  for (const v of vils.values()) v.houses = v.cap = 0;
  for (let i = 0; i < N; i++) if (obj[i] === OB.HOUSE) { const v = vils.get(own[i]); if (v) { v.houses++; v.cap += 4 + (od[i] >> 3) * 2; } }
}
function index() { if (cells.length) for (const c of cells) c.length = 0; else cells = Array.from({ length: CW * CH }, () => []); byId.clear(); for (const u of units) { cells[(u.y / CS | 0) * CW + (u.x / CS | 0)].push(u); byId.set(u.id, u); } }
function tick() {
  G.t++; index(); olhosTick(); perigosTick(); tronos(); if (G.t % 30 === 0) census();
  for (const u of units) if (u.hp > 0) live(u);
  for (const u of units) if (u.hp <= 0 && !u.porPL && !u.pl && u.evil) u.hp = 1;
  // Resolve explosões e reações em cadeia ANTES da remoção, para todos os mortos receberem tratamento.
  if (typeof criaAoMorrer === 'function' && !net.guest) for (let rodada = 0; rodada < 40; rodada++) {
    let houve = false;
    for (const u of units) if (u.hp <= 0 && u.cri && !u.expFeita) houve = criaAoMorrer(u) || houve;
    if (!houve) break;
  }
  for (const u of units) if (u.hp <= 0) { puff(u.x, u.y - .3, u.alma ? '#5dff9a' : '#fff5e4', 6, .8); if (u.alma) { soltaAlma(a => a.aid === u.alma); continue; } luto(u); buried(u); espectro(u); deixaResto(u); }
  for (const u of units) if (u.hp <= 0 && net.room && net.host) (net.gone = net.gone || []).push(u.id); // convidados tiram o morto já, sem esperar o tempo de sumir
  units = units.filter(u => u.hp > 0);
  for (const v of vils.values()) v.pop = v.a = 0;
  for (const u of units) { const v = vils.get(u.v); if (v) { v.pop++; if (u.age >= ADULT) v.a++; } }
  for (const v of vils.values()) { repovoa(v); if (!v.pop && !protegidas.has(v.id)) endVillage(v); else { develop(v); village(v); } }
  if (G.t % YEAR === 0) { newYear(); evYear(); }
  bossTick(); modeTick(); evilTick(); marchaTick(); cercoTick(); renascerReis(); reisMenores(); dominioTick(); sagaTick(); marcosTick(); centralTick(); mythTick(); noturnos();
  mercTick(); nature(); fires(); hazards(); players(); chatter(); affects(); avTick(); mundoTick(); guerraTick(); mapasTick(); fase6Tick(); if (typeof torreTick === 'function') torreTick(); if (typeof criaTick === 'function') criaTick(); fisicaTick(); decompTick(); if (typeof bestTick === 'function') bestTick(); if (typeof igrejaTick === 'function') igrejaTick();
  for (const f of fx) if (f.k === 'm' && --f.t === 0) impact(f.x, f.y, f.god);
}
function endVillage(v) {
  if (dominada(v)) tomaVila(v); else say(`${v.n} foi abandonada`, '#c9bfd6');
  vils.delete(v.id);
  for (let i = 0; i < N; i++) if (own[i] === v.id) { own[i] = 0; if (obj[i] === OB.HOUSE || obj[i] === OB.CAMP || isBuilding(obj[i])) obj[i] = OB.RUIN; }
  terrDirty = true;
}
