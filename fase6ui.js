// Tela da Fase 6: painel Aventuras, desenho das montarias, seta do tesouro e taberneiro.
function aventurasPane(p, u) {
  const a = p.ad || {}, rows = [], bot = (t, x, off, on) => { const b = el('button', 'wide' + (on ? ' on' : ''), t); b.type = 'button'; b.disabled = !!off; b.onclick = () => { cmd('av', x); bagKey = ''; }; return b; };
  // ícone da montaria no botão (o desenho não é quadrado)
  const comIcone = (b, id) => { const s = (montArt || (montArt = montSprites()))[montaria(id)][0], c = iconEl(s, 34); c.style.height = 34 * s.height / s.width + 'px'; c.style.verticalAlign = 'middle'; c.style.marginRight = '6px'; b.prepend(c); return b; };
  rows.push(head(`Relíquias (até ${REL_MAX} equipadas)`));
  const rel = a.rel || [];
  if (!rel.length) rows.push(note('Nenhuma ainda. Vêm de masmorras lendárias, chefes, tesouros e ruínas.'));
  for (const id of rel) { const on = (a.eq || []).includes(id); rows.push(bot(`${RELIQUIAS[id][0]}: ${RELIQUIAS[id][2]}`, 'rel:' + id, false, on)); }
  rows.push(head('Minhas montarias'), note('Compre montarias com o Mestre de estábulo ou balões com Santos Dumont. Montarias conquistadas aparecem aqui.'));
  for (const [id, nome, , res, , desc] of MONTARIAS) if (temMont(p,id)) rows.push(comIcone(bot(`${a.ride === id ? 'Desmontar' : 'Montar'} ${nome} (afinidade ${afinMont(p,id)}, resistência ${Math.round(res*100)}%). ${desc}`, 'montar:' + id,false,a.ride === id),id));
  rows.push(head('Tesouros e arqueologia'), note(a.mapa !== undefined ? 'Você tem um mapa: siga a seta vermelha.' : 'Sem mapa do tesouro.'));
  rows.push(a.mapa !== undefined ? bot('Cavar', 'cavar', !noX(p, u)) : bot('Comprar mapa do tesouro (250)', 'mapa'), bot('Entregar artefatos a um mago', 'artefatos', !mageNear(u)));
  const cr = a.cron || [];
  rows.push(head(`Crônicas dos Veladores (${cr.length}/${CRONICAS.length})`), ...(cr.length ? cr.map(i => note(CRONICAS[i])) : [note('Procure inscrições, estátuas, ruínas e masmorras.')]));
  rows.push(head('Títulos e conquistas'));
  let secretas = 0;
  for (const [id, f] of Object.entries(FEITOS)) {
    const tem = temFeito(p, id); if (!tem && f[5]) { secretas++; continue; }
    rows.push(tem ? bot(`${f[0]}${f[4] ? `: ${f[4]}` : ''}`, 'titulo:' + id, false, a.tit === id) : note(`${f[0]}: ${f[1]} (${Math.min(f[3], (a.n || {})[f[2]] || 0)}/${f[3]})`));
  }
  if (secretas) rows.push(note(`${secretas} conquistas secretas por descobrir.`));
  rows.push(head('Pets: raridade e poder no nível 5'), ...Object.keys(a && p.pets || {}).filter(t => PET_TIPOS[t]).map(t => note(`${PET_TIPOS[t][0]} (${PET_RARO[t] || 'comum'}, nível ${petNv(p, t)}): ${petNv(p, t) >= 5 ? '' : 'no nível 5, '}${PET_DOM[t] || ''}`)));
  return rows;
}
// montaria desenhada por baixo do herói
let montArt = null;
function montSprites() {
  const q = (pal, linhas) => { const a = spr(linhas, pal); return [a, flip(a)]; };
  const corpo = ['..........hh.', '.........hhhh', '.........hheh', 'm.......mhhnn', 'mmhhhhhhmhh..', '.mhhsssshhh..', '..hhhhhhhhh..', '..h.h...h.h..', '..k.k...k.k..'];
  return [
    q({ h: '#a8713f', m: '#3d2414', e: '#241626', n: '#d9a877', s: '#e8404f', k: '#241626' }, corpo),
    q({ h: '#6f7590', m: '#4a4f68', e: '#ffd23f', n: '#c9cedb', s: '#8a5a30', k: '#2c2f40' }, corpo),
    q({ h: '#6b4429', m: '#6b4429', e: '#241626', n: '#d99a68', s: '#4a7ac0', k: '#3d2414' }, ['.........h.h.', '.........hhhh', '.........hehh', '..hhhhhhhhhnn', '.hhhsssshhhh.', 'hhhhsssshhhh.', '.hhhhhhhhhh..', '.hh.hh..hh.h.', '.kk.kk..kk.k.']),
    q({ h: '#d9a441', w: '#fff5e4', m: '#a8713f', e: '#241626', n: '#ffd23f', s: '#7b33b5', k: '#8a5a30' }, ['..ww......ww.', '..wwww...wwww', '...wwww..wwew', 'm...wwwwhwwnn', 'mmhhhwwhhhh..', '.mhhsssshhh..', '..hhhhhhhhh..', '..h.h...h.h..', '..k.k...k.k..']),
    q({ h: '#c23a3a', w: '#7a1f2e', m: '#8f2a2a', e: '#ffd23f', n: '#f2b8a0', s: '#3b2d54', k: '#3d1420' }, ['ww........h.h', 'wwww.....hhhh', '.wwwww...hheh', 'm..wwwww.hhnn', 'mmhhhwwhhhh..', '.mmhsssshhh..', '..hhnnnnhhh..', '..h.h...h.h..', '..k.k...k.k..']),
    q({ h: '#bfe8ff', m: '#8fd0ff', e: '#241626', n: '#ffffff', s: '#8dff9a', k: '#5a7ab0', a: '#fff5a8' }, ['........a.a..', '.........aaa.', '.........hheh', 'm.......mhhnn', 'mmhhhhhhmhh..', '.mhhsssshhh..', '..hhhhhhhhh..', '..h.h...h.h..', '..k.k...k.k..']),
    q(BALAO_PAL, balaoLinhas())
  ];
}
function drawMontado(u) {
  const esq = u.dir === 2, s = (montArt || (montArt = montSprites()))[u.mt - 1][esq ? 1 : 0], voa = u.mt === 4 || u.mt === 5 || u.mt === 7;
  const x = Math.round(u.x * T), y = Math.round(u.y * T), passo_ = u.moving ? frame >> 3 & 1 : 0, alto = u.mt === 7 ? 16 + (frame >> 4 & 1) * 2 : voa ? 4 + (frame >> 4 & 1) : 0;
  cx.fillStyle = 'rgba(30,20,60,.25)'; cx.fillRect(x - 6, y + 1, 13, 2);
  const mt = u.mt; u.mt = 0;
  // balão: envelope acima da cabeça, cordas e cesta na altura da cintura; o herói fica dentro da cesta (a cesta é desenhada por cima das pernas)
  let balB = null, balY = 0, balH = 0; if (mt === 7) { balB = balaoSprite(u.balV | 0)[esq ? 1 : 0]; balH = Math.round(balB.height * 22 / 25); balY = y - 17 - alto - balH; cx.drawImage(balB, 0, 0, balB.width, balH, x - (balB.width >> 1), balY, balB.width, balH); cx.fillStyle = '#5e3c20'; cx.fillRect(x - 6, balY + balH, 1, y - 2 - alto - balY - balH); cx.fillRect(x + 5, balY + balH, 1, y - 2 - alto - balY - balH); }
  if (voa && mt !== 7 && !(G.vest && G.vest[u.id] && G.vest[u.id].mont)) criaDesenha(mt === 4 ? 'grifo' : 'dragao', x, y - 9 - alto, ((frame + u.id * 5) / 5 | 0) % CRIA_Q, esq, .85);
  cx.save(); cx.translate(0, (mt === 7 ? -2 : voa ? -9 : -5) - alto - passo_); drawUnit(u); cx.restore(); u.mt = mt;
  if (balB) { const bt = y - 2 - alto; cx.fillStyle = '#5e3c20'; cx.fillRect(x - 8, bt, 16, 2); cx.fillStyle = '#c9a06a'; cx.fillRect(x - 7, bt + 2, 14, 3); cx.fillStyle = '#5e3c20'; cx.fillRect(x - 7, bt + 5, 14, 1); }
  const pele = G.vest && G.vest[u.id] && G.vest[u.id].mont;
  if (pele) criaDesenhaDados(pele, x, y - alto - passo_ + 1, esq);
  else if (!voa) cx.drawImage(s, x - (s.width >> 1), y - s.height + 3 - alto - passo_);
}
// marcas por cima dos bonecos: relíquias brilham, terra sombria corrompe os monstros
function fase6Marcas(u, x, y, h) {
  // (o morador com balão é desenhado em drawUnit, como montado: ver moradorBalao)
  if (u.rel) u.rel.forEach((id, n) => { const q = (frame / 50 + n / 2) % 1; cx.globalAlpha = 1 - q; cx.fillStyle = RELIQUIAS[id][1]; cx.fillRect(Math.round(x + Math.sin(frame / 20 + n * 3) * 6), Math.round(y - q * h - 2), 1, 1); cx.globalAlpha = 1; });
  if (u.k > 3 && isMon(u.k) && ter[at(u.x, u.y)] === TER.DARK && u.y < SH) { cx.fillStyle = '#c04dff'; const q = (frame / 30 + u.id * .37) % 1; cx.globalAlpha = 1 - q; cx.fillRect(x - 4 + (u.id % 8), Math.round(y - q * h), 2, 2); cx.globalAlpha = 1; cx.fillStyle = '#ff4a5e'; cx.fillRect(x - 2, y - h + 4, 1, 1); cx.fillRect(x + 1, y - h + 4, 1, 1); }
}
function setaTesouro() {
  const u = mode === 'aventura' && meUnit(), p = u && (net.guest ? net.p : PL.get('eu')), i = p && p.ad && p.ad.mapa; if (i === undefined || i === null || u.y >= SH) return;
  const x = X(i) + .5, y = Y(i) + .5, d = Math.hypot(x - u.x, y - u.y);
  if (d < 14) { cx.strokeStyle = '#e8404f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x * T - 4, y * T - 4); cx.lineTo(x * T + 4, y * T + 4); cx.moveTo(x * T + 4, y * T - 4); cx.lineTo(x * T - 4, y * T + 4); cx.stroke(); }
  if (d < 3) return;
  cx.save(); cx.translate(u.x * T, u.y * T - 6); cx.rotate(Math.atan2(y - u.y, x - u.x)); cx.translate(22, 0);
  cx.fillStyle = OUT; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-2, -6); cx.lineTo(-2, 6); cx.fill(); cx.fillStyle = '#e8404f'; cx.beginPath(); cx.moveTo(6, 0); cx.lineTo(-1, -4); cx.lineTo(-1, 4); cx.fill(); cx.restore();
}
// o taberneiro recebe a chave roxa
{
  const fala = FIXOS.tab.fala;
  FIXOS.tab.fala = function () {
    const [t, acoes] = fala.call(this), p = net.guest ? net.p : PL.get('eu'); if (!p || virado()) return [t, acoes];
    const chave_ = (p.bag || []).some(q => q.t === 'm' && q.i === CHAVE), aberto = p.ad && p.ad.portal;
    if (!chave_ && !aberto) return [t, acoes];
    return [t, [...acoes, [aberto ? 'Descer pela passagem secreta' : 'Entregar a chave roxa', () => { gorilaAte = performance.now() + 3000; conversa = ''; cmd('av', 'portal'); }]]];
  };
}

// ---- balão: sprite procedural maior, com sombra; 4 visuais: listrado vermelho/branco e 3 cores sólidas ----
const BALAO_BASE = { K: '#3b2a20', Y: '#ffd23f', B: '#8a5a30', b: '#5e3c20', T: '#d9a86a' };
const BALAO_PALS = [
  { ...BALAO_BASE, R: '#d9423e', r: '#9e2a28', W: '#f5efe0', o: '#f06a5e', p: '#f5efe0', g: '#9e2a28', h: '#f06a5e', G: '#fffbe0', c: '#f5efe0' },
  { ...BALAO_BASE, W: '#3d7fd6', p: '#6aa6ec', g: '#2a5a9a', h: '#9cc8f5', G: '#fffbe0', c: '#f5efe0' },
  { ...BALAO_BASE, W: '#3fa34d', p: '#6cc47a', g: '#267a36', h: '#9ee0a8', G: '#fffbe0', c: '#f5efe0' },
  { ...BALAO_BASE, W: '#7b33b5', p: '#9d5cd3', g: '#5a2288', h: '#c9a0ee', G: '#fffbe0', c: '#f5efe0' }
];
const BALAO_PAL = BALAO_PALS[0];
const BALAO_NOMES = ['listrado vermelho e branco', 'azul', 'verde', 'roxo'];
let balSpr = null;
function balaoSprite(v) { balSpr ||= [0, 1, 2, 3].map(k => { const a = spr(balaoLinhas(k), BALAO_PALS[k]); return [a, flip(a)]; }); return balSpr[v] || balSpr[0]; }
function balaoLinhas(v = 0) {
  // envelope redondo com textura de pontinhos, brilho em estrela, cordas finas e cesta de madeira clara
  const base = v === 0 ? 'R' : 'W', dark = v === 0 ? 'r' : 'g', hi = v === 0 ? 'o' : 'h', dot = v === 0 ? 'W' : 'p';
  const GL = [[6, 3], [5, 4], [6, 4], [7, 4], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [5, 6], [6, 6], [7, 6], [6, 7]];
  const L = [];
  for (let y = 0; y < 22; y++) {
    let r = '';
    for (let x = 0; x < 20; x++) {
      const cx = (x - 9.5) / 9.2, cy = (y - 10.4) / 11.2, d = cx * cx + cy * cy;
      if (d > 1) { r += '.'; continue; }
      if (d > .88) { r += 'K'; continue; }
      if (GL.some(([gx, gy]) => gx === x && gy === y)) { r += 'G'; continue; }
      const sh = cx * .45 + cy * .6;
      if (sh > .5) r += dark;
      else if (sh < -.55) r += hi;
      else r += (x * 3 + y * 5) % 7 === 0 || (x + y * 2) % 11 === 0 ? dot : base;
    }
    L.push(r);
  }
  for (let y = 22; y < 25; y++) {
    const r = Array(20).fill('.'), xl = y === 22 ? 6 : y === 23 ? 6 : 5, xr = 19 - xl;
    r[xl] = 'c'; r[xr] = 'c'; r[xl - 1] = 'K'; r[xr + 1] = 'K';
    L.push(r.join(''));
  }
  for (let y = 25; y < 29; y++) {
    const r = Array(20).fill('.');
    for (let x = 4; x <= 15; x++) r[x] = x === 4 || x === 15 ? 'K' : y === 25 ? 'T' : y === 28 ? 'b' : (x + y) % 3 ? 'B' : 'b';
    L.push(r.join(''));
  }
  return L;
}
// Santos Dumont: fica numa cidade (como o Ajudante), vende balões de 3000 de ouro
let santosF = null;
const santosSprite = () => santosF || (santosF = spr(['..kkkk..', '..kkkk..', '..kkkk..', 'kkkkkkkk', '..sese..', '..mmmm..', '..ssss..', '.wwrrww.', '.wwwwww.', '.cccccc.', '.cc..cc.', '.bb..bb.', '.kk..kk.'], { k: '#1d1d24', s: '#e0a070', e: '#241626', m: '#3d2414', w: '#f3ead0', r: '#c0392b', c: '#2c3e5a', b: '#4a2f22' }));
FIXOS.santos = { n: 'Santos Dumont', retrato: () => { const k = 'santos'; if (!RETRATOS[k]) { const f = santosSprite(), c = document.createElement('canvas'); c.width = c.height = 11; const g = c.getContext('2d'); g.fillStyle = '#4d3159'; g.fillRect(0, 0, 11, 11); g.drawImage(f, 11 - f.width >> 1, Math.max(0, 11 - f.height)); RETRATOS[k] = c.toDataURL(); } return k; },
  fala: () => ['Bom dia! Eu voo de balão desde jovem. Ele anda devagar, mas passa por cima de água e de montanhas. Custa 3000 de ouro. Escolha a cor:', BALAO_NOMES.map((cor, k) => [`Balão ${cor}`, () => cmd('av', 'comprar:balao:' + k)])] };

// Catálogos dos mestres: o diálogo abre somente quando o herói está perto.
// O motor valida localização, ouro, materiais e desbloqueios novamente.
function falaServico(id) {
  const p = meInfo(), u = meUnit();
  if (!p || !u || !servicoPerto(u,id)) return ['Aproxime-se para conversar.', []];
  const a = [], add = (t,c,x,off=false) => a.push([t,() => cmd(c,x),off]);
  const dinheiro = `Você tem ${Math.floor(p.gold)} de ouro.`;
  if (id === 'estabulo') {
    for (const [k,n,,res,preco,d] of MONTARIAS) {
      if (k === 'balao') continue;
      const tem = temMont(p,k), bloqueado = (k === 'grifo' && !(p.alto >= 6)) || (k === 'dragao' && !n6(p,'dragao'));
      if (tem) add(`${n} · adquirido`, 'av','montar:'+k,true);
      else add(`${n}${preco ? ' · '+preco+' ouro' : ' · conquista'} — ${d}`,'av','comprar:'+k,!preco || bloqueado || p.gold < preco);
    }
    return [`Aqui você compra montarias e conhece as conquistas que as liberam. ${dinheiro} As suas montarias ficam em Aventuras.`,a];
  }
  if (id === 'domador') {
    for (const [k,[n,,preco,d]] of Object.entries(PET_TIPOS)) {
      const tem = (p.pets || {})[k] !== undefined;
      add(`${n} · ${tem ? 'adquirido' : preco ? preco+' ouro' : 'conquista'} — ${d}`,'pet',k,tem || !preco || p.gold < preco);
    }
    return [`Escolha um companheiro. Pets evoluem com seus abates; os adquiridos podem ser chamados em Ofícios. ${dinheiro}`,a];
  }
  if (id === 'mestre') {
    for (const [k,[n,d]] of Object.entries(OFICIOS)) {
      const tem = ofEscolhido(p,k);
      add(`${tem?'Soltar':'Aprender'} ${n} · nv. ${ofNv(p,k)} — ${d}`,'oficio',k,!tem && (p.ofs || []).length >= 3);
    }
    return [`Escolha até três ofícios (${(p.ofs || []).length}/3). Seu progresso fica guardado ao trocar de profissão.`,a];
  }
  if (id === 'alquimista') {
    for (const [k,P] of POCOES.entries()) {
      const rec = P.rec.map(([m,n]) => `${MATS[m][0]} ${countMat(p,m)}/${n}`).join(', ');
      add(`${P.n} — ${rec} · ${P.d}`,'fabricar',k,!canCraft(p,k));
    }
    return ['Traga ingredientes para fabricar poções e ensopados. Cada receita mostra quanto você possui e quanto precisa.',a];
  }
  if (id === 'ferreiro') {
    for (const [x,t,i] of [[0,'w',u.wp||0],[1,'a',u.ar||0]]) if (i) {
      const n = forjaNv(p,t,i), c = forjaCusto(n+1), limite = 2 + (ofNv(p,'ferreiro') >> 1);
      add(`${itemName({t,i})} +${n}${n >= FORJA_MAX ? ' · máximo' : ` → +${n+1} · ${c.ouro} ouro · ferro ${countMat(p,ORE0)}/${c.ferro}${c.mithril ? ' · mithril '+countMat(p,ORE0+3)+'/1' : ''}${n+1>limite ? ' · treine Ferreiro' : ''}`}`,'forjar',x,n>=FORJA_MAX || n+1>limite || p.gold<c.ouro || countMat(p,ORE0)<c.ferro || countMat(p,ORE0+3)<c.mithril);
    }
    for (const [k,r] of Object.entries(RECEITAS)) if (!(p.ad?.rel || []).includes(k)) add(`${RELIQUIAS[k][0]} · ${r.ouro} ouro · ${r.m.map(([n,q])=>`${n} ${temMat(p,matId(n))}/${q}`).join(', ')}`,'av','forjar:'+k,p.gold<r.ouro || r.m.some(([n,q])=>temMat(p,matId(n))<q));
    for (const [k,[v,n]] of ENCANTOS.entries()) add(`Encantar: ${n} · 150 ouro · essências ${countMat(p,4)}/2`,'encantar',k,p.gold<150 || countMat(p,4)<2 || p.encanto===v);
    return [`Melhore equipamentos vestidos, fabrique relíquias ou encante sua arma. ${dinheiro}`,a];
  }
  return ['Olá!',[]];
}
for (const [id,[n]] of Object.entries(SERVICOS)) FIXOS[id] = { n, retrato: () => retratoNpc(id), fala: () => falaServico(id) };
