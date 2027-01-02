// Minhas criações: biblioteca e editor de pixel art (guardado só no aparelho). Ver criar.js.
(() => {
  const CHAVE = 'sandbox-criacoes', MAX_N = 40, MAX_TOTAL = 500000, NOMES = { ser: 'Seres', item: 'Itens', construcao: 'Construções', enfeite: 'Enfeites', pet: 'Pets', montaria: 'Montarias' };
  const PALETA = ['#231530', '#fff5e4', '#e8404f', '#ff8a2b', '#ffd23f', '#3fa34d', '#8fe36a', '#3d7fd6', '#4fb0ff', '#7d4a8c', '#e08bff', '#8a5a3a', '#f2c08d', '#9aa3b5', '#5a4a6a', '#000000'];
  const L = Cria.LETRAS;
  const ROTULO = { animal: 'Animal', predador: 'Predador', monstro: 'Monstro', npc: 'Morador (NPC)', campo: 'Campo', floresta: 'Floresta', 'floresta negra': 'Floresta negra', pantano: 'Pântano', deserto: 'Deserto', neve: 'Neve', montanha: 'Montanha', cemiterio: 'Cemitério', caverna: 'Caverna', arma: 'Arma', armadura: 'Armadura', acessorio: 'Acessório', objeto: 'Objeto', casa: 'Casa', enfeite: 'Enfeite', luz: 'Luz', nenhum: 'Nenhum', cura: 'Cura', veneno: 'Veneno', fogo: 'Fogo', 'roubar vida': 'Roubar vida', veloz: 'Veloz', ser: 'Ser', item: 'Item', construcao: 'Construção', enfeite: 'Enfeite de roupa', pet: 'Visual de pet', montaria: 'Visual de montaria', chefe: 'Chefe', explodir: 'Explodir', 'cabeça': 'Cabeça', rosto: 'Rosto', corpo: 'Corpo' };

  const el = (tag, props, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
  const btn = (texto, onclick, props) => el('button', { type: 'button', textContent: texto, onclick, ...props });

  document.head.append(el('style', { textContent: `
#criadlg{width:min(96vw,560px);max-width:96vw;max-height:94dvh;padding:10px;overflow:auto;color:var(--ink);overscroll-behavior:contain}
#criadlg h2,#criadlg h3{margin:4px 0}.cria-ajuda{margin:7px 0;border:1px solid var(--lift);border-radius:7px;padding:6px}.cria-ajuda summary{cursor:pointer;font-weight:bold}.cria-ajuda p{line-height:1.35}#criadlg p{margin:4px 0;font-size:13px;color:var(--soft)}
#criadlg button{padding:6px 9px;font-size:13px}#criadlg button[aria-pressed=true]{outline:2px solid #ffd23f;outline-offset:-2px}
#criadlg .lin{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:6px 0}
#criadlg input[type=text],#criadlg input[type=number],#criadlg select,#criadlg textarea{font:inherit;font-size:16px;color:var(--ink);background:var(--deep);border:1px solid var(--lift);border-radius:6px;padding:4px 6px}
#criadlg textarea{width:100%;box-sizing:border-box;height:110px;font-size:12px;font-family:monospace}
#criadlg .lin input,#criadlg .lin select{width:auto;min-width:0;margin:0}#criadlg .lin input[type=text]{flex:1 1 110px}#criadlg .lin input[type=color]{width:56px;height:34px;padding:2px}#criadlg label.campo select{width:auto;margin:0}
#criadlg label.campo{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:5px 0;font-size:14px}
#criadlg canvas{image-rendering:pixelated}
.cria-tela{max-height:50dvh;overflow:auto;background:var(--deep);border-radius:6px;text-align:center}
.cria-tela canvas{touch-action:none;vertical-align:top}.cria-tela.mover canvas{touch-action:pan-x pan-y}
.cria-cor{width:30px;height:30px;padding:0!important;border:2px solid var(--lift);border-radius:6px}
.cria-mini{background:var(--deep);border:2px solid var(--lift);border-radius:6px;width:44px;height:44px;padding:0!important}
.cria-mini{touch-action:none;transition:transform .05s}
.cria-mini canvas,.cria-cartao canvas{width:40px;height:40px}
.cria-cartao{display:flex;gap:8px;align-items:center;margin:6px 0;padding:6px;border:1px solid var(--lift);border-radius:8px}
.cria-cartao b{display:block}.cria-cartao .lin{margin:3px 0 0}
#criaaviso{min-height:1.2em;color:#ffd23f}
#criadlg .cria-mais{display:block;width:100%;margin:8px 0;padding:10px;font-size:22px;font-weight:bold}
#tab-criar-ui{background:#ffd23f;color:#231530}
#tool-a-criacao:disabled{filter:grayscale(1);opacity:.45}
` }));

  const dlg = el('dialog', { id: 'criadlg', className: 'box' });
  dlg.addEventListener('keydown', e => {
    e.stopPropagation();
    if (tela !== 'editor' || !ed || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); return e.shiftKey ? refazerAcao() : desfazerAcao(); }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); return refazerAcao(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tools = { b:'lapis', e:'borracha', g:'balde', i:'conta' };
    if (tools[k]) { ed.ferr = tools[k]; editor(); }
  });
  dlg.addEventListener('cancel', e => { if (tela !== 'lista') { e.preventDefault(); voltar(); } });
  dlg.addEventListener('close', () => parar());
  document.body.append(dlg);

  let tela = 'lista', aba = 'ser', relogio = 0, ed = null;
  const parar = () => { clearInterval(relogio); relogio = 0; };
  const avisar = m => { const a = dlg.querySelector('#criaaviso'); if (a) a.textContent = m; };

  // ---- guardar no aparelho ----
  function ler() {
    let d = []; try { d = JSON.parse(localStorage.getItem(CHAVE)).itens || []; } catch { }
    return d.map(x => { const r = Cria.conferir(x && x.c); return r.ok ? { id: String(x.id), c: r.c } : null; }).filter(Boolean);
  }
  function gravar(itens) {
    const s = JSON.stringify({ v: 1, itens });
    if (itens.length > MAX_N) return `Limite de ${MAX_N} criações. Apague uma para salvar outra.`;
    if (s.length > MAX_TOTAL) return 'A biblioteca ficou cheia (500 KB). Apague alguma criação.';
    try { localStorage.setItem(CHAVE, s); return ''; } catch { return 'O aparelho não deixou salvar.'; }
  }
  const novoId = () => 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

  // ---- desenho ----
  // camadas: lista de linhas (texto ou lista de letras); a de cima cobre a de baixo
  function pintar(cv, camadas, cores, tam, px, ocultas) {
    cv.width = cv.height = tam * px; const g = cv.getContext('2d');
    camadas.forEach((c, n) => { if (ocultas && ocultas[n]) return; for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) { const p = c[y][x]; if (p !== '.') { g.fillStyle = cores[p] || '#f0f'; g.fillRect(x * px, y * px, px, px); } } });
    return g;
  }
  const miniatura = (c, i = 0) => { const cv = el('canvas'); pintar(cv, c.quadros[i % c.quadros.length].camadas, c.cores, c.tam, 1); return cv; };

  // ---- travas da Aventura (ver torre.js) ----
  // só texto: "false" (liberado) nunca pode aparecer na tela
  const trava = (tipo, comp) => { const r = typeof torreLiberado === 'function' ? torreLiberado(tipo, comp) : ''; return typeof r === 'string' ? r : ''; };
  // cores usadas recentemente (guardadas neste aparelho)
  const RECENTES = 'sandbox-cores';
  const recentes = () => { try { const a = JSON.parse(localStorage.getItem(RECENTES)); return Array.isArray(a) ? a.filter(c => /^#[0-9a-f]{6}$/.test(c)) : []; } catch { return []; } };
  const lembrarCores = cs => { try { localStorage.setItem(RECENTES, JSON.stringify([...new Set([...cs, ...recentes()])].slice(0, 16))); } catch { } };
  const maxEnfeites = id => mode === 'aventura' && !ler().some(x => x.id === id) && ler().filter(x => x.c.tipo === 'enfeite').length >= TORRE_ENFEITES ? `Na Aventura você pode ter ${TORRE_ENFEITES} enfeites` : '';
  const abrirNova = () => { const erro = (aba === 'ser' ? '' : trava(aba, aba)) || (aba === 'enfeite' ? maxEnfeites() : ''); if (erro) return avisar(erro); editar(nova(aba)); };

  // o que se faz com cada criação no mundo
  function usar(x) {
    const c = x.c, faz = (t, f) => btn(t, async () => { marcarUso(x.id); avisar(await f()); });
    if (net.guest) return [faz('Enviar ao anfitrião', () => criaEnviar(x.id, c))];
    if (c.tipo === 'ser') return [faz('Soltar no mundo', () => criaSoltar(x.id, c))];
    if (c.tipo === 'item') { const k = criaCusto(c); return c.item.classe === 'arma' || c.item.classe === 'armadura' ? [faz(mode === 'aventura' ? `Forjar (${k.ouro} ouro, ${k.ferro} ferro)` : 'Forjar', () => criaForjar(x.id, c))] : []; }
    if (c.tipo === 'construcao') return [faz('Construir aqui', () => criaConstruir(x.id, c)), c.construcao.funcao === 'casa' && faz('Usar nas casas da vila', () => { const h = criaHeroi(); return criaUsarCasa(h && minhaVilaMaior(h.p), x.id, c); })].filter(Boolean);
    if (c.tipo === 'enfeite') return [faz('Vestir / tirar', () => torreVestir(x.id, c))];
    return [faz(c.tipo === 'pet' ? 'Usar no meu pet' : 'Usar na montaria', () => criaVisual(x.id, c, c.tipo === 'pet' ? 'pet' : 'mont'))];
  }

  // ---- biblioteca ----
  // a última criação usada ou invocada aparece primeiro
  const USOS = 'sandbox-usos';
  const usos = () => { try { return JSON.parse(localStorage.getItem(USOS)) || {}; } catch { return {}; } };
  const marcarUso = id => { const u = usos(); u[id] = Date.now(); try { localStorage.setItem(USOS, JSON.stringify(u)); } catch { } };
  function lista(msg = '') {
    parar(); tela = 'lista'; ed = null;
    const todos = ler(), u = usos(), meus = todos.filter(x => x.c.tipo === aba).sort((a, b) => (u[b.id] || 0) - (u[a.id] || 0)), anim = [];
    const cartoes = meus.map(x => {
      const cv = miniatura(x.c); anim.push([cv, x.c]);
      let certeza = false;
      const apagar = btn('Apagar', () => { if (!certeza) { certeza = true; apagar.textContent = 'Apagar mesmo?'; return; } lista(gravar(todos.filter(y => y.id !== x.id)) || 'Apagado.'); });
      return el('div', { className: 'cria-cartao' }, cv, el('div', {}, el('b', { textContent: x.c.nome }), el('small', { textContent: `${x.c.tam}x${x.c.tam}, ${x.c.quadros.length} ícone(s)` }),
        el('div', { className: 'lin' }, btn('Editar', () => editar(x.c, x.id)), ...usar(x), btn('Duplicar', () => lista(gravar([...todos, { id: novoId(), c: { ...x.c, nome: (x.c.nome + ' 2').slice(0, 24) } }]) || 'Duplicado.')),
          btn('Copiar código', () => copiar(Cria.paraTexto(x.c))), apagar)));
    });
    dlg.replaceChildren(...[
      el('div', { className: 'lin' }, el('h2', { textContent: 'Minhas criações' }), btn('Fechar', () => dlg.close(), { style: 'margin-left:auto' })),
      el('div', { className: 'lin' }, ...Cria.TIPOS.map(t => btn(NOMES[t], () => { aba = t; lista(); }, { ariaPressed: String(t === aba) }))),
      el('div', { className: 'lin' }, btn('Adicionar código', colar)),
      el('p', { id: 'criaaviso', textContent: msg || trava(aba, aba === 'ser' ? 'animal' : aba) || '' }),
      mode === 'aventura' && typeof torreRumo === 'function' && el('p', { textContent: torreRumo(typeof meUnit === 'function' && meUnit()) }),
      ...(cartoes.length ? cartoes : [el('p', { textContent: 'Nada aqui ainda. Toque em "+" para desenhar.' })]),
      btn('+', abrirNova, { className: 'cria-mais', ariaLabel: 'Criar nova', title: 'Criar nova' }),
      aba === 'construcao' && el('div', { className: 'lin' }, btn('Demolir a construção aqui perto', () => avisar(criaDemolir()))),
      !!net.room && !net.guest && el('label', { className: 'campo' }, 'Convidados podem criar', el('input', { type: 'checkbox', checked: !!G.convCria, onchange: e => G.convCria = e.target.checked })),
      el('p', { textContent: 'As criações ficam salvas neste aparelho. O mundo guarda uma cópia das que você usa.' })].filter(Boolean));
    let n = 0; relogio = setInterval(() => { n++; for (const [cv, c] of anim) if (c.quadros.length > 1) pintar(cv, c.quadros[Math.floor(n * c.fps / 12) % c.quadros.length].camadas, c.cores, c.tam, 1); }, 1000 / 12);
  }

  function copiar(texto) {
    const manual = () => { const t = el('textarea', { value: texto, readOnly: true }); dlg.querySelector('#criaaviso').after(t); t.select(); avisar('Selecione tudo e copie o texto abaixo.'); };
    try { navigator.clipboard.writeText(texto).then(() => avisar('Código copiado.'), manual); } catch { manual(); }
  }

  // texto para a pessoa colar numa IA (ChatGPT, Claude...) e receber o código pronto
  function pedidoIA(tipo) {
    const t = tipo === 'ser' ? 8 : 16, linha = '.'.repeat(t);
    const extra = { ser: '"ser": { "comportamento": um de [animal, predador, monstro, chefe, npc], "vida": 1 a 300, "ataque": 0 a 40, "velocidade": 1 a 5, "bioma": um de [' + Cria.BIOMAS.join(', ') + '], "falas": (só npc) até 5 frases de 80 letras }',
      item: '"item": { "classe": "arma" ou "armadura", "ataque": 0 a 40, "defesa": 0 a 20 }', construcao: '"construcao": { "funcao": um de [casa, enfeite, luz] }', enfeite: '"enfeite": { "lugar": um de [cabeça, rosto, corpo] }  (o personagem ocupa as colunas 5 a 12 e as linhas 8 a 14 da grade 16x16)', pet: '"pet": {}', montaria: '"montaria": {}  (o cavaleiro fica por cima, no meio)' }[tipo];
    return `Quero criar algo para um jogo de pixel art visto de cima. Responda SÓ com o JSON, sem explicação.
Formato:
{ "v": 1, "tipo": "${tipo}", "nome": até 24 letras, "tam": ${tipo === 'enfeite' ? 16 : '8, 16 ou 32'}, "cores": até 16 cores com letras de a até p, como {"a":"#3fa34d"}, "fps": 1 a 12,
  "quadros": [ { "camadas": [ [ "${linha}", ... ] ] } ], ${extra} }
Regras do desenho:
- Cada camada tem exatamente "tam" linhas e cada linha tem exatamente "tam" caracteres.
- "." é transparente; as outras letras precisam existir em "cores".
- ${tipo === 'ser' ? 'De 2 a 4 quadros para o andar; o ser olha para a direita.' : tipo === 'item' || tipo === 'enfeite' ? 'Só 1 quadro.' : 'De 1 a 4 quadros.'} Até 4 camadas por quadro; a de cima cobre a de baixo.
Não invente outros campos.
Minha ideia é: `;
  }
  function colar() {
    parar(); tela = 'colar';
    let tipo = aba;
    const campo = el('textarea', { placeholder: 'Cole aqui a resposta da IA', style: 'height:180px' });
    const sel = el('select', { onchange: () => tipo = sel.value }, ...Cria.TIPOS.map(t => el('option', { value: t, textContent: ROTULO[t] }))); sel.value = tipo;
    let ultimoErro = '';
    const copiaErro = btn('Copiar o erro para a IA', () => copiar(`O jogo recusou o código: ${ultimoErro}. Corrija e mande o JSON inteiro de novo.`), { hidden: true });
    dlg.replaceChildren(el('div', { className: 'lin' }, btn('Voltar', voltar), el('h2', { textContent: 'Adicionar código' })),
      el('p', { textContent: '1. Escolha o que criar. 2. Copie o pedido, cole numa IA e conte sua ideia no final. 3. Cole a resposta aqui.' }),
      el('div', { className: 'lin' }, 'Criar:', sel, btn('Copiar pedido para a IA', () => copiar(pedidoIA(tipo)))), campo,
      el('p', { textContent: 'O jogo lê só os dados do desenho. Nada do que for colado é executado, e o jogo base não muda.' }),
      el('div', { className: 'lin' }, btn('Conferir e abrir', () => { const r = Cria.conferir(campo.value); if (!r.ok) { ultimoErro = r.erro; copiaErro.hidden = false; return avisar(r.erro); } editar(r.c); }), copiaErro),
      el('p', { id: 'criaaviso' }));
  }

  // ---- editor ----
  const vazio = tam => Array.from({ length: tam }, () => Array(tam).fill('.'));
  const nova = (tipo, t = tipo === 'ser' || tipo === 'pet' ? 8 : 16) => ({ tipo, nome: '', tam: t, cores: {}, fps: 6, quadros: [{ camadas: [Array(t).fill('.'.repeat(t))] }] });

  function editar(c, id = null) {
    const cores = {}; [...L].forEach((l, i) => cores[l] = c.cores[l] || PALETA[i]);
    ed = {
      id, tipo: c.tipo, nome: c.nome, tam: c.tam, fps: c.fps, cores, extra: { ...(c[c.tipo] || {}) },
      quadros: c.quadros.map(q => q.camadas.map(cam => cam.map(r => [...r]))),
      q: 0, cam: 0, ocultas: [], cor: 'c', ferr: 'lapis', espelho: false, zoom: 1, desf: [], refaz: [], sujo: false, sair: false
    };
    editor();
  }

  const foto = () => JSON.stringify([ed.tam, ed.quadros, ed.q, ed.cam]);
  const volta = f => { [ed.tam, ed.quadros, ed.q, ed.cam] = JSON.parse(f); ed.sujo = true; };
  const marcar = () => { ed.desf.push(foto()); if (ed.desf.length > 40) ed.desf.shift(); ed.refaz = []; ed.sujo = true; };
  const desfazerAcao = () => { if (!ed.desf.length) return; ed.refaz.push(foto()); volta(ed.desf.pop()); editor(); };
  const refazerAcao = () => { if (!ed.refaz.length) return; ed.desf.push(foto()); volta(ed.refaz.pop()); editor(); };

  function voltar() {
    if (tela === 'editor' && ed.sujo && !ed.sair) { ed.sair = true; return avisar('Há mudanças sem salvar. Toque em Voltar de novo para descartar.'); }
    lista();
  }

  function mudarTamanho(t) { // aumenta/diminui o desenho todo (8 -> 16 dobra cada pixel)
    marcar(); const de = ed.tam; ed.quadros = ed.quadros.map(q => q.map(cam => Array.from({ length: t }, (_, y) => Array.from({ length: t }, (_, x) => cam[Math.floor(y * de / t)][Math.floor(x * de / t)])))); ed.tam = t; editor();
  }

  function pincel(x, y) {
    const c = ed.quadros[ed.q][ed.cam], n = ed.tam; if (x < 0 || y < 0 || x >= n || y >= n) return;
    if (ed.ferr === 'conta') { const cams = ed.quadros[ed.q]; for (let k = cams.length - 1; k >= 0; k--) if (!ed.ocultas[k] && cams[k][y][x] !== '.') { ed.cor = cams[k][y][x]; ed.ferr = 'lapis'; editor(); return; } return; }
    const v = ed.ferr === 'borracha' ? '.' : ed.cor, xs = ed.espelho ? [x, n - 1 - x] : [x];
    for (const px of xs) {
      if (ed.ferr !== 'balde') { c[y][px] = v; continue; }
      const de = c[y][px]; if (de === v) continue; const fila = [[px, y]];
      while (fila.length) { const [a, b] = fila.pop(); if (a < 0 || b < 0 || a >= n || b >= n || c[b][a] !== de) continue; c[b][a] = v; fila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    }
    desenhar();
  }

  function desenhar() {
    const cv = dlg.querySelector('#criagrade'); if (!cv) return;
    const lado = Math.min(dlg.clientWidth - 22, innerHeight * .5), px = Math.max(4, Math.floor(lado / ed.tam)) * ed.zoom, n = ed.tam;
    cv.width = cv.height = n * px; const g = cv.getContext('2d');
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? '#8b829a' : '#9a92a8'; g.fillRect(x * px, y * px, px, px); }
    if (ed.tipo === 'enfeite') { const [corpo, pernas, , pal] = PEOPLE[0]; g.globalAlpha = .4; [...corpo, pernas].forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') { g.fillStyle = pal[c]; g.fillRect((x + 4) * px, (y + 7) * px, px, px); } })); g.globalAlpha = 1; }
    ed.quadros[ed.q].forEach((cam, k) => { if (ed.ocultas[k]) return; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (cam[y][x] !== '.') { g.fillStyle = ed.cores[cam[y][x]]; g.fillRect(x * px, y * px, px, px); } });
    const m = dlg.querySelectorAll('.cria-mini canvas')[ed.q]; if (m) pintar(m, ed.quadros[ed.q], ed.cores, n, 1, ed.ocultas);
  }

  function editor() {
    parar(); tela = 'editor';
    const rolar = dlg.scrollTop, velha = dlg.querySelector('.cria-tela'), pos = velha ? [velha.scrollLeft, velha.scrollTop] : [0, 0];
    const item = ed.tipo === 'item' || ed.tipo === 'enfeite';
    if (item) { ed.q = 0; }
    const nome = el('input', { type: 'text', value: ed.nome, maxLength: 24, placeholder: 'Nome', oninput: () => { ed.nome = nome.value; ed.sujo = true; } });
    const sel = (valor, ops, ao) => { const s = el('select', { onchange: () => ao(s.value) }, ...ops.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = valor; return s; };

    const grade = el('canvas', { id: 'criagrade', ariaLabel: 'Grade de desenho' });
    let desenhando = false;
    const ponto = e => { const r = grade.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * ed.tam), Math.floor((e.clientY - r.top) / r.height * ed.tam)]; };
    grade.onpointerdown = e => { if (ed.ferr === 'mover') return; e.preventDefault(); if (ed.ferr !== 'conta') marcar(); ed.sair = false; desenhando = true; try { grade.setPointerCapture(e.pointerId); } catch { } pincel(...ponto(e)); };
    grade.onpointermove = e => { if (desenhando && (ed.ferr === 'lapis' || ed.ferr === 'borracha')) pincel(...ponto(e)); };
    grade.onpointerup = grade.onpointercancel = () => desenhando = false;

    const ferr = (k, t, nome) => btn(nome, () => { ed.ferr = k; editor(); }, { ariaPressed: String(ed.ferr === k), title: nome, ariaLabel: nome });
    const corSel = el('input', { type: 'color', value: ed.cores[ed.cor], ariaLabel: 'Mudar a cor escolhida', onchange: () => { ed.cores[ed.cor] = corSel.value; ed.sujo = true; editor(); } });
    const paleta = el('div', { className: 'lin' }, ...[...L].map(l => btn('', () => { ed.cor = l; if (ed.ferr === 'borracha' || ed.ferr === 'conta') ed.ferr = 'lapis'; editor(); }, { className: 'cria-cor', style: `background:${ed.cores[l]}`, ariaLabel: 'Cor ' + l, ariaPressed: String(ed.cor === l) })));

    const quadros = el('div', { className: 'lin' }, ...ed.quadros.map((q, i) => { const m = el('canvas'); pintar(m, q, ed.cores, ed.tam, 1); return el('button', { type: 'button', className: 'cria-mini', ariaLabel: 'Ícone ' + (i + 1), ariaPressed: String(i === ed.q), onpointerdown: e => arrastar(e, i), onclick: () => { if (ed.arrastou) return; ed.q = i; ed.cam = Math.min(ed.cam, ed.quadros[i].length - 1); editor(); } }, m); }));
    const recentesCores = recentes();
    const linhaRecentes = recentesCores.length && el('div', { className: 'lin' }, 'Recentes:', ...recentesCores.map(c => btn('', () => { marcar(); ed.cores[ed.cor] = c; ed.sujo = true; editor(); }, { className: 'cria-cor', style: `background:${c}`, ariaLabel: 'Cor recente ' + c })));
    const degradeA = el('input', { type: 'color', value: ed.cores[ed.cor], ariaLabel: 'Cor inicial do degradê' }), degradeB = el('input', { type: 'color', value: '#ffffff', ariaLabel: 'Cor final do degradê' });
    const previa = el('canvas', { className: 'cria-mini', ariaLabel: 'Prévia animada' });
    pintar(previa, ed.quadros[0], ed.cores, ed.tam, 1);

    const camadas = ed.quadros[ed.q];
    const trocar = d => { const k = ed.cam, j = k + d; if (j < 0 || j >= camadas.length) return; marcar(); [camadas[k], camadas[j]] = [camadas[j], camadas[k]]; [ed.ocultas[k], ed.ocultas[j]] = [ed.ocultas[j], ed.ocultas[k]]; ed.cam = j; editor(); };

    dlg.replaceChildren(
      el('div', { className: 'lin' }, btn('Voltar', voltar), nome, sel(ed.tam, (ed.tipo === 'enfeite' ? [16] : Cria.TAMS).map(t => [t, `${t}x${t}`]), v => mudarTamanho(+v)), btn('Salvar', salvar, { style: 'margin-left:auto' })),
      el('p', { id: 'criaaviso' }),
      el('details', { className: 'cria-ajuda' }, el('summary', { textContent:'Como usar o editor' }),
        el('p', { textContent:'Lápis desenha, Borracha apaga, Balde preenche e Conta-gotas copia uma cor. Espelho desenha dos dois lados. Arraste com o dedo para pintar.' }),
        el('p', { textContent:'Atalhos: B lápis · E borracha · G balde · I conta-gotas · Ctrl+Z desfazer · Ctrl+Shift+Z refazer.' })),
      el('div', { className: 'cria-tela' + (ed.ferr === 'mover' ? ' mover' : '') }, grade),
      el('div', { className: 'lin' }, ferr('lapis', '', 'Lápis'), ferr('borracha', '', 'Borracha'), ferr('balde', '', 'Balde'), ferr('conta', '', 'Conta-gotas'),
        btn('Espelho', () => { ed.espelho = !ed.espelho; editor(); }, { ariaPressed: String(ed.espelho), title: 'Espelho', ariaLabel: 'Espelho' }),
        btn(`Zoom ${ed.zoom}x`, () => { ed.zoom = ed.zoom % 3 + 1; if (ed.zoom === 1 && ed.ferr === 'mover') ed.ferr = 'lapis'; editor(); }), ed.zoom > 1 && ferr('mover', '', 'Mover'),
        btn('Desfazer', desfazerAcao, { title: 'Desfazer (Ctrl+Z)', ariaLabel: 'Desfazer' }), btn('Refazer', refazerAcao, { title: 'Refazer (Ctrl+Shift+Z)', ariaLabel: 'Refazer' })),
      paleta, el('div', { className: 'lin' }, 'Mudar a cor escolhida:', corSel), linhaRecentes,
      el('div', { className: 'lin' }, 'Degradê do animal (de → até):', degradeA, '→', degradeB, btn('Aplicar', () => degrade(degradeA.value, degradeB.value))),
      ...(item ? [el('p', { textContent: ed.tipo === 'enfeite' ? 'Desenhe por cima do boneco claro: é assim que vai ficar no seu personagem.' : 'Item usa só 1 ícone.' })] : [el('h3', { textContent: 'Ícones (movimento)' }), quadros,
        el('p', { textContent: 'Toque num ícone e arraste para o lado para mudar a ordem.' }),
        el('div', { className: 'lin' },
          btn('+ Ícone', () => { if (ed.quadros.length >= 8) return avisar('Máximo de 8 ícones.'); marcar(); ed.quadros.splice(ed.q + 1, 0, ed.quadros[ed.q].map(c => c.map(r => [...r]))); ed.q++; editor(); }),
          btn('Apagar ícone', () => { if (ed.quadros.length < 2) return; marcar(); ed.quadros.splice(ed.q, 1); ed.q = Math.max(0, ed.q - 1); ed.cam = 0; editor(); }),
          previa, 'Velocidade', sel(ed.fps, [1, 2, 4, 6, 8, 10, 12].concat([ed.fps]).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b).map(v => [v, v + ' fps']), v => { ed.fps = +v; ed.sujo = true; editor(); }))]),
      el('h3', { textContent: 'Camadas' }),
      el('div', { className: 'lin' }, ...camadas.map((c, k) => btn(`Camada ${k + 1}${ed.ocultas[k] ? ' (oculta)' : ''}`, () => { ed.cam = k; editor(); }, { ariaPressed: String(k === ed.cam) }))),
      el('div', { className: 'lin' },
        btn('+ Camada', () => { if (camadas.length >= 4) return avisar('Máximo de 4 camadas.'); marcar(); camadas.push(vazio(ed.tam)); ed.cam = camadas.length - 1; ed.ocultas[ed.cam] = false; editor(); }),
        btn(ed.ocultas[ed.cam] ? 'Mostrar' : 'Ocultar', () => { ed.ocultas[ed.cam] = !ed.ocultas[ed.cam]; editor(); }),
        btn('Descer', () => trocar(-1)), btn('Subir', () => trocar(1)),
        btn('Apagar camada', () => { if (camadas.length < 2) return; marcar(); camadas.splice(ed.cam, 1); ed.ocultas.splice(ed.cam, 1); ed.cam = Math.max(0, ed.cam - 1); editor(); })),
      el('h3', { textContent: 'Ficha' }), ficha(sel),
      el('div', { className: 'lin' }, btn('Salvar', salvar)));
    desenhar();
    dlg.scrollTop = rolar; const t = dlg.querySelector('.cria-tela'); [t.scrollLeft, t.scrollTop] = pos;
    if (!item && ed.quadros.length > 1) { let n = 0; relogio = setInterval(() => { n = (n + 1) % ed.quadros.length; pintar(previa, ed.quadros[n], ed.cores, ed.tam, 1); }, 1000 / ed.fps); }
  }

  function ficha(sel) {
    const x = ed.extra, campo = (t, c) => el('label', { className: 'campo' }, t, c);
    const escolha = (t, k, ops, pad, redesenha) => campo(t, sel(x[k] || pad, ops.map(o => [o, ROTULO[o] || o]), v => { x[k] = v; ed.sujo = true; if (redesenha) editor(); }));
    const numero = (t, k, min, max, pad) => { const i = el('input', { type: 'number', inputMode: 'numeric', min, max, value: x[k] ?? pad, style: 'width:80px', onchange: () => { x[k] = Math.max(min, Math.min(max, Math.round(+i.value || 0))); i.value = x[k]; ed.sujo = true; } }); return campo(`${t} (${min} a ${max})`, i); };
    const tipo = campo('Tipo', sel(ed.tipo, Cria.TIPOS.map(t => [t, ROTULO[t]]), v => {
      if ((v === 'item' || v === 'enfeite') && ed.quadros.length > 1 && !ed.avisouItem) { ed.avisouItem = true; editor(); return avisar('Item fica só com o primeiro ícone. Escolha Item de novo para confirmar.'); }
      if (v === 'item' || v === 'enfeite') { marcar(); ed.quadros.length = 1; ed.cam = 0; }
      if (v === 'enfeite' && ed.tam !== 16) mudarTamanho(16);
      ed.tipo = v; ed.extra = {}; ed.sujo = true; editor();
    }));
    let campos;
    if (ed.tipo === 'ser') {
      campos = [escolha('Comportamento', 'comportamento', Cria.COMPORTAMENTOS, 'animal', true), numero('Vida', 'vida', 1, 300, 20), numero('Ataque', 'ataque', 0, 40, 0), numero('Velocidade', 'velocidade', 1, 5, 2), escolha('Onde vive', 'bioma', Cria.BIOMAS, 'campo'), escolha('Efeito', 'efeito', Cria.EFEITOS, 'nenhum')];
      campos.push(escolha('Ao morrer', 'aoMorrer', Cria.AO_MORRER, 'nenhum', true));
      if (x.aoMorrer === 'explodir') campos.push(numero('Raio da explosão', 'raioExplosao', 1, 4, 2), numero('Dano da explosão', 'danoExplosao', 1, 30, 8), el('p', { textContent: 'Explode ao morrer e atinge criaturas próximas, inclusive aliadas. Na Aventura pede nível 10.' }));
      if (x.comportamento === 'npc') { const t = el('textarea', { value: (x.falas || []).join('\n'), placeholder: 'Uma fala por linha (até 5)', oninput: () => { x.falas = t.value.split('\n'); ed.sujo = true; } }); campos.push(t); }
    } else if (ed.tipo === 'item') campos = [escolha('Classe', 'classe', Cria.CLASSES_ITEM, 'objeto'), numero('Ataque', 'ataque', 0, 40, 0), numero('Defesa', 'defesa', 0, 20, 0), escolha('Efeito', 'efeito', Cria.EFEITOS, 'nenhum')];
    else if (ed.tipo === 'enfeite') campos = [escolha('Lugar', 'lugar', Cria.LUGARES, 'cabeça')];
    else if (ed.tipo === 'pet' || ed.tipo === 'montaria') campos = [el('p', { textContent: 'Muda só a aparência: os poderes continuam os do seu ' + (ed.tipo === 'pet' ? 'pet.' : 'animal de montaria.') })];
    else campos = [escolha('Função', 'funcao', Cria.FUNCOES, 'enfeite'), escolha('Efeito', 'efeito', Cria.EFEITOS, 'nenhum')];
    return el('div', {}, tipo, el('p', { textContent: ed.tipo === 'ser' || ed.tipo === 'pet' || ed.tipo === 'montaria' ? 'Desenhe olhando para a direita.' : '' }), ...campos);
  }

  function montar() {
    const extra = { ...ed.extra };
    if (extra.falas) { extra.falas = extra.falas.map(f => f.trim().slice(0, 80)).filter(Boolean).slice(0, 5); if (extra.comportamento !== 'npc') delete extra.falas; }
    const quadros = ed.quadros.map(q => ({ camadas: q.map(c => c.map(r => r.join(''))) })), usadas = new Set(quadros.flatMap(q => q.camadas.flat().join('').split('')));
    const cores = {}; for (const l of L) if (usadas.has(l)) cores[l] = ed.cores[l];
    if (!Object.keys(cores).length) cores.a = ed.cores.a;
    return Cria.conferir({ v: 1, tipo: ed.tipo, nome: ed.nome, tam: ed.tam, cores, fps: ed.fps, quadros, [ed.tipo]: extra });
  }

  function salvar() {
    const r = montar(); if (!r.ok) return avisar(r.erro);
    const travado = trava(r.c.tipo === 'pet' || r.c.tipo === 'montaria' ? 'visual' : r.c.tipo, r.c.ser ? r.c.ser.comportamento : r.c.tipo) || (r.c.tipo === 'enfeite' ? maxEnfeites(ed.id) : ''); if (travado) return avisar(travado);
    const todos = ler(), id = ed.id || novoId(), i = todos.findIndex(x => x.id === id);
    if (i < 0) todos.push({ id, c: r.c }); else todos[i] = { id, c: r.c };
    const erro = gravar(todos); if (erro) return avisar(erro);
    lembrarCores(Object.values(r.c.cores));
    ed.id = id; ed.sujo = false; ed.sair = false; aba = ed.tipo;
    // fecha o editor e volta à lista, com a criação salva em destaque
    lista(r.c.tipo === 'ser' ? 'Salvo! Toque em "Soltar no mundo" para vê-lo no mapa.' : 'Salvo neste aparelho.');
  }

  // degradê: recolore o animal todo, do tom mais escuro ao mais claro, entre as cores A e B
  function degrade(a, b) {
    const usadas = [...L].filter(l => ed.quadros.some(q => q.some(cam => cam.some(r => r.includes(l)))));
    if (!usadas.length) return avisar('Desenhe algo antes de aplicar o degradê.');
    const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11; };
    const canal = (h, s) => parseInt(h.slice(1 + s * 2, 3 + s * 2), 16);
    usadas.sort((x, y) => lum(ed.cores[x]) - lum(ed.cores[y]));
    marcar();
    const n = usadas.length;
    usadas.forEach((l, i) => { const t = n < 2 ? 0 : i / (n - 1); ed.cores[l] = '#' + [0, 1, 2].map(s => Math.round(canal(a, s) + (canal(b, s) - canal(a, s)) * t).toString(16).padStart(2, '0')).join(''); });
    ed.sujo = true; editor();
  }

  // arrastar um ícone (quadro) para o lado para mudar a ordem
  function arrastar(e, i) {
    ed.arrastou = false; if (ed.quadros.length < 2) return;
    const alvo = e.currentTarget, passo = alvo.getBoundingClientRect().width + 5, x0 = e.clientX; let dx = 0, movendo = false;
    try { alvo.setPointerCapture(e.pointerId); } catch { }
    const mover = ev => { dx = ev.clientX - x0; if (!movendo && Math.abs(dx) > 8) movendo = true; if (movendo) { alvo.style.transform = `translateX(${dx}px)`; alvo.style.opacity = .8; alvo.style.zIndex = 2; } };
    const fim = () => {
      alvo.removeEventListener('pointermove', mover); alvo.removeEventListener('pointerup', fim); alvo.removeEventListener('pointercancel', fim);
      ed.arrastou = movendo; if (!movendo) return;
      const j = Math.max(0, Math.min(ed.quadros.length - 1, i + Math.round(dx / passo)));
      if (j !== i) { marcar(); const [q] = ed.quadros.splice(i, 1); ed.quadros.splice(j, 0, q); ed.q = j; ed.cam = 0; }
      editor();
    };
    alvo.addEventListener('pointermove', mover); alvo.addEventListener('pointerup', fim); alvo.addEventListener('pointercancel', fim);
  }

  function abrir() { const p = document.getElementById('cfgpanel'); if (p) p.hidden = true; lista(); if (!dlg.open) dlg.showModal(); }

  // ---- o velho da torre ----
  function velho() {
    parar(); tela = 'velho';
    const p = !net.guest && PL.get('eu'), fala = t => el('p', { textContent: t, style: 'font-size:14px;color:var(--ink)' });
    const corpo = [];
    if (!p) corpo.push(fala('No multiplayer, só o anfitrião pode estudar comigo por enquanto. Volte mais tarde, viajante.'));
    else {
      const t = torreDe(p), m = torreMissoes(p), feitos = ler().filter(x => x.c.tipo === 'enfeite').length;
      if (!t.tut) corpo.push(fala('Ah, um viajante. Há muitos anos ninguém sobe estes degraus. Quer aprender a arte de criar? Comece pelo simples: faça 5 enfeites de roupa.'),
        el('div', { className: 'lin' }, btn('Aceitar o tutorial', () => { t.tut = 1; velho(); })));
      else if (t.tut === 1) corpo.push(fala('Seu tutorial:'), el('ol', {}, ...['Toque em "Desenhar enfeite" e pinte por cima do boneco claro.', 'Na ficha, escolha o lugar: cabeça, rosto ou corpo.', 'Salve. Na biblioteca, toque em "Vestir".', `Faça ${TORRE_ENFEITES} enfeites e volte para me mostrar.`].map(x => el('li', { textContent: x, style: 'font-size:13px' }))),
        fala(`Enfeites prontos: ${Math.min(feitos, TORRE_ENFEITES)}/${TORRE_ENFEITES}`),
        el('div', { className: 'lin' }, btn('Desenhar enfeite', () => { aba = 'enfeite'; lista(); }), feitos >= TORRE_ENFEITES && btn('Mostrar ao velho', () => { t.tut = 2; velho(); })));
      else corpo.push(fala('Você aprendeu o começo. Agora, para criar vida, é preciso conhecê-la. Traga-me as vitórias que faltam.'),
        el('div', { className: 'lin' }, btn('Abrir minhas criações', () => lista())));
      if (t.tut) {
        const linha = (nome, x, libera) => el('details', {}, el('summary', { textContent: `${x.feito === x.total ? '✓' : '○'} ${nome}: ${x.feito}/${x.total} (${libera})` }), el('p', { textContent: x.falta.length ? 'Falta derrotar: ' + x.falta.join(', ') : 'Completo.' }));
        corpo.push(el('h3', { textContent: 'Missões' }), linha('Animais', m.animais, 'criar animais'), linha('Monstros', m.monstros, 'criar monstros'), linha('Chefes', m.chefes, 'criar chefes'),
          el('p', { textContent: `${trava('item') ? '○' : '✓'} Armas: nível ${TORRE_NIVEL} e ofício de ferreiro` }),
          el('h3', { textContent: 'Efeitos' }), ...Object.entries(CRIA_FEITO).map(([ef, f]) => el('p', { textContent: `${p.criaTudo || temFeito(p, f) ? '✓' : '○'} ${ROTULO[ef] || ef}: ${FEITOS[f][1]}` })));
      }
      corpo.push(fala('Só para avisar: cuidado ao criar próximo ao domínio do Rei do Mal.'));
    }
    dlg.replaceChildren(el('div', { className: 'lin' }, el('h2', { textContent: 'O velho da biblioteca' }), btn('Sair', () => dlg.close(), { style: 'margin-left:auto' })), ...corpo, el('p', { id: 'criaaviso' }));
    if (!dlg.open) dlg.showModal();
  }
  window.torreDialogo = velho;

  // aba "Meus" na paleta do Criador: tocar no mapa solta o ser desenhado
  function abaMeus() {
    const seres = G.semCria ? [] : ler().filter(x => x.c.tipo === 'ser');
    for (const t of (TABS.meus ? TABS.meus[1] : [])) delete TOOL_NAMES[t.id];
    if (!seres.length) { delete TABS.meus; if (tab === 'meus') tab = 'povos'; }
    else TABS.meus = ['Meus', seres.map(x => ({ id: 'm-' + x.id, n: x.c.nome, i: criaQuadros(x.c)[0][0], one: 1, gap: 3, r: 1, tip: 'Toque na terra para soltar.', f: (px, py) => { const erro = criaTravaCriador(x.c, 'ser', x.c.ser.comportamento) || criaGuardar(x.id, x.c); if (erro) return toast(erro); if (!criaNasce(criaPorId(x.id), px, py)) toast('Aqui ele não consegue ficar'); } }))];
    for (const t of (TABS.meus ? TABS.meus[1] : [])) TOOL_NAMES[t.id] = t.n;
    if (mode !== 'deus') setTab(tab);
  }
  dlg.addEventListener('close', abaMeus);
  setTimeout(abaMeus, 500);
  window.abrirCriacoes = t => { if (G.semCria) return toast(SEM_CRIA); if (t) aba = t; abrir(); };

  // botão Criação ao lado de Construir: cinza até concluir o tutorial da torre
  const base = document.getElementById('tool-a-construir');
  if (base) {
    const b = el('button', { type: 'button', id: 'tool-a-criacao', title: 'Criação', onclick: () => abrir() }, iconOf('star', '#e08bff'), el('span', { textContent: 'Criação' }));
    b.className = base.className; base.after(b);
    setInterval(() => { const p = !net.guest && PL.get('eu'); b.disabled = !(net.guest || (mode === 'aventura' ? p && (p.criaTudo || p.torre && p.torre.tut === 2) : ['god', 'enfeite', 'item', 'construcao', 'pet', 'montaria', 'animal', 'monstro', 'chefe'].some(k => perfilLe().has(k)))); }, 500);
  }

  // Criador: botão Criar na barra de abas (a barra é refeita a cada troca de aba)
  setInterval(() => {
    const tabs = document.getElementById('tabs'); if (!tabs) return;
    let b = document.getElementById('tab-criar-ui');
    const quer = mode === 'criar' && !G.semCria;
    if (!quer) { if (b) b.remove(); return; }
    if (!b) { b = el('button', { type: 'button', id: 'tab-criar-ui', textContent: '+ Criar', title: 'Desenhar ou abrir suas criações', onclick: () => window.abrirCriacoes() }); }
    if (b.parentNode !== tabs) tabs.append(b);
  }, 500);

  // mundo sem Poder de Criador: esconde os botões e a aba
  let semAntes = 0;
  setInterval(() => {
    const sem = G.semCria ? 1 : 0; if (sem === semAntes) return; semAntes = sem;
    for (const id of ['tool-a-criacao', 'cfgcria']) { const b = document.getElementById(id); if (b) b.style.display = sem ? 'none' : ''; }
    abaMeus();
  }, 500);

  // botões de entrada: menu inicial e painel da engrenagem
  const inicio = document.getElementById('hub-modes') || document.getElementById('stage'), cfg = document.getElementById('cfgmenu');
  if (inicio) {
    const b = btn('', abrir, { id: 's-cria', className: 'mb' });
    b.append(el('span', {className:'hub-icon'}, pixIcon('book')), el('span', {}, el('strong', {textContent:'Minhas criações'}), el('small', {textContent:'Abra sua biblioteca de pixel art.'})), el('span', {className:'hub-arrow', textContent:'▶'}));
    inicio.append(b);
  }
  if (cfg) cfg.before(btn('Minhas criações', abrir, { id: 'cfgcria' }));
})();
