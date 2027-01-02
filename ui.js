// Ferramentas, painéis, entrada e laço principal.
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'sandbox-mundo-1';
let temSalvo = false, comecou = false; // só depois de Jogar (ou de um jogo salvo) o mapa aparece
const marcaComeco = () => { temSalvo = comecou = true; try { localStorage.setItem('sandbox-comecou', '1'); } catch { } };
buildSprites();
let seasonN = null;
let mode = 'criar', joy = null; const input = { x: 0, y: 0, hold: 0 }, meId = () => 'eu';
const meInfo = () => net.guest ? net.p : PL.has('eu') ? { ...PL.get('eu'), team: team(PL.get('eu')) } : null, meUnit = () => net.guest ? net.me && byId.get(net.me.id) : PL.has('eu') ? byId.get(PL.get('eu').uid) : null;
const U = k => S.unit[k][0], put = k => (x, y) => { if (units.length < 900 && walk(at(x, y), k)) { spawn(k, x, y); puff(x + .5, y + .5, '#fff5e4', 4); } };
const pic1 = c => c;
function mageIcon() { const c = document.createElement('canvas'), b = U(0); c.width = b.width; c.height = b.height + 4; const g = c.getContext('2d'); g.drawImage(b, 0, 4); g.drawImage(S.hat, 0, 0); return c; }
const brushTer = t => (x, y) => { disc(x, y, brush - 1, i => { setTer(i, t); }); const r = brush + 3; paintLand(x - r, y - r, x + r, y + r); miniDirty = true; };
const plant = (x, y) => { disc(x, y, brush - 1, i => { if (ter[i] < 4 || ter[i] > 7 || obj[i] >= OB.FARM) return; if (rnd() < .5) { obj[i] = ter[i] === 7 ? OB.PINE : rnd() < .85 ? OB.OAK : OB.BUSH; od[i] = obj[i] === OB.BUSH ? 3 : rnd() * 250; } }); miniDirty = true; };
const TABS = {
  povos: ['Povos', RACES.map((R, k) => ({ id: 'r' + k, n: R.n, i: U(k), f: put(k), one: 1, gap: 2, tip: R.trait + '. Toque na terra para soltar.' }))],
  bichos: ['Bichos', [4, 5, 6, 7, 8, 9, 10, 21].map(k => ({ id: 'b' + k, n: kind(k).sg, i: U(k), f: put(k), one: 1, gap: 2, tip: kind(k).water ? 'Solte na água. Dá para pescar.' : isPred(k) ? 'Caça outros bichos. Com muita fome, caça gente.' : 'Vira comida para os povos e os predadores.' }))],
  seres: ['Seres', [{ id: 'mago', n: 'Mago', i: mageIcon(), f: (x, y) => { if (walk(at(x, y), 0)) { const u = spawn(pick([0, 1, 1, 2, 3]), x, y, { job: 'mago' }); u.st[3] += 6; } }, one: 1, gap: 2, tip: 'Lança magia de longe e cura os feridos da vila.' }].concat([[11, 'Fracos sozinhos, perigosos em bando.'], [12, 'Lenta e resistente.'], [13, 'Poucos sobrevivem a um golpe dele.'], [14, 'Ataca vilas e espalha fogo.'], [15, 'Voa por cima de tudo e queima cidades.'], [16, 'Atravessa obstáculos e drena vida.'], [17, 'Prende as vítimas na teia.'], [18, 'Rápido e feroz.'], [19, 'Solte na água. Ataca quem chega perto.'], [20, 'Solte na água. Cospe gelo até a praia.'], [22, 'Voa em bando nas cavernas.'], [23, 'Lento, quase impossível de derrubar.']].map(([k, tip]) => ({ id: 'b' + k, n: kind(k).sg, i: U(k), f: put(k), one: 1, gap: 3, tip })))],
  terra: ['Terra', [['sea', 'Água', 1], ['sand', 'Areia', 3], ['grass', 'Campo', 5], ['snow', 'Neve', 7], ['hill', 'Montanha', 8]].map(([id, n, t]) => ({ id, n, i: S.icon[id], f: brushTer(t), gap: 1, tip: 'Arraste para pintar o terreno.' })).concat({ id: 'wood', n: 'Plantar', i: S.icon.wood, f: plant, gap: 1, tip: 'Semeia árvores e arbustos.' })],
  poderes: ['Poderes', [
    { id: 'rain', n: 'Chuva', i: S.icon.rain, hold: 1, tip: 'Apaga o fogo e faz a lavoura crescer. Segure.' }, { id: 'bless', n: 'Bênção', i: S.icon.bless, gap: 2, tip: 'Cura, alimenta e enche o celeiro da vila.' },
    { id: 'evolve', n: 'Evoluir', i: S.icon.evolve, gap: 3, tip: 'Melhora casas e dá um nível a quem estiver ali.' }, { id: 'peace', n: 'Paz', i: S.icon.peace, one: 1, gap: 4, tip: 'Encerra as guerras do povo daquela vila.' },
    { id: 'bolt', n: 'Raio', i: S.icon.bolt, one: 1, gap: 3, tip: 'Acerta um ponto e pode iniciar um incêndio.' }, { id: 'burn', n: 'Fogo', i: S.icon.burn, gap: 1, tip: 'Queima mata, lavoura e casas.' },
    { id: 'meteor', n: 'Meteoro', i: S.icon.meteor, one: 1, gap: 6, tip: 'Abre uma cratera. Ninguém por perto sobrevive.' },
    { id: 'tornado', n: 'Tornado', i: S.icon.tornado, one: 1, gap: 8, tip: 'Anda sem rumo e arranca o que encontra.' }, { id: 'quake', n: 'Terremoto', i: S.icon.quake, gap: 6, tip: 'Derruba casas e racha o chão.' }, { id: 'volcano', n: 'Vulcão', i: S.icon.volcano, one: 1, gap: 8, tip: 'Ergue uma montanha que cospe fogo.' },
    { id: 'plague', n: 'Praga', i: S.icon.plague, gap: 4, tip: 'Doença que passa de pessoa para pessoa. Magos curam.' }, { id: 'portal', n: 'Portal', i: pic1(S.portal[0]), one: 1, gap: 8, tip: 'Traz demônios por alguns anos.' }, { id: 'chefe', n: 'Chefe', i: U(23), one: 1, gap: 10, tip: 'Desperta um chefe poderoso. Derrotem juntos.' }, { id: 'cata', n: 'Catástrofe', i: S.icon.volcano, one: 1, gap: 10, tip: 'Uma catástrofe ao acaso cai aqui.' }, { id: 'mal', n: 'Reino do Mal', i: U(16), one: 1, gap: 20, tip: 'Desperta Malakar, que corrompe o mapa até cair.' }, { id: 'erase', n: 'Apagar', i: S.icon.erase, gap: 1, tip: 'Remove tudo o que estiver sobre o chão.' }
  ].map(t => ({ ...t, gap: t.gap || 1, f: (x, y) => { divine(t.id, x, y, brush); if (t.id === 'erase') miniDirty = true; } }))]
};
TABS.mal = ['Rei do Mal', [['andar', 'Andar', K.GHOST, 'Depois que seu guarda cair, você, o rei, anda até o ponto tocado. Fora da terra sombria perde vida'], ['marchar', 'Marchar', 'peace', 'Sua horda marcha até o ponto tocado'], ['horda', 'Esqueletos', K.SKEL, 'Esqueletos fracos, 5 por nível de domínio (cada um ocupa 1 da tropa)'], ['aranha', 'Aranha', K.SPIDER, 'Uma aranha (ocupa 5 da tropa)'], ['totem', 'Totem', () => totemSprite(), 'Fica parado gerando monstros que não ocupam a tropa (até 3 totens; podem ser destruídos)'], ['catapulta', 'Catapulta', K.OGRE, 'Cara: arremessa pedras na muralha mais próxima; defensores encostados a destroem'], ['invadir', 'Invadir', K.SKEL, 'Invade a vila ou cidade tocada: os monstros derrubam a muralha, depois atacam os moradores. Use Marchar para comandar à mão'], ['feiticeiro', 'Feiticeiro', () => servoSprites().feit, 'Ataca de longe com magia sombria e levanta esqueletos (ocupa 6 da tropa)'], ['voador', 'Voador', () => servoSprites().voa[0], 'Demônio que voa sobre água e montanhas (ocupa 10 da tropa)'], ['ogro', 'Ogro', K.OGRE, 'Forte e resistente'], ['demonio', 'Demônio', K.DEMON, 'Rápido e feroz'], ['dragao', 'Dragão', K.DRAGON, 'O mais forte'],
  ['bolt', 'Raio', 'bolt', 'Magia sombria'], ['burn', 'Fogo', 'burn', 'Incendeia'], ['plague', 'Praga', 'plague', 'Espalha doença'], ['meteor', 'Meteoro', 'meteor', 'Grande explosão']]
  .map(([id, n, ic, tip]) => ({ id, n: `${n} ${EVIL_COST[id] || ''}`.trim(), i: typeof ic === 'function' ? pic1(ic()) : typeof ic === 'number' ? pic1(S.unit[ic][0]) : S.icon[ic], one: 1, gap: 4, tip: `${tip}. Custa ${EVIL_COST[id]} pontos.`, f: () => {} }))];
const LOOK = { id: 'look', n: 'Observar', i: S.icon.look, tip: 'Arraste para mover o mapa. Toque em alguém para conhecer.' };
for (const k in TABS) TABS[k][1].forEach(t => t.r = 1);
const TOOL_NAMES = Object.fromEntries(Object.values(TABS).flatMap(t => t[1].map(t => [t.id, t.n])));
let tool = LOOK, brush = 2, tab = 'povos', speed = 1;
const pic = c => { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); const z = Math.max(1, Math.floor(32 / Math.max(c.width, c.height))); e.style.width = c.width * z + 'px'; e.style.height = c.height * z + 'px'; return e; };
function toolBtn(t) { const b = document.createElement('button'); b.className = 'tool'; b.id = 'tool-' + t.id; b.setAttribute('aria-pressed', t === tool); b.append(pic(t.i), Object.assign(document.createElement('span'), { textContent: t.n })); if (criadorTrava(t)) b.classList.add('trancado'); b.onclick = () => criadorTrava(t) ? toast(criadorTrava(t)) : setTool(mode === 'deus' && tool === t ? LOOK : t); return b; }
function setTool(t) { tool = t; document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', b.id === 'tool-' + t.id)); $('tip').textContent = t.tip; $('brush').hidden = !t.r || !!t.one; cv.style.cursor = t === LOOK ? 'grab' : 'crosshair'; document.body.classList.remove('hab'); if ($('habbtn')) $('habbtn').replaceChildren(pixIcon('swords'), ' ' + (t === LOOK ? 'Habilidades' : t.n)); }
document.addEventListener('click', () => setTimeout(marchaBar)); // mostra/esconde a barra da marcha ao trocar de poder
function setTab(k) { tab = k; const keys = mode === 'deus' ? ['mal'] : Object.keys(TABS).filter(j => j !== 'mal'), list = TABS[k][1].filter(t => mode !== 'deus' || t.id in COOL); $('tabs').replaceChildren(...keys.map(j => { const b = document.createElement('button'); b.id = 'tab-' + j; b.textContent = TABS[j][0]; b.setAttribute('aria-pressed', j === k); b.onclick = () => { setTab(j); setTool(mode === 'deus' ? LOOK : TABS[j][1][0]); }; return b; })); $('tools').replaceChildren(...(mode === 'deus' ? [] : [toolBtn(LOOK)]), ...list.map(toolBtn)); cooldowns(); }
document.querySelectorAll('#brush button').forEach(b => b.onclick = () => { brush = +b.dataset.b; document.querySelectorAll('#brush button').forEach(c => c.setAttribute('aria-pressed', c === b)); });
function setSpeed(n) { if (document.body.dataset.mode === 'deus') n = Math.min(n, 1); if (document.body.dataset.mode === 'aventura') n = Math.min(n, 1); // dentro do corpo não dá para avançar o tempo
  if (net.room) n = 1; // no RPG com sala o tempo corre em 1×, sem pausa nem aceleração, nem para o Deus
  speed = n; document.querySelectorAll('#speed button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === n)); }
document.querySelectorAll('#speed button').forEach(b => b.onclick = () => setSpeed(+b.dataset.s === 0 && speed === 0 ? 1 : +b.dataset.s)); // tocar de novo na pausa volta a andar

// ---- painéis ----
$('races').innerHTML = RACES.map((R, k) => `<li><i id="rp${k}"></i><b id="rn${k}"></b><span id="rc${k}"></span><div class="bar"><div id="rb${k}" style="background:${R.col}"></div></div></li>`).join('');
RACES.forEach((_, k) => $('rp' + k).append(pic(U(k))));
const pairs = o => Object.keys(o).map(k => k.split('-').map(r => RACES[r] ? RACES[r].n : '').join(' e ')).join('; ');
let lastLog = '', evN = null, msgN = null;
function toast(text, hot) { const d = document.createElement('div'); d.textContent = text; if (hot) d.className = 'hot'; $('toast').prepend(d); while ($('toast').children.length > (innerWidth < 600 || innerHeight < 600 ? 2 : 3)) $('toast').lastChild.remove(); setTimeout(() => d.remove(), 5200); }
// painel aberto: os avisos entram dentro dele, para não cobrir o texto de nenhuma aba
new MutationObserver(() => $('shop').hidden ? $('app').append($('toast')) : $('money').before($('toast'))).observe($('shop'), { attributeFilter: ['hidden'] });
// catástrofes e eventos: letra pequena no canto
function avisoSutil(text) { let box = $('evmsg'); if (!box) { box = document.createElement('div'); box.id = 'evmsg'; box.setAttribute('role', 'status'); $('app').append(box); } const d = document.createElement('div'); d.textContent = text; box.prepend(d); while (box.children.length > 2) box.lastChild.remove(); setTimeout(() => d.remove(), 6000); }
// a ficha do vilão: vida, força e o quanto já dominou
// a árvore do Rei do Mal abre dentro da ficha
let kingTree = false, treeKey = '';
const treeBtn = Object.assign(document.createElement('button'), { type: 'button', className: 'wide', id: 'reitree' });
treeBtn.onclick = () => { kingTree = !kingTree; treeKey = ''; $('kingcard').scrollTop = 0; kingCard(); };
function reiTree() {
  const free = reiFree(), key = free + JSON.stringify(G.dark.tree || {}); if (key === treeKey) return; treeKey = key;
  treeBtn.textContent = 'Voltar para a ficha';
  const nodes = [treeBtn, Object.assign(document.createElement('p'), { textContent: `Pontos de árvore: ${free}. Ganhe dominando o mapa, devastando vilas e derrotando campeões.` })];
  let grupo = '';
  for (const [id, g, n, faz, max] of REI_TREE) {
    if (g !== grupo) nodes.push(Object.assign(document.createElement('h4'), { textContent: grupo = g }));
    const l = reiLv(id), b = Object.assign(document.createElement('button'), { type: 'button', className: 'wide', id: 'rei-' + id, textContent: `${n} ${l}/${max} · ${faz}${l < max ? ` · custa ${l + 1}` : ''}` });
    b.disabled = l >= max; b.style.opacity = reiBlock(id) && l < max ? .55 : 1;
    b.onclick = () => { const no = reiBlock(id); if (no) return toast(no); if (net.guest) cmd('up:' + id); else reiUp(id); treeKey = ''; kingCard(); };
    nodes.push(b);
  }
  $('krow').replaceChildren(...nodes);
}
function kingCard() {
  if ($('kingcard').hidden || !G.dark) return;
  if (kingTree) return reiTree();
  const k = units.find(w => w.wb && w.k === K.GHOST), D = G.dark, lv = domLevel(), C = G.champs;
  const rows = k ? { 'Nome': k.n, 'Vida': `${Math.max(1, Math.round(k.hp))} de ${Math.round(maxHp(k))}`, 'Ataque': Math.round(atkOf(k)), 'Onde está': k.y < SH && ter[at(k.x, k.y)] === TER.DARK ? 'no seu domínio' : 'fora, perdendo vida' } : { 'Rei': 'caiu' };
  Object.assign(rows, { 'Nível de domínio': lv, 'Mapa dominado': `${D.pc || 0}% (meta: 95%)`, 'Próximo nível': lv > 10 ? 'máximo' : `${lv * 10}% do mapa`, 'Tropa': `${net.guest ? D.call || 0 : callCount()} de ${callMax()}`, 'Pontos': `${Math.floor(D.pts)} de ${ptsMax()} (+${ganho()} por segundo)`, 'Vilas conquistadas': `${takenCount()} de ${vils.size}` });
  if (C) rows['Campeões derrotados'] = C.falls.reduce((a, b) => a + b, 0);
  if (net.room && misText()) rows['Objetivo'] = misText();
  const free = reiFree(); treeBtn.textContent = free > 0 ? `Árvore de habilidades (${free} pontos)` : 'Árvore de habilidades';
  $('krow').replaceChildren(treeBtn, ...Object.entries(rows).map(([a, b]) => { const d = document.createElement('div'), s = document.createElement('span'), v = document.createElement('b'); s.textContent = a; v.textContent = b; d.append(s, v); return d; }));
}
$('kingbtn').onclick = () => { $('kingcard').hidden = !$('kingcard').hidden; if (!$('kingcard').hidden) { onlyOne('king'); kingTree = false; kingCard(); } };
// Rei do Mal com a tela limpa: Habilidades e Status embaixo, a engrenagem em cima guarda o resto
for (const [id, txt, box, cls, ic] of [['habbtn', ' Habilidades', 'dock', 'hab', 'swords'], ['cfgbtn', '', 'top', 'cfg', 'gear']]) {
  const b = Object.assign(document.createElement('button'), { id, type: 'button', textContent: txt, className: cls === 'cfg' ? 'box' : '' }); b.setAttribute('aria-label', cls === 'cfg' ? 'Configurações' : 'Habilidades'); b.prepend(pixIcon(ic));
  if (box === 'dock') $('kingbtn').before(b); else $(box).append(b);
  b.onclick = () => { const on = !document.body.classList.contains(cls); onlyOne(cls); document.body.classList.toggle(cls, on); };
}
$('kingbtn').replaceChildren(pixIcon('crown'), ' Status');
const reihud = document.createElement('div'); reihud.id = 'reihud'; $('habbtn').before(reihud);
// vida, tropa, pontos e mapa sempre à vista de quem joga como Rei do Mal
let reiSig = '';
setInterval(() => { if (mode !== 'deus' || !G.dark) return;
  const sig = JSON.stringify(G.dark.tree || {}); if (sig !== reiSig) { reiSig = sig; for (const t of TABS.mal[1]) { t.n = `${t.n.replace(/ \d+$/, '')} ${evilCost(t.id) || ''}`.trim(); t.tip = t.tip.replace(/Custa \d+/, `Custa ${evilCost(t.id)}`); TOOL_NAMES[t.id] = t.n; const s = document.querySelector(`#tool-${t.id} span`); if (s) s.textContent = t.n; } cooldowns(); }
  const st = $('kingbtn').lastChild, f = reiFree(), rot = f > 0 ? ` Status (${f})` : ' Status'; if (st.textContent !== rot) st.textContent = rot; const k = villain(), v = k ? Math.max(1, Math.round(k.hp / maxHp(k) * 100)) : 0; reihud.textContent = `Vida ${G.dark.vida ?? v}% · Monstros criados ${net.guest ? G.dark.tropa || 0 : callCount()}/${callMax()} · Pontos de poder ${Math.floor(G.dark.pts)} · Mapa dominado ${G.dark.pc || 0}% (vence com 95%)`; }, 250); $('top').append($('godleave'));
for (const [id, n] of [['popt', 'gear'], ['pguia', 'book'], ['papp', 'phone'], ['atualizar', 'refresh'], ['cancel', 'close'], ['cpower', 'brilho'], ['cbody', 'pessoa'], ['ctalk', 'fala'], ['cattack', 'swords']]) $(id) && $(id).replaceChildren(pixIcon(n));
$('kclose').onclick = () => { $('kingcard').hidden = true; };
let autoEnviado = '';
function autoSync() { // manda ao jogo o combate automático escolhido nas Opções
  const u = meUnit(), bits = (OPT.autoAtk ? 1 : 0) | (OPT.autoRev ? 2 : 0) | (OPT.autoDen ? 4 : 0), k = u ? u.id + ':' + bits : '';
  if (k && k !== autoEnviado) { autoEnviado = k; cmd('auto', bits); }
}
// ---- botão Diário: próximo objetivo, missões aceitas e eventos do mapa. Tocar liga a seta até o local; ela some ao chegar perto ----
const estiloMissoes = document.createElement('style'); estiloMissoes.textContent = `#missbtn{min-height:32px;padding:2px 10px;font-size:16px;color:var(--ink)}#missoes{position:fixed;left:13px;top:92px;width:290px;max-height:60vh;overflow:auto;padding:12px;z-index:5}#missoes header{display:flex;gap:10px;align-items:center;justify-content:space-between}#missoes h2{margin:0;font-size:22px;font-weight:400}#missoes h3{margin:10px 0 4px;font-size:17px;font-weight:400;color:var(--soft)}.misrow{display:grid;gap:2px;padding:6px 0;border-top:1px dashed var(--soft)}.misrow b{font-weight:400;font-size:16px}.misrow small{font-size:14px;color:var(--soft)}.misrow button{justify-self:start;min-height:30px;padding:2px 10px;font-size:15px}`; document.head.append(estiloMissoes);
let seta = null, missKey = '';
const setaXY = () => { if (!seta) return null; if (seta.uid) { const u = byId.get(seta.uid); return u && u.hp > 0 ? [u.x, u.y] : null; } return [seta.x, seta.y]; };
function clearSeta() { if (!seta) return; const t = setaXY(), me = meUnit(); if (!t) return void (seta = null); if (me && Math.hypot(t[0] - me.x, t[1] - me.y) < 4) { seta = null; toast('Você chegou ao local'); } }
// para onde a seta do objetivo aponta: a coisa mais próxima que ajuda a cumpri-lo
function diarioAlvo(k, me) {
  if (!me) return {};
  const perto = f => { let b = null, bd = 1e9; for (const w of units) if (w !== me && w.hp > 0 && f(w)) { const d = Math.hypot(w.x - me.x, w.y - me.y); if (d < bd) bd = d, b = w; } return b ? { uid: b.id, pos: [b.x, b.y] } : {}; };
  const chao = f => { const x = me.x | 0, y = me.y | 0; for (let r = 0; r < 90; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : 2 * r) if (inside(x + a, y + b) && f(at(x + a, y + b))) return { pos: [x + a + .5, y + b + .5] }; return {}; };
  if (k === 'monstro') return perto(w => isMon(w.k) && !w.ally);
  if (k === 'presente') return perto(w => w.k < 4 && !w.pl && !hostile(me, w));
  if (k === 'comida') return chao(i => obj[i] === OB.BUSH && od[i] > 0);
  if (k === 'minerio') return chao(i => obj[i] === OB.ORE);
  if (k === 'chefe') return chao(i => obj[i] === OB.STAIRS);
  if (k === 'casa') return chao(i => obj[i] === OB.HOUSE && own[i] === me.v);
  if (k === 'bruxa') { const b = perto(w => w.bruxa), j = G.mapas && G.mapas.porta && G.mapas.porta[1]; return b.pos ? b : j !== undefined ? { pos: [X(j) + .5, Y(j) + .5] } : {}; }
  return {};
}
function missList() {
  const me = meUnit(), p = net.guest ? net.p : PL.get('eu'), lvl = me ? me.lvl : 1, rows = [];
  if (!p) return rows;
  const a = diarioAtual(p); rows.push({ key: 'diario' + a.i, alvo: 1, n: `${a.t} (${Math.floor(a.c)} de ${a.m})`, gold: a.gold, xp: 20 + lvl * 6, pocoes: a.pocoes, a, ...diarioAlvo(a.k, me) });
  const sp = i => i >= 0 ? [X(i) + .5, Y(i) + .5] : null, S = (net.guest ? net.p && net.p.side : G.side && G.side.eu) || {}, main = mainInfo();
  if (main.on && main.q) { const g = NPCS.find(n => !n.q && n.r === (me ? me.k : 0)); rows.push({ key: 'main', n: `Principal: ${main.q[2]} (${Math.floor(main.c)} de ${main.q[1]})`, gold: 60 + main.i * 30, xp: 40 + lvl * 14, pos: g ? sp(npcSpot(g.id)) : null }); }
  for (const n of NPCS) { const st = n.q && S[n.id]; if (st && st.on) { const q = n.q[st.i]; rows.push({ key: 'side' + n.id, n: `${n.n}: ${q[2]} (${Math.floor(st.c)} de ${q[1]})`, gold: (30 + st.i * 25) * (n.rei ? 4 : 1), xp: (25 + lvl * 8) * (n.rei ? 4 : 1), pos: sp(npcAlvo(n.id)) }); } }
  if (p.quest) rows.push({ key: 'pessoal', n: `${p.quest.t} (${Math.floor(p.quest.c)} de ${p.quest.m})`, gold: p.quest.pay || 25, xp: 16 + lvl * 14, pos: null });
  const b = worldBoss(); if (b) rows.push({ key: 'boss', evento: 1, uid: b.id, n: `Derrotem ${WBOSS[b.k].n}`, gold: BOSS_GOLD, xp: Math.round(BOSS_XP * 1.2), pos: [b.x, b.y] });
  const m = G.mis; if (m && m.k !== 'chefe') rows.push({ key: 'evento', evento: 1, n: `${m.t} (${Math.min(Math.floor(m.c), m.m)} de ${m.m})`, gold: m.pay, xp: Math.round((120 + lvl * 20) * 1.2 / Math.sqrt(Math.max(1, heroes().length))), pos: m.at || null });
  return rows;
}
function setSeta(r) {
  if (seta && seta.key === r.key && !r.evento) seta = null;
  else { seta = { key: r.key, uid: r.uid || 0, x: r.pos[0], y: r.pos[1] }; if (r.evento) toast('Você está participando. Siga a seta até o local'); }
  renderMissoes(true);
}
function renderMissoes(force) {
  const rows = missList(), dom = (G.evil && G.evil.pc) || 0, sig = JSON.stringify([dom, rows.map(r => [r.key, r.n, r.gold, r.xp, !!r.pos, r.evento]), seta && seta.key]);
  if (!force && sig === missKey) return; missKey = sig;
  const box = $('mislist'), nodes = [], el = (tag, txt, cls) => Object.assign(document.createElement(tag), { textContent: txt, className: cls || '' });
  const sec = (titulo, lista, vazio) => { nodes.push(el('h3', titulo)); if (!lista.length) nodes.push(el('p', vazio)); for (const r of lista) { const li = el('div', '', 'misrow'), b = document.createElement('button'); b.type = 'button'; li.append(el('b', r.n), el('small', `Ganha +${r.gold} de ouro${r.pocoes ? `, ${r.pocoes} ${r.pocoes > 1 ? 'poções' : 'poção'}` : ''} e ${r.xp} de XP${r.key === 'boss' ? ' (dividido entre os heróis)' : ''}`));
    if (!r.pos) { b.textContent = 'Sem local no mapa'; b.disabled = true; }
    else if (r.evento) { b.textContent = 'Participar'; b.onclick = () => setSeta(r); }
    else { const on = !!seta && seta.key === r.key; b.textContent = on ? 'Esconder seta' : 'Mostrar seta'; b.setAttribute('aria-pressed', on); b.onclick = () => setSeta(r); }
    li.append(b); nodes.push(li); } }
  nodes.push(el('p', G.reiVencido ? 'Rei do Mal derrotado: a corrupção não avança mais' : `Rei do Mal: já consumiu ${dom}% do mapa`));
  const d = rows.find(r => r.alvo);
  if (d) { if (seta && seta.key.startsWith('diario') && seta.key !== d.key) seta = null; if (d.a.titulo) nodes.push(el('p', `Título: ${d.a.titulo}`)); sec('Próximo objetivo', [d]); nodes.push(el('p', `Grande prêmio: ${d.a.lenda || '1000 de ouro'} (falta${d.a.faltam > 1 ? `m ${d.a.faltam} objetivos` : " 1 objetivo"})`)); }
  sec('Suas missões', rows.filter(r => !r.evento && !r.alvo), 'Nenhuma missão aceita. Fale com um general ou morador para aceitar uma.');
  sec('Eventos no mapa', rows.filter(r => r.evento), 'Nenhum evento acontecendo agora.');
  box.replaceChildren(...nodes);
}
function missToggle() { const abrir = $('missoes').hidden; onlyOne('miss'); $('missoes').hidden = !abrir; if (abrir) renderMissoes(true); }
$('missx').onclick = () => { $('missoes').hidden = true; };
setInterval(() => { clearSeta(); if (!$('missoes').hidden) renderMissoes(); }, 300);
function panels() {
  autoSync();
  kingCard();
  const dp = meUnit() && (net.guest ? net.p : PL.get('eu')), da = dp && diarioAtual(dp), dia = da ? `Diário: ${da.t} (${Math.floor(da.c)} de ${da.m})` : '';
  const mt = [misText(), dia].filter(Boolean).join(' | '), shown = missOn ? (mt || 'Nenhuma missão ativa agora.') : mt; $('missao').textContent = shown; $('missao').hidden = !shown;
  { const cur = $('tool-a-agir'), u0 = meUnit(); if (cur && u0) { const k = ctxIcon(u0); if (cur.dataset.ic !== k) { cur.dataset.ic = k; cur.firstChild.replaceWith(pic(CTX_ICON[k] ? CTX_ICON[k]() : S.icon.act || S.act)); } } }
  $('wname').textContent = G.name; $('year').textContent = anoTxt();
  const c = Array(16).fill(0), vc = [0, 0, 0, 0]; for (const u of units) c[u.k]++; for (const v of vils.values()) if (v.r < 4) vc[v.r]++; const m = Math.max(1, ...c.slice(0, 4));
  for (let k = 0; k < 4; k++) { $('rn' + k).textContent = RACES[k].n + (G.realms[k].lvl ? ', ' + REALM[G.realms[k].lvl] : ''); $('rc' + k).textContent = c[k] ? `${c[k]} em ${vc[k]}` : 'extintos'; $('rb' + k).style.width = c[k] / m * 100 + '%'; }
  const mon = units.filter(u => isMon(u.k) && !u.den).length; $('wild').textContent = `${c.slice(4, 11).reduce((a, b) => a + b, 0)} bichos, ${mon} ${mon === 1 ? 'monstro' : 'monstros'}. ${G.trades} trocas, ${G.mixed} casamentos entre povos`;
  const w = pairs(G.war), al = pairs(G.ally); $('wars').textContent = w ? 'Guerra: ' + w : 'Nenhuma guerra'; $('allies').textContent = al ? 'Aliança: ' + al : 'Nenhuma aliança';
  const kk = G.log.slice(0, 6).map(l => l.y + l.text).join(); if (kk !== lastLog) { lastLog = kk; $('log').replaceChildren(...G.log.slice(0, 6).map(l => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = l.y; b.style.color = /^#[0-9a-f]{6}$/i.test(l.col) ? l.col : ''; li.append(b, l.text); return li; })); }
  if (season() !== seasonN) { if (seasonN !== null) toast(`Chegou ${['a primavera', 'o verão', 'o outono', 'o inverno'][season()]}`); seasonN = season(); }
  if (G.ev && G.ev.n !== evN) { if (evN !== null) avisoSutil(G.ev.text); evN = G.ev.n; } else if (!G.ev) evN = 0;
  card(); hud(); cooldowns();
}
const DO = { erguer: 'trabalhando na obra', cortar: 'cortando lenha', colher: 'colhendo comida', plantar: 'abrindo uma lavoura', construir: 'construindo uma casa', melhorar: 'melhorando uma casa', minerar: 'tirando pedra', cultivar: 'cuidando da lavoura', dormir: 'dormindo', brincar: 'brincando', comer: 'almoçando', conversar: 'conversando', vigiar: 'de vigia', entregar: 'levando carga para a vila', passear: 'passeando', descansar: 'descansando', marchar: 'marchando para a guerra', incendiar: 'atacando casas', voltar: 'voltando para casa', 'procurar terra': 'procurando onde viver', nadar: 'tentando sair daqui', 'caçar': 'caçando', pastar: 'pastando', comerciar: 'viajando para trocar', negociar: 'negociando', fugir: 'fugindo', seguir: 'seguindo seu líder', curar: 'curando alguém', rondar: 'rondando uma vila', voar: 'voando' };
function rowsOf(o) { return Object.entries(o).map(([a, b]) => { const d = document.createElement('div'), s = document.createElement('span'), e = document.createElement('b'); s.textContent = a; e.textContent = b; d.append(s, e); return d; }); }
const raceName = u => u.k > 3 ? kind(u.k).sg : (u.mix >= 0 && RACES[u.mix] ? `${RACES[u.k].sg} e ${RACES[u.mix].meio.toLowerCase()}` : RACES[u.k].sg);
const roleOf = u => u.k > 3 ? '' : (G.realms[u.k].king === u.id ? 'Líder, ' : reiMenor(u) ? 'Rei menor, ' : '') + (u.bardo ? 'Bardo' : u.av && !u.pl ? 'Aventureiro' : u.of && OFICIOS[u.of] ? OFICIOS[u.of][0] : JOB_NAME[u.job] || RANK(u.lvl));
let cardKey = null;
// ficha enxuta do NPC (outra pessoa, fora do modo Criador): nome, idade, reino, o que segura e poderes; o resto vira ícones
const npcFicha = u => u.k < 4 && u.pl !== 'eu' && mode !== 'criar';
const npcRows = u => ({ 'Reino': RACES[u.k].n, 'Segurando': u.wp ? WEAPONS[u.wp].n : TOOL_OF[u.job] ? TOOL_NAME[u.job] : 'nada', ...((u.skills && u.skills.length) || u.sk ? { 'Poderes': (u.skills || [u.sk]).filter(Boolean).map(s => SKILLS[s][0]).join(', ') } : {}) });
function npcIcons(u, v) {
  const me_ = mode === 'aventura' ? meUnit() : null, [em, humor] = mood(u, me_), mate = u.mate && byId.get(u.mate);
  const it = [[em, humor], ['coracao', `Vida ${Math.max(1, Math.round(u.hp))} de ${Math.round(maxHp(u))}`], ['casa', v ? v.n : 'Sem vila'], ...(mate ? [['anel', `Casado com ${mate.n || 'alguém'}`]] : []), ...(u.kills ? [['swords', `${u.kills} vitórias`]] : [])];
  return el('div', 'npcicons', ...it.map(([e, t]) => { const s = el('span', '', pixIcon(e)); s.title = t; s.setAttribute('aria-label', t); return s; }));
}
function card() {
  if (mode === 'aventura' && !$('shop').hidden) { sel = null; }
  const box = $('card'); if (sel && sel.v) sel.v = vils.get(sel.v.id); if (sel && sel.u) sel.u = byId.get(sel.u.id); if (sel && (!sel.u || sel.u.hp <= 0) && !sel.v) sel = null;
  if (mode === 'aventura' && sel && sel.u && sel.u.pl === 'eu') { sel = null; openPane('bag'); return; }
  box.hidden = !sel; if (!sel) { cardKey = null; return; }
  const u = sel.u, v = sel.v || vils.get(u.v), me = u && u.pl === 'eu', god = mode === 'criar', kk = (u ? 'u' + u.id : 'v' + v.id) + mode + me;
  if (kk !== cardKey) { // os botões só são criados ao trocar de alvo, para não sumirem no meio de um clique
    cardKey = kk; $('cpic').replaceChildren(pic(u ? (u.job === 'mago' ? mageIcon() : u.mix >= 0 && S.mix[u.k][u.mix] ? S.mix[u.k][u.mix][0] : U(u.k)) : v.r === FREE ? S.square : S.build[v.r][G.realms[v.r].lvl])); const st = u && u.k < 4; $('cstats').hidden = !st || npcFicha(u); { const me_ = mode === 'aventura' && meUnit(); $('cattack').hidden = !(u && me_ && !me && !(me_.party && u.party === me_.party)); $('ctalk').hidden = !(st && me_ && !me && !u.pl); $('cattack').replaceChildren(pixIcon('swords')); $('cattack').title = st && me_ && u.k !== me_.k && !atWar(me_.k, u.k) ? `Atacar (${KILL_WAR} mortes geram guerra)` : 'Atacar'; } $('ctrait').hidden = !(st && god); $('cbody').hidden = $('cpower').hidden = !(st && god);
    if (st) $('cstats').replaceChildren(...STATS.map(([, n], i) => { const d = document.createElement('div'); d.innerHTML = `<span>${n}</span><div class="bar"><div id="sb${i}"></div></div><b id="sv${i}"></b>`; for (const q of god ? [-1, 1] : me ? [1] : []) { const b = document.createElement('button'); b.textContent = q < 0 ? '−' : '+'; b.id = `st${i}${q < 0 ? 'm' : 'p'}`; b.setAttribute('aria-label', (q < 0 ? 'Diminuir ' : 'Aumentar ') + n); b.onclick = () => { if (god) { const w = sel.u; w.st[i] = Math.max(1, Math.min(40, w.st[i] + q)); w.hp = Math.min(maxHp(w), w.hp + (i ? 0 : 1.6)); } else cmd('ponto', i); card(); }; d.append(b); } return d; }));
  }
  if (u) {
    $('cname').textContent = u.n || raceName(u); $('csub').textContent = u.k < 4 && npcFicha(u) ? `${Math.floor(u.age)} anos` : u.k < 4 ? `${raceName(u)}, ${Math.floor(u.age)} anos` : `${kind(u.k).sg}, ${Math.floor(u.age)} anos`; const mate = u.mate && byId.get(u.mate);
    $('crow').replaceChildren(...rowsOf(npcFicha(u) ? npcRows(u) : { ...(u.k < 4 ? { 'Posto': `${roleOf(u)}, nível ${u.lvl}`, ...(u.cls ? { 'Classe': CLASSES[u.cls].n } : {}), ...(u.wp ? { 'Arma': WEAPONS[u.wp].n } : {}), ...(u.ar ? { 'Armadura': ARMORS[u.ar].n } : {}), ...(TOOL_OF[u.job] ? { 'Ferramenta': TOOL_NAME[u.job] } : {}), ...(u.buff ? { [u.buff.good ? 'Bênção' : 'Maldição']: `${u.buff.n} (${Math.max(0, Math.ceil((u.buff.t - G.t) / YEAR))} anos)` } : {}), ...(!u.wp && !TOOL_OF[u.job] && !u.ar ? { 'Segurando': 'nada' } : {}), 'Personalidade': (TRAITS[u.trait] || ['...'])[0] } : {}), ...(me && meInfo() ? sheet(meInfo(), u) : {}), ...(u.k < 4 ? { 'Humor': mood(u, mode === 'aventura' && !me ? meUnit() : null)[1] } : {}), 'Agora': u.sick ? 'doente' : u.foe && u.act !== 'caçar' ? 'lutando' : DO[u.act] || (me ? 'sob seu comando' : 'pensando'), 'Saúde': `${Math.max(1, Math.round(u.hp))} de ${Math.round(maxHp(u))}`, ...((u.skills && u.skills.length) || u.sk || (u.k > 3 && kind(u.k).sk) ? { 'Poderes': (u.skills || [u.sk || kind(u.k).sk]).filter(Boolean).map(s => SKILLS[s][0]).join(', ') } : {}), ...(u.k < 4 ? { 'Vila': v ? v.n : 'nenhuma', 'Casamento': mate ? `${mate.n || 'sim'} (${RACES[mate.k].sg})` : 'solteiro' } : {}), ...(u.kills ? { 'Vitórias': u.kills } : {}), ...Object.fromEntries((u.story || []).slice(-4).map(([y, t]) => [`Ano ${y + ORIGEM} d.C.`, t])) }));
    if (npcFicha(u)) $('crow').append(npcIcons(u, v));
    if (u.k < 4) { STATS.forEach((_, i) => { $('sb' + i).style.width = Math.min(100, u.st[i] * 4) + '%'; $('sv' + i).textContent = stat(u, i); if (me && !god) $('st' + i + 'p').hidden = !u.pts; }); $('cpts').textContent = npcFicha(u) ? '' : me && u.pts ? `${u.pts} pontos para gastar` : god ? 'Ajuste os atributos como quiser' : (TRAITS[u.trait] || ['', ''])[1]; if (document.activeElement !== $('trait')) $('trait').value = u.trait; } else $('cpts').textContent = '';
  } else { const q = v.r < 4 && G.realms[v.r]; $('cname').textContent = v.n; $('csub').textContent = v.r === FREE ? `Cidade livre, desde o ano ${v.born}` : `${q.cap === v.id && q.lvl ? 'Capital' : 'Vila'} de ${RACES[v.r].n}, desde o ano ${v.born}`; $('cpts').textContent = v.r === FREE ? 'Aqui todos os povos vivem em paz' : ''; const k = q && byId.get(q.king); $('crow').replaceChildren(...rowsOf({ ...(q ? { 'Governo': REALM[q.lvl] } : {}), ...(k && k.n ? { 'Líder': k.n } : q && q.volta_king ? { 'Líder': faltaRei(q.volta_king) } : {}), ...(v.volta ? { 'Rei menor': faltaRei(v.volta) } : {}), 'Moradores': v.pop, 'Casas': v.houses, 'Comida': Math.floor(v.food), 'Madeira': Math.floor(v.wood), 'Pedra': Math.floor(v.stone), 'Ouro': Math.floor(v.gold), 'Armas': 'nível ' + v.arms })); }
}
$('trait').innerHTML = Object.entries(TRAITS).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join(''); $('trait').onchange = e => { if (sel && sel.u) sel.u.trait = e.target.value; e.target.blur(); };
$('cpower').onclick = () => { const u = sel && sel.u; if (!u || u.k > 3) return; const id = rollSkill(1, 4, u.skills); if (u.pl) learn(u, id); else { u.sk = id; u.skills = null; } card(); };
$('cbody').onclick = () => { if (!sel || !sel.u) return; const u = sel.u; enter({ race: u.k, unit: u }); };
$('ctalk').onclick = () => { if (!sel || !sel.u) return; cmd('falar', sel.u.id); sel = null; card(); };
$('cattack').onclick = () => { if (!sel || !sel.u) return; cmd('alvo', sel.u.id); sel = null; card(); };
$('cclose').onclick = () => { sel = null; card(); };
$('ptoggle').onclick = () => { const o = document.body.classList.toggle('open'); $('ptoggle').setAttribute('aria-expanded', o); if (o) onlyOne('map'); };
// um painel por vez: abrir um fecha os outros
function onlyOne(keep) {
  if (keep !== 'shop') $('shop').hidden = true;
  if (keep !== 'miss') $('missoes').hidden = true;
  if (keep !== 'diplo') $('diplo').hidden = true;
  if (keep !== 'pets') $('pets').hidden = true;
  if (keep !== 'obras') $('obras').hidden = true;
  if (keep !== 'social') $('social').hidden = true;
  if (keep !== 'king') $('kingcard').hidden = true;
  for (const c of ['hab', 'cfg']) if (keep !== c) document.body.classList.remove(c);
  if (keep !== 'map') { document.body.classList.remove('open'); $('ptoggle').setAttribute('aria-expanded', false); }
  if (keep !== 'card' && sel) { sel = null; card(); }
}

// ---- aventura ----
const ACTS = [['agir', 'Agir', 'act', 'Espaço'], ['missoes', 'Diário', 'shield', 'M'],['heroica', 'Esquiva', 'haste', 'R'], ['loja', 'Inventário', 'bag', 'L'], ['arvore', 'Árvore', iconOf('star', '#fff0b0'), 'K'], ['pets', 'Pets', iconOf('wolf', '#8a7fc0'), 'P'], ['construir', 'Construir', 'build', 'C'], ['social', 'Social', 'recruit', 'G']];
const SOCIAL = [['grupo', 'Grupo', 'ally', '8'], ['presentear', 'Presentear', 'gift', '4'], ['recrutar', 'Recrutar', 'recruit', '5'], ['casar', 'Casar', 'heart', '6'], ['aliar', 'Alianças', 'ally', '7'], ['rei', 'Rei', 'crown', '9']];
$('skills').replaceChildren(...[0, 1, 2, 3].map(n => { const b = document.createElement('button'); b.id = 'sk' + n; b.append(document.createElement('i'), document.createElement('b'), document.createElement('small')); b.onclick = () => cmd('skill', n); return b; }));
function skillBar(u) { [0, 1, 2, 3].forEach(n => { const b = $('sk' + n), id = u && u.wp !== ESPADA && u.skills && u.skills[n], S_ = id && SKILLS[id], left = id ? Math.ceil((((u.cds || {})[id] || 0) - G.t) / 20) : 0; b.disabled = !S_ || left > 0; b.hidden = !S_; b.className = S_ ? 't' + S_[1] : ''; if (S_) setIcon(b.firstChild, id, skillIcon(id)); b.children[1].textContent = S_ ? S_[0] : 'Vazio'; b.lastChild.textContent = !S_ ? 'suba de nível' : left > 0 ? left + ' s' : TIER[S_[1]]; b.title = S_ ? `${S_[3]} (${'ZXVB'[n]})` : ''; }); }
function cmd(c, x = 0, y = 0) { if (net.guest) { net.out.push([++net.seqOut, c, x, y]); if (net.out.length > 8) net.out.shift(); pushInput(true); } else { const p = PL.get('eu'); if (p && p.q.length < 8) p.q.push([c, x]); } }
// ícone do botão Agir: espada (luta), machado (árvore), picareta (pedra/minério), estrela (terra corrompida)
const CTX_ICON = { berry: () => iconOf('berry', '#e8404f'), sword: () => iconOf('sword', '#e8eef7'), axe: () => iconOf('axe', '#c9d2e3'), pick: () => iconOf('pick', '#c9d2e3'), star: () => iconOf('star', '#ffe14a') };
function ctxIcon(u) {
  const i = at(u.x | 0, u.y | 0);
  if (near(u, Math.max(1.7, rangeOf(u)), w => hostile(u, w) && !isPrey(w.k))) return 'sword';
  if (tainted(i)) return 'star';
  if (typeof obraPerto === 'function' && obraPerto(u)) return 'pick';
  const tree = around(u, i, j => isTree(obj[j]) || obj[j] === OB.DARKTREE) >= 0, q = meInfo(), wood = (G.mis && G.mis.k === 'madeira') || (q && q.quest && q.quest.k === 'madeira');
  // mesma ordem do botão: missão de madeira corta antes; senão a moita com frutinhas vem primeiro
  if (!(wood && tree) && around(u, i, j => obj[j] === OB.BUSH && od[j] > 0 || obj[j] === OB.FARM && od[j] >= 200 && own[j] === u.v) >= 0) return 'berry';
  if (tree) return 'axe';
  if (around(u, i, j => obj[j] === OB.ROCK || obj[j] === OB.CRYSTAL || obj[j] === OB.ORE) >= 0) return 'pick';
  // água ao lado e nada mais para fazer: o botão vira pesca (bicho-peixe não conta como alvo)
  if (typeof aguaPerto === 'function' && aguaPerto(u) && !near(u, 1.6, w => isPrey(w.k) && w.k !== K.FISH) && around(u, i, j => obj[j] === OB.CHEST) < 0) return 'fish';
  return 'act';
}
let missOn = false; // painel de missões aberto pelo botão Missões
const actBtn = ([id, n, i, kk]) => { const b = toolBtn({ id: 'a-' + id, n, i: typeof i !== 'string' ? i : id === 'missoes' ? iconOf('shield', '#c9a25a') : id === 'heroica' ? iconOf('dash', '#bfe9ff') : S.icon[i] || S[i] }); b.title = `${n} (${kk})`; b.className = 'act'; b.removeAttribute('aria-pressed'); if (id === 'agir') { b.onclick = e => { if (!e.detail) agir(); }; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); if (!agir()) input.hold = 1; }; b.onpointerup = b.onpointercancel = () => input.hold = 0; } else b.onclick = () => id === 'aliar' || id === 'rei' ? diplomacyOpen() : id === 'loja' ? ($('shop').hidden ? openPane(meUnit() && (shopNear(meUnit()) || mageNear(meUnit()) || mercPerto(meUnit())) ? 'shop' : 'bag') : shop(false)) : id === 'social' ? social_() : id === 'pets' ? petsOpen() : id === 'arvore' ? ($('shop').hidden || pane !== 'tree' ? openPane('tree') : shop(false)) : id === 'missoes' ? missToggle() : cmd(id); return b; };
$('acts').replaceChildren(...ACTS.map(actBtn)); $('social').replaceChildren(...SOCIAL.map(actBtn));
function social_() { $('social').hidden = !$('social').hidden; if (!$('social').hidden) onlyOne('social'); }
$('cls').replaceChildren(...[0, 1, 2].map(n => { const d = document.createElement('div'), b = document.createElement('button'), up = document.createElement('button'); b.id = 'cl' + n; b.append(document.createElement('i'), document.createElement('b'), document.createElement('small')); b.onclick = () => cmd('classe', n); up.id = 'up' + n; up.className = 'up'; up.textContent = '+'; up.setAttribute('aria-label', 'Subir habilidade ' + (n + 1)); up.onclick = () => cmd('subir', n); d.append(b, up); return d; }));
function classBar(u) { const C = u && u.cls && CLASSES[u.cls]; $('cls').hidden = !C; if (!C) return; if (u.wp === ESPADA) return [0, 1, 2].forEach(n => { const b = $('cl' + n), left = Math.ceil(((u.ccd[n] || 0) - G.t) / 20); b.disabled = left > 0; setIcon(b.firstChild, 'esp' + n, iconOf(...[['skull', '#e8e0cc'], ['ghost', '#c23bff'], ['fire', '#ff4a5e']][n])); b.children[1].textContent = INVOCA[n][0]; b.lastChild.textContent = left > 0 ? left + ' s' : 'invocar'; b.title = `Invocar: ${INVOCA[n][0]} (${n + 1})`; $('up' + n).hidden = true; }); [0, 1, 2].forEach(n => { const b = $('cl' + n), r = u.rank[n], left = Math.ceil(((u.ccd[n] || 0) - G.t) / 20); b.disabled = !r || left > 0; setIcon(b.firstChild, u.cls + n, skillIcon(u.cls + n)); b.children[1].textContent = C.sk[n][0]; b.children[1].classList.toggle('estrela', n === (u.main || 0)); b.lastChild.textContent = !r ? `nível ${needLevel(n, 1, u.main)}` : left > 0 ? left + ' s' : 'grau ' + r; b.title = `${C.sk[n][1]} (${n + 1})`; $('up' + n).hidden = !(u.cp > 0 && r < MAXRANK && u.lvl >= needLevel(n, r + 1, u.main)); }); }
function shop(open = $('shop').hidden) { $('shop').hidden = !open; if (open) { onlyOne('shop'); hud(); } }
// ---- pets: animais invocados e companheiros que seguem você ----
const PET_KIND = { [K.SHEEP]: ['Ovelha', 'pelt', '#f2efe6'], [K.WOLF]: ['Lobo', 'wolf', '#9a9aa8'], [K.COW]: ['Vaca', 'pelt', '#8a5a3c'], [K.HEN]: ['Galinha', 'drop', '#f5d36a'], [K.HARE]: ['Lebre', 'pelt', '#c9b79a'], [K.DEER]: ['Veado', 'pelt', '#b5825a'], [K.BEAR]: ['Urso', 'pelt', '#6b4a2e'], [K.SKEL]: ['Esqueleto', 'skull', '#e8e0cc'], [K.SLIME]: ['Gosma', 'drop', '#8fd14f'], [K.OGRE]: ['Ogro', 'rock', '#8aa06a'], [K.DEMON]: ['Demônio', 'skull', '#e0324a'], [K.DRAGON]: ['Dragão', 'fire', '#e8404f'], [K.GHOST]: ['Fantasma', 'ghost', '#bfeaff'], [K.SPIDER]: ['Aranha', 'web', '#f0f0f0'], [K.BLACKWOLF]: ['Lobo sombrio', 'wolf', '#3a3450'], [K.SHARK]: ['Tubarão', 'fang', '#9fb8c8'], [K.SERPENT]: ['Serpente', 'drop', '#3fc0a8'], [K.FISH]: ['Peixe', 'drop', '#7fb8e8'], [K.BAT]: ['Morcego', 'spin', '#6a5a8a'], [K.GOLEM]: ['Golem', 'golem', '#b8a68a'] };
let petKey = '';
function petsOpen(open = $('pets').hidden) { $('pets').hidden = !open; petKey = ''; if (open) { onlyOne('pets'); petsPanel(meUnit()); } }
$('petx').onclick = () => petsOpen(false);
function petsPanel(u) {
  if ($('pets').hidden || !u) return;
  const mine = units.filter(w => w.hp > 0 && (w.ally === u.id || w.fol === u.id));
  const key = JSON.stringify(mine.map(w => [w.id, Math.round(w.hp), w.ally === u.id ? Math.ceil((w.ttl - G.t) / 20) : 0])); if (key === petKey) return; petKey = key;
  const rows = mine.length ? mine.map(w => { const info = PET_KIND[w.k] || ['Criatura', 'star', '#ffffff'], sum = w.ally === u.id, left = Math.max(0, Math.ceil((w.ttl - G.t) / 20)); return el('div', 'pet', iconEl(iconOf(info[1], info[2]), 26), el('div', '', el('b', '', w.fol === u.id ? (w.n || 'Companheiro') : info[0]), el('small', '', `Vida ${Math.max(1, Math.round(w.hp))} de ${Math.round(maxHp(w))}${sum ? ` · some em ${left} s` : ' · segue você'}`))); }) : [note('Nenhum pet agora. Use a habilidade Invocar, ou recrute alguém pelo botão Social, para ter companheiros.')];
  $('petrows').replaceChildren(...rows);
}
// ---- painel de alianças ----
let diploKey = '';
function diplomacyOpen(open = $('diplo').hidden) { $('diplo').hidden = !open; if (open) { onlyOne('diplo'); diploKey = ''; diploPanel(meUnit()); } }
$('diplox').onclick = () => diplomacyOpen(false);
function diploPanel(u) {
  if ($('diplo').hidden || !u) return; const me = u.k, king = isKing(u), dead = (meInfo() || {}).blood || {};
  const data = [0, 1, 2, 3].filter(r => r !== me).map(r => { const rel = Math.round(relOf(me, r)), war = atWar(me, r), ally = allied(me, r), chance = Math.round(Math.max(0, Math.min(1, (rel + stat(u, 5) * 1.5 + (king ? 20 : 0) + 20 - 45) / 20)) * 100); return { r, rel, war, ally, chance, near: !!envoy(u, r), dead: dead[r] || 0 }; });
  const C_ = G.central, reais = [0, 1, 2, 3].map(r => ['king', 'queen'].map(role => byId.get((!r && C_ ? C_ : G.realms[r])[role])));
  const key = JSON.stringify([me, data, king, u.lvl >= CLAIM_LVL, reais.map(p => p.map(w => w && [w.id, w.n])), [0, 1, 2, 3].map(r => repP(meInfo(), r))]); if (key === diploKey) return; diploKey = key;
  const rows = [note(`Seu povo: ${RACES[me].n}. A confiança vai de -100 a 100. Presentes, trocas, grupos e casamentos com outro povo aumentam a confiança.`), note('Aliados brigam menos, preferem trocar entre si e podem entrar em guerra para se defender.'), note(king ? 'Você é o rei: pode declarar guerra, exigir paz, romper alianças e mandar um mensageiro propor aliança de qualquer lugar.' : `Só o rei declara guerra. Matar ${KILL_WAR} pessoas de um povo em paz também começa uma.`)];
  if (!king && me) { const b = document.createElement('button'); b.id = 'claim'; b.textContent = u.lvl >= CLAIM_LVL ? 'Assumir o trono (só o campeão mais forte)' : `Disputar o trono pede nível ${CLAIM_LVL}`; b.disabled = u.lvl < CLAIM_LVL; b.onclick = () => cmd('trono'); rows.push(b); }
  const C = G.central, cv_ = C && vils.get(C.v);
  if (cv_) { const k = byId.get(C.king), q = byId.get(C.queen), t = document.createElement('p'); t.textContent = `${cv_.n}: rei ${C.king === u.id ? 'você' : k ? k.n : G.realms[0].volta_king ? faltaRei(G.realms[0].volta_king) : '—'}, rainha ${q ? q.n : G.realms[0].volta_queen ? faltaRei(G.realms[0].volta_queen) : '—'}`; rows.push(t);
  }
  rows.push(head('Sua reputação'), note(`Missões e moradores ajudados aumentam; ferir e matar diminuem. Respeitado (${FAC_MISSAO}) libera missões do povo, Herói (${FAC_ITEM}) libera o item exclusivo na loja dele, Procurado (${FAC_ODIO}) fecha tudo.`),
    ...[0, 1, 2, 3].map(r => { const c = Math.round(repP(meInfo(), r)); return note(`${RACES[r].n}: ${nomeRep(c)} (${c}). Item: ${JEWELRY.find(j => j.fac === r).n}`); }));
  rows.push(head('Reis e rainhas'));
  reais.forEach((par, r) => { if (!par[0] && !par[1]) return; const box = document.createElement('div'); box.className = 'reais'; box.append(note(RACES[r].n));
    par.forEach((w, i) => { if (!w) return; const b = document.createElement('button'); b.textContent = `${i ? 'Rainha' : 'Rei'} ${w.n}`; b.disabled = !r || !!net.guest && r !== me; b.title = r ? 'Trocar o nome' : 'Fixos em todos os mundos'; b.onclick = () => pedirNome(w); box.append(b); });
    rows.push(box); });
  for (const d of data) {
    const box = document.createElement('div'); box.className = 'ally ' + (d.war ? 'war' : d.ally ? 'yes' : ''); const top = document.createElement('div'), name = document.createElement('b'), tag = document.createElement('em'); name.textContent = RACES[d.r].n; tag.textContent = d.war ? 'Em guerra' : d.ally ? 'Aliados' : 'Em paz'; top.append(pic(U(d.r)), name, tag);
    const bar = document.createElement('div'), fill = document.createElement('i'); bar.className = 'trust'; fill.style.width = (d.rel + 100) / 2 + '%'; bar.append(fill); bar.title = `Confiança ${d.rel}`;
    const txt = document.createElement('small'); txt.textContent = `Confiança ${d.rel}. ` + (d.ally ? 'A aliança acaba se cair abaixo de 8.' : d.chance ? `Chance de aceitar: ${d.chance}%.` : 'Ainda não aceitam. Ganhe mais confiança.');
    box.append(top, bar, txt);
    if (d.dead) { const s = document.createElement('small'); s.textContent = `Você matou ${d.dead} deles. Com ${KILL_WAR} começa a guerra.`; box.append(s); }
    if (king) for (const [c, label, on] of [['guerra', 'Declarar guerra', !d.war], ['paz', 'Exigir paz', d.war], ['romper', 'Romper aliança', d.ally]]) if (on) { const b = document.createElement('button'); b.id = c + d.r; b.className = 'king'; b.textContent = label; b.onclick = () => cmd(c, d.r + 1); box.append(b); }
    if (!d.ally) { const b = document.createElement('button'); b.id = 'prop' + d.r; const far = !d.near && king; b.textContent = far ? (d.war ? 'Mensageiro: paz e aliança' : 'Mensageiro: propor aliança') : !d.near ? `Chegue perto de um dos ${RACES[d.r].n}` : d.war ? 'Propor paz e aliança' : 'Propor aliança'; b.disabled = !d.near && !king; b.onclick = () => cmd(far ? 'pacto' : 'aliar', d.r + 1); box.append(b); }
    rows.push(box);
  }
  $('drows').replaceChildren(...rows);
}
function pedirNome(w) {
  const d = document.createElement('section'), t = document.createElement('p'), i = document.createElement('input'), ok = document.createElement('button'), no = document.createElement('button');
  d.id = 'nomedlg'; d.className = 'box'; t.textContent = 'Novo nome'; i.value = w.n; i.maxLength = 14; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); };
  ok.textContent = 'Salvar'; ok.onclick = () => { if (i.value.trim()) cmd('nome', `${w.id}:${i.value.trim()}`); d.remove(); }; no.textContent = 'Cancelar'; no.onclick = () => d.remove();
  d.append(t, i, ok, no); ($('diplo').closest('dialog') || $('app')).append(d); i.focus();
}
let bagKey = '', pane = 'bag';
const itemText = it => it.t === 'j' ? `${JEWELRY[it.i].slot === 'n' ? 'Colar' : 'Anel'}: ${JEWELRY[it.i].mod.map((v, s) => v ? `${STATS[s][1].toLowerCase()} ${v > 0 ? '+' : ''}${v}` : '').filter(Boolean).join(', ')}` : it.t === 'w' ? `${WEAPONS[it.i].myth ? `Mítica. ${WEAPONS[it.i].d}. ` : ''}Ataque +${WEAPONS[it.i].atk}${WEAPONS[it.i].range ? ', ataca de longe' : ''}${WEAPONS[it.i].magic ? ', usa inteligência' : ''}` : it.t === 'a' ? `Defesa +${ARMORS[it.i].def}${(ARMORS[it.i].mod || []).map((v, i) => v ? `, ${STATS[i][1].toLowerCase()} ${v > 0 ? '+' : ''}${v}` : '').join('')}` : it.t === 'm' ? 'Material. Serve para vender e para poções' : POCOES[it.i || 0].d;
function compare(u, it) { if (it.t !== 'w' && it.t !== 'a') return ''; const list = it.t === 'w' ? WEAPONS : ARMORS, key = it.t === 'w' ? 'atk' : 'def', cur = list[(it.t === 'w' ? u.wp : u.ar) || 0][key], d = list[it.i][key] - cur; return `${it.t === 'w' ? 'Ataque' : 'Defesa'} ${list[it.i][key]} (seu: ${cur}). ` + (d > 0 ? `Melhor (+${d})` : d < 0 ? `Mais fraco (${d})` : 'Igual ao seu'); }
const head = text => { const h = document.createElement('h3'); h.textContent = text; return h; };
const note = text => { const p = document.createElement('p'); p.textContent = text; return p; };
function row_(box, o) { for (const [a, b] of Object.entries(o)) { const d = document.createElement('div'), s = document.createElement('span'), e = document.createElement('b'); s.textContent = a; e.textContent = b; d.append(s, e); box.append(d); } }
let chosen = null;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const otherNear = u => units.some(w => (w.pl || w.av) && w.id !== u.id && w.k < 4 && dist(u.x, u.y, w.x, w.y) < 5);
const itemPrice = it => ((it.t === 'w' ? WEAPONS : it.t === 'a' ? ARMORS : it.t === 'j' ? JEWELRY : [])[it.i] || {}).price || 0;
function slot(item, id, key, label) {
  const b = el('button', 'slot' + (chosen === key ? ' on' : '') + (item && itemPrice(item) >= 900 ? ' legend' : '')); b.type = 'button'; b.id = id; b.setAttribute('aria-label', item ? `${label ? label + ': ' : ''}${itemName(item)}` : label || 'Espaço vazio'); b.disabled = !item;
  if (item) { b.append(iconEl(itemIcon(item), 30)); if (item.n > 1) b.append(el('em', '', String(item.n))); else if (item.req > 1) b.append(el('em', '', `N${item.req}`)); b.onclick = () => { chosen = key; bagKey = ''; hud(); }; }
  if (label) b.append(el('small', '', label)); return b;
}
function itemDetail(item, extra, buttons) {
  const d = el('div', '', el('b', '', itemName(item) + (item.n > 1 ? ` ×${item.n}` : ''))); d.id = 'ivdet'; for (const l of [itemText(item), item.req > 1 ? `Saque: pede nível ${item.req}` : '', ...extra].filter(Boolean)) d.append(el('small', '', l));
  const acts = el('div', 'acts'); for (const [label, fn, off, bid] of buttons) { const b = el('button', '', label); b.type = 'button'; b.id = bid; b.disabled = !!off; b.onclick = fn; acts.append(b); } d.append(acts); return d;
}
// o boneco com a roupa e a arma que estão equipadas
function figure(u) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 24; c.height = 26; c.id = 'ivfig'; const f = (u.ar ? S.gear[u.k][u.ar] : u.mix >= 0 && S.mix[u.k][u.mix] || S.unit[u.k])[0], x = 12, y = 23, h = f.height, A = u.ar ? ARMORS[u.ar] : null;
  lookBack(g, u, x, y, false); g.drawImage(f, x - (f.width >> 1), y - h + 2); lookFront(g, u, x, y, false);
  if (A && A.helm) g.drawImage(S.helm[A.helm], x - 4, y - h + 1 - (A.helm === 'hat' || A.helm === 'dragon' ? 3 : 1)); else if (G.realms[u.k].king === u.id || isRoyal(u) || reiMenor(u)) g.drawImage(S.crown, x - 3, y - h - 1);
  if (u.wp && S.wp[u.wp]) { const s = S.wp[u.wp]; g.drawImage(s, x + 3, y - 4 - (s.height >> 1) - 1); }
  return c;
}
function liveRows(p, u) {
  const box = $('ivlive'); if (!box) return; const mate = u.mate && byId.get(u.mate), v = vils.get(u.v); box.replaceChildren();
  row_(box, { 'Saúde': `${Math.max(1, Math.round(u.hp))} de ${Math.round(maxHp(u))}`, ...sheet(p, u), 'Vila': v ? v.n : 'nenhuma', 'Casamento': mate ? `${mate.n || 'sim'} (${RACES[mate.k].sg})` : 'solteiro', ...((u.skills && u.skills.length) || u.sk ? { 'Poderes': (u.skills || [u.sk]).filter(Boolean).map(s => SKILLS[s][0]).join(', ') } : {}), 'Vitórias': u.kills || 0, ...(u.buff ? { [u.buff.good ? 'Bênção' : 'Maldição']: u.buff.n } : {}), ...Object.fromEntries((u.story || []).slice(-4).map(([y, t]) => [`Ano ${y + ORIGEM} d.C.`, t])) });
}
// poções: o mago vende; a alquimia fabrica em qualquer lugar
MAT_ICON[ERVA] = ['drop', '#5fae45']; MAT_ICON[COGU] = ['bag', '#d9694f']; MAT_ICON[PERG] = ['pelt', '#f4e3b0']; MAT_ICON[PEROLA] = ['gem', '#7a5ad0']; MAT_ICON[ARTEFATO] = ['rock', '#d9a441']; MAT_ICON[CHAVE] = ['bag', '#a04dff'];
let alqOpen = false;
function potionBox(k, lines, label, fn, off, id) { const d = itemDetail({ t: 'p', i: k }, lines, [[label, fn, off, id]]); d.prepend(iconEl(iconOf('potion', POCOES[k].col), 32)); d.id = 'box-' + id; d.className = 'ivbox'; return d; }
const mageShop = p => [...tarotPane(p, meUnit()), ...mageLessons(p, meUnit()), head('Poções do mago'), ...POCOES.map((P, k) => potionBox(k, [`${P.price} de ouro`], 'Comprar', () => { cmd('pmago', k); bagKey = ''; }, p.gold < P.price, 'pm' + k))];
function alchemy(p) { // sessão própria (aba Alquimia): lista de receitas
  return [head('Alquimia'), note('Converse com o Alquimista perto de uma capital para fabricar poções. Beba as poções pela mochila.')];
}
function inventory(p, u, have, near) {
  if (typeof chosen === 'number' && !have[chosen]) chosen = null;
  if (chosen === 'w' && !u.wp || chosen === 'a' && !u.ar || chosen === 'n' && !u.nk || chosen === 'r' && !u.rg || typeof chosen === 'string' && chosen.startsWith('s:')) chosen = null;
  const rows = [], who = el('div', 'who', el('b', '', u.n || raceName(u)), el('small', '', `${raceName(u)}${u.cls ? ', ' + CLASSES[u.cls].n.toLowerCase() : ''}, ${roleOf(u).toLowerCase()} nível ${u.lvl}, ${Math.floor(u.age)} anos`), el('small', '', `Personalidade: ${(TRAITS[u.trait] || ['...'])[0].toLowerCase()}`));
  const worn = el('div', 'worn', slot(u.ar ? { t: 'a', i: u.ar } : null, 'eqa', 'a', 'Armadura'), slot(u.wp ? { t: 'w', i: u.wp } : null, 'eqw', 'w', 'Arma'), slot(u.nk ? { t: 'j', i: u.nk - 1 } : null, 'eqn', 'n', 'Colar'), slot(u.rg ? { t: 'j', i: u.rg - 1 } : null, 'eqr', 'r', 'Anel'));
  const stats = el('div', 'ivstats'); STATS.forEach(([, n], i) => { const d = el('div', '', el('span', '', n), el('b', '', String(stat(u, i)))); d.lastChild.id = 'iv' + i; if (u.pts) { const b = el('button', '', '+'); b.type = 'button'; b.id = `st${i}p`; b.setAttribute('aria-label', 'Aumentar ' + n); b.onclick = () => { cmd('ponto', i); bagKey = ''; hud(); }; d.append(b); } stats.append(d); });
  rows.push(who, head('Equipamentos e atributos'), el('div', 'doll', worn, figure(u), stats)); if (u.pts) rows.push(note(`${u.pts} pontos para gastar`));
  rows.push(head(`Mochila (${have.length} de ${bagMax(p)})`));
  rows.push(el('div', 'grid', ...Array.from({ length: bagMax(p) }, (_, k) => slot(have[k] || null, 'slot' + k, k))));
  if (['w', 'a', 'n', 'r'].includes(chosen)) rows.push(itemDetail({ w: { t: 'w', i: u.wp || 0 }, a: { t: 'a', i: u.ar || 0 }, n: { t: 'j', i: (u.nk || 1) - 1 }, r: { t: 'j', i: (u.rg || 1) - 1 } }[chosen], ['Vestindo agora'], []));
  else if (chosen !== null) { const k = chosen, it = have[k], acts = []; if (it.t === 'w' || it.t === 'a' || it.t === 'j') acts.push([it.req > u.lvl ? `Vestir (precisa de nível ${it.req})` : 'Vestir', () => { cmd('equipar', k); chosen = null; }, it.req > u.lvl, 'eq' + k]); if (it.t === 'p') acts.push([u.hp >= maxHp(u) * .95 ? 'Beber (vida cheia)' : 'Beber', () => cmd('usar', k), !it.i && u.hp >= maxHp(u) * .95, 'use' + k]); const s = compraMais(u); if (near || it.t === 'm' && s.has(it.i)) acts.push([`Vender por ${precoVenda(s, it)}`, () => cmd('vender', k), false, 'sell' + k]); rows.push(itemDetail(it, [compare(u, it), near || it.t === 'm' && s.has(it.i) ? (it.t === 'm' && s.has(it.i) ? 'Comprador certo: paga mais.' : '') : 'Para vender, chegue perto da barraca de uma vila.'], acts)); }
  else rows.push(note(have.length ? 'Toque num item para ver o que ele faz e depois escolher Vestir, Beber ou Vender. "N3" quer dizer que o item pede nível 3.' : 'Vazio. Monstros deixam materiais, baús dão equipamentos, veios dão minérios e a loja vende o resto.'));
  if (typeof chosen === 'number' && have[chosen] && otherNear(u)) {
    const k = chosen, it = have[k], give = (label, mode) => { const b = el('button', 'wide', label); b.type = 'button'; b.id = 'of' + mode; b.onclick = () => { cmd('oferta', k + 100 * mode); chosen = null; bagKey = ''; }; return b; };
    rows.push(head('Jogador ou aventureiro por perto'), give('Dar de presente', 0), give(`Vender por ${sellPrice(it)} de ouro`, 1), give(`Vender por ${sellPrice(it) * 2} de ouro`, 2), give('Propor troca', 3));
    if (p.ask && p.ask.kind === 'troca') { const b = el('button', 'wide', `Dar em troca de ${itemName(p.ask.it)}`); b.type = 'button'; b.id = 'swap'; b.onclick = () => { cmd('trocar', k); chosen = null; bagKey = ''; }; rows.push(b); }
  }
  const sm = compraMais(u), vende = have.filter(it => it.t === 'm' && it.i !== PERG && (near || sm.has(it.i)));
  if (vende.length) { const b = el('button', 'wide', `Vender todos os materiais por ${vende.reduce((g, it) => g + precoVenda(sm, it) * it.n, 0)}`); b.type = 'button'; b.id = 'sellall'; b.onclick = () => cmd('vendertudo'); rows.push(b); }
  const camp = el('button', 'wide', `Montar acampamento (${CAMP_PRICE} de ouro)`); camp.type = 'button'; camp.id = 'camp'; camp.disabled = p.gold < CAMP_PRICE; camp.onclick = () => { cmd('acampar'); bagKey = ''; };
  rows.push(camp);
  const live = el('div', 'ivlive'); live.id = 'ivlive'; rows.push(head('Ficha'), live);
  return rows;
}
// todas as habilidades que você tem: toque para equipar ou tirar
function skillList(u) {
  return el('div', 'sklist', ...(u.known || u.skills || []).map((id, k) => { const b = el('button', 'skchip' + ((u.skills || []).includes(id) ? ' on' : ''), iconEl(skillIcon(id), 26), SKILLS[id][0]); b.type = 'button'; b.id = 'wear' + k; b.onclick = () => { cmd('vestir', k); bagKey = ''; }; return b; }));
}
function skillTree(u) {
  if (!u.cls) return [note('Sem classe.')];
  const rows = [note(`${CLASSES[u.cls].n}, nível ${u.lvl}. Pontos: ${Math.max(0, treePoints(u))}. Toque numa habilidade para ver.`)];
  const g = typeof chosen === 'string' && chosen.startsWith('t:') ? +chosen.slice(2) : null;
  if (g !== null) { const n = TREE[u.cls][g], S_ = SKILLS[n.id], no = treeBlock(u, g), d = el('div', '', el('b', '', S_[0])); d.id = 'ivdet'; for (const l of [S_[3], `Recarga: ${S_[2]} s`, `Custa ${TREE_COST[n.row]} ponto${n.row ? 's' : ''}, pede nível ${TREE_LVL[n.row]}`]) d.append(el('small', '', l));
    if ((u.known || []).includes(n.id)) { const L = skLv(u, n.id), ub = el('button', '', L < LVMAX ? `Subir para o nível ${L + 1} (${L} ponto${L > 1 ? 's' : ''})` : 'Nível máximo'); ub.type = 'button'; ub.id = 'upskill'; ub.disabled = L >= LVMAX; ub.onclick = () => { cmd('nivelar', g); bagKey = ''; }; d.append(el('small', '', `Nível ${L} de ${LVMAX}: mais dano e duração, invocações mais fortes`), el('div', 'acts', ub)); }
    else { const b = el('button', '', no || 'Aprender'); b.type = 'button'; b.id = 'learn'; b.disabled = !!no; b.onclick = () => { cmd('aprender', g); bagKey = ''; }; d.append(el('div', 'acts', b)); }
    rows.push(d); }
  for (let r = 0; r < 5; r++) rows.push(head(`Fileira ${r + 1}: nível ${TREE_LVL[r]}, ${TREE_COST[r]} ponto${r ? 's' : ''}`), el('div', 'tree', ...TREE[u.cls].slice(r * 3, r * 3 + 3).map((n, i) => { const k = r * 3 + i; const has = (u.known || []).includes(n.id), no = treeBlock(u, k), b = el('button', 'node' + (has ? ' has' : no && no !== 'Sem pontos. Suba de nível' ? ' lock' : '') + (g === k ? ' on' : ''), iconEl(skillIcon(n.id), 26), el('span', '', n.name), el('small', '', has ? 'Aprendida · ' + skLv(u, n.id) : no ? 'Bloqueada · N' + TREE_LVL[n.row] : 'Disponível')); b.type = 'button'; b.id = 'node' + k; b.setAttribute('aria-pressed', g === k); b.title = has ? 'Aprendida' : no || 'Disponível para aprender'; b.onclick = () => { chosen = 't:' + k; bagKey = ''; hud(); }; return b; })));
  rows.push(head('Equipadas (até 4)'), skillList(u));
  return rows;
}
function mercShop(p, u) {
  if (!mercPerto(u)) return [];
  const list = G.mer.it, c = typeof chosen === 'string' && chosen.startsWith('m:') ? +chosen.slice(2) : 0;
  const rows = [head(`Mercador viajante (vai embora em ${Math.max(1, Math.ceil((G.mer.f - G.t) / 1200))} min)`)];
  if (!list.length) return [...rows, note('Vendi tudo. Volte na próxima visita.')];
  rows.push(el('div', 'grid', ...list.map(k => slot(mercItem(k), 'merc' + k, 'm:' + k))));
  if (list.includes(c)) { const it = mercItem(c), price = mercPreco(c); rows.push(itemDetail(it, [compare(u, it), `${price} de ouro`], [['Comprar', () => { cmd('merc', c); bagKey = ''; }, p.gold < price, 'mbuy']])); }
  return rows;
}
function store(p, u, near) {
  // a compra da mochila fica sempre visível (o clique só funciona perto da barraca, em buyPack)
  const next = PACKS[p.up || 0], pack = [];
  if (next) { const b = el('button', '', `${next[0]}: +6 espaços por ${next[1]} de ouro`); b.type = 'button'; b.id = 'pack'; b.disabled = p.gold < next[1]; b.onclick = () => { cmd('mochila'); bagKey = ''; }; b.prepend(iconEl(iconOf('bag', '#a5703c'), 22)); pack.push(head('Mochila maior'), b); }
  const mage = mageNear(u), merc = mercShop(p, u);
  if (!near) return mage || merc.length ? [...merc, ...(mage ? mageShop(p) : [])] : [note('Você está longe de uma loja. Procure a barraca listrada perto do centro de uma vila amiga, ou a torre do mago, que vende poções e ensina feitiços.'), ...pack];
  const goods = [['p', 0], ...WEAPONS.map((w, i) => w.price ? ['w', i] : null), ...ARMORS.map((a, i) => a.price ? ['a', i] : null), ...JEWELRY.map((j, i) => ['j', i])].filter(q => q && sells(shopNear(u), ...q, meInfo())), rows = [];
  const price = ([t, i]) => Math.round((t === 'p' ? POTION : t === 'j' ? JEWELRY[i].price : (t === 'w' ? WEAPONS : ARMORS)[i].price) * fatorCompra(shopNear(u), u));
  // pá e picareta têm aba própria, logo depois da mochila; as outras armas vêm depois
  const grupo = q => q[0] === 'w' && WEAPONS[q[1]].tool ? 'f' : q[0];
  for (const [type, title] of [['f', 'Ferramentas'], ['p', 'Poções'], ['w', 'Armas'], ['a', 'Armaduras'], ['j', 'Colares e anéis']]) { const part = goods.filter(q => grupo(q) === type); if (part.length) rows.push(head(title), el('div', 'grid', ...part.sort((x, y) => price(x) - price(y)).map(([t, i]) => slot({ t, i, n: 1 }, `shop-${t}${i}`, `s:${t}:${i}`)))); }
  const c = typeof chosen === 'string' && chosen.startsWith('s:') ? [chosen[2], +chosen.slice(4)] : null, g = c && sells(shopNear(u), ...c, meInfo()) ? c : null;
  const own_ = STOCK[shopNear(u).r];
  if (g) { const [t, i] = g, item = { t, i }, have = jaTem(p, u, t, i); rows.unshift(itemDetail(item, [compare(u, item), have ? 'Você já tem este item' : `${price(g)} de ouro`], [[have ? 'Já tem' : 'Comprar', () => t === 'p' ? cmd('pocao') : t === 'j' ? cmd('joia', i) : cmd(t === 'w' ? 'comprar' : 'armadura', i), have || p.gold < price(g),t === 'p' ? 'pot' : t === 'j' ? 'jw' + i : (t === 'w' ? 'buy' : 'arm') + i]])); }
  else rows.unshift(note('Toque num item para ver o preço e comprar.'));
  rows.unshift(note(`${own_ ? own_.n : 'Loja da cidade'}. Cada povo vende itens diferentes.`));
  rows.unshift(...merc, ...pack);
  if (mage) rows.push(...mageShop(p));
  return rows;
}
// a ficha do item tocado vai para logo abaixo da linha dele (no celular, cai na linha de baixo)
function placeDetail(box) {
  const d = box.querySelector('#ivdet'), on = box.querySelector('.slot.on, .node.on'); if (!d || !on) return;
  let anc = on; while (anc.parentElement && anc.parentElement !== box) anc = anc.parentElement;
  if (anc === box || !anc.parentElement) return;
  if (anc.classList.contains('grid') || anc.classList.contains('tree')) {
    const kids = [...anc.children], y = on.offsetTop; let last = kids.indexOf(on); kids.forEach((k, i) => { if (k.offsetTop === y) last = Math.max(last, i); });
    const rest = el('div', anc.className); rest.append(...kids.slice(last + 1)); anc.after(d); if (rest.childNodes.length) d.after(rest);
  } else anc.after(d);
}
function bag(p, u) {
  if ($('shop').hidden || !u) return; const have = p.bag || [], near = !!shopNear(u), key = JSON.stringify([pane === 'aventuras' && [p.ad && { ...p.ad, px: 0, py: 0, pe: 0, mt: Object.keys(p.ad.mt || {}).map(k => afinMont(p, k)) }, ferreiroPerto(u) ? 1 : 0, noX(p, u)], pane, near, have, u.id, u.wp, u.ar, Math.floor(p.gold), p.up, (shopNear(u) || {}).r, !!otherNear(u), p.ask && p.ask.kind, u.hp < maxHp(u) * .95, u.pts, u.st, u.lvl, u.trait, chosen, isKing(u), u.skills, u.known, u.cls, mageNear(u), magoCentral(u), p.tarot && p.tarot.n, mercPerto(u) && G.mer.it, alqOpen, [...compraMais(u)], p.mago, p.magoQ, p.prof, p.ofs, p.forja, p.encanto, p.pets, p.pet, p.ordem, (p.best || []).length]);
  $('cme').hidden = pane !== 'bag';
  if (key !== bagKey) {
    bagKey = key; for (const k of ['bag', 'shop', 'tree', 'alq', 'of', 'av', 'best']) $('tab-' + k).setAttribute('aria-pressed', pane === { bag: 'bag', shop: 'shop', tree: 'tree', alq: 'alquimia', of: 'oficios', av: 'aventuras', best: 'bestiario' }[k]); $('money').textContent = `Seu ouro: ${Math.floor(p.gold)}`;
    // se uma aba der erro, não deixa o conteúdo da aba anterior na tela
    try { $('wares').replaceChildren(...(pane === 'bag' ? inventory(p, u, have, near) : pane === 'tree' ? skillTree(u) : pane === 'alquimia' ? alchemy(p) : pane === 'oficios' ? oficiosPane(p, u) : pane === 'aventuras' ? aventurasPane(p, u) : pane === 'bestiario' ? bestPane(p) : store(p, u, near))); } catch (e) { console.error(e); $('wares').replaceChildren(note('Não foi possível abrir esta aba.')); }
    placeDetail($('wares'));
  }
  if (pane === 'bag') liveRows(p, u);
}
function openPane(name) { $('diplo').hidden = true; if (pane !== name) chosen = null; pane = name; bagKey = ''; shop(true); }
$('tab-bag').onclick = () => openPane('bag'); $('tab-shop').onclick = () => openPane('shop'); $('tab-tree').onclick = () => openPane('tree');
$('tab-alq').onclick = () => openPane('alquimia'); $('tab-of').onclick = () => openPane('oficios'); $('tab-av').onclick = () => openPane('aventuras'); $('tab-best').onclick = () => openPane('bestiario');
$('shopx').onclick = () => shop(false);
// botão de poção (ao lado do Social): toque bebe a principal; segurar abre as outras
let mainPot = 0; try { mainPot = +localStorage.getItem('sandbox-pocao') || 0; } catch { }
if (!POCOES[mainPot]) mainPot = 0;
$('acts').append($('qpot'));
const qmenu = el('div', 'box'); qmenu.id = 'qmenu'; qmenu.hidden = true; $('acts').append(qmenu);
const potsOf = (p, k) => ((p && p.bag) || []).reduce((g, it) => g + (it.t === 'p' && (it.i || 0) === k ? it.n : 0), 0);
function openPots() {
  const p = meInfo(); qmenu.replaceChildren(...POCOES.map((P, k) => { const b = el('button', k === mainPot ? 'on' : '', iconEl(iconOf('potion', P.col), 22), `${P.n.replace('Poção de ', '')} ×${potsOf(p, k)}`); b.type = 'button'; b.id = 'qp' + k; b.onclick = () => { mainPot = k; try { localStorage.setItem('sandbox-pocao', k); } catch { } qmenu.hidden = true; panels(); hud(); }; return b; })); qmenu.hidden = false;
}
let potHold = 0, potHeld = false;
$('qpot').onpointerdown = () => { potHeld = false; clearTimeout(potHold); potHold = setTimeout(() => { potHeld = true; openPots(); }, 450); };
$('qpot').onpointerup = $('qpot').onpointercancel = $('qpot').onpointerleave = () => clearTimeout(potHold);
$('qpot').oncontextmenu = e => e.preventDefault();
$('qpot').onclick = () => { if (potHeld) { potHeld = false; return; } if (!qmenu.hidden) { qmenu.hidden = true; return; } const p = meInfo(), k = p && (p.bag || []).findIndex(it => it.t === 'p' && (it.i || 0) === mainPot); if (k >= 0) cmd('usar', k); else toast(`Sem ${POCOES[mainPot].n.toLowerCase()}. Segure o botão para escolher outra`); };
addEventListener('pointerdown', e => { if (!qmenu.hidden && !e.target.closest('#qmenu, #qpot')) qmenu.hidden = true; });
// Social: arrastar o botão para o lado abre as outras funções
{ const b = $('tool-a-social'), tap = b.onclick; let x0 = null, swiped = false; b.style.touchAction = 'none';
  b.onpointerdown = e => { x0 = e.clientX; swiped = false; b.setPointerCapture(e.pointerId); };
  b.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 20) { swiped = true; if ($('social').hidden) social_(); } x0 = null; };
  b.onclick = e => { if (swiped) { swiped = false; return; } tap(e); }; }
$('cleave').onclick = () => { sel = null; card(); $('leave').onclick(); };
$('cmenu').onclick = () => { sel = null; card(); $('new').onclick(); };
$('mecard').onclick = () => { if (!meUnit()) return; if (!$('shop').hidden && pane === 'bag') shop(false); else openPane('bag'); };
const sheet = (p, u) => ({ [usesMana(u) ? 'Mana' : 'Energia']: `${Math.floor(mpOf(u))} de ${maxMp(u)}`, 'Fome': u.hun > 100 ? 'muita' : u.hun > 55 ? 'um pouco' : 'nenhuma', 'Experiência': `${Math.floor(u.xp)} de ${Math.floor(xpNeed(u.lvl))}`, 'Ouro': Math.floor(p.gold), ...(p.quest ? { 'Missão': questText(p.quest) } : {}), 'Legado': `${Math.floor(p.score)}, vida ${p.lives}` });
// Grupo compacto: uma linha por aliado. Preserva o estado aberto e a rolagem.
let hudAlvosGrupo = [];
function renderHudTeam(members) {
  hudAlvosGrupo = members.filter(row => row[3] && Number.isFinite(row[4]) && Number.isFinite(row[5])).map(row => [row[4], row[5]]);
  const box = $('team');
  if (!members.length) { if (box.firstChild) box.replaceChildren(); return; }
  let panel = box.firstElementChild;
  if (!panel) {
    panel = document.createElement('details'); panel.open = perfilControles().modo !== 'basico';
    const summary = el('summary', 'team-summary', 'Grupo'), list = el('div', 'team-list');
    panel.append(summary, list); box.replaceChildren(panel);
  }
  const summary = panel.firstElementChild, list = panel.lastElementChild;
  const title = 'Grupo · ' + members.length;
  if (summary.textContent !== title) summary.textContent = title;
  const sig = JSON.stringify(members.map(row => row.slice(0, 3)));
  if (list.dataset.sig === sig) return;
  list.dataset.sig = sig;
  const scroll = list.scrollTop;
  list.replaceChildren(...members.map(([n, c, hp]) => {
    const pct = Math.max(0, Math.min(100, Number(hp) || 0));
    const name = el('span', 'team-name', n), bar = el('span', 'team-hp'), fill = el('i', '');
    name.title = n + (CLASSES[c] ? ' · ' + CLASSES[c].n : '');
    bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', 'Vida ' + Math.round(pct) + '%'); fill.style.width = pct + '%'; bar.append(fill);
    return el('div', 'team-member', name, bar);
  }));
  list.scrollTop = scroll;
}
function hud() {
  if (mode !== 'aventura') return; const p = meInfo(), u = meUnit(); if (!p) return;
  if (p.n !== msgN) { if (p.msg) toast(p.msg); msgN = p.n; }
  const a = p.ask && p.ask.t > G.t ? p.ask : null; $('ask').hidden = !a; if (a) $('asktext').textContent = a.kind === 'item' ? `${a.name} oferece ${itemName(a.it)} ${a.price ? `por ${a.price} de ouro` : 'de graça'}` : a.kind === 'bebe' ? `${a.name} quer ter um bebê com você` : a.kind === 'troca' ? `${a.name} quer trocar ${itemName(a.it)}. Abra o Inventário, toque num item e use "Dar em troca"` : `${a.name} ${a.kind === 'casar' ? 'quer casar com você' : 'convidou você para o grupo'}`;
  $('askyes').hidden = !!a && a.kind === 'troca';
  $('mename').textContent = u ? 'Personagem' : p.dead ? 'Caído' : 'Renascendo…'; $('cleave').textContent = net.room ? 'Sair da sala' : 'Deixar o herói'; $('mepts').hidden = !(u && u.pts); if (u && u.pts) $('mepts').textContent = `+${u.pts}`;
  const w = (i, v) => $(i).style.width = Math.max(0, Math.min(100, v)) + '%'; w('bhp', u ? u.hp / maxHp(u) * 100 : 0); w('bmp', u ? mpOf(u) / maxMp(u) * 100 : 0); w('bxp', u ? u.xp / xpNeed(u.lvl) * 100 : 0); $('nvl').textContent = u ? 'Nível ' + u.lvl : ''; $('xpbar').setAttribute('aria-label', u ? `Experiência, nível ${u.lvl}` : 'Experiência'); $('vida').setAttribute('aria-label', u ? `Vida ${Math.round(u.hp)} de ${Math.round(maxHp(u))}` : 'Vida'); $('mana').setAttribute('aria-label', u && usesMana(u) ? 'Mana' : 'Energia'); $('bmp').className = u && usesMana(u) ? 'mana' : 'energia';
  const pots = potsOf(p, mainPot), pk = mainPot + ':' + pots; if ($('qpot').dataset.k !== pk) { $('qpot').dataset.k = pk; $('qpot').replaceChildren(iconEl(iconOf('potion', POCOES[mainPot].col), 22), ` ×${pots}`); $('qpot').title = POCOES[mainPot].n + ' (segure para escolher)'; }
  $('tool-a-heroica').hidden = !u; const h = $('tool-a-heroica'); h.disabled = p.cd2 > 0; h.lastChild.textContent = p.cd2 > 0 ? Math.ceil(p.cd2 / 20) + ' s' : 'Esquiva'; h.title = `${ESQUIVA[1]} (R)`;
  { const wp = (u && u.wp) || 0, txt = `${Math.floor(p.gold || 0)} de ouro`, k = wp + txt; if ($('purse').dataset.k !== k) { $('purse').dataset.k = k; $('purse').replaceChildren(iconEl(itemIcon({ t: 'w', i: wp }), 20), txt); $('purse').title = `Arma: ${WEAPONS[wp].n}`; } } diploPanel(u); petsPanel(u); bag(p, u); classBar(u); renderHudTeam(p.team || []);
  skillBar(u); $('tool-a-loja').lastChild.textContent = u && (shopNear(u) || mageNear(u) || mercPerto(u)) ? 'Loja' : 'Mochila';
  const e = $('tool-a-especial'); if (e) { e.disabled = p.cd > 0; e.lastChild.textContent = p.cd > 0 ? Math.ceil(p.cd / 20) + ' s' : 'Especial'; if (u) e.title = `${RACES[u.k].sk}: ${RACES[u.k].skd} (Q)`; }
}
function godUse(id, x, y) { const base = id.split(':')[0]; if (!(base in COOL)) return; if (mode === 'deus') { const no = evilBlock(base, x, y); if (no) return no !== 'x' && toast(no); } if (net.guest) { if ((G.cool[base] || 0) > G.t) return; G.cool[base] = G.t + espera(base) * 20; cmd(id, x, y); } else if (godCast(id, x, y)) stepFx(); cooldowns(); }
function cooldowns() { if (mode !== 'deus') return; for (const b of $('tools').children) { const id = b.id.slice(5), left = Math.ceil(((G.cool[id] || 0) - G.t) / 20); if (!(id in COOL)) continue; b.disabled = left > 0; b.lastChild.textContent = left > 0 ? left + ' s' : TOOL_NAMES[id]; } }
// o Rei do Mal começa olhando para o próprio castelo
function toEvil() { if (G.evil) { cam.x = G.evil.x * T; cam.y = G.evil.y * T; } toast('Você é o Rei do Mal: crie monstros na terra sombria e atrase os heróis'); }
function setMode(m) { $('diplo').hidden = true; $('ptoggle').textContent = m === 'aventura' ? 'Mapa' : 'Povos e mapa'; setFree(false); $('freecam').hidden = m !== 'aventura' && m !== 'deus'; kingLock = false; if (m === 'deus') { $('freecam').textContent = 'Travar no rei'; $('freecam').setAttribute('aria-pressed', false); } if (net.room) setSpeed(1); cam.pad = cam.padx = 0; shop(false); bagKey = ''; $('social').hidden = true; mode = G.mode = m; document.body.dataset.mode = m; $('new').textContent = m === 'deus' ? 'Menu' : 'Jogar'; document.body.classList.remove('hab', 'cfg'); if (m === 'aventura') setSpeed(Math.min(speed, 1)); document.body.classList.toggle('net', !!net.room); $('bar').hidden = $('tools').hidden = $('tip').hidden = m === 'aventura'; $('brush').style.display = m === 'deus' ? 'none' : ''; $('godleave').hidden = m !== 'deus'; $('godleave').textContent = net.room ? 'Sair da sala' : 'Sair'; $('kingbtn').hidden = m !== 'deus'; $('kingcard').hidden = true; if (m === 'deus') setSpeed(Math.min(speed, 1)); $('layer').hidden = m === 'aventura'; setTab(m === 'deus' ? 'mal' : 'povos'); $('hud').hidden = m !== 'aventura'; $('leave').textContent = net.room ? 'Sair da sala' : 'Sair do corpo'; $('room').hidden = !net.room; if (net.room) $('room').textContent = `Sala ${net.code.toUpperCase()}`; setTool(LOOK); msgN = null; cardKey = null; input.x = input.y = input.hold = 0; }
function enter(o) { PL.delete('eu'); units = units.filter(u => !(u.hero && u.pl === 'eu')); for (const u of units) if (u.pl === 'eu') u.pl = 0; if (!net.room) setSpeed(1); const p = addPlayer('eu', o.name || 'Você', o.race, '', o.unit ? 'linhagem' : o.style, o.unit ? (o.unit.cls || cls) : o.cls, o.special); if (o.unit) { const w = byId.get(p.uid); if (w && w !== o.unit) { w.pl = 0; p.uid = 0; embody(p, o.unit); } p.lives = 1; } sel = null; setMode('aventura'); const u = meUnit(); if (u) { cam.x = u.x * T; cam.y = u.y * T; } panels(); if(!o.unit && !net.room) Herois.aplicar(p,meUnit()); Herois.entrar(p,meUnit()); save(); }
$('godleave').onclick = () => $('leave').onclick();
$('leave').onclick = () => { const g = net.guest; leaveRoom(); dropPlayer('eu'); if (g) reopen(); if (G.champs) { G.dark = null; dropChamps(); } setMode('criar'); cardKey = null; panels(); };
function reopen() { let ok = false; try { ok = restore(JSON.parse(localStorage.getItem(KEY))); } catch { } if (!ok) newWorld('ipê-2026', 'principal'); dropPlayer('eu'); home(); }
function netLost(why) { const g = net.guest; leaveRoom(); if (g) { dropPlayer('eu'); reopen(); } setMode(g || !PL.has('eu') ? 'criar' : 'aventura'); if (!comecou) openMenu(); toast(why === 'outro' ? 'Seu personagem entrou nessa sala por outra tela' : why === 'cheia' ? 'A sala já tem oito heróis' : why === 'deus' ? 'Essa sala já tem um Rei do Mal. Entre como herói' : why === 'vazia' ? 'Ninguém respondeu nessa sala. Confira o código com seu amigo' : why === 'not_permitted' ? 'Você não tem permissão para abrir salas aqui. Peça ao dono do jogo para criar a sala' : 'A conexão com a sala caiu', true); openMenu(); }
function guestReady() { if (!net.opts.god) { spSkill = npcSkill(); spins = 3; } paintLand(); paintBorders(); miniDirty = true; sel = null; evN = G.ev ? G.ev.n : 0; setMode(net.opts.god ? 'deus' : 'aventura'); if (net.opts.god) toEvil(); $('dlg').close(); if (net.criei) { net.criei = false; toast(`Sala ${net.code.toUpperCase()} aberta. Passe o código ao seu amigo`, true); } }

// ---- tela: girar e tamanhos ----
// O app do celular nem sempre gira sozinho, então o botão vira o jogo por CSS; os toques são convertidos aqui.
let livre = false, kingLock = false; // como vilão a câmera é livre; o botão trava no rei
function setFree(on, quieto) { livre = on; document.documentElement.classList.toggle('zoomon', on); $('freecam').setAttribute('aria-pressed', on); $('freecam').textContent = on ? 'Seguir herói' : 'Câmera livre'; $('hudcam').setAttribute('aria-pressed', on); $('hudcam').textContent = on ? 'Seguir herói' : 'Câmera livre'; if (on && !quieto) toast('Câmera livre: arraste com um dedo e aproxime com dois dedos. Toque num inimigo para o herói ir até ele'); }
$('gopt').onclick = () => { const p = $('cfgpanel'); p.hidden = !p.hidden; $('gopt').setAttribute('aria-expanded', !p.hidden); };

$('cfgx').onclick = () => { $('cfgpanel').hidden = true; $('gopt').setAttribute('aria-expanded', false); };
$('cfgmenu').onclick = () => { $('cfgpanel').hidden = true; $('gopt').setAttribute('aria-expanded', false); openMenu(); inicioTela(true); };
$('hudcam').onclick = () => $('freecam').click();
$('freecam').onclick = () => { if (mode !== 'deus') return setFree(!livre); kingLock = !kingLock; $('freecam').setAttribute('aria-pressed', kingLock); $('freecam').textContent = kingLock ? 'Soltar câmera' : 'Travar no rei'; };
let girar = false, turned = false, VW = innerWidth, VH = innerHeight;
try { girar = localStorage.getItem('sandbox-girar') === '1'; } catch { }
const pos = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function screenShape() {
  turned = !$('dlg').open && girar && (innerHeight > innerWidth || turned && /INPUT/.test(document.activeElement && document.activeElement.tagName)); VW = turned ? innerHeight : innerWidth; VH = turned ? innerWidth : innerHeight;
  const st = $('app').style; st.width = turned ? VW + 'px' : ''; st.height = turned ? VH + 'px' : ''; st.transform = turned ? `translateX(${innerWidth}px) rotate(90deg)` : '';
  const c = document.documentElement.classList; c.toggle('girado', turned); c.toggle('w860', VW <= 860); c.toggle('w500', VW <= 500); c.toggle('h640', VH <= 640); c.toggle('deitado', VW > VH && VH <= 560);
  $('spin').hidden = !(innerHeight > innerWidth || girar && matchMedia('(pointer: coarse)').matches); $('spin').setAttribute('aria-pressed', turned);
}
$('spin').onclick = () => { girar = !turned; try { localStorage.setItem('sandbox-girar', girar ? '1' : '0'); } catch { } joy = null; ptr.clear(); resize(); };

// ---- marcha por área e painel do monstro: o círculo escolhe quais vão; tocar num só abre as ordens dele ----
let pincelMarcha = { r: 10, de: null, um: null, vai: false, mata: false };
const mbar = Object.assign(document.createElement('div'), { id: 'mbar', hidden: true });
mbar.innerHTML = '<span></span><div><button data-r="5">Pequena</button><button data-r="10">Média</button><button data-r="20">Grande</button><button data-r="999">Todos</button><button data-r="m" hidden>Marchar</button><button data-r="b" hidden></button><button data-r="k" hidden></button><button data-r="0">Cancelar</button></div>';
document.body.append(mbar);
const podeMandar = w => w && w.hp > 0 && !w.wb && !w.escolta && !w.totem && monstroDoRei(w);
function marchaBar() {
  const P = pincelMarcha; if (P.um) { const u = sel && sel.u; if (mode !== 'deus' || !u || u.id !== P.um.id || !podeMandar(u)) { P.um = null; P.vai = P.mata = false; } else P.um = u; }
  const um = P.um, area = mode === 'deus' && tool.id === 'marchar'; if (!area || um) P.de = null; mbar.hidden = !(area || um); if (mbar.hidden) return;
  if (P.r > 99) P.de = null;
  for (const b of mbar.querySelectorAll('button')) { const r = b.dataset.r; b.hidden = r === '0' ? false : um ? !'mbk'.includes(r) : 'mbk'.includes(r); b.setAttribute('aria-pressed', r === 'm' ? P.vai : +r === P.r); }
  const bb = mbar.querySelector('[data-r=b]'), falta = Math.ceil(((G.cool.bencao || 0) - G.t) / 20); bb.disabled = falta > 0; bb.textContent = falta > 0 ? `Bênção em ${falta} s` : 'Bênção (25)';
  mbar.querySelector('[data-r=k]').textContent = P.mata ? 'Confirmar matar' : 'Matar';
  const nome = um && (um.n || kind(um.k).n);
  mbar.firstChild.textContent = um ? P.vai ? `${nome}: toque no destino` : nome : P.r > 99 ? 'Todos vão: toque no destino' : P.de ? 'Agora toque no destino' : 'Toque nos monstros que vão marchar';
}
function fechaUm() { const P = pincelMarcha; P.um = sel = null; P.vai = P.mata = false; card(); marchaBar(); }
function escolheUm(u) { const P = pincelMarcha; P.um = u; P.vai = P.mata = false; sel = { u }; onlyOne('card'); card(); marchaBar(); }
function ordem(id) { if (net.guest) cmd(id); else godCast(id); }
mbar.onclick = e => { const r = e.target.dataset.r; if (r === undefined) return; const P = pincelMarcha;
  if (r === 'm') { P.vai = true; P.mata = false; return marchaBar(); }
  if (r === 'b') { if (!P.um) return; if (G.dark.pts < BENCAO_CUSTO) return toast(`Faltam ${Math.ceil(BENCAO_CUSTO - G.dark.pts)} pontos`); ordem(`bencao:${P.um.id}`); if (net.guest) G.cool.bencao = G.t + 1200; toast('Bênção dada: 50% mais força por 30 s'); return marchaBar(); }
  if (r === 'k') { if (!P.um) return; if (!P.mata) { P.mata = true; return marchaBar(); } ordem(`matar:${P.um.id}`); return fechaUm(); }
  if (+r) { P.r = +r; return marchaBar(); }
  if (P.um) return fechaUm(); setTool(LOOK); marchaBar(); };
setInterval(() => { if (!mbar.hidden || pincelMarcha.um) marchaBar(); }, 500);
function marchaToque(x, y) {
  const P = pincelMarcha;
  if (P.um && P.vai) { godUse(`marchar:${P.um.id}`, x, y); return fechaUm(); } // o toque seguinte leva só ele
  const um = !P.de && units.filter(w => podeMandar(w) && Math.hypot(w.x - x - .5, w.y - y - 1) < 1.1).sort((a, b) => Math.hypot(a.x - x - .5, a.y - y - 1) - Math.hypot(b.x - x - .5, b.y - y - 1))[0];
  if (um) return escolheUm(um);
  if (P.um) return fechaUm();
  if (P.r > 99) godUse('marchar', x, y); else if (!P.de) P.de = [x, y]; else { godUse(`marchar:${P.de[0]}:${P.de[1]}:${P.r}`, x, y); P.de = null; } marchaBar();
}

// ---- abrir a sala no meio do jogo ----
const online = Object.assign(document.createElement('button'), { id: 'online', type: 'button', className: 'box', hidden: true });
$('cfgpanel').append(online);
function onlineBar() {
  const mp = !!(window.claude && window.claude.use) || !!(typeof webRoom !== 'undefined' && webRoom);
  const serv = typeof cfUrl === 'string' && !!cfUrl; online.hidden = (serv ? !net.guest && !comecou : !mp || !comecou || net.guest) || !!net.room; // com sala aberta, #room já mostra o código; online.textContent = net.host || (serv && net.guest) ? 'Mostrar código da sala' : 'Jogar online';
}
// no servidor: o mundo que estou jogando sobe para lá, e o meu personagem volta para mim como convidado
async function subirMundo() {
  save(); const d = dump(), p = PL.get('eu'), god = !p && !!G.dark;
  if (p) { // o meu personagem vira uma ficha guardada no código deste aparelho
    d.G.fichas[meuCodigo()] = fichaDe(p); d.pl = d.pl.filter(q => q.id !== 'eu'); d.units = d.units.filter(u => u.id !== p.uid); d.G.corpos = (d.G.corpos || []).filter(c => c.pid !== 'eu');
    for (const k of ['main', 'side', 'trono']) { d.G[k] = { ...d.G[k] }; delete d.G[k].eu; }
  }
  d.G.modo = 'coop'; d.G.round = null;
  const code = Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.random() * 23 | 0]).join('');
  if (!(await fetch(cfUrl + '/mundo/' + code, { method: 'POST', body: await gz(JSON.stringify(d)) })).ok) throw Error('envio');
  net.criei = true;
  await openRoom(code, false, { name: (p && p.name) || $('nick').value.trim() || pick(NAMES[0]), race: p ? p.race : 0, style: p ? p.style : 'heroi', cls: p ? p.cls : cls, special: spSkill, god });
}
online.onclick = async () => {
  if (net.host || net.guest) return toast(`Código da sala: ${net.code.toUpperCase()}. No outro aparelho: Multiplayer, Entrar em uma`, true);
  online.disabled = true; online.textContent = 'Abrindo…';
  if (typeof cfUrl === 'string' && cfUrl) { try { await subirMundo(); } catch { toast('Não deu para abrir a sala. Confira a internet e tente de novo'); } online.disabled = false; return onlineBar(); }
  try {
    await openRoom(Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.random() * 23 | 0]).join(''), true, {});
    G.modo = 'coop'; G.round = null; if (!speed) setSpeed(1); save(); toast(`Sala ${net.code.toUpperCase()} aberta. Passe o código ao seu amigo`, true);
  } catch { toast('Não deu para abrir a sala. Confira a internet e tente de novo'); }
  online.disabled = false; onlineBar();
};
setInterval(() => { if (!online.disabled) onlineBar(); }, 500);

// ---- toque e mouse ----
const ptr = new Map(); let painting = false, last = null, moved = 0, pinch = null, holdAt = null, wait = null;
// Câmera livre (com "tpa" ligado): um toque solto teleporta o herói para o ponto tocado. Com o herói seguido, tocar anda.
let tapDown = null;
addEventListener('pointerdown', e => { tapDown = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
addEventListener('pointerup', e => {
  const d = tapDown; tapDown = null;
  if (!d || mode !== 'aventura' || !livre || under || !meUnit() || performance.now() - d.t > 500) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
  if (e.target.closest && e.target.closest('button, dialog, #dock, .box, input, select, textarea')) return;
  const [a, b] = toWorld(...pos(e)), x = Math.floor(a), y = Math.floor(b);
  if (inside(x, y)) cmd('tele', at(x, y));
}, true);
function use(e) { const [a, b] = toWorld(...pos(e)), x = Math.floor(a), y = Math.floor(b); if (!inside(x, y)) return;
  if (mode === 'aventura' && livre) return; // câmera livre: o toque teleporta (pointerup), não anda
  if (mode === 'deus') { if (!last) { if (tool.id === 'marchar') marchaToque(x, y); else godUse(tool.id, x, y); last = [x, y]; } return; }
  if (criadorTrava(tool)) { if (!last) toast(criadorTrava(tool)); last = [x, y]; return; }
  holdAt = [x, y];
  if (!last) { tool.f(x, y); last = [x, y]; return; }
  const d = Math.max(Math.abs(x - last[0]), Math.abs(y - last[1])); if (d < tool.gap) return; const n = Math.floor(d / tool.gap), l = last; for (let k = 1; k <= n; k++) tool.f(Math.round(l[0] + (x - l[0]) * k / n), Math.round(l[1] + (y - l[1]) * k / n)); last = [x, y]; }
function pickAt(e) {
  const [px, py] = pos(e), b = boxes.find(o => px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + 20); if (b) { sel = { v: b.v }; onlyOne('card'); return card(); }
  const [x, y] = toWorld(px, py); if (mode === 'deus' && pincelMarcha.vai) return marchaToque(Math.floor(x), Math.floor(y)); if (mode === 'aventura' && meUnit() && !e.shiftKey) { const esq = e.pointerType === 'mouse' && e.button === 0; if (tapAdventure(x, y, esq)) return; if (!esq && inside(x, y) && !units.some(w => w !== meUnit() && !emCasa(w) && Math.hypot(w.x - x, w.y - .5 - y) < .9)) { sel = null; card(); if (!livre) { cmd('ir', at(x, y)); puff(x, y, '#ffffff', 8, 1); } return; } } let best = null, bd = Math.max(1.1, 14 * dpr / cam.s / T); for (const u of units) { if (emCasa(u)) continue; const d = Math.hypot(u.x - x, u.y - .5 - y); if (d < bd) { bd = d; best = u; } }
  if (best) sel = { u: best }; else { const v = inside(x, y) && vils.get(own[at(x, y)]); sel = v ? { v } : null; } if (mode === 'deus' && best && podeMandar(best)) return escolheUm(best); if (sel) onlyOne('card'); card(); marchaBar();
}
// na aventura, tocar num inimigo marca o alvo; tocar na barraca abre a loja
function tapAdventure(x, y, esq) {
  const u = meUnit(), p = meInfo(); if (!p) return false;
  const npc = under ? '' : npcPerto(x, y, u); if (npc) { abrirFixo(npc); return true; }
  const rei = units.find(w => papelReal(w) && !emCasa(w) && Math.hypot(w.x - x, w.y - .5 - y) < .9 && Math.hypot(w.x - u.x, w.y - u.y) < GENERAL_R); if (rei) { abrirFixo(papelReal(rei)); return true; }
  { const i = !under && G.mer && G.mer.i; if (i >= 0 && Math.abs(x - X(i) - .5) < 1.3 && y > Y(i) - 1.3 && y < Y(i) + 1.2) { if (mercPerto(u)) openPane('shop'); else toast('Chegue perto do mercador viajante'); return true; } }
  for (const v of under ? [] : vils.values()) { const i = shopSpot(v); if (i >= 0 && Math.abs(x - X(i) - .5) < 1.3 && y > Y(i) - 1.3 && y < Y(i) + 1.2) { if (Math.hypot(X(i) + .5 - u.x, Y(i) + .5 - u.y) <= SHOP_R) openPane('shop'); else toast('Chegue perto da barraca para comprar e vender'); return true; } }
  let best = null, bd = Math.max(1.2, 20 * dpr / cam.s / T); for (const w of units) { if (emCasa(w)) continue; if (w === u) continue; const d = Math.hypot(w.x - x, w.y - .5 - y); if (d < bd) { bd = d; best = w; } }
  const enemy = w => w.k > 3 || atWar(u.k, w.k) || w.raid;
  if (best && !enemy(best) && Math.hypot(best.x - x, best.y - .5 - y) < .9) return false; // tocar em alguém abre a ficha
  if (best && enemy(best)) { cmd(esq ? 'mirar' : 'alvo', p.target === best.id ? 0 : best.id); return true; }
  if (!best && p.target) { cmd('alvo', 0); return true; }
  return false;
}
cv.addEventListener('pointerdown', e => {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  cv.setPointerCapture(e.pointerId); const [ex, ey] = pos(e); ptr.set(e.pointerId, [ex, ey]); moved = 0; hover = toWorld(ex, ey);
  if (ptr.size === 2 && !canZoom()) { ptr.delete(e.pointerId); return; } // segundo dedo na batalha não faz nada
  if (ptr.size === 2) { clearTimeout(wait); wait = null; painting = false; holdAt = null; joy = null; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: cam.s }; moved = 99; return; }
  if (mode === 'aventura' && e.pointerType === 'touch' && !livre) { joy = { x: ex, y: ey, a: 0, b: 0 }; return; }
  if (mode === 'deus') return; // um toque usa o poder; arrastar move a câmera
  if (tool === LOOK || e.button) return; last = null;
  if (e.pointerType === 'touch') wait = setTimeout(() => { wait = null; painting = true; use(e); }, 90); else { painting = true; use(e); }
});
cv.addEventListener('pointermove', e => {
  const [ex, ey] = pos(e); hover = toWorld(ex, ey); const p = ptr.get(e.pointerId); if (!p) return; const dx = ex - p[0], dy = ey - p[1];
  if (ptr.size === 2) { cam.x -= dx / 2 * dpr / cam.s; cam.y -= dy / 2 * dpr / cam.s; ptr.set(e.pointerId, [ex, ey]); const [a, b] = [...ptr.values()]; if (pinch && canZoom()) zoomTo(Math.round(pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
  moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [ex, ey]);
  if (joy) { const m = Math.hypot(ex - joy.x, ey - joy.y), q = m < 8 ? 0 : Math.min(1, m / 44) / m; joy.a = (ex - joy.x) * q; joy.b = (ey - joy.y) * q; return; }
  if (mode === 'deus') { if (moved > 10 && !pinch && !kingLock) { cam.x -= dx * dpr / cam.s; cam.y -= dy * dpr / cam.s; } return; }
  if (painting && !(mode === 'aventura' && livre)) use(e); else if ((mode !== 'aventura' || livre) && !wait && !pinch && (tool === LOOK || e.buttons & 6)) { cam.x -= dx * dpr / cam.s; cam.y -= dy * dpr / cam.s; }
});
function up(e) { if (!ptr.delete(e.pointerId)) return; if (wait) { clearTimeout(wait); wait = null; if (e.type === 'pointerup') { last = null; use(e); } } else if (mode === 'deus' && tool !== LOOK && !e.button) { if (moved <= 10 && !pinch && e.type === 'pointerup') { last = null; use(e); } } else if (tool === LOOK && moved < 8 && !pinch && e.type === 'pointerup') pickAt(e); painting = false; holdAt = null; joy = null; if (!ptr.size) pinch = null; if (e.pointerType === 'touch') hover = null; }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => hover = null); cv.addEventListener('contextmenu', e => e.preventDefault());
const ZMAX = () => Math.ceil(8 * Math.max(1, dpr * .8)), ZMIN = () => Math.max(1, Math.floor(Math.min(cv.width / PW, cv.height / (SH * T))));
function zoomTo(s, px = VW / 2, py = VH / 2) { if (!canZoom()) return; s = Math.max(ZMIN(), Math.min(ZMAX(), s)); if (s === cam.s) return; const [a, b] = toWorld(px, py); cam.s = s; const [c, d] = toWorld(px, py); cam.x += (a - c) * T; cam.y += (b - d) * T; }
let wheel = 0; cv.addEventListener('wheel', e => { e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) > 40) { zoomTo(cam.s - Math.sign(wheel), ...pos(e)); wheel = 0; } }, { passive: false });
// o zoom só mexe na câmera livre (e no Rei do Mal); seguindo o herói, a altura fica onde você deixou
const canZoom = () => mode !== 'aventura' || livre;
$('askyes').onclick = () => { cmd('aceitar', 1); $('ask').hidden = true; }; $('askno').onclick = () => { cmd('aceitar', 0); $('ask').hidden = true; };
$('zin').onclick = () => zoomTo(cam.s + 1); $('zout').onclick = () => zoomTo(cam.s - 1);
const jump = e => { const r = mini.getBoundingClientRect(), L = layer(), rows = L.h / T, off = (SH - rows) >> 1, ofx = (W - (L.w || PW) / T) >> 1, [x, y] = pos(e), [left, top, w, h] = turned ? [r.top, innerWidth - r.right, r.height, r.width] : [r.left, r.top, r.width, r.height]; cam.x = (L.x || 0) + ((x - left) / w * W - ofx) * T; cam.y = L.y + ((y - top) / h * SH - off) * T; };
function showLayer(n) { under = n; $('layer').textContent = n ? 'Ver superfície' : 'Ver subsolo'; miniDirty = true; }
$('layer').onclick = () => { showLayer(under ? 0 : 1); if (under) { const d = G.dens[$('layer').n = (($('layer').n ?? -1) + 1) % Math.max(1, G.dens.length)]; if (d) { cam.x = d.ux * T; cam.y = (d.uy + 8) * T; } } else home(); };
mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); jump(e); }); mini.addEventListener('pointermove', e => e.buttons && jump(e));
// atalhos do PC na Aventura (os de andar, agir, classe e habilidades estão logo abaixo)
function teclaPC(k) {
  if (!$('morte').hidden) { if (k === 'y' || k === 'enter') { cmd('viver', 1); return true; } if (k === 'n') { cmd('viver', 0); return true; } }
  if (k === 'e') { if (!$('talk').hidden) $('talk').click(); }
  else if (k === 'i' || k === 'k') $('mecard').click();
  else if (k === 'p') $('qpot').click();
  else if (k === 't') { // marca o inimigo mais próximo; de novo, passa para o seguinte
    const u = meUnit(), p = meInfo(); if (!u || !p) return true;
    const l = units.filter(w => w !== u && w.hp > 0 && (w.k > 3 ? !isPrey(w.k) && w.ally !== u.id : atWar(u.k, w.k) || w.raid) && Math.hypot(w.x - u.x, w.y - u.y) < 10).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y));
    if (l.length) cmd('alvo', l[(l.findIndex(w => w.id === p.target) + 1) % l.length].id);
  }
  else if (k === 'escape') { conversa = ''; onlyOne(); return false; }
  else return false;
  return true;
}
// o navegador só gera "click" para o primeiro dedo: com outro dedo segurando (andar, agir), o toque vira clique aqui
{ const toques = new Map(); let feito = null;
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = e.target.closest && e.target.closest('button'); if (b && b.id !== 'tool-a-agir') toques.set(e.pointerId, [b, e.clientX, e.clientY]); }, true);
  addEventListener('pointerup', e => { const t = toques.get(e.pointerId); if (!t) return; toques.delete(e.pointerId); const [b, x, y] = t; if (b.disabled || Math.hypot(e.clientX - x, e.clientY - y) > 24) return; b.click(); feito = [b, performance.now()]; });
  addEventListener('pointercancel', e => toques.delete(e.pointerId), true);
  // se o navegador também gerar o clique, ele não conta duas vezes
  addEventListener('click', e => { if (e.isTrusted && feito && performance.now() - feito[1] < 500 && e.target.closest('button') === feito[0]) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); }
// espaço no PC: toque = agir; segurar (200 ms) = câmera livre enquanto estiver preso, e volta ao herói ao soltar
let spaceT = 0, spaceCam = null;
function spaceDown() { spaceT = setTimeout(() => { spaceT = 0; spaceCam = livre; setFree(true, true); }, 200); }
function spaceUp() { if (spaceT) { clearTimeout(spaceT); spaceT = 0; if (mode === 'aventura') agir(); return; } if (spaceCam !== null) { setFree(spaceCam, true); spaceCam = null; } }
const keys = new Set(); addEventListener('keydown', e => {
  if ($('dlg').open || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (mode === 'aventura' && !e.ctrlKey && !e.metaKey && teclaPC(k)) { e.preventDefault(); return; }
  if (mode === 'aventura' && !e.ctrlKey && !e.metaKey) { if (k === ' ' || k === 'j') { e.preventDefault(); if (k === ' ') { if (!e.repeat) spaceDown(); return; } if (!e.repeat && !agir()) input.hold = 1; return; } const cs = ['1', '2', '3'].indexOf(k); if (cs >= 0) { if (!e.repeat) cmd('classe', cs); return; } if (k === 'g') { if (!e.repeat) social_(); return; } const slot = ['z', 'x', 'v', 'b'].indexOf(k); if (slot >= 0) { if (!e.repeat) cmd('skill', slot); return; } if (k === 'l') { if (!e.repeat) $('tool-a-loja').click(); return; } if (k === '7') { if (!e.repeat) diplomacyOpen(); return; } if (k === 'c') { obrasPainel(); return; } const a = { r: 'heroica', q: 'especial', 4: 'presentear', 5: 'recrutar', 6: 'casar', 7: 'aliar', 8: 'grupo' }[k]; if (a) { if (!e.repeat) cmd(a); return; } }
  if (/^arrow|^[wasd]$/.test(k)) { keys.add(k); if (k[1]) e.preventDefault(); } else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setSpeed(speed ? 0 : 1); } else if (k === '+' || k === '=') zoomTo(cam.s + 1); else if (k === '-') zoomTo(cam.s - 1); else if (k === 'escape') { setTool(LOOK); sel = null; card(); }
}); addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ') spaceUp(); else if (k === 'j') input.hold = 0; }); addEventListener('blur', () => { keys.clear(); input.hold = 0; if (spaceT) { clearTimeout(spaceT); spaceT = 0; } if (spaceCam !== null) { setFree(spaceCam, true); spaceCam = null; } });

// ---- novo mundo ----
const randSeed = () => pick(['ipê', 'jacaré', 'névoa', 'trovão', 'caju', 'brasa', 'maré', 'coruja', 'granito', 'aurora']) + '-' + (rnd() * 9000 + 1000 | 0);
// habilidade especial: sorteada ao criar, e dá para girar mais 3 vezes
let spSkill = npcSkill(), spins = 3;
const showSpecial = () => { const [n, t, , d] = SKILLS[spSkill]; $('spname').textContent = `${n} (${TIER[t].toLowerCase()})`; $('spdesc').textContent = d; setIcon($('spico'), spSkill, skillIcon(spSkill), 34); $('reroll').textContent = `Sortear de novo (${spins})`; $('reroll').disabled = !spins; showRolls(); };
let rolls = [], rollBox = null;
function showRolls() {
  if (spins === 3 || !rolls.includes(spSkill)) rolls = [spSkill];
  if (!rollBox) { rollBox = document.createElement('div'); rollBox.id = 'rolls'; $('reroll').parentElement.after(rollBox); }
  rollBox.replaceChildren(...(rolls.length < 2 ? [] : rolls.map(id => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${SKILLS[id][0]} (${TIER[SKILLS[id][1]].toLowerCase()})`; b.setAttribute('aria-pressed', id === spSkill); b.onclick = () => { spSkill = id; showSpecial(); }; return b; })));
}
$('reroll').onclick = () => { if (!spins) return; spins--; let next, n = 0; do next = npcSkill(); while (rolls.includes(next) && n++ < 50); if (!rolls.includes(next)) rolls.push(next); spSkill = next; showSpecial(); };
let noAtual = false, viaHub = false;
let play = 'aventura', cls = 'guerreiro', race = 0, joining = false, role = 'heroi', style = 'heroi';
const DESC = { criar: 'Você é o criador: molda a terra, solta povos e monstros e muda os atributos de qualquer um.', aventura: 'Você vive na pele de um personagem do seu povo: evolui, junta ouro, explora masmorras e pode morrer.', amigo: 'RPG no mesmo mundo: até 4 heróis contra 1 Rei do Mal, que ganha pontos, cria monstros e tenta atrasar os heróis. Quem cria a sala precisa ficar com o jogo aberto.' };
function menu() {
  $('setup-modes').hidden = viaHub;
  $('setup-title').textContent = viaHub ? ({ aventura: 'Nova aventura', amigo: 'Multiplayer', criar: 'Modo criador' }[play]) : 'Como você quer jogar?';
  
  for (const k of ['criar', 'aventura', 'amigo']) $('p-' + k).setAttribute('aria-pressed', k === play); $('pdesc').textContent = play === 'aventura' && role === 'deus' ? 'Você é o vilão: espalhe a corrupção e crie monstros contra as civilizações. Cada povo tem um campeão com poderes que vem atrás de você.' : DESC[play]; const fr = play === 'amigo', jn = fr && joining;
  const heroMode = play !== 'criar' && role === 'heroi';
  $('prace').hidden = heroMode || play === 'criar' || role === 'deus';
  $('hero-game-select').hidden = !heroMode;
  if(heroMode){Herois.mostrar();const p=Herois.atual();if(p){race=p.race;cls=p.cls;if(p.especial&&SKILLS[p.especial])spSkill=p.especial;}} $('prole').hidden = play === 'criar'; $('r-hero').textContent = fr ? 'Herói (até 8)' : 'Herói'; $('r-god').textContent = fr ? 'Rei do Mal (1)' : 'Rei do Mal'; $('r-hero').setAttribute('aria-pressed', role === 'heroi'); $('r-god').setAttribute('aria-pressed', role === 'deus'); 
  $('sdesc').textContent = `Um personagem só, mais forte, que renasce. Todo personagem pode esquivar.`;
  $('pfriend').hidden = !fr; $('pmodo').hidden = !fr || jn; $('j-new').setAttribute('aria-pressed', !joining); $('j-in').setAttribute('aria-pressed', joining); $('pcode').hidden = !jn; $('pworld').hidden = jn || noAtual; $('pseed').hidden = noAtual || $('shape').value !== 'continente'; $('pinfo').textContent = '';
  $('go').textContent = jn ? 'Entrar na sala' : fr ? 'Criar sala' : 'Jogar'; $('setup-warning').hidden = !comecou || jn || noAtual; etapaCriacao(); $('rpick').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === race)); $('cpick').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.id === 'pick-' + cls)); showSpecial(); $('cdesc').textContent = `${CLASSES[cls].d}. Uma das três habilidades é sorteada como principal.`; $('cskills').replaceChildren(...CLASSES[cls].sk.map(([n, d], k) => el('li', '', iconEl(skillIcon(cls + k), 28), el('div', '', el('b', '', n), el('span', '', d))))); const R = RACES[race]; $('rdesc').textContent = `${R.trait}. ${R.sk}: ${R.skd.toLowerCase()}.`; atualizarForja();
}
const RACE_TAGS = ['Colheita e comércio', 'Agilidade e longevidade', 'Defesa e forja', 'Força e fúria'];
const CLASS_TAGS = { guerreiro: 'Corpo a corpo', arqueiro: 'Ataque à distância', mago: 'Magia ofensiva', clerigo: 'Cura e proteção', necromante: 'Dreno e mortos', invocador: 'Aliados invocados', assassino: 'Furtividade' };
function forgeButton(id, name, tag, sprite, select) {
  const b = el('button', 'forge-choice', iconEl(sprite, 34), el('span', '', el('b', '', name), el('small', '', tag)));
  b.type = 'button'; b.id = id; b.onclick = select; return b;
}
$('rpick').replaceChildren(...RACES.map((R, k) => forgeButton('tool-race' + k, R.n, RACE_TAGS[k], U(k), () => { race = k; menu(); })));
$('cpick').replaceChildren(...Object.entries(CLASSES).map(([k,C]) => forgeButton('pick-' + k, C.n, CLASS_TAGS[k] || C.d, itemIcon({t:'w', i:C.wp}), () => { cls = k; menu(); })));
function atributosForja(r, c, etapa) {
  return r.st.map((v,i)=>v + (etapa === 1 ? 0 : c.mod[i]));
}
function atualizarForja() {
  const R = RACES[race], C = CLASSES[cls], n = Number($('prace').dataset.step);
  $('forge-portrait').replaceChildren(iconEl(U(race), 64));
  $('forge-race').textContent = R.sg;
  $('forge-class').textContent = n === 1 ? R.sk : C.n;
  $('forge-trait').textContent = n === 1 ? R.trait : C.d;
  $('forge-stat-title').textContent = n === 1 ? 'Atributos-base do povo' : 'Atributos-base: povo + classe';
  $('forge-stat-note').textContent = n === 1 ? 'A classe acrescenta seus próprios ajustes.' : 'Referência de atributos-base; valores finais do herói incluem os ajustes do jogo.';
  $('hero-name-label').hidden = play !== 'aventura';
  $('rstats').replaceChildren(...atributosForja(R,C,n).map((v,i)=>{
    const inner = el('div'); inner.style.width = Math.max(0,Math.min(100,v/20*100))+'%'; inner.style.background = R.col;
    return el('div','',el('span','',STATS[i][1]),el('div','bar',inner),el('b','',String(v)));
  }));
}
for (const k of ['criar', 'aventura', 'amigo']) $('p-' + k).onclick = () => { play = k; menu(); }; $('r-hero').onclick = () => { role = 'heroi'; menu(); }; $('r-god').onclick = () => { role = 'deus'; menu(); }; 
$('modo').replaceChildren(...Object.entries(MODES).map(([k, M]) => new Option(M[1] ? `${M[0]} (${M[1]} anos)` : M[0], k)));
$('j-new').onclick = () => { joining = false; menu(); }; $('j-in').onclick = () => { joining = true; menu(); }; $('shape').onchange = menu;
// A hub usa o estado restaurado em memória, não reabre nem sobrescreve o save.
function dadosHub(p, u, vilas, mundo, ativo) {
  if (!ativo) return null;
  if (!p) return { nome: mundo.dark ? 'Continuar como Rei do Mal' : 'Continuar mundo', info: mundo.saga ? 'Saga: O Coração de Brasa' : 'Mundo salvo', race: -1 };
  const vila = u && vilas.get(u.v);
  const nivel = u?.lvl ?? p.hero?.lvl;
  return { nome: u?.n || p.name || 'Continuar aventura', info: [CLASSES[u?.cls || p.cls]?.n, nivel ? 'Nível ' + nivel : '', vila?.n || 'Mundo salvo'].filter(Boolean).join(' · '), race: u?.k ?? p.race };
}
function atualizarHub() {
  Herois.montar();
  const d = dadosHub(PL.get('eu'), meUnit(), vils, G, comecou && !net.room);
  $('s-cont').hidden = !d && !net.room;
  if (net.room) {
    $('hub-save-name').textContent = 'Voltar à sala';
    $('hub-save-info').textContent = 'Multiplayer em andamento';
    $('hub-avatar').replaceChildren(pixIcon('signal'));
  } else if (d) {
    $('hub-save-name').textContent = 'Continuar · ' + d.nome;
    $('hub-save-info').textContent = d.info;
    $('hub-avatar').replaceChildren(d.race >= 0 && d.race <= 3 ? iconEl(U(d.race), 28) : pixIcon('book'));
  }
}
function entradaHub(modo) {
  viaHub = true; noAtual = false; joining = false; play = modo; role = 'heroi'; slots(null);
  etapaCriacao(1); inicioTela(false); Herois.preencher(); menu();
}
$('s-solo').onclick = () => entradaHub('aventura');
$('s-multi').onclick = () => entradaHub('amigo');
$('s-criar').onclick = () => entradaHub('criar');
$('s-cont').onclick = () => { if (comecou || net.room) $('dlg').close(); };
$('s-load').onclick = () => { entradaHub('aventura'); $('pworld').open = true; $('pload').click(); };
$('s-options').onclick = () => $('popt').click();
$('s-guide').onclick = () => $('pguia').click();
$('s-install').onclick = () => $('papp').click();
$('s-news').onclick = () => $('hub-news').showModal();
$('hub-news-close').onclick = () => $('hub-news').close();
$('hub-version').textContent = 'Versão ' + VERSAO;
for (const [id, n] of [['hub-solo-icon','swords'],['hub-multi-icon','pessoa'],['hub-create-icon','brilho']]) $(id).append(pixIcon(n));
$('voltar').replaceChildren(pixIcon('voltar'), ' Início');
$('voltar').onclick = () => inicioTela(true);
function inicioTela(on) { $('form').classList.toggle('inicio', on); $('dlg').classList.toggle('capa', on); $('voltar').hidden = on; if (on) atualizarHub(); }
function openMenu() { viaHub = false; noAtual = false; slots(null); onlyOne('menu'); inicioTela(!comecou && !net.room && !joining); document.body.classList.toggle('semjogo', !comecou && !net.room); $('diff').value = G.diff ?? 1; if (!$('seed').value) $('seed').value = randSeed(); etapaCriacao(1); menu(); if (!$('dlg').open) { $('dlg').show(); $('shade').hidden = false; } $('cont').hidden = !comecou; resize(); }
bindOptions();
// o Safari ignora user-scalable=no: barra o zoom da página aqui
for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
// baixa de novo os arquivos, sem o cache, e reabre; o mundo é salvo antes
$('atualizar').hidden = !!(window.claude && window.claude.use);
$('atualizar').onclick = async () => {
  $('atualizar').disabled = true; $('atualizar').style.opacity = .4; if (!net.guest && vils.size) save();
  const files = [location.pathname, 'guia.html', 'app.html', ...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.getAttribute('src') || e.getAttribute('href'))];
  try { const r = await Promise.all(files.map(f => fetch(f, { cache: 'reload' }))); if (r.some(x => !x.ok)) throw Error(); await Promise.all(r.map(x => x.blob())); location.reload(); }
  catch { $('atualizar').disabled = false; $('atualizar').style.opacity = ''; $('pinfo').textContent = 'Sem internet. Tente de novo.'; }
};
// o texto do menu vem de VERSAO: basta subir VERSAO e version.json
if ($('versao')) $('versao').textContent = 'Versão ' + VERSAO;
// o app salvo na tela de início fica na memória: ao abrir ou voltar, confere a versão do site e se atualiza
async function confereVersao() {
  const v = $('versao'); if (!v || document.hidden || net.room || $('atualizar').hidden || !location.protocol.startsWith('http')) return;
  try {
    const t = await (await fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' })).text(), nova = (t.match(/const VERSAO = '([^']*)'/) || [])[1];
    if (!nova || nova === VERSAO || sessionStorage.getItem('sandbox-versao') === nova) return;
    sessionStorage.setItem('sandbox-versao', nova); $('atualizar').onclick();
  } catch { }
}
document.addEventListener('visibilitychange', confereVersao); addEventListener('pageshow', confereVersao);
$('new').onclick = () => { $('seed').value = randSeed(); openMenu(); }; $('dice').onclick = () => $('seed').value = randSeed(); $('cont').onclick = () => $('dlg').close(); $('cancel').onclick = () => { if (net.guest && !net.ready) { leaveRoom(); } $('go').disabled = false; if (comecou || net.guest) $('dlg').close(); };
// Confirmação no estilo pixel do jogo (substitui o confirm() nativo do navegador).
function pixConfirm(msg){
  return new Promise(res => {
    const bg = document.createElement('div'); bg.id = 'pixconf';
    const box = document.createElement('div'); box.id = 'pixconf-box'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
    const txt = document.createElement('p'); txt.textContent = msg;
    const btns = document.createElement('div'); btns.className = 'pixconf-btns';
    const mk = (label, cls, v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.onclick = () => done(v); return b; };
    const no = mk('Cancelar', '', false), yes = mk('Começar', 'hot', true);
    function done(v){ bg.remove(); document.removeEventListener('keydown', key); res(v); }
    function key(k){ if (k.key === 'Escape') done(false); }
    document.addEventListener('keydown', key);
    btns.append(no, yes); box.append(txt, btns); bg.append(box); document.body.append(bg);
    yes.focus();
  });
}
$('form').onsubmit = async e => {
  e.preventDefault(); if ($('go').disabled || $('go').hidden || $('form').classList.contains('inicio')) return; const fr = play === 'amigo', god = play !== 'criar' && role === 'deus', perfil = play !== 'criar' && !god ? Herois.atual() : null;
  if(play !== 'criar' && !god && !perfil){$('pinfo').textContent='Crie e selecione um personagem antes de jogar.';Herois.editor();return;}
  if(perfil){race=perfil.race;cls=perfil.cls;if(perfil.especial&&SKILLS[perfil.especial])spSkill=perfil.especial;}
  const name = perfil ? perfil.nome : (fr ? $('nick').value.trim() : '') || pick(NAMES[race]); if (comecou && !(fr && joining) && !noAtual && !window.novaOK) { pixConfirm('Começar uma nova partida? Isso substitui o salvamento automático do mundo atual.').then(ok => { if (ok) { window.novaOK = true; try { $('form').requestSubmit(); } finally { window.novaOK = false; } } }); return; }try { localStorage.setItem('sandbox-nome', $('nick').value.trim()); } catch { }
  $('go').disabled = true; $('go').textContent = fr ? 'Conectando…' : 'Criando…'; $('pinfo').textContent = ''; await new Promise(r => setTimeout(r, 30));
  try {
    if (fr && joining) { const c = $('code').value.trim().toLowerCase(); if (!/^[a-z0-9]{4}$/.test(c)) throw Error('codigo'); save(); net.criei = false; await openRoom(c, false, { name, race, style, god, cls, special: spSkill }); $('pinfo').textContent = 'Procurando a sala…'; return; }
    if (fr && typeof cfUrl === 'string' && cfUrl) { // o mundo nasce no servidor e eu entro como os outros
      save(); window.salaNova = { novo: 1, forma: $('shape').value, semente: $('seed').value.trim() || randSeed(), modo: $('modo').value, dif: $('diff').value, eventos: +$('events').checked, poder: +$('poder').checked, god: +god };
      net.criei = true; await openRoom(Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.random() * 23 | 0]).join(''), false, { name, race, style, god, cls, special: spSkill }); $('pinfo').textContent = 'Criando o mundo no servidor…'; return;
    }
    if (net.room) leaveRoom(); dropPlayer('eu');
    if (fr) await openRoom(Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz'[rnd() * 23 | 0]).join(''), true, { name, race, style, god, cls, special: spSkill });
    if (!noAtual) newWorld($('shape').value === 'principal' ? 'ipê-2026' : $('seed').value.trim() || randSeed(), $('shape').value, $('peopled').checked || play !== 'criar', $('events').checked); else G.events = $('events').checked;
    if (!noAtual) G.semCria = $('poder').checked ? 0 : 1; if (G.semCria) G.torre = null; // a torre nasce durante a criação do mundo
    G.diff = +$('diff').value; G.modo = fr ? $('modo').value : 'coop'; G.round = null; for (const p of PL.values()) p.out = p.inf = 0; G.dark = null; dropChamps();
    sel = null; evN = G.ev ? G.ev.n : 0; home(); if (play === 'criar') setMode('criar'); else if (god) { G.cool = {}; G.events = $('events').checked; setSpeed(1); G.dark = newDark(); if (!fr) startChamps(); else { smallKingdom(); awaken(); } setMode('deus'); toEvil(); } else { enter({ race, name, style, cls, special: spSkill }); spSkill = npcSkill(); spins = 3; }
    if (fr) { try { location.hash = 'sala-' + net.code; } catch { } toast(`Sala ${net.code.toUpperCase()} aberta. Passe o código ao seu amigo`, true); } if (!net.guest) marcaComeco(); save(); $('dlg').close();
  } catch (x) { $('pinfo').textContent = x.message === 'codigo' ? 'O código tem 4 letras.' : !webRoom ? 'O modo com amigo precisa que cada um abra o jogo pelo link do Claude, com a própria conta conectada.' : x.message === 'sem-anfitriao' ? 'Sala não encontrada. Confira o código.' : 'Não deu para conectar. Confira a internet e tente de novo.'; }
  finally { if (!(net.guest && !net.ready)) $('go').disabled = false; if (!net.guest) $('go').textContent = fr ? 'Criar sala' : 'Jogar'; }
};
$('dlg').addEventListener('close', () => { $('go').disabled = false; $('shade').hidden = true; document.body.classList.remove('semjogo'); resize(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('dlg').open && !$('hub-news').open && !$('opts').open) $('cancel').click(); });
function home() { showLayer(0); paintLand(); paintBorders(); miniDirty = true; const v = [...vils.values()].sort((a, b) => b.pop - a.pop)[0]; cam.x = (v ? v.x : W / 2) * T; cam.y = (v ? v.y : H / 2) * T; panels(); }

// ---- salvar, tamanho e laço ----
let semEspaco = false;
function save() { if (net.guest || !comecou) return; Herois.atualizar(PL.get('eu'), meUnit()); try { localStorage.setItem(KEY, JSON.stringify(dump())); semEspaco = false; } catch { if (!semEspaco) toast('Sem espaço no navegador: o salvamento automático não está funcionando', true); semEspaco = true; } }
// três espaços de salvamento (o automático continua à parte). O espaço 1 usa a chave do antigo "salvo", para não perdê-lo
const slotKey = n => KEY + '-ponto' + (n > 1 ? '-' + n : '');
// os espaços ficam compactados (LZW): o navegador guarda uns 5 MB e três jogos inteiros não cabiam com folga
function aperta(obj) {
  const s = JSON.stringify(obj).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), d = new Map(), out = ['~']; let w = s.charCodeAt(0), prox = 128;
  for (let i = 1; i < s.length; i++) { const c = s.charCodeAt(i), k = w * 128 + c, v = d.get(k); if (v !== undefined) w = v; else { out.push(String.fromCharCode(w)); if (prox < 0xd000) d.set(k, prox++); w = c; } }
  out.push(String.fromCharCode(w)); return out.join('');
}
function solta(t) {
  if (!t || t[0] !== '~') return JSON.parse(t); // jogo salvo antes da compactação
  const d = Array.from({ length: 128 }, (_, i) => String.fromCharCode(i)), out = []; let ant = '';
  for (let i = 1; i < t.length; i++) { const k = t.charCodeAt(i), x = k < d.length ? d[k] : ant + ant[0]; out.push(x); if (ant && d.length < 0xd000) d.push(ant + x[0]); ant = x; }
  return JSON.parse(out.join(''));
}
let slotModo = null, slotTroca = 0;
const resumo = d => { const p = (d.pl || []).find(q => q.id === 'eu'), quem = p ? [p.name, (RACES[p.race] || {}).n, (CLASSES[p.cls] || {}).n].filter(Boolean).join(', ') : d.G.dark ? 'Rei do Mal' : 'Criador'; return { ano: Math.floor(d.G.t / YEAR) + 1, quem }; };
// o que identifica cada espaço fica numa chave pequena, para não abrir o save inteiro a cada vez
function slotInfo(n) {
  try { if (!localStorage.getItem(slotKey(n))) return null; } catch { return null; }
  try { const i = JSON.parse(localStorage.getItem(slotKey(n) + '-info')); if (i) return i; } catch { }
  try { return resumo(solta(localStorage.getItem(slotKey(n)))); } catch { return { quem: 'Jogo salvo' }; }
}
function slots(modo) {
  slotModo = modo; slotTroca = 0; const box = $('slots'); box.hidden = !modo; $('psave').setAttribute('aria-pressed', modo === 'salvar'); $('pload').setAttribute('aria-pressed', modo === 'carregar'); if (!modo) return;
  box.replaceChildren(...[1, 2, 3].map(n => {
    const i = slotInfo(n), b = el('button', 'slot', el('b', '', `Espaço ${n}`), el('span', '', i ? `${i.quem}${i.ano ? ' · ano ' + i.ano : ''}` : 'Vazio'), el('small', '', !i ? '' : i.data ? new Date(i.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'sem data registrada'));
    b.type = 'button'; b.id = 'slot' + n; b.disabled = modo === 'carregar' && !i; b.onclick = () => modo === 'salvar' ? salvaSlot(n, !!i) : carregaSlot(n); return b;
  }));
  box.scrollIntoView({ block: 'nearest' });
}
function salvaSlot(n, cheio) {
  if (cheio && slotTroca !== n) { slotTroca = n; $('pinfo').textContent = `Toque de novo no espaço ${n} para substituir esse jogo.`; return; }
  G.diff = +$('diff').value; save();
  try { const d = dump(); localStorage.setItem(slotKey(n), aperta(d)); try { localStorage.setItem(slotKey(n) + '-info', JSON.stringify({ ...resumo(d), data: Date.now() })); } catch { localStorage.removeItem(slotKey(n) + '-info'); } slots('salvar'); $('pinfo').textContent = `Jogo salvo no espaço ${n}.`; }
  catch { slotTroca = 0; $('pinfo').textContent = 'Não deu para salvar: o armazenamento do navegador está cheio ou bloqueado.'; }
}
function carregaSlot(n) {
  if (net.guest || net.host) return void ($('pinfo').textContent = 'Feche a sala antes de carregar.');
  let ok = false; try { ok = restore(solta(localStorage.getItem(slotKey(n)))); } catch { }
  if (!ok) return void ($('pinfo').textContent = 'Não deu para abrir esse jogo salvo.');
  slots(null); sel = null; evN = G.ev ? G.ev.n : 0; $('diff').value = G.diff ?? 1; home(); setMode(PL.has('eu') ? 'aventura' : G.dark ? 'deus' : 'criar'); marcaComeco(); save(); $('dlg').close(); toast('Jogo carregado');
}
$('psave').onclick = () => { $('pinfo').textContent = ''; if (net.guest || !comecou) return void (slots(null), $('pinfo').textContent = 'Crie um jogo antes de salvar.'); slots(slotModo === 'salvar' ? null : 'salvar'); };
$('pload').onclick = () => { $('pinfo').textContent = ''; if (net.guest || net.host) return void (slots(null), $('pinfo').textContent = 'Feche a sala antes de carregar.'); slots(slotModo === 'carregar' ? null : 'carregar'); };
// Modo leve: desenha em resolução menor (no máximo 2 pontos por pixel da tela, em vez de 3)
function aplicaLeve() { const a = dpr; resize(); if (dpr !== a) cam.s = Math.max(ZMIN(), Math.min(ZMAX(), Math.round(cam.s * dpr / a))); }
function resize() { screenShape(); dpr = Math.min(OPT.leve ? 2 : 3, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); }
addEventListener('resize', resize);
// o iPhone às vezes avisa antes de terminar de girar, e o teclado pode deixar a página rolada
const reshape = () => { if (/INPUT/.test(document.activeElement && document.activeElement.tagName)) return; scrollTo(0, 0); resize(); };
// ao girar, o painel Configuração volta para o canto (sem posição arrastada) e fecha, para o botão ficar livre
addEventListener('orientationchange', () => { const cp = $('cfgpanel'); cp.hidden = true; cp.style.left = cp.style.top = ''; cp.style.right = ''; $('gopt').setAttribute('aria-expanded', false); });
addEventListener('orientationchange', () => setTimeout(reshape, 350)); addEventListener('focusout', () => setTimeout(reshape, 100)); if (window.visualViewport) visualViewport.addEventListener('resize', reshape); document.addEventListener('visibilitychange', () => document.hidden && save()); addEventListener('pagehide', save); setInterval(save, 20000);
let acc = 0, prev = 0, n = 0;
function loop(t) {
  if (t - prev < 13) return void requestAnimationFrame(loop); // telas de 120 Hz: desenha e anima no máximo ~72 vezes por segundo
  const dt = Math.min(100, t - prev); prev = t; const busy = !$('dlg').open;
  if (keys.size && mode !== 'aventura') { const m = dt * .5 * dpr / cam.s; if (keys.has('arrowleft') || keys.has('a')) cam.x -= m; if (keys.has('arrowright') || keys.has('d')) cam.x += m; if (keys.has('arrowup') || keys.has('w')) cam.y -= m; if (keys.has('arrowdown') || keys.has('s')) cam.y += m; }
  if (net.guest) guestSmooth(dt);
  const u = mode === 'aventura' && meUnit();
  if (mode === 'aventura') {
    let a = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), b = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup')); if (joy) { a = joy.a; b = joy.b; } input.x = a; input.y = b; const p = !net.guest && PL.get('eu'); if (p) { p.x = a; p.y = b; p.hold = input.hold; } if (net.guest) pushInput();
    if (u) { const deep = camadaDe(u.x, u.y); if (deep !== under) { showLayer(deep); setFree(false); }
      if (!livre) {
      // centra o herói na parte do mapa que o painel não cobre
      const side = 0, dy = 0; cam.pad = cam.padx = 0; cam.x = u.x * T + side; cam.y = u.y * T + dy; } }
  }
  if (mode === 'aventura' && !u) { const q = meInfo(); if (q && q.dead === 2 && q.sp) { const deep = camadaDe(q.sp.x, q.sp.y); if (deep !== under) showLayer(deep); if (!livre) { cam.pad = cam.padx = 0; cam.x = q.sp.x * T; cam.y = q.sp.y * T; } } }
  if (mode === 'deus' && kingLock) { const k = units.find(w => w.wb && w.k === K.GHOST); if (k) { if (under) showLayer(0); cam.x = k.x * T; cam.y = k.y * T; } }
  if (net.guest) { acc += dt; while (acc >= 50) { acc -= 50; guestTick(); } }
  else if ((busy || net.host) && speed) { acc += dt * speed; const t0 = performance.now(); while (acc >= 50) { acc -= 50; tick(); if (performance.now() - t0 > 22) { acc = 0; break; } } }
  else if (!speed) for (const f of fx) if (f.k === 'm' && --f.t === 0) impact(f.x, f.y); // poderes funcionam com o jogo pausado
  if (holdAt && tool.hold && n % 4 === 0) tool.f(...holdAt);
  stepFx(); draw(); if (n % 12 === 0) { drawMini(); panels(); } if (n % 600 === 0) miniDirty = true; n++; requestAnimationFrame(loop);
}
function start(d) {
  let ok = false; try { ok = restore(d && d.v ? d : JSON.parse(localStorage.getItem(KEY))); } catch { ok = false; }
  try { comecou = ok && (localStorage.getItem('sandbox-comecou') === '1' || PL.has('eu') || !!G.dark); } catch { comecou = ok; } temSalvo = ok; if(ok) Herois.migrar(PL.get('eu'), PL.has('eu') ? byId.get(PL.get('eu').uid) : null); if (!comecou) $('shape').value = 'principal'; if (!ok) newWorld('ipê-2026', 'principal'); evN = G.ev ? G.ev.n : 0; try { $('nick').value = localStorage.getItem('sandbox-nome') || ''; } catch { }
  resize(); cam.s = Math.max(ZMIN(), Math.round(2.6 * dpr)); setTab('povos'); setTool(LOOK); setSpeed(1); home(); const back = PL.has('eu'); setMode(back ? 'aventura' : G.dark ? 'deus' : 'criar'); $('load').remove(); requestAnimationFrame(loop); const mp = !!(window.claude && window.claude.use) || !!(typeof webRoom !== 'undefined' && webRoom); $('p-amigo').hidden = !mp; $('s-multi').hidden = !mp; const h = mp ? /^#sala-([a-z0-9]{4})$/.exec(location.hash) : null; if (h) { play = 'amigo'; joining = true; $('code').value = h[1].toUpperCase(); openMenu(); } else { openMenu(); inicioTela(true); if (location.hash) history.replaceState(null, '', location.pathname); }
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => net.guest ? {} : dump());
// ui.js é carregado antes de módulos de desenho e conteúdo; não comece o laço durante o parsing.
const iniciarAposScripts = () => hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarAposScripts, { once: true });
else setTimeout(iniciarAposScripts, 0);
// com amigos conectados, o mundo não pode parar quando a aba do anfitrião fica escondida
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && net.host) { tick(); tick(); stepFx(); hostPump(); } }; } catch { }

/* Convite para instalar na tela inicial. Não aparece no app instalado nem dentro do artefato. "Agora não" some por 7 dias. */
(() => {
  const ja = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (ja || (window.claude && window.claude.use)) return;
  const adiado = +localStorage.getItem('instalar-adiado') || 0;
  if (adiado && Date.now() - adiado < 7 * 864e5) return;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  let evt = null;
  const box = document.createElement('div');
  box.id = 'instalar';
  box.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(340px,calc(100% - 24px));background:#2a1d3b;color:#fff;border:3px solid #ff7a66;border-radius:6px;padding:12px;z-index:20;font-size:15px;line-height:1.35;box-shadow:0 4px 0 #120a1e';
  const p = document.createElement('p');
  p.style.margin = '0 0 10px';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
  const btn = (txt, primary) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = `min-height:36px;padding:4px 12px;border:0;border-radius:4px;font:inherit;color:#fff;background:${primary ? '#ff7a66' : '#4a3a64'}`; return b; };
  const fechar = () => { localStorage.setItem('instalar-adiado', String(Date.now())); box.remove(); };
  const agora = btn('Agora não', false);
  agora.onclick = fechar;
  row.append(agora);
  if (ios) {
    p.textContent = 'Para abrir em tela cheia, toque em Compartilhar e depois em "Adicionar à Tela de Início".';
    const ok = btn('Entendi', true); ok.onclick = fechar; row.append(ok);
    box.append(p, row);
    setTimeout(() => document.body.append(box), 2500);
  } else {
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); evt = e;
      p.textContent = 'Quer instalar o jogo no celular? Ele abre como app, em tela cheia.';
      const sim = btn('Instalar', true);
      sim.onclick = () => { evt.prompt(); evt.userChoice.then(() => box.remove()); };
      row.append(sim);
      box.append(p, row);
      setTimeout(() => document.body.append(box), 2500);
    });
  }
})();
// Forja do herói: povo, classe, identidade/especial; as escolhas são mantidas ao voltar.
function etapaCriacao(n) {
  const pr = $('prace'), nx = $('pnext'); if (!pr || !nx) return;
  if (n) pr.dataset.step = String(Math.max(1,Math.min(3,n)));
  const etapa = Number(pr.dataset.step), heroi = play !== 'criar' && role !== 'deus';
  $('setup-step').textContent = ['Escolha seu povo', 'Escolha sua classe', 'Finalize seu herói'][etapa-1];
  for(let i=1;i<=3;i++){
    const e = $('forge-progress'+i);
    if(i===etapa)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
    e.classList.toggle('done',i<etapa);
  }
  $('pback').hidden = etapa === 1;
  nx.hidden = etapa === 3;
  nx.textContent = etapa === 1 ? 'Próximo: classe' : 'Próximo: finalizar herói';
  $('go').hidden = heroi && etapa < 3 && !$('prace').hidden;
  if(heroi && play==='aventura' && (etapa===3||$('prace').hidden)) $('go').textContent = 'Começar aventura';
}
function navegaForja(delta){
  etapaCriacao(Number($('prace').dataset.step)+delta);
  atualizarForja();
  $('setup-step').focus({preventScroll:true});
  $('setup-step').scrollIntoView({block:'start'});
}
$('pnext').onclick = () => navegaForja(1);
$('pback').onclick = () => navegaForja(-1);
etapaCriacao(1);
