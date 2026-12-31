// Funções de teste do modo Criador (dentro de Opções). Vale também para o "personagem de teste" criado por aqui.
const TST_CHEFES = [
  ...Object.keys(WBOSS).filter(k => !WBOSS[k].evil).map(k => [WBOSS[k].n, (x, y) => summonBoss(x, y, +k)]),
  ['Rei do Mal', (x, y) => { if (G.evil) return 'O Rei do Mal já está no mapa (veja em "Ir a um lugar")'; awaken(x | 0, y | 0); if (!G.evil) return 'Escolha um chão firme'; }],
  ...[['Diego, o Rei Afogado', 'SOBERANO', 1.6, { ilha: 1 }], ['Morwenna, a bruxa', 'BRUXA', 1.5, { bruxa: 1 }], ['Cogumelo Colossal', 'COGUMELO', 1.2, { mini: 1 }], ['Dragão Ancião', 'DRAGON', 2.4, { anciao: 1 }]]
    .map(([n, k, vida, o]) => [n, (x, y) => tstNasce(K[k], x, y, { n, boss: 1, ...o }, u => { u.pow = vida; })]),
  ...MINIS.map(([id, k, n, , , , forca]) => [n, (x, y) => tstNasce(K[k], x, y, { n, boss: 1, mini: id }, u => { u.pow = (u.pow || 1) * forca; u.home = [u.x | 0, u.y | 0]; })]),
  ['Balbog, o Colosso das Cinzas', (x, y) => tstNasce(K.DEMON, x, y, { n: 'Balbog, o Colosso das Cinzas', boss: 1, abis: 1 })],
  ...MYTH_BEASTS.map(([n, k]) => [n, (x, y) => tstNasce(K[k], x, y, { n, boss: 1 }, u => { u.myth = year() + 40; })])
];
const TST_BICHOS = [
  ...RACES.map((R, k) => ['Morador: ' + R.sg, k]), ...RACES.map((R, k) => ['Soldado: ' + R.sg, k, { job: 'soldado' }]),
  ...BEASTS.map((b, i) => [b.sg, i + 4]),
  ['Feiticeiro do Rei', K.SKEL, { mal: 1, feit: 1, n: 'Feiticeiro do Rei' }], ['Demônio Voador', K.DEMON, { mal: 1, voa: 1, n: 'Demônio Voador' }],
  ['Guarda do Rei', K.OGRE, { mal: 1, capitao: 1, n: 'Guarda do Rei' }], ['Totem do Mal', K.SKEL, { mal: 1, totem: 1, n: 'Totem do Mal' }]
];
// casa mais próxima em que a criatura consegue ficar
function tstChao(x, y, k) {
  x |= 0; y |= 0;
  for (let r = 0; r < 40; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inside(x + a, y + b) && walk(at(x + a, y + b), k)) return [x + a, y + b];
  return null;
}
function tstNasce(k, x, y, o, depois) {
  const p = tstChao(x, y, k); if (!p) return 'Não há chão para isso aqui perto';
  const reg = p[1] >= MY ? { reg: regAt(p[0], p[1]) + 1, home: p } : {};
  const u = spawn(k, p[0], p[1], { ...(k < 4 ? { age: ADULT + 4 } : {}), ...reg, ...o }); if (depois) depois(u); u.hp = maxHp(u); index();
}
function tstVai(x, y, mapa) {
  if (mapa === undefined) delete G.olha; else { G.olha = mapa; if (!povoado(mapa)) popula(mapa); }
  const u = mode === 'aventura' && meUnit();
  if (u) { const p = tstChao(x, y, u.k); if (!p) return 'Não há chão lá'; teleport(u, p[0], p[1]); u.gate = G.t + 60; index(); return; }
  showLayer(camadaDe(x, y)); cam.x = x * T; cam.y = y * T;
}
function tstLugares() {
  const M = G.mapas || { porta: [] }, l = [...vils.values()].map(v => [v.n, () => tstVai(v.x, v.y)]);
  for (const [n, nome, dx, dy] of [[1, 'Floresta da Bruxa', 40, 16], [3, 'Montanha do dragão', 64, 36], [0, 'Ilha das Sombras', 60, 22], [2, 'Reino sob a Montanha', 40, 24]]) {
    const i = M.porta[n]; if (i === undefined) continue;
    l.push([nome + ': entrada', () => tstVai(X(i) + .5, Y(i) + 3)], [nome + ': dentro', () => tstVai(regX(n) + dx, regY(n) + dy, n)]);
  }
  if (G.evil) l.push(['Castelo do Rei do Mal', () => tstVai(G.evil.x, G.evil.y + 8)]);
  return l;
}
// personagem: se ainda não há um, cria o de teste
function tstHeroi(f) {
  if (!meUnit()) {
    if (mode !== 'criar') return 'Seu personagem não está vivo';
    enter({ race, name: 'Testador', style, cls, special: spSkill }); PL.get('eu').testador = 1;
  }
  const r = f(PL.get('eu'), meUnit()); cardKey = null; bagKey = ''; panels(); save(); return r;
}
const tstPula = alvo => { let t = Math.floor(G.t / DAY) * DAY + Math.round(DAY * alvo); if (t <= G.t) t += DAY; G.t = t; };
const TST_ACOES = {
  corpos: () => {
    const [x, y] = tstAlvo(); [0, 1, 2, 3, K.SHEEP, K.COW, K.DEER, 0].forEach((k, n) => { const p = tstChao(x + (n % 4) * 2 - 3, y + (n >> 2) * 2 - 1, k); if (p) deixaResto({ k, x: p[0] + .5, y: p[1] + .7, mix: -1 }); });
    const q = tstChao(x + 5, y, 0); if (q) decNovo({ x: q[0] + .5, y: q[1] + .8, k: 0, m: -1, t: G.t - 40, tr: 1 });
    return 'Corpos e um tronco no chão';
  },
  apodrecer: () => { for (const r of G.restos || []) r.c = (r.c || 0) + 1200; G.apod = (G.apod || 0) + 2400; return 'Apodreceu mais um pouco'; },
  coveiro: () => { const [x, y] = tstAlvo(); G.coveiroT = []; covNasce(); const l = covTodos(); if (!l.length) return 'Precisa de uma vila'; l.forEach((u, n) => { const p = tstChao(x + n * 3 - 4, y, u.k); if (p) { u.x = p[0] + .5; u.y = p[1] + .5; u.path = null; } }); index(); return 'Coveiros: ' + l.length; },
  lobos: () => { const [x, y] = tstAlvo(); for (let n = 0; n < 3; n++) tstNasce(K.WOLF, x + 7, y + n, {}); return 'Lobos por perto'; },
  amanhecer: () => { tstPula(.08); return 'Amanheceu'; },
  anoitecer: () => { tstPula(.62); return 'Anoiteceu'; },
  estacao: () => { G.t = (Math.floor(G.t / SEASON_LEN) + 1) * SEASON_LEN + Math.round(DAY * .1); return 'Estação: ' + SEASONS[season()]; },
  anos: () => { for (let n = 0; n < YEAR * 10; n++) tick(); fx = []; return 'Passaram 10 anos'; },
  ouro: () => tstHeroi((p, u) => CODIGOS.OURO(p, u)),
  nivel: () => tstHeroi((p, u) => CODIGOS.NIVEL(p, u)),
  armas: () => tstHeroi(p => { WEAPONS.forEach((w, i) => { if (!bagOf(p).some(it => it.t === 'w' && it.i === i)) bagOf(p).push({ t: 'w', i, n: 1 }); }); return 'Todas as armas na mochila'; }),
  montarias: () => tstHeroi(p => { for (const m of MONTARIAS) ganhaMont(p, m[0]); return 'Todas as montarias: escolha no Inventário, em Aventuras'; }),
  guerra: () => { G.semGuerra = 0; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { setWar(a, b, true); G.rel[key(a, b)] = -70; } return 'Guerra entre todos os povos'; },
  paz: () => { for (const k of Object.keys(G.war)) { delete G.war[k]; G.rel[k] = 0; } return 'Paz feita'; },
  limpar: () => {
    const E = G.evil; for (let i = 0; i < W * SH; i++) if (tainted(i) && !(E && dist(X(i), Y(i), E.x, E.y) <= CASTLE + 3)) { ter[i] = TER.GRASS; obj[i] = 0; od[i] = rnd() * 250 | 0; }
    G.purge = null; paintLand(); miniDirty = true; return 'Corrupção limpa';
  }
};
// física: dispara cada efeito no meio da tela
const TST_FIS = [['empurrao', 'Empurrão'], ['projetil', 'Projéteis em arco'], ['fogo', 'Fogo com vento e chuva'], ['terreno', 'Terreno (lentidão e gelo)'], ['destroi', 'Destruir o mapa']];
function tstAlvo() { return [cam.x / T, cam.y / T]; }
function tstPerto(x, y, teste) { for (let r = 0; r < 60; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && inside(x + a | 0, y + b | 0) && (y + b | 0) < SH && teste(at(x + a, y + b))) return [(x + a | 0) + .5, (y + b | 0) + .5]; return null; }
const margem = i => ter[i] >= 3 && ter[i] <= 7 && [1, -1, W, -W, 2, -2, 2 * W, -2 * W].some(d => ter[i + d] <= TER.SHOAL);
function tstGente(n, x, y) { const l = []; for (let a = 0; a < n; a++) { const p = tstChao(x + rnd() * 4 - 2, y + rnd() * 4 - 2, 0); if (p) l.push(spawn(0, p[0], p[1], { age: ADULT + 4 })); } index(); return l; }
const tstVulcao = (x, y) => (G.vulcoes || []).map(c => [X(c) + .5, Y(c) + .5]).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
const TST_FISICA = {
  f_empurrao: (x, y) => { G.fis = { ...G.fis, empurrao: 1 }; let l = units.filter(u => Math.hypot(u.x - x, u.y - y) < 5); if (!l.length) l = tstGente(6, x, y); for (const u of l) empurra(u, x, y, 4); vfx('ring', x, y, '#fff5e4', { r: 5, t: 24 }); return 'Empurrão'; },
  f_flechas: (x, y) => { G.fis = { ...G.fis, projetil: 1 }; const a = tstChao(x - 4, y, 0), alvos = tstGente(4, x + 3, y); if (!a || !alvos.length) return 'Não há chão aqui'; const u = spawn(1, a[0], a[1], { age: ADULT + 4 }); index(); alvos.forEach((b, n) => disparo(u, b, n ? 1 : .5)); return 'Flechas disparadas'; },
  f_furacao: (x, y) => { G.fis = { ...G.fis, destroi: 1 }; divine('tornado', x | 0, y | 0); return 'Furacão'; },
  f_explosao: (x, y) => { G.fis = { ...G.fis, destroi: 1 }; explode(x, y, 3); return 'Explosão'; },
  f_agua: (x, y) => { const p = tstPerto(x, y, i => ter[i] <= TER.SHOAL); if (!p) return 'Não há água'; cam.x = p[0] * T; cam.y = p[1] * T; explode(p[0], p[1], 3); return 'Explosão na água'; },
  f_cratera: (x, y) => { G.fis = { ...G.fis, destroi: 1 }; const p = tstPerto(x, y, margem); if (!p) return 'Não há margem aqui'; cam.x = p[0] * T; cam.y = p[1] * T; explode(p[0], p[1], 3); return 'Cratera na margem: a água vai entrar'; },
  f_fogo: (x, y) => { G.fis = { ...G.fis, fogo: 1 }; G.secoT = G.t + 600; G.chuvaT = 0; const p = tstPerto(x, y, i => isTree(obj[i])); if (!p) return 'Não há árvores'; G.ventoF = { a: rnd() * 6.28, t: G.t + 1200 }; disc(p[0] | 0, p[1] | 0, 1, i => ignite(i, 90)); cam.x = p[0] * T; cam.y = p[1] * T; const v = vento(); return 'Fogo com vento para ' + (Math.abs(v.x) > Math.abs(v.y) ? (v.x > 0 ? 'leste' : 'oeste') : (v.y > 0 ? 'sul' : 'norte')); },
  f_chuva: () => { G.secoT = 0; G.chuvaT = G.t + 1200; return 'Chuva por um tempo'; },
  f_vulcao: (x, y) => { let p = tstVulcao(x, y); if (!p || Math.hypot(p[0] - x, p[1] - y) > 25) { const c = tstPerto(x, y, i => ter[i] >= 4 && ter[i] <= 6); if (!c) return 'Não há chão aqui'; POWERS.volcano(c[0] | 0, c[1] | 0); p = G.vulcoes.length ? [c[0], c[1]] : null; if (!p) return 'Não deu para erguer o vulcão aqui'; } if (G.brechaT) delete G.brechaT[at(p[0], p[1])]; cam.x = p[0] * T; cam.y = p[1] * T; const a = rnd() * 6.28; impact(p[0] + Math.cos(a) * 6 | 0, p[1] + Math.sin(a) * 4 | 0); return 'Meteoro na lateral do vulcão'; },
  f_erupcao: (x, y) => { const p = tstVulcao(x, y); if (!p) return 'Não há vulcão: use "Romper vulcão" ou o poder Vulcão'; cam.x = p[0] * T; cam.y = p[1] * T; erupcao(at(p[0], p[1])); return 'Erupção'; },
  f_gelo: (x, y) => { G.fis = { ...G.fis, terreno: 1, empurrao: 1 }; disc(x | 0, y | 0, 7, i => { if (i < W * SH && ter[i] >= 4 && ter[i] <= 6) { ter[i] = TER.SNOW; if (obj[i] !== OB.HOUSE && obj[i] < OB.FARM) obj[i] = 0; } }); G.geloT = G.t + 2400; redraw(x | 0, y | 0, 9); return 'Chão de gelo: ande ou empurre para escorregar'; }
};
(() => {
  const box = $('o-testes'), grupo = (titulo, html) => { const d = document.createElement('details'); d.innerHTML = `<summary>${titulo}</summary>${html}`; box.append(d); return d; };
  const botoes = l => '<div class="row" style="flex-wrap:wrap">' + l.map(([id, n]) => `<button type="button" data-tst="${id}">${n}</button>`).join('') + '</div>';
  const escolha = (id, lista) => `<select id="${id}">${lista.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select>`;
  const feito = (r, ok) => { toast(r || ok); $('opts').close(); };
  grupo('Criar criatura', `<div class="row" style="flex-wrap:wrap">${escolha('tst-bicho', TST_BICHOS)}<select id="tst-qtd" aria-label="Quantidade"><option>1</option><option>5</option><option>10</option></select><button type="button" id="tst-criar">Criar</button></div>`);
  grupo('Chamar chefe', `<div class="row" style="flex-wrap:wrap">${escolha('tst-chefe', TST_CHEFES)}<button type="button" id="tst-chamar">Chamar</button></div>`);
  grupo('Pular o tempo', botoes([['amanhecer', 'Amanhecer'], ['anoitecer', 'Anoitecer'], ['estacao', 'Próxima estação'], ['anos', '+10 anos']]));
  const ir = grupo('Ir a um lugar', '<div class="row" style="flex-wrap:wrap"><select id="tst-lugar"></select><button type="button" id="tst-ir">Ir</button></div>');
  grupo('Personagem', botoes([['ouro', '+Ouro'], ['nivel', '+10 níveis'], ['armas', 'Todas as armas'], ['montarias', 'Todas as montarias']]));
  grupo('Corrupção e guerra', '<label class="chk"><input type="checkbox" id="tst-corr">Corrupção se espalha</label><label class="chk"><input type="checkbox" id="tst-guer">Guerras podem acontecer</label>' + botoes([['limpar', 'Limpar corrupção'], ['guerra', 'Guerra entre todos'], ['paz', 'Fazer a paz']]));
  grupo('Decomposição', botoes([['corpos', 'Soltar corpos'], ['apodrecer', 'Apodrecer mais'], ['lobos', 'Chamar lobos'], ['coveiro', 'Trazer os coveiros']]));
  grupo('Física e destruição', TST_FIS.map(([k, n]) => `<label class="chk"><input type="checkbox" data-fis="${k}">${n}</label>`).join('') + botoes([['f_empurrao', 'Empurrar'], ['f_flechas', 'Flechas'], ['f_furacao', 'Furacão'], ['f_explosao', 'Explosão'], ['f_agua', 'Explosão na água'], ['f_cratera', 'Cratera com água'], ['f_fogo', 'Fogo e vento'], ['f_chuva', 'Chuva'], ['f_gelo', 'Gelo'], ['f_vulcao', 'Romper vulcão'], ['f_erupcao', 'Erupção']]));
  box.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.fis; if (k) G.fis = { ...G.fis, [k]: e.target.checked ? 1 : 0 }; });
  let lugares = [];
  const atualiza = () => {
    $('tst-corr').checked = !G.semCorr; $('tst-guer').checked = !G.semGuerra;
    for (const c of box.querySelectorAll('[data-fis]')) c.checked = FIS(c.dataset.fis);
    lugares = tstLugares(); $('tst-lugar').replaceChildren(...lugares.map(([n], i) => new Option(n, i)));
  };
  ir.ontoggle = atualiza; $('popt').addEventListener('click', atualiza);
  $('tst-corr').onchange = e => { G.semCorr = e.target.checked ? 0 : 1; };
  $('tst-guer').onchange = e => { G.semGuerra = e.target.checked ? 0 : 1; if (G.semGuerra) toast(TST_ACOES.paz()); };
  const pronto = () => comecou || (toast('Comece um jogo primeiro'), false);
  box.addEventListener('click', e => { const id = e.target.dataset && e.target.dataset.tst; if (id && pronto()) feito(TST_FISICA[id] ? TST_FISICA[id](...tstAlvo()) : TST_ACOES[id]()); });
  $('tst-criar').onclick = () => { if (!pronto()) return; const [n, k, o] = TST_BICHOS[$('tst-bicho').value], q = +$('tst-qtd').value; let r; for (let a = 0; a < q; a++) r = tstNasce(k, cam.x / T, cam.y / T, { ...o }); feito(r, `Criado: ${q} × ${n}`); };
  $('tst-chamar').onclick = () => { if (!pronto()) return; const [n, f] = TST_CHEFES[$('tst-chefe').value]; feito(f(cam.x / T, cam.y / T), 'Chamado: ' + n); };
  $('tst-ir').onclick = () => { if (!pronto()) return; const l = lugares[$('tst-lugar').value]; if (l) feito(l[1](), l[0]); };
})();

// cada chefe com o próprio desenho no botão
function iconeChefe(n) {
  const bicho = (k, tinta) => criaIcone(S.unit[K[k]][0], tinta), w = Object.keys(WBOSS).find(k => WBOSS[k].n === n), m = MINIS.find(x => x[2] === n);
  if (w !== undefined) return criaIcone(S.unit[+w][0], WBOSS[w].col);
  if (m) return bicho(m[1]);
  if (n === 'Rei do Mal') return criaIcone((kingFrames || (kingFrames = kingSprites()))[0]);
  if (n.startsWith('Balbog')) return criaIcone(balrogQuadro(0));
  if (n === 'Dragão Ancião') return criaIcone(criaQuadro('anciao', 0));
  if (n === 'Fênix Ancestral') return criaIcone(criaQuadro('fenix', 0));
  if (n === 'Grifo Dourado') return criaIcone(criaQuadro('grifoOuro', 0));
  if (n.startsWith('Diego')) return bicho('SOBERANO');
  if (n.startsWith('Morwenna')) return bicho('BRUXA');
  if (n === 'Behemoth') return bicho('OGRE', '#3d6a4a');
  if (n === 'Lobo Celestial') return bicho('BLACKWOLF', '#8fd8ff');
  return bicho('SPIDER', '#c04dff');
}

// paleta do Criador: todos os seres do jogo (bichos novos em BEASTS entram sozinhos) e os chefes
(() => {
  const no = new Set([...TABS.bichos[1], ...TABS.seres[1]].map(t => t.id)), arte = k => k === K.DRAGON ? criaIcone(criaQuadro('dragao', 0)) : k === K.GRIFO ? criaIcone(criaQuadro('grifo', 0)) : S.unit[k][0];
  const item = (id, n, i, f, tip, gap = 3) => ({ id, n, i, f, tip, one: 1, gap, r: 1 }), poe = (k, o) => (x, y) => { const e = tstNasce(k, x, y, { ...o }); if (e) toast(e); };
  const novos = [
    item('x-soldado', 'Soldado', arte(0), (x, y) => poe(pick([0, 1, 2, 3]), { job: 'soldado' })(x, y), 'Soldado de um povo ao acaso.'),
    item('x-aventureiro', 'Aventureiro', arte(1), (x, y) => avSpawn([x, y]), 'Herói que explora, luta e forma grupos.'),
    ...BEASTS.map((b, i) => i + 4).filter(k => !no.has('b' + k)).map(k => item('b' + k, kind(k).sg, arte(k), poe(k), kind(k).water ? 'Solte na água.' : 'Toque para soltar.')),
    ...TST_BICHOS.filter(([, , o]) => o && o.mal).map(([n, k, o]) => item('x-' + n, n, arte(k), poe(k, o), 'Criatura do Rei do Mal.'))
  ];
  TABS.seres[1].push(...novos);
  TABS.chefes = ['Chefes', TST_CHEFES.map(([n, f], i) => item('c-' + i, n, iconeChefe(n), (x, y) => { const e = f(x, y); if (e) toast(e); }, 'Toque para chamar ' + n + '.', 10))];
  for (const t of [...novos, ...TABS.chefes[1]]) TOOL_NAMES[t.id] = t.n;
  if (mode !== 'deus') setTab(tab);
})();
