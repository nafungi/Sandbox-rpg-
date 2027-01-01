// Fase 6: masmorras variáveis e lendárias, relíquias, montarias, tesouros, história oculta,
// títulos e conquistas, comportamento de monstros, pets e o portal das divindades. Não usa a tela.

// tudo o que é do jogador fica em p.ad (vai no save e para o convidado)
const adDe = p => p.ad || (p.ad = {});
const listaDe = (p, k) => adDe(p)[k] || (adDe(p)[k] = []);
const conta6 = (p, k, n = 1) => { const c = adDe(p).n || (adDe(p).n = {}); c[k] = (c[k] || 0) + n; conquistas(p); return c[k]; };
const n6 = (p, k) => ((p.ad || {}).n || {})[k] || 0;

// ---- relíquias (até 2 equipadas) ----
const RELIQUIAS = {
  sombras: ['Anel das Sombras', '#8f6ad8', 'Fora de combate você fica invisível; o primeiro golpe das sombras causa dano dobrado'],
  guardiao: ['Amuleto do Guardião', '#ffe98a', 'Com pouca vida, ergue um escudo (uma vez por minuto)'],
  vampira: ['Espada Vampírica', '#e8404f', 'Seus golpes devolvem 15% do dano como vida'],
  vento: ['Botas do Vento', '#bfeeff', 'Anda 30% mais rápido, atravessa águas rasas e não dispara armadilhas'],
  dragao: ['Coração do Dragão', '#ff8a1f', 'Imune a queimadura; seus golpes incendiam'],
  olho: ['Olho Espectral', '#5dffd0', '50% mais dano em espectros e revela quem se esconde']
};
const REL_MAX = 2;
const temRel = (u, id) => !!(u.rel && u.rel.includes(id));
function ganhaRel(p, id) {
  if (!id) { const falta = Object.keys(RELIQUIAS).filter(k => !listaDe(p, 'rel').includes(k)); id = falta.length ? pick(falta) : ''; }
  if (!id || listaDe(p, 'rel').includes(id)) { p.gold += 400; tell(p, 'A relíquia repetida virou 400 de ouro'); return false; }
  listaDe(p, 'rel').push(id); if (listaDe(p, 'eq').length < REL_MAX) p.ad.eq.push(id);
  tell(p, `Relíquia: ${RELIQUIAS[id][0]}. Veja em Personagem > Aventuras`); say(`${p.name} achou a relíquia ${RELIQUIAS[id][0]}`, RELIQUIAS[id][1]); conta6(p, 'relicas'); return true;
}
// receitas do ferreiro
const RECEITAS = {
  vento: { m: [['Pele', 8], ['Seda de aranha', 4]], ouro: 800 },
  guardiao: { m: [['Osso', 8], ['Essência fantasma', 4]], ouro: 1000 }
};
const matId = nome => MATS.findIndex(m => m[0] === nome);
const temMat = (p, i) => bagOf(p).filter(q => q.t === 'm' && q.i === i).reduce((s, q) => s + q.n, 0);
function gastaMat(p, i, n) { for (let k = bagOf(p).length - 1; k >= 0 && n > 0; k--) { const q = p.bag[k]; if (q.t !== 'm' || q.i !== i) continue; const t = Math.min(n, q.n); q.n -= t; n -= t; if (!q.n) p.bag.splice(k, 1); } }

// ---- montarias ----
const MONTARIAS = [ // id, nome, velocidade, resistência, preço, habilidade
  ['cavalo', 'Cavalo', 1.6, 0, 500, 'Galope: com afinidade 3 corre ainda mais'],
  ['lobo', 'Lobo de sela', 1.5, .1, 900, 'Morde inimigos por perto'],
  ['urso', 'Urso', 1.3, .3, 1200, 'Rugido que atordoa em volta'],
  ['grifo', 'Grifo', 1.8, .1, 1500, 'Voa sobre água e montanhas. Cumpra a missão do Reino Alto'],
  ['dragao', 'Dragão', 1.9, .25, 2500, 'Voa e cospe fogo. Derrote um dragão para comprar ou crie o filhote até o nível 3 para ganhar'],
  ['cervo', 'Cervo lunar', 1.7, .1, 0, 'Anda sobre a água e cura você. Prêmio de masmorra lendária'],
  ['balao', 'Balão', 1.4, 0, 3000, 'Voa devagar sobre água e montanhas. Compre com Santos Dumont na cidade central']
];
const montaria = id => MONTARIAS.findIndex(m => m[0] === id);
const afinMont = (p, id) => Math.min(5, Math.sqrt((((p.ad || {}).mt || {})[id] || 0) / 150) | 0);
const temMont = (p, id) => (((p.ad || {}).mt || {})[id]) !== undefined;
function ganhaMont(p, id) { const mt = adDe(p).mt || (p.ad.mt = {}); if (mt[id] !== undefined) return false; mt[id] = 0; tell(p, `Nova montaria: ${MONTARIAS[montaria(id)][1]}`); conta6(p, 'montarias'); return true; }
// Morador raro com balão: mesma regra no motor do cliente e no servidor, sem depender da UI.
function moradorBalao(u) { return !u.pl && !!u.job && u.k < 4 && u.id % 40 === 7; }
const voaMont = u => u.mt === 4 || u.mt === 5 || u.mt === 7;
const terraOk = (u, x, y) => walk(at(x, y), u.k);
function montar(p, u, id) {
  const a = adDe(p);
  if (!id || a.ride === id) { if (!terraOk(u, u.x, u.y)) return tell(p, 'Pouse em terra firme antes de desmontar'); a.ride = ''; u.mt = 0; return tell(p, 'Você desmontou'); }
  if (!temMont(p, id)) return;
  if (roomOf(u)) return tell(p, 'Não dá para montar aqui dentro');
  if (!terraOk(u, u.x, u.y) && !voaMont({ mt: montaria(id) + 1 })) return tell(p, 'Essa montaria não anda na água');
  a.ride = id; u.mt = montaria(id) + 1; u.balV = a.balV | 0; tell(p, `Montado: ${MONTARIAS[u.mt - 1][1]}`);
}
// grifo, dragão e cervo passam onde o herói não passa (só na superfície e nos mapas)
const passaVoando = (u, x, y) => y < SH && inside(x, y) && (u.mt === 4 || u.mt === 5 || u.mt === 7 || (u.mt === 6 || temRel(u, 'vento')) && ter[at(x, y)] <= 2 && ter[at(x, y)] > 0);
function fase6Vel(p, u) {
  let s = temRel(u, 'vento') ? 1.3 : 1;
  if (u.mt) { const [id, , vel] = MONTARIAS[u.mt - 1]; s *= vel + afinMont(p, id) * .03 + (id === 'cavalo' && afinMont(p, id) >= 3 ? .15 : 0); }
  return s;
}
function montTick(p, u) { // uma vez por segundo
  const id = MONTARIAS[u.mt - 1][0], a = adDe(p), nv = afinMont(p, id);
  if (u.x !== a.px || u.y !== a.py) { const d = dist(u.x, u.y, a.px ?? u.x, a.py ?? u.y); if (d < 12) a.mt[id] += d; a.px = u.x; a.py = u.y; if (afinMont(p, id) > nv) tell(p, `Afinidade com ${MONTARIAS[u.mt - 1][1]}: ${afinMont(p, id)}`); }
  const foe = (r) => near(u, r, w => hostile(u, w) && !isPrey(w.k));
  if (id === 'cervo' && G.t % 100 < 20) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * (.02 + nv * .005));
  if ((id === 'lobo' || id === 'dragao') && !(G.t < (u.montT || 0))) {
    const f = foe(id === 'lobo' ? 1.8 : 4); if (!f) return; u.montT = G.t + 80;
    hurt(f, atkOf(u) * (.3 + nv * .08)); if (id === 'dragao') { aplica(f, 'queim', 4, maxHp(f) * .02, u); vfx('ring', f.x, f.y, '#ff8a1f', { r: 1.5, t: 14 }); } if (f.hp <= 0) kill(u, f);
  }
  if (id === 'urso' && !(G.t < (u.montT || 0)) && foe(2.5)) { u.montT = G.t + 300 - nv * 30; vfx('ring', u.x, u.y, '#ffe14a', { r: 3, t: 20 }); for (const w of units.filter(w => w.hp > 0 && dist(w.x, w.y, u.x, u.y) < 3 && hostile(u, w) && !isPrey(w.k))) aplica(w, 'atord', 2, 0, u); }
}

// ---- títulos e conquistas ----
const FEITOS = { // id: [título, o que fazer, contador, meta, bônus, secreta]
  dragoes: ['Matador de Dragões', 'Derrote um dragão', 'dragao', 1, '+20% de dano em dragões'],
  espectros: ['Caçador de Espectros', 'Derrote 25 espectros', 'espectro', 25, '+20% de dano em espectros'],
  elfos: ['Salvador dos Elfos', 'Chegue a herói entre os elfos (confiança 60)', 'elfos', 1, 'os elfos cumprimentam você'],
  reinos: ['Conquistador de Reinos', 'Torne-se rei ou domine um reino', 'rei', 1, '+10% de ouro de monstros'],
  masmorras: ['Senhor das Masmorras', 'Vença 10 masmorras', 'masmorra', 10, 'armadilhas ferem metade'],
  lendas: ['Lenda Viva', 'Vença uma masmorra lendária', 'lendaria', 1, '+10% de dano em chefes'],
  tesouros: ['Caçador de Tesouros', 'Desenterre 5 tesouros', 'tesouro', 5, '+25% de ouro nos tesouros'],
  historia: ['Guardião da Memória', 'Junte todas as crônicas', 'cronica', 10, '-10% de dano de chefes'],
  gorila: ['Amigo do Gorila', 'Abra a passagem das divindades', 'portal', 1, '', 1],
  galinhas: ['Terror do Galinheiro', 'Vença 30 galinhas', 'galinha', 30, '', 1],
  teimoso: ['O Teimoso', 'Morra 10 vezes e continue', 'morte', 10, '', 1],
  cavaleiro: ['Mestre das Montarias', 'Tenha as 6 montarias', 'montarias', 6, 'montarias 10% mais resistentes', 1],
  pescador: ['Peito de Peixe', 'Passe 3 minutos nadando', 'nado', 180, '', 1]
};
const temFeito = (p, id) => !!(p.ad && p.ad.feitos && p.ad.feitos.includes(id));
const usa = (u, id) => { const p = u.pl && PL.get(u.pl); return !!(p && p.ad && p.ad.tit === id); };
function conquistas(p) {
  for (const [id, f] of Object.entries(FEITOS)) if (!temFeito(p, id) && n6(p, f[2]) >= f[3]) {
    listaDe(p, 'feitos').push(id); if (!p.ad.tit) p.ad.tit = id; tell(p, `Conquista${f[5] ? ' secreta' : ''}: ${f[0]}`); say(`${p.name} agora é ${f[0]}`, '#ffd23f');
  }
}
const falaTitulo = (p, w) => { const t = p && p.ad && p.ad.tit; return !t || rnd() > .5 ? '' : t === 'elfos' && w.k === 1 ? 'Salve, Salvador dos Elfos!' : t === 'gorila' ? 'Dizem que você viu o gorila...' : t === 'galinhas' ? 'Longe das minhas galinhas!' : `Ouvi falar de você, ${FEITOS[t][0]}.`; };

// ---- história oculta: os Veladores ----
const CRONICAS = [
  'Antes dos quatro povos existiam os Veladores, que escreviam o mundo em pedra para que ele não esquecesse de si.',
  'Eles serviam três divindades: Ysra, que guarda a memória; Torum, que segura as raízes; e uma terceira cujo nome foi raspado de todas as paredes.',
  'Os portais não foram feitos para viajar. Foram feitos para que as divindades pudessem voltar para casa.',
  'O último rei Velador afundou com sua cidade. Há quem diga que ele ainda ocupa o trono, nas brumas.',
  'Morwenna aprendeu o primeiro feitiço num livro que não tinha autor, escrito com a própria letra dela.',
  'Os anões cavaram fundo demais uma única vez, e encontraram uma porta que respirava.',
  'A terra sombria não é nova. Ela já cobriu o mundo antes, e alguém a fez recuar.',
  'O preço de fechar o mal foi a lembrança: os Veladores esqueceram os próprios nomes, um por um.',
  'Um guardião ficou para vigiar a chave roxa. Para não ser reconhecido, pediu uma forma que ninguém levaria a sério.',
  'Quando a terceira divindade for lembrada, o portal deixará de ser uma saída e passará a ser uma entrada.'
];
function cronica(p, origem) {
  const l = listaDe(p, 'cron'), falta = CRONICAS.map((_, i) => i).filter(i => !l.includes(i)); if (!falta.length) return false;
  l.push(falta[0]); tell(p, `${origem}: crônica ${l.length} de ${CRONICAS.length}`); conta6(p, 'cronica'); return true;
}
const ARTEFATO = MATS.push(['Artefato antigo', 90]) - 1;
const CHAVE = MATS.push(['Chave roxa', 0]) - 1; // "parece que só um gorila sabe usar"
function arqueologia(p, u) { // escavando perto de ruínas
  if (rnd() > .1 + ofNv(p, 'arqueologo') * .02) return;
  if (addItem(p, 'm', ARTEFATO)) tell(p, 'Você desenterrou um artefato antigo');
  if (rnd() < .5) cronica(p, 'Inscrição na pedra'); else if (rnd() < .25) novoMapa(p); else if (rnd() < .06) ganhaRel(p);
}
function venderArtefatos(p, u) {
  const n = temMat(p, ARTEFATO); if (!n) return;
  gastaMat(p, ARTEFATO, n); p.gold += n * 90; if (rnd() < n * .15) cronica(p, 'O mago decifra um artefato'); tell(p, `Artefatos entregues ao mago: +${n * 90} de ouro`);
}

// ---- mapas do tesouro ----
function novoMapa(p) {
  const a = adDe(p); if (a.mapa !== undefined) return false;
  for (let t = 0; t < 4000; t++) { const i = rnd() * W * SH | 0, x = X(i), y = Y(i); if (x < 4 || y < 4 || x > W - 5 || y > SH - 5 || ter[i] < 3 || ter[i] > 7 || obj[i] || own[i]) continue; a.mapa = i; tell(p, 'Você achou um mapa do tesouro. Siga a seta vermelha e use Cavar'); return true; }
  return false;
}
const noX = (p, u) => p.ad && p.ad.mapa !== undefined && dist(u.x, u.y, X(p.ad.mapa) + .5, Y(p.ad.mapa) + .5) < 2;
function escavar(p, u) {
  if (!noX(p, u)) return false;
  const i = p.ad.mapa; delete p.ad.mapa; const g = Math.round((80 + u.lvl * 25 + rnd() * 80) * (usa(u, 'tesouros') ? 1.25 : 1));
  p.gold += g; gain(u, Math.round(xpNeed(u.lvl) * .15)); ofGanha(p, 'arqueologo', 4); puff(X(i) + .5, Y(i), '#ffd23f', 24, 2); tell(p, `Tesouro: ${g} de ouro`);
  addItem(p, 'm', ARTEFATO); if (rnd() < .6) cronica(p, 'No baú havia um diário'); if (rnd() < .12) ganhaRel(p); if (rnd() < .25) novoMapa(p);
  conta6(p, 'tesouro'); return true;
}

// ---- masmorras variáveis e lendárias (estende fillDen, deep.js) ----
const ARMADILHA = 26, ALAVANCA = 27 /* 27..29 */, LIGADA = 30, SELO = 31, INSCRICAO = 32; // 20..25 são as pontes
const LENDAS = [
  ['Cripta do Rei Sem Nome', 'SKEL', 'O Rei Sem Nome', 'sombras'], ['Covil da Mãe Tecelã', 'SPIDER', 'A Mãe Tecelã', 'vampira'],
  ['Forja Afundada', 'GOLEM', 'O Primeiro Golem', 'guardiao'], ['Ninho das Cinzas', 'DRAGON', 'Cinzavelha', 'dragao'],
  ['Sala dos Mil Olhos', 'GHOST', 'O Que Observa', 'olho'], ['Arena dos Gigantes', 'OGRE', 'Gorum, o Campeão', 'vento']
];
const OBJETIVOS = { chefe: 'derrote o chefe', alavancas: 'puxe as três alavancas na ordem certa', selos: 'junte os quatro selos', limpar: 'não deixe nenhum monstro vivo' };
function masmorraNova(d, n, rooms, extras) {
  const todas = [...rooms.slice(1), ...extras], lugar = r => { for (let t = 0; t < 30; t++) { const i = at(r.x + 1 + (rnd() * (r.w - 2) | 0), r.y + 1 + (rnd() * (r.h - 2) | 0)); if (ter[i] === TER.CAVE && (!obj[i] || obj[i] === OB.BONES)) return i; } return -1; };
  const poe = (r, id) => { const i = lugar(r); if (i >= 0) { obj[i] = OB.DECO; od[i] = id; } return i; };
  d.tipo = pick(Object.keys(OBJETIVOS)); d.feito = 0;
  for (const r of todas) for (let a = rnd() * (1 + Math.min(3, d.lvl)) | 0; a >= 0; a--) poe(r, ARMADILHA);
  if (d.tipo === 'alavancas') { d.ordem = [1, 2, 3].sort(() => rnd() - .5); d.alav = [0, 1, 2].map(k => poe(todas[k % todas.length], ALAVANCA + k)); if (d.alav.includes(-1)) d.tipo = 'chefe'; }
  if (d.tipo === 'selos') { d.falta = 0; for (let k = 0; k < 4; k++) if (poe(todas[(k * 2 + 1) % todas.length], SELO) >= 0) d.falta++; }
  poe(rooms[0], INSCRICAO);
  d.lend = d.lvl >= 2 && rnd() < .3 ? 1 + (rnd() * LENDAS.length | 0) : 0;
  if (!d.lend) return;
  const [, bicho, nome] = LENDAS[d.lend - 1], velho = units.find(w => w.den === n + 1 && w.boss); if (!velho) return;
  const b = native(K[bicho], velho.x | 0, velho.y | 0, { den: n + 1, boss: 1, lend: d.lend, n: nome }); if (!b) return;
  b.home = velho.home; b.pow = Math.max(velho.pow || 1, 1) * 2.2; b.hp = maxHp(b); velho.hp = 0; units = units.filter(w => w !== velho);
}
const nomeDen = (d, n) => d.lend ? LENDAS[d.lend - 1][0] : DEN_NAME[n];
function masmorraEntra(p, u, n) { // dificuldade segue o nível e o tamanho do grupo; a lendária não tem teto de nível
  const d = G.dens[n], grupo = u.party ? units.filter(w => w.party === u.party && w.k < 4 && w.hp > 0 && dist(w.x, w.y, u.x, u.y) < 16).length : 1;
  const f = Math.min(3, 1 + Math.max(0, u.lvl - 5) * .04) * (1 + .2 * Math.max(0, Math.min(5, grupo) - 1));
  for (const w of units) if (w.den === n + 1 && w.hp > 0) { const cheio = w.hp >= maxHp(w) - 1; w.base = w.base || w.pow || 1; w.pow = w.base * f; if (cheio) w.hp = maxHp(w); }
  if (d.lend) say(`Masmorra lendária: ${nomeDen(d, n)}`, '#ff8a5a');
  tell(p, `${d.lend ? `Masmorra LENDÁRIA: ${nomeDen(d, n)}` : `${DEN_NAME[n]}, nível ${d.lvl}`}. Objetivo: ${d.tipo ? OBJETIVOS[d.tipo] : OBJETIVOS.chefe}${d.tipo === 'alavancas' ? ' (leia a inscrição)' : ''}`);
}
function masmorraTrancada(p, u, n) {
  const d = G.dens[n], falta = d.tipo === 'alavancas' && d.feito < 3 || d.tipo === 'selos' && d.falta > 0 || d.tipo === 'limpar' && units.some(w => w.den === n + 1 && w.hp > 0);
  if (falta) { u.cd = 20; tell(p, `O baú está selado: ${OBJETIVOS[d.tipo]}`); } return falta;
}
function masmorraPremio(p, u, n, time) {
  const d = G.dens[n];
  for (const w of time) {
    const q = PL.get(w.pl); if (!q) continue;
    conta6(q, 'masmorra'); if (rnd() < .2) novoMapa(q); if (rnd() < .35) cronica(q, 'Gravura na parede');
    if (d.lend) { conta6(q, 'lendaria'); ganhaRel(q, LENDAS[d.lend - 1][3]); q.gold += 600; if (rnd() < .5) ganhaMont(q, 'cervo'); if (rnd() < .15) addItem(q, 'm', CHAVE); }
    else if (d.lvl > 2 && rnd() < .08) ganhaRel(q);
  }
  d.lend = 0;
}
function pisa(p, u) { // armadilhas, alavancas, selos e inscrições
  const i = at(u.x, u.y); if (obj[i] !== OB.DECO) { adDe(p).pe = -1; return; }
  const id = od[i], novo = adDe(p).pe !== i; p.ad.pe = i; if (!novo) return;
  if (u.y >= MY && (id === DC.ESTATUA || id === INSCRICAO)) { const v = listaDe(p, 'vistos'); if (!v.includes(i)) { v.push(i); cronica(p, id === INSCRICAO ? 'Inscrição dos Veladores' : 'A estátua sussurra'); } return; }
  const n = u.y >= UY && u.y < MY ? u.x / SLOT | 0 : -1, d = n >= 0 ? G.dens[n] : null;
  if (id === ARMADILHA) {
    if (temRel(u, 'vento')) return; const dano = maxHp(u) * (usa(u, 'masmorras') ? .06 : .12);
    hurt(u, dano); aplica(u, pick(['sang', 'ven', 'queim']), 3, maxHp(u) * .02); puff(u.x, u.y - .3, '#d81e3c', 10, 1); if (u.hp <= 0) u.porPL = 1; tell(p, 'Armadilha!');
  } else if (id >= ALAVANCA && id < ALAVANCA + 3 && d && d.tipo === 'alavancas') {
    const k = id - ALAVANCA + 1;
    if (d.ordem[d.feito] === k) { d.feito++; od[i] = LIGADA; redraw(X(i), Y(i), 1); tell(p, d.feito === 3 ? 'O baú se destrancou' : `Alavanca ${k}: certo (${d.feito}/3)`); return; }
    d.feito = 0; hurt(u, maxHp(u) * .08); tell(p, `Alavanca ${k}: ordem errada, comece de novo`);
    d.alav.forEach((j, q) => { od[j] = ALAVANCA + q; redraw(X(j), Y(j), 1); });
  } else if (id === SELO && d && d.tipo === 'selos') { obj[i] = 0; d.falta--; redraw(X(i), Y(i), 1); tell(p, d.falta > 0 ? `Selo recolhido, faltam ${d.falta}` : 'Todos os selos: o baú se destrancou'); }
  else if (id === INSCRICAO && d) {
    if (d.tipo === 'alavancas') tell(p, `A inscrição diz: puxe na ordem ${d.ordem.join(', ')}`);
    else if (!d.lido || !d.lido.includes(p.id)) { (d.lido || (d.lido = [])).push(p.id); if (rnd() < .5) cronica(p, 'Inscrição antiga'); else tell(p, `A inscrição diz: ${OBJETIVOS[d.tipo]}`); }
  }
}

// ---- comportamento dos monstros ----
const INSTINTO = { SPIDER: 'embosca', GOBLIN: 'bando', SKEL: 'agressivo', DEMON: 'agressivo', DRAGON: 'agressivo', GOLEM: 'territorial', OGRE: 'territorial', GHOST: 'foge', BLACKWOLF: 'bando', WOLF: 'bando', BAT: 'foge', SLIME: 'agressivo', HARPIA: 'foge', GRIFO: 'territorial' };
const instinto = k => { const n = Object.keys(INSTINTO).find(n => K[n] === k); return n ? INSTINTO[n] : ''; };
function comporta(u, i) {
  if (u.boss || u.wb || u.mal || u.war || u.wave || u.totem || u.ally || (G.t + u.id) % 10) return false;
  const t = instinto(u.k); if (!t) return false;
  const f = u.foe && byId.get(u.foe);
  if (f && f.hp > 0) {
    if ((t === 'bando' || t === 'embosca') && !(u.chamou > G.t)) { // pede reforço
      u.chamou = G.t + 400; const aj = units.filter(w => w !== u && w.k === u.k && w.hp > 0 && !w.foe && !w.ally && dist(w.x, w.y, u.x, u.y) < 9).slice(0, 4);
      for (const w of aj) { w.foe = f.id; w.hunt = 40; } if (aj.length) puff(u.x, u.y - 1, '#ff5a5a', 6, .8);
    }
    if (u.hp < maxHp(u) * .3 && (t === 'foge' || t === 'bando' && !units.some(w => w !== u && w.k === u.k && w.hp > 0 && dist(w.x, w.y, u.x, u.y) < 6))) { // em desvantagem, foge
      u.foe = 0; u.flee = 40; u.fx = Math.max(1, Math.min(W - 2, u.x * 2 - f.x + (u.x - f.x) * 4)); u.fy = Math.max(1, u.y + (u.y - f.y) * 4); return true;
    }
  } else if (t === 'embosca' && !u.den && isTree(obj[i])) u.hidden = G.t + 30;
  return false;
}
// monstros caçados demais ganham alguma resistência (no máximo 20%), e isso passa com os anos
const resistencia = k => Math.min(.2, (((G.adapt || {})[k] || 0) / 60 | 0) * .05);
const corrupcao = u => isMon(u.k) && !u.ally && u.y < SH && ter[at(u.x, u.y)] === TER.DARK ? Math.min(.25, ((G.evil && G.evil.pc) || 0) / 200) : 0;

// ---- combate ----
function fase6Golpe(a, b) {
  let m = 1 + corrupcao(a);
  if (!a.pl) return m;
  if (temRel(a, 'sombras') && a.hidden > G.t) m *= 2;
  const espectro_ = b.k === K.GHOST || b.k === K.CAVFANTASMA;
  if (espectro_ && temRel(a, 'olho')) m *= 1.5;
  if (espectro_ && usa(a, 'espectros')) m *= 1.2;
  if (b.k === K.DRAGON && usa(a, 'dragoes')) m *= 1.2;
  if (b.boss && usa(a, 'lendas')) m *= 1.1;
  return m;
}
function fase6Feriu(a, b, dano) { // depois do golpe
  if (!a.pl || dano <= 0) return;
  if (temRel(a, 'vampira') && a.hp > 0) { a.hp = Math.min(maxHp(a), a.hp + dano * .15); puff(a.x, a.y - .7, '#e8404f', 3, .6); }
  if (temRel(a, 'dragao') && b.hp > 0) aplica(b, 'queim', 3, Math.min(atkOf(a) * .12, maxHp(b) * .02), a);
}
function fase6Def(u, d, src) {
  if (!u.pl) return !u.boss && u.k > 3 ? d * (1 - resistencia(u.k)) : d;
  if (u.mt) d *= 1 - MONTARIAS[u.mt - 1][3] - (usa(u, 'cavaleiro') ? .1 : 0);
  if (usa(u, 'historia') && units.some(w => w.boss && w.hp > 0 && w.foe === u.id)) d *= .9;
  return d;
}
function fase6Morte(a, b) {
  if (b.pl) { const p = PL.get(b.pl); if (p) conta6(p, 'morte'); if (p && p.ad) p.ad.ride = ''; b.mt = 0; return; }
  const p = a.pl && PL.get(a.pl); if (!p) return;
  if (b.k > 3 && !b.ally) { const ad = G.adapt || (G.adapt = {}); ad[b.k] = (ad[b.k] || 0) + 1; }
  if (typeof torreMorte === 'function') torreMorte(p, b);
  if (b.k === K.DRAGON) conta6(p, 'dragao'); if (b.k === K.GHOST || b.k === K.CAVFANTASMA) conta6(p, 'espectro'); if (b.k === K.HEN) conta6(p, 'galinha');
  if (isMon(b.k)) { if (usa(a, 'reinos')) p.gold += 3; if (rnd() < (b.boss ? .3 : .012)) novoMapa(p); if (b.boss && !b.den && rnd() < .12) ganhaRel(p); }
  if (b.k < 4 && isKing(b)) { // baú do rei, dividido com o grupo, e a chave misteriosa
    const time = a.party ? units.filter(w => w.pl && PL.get(w.pl) && w.hp > 0 && w.party === a.party && dist(w.x, w.y, a.x, a.y) < 16) : [a];
    const ouro = 900 / time.length | 0, xp = xpNeed(a.lvl) * .6 / time.length;
    for (const w of time) { const q = PL.get(w.pl); q.gold += ouro; gain(w, Math.round(xp)); tell(q, `Baú do rei: ${ouro} de ouro`); }
    if (!adDe(p).portal && !temMat(p, CHAVE) && addItem(p, 'm', CHAVE)) tell(p, 'O rei deixou uma chave roxa. Parece que só um gorila sabe usar');
  }
}

// ---- pets: raridade, novas espécies e habilidade no nível 5 ----
PET_TIPOS.corvo = ['Corvo coletor', 'BAT', 700, 'Às vezes dobra o que você coleta'];
PET_TIPOS.toupeira = ['Toupeira cartógrafa', 'HARE', 1000, 'Fareja mapas do tesouro'];
const PET_RARO = { lobo: 'comum', gosma: 'comum', aranha: 'comum', corvo: 'incomum', fada: 'incomum', toupeira: 'raro', fadinha: 'raro', dragao: 'lendário' };
const PET_DOM = { lobo: 'o bote atordoa', fada: 'limpa venenos e maldições', gosma: 'também acha minério', aranha: 'aponta armadilhas', corvo: 'traz artefatos', toupeira: 'fareja crônicas', fadinha: 'escudo na hora do perigo', dragao: 'sopro em área' };
function pet6(p, u) { // uma vez por segundo
  const t = p.pet; if (!t || !p.pets || p.pets[t] === undefined) return; const nv = petNv(p, t), forte = nv >= 5, s = G.t / 20 | 0;
  if (t === 'toupeira' && s % Math.max(60, 180 - nv * 10) === 0) novoMapa(p);
  if (forte && t === 'toupeira' && s % 600 === 0) cronica(p, 'Sua toupeira desenterrou um papel');
  if (forte && t === 'corvo' && s % 300 === 0) addItem(p, 'm', ARTEFATO);
  if (forte && t === 'gosma' && s % 45 === 0) addItem(p, 'm', ORE0);
  if (forte && t === 'fada' && u.ef) for (const id of ['ven', 'mald']) delete u.ef[id];
  if (forte && t === 'fadinha' && u.hp < maxHp(u) * .3 && !(G.t < (u.fadaT || 0))) { u.fadaT = G.t + 1200; u.shield = G.t + 60; }
  if (forte && (t === 'lobo' || t === 'dragao') && s % 12 === 0) for (const w of units.filter(w => w.hp > 0 && dist(w.x, w.y, u.x, u.y) < (t === 'lobo' ? 2 : 3.5) && isMon(w.k) && hostile(u, w))) aplica(w, t === 'lobo' ? 'atord' : 'queim', t === 'lobo' ? 1 : 3, maxHp(w) * .02, u);
}
function coleta6(p, u, act) {
  if (p.pet === 'corvo' && (act === 'cortar' || act === 'minerar' || act === 'extrair' || act === 'colher') && rnd() < .1 + petNv(p, 'corvo') * .03) addItem(p, 'm', act === 'cortar' ? COGU : act === 'colher' ? ERVA : ORE0);
}

// ---- portal das divindades (mapa 8, preparado para expansões) ----
function portal(p, u) {
  const a = adDe(p), r = roomOf(u); if (!r || r.k !== 'taverna' || !G.mapas) return tell(p, 'Fale com o taberneiro');
  if (!a.portal) { if (!temMat(p, CHAVE)) return tell(p, 'Você não tem a chave roxa'); gastaMat(p, CHAVE, 1); a.portal = 1; G.shake = 10; say(`O gorila abriu a passagem das divindades para ${p.name}`, '#c04dff'); conta6(p, 'portal'); }
  const v = vils.get(r.v); a.volta = v ? [v.x, v.y] : null; const [x, y] = G.mapas.sai[8];
  exitHouse(p, u); teleport(u, x, y); u.gate = G.t + 40; index(); puff(u.x, u.y - .5, '#c04dff', 30, 2); tell(p, 'Você entrou: Salão das Divindades');
}

// ---- tick e comandos ----
function fase6Tick() {
  if (G.t % (YEAR * 4) === 0 && G.adapt) for (const k in G.adapt) G.adapt[k] >>= 1;
  for (const u of units) {
    if (!u.pl || u.hp <= 0) continue; const p = PL.get(u.pl); if (!p) continue;
    const a = adDe(p), r = a.eq || []; u.rel = r.length ? r : undefined;
    u.mt = a.ride && !roomOf(u) ? montaria(a.ride) + 1 : 0; u.balV = adDe(p).balV | 0;
    pisa(p, u);
    if (temRel(u, 'sombras') && !(u.hit && G.t - u.hit < 60) && !(u.apanhou > G.t)) u.hidden = G.t + 2;
    if (temRel(u, 'guardiao') && u.hp < maxHp(u) * .3 && !(G.t < (u.guardT || 0))) { u.guardT = G.t + 1200; u.shield = G.t + 80; vfx('ring', u.x, u.y, '#ffe98a', { r: 2, t: 30 }); tell(p, 'O Amuleto do Guardião protege você'); }
    if (temRel(u, 'dragao') && u.ef) delete u.ef.queim;
    if (temRel(u, 'olho') && (G.t + u.id) % 20 === 0) for (const w of units) if (w.hidden > G.t && !w.pl && dist(w.x, w.y, u.x, u.y) < 8) w.hidden = 0;
    if ((G.t + u.id) % 20) continue;
    if (u.mt) montTick(p, u); else { a.px = u.x; a.py = u.y; }
    pet6(p, u);
    if (ter[at(u.x, u.y)] <= 2 && u.y < SH && !u.boat && !u.mt) conta6(p, 'nado');
    if (p.alto >= 6 && !temMont(p, 'grifo') && !a.grifo) { a.grifo = 1; tell(p, 'Os grifos agora aceitam sela: procure o Mestre de estábulo'); }
    if (p.pets && p.pets.dragao !== undefined && petNv(p, 'dragao') >= 3) ganhaMont(p, 'dragao');
    if (isKing(u) && !n6(p, 'rei')) conta6(p, 'rei');
    if (!n6(p, 'elfos') && G.rep && G.rep[p.id] && G.rep[p.id][1].c >= 60) conta6(p, 'elfos');
  }
}
function avCmd(p, u, x) {
  const [c, id, vv] = String(x).split(':'), a = adDe(p);
  if (c === 'montar') return montar(p, u, id);
  if (c === 'comprar') {
    const m = MONTARIAS[montaria(id)]; if (!m || !m[4] || temMont(p, id)) return;
    if (id === 'dragao' && !n6(p, 'dragao')) return tell(p, 'Derrote um dragão primeiro ou evolua seu filhote até o nível 3');
    if (id === 'grifo' && !(p.alto >= 6)) return tell(p, 'Antes, cumpra a missão do Reino Alto');
    if (id === 'balao' && !santosPerto(u)) return tell(p, 'Procure Santos Dumont na cidade central');
    if (id !== 'balao' && !servicoPerto(u, 'estabulo')) return tell(p, 'Compre montarias com o Mestre de estábulo');
    if (p.gold < m[4]) return tell(p, `Faltam ${Math.ceil(m[4] - p.gold)} de ouro`); p.gold -= m[4]; if (id === 'balao') a.balV = Math.max(0, Math.min(3, vv | 0)); ganhaMont(p, id); return;
  }
  if (c === 'rel') { if (!listaDe(p, 'rel').includes(id)) return; const e = listaDe(p, 'eq'), k = e.indexOf(id); if (k >= 0) e.splice(k, 1); else { if (e.length >= REL_MAX) e.shift(); e.push(id); } return; }
  if (c === 'forjar') {
    const r = RECEITAS[id]; if (!r || listaDe(p, 'rel').includes(id)) return; if (!servicoPerto(u, 'ferreiro')) return tell(p, 'Procure o Mestre ferreiro');
    if (p.gold < r.ouro || r.m.some(([n, q]) => temMat(p, matId(n)) < q)) return tell(p, 'Faltam materiais ou ouro');
    p.gold -= r.ouro; for (const [n, q] of r.m) gastaMat(p, matId(n), q); ofGanha(p, 'ferreiro', 5); ganhaRel(p, id); return;
  }
  if (c === 'titulo') { if (temFeito(p, id)) { a.tit = a.tit === id ? '' : id; tell(p, a.tit ? `Título: ${FEITOS[id][0]}` : 'Sem título'); } return; }
  if (c === 'cavar') { if (!escavar(p, u)) tell(p, 'Não há nada marcado aqui'); return; }
  if (c === 'artefatos') { if (!mageNear(u)) return tell(p, 'Leve os artefatos a um mago'); return venderArtefatos(p, u); }
  if (c === 'mapa') { if (p.gold < 250) return tell(p, 'Um mapa custa 250 de ouro'); if (a.mapa !== undefined) return tell(p, 'Você já tem um mapa'); if (novoMapa(p)) p.gold -= 250; return; }
  if (c === 'portal') return portal(p, u);
}

// desenhos das peças de masmorra (ids 26 a 32, depois dos enfeites e das pontes de mapas.js)
function fase6Sprites() {
  const esp = spr(['.a..a..a.', '.a..a..a.', 'aaa.a.aaa', 'bbbbbbbbb'], { a: '#c9cedb', b: '#4a4258' });
  const alav = n => spr(['..r.....', '...a....', '....a...', '.bbbbbb.', '.b' + 'y.'.repeat(n).padEnd(6, 'b').slice(0, 4) + 'bb.', '.bbbbbb.'], { r: '#e8404f', a: '#8a5a30', b: '#6f6a85', y: '#ffd23f' });
  const lig = spr(['.....g..', '....a...', '...a....', '.bbbbbb.', '.bggggb.', '.bbbbbb.'], { g: '#5dff8a', a: '#8a5a30', b: '#6f6a85' });
  const selo = spr(['..vv..', '.vwwv.', 'vwvvwv', '.vwwv.', '..vv..'], { v: '#a95fe0', w: '#f0d8ff' });
  const insc = spr(['.aaaaaa.', 'aayyyyaa', 'aaaaaaaa', 'aayyayaa', 'aaaaaaaa', 'bbbbbbbb'], { a: '#9aa0b2', y: '#ffe98a', b: '#5b5f74' });
  return [esp, alav(1), alav(2), alav(3), lig, selo, insc];
}
// Santos Dumont (lógica): fica no motor, para o servidor também vender balões (fase6ui.js não vai ao servidor)
function santosPos(v) {
  if (v._santos !== undefined && free(v._santos)) return v._santos;
  for (let r = 4; r < 12; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) {
    const x = (v.x | 0) + a, y = (v.y | 0) + b;
    if (inside(x, y) && free(at(x, y)) && at(x, y) !== v._ajud) return v._santos = at(x, y);
  }
  return -1;
}
const santosNoMapa = () => typeof vils === 'undefined' || typeof ehCentral !== 'function' ? [] : [...vils.values()].filter(v => cidade(v) && ehCentral(v)).flatMap(v => { const i = santosPos(v); return i < 0 ? [] : [{ fixo: 'santos', x: X(i) + .5, y: Y(i) + .8 }]; });
function santosPerto(u) { return santosNoMapa().some(a => Math.hypot(a.x - u.x, a.y - u.y) < GENERAL_R); }
