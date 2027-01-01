// Ofícios, forja e encantamento de equipamentos, pets e companheiros. Números aqui
const OFICIOS = {
  lenhador: ['Lenhador', 'Cortar árvores: chance de cogumelo a mais'], minerador: ['Minerador', 'Minerar: chance de minério a mais'], cacador: ['Caçador', 'Caçar bichos: chance de pele a mais'],
  cozinheiro: ['Cozinheiro', 'Cozinhar: o ensopado dura mais'], alquimista: ['Alquimista', 'Fabricar: chance de poção em dobro'], ferreiro: ['Ferreiro', 'Forjar: libera forjas mais altas'],
  encantador: ['Encantador', 'Encantar: efeito da arma mais frequente'], arqueologo: ['Arqueólogo', 'Minerar perto de ossos e ruínas: acha relíquias'],
  mago: ['Mago', 'Fabricar poções: aprende magia e a arma ganha mais dano de magia']
};
// Mestres de serviço: pontos fixos calculados a partir das capitais e do terreno.
// Não entram em units, não ocupam o save e usam os mesmos dados no host e no convidado.
const SERVICOS = {
  estabulo: ['Mestre de estábulo', '#b88445'],
  domador: ['Domador', '#46987d'],
  ferreiro: ['Mestre ferreiro', '#b55d4a'],
  alquimista: ['Alquimista', '#7866b3'],
  mestre: ['Mestre de ofícios', '#537db0']
};
let servCache = null;
function servicosNoMapa() {
  if (!G || !vils || !G.realms) return [];
  if (servCache && servCache.mundo === G && servCache.vilas === vils && servCache.t === G.t) return servCache.lista;
  const caps = new Set([G.central && G.central.v, ...G.realms.map(r => r.cap || r.sede)]);
  const usados = new Set(), lista = [], dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  for (const id of caps) {
    const v = vils.get(id); if (!v) continue;
    let n = 0;
    for (const tipo of Object.keys(SERVICOS)) {
      let i = -1;
      for (let r = 12; r <= 19 && i < 0; r++) for (let k = 0; k < dirs.length; k++) {
        const [dx, dy] = dirs[(k + n) % dirs.length], x = (v.x | 0) + r * dx, y = (v.y | 0) + r * dy;
        if (!inside(x,y) || y >= SH) continue;
        const j = at(x,y); if (free(j) && !usados.has(j)) { i = j; break; }
      }
      n++;
      if (i < 0) continue;
      usados.add(i); lista.push({ fixo: tipo, x: X(i) + .5, y: Y(i) + .8 });
    }
  }
  servCache = { mundo: G, vilas: vils, t: G.t, lista };
  return lista;
}
function servicoPerto(u, tipo) {
  return !!u && u.y < SH && servicosNoMapa().some(a => a.fixo === tipo && Math.hypot(a.x-u.x,a.y-u.y) < GENERAL_R);
}
// ícones de pixel de cada ofício (mesma paleta do PIX_COR)
Object.assign(PIX, {
  lenhador: ['...kkk....', '..kwwwk...', '.kwwwwk...', 'kkwwwwk...', 'knnwwk....', '.knn.k....', '..knn.....', '...nn.....', '..nn......', '..n.......'],
  minerador: ['..kkkkkk..', '.kGGGGGGk.', 'kG......Gk', 'k...nn...k', '...nn.....', '...nn.....', '...nn.....', '...nn.....', '...nn.....', '...nn.....'],
  cacador: ['.....nn...', '...nn.n...', '..n...n..w', '.n....n..w', 'n.....n..w', '.n....n..w', '..n...n..w', '...nn.n...', '.....nn...', '..........'],
  cozinheiro: ['.w..w..w..', '..w..w..w.', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', 'kGGGGGGGGk', 'kGGGGGGGGk', 'kGGGGGGGGk', '.kkkkkkkk.', '..k....k..'],
  alquimista: ['....kk....', '....kk....', '...kwk....', '..kbbk....', '.kbbbbk...', 'kbwbbbbk..', 'kbbbbbbk..', 'kbbbbbbk..', '.kbbbbk...', '..kkkk....'],
  ferreiro: ['..........', 'kkkkkkkkkk', 'kyyyyyyyyk', '.kkkkkkkk.', '...kkkk...', '...kyyk...', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', '..........'],
  encantador: ['....bb....', '...bbbb...', 'bbbbbbbbbb', '.bbbbbbbb.', '..bbbbbb..', '...bbbb...', '..bb..bb..', '.bb....bb.', 'bb......bb', '..........'],
  mago: ['....bb....', '...bwwb...', '...bbbb...', '....nn....', '....nn....', '....nn....', '....nn....', '....nn....', '....nn....', '....nn....'],
  arqueologo: ['..gggggg..', '.gggggggg.', '.gkkggkkg.', '.gkkggkkg.', '..gggggg..', '..ggkkgg..', '...gGgg...', '...g..g...', '..........', '..........']
});
const ofNv = (p, id) =>Math.min(10, Math.sqrt(((p.prof && p.prof[id]) || 0) / 4) | 0);
const ofEscolhido = (p, id) => (p.ofs || []).includes(id);
function ofGanha(p, id, xp = 1) {
  if (!ofEscolhido(p, id)) return; // só sobe o ofício que o jogador escolheu
  const a = ofNv(p, id); (p.prof || (p.prof = {}))[id] = (p.prof[id] || 0) + xp; const n = ofNv(p, id);
  if (n > a) tell(p, `${OFICIOS[id][0]} subiu para o nível ${n}`);
}
const sorte = (p, id) => rnd() < ofNv(p, id) * .05;
function escolheOficio(p, id) { // até 3 ao mesmo tempo; tocar de novo solta o ofício
  if (!OFICIOS[id]) return; p.ofs = p.ofs || [];
  if (ofEscolhido(p, id)) { p.ofs = p.ofs.filter(x => x !== id); return tell(p, `${OFICIOS[id][0]} solto`); }
  if (p.ofs.length >= 3) return tell(p, 'Já tem 3 ofícios. Solte um antes');
  p.ofs.push(id); tell(p, `${OFICIOS[id][0]} escolhido`);
}
function ofColeta(u, act) { // chamado quando o herói termina de cortar, colher, minerar ou extrair
  const p = PL.get(u.pl); if (!p) return;
  coleta6(p, u, act);
  if (act === 'cortar') { ofGanha(p, 'lenhador'); if (sorte(p, 'lenhador')) addItem(p, 'm', COGU); }
  else if (act === 'minerar' || act === 'extrair') {
    ofGanha(p, 'minerador'); if (sorte(p, 'minerador')) addItem(p, 'm', ORE0);
    let ruina = false; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (inside(u.x + a, u.y + b)) { const o = obj[at(u.x + a | 0, u.y + b | 0)]; if (o === OB.BONES || o === OB.RUIN || o === OB.TOMB) ruina = true; }
    if (ruina) { arqueologia(p, u); ofGanha(p, 'arqueologo', 2); if (rnd() < .06 + ofNv(p, 'arqueologo') * .02) { const g = 40 + ofNv(p, 'arqueologo') * 25; p.gold += g; tell(p, `Relíquia antiga encontrada: ${g} de ouro`); } }
  }
}
const ofCaca = (p, b) => { if (!p || !isPrey(b.k) && !isPred(b.k)) return; ofGanha(p, 'cacador', 2); if (sorte(p, 'cacador')) addItem(p, 'm', 0); };
// ensopado: entra na lista de poções (fabricar na alquimia, beber pela mochila)
const ENSOPADO = POCOES.push({ n: 'Ensopado', col: '#c9803a', price: 30, d: 'Recupera um quarto da vida e dá regeneração', rec: [[ERVA, 2], [COGU, 2]] }) - 1;
function cozinhaBebe(p, u) { u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * .25); u.pregen = G.t + 300 + ofNv(p, 'cozinheiro') * 60; }
function ofFabricou(p, k) {
  ofGanha(p, 'mago', 1);
  const id = k === ENSOPADO ? 'cozinheiro' : 'alquimista'; ofGanha(p, id, 2);
  if (id === 'alquimista' && sorte(p, id) && addItem(p, 'p', k)) tell(p, 'Saíram duas poções');
}
// ---- forja: arma e armadura ganham +1 a +5 (guardado por item em p.forja) ----
const FORJA_MAX = 5;
const forjaNv = (p, t, i) => (p && p.forja && p.forja[t + i]) || 0;
const forjaArma = u => { const p = u.pl && PL.get(u.pl); return p ? 1 + .08 * forjaNv(p, 'w', u.wp || 0) : 1; };
const forjaDef = u => { const p = u.pl && PL.get(u.pl); return p ? 1 - .04 * forjaNv(p, 'a', u.ar || 0) : 1; };
const forjaCusto = n => ({ ouro: 100 * n, ferro: 2 * n, mithril: n > 3 ? 1 : 0 });
// morador da vila com ofício (u.of, sorteado em life.js): dá o serviço do ofício se estiver perto
const ofNpcPerto = (u, id) => units.find(w => w.of === id && !w.pl && w.k < 4 && w !== u && w.hp > 0 && dist(u.x, u.y, w.x, w.y) < 4.5 && !hostile(u, w));
const ferreiroPerto = u => compraMais(u).has(ORE0) || oficinaEmCasa(u) || !!ofNpcPerto(u, 'ferreiro');
function forjar(p, u, x) { // 0 = arma, 1 = armadura
  const t = x ? 'a' : 'w', i = (x ? u.ar : u.wp) || 0; if (!i) return tell(p, 'Nada equipado para forjar');
  if (!servicoPerto(u, 'ferreiro')) return tell(p, 'Procure o Mestre ferreiro perto de uma capital');
  const n = forjaNv(p, t, i) + 1, c = forjaCusto(n); bagOf(p);
  if (n > FORJA_MAX) return tell(p, 'Já está no máximo'); if (n > 1 + (ofNv(p, 'ferreiro') >> 1) + 1) return tell(p, 'Treine mais o ofício de ferreiro');
  if (p.gold < c.ouro || countMat(p, ORE0) < c.ferro || countMat(p, ORE0 + 3) < c.mithril) return tell(p, `Pede ${c.ouro} de ouro, ${c.ferro} de ferro${c.mithril ? ' e 1 mithril' : ''}`);
  for (let q = 0; q < c.ferro; q++) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === ORE0));
  if (c.mithril) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === ORE0 + 3));
  p.gold -= c.ouro; (p.forja || (p.forja = {}))[t + i] = n; ofGanha(p, 'ferreiro', 6); puff(u.x, u.y - .5, '#ffb02e', 14, 1); tell(p, `Forjado: ${itemName({ t, i })} +${n}`);
}
// ---- encantamento: o golpe básico ganha um efeito; custa essências ----
const ENCANTOS = [['queim', 'Fogo'], ['ven', 'Veneno'], ['sang', 'Corte']];
function encantar(p, u, k) {
  if (!ENCANTOS[k]) return; if (!servicoPerto(u, 'ferreiro')) return tell(p, 'Procure o Mestre ferreiro para encantar'); bagOf(p);
  if (countMat(p, 4) < 2 || p.gold < 150) return tell(p, 'Pede 2 essências fantasma e 150 de ouro');
  for (let q = 0; q < 2; q++) takeOne(p, p.bag.findIndex(it => it.t === 'm' && it.i === 4));
  p.gold -= 150; p.encanto = ENCANTOS[k][0]; ofGanha(p, 'encantador', 6); tell(p, `Arma encantada: ${ENCANTOS[k][1]}`);
}
function encantoGolpe(a, b) { const p = a.pl && PL.get(a.pl); if (p && p.encanto && rnd() < .2 + ofNv(p, 'encantador') * .03) aplica(b, p.encanto, 4, Math.min(atkOf(a) * .15, maxHp(b) * .03), a); }
// ---- pets: comprados do caçador; um ativo por vez; crescem com os abates do dono ----
const PET_TIPOS = {
  lobo: ['Lobo', 'BLACKWOLF', 600, 'Luta ao seu lado'], fada: ['Espírito curandeiro', 'GHOST', 900, 'Cura você aos poucos'],
  gosma: ['Gosma catadora', 'SLIME', 500, 'Traz materiais de vez em quando'], aranha: ['Aranha farejadora', 'SPIDER', 500, 'Avisa de inimigos e baús por perto']
};
const PET_ICO = { lobo: 'wolf', fada: 'ghost', gosma: 'drop', aranha: 'web', corvo: 'eye', toupeira: 'rock' }; // ícone de cada pet na lista
const petNv = (p, t) => Math.min(10, 1 + (Math.sqrt(((p.pets || {})[t] || 0) / 6) | 0));
function petCmd(p, u, t) { // comprar (se ainda não tem), chamar ou guardar
  const T_ = PET_TIPOS[t]; if (!T_) return; p.pets = p.pets || {};
  if (p.pets[t] === undefined) {
    if (!T_[2]) return tell(p, 'Este pet só se conquista');
    if (!servicoPerto(u, 'domador')) return tell(p, 'Compre pets com um domador perto de uma capital'); if (p.gold < T_[2]) return tell(p, `Faltam ${Math.ceil(T_[2] - p.gold)} de ouro`);
    p.gold -= T_[2]; p.pets[t] = 0;
  }
  p.pet = p.pet === t ? '' : t; p.petT = 0; tell(p, p.pet ? `${T_[0]} está com você` : `${T_[0]} foi descansar`);
}
function petTick(p, u) {
  if ((G.t + u.id) % 20) return;
  const meus = units.filter(w => w.pet && w.dono === p.id && w.hp > 0), t = p.pet; let w = meus.find(q => q.pet === t && q.ally === u.id);
  for (const q of meus) if (q !== w) q.hp = 0, q.porPL = 1;
  if (!t || !PET_TIPOS[t]) return;
  const nv = petNv(p, t);
  if (!w) {
    if (G.t < (p.petT || 0)) return; const k = K[PET_TIPOS[t][1]];
    w = spawn(k, u.x | 0, u.y | 0, { age: 1, ally: u.id, pet: t, dono: p.id, n: PET_TIPOS[t][0] }); if (!w) return; w.pow = t === 'dragao' ? .3 + nv * .05 : 1 + nv * .12; w.hp = maxHp(w); p.petT = G.t + 1200; return; // se cair, volta em 1 minuto
  }
  p.petT = G.t + 1200; w.pow = t === 'dragao' ? .3 + nv * .05 : 1 + nv * .12; const s = G.t / 20 | 0;
  if ((t === 'fada' || t === 'fadinha') && s % 5 === 0 && u.hp < maxHp(u)) { u.hp = Math.min(maxHp(u), u.hp + maxHp(u) * (.02 + nv * .004)); puff(u.x, u.y - .6, '#8dff9a', 5, .8); }
  if (t === 'gosma' && s % Math.max(20, 50 - nv * 3) === 0) { const m = pick([ERVA, COGU, 2, ORE0]); if (addItem(p, 'm', m)) tell(p, `Sua gosma trouxe: ${MATS[m][0]}`); }
  if (t === 'aranha' && s % 15 === 0) {
    const r = 9 + nv, inimigo = units.some(q => q.hp > 0 && isMon(q.k) && hostile(u, q) && dist(u.x, u.y, q.x, q.y) < r);
    let bau = false; for (let b = -r; b <= r && !bau; b++) for (let a = -r; a <= r; a++) if (inside(u.x + a, u.y + b) && obj[at(u.x + a | 0, u.y + b | 0)] === OB.CHEST) { bau = true; break; }
    if (bau || inimigo) tell(p, `Sua aranha sente ${bau ? 'um baú' : 'um inimigo'} por perto`);
  }
}
function petAbate(a) { const p = a.pl && PL.get(a.pl); if (p && p.pet && p.pets) { const n = petNv(p, p.pet); p.pets[p.pet]++; if (petNv(p, p.pet) > n) tell(p, `${PET_TIPOS[p.pet][0]} subiu para o nível ${petNv(p, p.pet)}`); } }
// ---- companheiros: ordem do líder e afinidade ----
const ORDENS = { lutar: 'Lutar', proteger: 'Proteger', coletar: 'Coletar' };
const afinNv = w => Math.min(5, (w.afin || 0) / 15 | 0);
const companhia = lead => units.filter(w => w !== lead && !w.pl && !w.pet && w.hp > 0 && w.party && w.party === lead.party && dist(w.x, w.y, lead.x, lead.y) < 14);
function afinAbate(a) {
  if (!a.party) return; const lead = a.pl ? a : units.find(w => w.pl && w.party === a.party); if (!lead) return;
  for (const w of companhia(lead)) { const n = afinNv(w); w.afin = (w.afin || 0) + 1; if (afinNv(w) > n) tell(PL.get(lead.pl), `Afinidade com ${w.n}: nível ${afinNv(w)}`); }
}
function compTick(u, lead) { // chamado para cada companheiro, uma vez por segundo
  const p = PL.get(lead.pl); if (!p) return;
  if (p.ordem === 'proteger' && lead.hp < maxHp(lead) * .5 && !(G.t < (u.protT || 0))) { u.protT = G.t + 400; lead.shield = G.t + 40; puff(lead.x, lead.y - .5, '#ffe98a', 10, 1); tell(p, `${u.n} protegeu você`); }
  if (p.ordem === 'coletar' && !(G.t < (u.colT || 0))) { if (u.colT && addItem(p, 'm', pick([ERVA, ERVA, COGU]))) tell(p, `${u.n} trouxe ingredientes`); u.colT = G.t + 900; }
  if (afinNv(u) >= 2 && !(G.t < (u.combT || 0))) { // golpe combinado com outro companheiro de afinidade
    const outro = companhia(lead).find(w => w !== u && afinNv(w) >= 2 && w.cls !== u.cls), f = outro && near(lead, 4, w => hostile(lead, w) && !isPrey(w.k));
    if (f) { u.combT = outro.combT = G.t + 400; vfx('ring', f.x, f.y, '#ffd23f', { r: 2, t: 20 }); say(`${u.n} e ${outro.n}: golpe combinado!`, '#ffd23f'); hurt(f, atkOf(u) + atkOf(outro)); if (f.hp <= 0) kill(lead, f); }
  }
}
// ---- painel ----
function oficiosPane(p, u) {
  const bot = (t, id, off, fn, cls = 'wide') => { const b = el('button', cls, t); b.type = 'button'; b.id = id; b.disabled = !!off; b.onclick = () => { fn(); bagKey = ''; }; return b; };
  const rows = [head('Meus pets'), note('Compre pets com o Domador perto de uma capital.')];
  for (const [t, [n, , , d]] of Object.entries(PET_TIPOS)) if ((p.pets || {})[t] !== undefined) {
    const b = bot(`${n}, nível ${petNv(p,t)}: ${d}. ${p.pet === t ? 'Guardar' : 'Chamar'}`, 'pet-' + t, false, () => cmd('pet',t));
    b.prepend(iconEl(iconOf(PET_ICO[t] || 'star', '#c9b8ff'), 24), ' '); rows.push(b);
  }
  rows.push(head('Companheiros'), el('div', 'sklist', ...Object.entries(ORDENS).map(([id, n]) => bot(n, 'ord-' + id, false, () => cmd('ordem', id), 'skchip' + ((p.ordem || 'lutar') === id ? ' on' : '')))));
  const c = u.party ? companhia(u) : []; rows.push(note(c.length ? c.map(w => `${w.n}: afinidade ${afinNv(w)}`).join(' · ') : 'Ninguém no grupo por perto.'));
  rows.push(head(`Meus ofícios (${(p.ofs || []).length}/3)`), note('Aprenda ou troque ofícios com o Mestre de ofícios perto de uma capital.'));
  for (const [id,[n,d]] of Object.entries(OFICIOS)) if (ofEscolhido(p,id) || (p.prof || {})[id]) rows.push(note(`${n} — nível ${ofNv(p,id)}${ofEscolhido(p,id) ? ' (ativo)' : ' (inativo)'}. ${d}`));
  return rows;
}
