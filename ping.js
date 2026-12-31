// Conexão: ping em ms e lista de salas abertas.
// Sem servidor próprio: cada anfitrião ocupa uma das vagas fixas no PeerJS e quem procura pergunta a todas.
const lobby = { peer: null, on: false, want: false, rows: [], scan: null, show: (() => { try { return localStorage.getItem('sandbox-lista') !== '0'; } catch { return true; } })() };
const LOBBY = i => 'sandboxrpg-lista-' + i, VAGAS = 8, temLista = () => typeof webRoom !== 'undefined' && !!webRoom;
const netEl = (tag, o) => Object.assign(document.createElement(tag), o);
function anunciar(i = 0) {
  lobby.on = false; if (!lobby.want) return;
  if (i >= VAGAS) { setTimeout(() => { lobby.want = false; }, 10000); return; } // lista cheia: tenta de novo depois
  const p = lobby.peer = new PeerSala(LOBBY(i), window.PEER_OPTS || {});
  p.on('open', () => { if (lobby.peer === p) lobby.on = true; });
  p.on('connection', c => c.on('data', () => c.send({ code: net.code, n: PL.size + (net.godPeer || mode === 'deus' ? 1 : 0), modo: $('modo').querySelector(`[value="${G.modo}"]`)?.textContent || '' })));
  p.on('error', e => {
    if (lobby.peer !== p) return;
    if (e.type === 'unavailable-id') { p.destroy(); anunciar(i + 1); } else if (e.type !== 'peer-unavailable') { lobby.on = false; setTimeout(() => { if (lobby.peer === p) { p.destroy(); anunciar(); } }, 4000); }
  });
  p.on('disconnected', () => { if (!p.destroyed) p.reconnect(); });
}
function vigiaLista() {
  const want = temLista() && !!net.room && net.host && lobby.show;
  if (want === lobby.want) return; lobby.want = want;
  if (want) anunciar(); else { lobby.peer?.destroy(); lobby.peer = null; lobby.on = false; }
}
function procurar() {
  lobby.scan?.destroy?.(); const achadas = []; lobby.at = Date.now();
  if (!temLista()) return desenhaRede('A lista de salas só existe no site do jogo.');
  if (typeof cfUrl === 'string' && cfUrl) { // salas do servidor
    const t0 = performance.now(); lobby.scan = null; desenhaRede(lobby.rows.length ? '' : 'Procurando salas…');
    return void fetch(cfUrl + '/salas').then(r => r.json()).then(l => { const ms = Math.round(performance.now() - t0); lobby.rows = l.filter(r => r.code !== net.code).map(r => ({ code: String(r.code).toUpperCase(), n: r.n | 0, modo: $('modo').querySelector(`[value="${r.modo}"]`)?.textContent || '', ms })); desenhaRede(lobby.rows.length ? '' : 'Nenhuma sala aberta agora.'); }, () => desenhaRede('Não consegui falar com o servidor.'));
  }
  // uma ligação por vaga (o repasse da Cloudflare só atende uma por vez); cada sala aparece assim que responde
  const peers = [], scan = lobby.scan = { destroy: () => peers.forEach(p => p.destroy()) };
  let falhas = 0;
  desenhaRede(lobby.rows.length ? '' : 'Procurando salas…');
  for (let i = 0; i < VAGAS; i++) {
    const p = new PeerSala(undefined, window.PEER_OPTS || {}); peers.push(p); let t0 = 0;
    p.on('open', () => {
      if (lobby.scan !== scan) return;
      const c = p.connect(LOBBY(i), { reliable: true, serialization: 'json' });
      c.on('open', () => { t0 = performance.now(); c.send({ q: 1 }); });
      c.on('data', d => {
        if (lobby.scan !== scan || !d || !/^[a-z0-9]{4}$/i.test(d.code) || d.code === net.code) return;
        const code = String(d.code).toUpperCase(); if (achadas.some(r => r.code === code)) return;
        achadas.push({ code, n: d.n | 0, modo: String(d.modo).slice(0, 40), ms: Math.round(performance.now() - t0) });
        lobby.rows = achadas; desenhaRede('');
      });
    });
    p.on('error', e => { if (e.type !== 'peer-unavailable' && ++falhas === VAGAS && lobby.scan === scan) desenhaRede('Não consegui falar com o servidor.'); });
  }
  setTimeout(() => { if (lobby.scan !== scan) return; lobby.rows = achadas; if (falhas < VAGAS) desenhaRede(achadas.length ? '' : 'Nenhuma sala aberta agora.'); scan.destroy(); }, 12000);
}
function textoPing() { return !net.room ? 'Você não está em uma sala.' : net.ping == null ? (net.host ? 'Sala aberta, sem convidados ainda.' : 'Medindo…') : `${net.host ? 'Ping do convidado mais lento' : 'Seu ping'}: ${net.ping} ms`; }
function desenhaRede(aviso) {
  if (aviso !== undefined) lobby.aviso = aviso;
  if ($('netdlg').hidden) return;
  $('netping').textContent = textoPing(); $('netmine').hidden = !(net.room && net.host && temLista()); $('netinfo').textContent = lobby.aviso || '';
  $('netstate').textContent = net.room && net.host && temLista() && lobby.show ? (lobby.on ? `Sua sala ${net.code.toUpperCase()} está na lista.` : 'Colocando sua sala na lista…') : '';
  $('netrows').replaceChildren(...lobby.rows.map(r => {
    const d = netEl('div', {}), t = netEl('span', { textContent: `Sala ${r.code} · ${r.n} jogando${r.modo ? ' · ' + r.modo : ''} · ${r.ms} ms` }); d.append(t);
    if (!net.room) d.append(netEl('button', { type: 'button', textContent: 'Entrar', onclick: () => { $('netdlg').hidden = true; if (!$('dlg').open) openMenu(); $('p-amigo').click(); $('j-in').click(); $('code').value = r.code; } }));
    return d;
  }));
}
{
  const dlg = netEl('section', { id: 'netdlg', className: 'box', hidden: true });
  dlg.innerHTML = '<header><b>Conexão</b><button type="button" id="netx" aria-label="Fechar">×</button></header><p id="netping"></p><label class="chk" id="netmine"><input type="checkbox" id="netshow">Mostrar minha sala na lista</label><h3>Salas abertas</h3><p id="netstate"></p><div id="netrows"></div><p id="netinfo"></p><button type="button" id="netnew">Atualizar</button>';
  $('app').append(dlg);
  const abrir = () => { onlyOne('net'); dlg.hidden = false; procurar(); };
  $('cancel').before(netEl('button', { type: 'button', id: 'pnet', className: 'ic', title: 'Conexão e salas', onclick: abrir }));
  $('pnet').append(pixIcon('signal'));
  $('pnet').setAttribute('aria-label', 'Conexão e salas');
  $('cfgpanel').append(netEl('button', { type: 'button', id: 'netbtn', className: 'box', hidden: true, onclick: abrir }));
  $('netx').onclick = () => { dlg.hidden = true; }; $('netnew').onclick = procurar;
  $('netshow').checked = lobby.show; $('netshow').onchange = e => { lobby.show = e.target.checked; try { localStorage.setItem('sandbox-lista', lobby.show ? '1' : '0'); } catch { } vigiaLista(); };
}
setInterval(() => {
  vigiaLista();
  if (!net.room) net.ping = null;
  $('netbtn').hidden = !net.room; { const t = net.ping == null ? '' : ` ${net.ping} ms`; if ($('netbtn').dataset.t !== t || !$('netbtn').firstChild) { $('netbtn').dataset.t = t; $('netbtn').replaceChildren(pixIcon('signal'), t); } }
  if (!$('netdlg').hidden && temLista() && Date.now() - lobby.at > 15000) procurar(); // procura de novo sozinho
  desenhaRede();
}, 1000);

// chat da sala
const chatBox = netEl('section', { id: 'chatbox', className: 'box', hidden: true }), chatBtn = netEl('button', { type: 'button', id: 'chatbtn', className: 'box', textContent: 'Chat', hidden: true });
chatBox.innerHTML = '<header><b>Chat</b><button type="button" id="chatx" aria-label="Fechar">×</button></header><div id="chatlog"></div><form id="chatform"><input id="chatin" maxlength="120" placeholder="Mensagem" autocomplete="off" enterkeyhint="send"><button>Enviar</button></form>';
$('app').append(chatBtn, chatBox);
function chatShow(n, t) {
  const nome = String(n).slice(0, 20), texto = String(t).slice(0, 120), d = netEl('div', {});
  d.append(netEl('b', { textContent: nome + ': ' }), texto); $('chatlog').append(d); while ($('chatlog').children.length > 50) $('chatlog').firstChild.remove();
  $('chatlog').scrollTop = 1e9; if (chatBox.hidden) { chatBtn.classList.add('novo'); toast(`${nome}: ${texto}`); }
}
// no anfitrião: mostra e repassa a todos
function chatPost(n, t) { const texto = String(t).trim().slice(0, 120); if (!texto) return; send({ k: 'C', n, t: texto }); chatShow(n, texto); }
chatBtn.onclick = () => { chatBox.hidden = !chatBox.hidden; chatBtn.classList.remove('novo'); $('chatlog').scrollTop = 1e9; };
$('chatx').onclick = () => { chatBox.hidden = true; };
$('chatin').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') chatBox.hidden = true; };
$('chatform').onsubmit = e => {
  e.preventDefault(); const t = $('chatin').value.trim(); if (!t || !net.room) return; $('chatin').value = '';
  if (net.guest) cmd('chat', t); else chatPost($('nick').value.trim() || PL.get('eu')?.name || 'Anfitrião', t);
};
setInterval(() => { chatBtn.hidden = !net.room; if (!net.room) { chatBox.hidden = true; $('chatlog').replaceChildren(); chatBtn.classList.remove('novo'); } }, 500);
