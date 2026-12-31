// Bestiário: monstros que o jogador já viu de perto (p.best guarda só as chaves).
const BEST_RAIO = 8;
function bestChave(u) {
  if (!u || u.k < 4 || u.totem || u.ally) return null;
  if (u.wb) return u.evil ? 'mal' : 'wb' + u.k;
  if (u.almas) return 'almas';
  if (u.abis) return 'balbog';
  if (u.anciao) return 'anciao';
  if (u.myth) return 'm:' + u.n;
  return kind(u.k).g === 'monstro' ? 'k' + u.k : null;
}
function bestVer(p, b) {
  const c = bestChave(b); if (!c || (p.best || (p.best = [])).includes(c)) return;
  const e = bestLista().find(x => x.c === c); if (!e) return;
  p.best.push(c); tell(p, `Novo no bestiário: ${e.n}`);
}
function bestTick() {
  if (G.t % 10) return;
  for (const p of PL.values()) {
    const u = p.uid && byId.get(p.uid); if (!u || u.hp <= 0) continue;
    for (const w of units) if (w.k > 3 && w.hp > 0 && Math.abs(w.x - u.x) < BEST_RAIO && Math.abs(w.y - u.y) < BEST_RAIO) bestVer(p, w);
  }
}
// onde cada um aparece
const BEST_ONDE = {
  SKEL: 'Cemitérios, masmorras, ataques a vilas e tropa do Rei do Mal', SLIME: 'Pântanos e matas perto das vilas', OGRE: 'Desce das colinas, chefia masmorras e marcha com o Rei do Mal',
  DEMON: 'Portais, Reino sob a Montanha corrompido, masmorras e tropa do Rei do Mal', DRAGON: 'Acorda nas montanhas e no campo, ou no fundo de uma masmorra', GHOST: 'Cemitérios, Ilha das Sombras, matas à noite e masmorras',
  SPIDER: 'Floresta negra, matas à noite e masmorras', BLACKWOLF: 'Floresta negra, matas à noite e hordas', SHARK: 'No mar', SERPENT: 'No mar', KRAKEN: 'No mar', BAT: 'Masmorras e Reino sob a Montanha',
  GOLEM: 'Chefia masmorras', FADA: 'Floresta da Bruxa', GOBLIN: 'Floresta da Bruxa e Reino sob a Montanha', BRUXA: 'Floresta da Bruxa', CAVALEIRO: 'Ilha das Sombras', SOBERANO: 'Ruínas da Ilha das Sombras', HARPIA: 'Reino Alto', GRIFO: 'Reino Alto',
  SAPO: 'Pântanos, só à noite', CAVFANTASMA: 'Cemitérios, só à noite', LOBOG: 'Nas matas', COGUMELO: 'Floresta da Bruxa', ENTE: 'Floresta negra', ESCORPIAO: 'Nas areias', YETI: 'Na neve', JAVALI: 'Savanas e campos'
};
let bestCache = null;
function bestLista() {
  if (bestCache) return bestCache;
  const NOMES = { SOBERANO: 'Diego, o Rei Afogado', BRUXA: 'Morwenna, a bruxa', COGUMELO: 'Cogumelo Colossal' }; for (const m of MINIS) NOMES[m[1]] = m[2];
  const chefes = new Set(['SOBERANO', 'BRUXA', ...MINIS.map(m => m[1])]);
  const l = Object.keys(BEST_ONDE).map(id => ({ c: 'k' + K[id], k: K[id], n: NOMES[id] || kind(K[id]).sg, onde: BEST_ONDE[id], chefe: chefes.has(id) || id === 'COGUMELO' }));
  const chefe = (c, k, n, onde) => l.push({ c, k, n, onde, chefe: true });
  for (const k in WBOSS) if (!WBOSS[k].evil) chefe('wb' + k, +k, WBOSS[k].n, 'Chefe do mundo: surge de tempos em tempos');
  chefe('almas', K.SKEL, 'Rei das Almas', 'Onde muitos mortos ficam juntos');
  chefe('anciao', K.DRAGON, 'Dragão Ancião', 'Ninho no Reino Alto');
  chefe('balbog', K.DEMON, 'Balbog, o Colosso das Cinzas', 'Fundo do Reino sob a Montanha');
  for (const [n, k] of MYTH_BEASTS) chefe('m:' + n, K[k], n, 'Criatura mítica: surge a cada mil anos');
  chefe('mal', K.GHOST, WBOSS[K.GHOST].n, 'No castelo do Reino do Mal');
  return bestCache = l;
}
// fraquezas tiradas do que o jogo realmente faz (não há elementos)
function bestFraco(e) {
  const b = kind(e.k), f = [];
  if (b.water) f.push('não sai da água, ataque da margem com arco ou magia');
  else if (!b.burn) f.push('fogo no chão o queima');
  if (!b.water && !b.range && !b.sk) f.push('só ataca de perto, mantenha distância');
  if (!e.chefe && b.hp <= 26) f.push('pouca vida');
  if (b.sp <= .06) f.push('lento, bata e recue');
  if (e.c === 'mal') f.push('só um jogador consegue derrubá-lo');
  else if (e.chefe) f.push('atordoamento e gelo duram pouco, mas funcionam');
  else f.push('atordoamento e gelo o param');
  const t = f.join('; '); return t[0].toUpperCase() + t.slice(1);
}
function bestArte(e) {
  if (e.c === 'mal') return criaIcone(S.unit[K.DEMON][0], WBOSS[K.GHOST].col);
  if (e.c === 'almas') return criaIcone(S.unit[K.SKEL][0], '#7fd8ff');
  if (e.c[0] !== 'k') return iconeChefe(e.n);
  return criaIcone(e.k === K.DRAGON ? criaQuadro('dragao', 0) : e.k === K.GRIFO ? criaQuadro('grifo', 0) : S.unit[e.k][0]);
}
function bestPane(p) {
  const l = bestLista(), visto = new Set(p.best || []), linha = (tag, txt) => { const x = document.createElement(tag); x.textContent = txt; return x; };
  return [linha('p', `Descobertos: ${l.filter(e => visto.has(e.c)).length} de ${l.length}`), ...[...l].sort((a, b) => visto.has(b.c) - visto.has(a.c)).map(e => {
    const d = document.createElement('div'), t = document.createElement('div'), ok = visto.has(e.c); d.className = 'item besta';
    if (ok) { d.append(bestArte(e)); t.append(linha('b', e.n), linha('small', `Fraquezas: ${bestFraco(e)}.`), linha('small', `Onde: ${e.onde}.`)); }
    else { d.append(linha('span', '?')); t.append(linha('b', '???'), linha('small', 'Ainda não descoberto')); }
    d.append(t); return d;
  })];
}
