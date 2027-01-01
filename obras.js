// Vila do jogador: fundar (com nome) e construir aos poucos. Números aqui.
const VILA_PRECO = 1000, VILA_LONGE = 16, OBRA_R = 14, OBRA_MAX = 3;
// mad/ped = material do estoque da vila; trab = trabalho até ficar pronta (herói +25, morador +10)
const OBRAS = {
  casa: { n: 'Casa', mad: 5, ped: 0, trab: 100 },
  poco: { n: 'Poço', mad: 2, ped: 6, trab: 100, o: () => OB.WELL },
  roca: { n: 'Roça', mad: 10, ped: 0, trab: 125, o: () => OB.BARN },
  ferraria: { n: 'Ferraria', mad: 12, ped: 10, trab: 150, o: () => OB.SMITHY },
  hospital: { n: 'Hospital', mad: 15, ped: 12, trab: 200, o: () => OB.HOSPITAL },
  torre: { n: 'Torre do mago', mad: 10, ped: 20, trab: 200, o: () => OB.HOSPITAL, torre: 1 },
  muralha: { n: 'Muralha', mad: 10, ped: 20, trab: 400 }, // material vezes o nível
  mina: { n: 'Mina', mad: 30, ped: 10, trab: 200, campo: 'mina' }, // sem tipo de tile sobrando: fica em v.mina
  celeiro: { n: 'Celeiro (evolui a roça)', mad: 25, ped: 10, trab: 200, campo: 'celeiro' }
};
// funções que o dono pede aos moradores: nome, ofício (life.js JOBS), preço em ouro
const FUNCOES = [['Fazendeiro', 'campones', 0], ['Lenhador', 'lenhador', 0], ['Caçador', 'cacador', 0], ['Minerador', 'mineiro', 0], ['Guerreiro', 'soldado', 60], ['Mago', 'mago', 150]];
const moradoresVila = v => units.filter(u => u.v === v.id && u.k < 4 && u.age >= ADULT && !u.pl && !u.hero && !u.av && !u.ex && u.hp > 0);
// quantos em cada função e quantos livres (o convidado não sabe quem mora onde)
function contaFuncoes(v) { const m = moradoresVila(v); v.func = FUNCOES.map(f => m.filter(u => u.job === f[1]).length); v.func.push(m.filter(u => !FUNCOES.some(f => f[1] === u.job)).length); }
function pedeFuncao(p, x) {
  const v = minhaVila(p.id, p.key), f = FUNCOES[x >> 1], tira = x & 1; if (!v || !f) return;
  const m = moradoresVila(v), w = tira ? m.find(u => u.job === f[1]) : m.find(u => !FUNCOES.some(g => g[1] === u.job));
  if (!w) return tell(p, tira ? 'Ninguém nessa função' : 'Não há morador livre');
  if (!tira && p.gold < f[2]) return tell(p, `Faltam ${Math.ceil(f[2] - p.gold)} de ouro`);
  if (!tira) p.gold -= f[2]; w.job = tira ? '' : f[1]; w.act = ''; w.path = null; w.carry = 0; w.foe = 0; contaFuncoes(v);
  tell(p, tira ? `${w.n} está livre` : `${w.n} agora é ${f[0].toLowerCase()}`);
}
// viajantes chegam quando há casa e comida
function chegaMorador(v) {
  if (G.t < (v.chega || (v.chega = G.t + DAY / 2))) return; v.chega = G.t + DAY / 2;
  if (v.pop >= v.cap + 2 || v.food < v.pop || (v.hum ?? 60) < 40) return;
  const i = find(at(v.x, v.y), v.r % 4, j => dist(X(j), Y(j), v.x, v.y) >= 6, 600), j = i ? i[i.length - 1] : at(v.x, v.y);
  const w = spawn(v.r % 4, X(j), Y(j), { v: v.id }); v.pop++; contaFuncoes(v); const p = PL.get(v.dono); if (p) tell(p, `${w.n} veio morar em ${v.n}`);
}
// ---- etapa 5: renda por dia de jogo e ataques a cada 3 dias ----
const bonusAmigos = v => [0, 1, 2, 3].filter(r => r !== v.r && repDe(v.dono, r).c >= 30).length;
const temInimigo = v => [0, 1, 2, 3].some(r => r !== v.r && repDe(v.dono, r).c <= -30);
const rendaDia = v => { const c = v.func || [0, 0, 0, 0, 0, 0]; return Math.round((10 * (c[0] + c[1] + c[2]) + 25 * c[3] - 10 * c[4] - 25 * c[5]) * [.7, 1, 1.3][v.taxa ?? 1] + 20 * bonusAmigos(v)); };
function rendaTick(v) {
  if (G.t < (v.dia || (v.dia = G.t + DAY))) return; v.dia = G.t + DAY;
  const n = rendaDia(v), p = PL.get(v.dono); v.cofre = Math.max(0, Math.min(5000, (v.cofre || 0) + n)); if (p && n) tell(p, `${v.n}: ${n > 0 ? '+' : ''}${n} de ouro no cofre`);
}
function ataqueTick(v) {
  const p = PL.get(v.dono), A = v.ataque;
  if (A) {
    if (G.inv && G.inv.v === v.id) return; delete v.ataque;
    if (G.t >= A.fim && !(muroDe(v) && muroVida(v) > 0) || moradoresVila(v).length < A.pop * .7) { // com a muralha de pé, o cerco que acaba conta como defesa
      const perda = Math.floor((v.cofre || 0) * .3); v.cofre = (v.cofre || 0) - perda; let n = 0;
      for (let k = 0; k < 200 && n < 2; k++) { const x = (v.x | 0) + (rnd() * 17 | 0) - 8, y = (v.y | 0) + (rnd() * 17 | 0) - 8; if (inside(x, y) && obj[at(x, y)] === OB.HOUSE && own[at(x, y)] === v.id) { fire[at(x, y)] = 60; burning.add(at(x, y)); n++; } }
      if (p) tell(p, `${v.n} perdeu a defesa: ${perda} de ouro saqueado`);
    } else { v.defesas = (v.defesas || 0) + 1; if (p) tell(p, `${v.n} se defendeu`); }
    return;
  }
  if (!p || G.t < (v.prox || (v.prox = G.t + DAY * 3))) return;
  const n = Math.min(14, 3 + Math.floor((v.cofre || 0) / 200) + Math.floor(v.pop / 8) + (temInimigo(v) ? 3 : 0));
  if (!invade(v, n, 'guerra')) return; // outra invasão em andamento: tenta depois
  v.prox = G.t + DAY * 3; v.ataque = { fim: G.inv.t, pop: moradoresVila(v).length }; tell(p, `Ataque a ${v.n}! Defenda a sua vila`);
}
// ---- etapa 6: os guerreiros saqueiam outros povos e voltam com o que conseguirem ----
const tropaSaque = v => moradoresVila(v).filter(u => u.job === 'soldado' || u.job === 'mago').sort((a, b) => (b.job === 'soldado') - (a.job === 'soldado')).slice(0, 10);
const chanceSaque = (tropa, alvo) => { const a = tropa.reduce((s, u) => s + (u.job === 'mago' ? 3 : 2), 0), d = forcaVila(alvo) * .6; return Math.max(.1, Math.min(.9, a / (a + d || 1))); };
const alvoOk = (v, w) => !!w && !w.minha && w.dono !== v.dono && w.r !== v.r && (w.r < 4 || w.r === FREE);
const alvosSaque = v => { // os 6 mais próximos, sempre com o Reino Central
  const l = [...vils.values()].filter(w => alvoOk(v, w)).sort((a, b) => dist(v.x, v.y, a.x, a.y) - dist(v.x, v.y, b.x, b.y)), r = l.slice(0, 6), c = G.central && vils.get(G.central.v);
  if (c && alvoOk(v, c) && !r.includes(c)) r.push(c); return r;
};
// ---- guerra de conquista: vencendo, o jogador anexa ou destrói a vila ----
const tropaGuerra = (v, pid) => [...tropaSaque(v), ...tropaDe(pid).filter(u => !ehReal(u))];
const ehCapital = w => ehCentral(w) || cidade(w); // Reino Central e sede de cada povo: muito mais difíceis
const minGuerra = w => ehCapital(w) ? 20 : 5;
const chanceGuerra = (tropa, w) => { const cap = ehCapital(w), a = tropa.reduce((s, u) => s + (u.job === 'mago' ? 3 : 2), 0); return Math.max(.05, Math.min(cap ? .6 : .85, a / (a + forcaVila(w) * (cap ? 3 : 1) || 1))); };
function saquear(p, id, guerra) {
  const v = minhaVila(p.id, p.key), w = vils.get(id); if (!v || !alvoOk(v, w)) return;
  if (v.saque) return tell(p, 'A tropa ainda não voltou');
  if (v.vitoria) return tell(p, `Escolha antes o destino de ${v.vitoria[1]}`);
  const tropa = guerra ? tropaGuerra(v, p.id) : tropaSaque(v), min = guerra ? minGuerra(w) : 3; if (tropa.length < min) return tell(p, `Precisa de ${min} guerreiros ou magos`);
  if (tropaSaque(v).length >= moradoresVila(v).length) return tell(p, 'Alguém precisa ficar na vila');
  const fora = new Set(tropa.map(u => u.id)), chance = (guerra ? chanceGuerra : chanceSaque)(tropa, w); units = units.filter(u => !fora.has(u.id)); index();
  for (const u of tropa) Object.assign(u, { path: null, act: '', foe: 0, w: 0 });
  v.saque = { t: G.t + (guerra ? 3600 : 2400), alvo: id, chance, tropa, guerra: guerra ? 1 : 0 }; v.saqueT = v.saque.t; v.saqueN = tropa.length; v.pop -= tropa.filter(u => u.v === v.id).length;
  if (w.r < 4) { setWar(v.r, w.r, true); reputa(p.id, w.r, guerra ? -30 : -15); }
  contaFuncoes(v); say(`A tropa de ${v.n} marcha ${guerra ? 'para a guerra contra' : 'contra'} ${w.n}`, POVO(v.r).col);
}
function saqueTick(v) {
  const S_ = v.saque; if (!S_ || G.t < S_.t) return; delete v.saque; v.saqueT = v.saqueN = 0;
  const w = vils.get(S_.alvo), venceu = !!w && rnd() < S_.chance, perda = !w ? 0 : venceu ? .1 + rnd() * .2 : .4 + rnd() * .2;
  const vivos = S_.tropa.slice(Math.round(S_.tropa.length * perda));
  for (const u of vivos) { u.x = v.x + .5; u.y = v.y + .5; units.push(u); } v.pop += vivos.filter(u => u.v === v.id).length; index(); contaFuncoes(v);
  let txt = `A tropa voltou a ${v.n}: perdeu o combate e ${S_.tropa.length - vivos.length} não voltaram`;
  if (venceu) {
    for (const k of ['wood', 'stone', 'food']) { const n = Math.floor(Math.max(0, w[k]) * .3); w[k] -= n; v[k] += n; }
    const ouro = Math.min(300, Math.floor(Math.max(0, w.gold) * .3) + w.pop * 6); w.gold = Math.max(0, w.gold - ouro); v.cofre = Math.min(5000, (v.cofre || 0) + ouro);
    v.prox = Math.min(v.prox || 1e12, G.t + DAY); // o saque traz revide
    txt = `A tropa voltou a ${v.n} com ${ouro} de ouro e mantimentos de ${w.n}`;
    if (S_.guerra) { w.mhp = 0; v.vitoria = [w.id, w.n]; txt = `Vitória! ${w.n} caiu. Escolha no menu Construir: anexar ou destruir (+${ouro} de ouro)`; }
  }
  const p = PL.get(v.dono); if (p) tell(p, txt); say(txt, POVO(v.r).col);
}
function decidirVitoria(p, x) { // 1 anexa, 2 destrói
  const v = minhaVila(p.id, p.key); if (!v || !v.vitoria || x !== 1 && x !== 2) return;
  const w = vils.get(v.vitoria[0]); delete v.vitoria; if (!alvoOk(v, w)) return tell(p, 'Essa vila já não existe mais');
  const central = !!G.central && G.central.v === w.id;
  for (let r = 0; r < 4; r++) { const q = G.realms[r]; if (q.sede === w.id) q.sede = -1; if (q.cap === w.id) q.cap = ([...vils.values()].find(o => o !== w && o.r === r) || { id: 0 }).id; } // capital tomada: outra assume sem as estruturas exclusivas
  if (G.inv && G.inv.v === w.id) G.inv = null;
  const povo = units.filter(u => u.v === w.id && !u.pl && !u.av);
  for (const u of povo) { u.v = 0; u.home = 0; u.path = null; }
  delete w.volta; w.rei = 0; delete w.mhp;
  if (x === 1) {
    const r = v.r; w.r = r; w.dono = p.id; w.hum = 40; w.food = Math.max(w.food, 20); w.muro = Math.min(w.muro || 0, 1);
    for (let n = Math.max(3, Math.min(8, povo.length)); n > 0; n--) { const u = spawn(r, w.x | 0, w.y | 0, { v: w.id, age: ADULT + 3, st: rollStats(r), trait: pick(Object.keys(TRAITS)) }); if (u) byId.set(u.id, u); }
    disc(w.x | 0, w.y | 0, 12, j => { if (own[j] === w.id && obj[j] === OB.HOUSE) od[j] = (od[j] & ~7) | r; }); redraw(w.x | 0, w.y | 0, 13);
    event(`${v.n} anexou ${w.n}`, POVO(r).col); tell(p, `${w.n} agora é sua. Toque nela para administrar`);
  } else {
    vils.delete(w.id);
    for (let i = 0; i < N; i++) if (own[i] === w.id) { own[i] = 0; if (obj[i] === OB.HOUSE || obj[i] === OB.CAMP || isBuilding(obj[i])) { obj[i] = OB.RUIN; redraw(X(i), Y(i), 1); } }
    if (central) { const n = [...vils.values()].filter(o => !o.r && !o.minha).sort((a, b) => b.pop - a.pop)[0]; if (n) G.central.v = n.id; }
    marca(w.x, w.y, `Ruínas de ${w.n}`, 20); event(`${v.n} destruiu ${w.n}`, '#ff6f91'); tell(p, `${w.n} virou ruína`);
  }
  terrDirty = true; index(); contaFuncoes(v);
}
function recolheCofre(p, u) {
  const v = minhaVila(p.id, p.key); if (!v) return; if (dist(u.x, u.y, v.x, v.y) > OBRA_R + 4) return tell(p, 'Fique perto da sua vila');
  const n = Math.floor(v.cofre || 0); if (!n) return tell(p, 'O cofre está vazio');
  const quem = socios(v).map(id => PL.get(id)).filter(Boolean), dividir = quem.length > 1 && n >= quem.length;
  if (!dividir) { v.cofre -= n; p.gold += n; return tell(p, `Você recolheu ${n} de ouro`); }
  const parte = Math.floor(n / quem.length); v.cofre -= parte * quem.length;
  for (const q of quem) { q.gold += parte; if (q !== p) tell(q, `${v.n}: você recebeu ${parte} de ouro do cofre (grupo)`); }
  tell(p, `Você recolheu ${parte} de ouro (dividido com o grupo)`);
}
// ---- vila em grupo: quem está no mesmo grupo (party) que o dono divide a vila e o cofre ----
const socios = v => { const d = PL.get(v.dono); return d && d.party ? [...PL.values()].filter(q => q.party === d.party).map(q => q.id) : [v.dono]; };
const souSocio = (v, pid) => { if (v.dono === pid) return true; const d = PL.get(v.dono), q = PL.get(pid); return !!(d && q && d.party && q.party === d.party); };
// ---- etapa 7: níveis da vila ----
const NIVEIS = [['Acampamento', 0, 0], ['Povoado', 6, 0], ['Vila', 12, 1], ['Cidade', 20, 3]]; // nome, moradores, ataques defendidos
const NIVEL_OBRA = { ferraria: 1, hospital: 1, torre: 2 };
function nivelTick(v) {
  const n = NIVEIS.reduce((m, [, pop, def], k) => v.pop >= pop && (v.defesas || 0) >= def ? k : m, 0);
  if (n <= (v.nivel || 0)) return; v.nivel = n; const p = PL.get(v.dono); if (p) tell(p, `${v.n} agora é ${NIVEIS[n][0].toLowerCase()}`); say(`${v.n} cresceu: ${NIVEIS[n][0]}`, POVO(v.r).col);
}
// a obra da vila do jogador anda sozinha: os moradores erguem a primeira obra a cada ciclo (sem precisar ir até ela)
function obraSozinha(v) {
  const o = v.obras && v.obras[0]; if (!o) return;
  o.w += 10 + 4 * Math.min(6, moradoresVila(v).length);
  if (o.w >= OBRAS[o.k].trab) { v.obras.splice(0, 1); concluiObra(v, o); }
}
// a vila cresce sozinha: o jogador não escolhe nada; uma obra por vez, na ordem AUTO, quando há material e espaço
const AUTO = ['casa', 'poco', 'roca', 'casa', 'ferraria', 'muralha', 'casa', 'hospital', 'mina', 'torre', 'celeiro', 'casa'];
function vilaSozinha(v) {
  if (v.obras.length) return;
  for (let n = 0; n < AUTO.length; n++) {
    const k = AUTO[((v.ia || 0) + n) % AUTO.length], [mad, ped] = obraCusto(v, k);
    const e = obraErro(v, { x: v.x, y: v.y }, k); if (e && e !== 'Ache um espaço livre') continue; // sem material, nível ou já tem: tenta a próxima
    const pos = find(at(v.x, v.y), v.r % 4, j => !obraErro(v, { x: X(j), y: Y(j) }, k), 600);
    if (!pos) continue;
    const i = pos[pos.length - 1]; v.wood -= mad; v.stone -= ped;
    obj[i] = 0; own[i] = v.id; v.obras.push({ i, k, w: 0, mad, ped }); terrDirty = true;
    v.ia = ((v.ia || 0) + n + 1) % AUTO.length; const p = PL.get(v.dono); if (p) tell(p, `${v.n} começou a erguer: ${OBRAS[k].n}`);
    return;
  }
}
function vilaTick(v) {
  if ((G.t + v.id * 7) % 40) return;
  if (v.minha) { vilaSozinha(v); obraSozinha(v); }
  contaFuncoes(v); chegaMorador(v); saqueTick(v); rendaTick(v); ataqueTick(v); nivelTick(v);
  v.alvos = alvosSaque(v).map(w => [w.id, w.n, Math.round(chanceSaque(tropaSaque(v), w) * 100), Math.round(chanceGuerra(tropaGuerra(v, v.dono), w) * 100), minGuerra(w)]); v.renda = rendaDia(v);
}
const minhaVila = (pid, key) => { let sociedade = null; for (const v of vils.values()) { if (!v.minha) continue; if (v.dono === pid || key && v.minha === key) return v; if (!sociedade && souSocio(v, pid)) sociedade = v; } return sociedade; };
const obraCusto = (v, k) => { const t = OBRAS[k], n = k === 'muralha' ? (v.muro || 0) + 1 : 1; return [t.mad * n, t.ped * n]; };
function fundarErro(u, ouro) {
  const i = at(u.x, u.y);
  if (u.y >= SH) return 'Só dá para fundar na superfície';
  if (vilNear(u.x, u.y, VILA_LONGE)) return 'Afaste-se mais das outras vilas';
  if (!buildable(i) || own[i]) return 'Este chão não serve';
  if (ouro < VILA_PRECO) return `Faltam ${Math.ceil(VILA_PRECO - ouro)} de ouro`;
  return '';
}
function fundarVila(p, u, nome) {
  if (minhaVila(p.id, p.key)) return tell(p, 'Você já tem uma vila');
  const erro = fundarErro(u, p.gold); if (erro) return tell(p, erro);
  const v = found(u); p.gold -= VILA_PRECO;
  nome = String(nome || '').replace(/[<>]/g, '').trim().slice(0, 24); if (nome) v.n = nome;
  Object.assign(v, { minha: p.key || p.id, dono: p.id, hum: 60, obras: [], wood: 20, stone: 10, food: 30, muro: 1 }); // já nasce com muralha nível 1 (fraca), evolui com Erguer
  for (let n = 0; n < 3; n++) spawn(u.k, u.x | 0, u.y | 0, { v: v.id });
  v.pop = 4; contaFuncoes(v); index(); say(`${p.name || u.n} fundou ${v.n}`, POVO(v.r).col); tell(p, `${v.n} foi fundada. Toque em Construir para erguer as obras`);
}
function obraErro(v, u, k) {
  const t = OBRAS[k], [mad, ped] = obraCusto(v, k), i = at(u.x, u.y);
  if (v.obras.length >= OBRA_MAX) return `Termine uma das ${OBRA_MAX} obras antes`;
  if (k === 'muralha' && (v.muro || 0) >= 3) return 'Muralha no máximo';
  if (k !== 'casa' && v.obras.some(o => o.k === k)) return 'Já está em obra';
  if (t.o && findAll(v, t.o(), t.torre) >= 0 || t.campo && v[t.campo]) return 'A vila já tem';
  const precisa = k === 'muralha' ? v.muro || 0 : NIVEL_OBRA[k] || 0; if ((v.nivel || 0) < precisa) return `Libera quando for ${NIVEIS[precisa][0].toLowerCase()}`;
  if (k === 'celeiro' && findAll(v, OB.BARN) < 0) return 'Faça uma roça antes';
  if (v.wood < mad || v.stone < ped) return 'Falta material';
  if (u.y >= SH || dist(u.x, u.y, v.x, v.y) > OBRA_R) return 'Fique perto da sua vila';
  if (!buildable(i) || own[i] && own[i] !== v.id || k !== 'muralha' && k !== 'celeiro' && !roomy(i) || v.obras.some(o => Math.abs(X(o.i) - X(i)) < 3 && Math.abs(Y(o.i) - Y(i)) < 2)) return 'Ache um espaço livre';
  return '';
}
function novaObra(p, u, k) {
  const v = minhaVila(p.id, p.key); if (!v || !OBRAS[k]) return;
  const erro = obraErro(v, u, k); if (erro) return tell(p, erro);
  const [mad, ped] = obraCusto(v, k), i = at(u.x, u.y); v.wood -= mad; v.stone -= ped;
  obj[i] = 0; own[i] = v.id; v.obras.push({ i, k, w: 0, mad, ped }); terrDirty = true; tell(p, `Obra marcada: ${OBRAS[k].n}. Toque em Agir ao lado dela`);
}
function cancelaObra(p, i) {
  const v = minhaVila(p.id, p.key), n = v ? v.obras.findIndex(o => o.i === i) : -1; if (n < 0) return;
  const [o] = v.obras.splice(n, 1); v.wood += o.mad; v.stone += o.ped; tell(p, 'Obra cancelada, material devolvido');
}
// obra da própria vila ao alcance do herói
function obraPerto(u) {
  if (!u.pl) return null;
  for (const v of vils.values()) if (v.minha && souSocio(v, u.pl)) return (v.obras || []).find(o => Math.hypot(X(o.i) + .5 - u.x, Y(o.i) + .5 - u.y) <= 1.8) || null;
  return null;
}
// chamado quando alguém termina um turno de trabalho em cima da obra
function avancaObra(u, i) {
  for (const v of vils.values()) {
    const n = v.obras ? v.obras.findIndex(o => o.i === i) : -1; if (n < 0) continue;
    const o = v.obras[n]; o.w += u.pl ? 25 : 15; puff(X(i) + .5, Y(i), '#d9b77a', 5, .8);
    if (o.w >= OBRAS[o.k].trab) { v.obras.splice(n, 1); concluiObra(v, o); if (u.pl) gain(u, 12); }
    return;
  }
}
function concluiObra(v, o) {
  const t = OBRAS[o.k], i = o.i, p = PL.get(v.dono);
  if (o.k === 'muralha') { v.muro = (v.muro || 0) + 1; delete v.mhp; }
  else if (o.k === 'celeiro') { const b = findAll(v, OB.BARN); if (b >= 0) { v.celeiro = 1; fields(v, b, 10); } }
  else if (t.campo) v[t.campo] = i;
  else if (o.k === 'casa') { obj[i] = OB.HOUSE; od[i] = v.r % 4; v.houses++; v.cap += 4; if (p) (G.myHouses || (G.myHouses = {}))[i] = p.id; claim(v, i, 5); if (p) { const u = byId.get(p.uid); if (u) quest(u, 'casa'); } }
  else { obj[i] = t.o(); od[i] = v.r % 4 + (t.torre ? 4 : 0); claim(v, i, 3); own[i] = v.id; if (o.k === 'roca') fields(v, i, 10); }
  terrDirty = true; if (p) tell(p, `${t.n} pronta em ${v.n}`);
}
// morador vai ajudar na primeira obra
const ajudaObra = (u, v, i) => !!v.obras.length && go(u, find(i, u.k, j => j === v.obras[0].i, 3000), 'erguer', 30);
// quem tem vila e corta ou minera por perto manda direto para o estoque
function paraMinhaVila(u, campo, n) {
  if (!u.pl) return false;
  for (const v of vils.values()) if (v.minha && souSocio(v, u.pl) && dist(u.x, u.y, v.x, v.y) <= 30) { v[campo] += n; u.carry = 0; u.cn = 0; puff(u.x, u.y - .7, '#8fd14f', 3); return true; }
  return false;
}
function vilaCmd(p, u, c, x) {
  if (c === 'fundar') return fundarVila(p, u, x);
  if (c === 'obra') return novaObra(p, u, Object.keys(OBRAS)[x]);
  if (c === 'desobra') return cancelaObra(p, x);
  if (c === 'funcao') return pedeFuncao(p, x);
  if (c === 'saque') return saquear(p, x);
  if (c === 'guerra') return saquear(p, x, true);
  if (c === 'vitoria') return decidirVitoria(p, x);
  if (c === 'cofre') return recolheCofre(p, u);
}

// ---- tela ----
// roça: cerca e espantalho; com o celeiro evoluído, um galpão grande com silo
function drawRocaExtra(x, y, v) {
  const px = x * T, py = y * T + 8;
  cx.fillStyle = '#8a5a34'; for (let k = -2; k <= 3; k++) cx.fillRect(px + k * 8, py + 6, 1, 4); cx.fillRect(px - 16, py + 7, 41, 1); // cerca
  const ex = px - 14, b = (frame >> 5) % 2; // espantalho
  cx.fillStyle = '#6b4226'; cx.fillRect(ex + 3, py - 8, 1, 8); cx.fillRect(ex, py - 7 + b, 7, 1);
  cx.fillStyle = '#c0453b'; cx.fillRect(ex + 2, py - 7, 3, 4); cx.fillStyle = '#e9d18b'; cx.fillRect(ex + 2, py - 10, 3, 3);
  cx.fillStyle = '#c9a15a'; cx.fillRect(ex + 1, py - 11, 5, 1); cx.fillRect(ex + 2, py - 13, 3, 2);
  cx.fillStyle = '#1b1024'; cx.fillRect(ex + 2, py - 9, 1, 1); cx.fillRect(ex + 4, py - 9, 1, 1);
  if (!v || !v.celeiro) return;
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px - 8, py - 2, 30, 4);
  cx.fillStyle = '#a5372f'; cx.fillRect(px - 7, py - 13, 18, 13); cx.fillStyle = '#6b2a2a'; for (let k = 0; k < 5; k++) cx.fillRect(px - 9 + k * 2, py - 14 - k * 2, 22 - k * 4, 2); // parede e telhado
  cx.fillStyle = '#f2e3c2'; cx.fillRect(px - 2, py - 8, 8, 8); cx.fillStyle = '#6b4226'; cx.fillRect(px - 1, py - 7, 6, 7); cx.fillStyle = '#f2e3c2'; cx.fillRect(px + 1, py - 7, 1, 7); cx.fillRect(px - 1, py - 4, 6, 1);
  cx.fillStyle = '#b9b6c6'; cx.fillRect(px + 13, py - 18, 7, 18); cx.fillStyle = '#7d7a8c'; cx.fillRect(px + 14, py - 20, 5, 2); cx.fillRect(px + 13, py - 12, 7, 1); cx.fillRect(px + 13, py - 6, 7, 1); // silo
}
function drawObras(y, x0, x1) {
  for (const v of vils.values()) if (v.minha && (v.y | 0) === y && v.x >= x0 && v.x <= x1) { // bandeira do povo
    const px = (v.x | 0) * T + 9, py = y * T + 8, o = (frame >> 4) % 2;
    cx.fillStyle = '#6b4226'; cx.fillRect(px, py - 22, 1, 22); cx.fillStyle = RACES[v.r % 4].col; cx.fillRect(px + 1, py - 22 + o, 9, 6); cx.fillStyle = '#1b1024'; cx.fillRect(px + 4, py - 20 + o, 3, 2);
  }
  for (let x = x0; x <= x1; x++) if (obj[y * W + x] === OB.BARN) drawRocaExtra(x, y, vils.get(own[y * W + x]));
  for (const v of vils.values()) if (v.mina && Y(v.mina) === y && X(v.mina) >= x0 && X(v.mina) <= x1) { // entrada da mina
    const px = X(v.mina) * T - 3, py = y * T + 8;
    cx.fillStyle = '#6d6a78'; cx.fillRect(px, py - 9, 14, 9); cx.fillRect(px + 2, py - 12, 10, 3);
    cx.fillStyle = '#1b1024'; cx.fillRect(px + 4, py - 8, 6, 8);
    cx.fillStyle = '#8a5a34'; cx.fillRect(px + 3, py - 9, 1, 9); cx.fillRect(px + 10, py - 9, 1, 9); cx.fillRect(px + 3, py - 9, 8, 1);
    cx.fillStyle = '#ffd23f'; cx.fillRect(px + 1, py - 3, 2, 2);
  }
  for (const v of vils.values()) for (const o of v.obras || []) {
    const x = X(o.i); if (Y(o.i) !== y || x < x0 || x > x1) continue;
    const px = x * T - 3, py = y * T + 8, f = Math.min(1, o.w / OBRAS[o.k].trab), h = 3 + Math.round(f * 7);
    cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(px, py - 1, 15, 2);
    cx.fillStyle = '#9a9aa8'; cx.fillRect(px + 1, py - 3, 12, 3); // alicerce
    cx.fillStyle = '#c9925a'; cx.fillRect(px + 2, py - 3 - h, 10, h); // parede subindo
    cx.fillStyle = '#6b4226'; cx.fillRect(px, py - 14, 2, 14); cx.fillRect(px + 12, py - 14, 2, 14); cx.fillRect(px, py - 12, 14, 1); // andaime
    cx.fillStyle = '#1b1024'; cx.fillRect(px + 1, py - 18, 12, 3); cx.fillStyle = '#ffd23f'; cx.fillRect(px + 2, py - 17, Math.round(10 * f), 1);
  }
}
// barraca do acampamento: o visual muda com a raça (0 humanos, 1 elfos, 2 anões, 3 orcs); à noite a fogueira acende
function tendaTri(x, y, topo, hw, principal, lado) {
  cx.fillStyle = principal; cx.beginPath(); cx.moveTo(x, topo); cx.lineTo(x - hw, y); cx.lineTo(x, y); cx.fill();
  cx.fillStyle = lado; cx.beginPath(); cx.moveTo(x, topo); cx.lineTo(x, y); cx.lineTo(x + hw, y); cx.fill();
  cx.fillStyle = '#2a1a12'; cx.beginPath(); cx.moveTo(x, y - 6); cx.lineTo(x - 3, y); cx.lineTo(x + 3, y); cx.fill();
}
// perto da barraca do próprio jogador, a vida volta devagar (sem cura total de uma vez)
function curaBarraca(u) {
  if (u.hp <= 0 || u.hp >= maxHp(u)) return;
  const p = PL.get(u.pl), dono = p && (p.key || p.id), c = (G.camps || []).find(w => w.dono === dono);
  if (c && dist(u.x, u.y, c.x, c.y) <= 2.5) u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .0006);
}
function drawBarraca(c, x, y) {
  const k = c.k | 0, fr = frame, cor = RACES[k] ? RACES[k].col : '#3d7fd6';
  cx.save();
  cx.fillStyle = 'rgba(0,0,0,.25)'; cx.fillRect(x - 12, y + 1, 26, 2);
  // fogueira: lenha sempre; à noite, brilho e chamas que tremem
  const fx = x + 13, fy = y;
  cx.fillStyle = '#5a3a1e'; cx.fillRect(fx - 4, fy - 2, 8, 2); cx.fillRect(fx - 3, fy - 4, 7, 2);
  if (nightness() > .3) {
    cx.globalAlpha = .2 + .06 * Math.sin(fr / 3); cx.fillStyle = '#ffb347'; cx.beginPath(); cx.arc(fx, fy - 4, 14, 0, 6.29); cx.fill(); cx.globalAlpha = 1;
    const h = 4 + (fr >> 2) % 3;
    cx.fillStyle = '#ff7a1a'; cx.fillRect(fx - 3, fy - 4 - h, 6, h);
    cx.fillStyle = '#ffd34d'; cx.fillRect(fx - 1, fy - 2 - h, 2, h - 1);
  } else { cx.fillStyle = '#9a9aa6'; cx.fillRect(fx - 1, fy - 9 - (fr >> 3) % 3, 2, 2); }
  if (k === 1) { // elfos: alta, pontuda, com folhagem e flâmula
    tendaTri(x, y, y - 22, 7, '#3f8f5e', '#2c6a44');
    cx.fillStyle = '#2fb586'; cx.fillRect(x - 3, y - 12, 2, 2); cx.fillRect(x + 2, y - 8, 2, 2); cx.fillRect(x - 1, y - 4, 2, 2);
    cx.fillStyle = cor; cx.fillRect(x, y - 22, 4, 2);
  } else if (k === 2) { // anões: cúpula de pedra com base reforçada
    cx.fillStyle = '#7a5a8c'; cx.beginPath(); cx.arc(x, y, 10, Math.PI, 0); cx.fill();
    cx.fillStyle = '#2a1a30'; cx.fillRect(x - 3, y - 5, 6, 5);
    cx.fillStyle = '#8a8a9a'; cx.fillRect(x - 11, y - 1, 22, 2);
    cx.fillStyle = cor; cx.fillRect(x - 1, y - 11, 2, 2);
  } else if (k === 3) { // orcs: baixa, de couro, com ossos por cima
    tendaTri(x, y, y - 11, 12, '#8a4a2e', '#5e2f1c');
    cx.fillStyle = cor; cx.fillRect(x - 12, y - 1, 24, 1);
    cx.fillStyle = '#f0e6d0'; cx.fillRect(x - 6, y - 12, 12, 1); cx.fillRect(x - 6, y - 13, 2, 2); cx.fillRect(x + 4, y - 13, 2, 2);
  } else { // humanos: lona clara com faixa azul e mastro
    tendaTri(x, y, y - 15, 10, '#e9dcb0', '#c9b785');
    cx.fillStyle = cor; cx.fillRect(x - 10, y - 2, 20, 2);
    cx.fillStyle = '#4a3a2a'; cx.fillRect(x - .5, y - 17, 1, 3);
  }
  cx.restore();
}
// com o painel aberto, mostra o terreno da vila antes de fundar
function drawVilaPrevia() {
  if (typeof document === 'undefined') return; const box = document.getElementById('obras'), u = box && !box.hidden && meUnit();
  if (!u || u.y >= SH || [...vils.values()].some(v => v.minha && souSocio(v, u.pl))) return;
  cx.save(); cx.strokeStyle = fundarErro(u, 1e9) ? '#ff6f91' : '#8dff9a'; cx.lineWidth = 1.5; cx.setLineDash([4, 3]);
  cx.beginPath(); cx.arc((u.x | 0) * T + 4, (u.y | 0) * T + 4, 7 * T, 0, 6.29); cx.stroke(); cx.restore();
}
// a tela só liga depois que os outros scripts carregam
if (typeof document !== 'undefined') addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('obras')) return;
  const css = document.createElement('style'); css.textContent = `#obras{position:fixed;left:13px;top:92px;width:290px;max-height:46vh;overflow:auto;padding:12px;z-index:5}#obras header{display:flex;justify-content:space-between;align-items:center;gap:10px}#obras h2{margin:0;font-size:22px;font-weight:400}#obras p{margin:6px 0;font-size:15px;color:var(--soft)}#obras input{width:100%;box-sizing:border-box}.obrarow{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-top:1px dashed var(--soft);font-size:16px}.obrarow small{display:block;font-size:13px;color:var(--soft)}#obras button{min-height:30px;padding:2px 10px;font-size:15px}`; document.head.append(css);
  const box = document.getElementById('obras'), lista = document.getElementById('obrarows'), nome = Object.assign(document.createElement('input'), { maxLength: 24, placeholder: 'Nome da vila' });
  let chave = '';
  const bt = (txt, fn, off) => { const b = el('button', '', txt); b.type = 'button'; b.disabled = !!off; b.onclick = () => { fn(); chave = ''; }; return b; };
  const linha = (titulo, sub, botao) => el('div', 'obrarow', el('div', '', titulo, el('small', '', sub)), botao);
  function painelObras() {
    const u = mode === 'aventura' && meUnit(), eu = meInfo(); if (box.hidden || !u || !eu) return;
    const v = [...vils.values()].find(w => w.minha && souSocio(w, u.pl)), itens = [];
    itens.push(linha('Barraca de acampamento', `renasce aqui ${CAMP_USES} vezes, ${CAMP_PRICE} de ouro` + ((eu.gold || 0) < CAMP_PRICE ? `. Faltam ${Math.ceil(CAMP_PRICE - (eu.gold || 0))} de ouro` : ''), bt('Montar', () => cmd('acampar'), (eu.gold || 0) < CAMP_PRICE)));
    if (!v) {
      const erro = fundarErro(u, eu.gold || 0);
      itens.push(el('p', '', `Fundar sua vila aqui custa ${VILA_PRECO} de ouro. O círculo mostra o terreno. Três moradores vêm com você.`), nome,
        el('p', '', erro), bt('Fundar', () => cmd('fundar', nome.value), erro));
      if (vils.get(u.v)) itens.push(bt(`Construir ou melhorar casa em ${vils.get(u.v).n}`, () => cmd('construir')));
    } else {
      v.obras = v.obras || [];
      if (!G.semCria) itens.push(bt('Construções que você desenhou', () => window.abrirCriacoes && window.abrirCriacoes('construcao')));
      const prox = NIVEIS[(v.nivel || 0) + 1], falta = Math.max(0, Math.ceil(((v.prox || 0) - G.t) / 20 / 60));
      itens.push(el('p', '', `${NIVEIS[v.nivel || 0][0]}${prox ? `. Para ${prox[0].toLowerCase()}: ${prox[1]} moradores${prox[2] ? ` e ${prox[2]} ataques defendidos` : ''}` : ''}. Ataque em cerca de ${falta} min.`));
      itens.push(linha(`Cofre: ${Math.floor(v.cofre || 0)} de ouro`, `${v.renda || 0} por dia de jogo (4 min)`, bt('Recolher', () => cmd('cofre'), !(v.cofre >= 1))));
      itens.push(el('p', '', `${v.n}: ${Math.floor(v.wood)} de madeira, ${Math.floor(v.stone)} de pedra. A obra é marcada onde você está.`));
      for (const o of v.obras) itens.push(linha(OBRAS[o.k].n, `em obra, ${Math.min(99, o.w / OBRAS[o.k].trab * 100 | 0)}%`, bt('Cancelar', () => cmd('desobra', o.i))));
      Object.keys(OBRAS).forEach((k, n) => { const [mad, ped] = obraCusto(v, k), erro = obraErro(v, u, k); itens.push(linha(OBRAS[k].n + (k === 'muralha' ? ` nível ${Math.min(3, (v.muro || 0) + 1)}` : ''), `${mad} madeira, ${ped} pedra${erro ? '. ' + erro : ''}`, bt('Erguer', () => cmd('obra', n), erro))); });
      itens.push(bt('Melhorar casa ao lado (6 madeira, 4 pedra)', () => cmd('construir')));
      const c = v.func || [0, 0, 0, 0, 0, 0, 0];
      itens.push(el('p', '', `Moradores livres: ${c[6]}. Casas vagas e comida atraem mais gente.`));
      FUNCOES.forEach(([n, , preco], k) => itens.push(linha(`${n}: ${c[k]}`, preco ? `${preco} de ouro` : 'sem custo', el('div', '', bt('−', () => cmd('funcao', k * 2 + 1), !c[k]), ' ', bt('+', () => cmd('funcao', k * 2), !c[6] || (eu.gold || 0) < preco)))));
      const tropa = Math.min(10, c[4] + c[5]), volta = Math.max(0, Math.ceil(((v.saqueT || 0) - G.t) / 20));
      const exer = tropaDe(u.pl).length, livre = !v.saqueT && !v.vitoria;
      if (v.vitoria) itens.push(linha(`Vitória: ${v.vitoria[1]} caiu`, 'Escolha o destino da vila', el('div', '', bt('Anexar', () => cmd('vitoria', 1)), ' ', bt('Destruir', () => cmd('vitoria', 2)))));
      itens.push(el('p', '', v.saqueT ? `Tropa em campanha: ${v.saqueN} voltam em ${volta} s.` : `Tropa: ${tropa} guerreiros e magos da vila, mais seu exército. Saque pede 3; guerra pede 5 (capitais: 20) e permite anexar ou destruir.`));
      for (const [id, nome_, ch, cg, min = 5] of v.alvos || []) itens.push(linha(nome_, `saque ${ch}%, guerra ${cg}%${min > 5 ? `. Capital: pede ${min}` : ''}`, el('div', '', bt('Saquear', () => cmd('saque', id), !livre || tropa < 3), ' ', bt('Guerra', () => cmd('guerra', id), !livre || tropa + exer < min))));
    }
    const k = itens.map(e => e.textContent + [...e.querySelectorAll('button')].map(b => b.disabled)).join() + itens.map(e => e.disabled).join();
    if (k === chave) return; chave = k;
    const foco = document.activeElement === nome; lista.replaceChildren(...itens); if (foco) nome.focus();
  }
  window.obrasPainel = (abre = box.hidden) => { box.hidden = !abre; chave = ''; if (abre) { onlyOne('obras'); painelObras(); } };
  document.getElementById('obrax').onclick = () => obrasPainel(false);
  const botao = document.getElementById('tool-a-construir'); if (botao) botao.onclick = () => obrasPainel();
  setInterval(painelObras, 500);
});
