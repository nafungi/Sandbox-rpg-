// Configuração > Configurações de vídeo (imagem e HUD) e Ranking dos jogadores
function rankLista() {
  return [...PL.values()].map(p => { const u = byId.get(p.uid), h = p.hero || {}; return [p.name, u ? u.lvl : h.lvl || 1 + (p.legacy || 0), Math.floor(p.gold || 0), p.diario ? p.diario.i : 0, p.id]; }).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3]).slice(0, 9);
}
(() => {
  const $$ = id => document.getElementById(id), el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const janela = (id, titulo) => {
    const d = document.createElement('dialog'), x = el('button', '×'), f = el('button', 'Fechar'), corpo = el('div', '');
    d.id = id; d.className = 'box'; x.type = f.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.className = 'jx'; x.onclick = f.onclick = () => d.close();
    d.append(x, el('h2', titulo), corpo, f); $$('app').append(d); return [d, corpo];
  };
  const [video, vc] = janela('video', 'Configurações de vídeo'), [rank, rc] = janela('rank', 'Ranking dos jogadores');
  document.head.append(el('style', '.jx{float:right}#video label{display:block;margin:8px 0}#video button,#rank button:not(.jx){margin:8px 8px 0 0}#rank table{width:100%;border-collapse:collapse}#rank td,#rank th{padding:4px;text-align:right}#rank td:nth-child(2),#rank th:nth-child(2){text-align:left}#rank tr.eu{color:#ffd86b}'));
  // as opções de imagem saem de "Opções do jogo" e ficam aqui (os mesmos campos, então salvar continua igual)
  const imagem = [['o-part', 'particulas'], ['o-noite', 'noite'], ['o-emoji', 'emoji'], ['o-leve', 'leve']];
  for (const [id] of imagem) vc.append($$(id).closest('label'));
  const hud = (texto, fn) => { const b = el('button', texto); b.type = 'button'; b.onclick = () => { video.close(); fn(); }; vc.append(b); };
  vc.append(el('h3', 'HUD (botões da tela)'));
  hud('Mostrar e tamanho', () => $$('cfgctl').click());
  hud('Mover botões', () => $$('o-mover').click());
  $$('cfgvid').onclick = () => { for (const [id, k] of imagem) $$(id).checked = !!OPT[k]; video.showModal(); };
  const mostra = () => {
    const lista = net.guest ? net.rk || [] : rankLista(), eu = !net.guest ? 'eu' : net.room ? 'p' + myPeer() : '';
    if (!lista.length) return rc.replaceChildren(el('p', 'Ninguém no ranking ainda. Entre na Aventura ou numa sala.'));
    const t = el('table', ''), linha = (cels, tag) => { const tr = el('tr', ''); tr.append(...cels.map(c => el(tag, String(c)))); t.append(tr); return tr; };
    linha(['#', 'Jogador', 'Nível', 'Ouro', 'Objetivos'], 'th');
    lista.forEach(([n, lvl, ouro, obj, id], i) => { if (linha([i + 1, n, lvl, ouro, obj], 'td') && id === eu) t.lastChild.className = 'eu'; });
    rc.replaceChildren(t);
  };
  let timer = 0;
  $$('cfgrank').onclick = () => { mostra(); rank.showModal(); clearInterval(timer); timer = setInterval(() => rank.open ? mostra() : clearInterval(timer), 1000); };
})();
