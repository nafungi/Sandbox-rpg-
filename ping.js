// Conexão: ping em ms e lista de salas abertas.
// Sem servidor próprio: cada anfitrião ocupa uma das vagas fixas no PeerJS e quem procura pergunta a todas.
const lobby = { peer: null, want: false, rows: [], scan: null, show: (() => { try { return localStorage.getItem('sandbox-lista') !== '0'; } catch { return true; } })() };
const LOBBY = i => 'sandboxrpg-lista-' + i, VAGAS = 8, temLista = () => typeof webRoom !== 'undefined' && !!webRoom;
const netEl = (tag, o) => Object.assign(document.createElement(tag), o);
function anunciar(i = 0) {
  if (!lobby.want || i >= VAGAS) return;
  const p = lobby.peer = new window.Peer(LOBBY(i), window.PEER_OPTS || {});
  p.on('connection', c => c.on('data', () => c.send({ code: net.code, n: PL.size + (net.godPeer || mode === 'deus' ? 1 : 0), modo: $('modo').querySelector(`[value="${G.modo}"]`)?.textContent || '' })));
  p.on('error', e => { if (e.type !== 'unavailable-id' || lobby.peer !== p) return; p.destroy(); anunciar(i + 1); });
  p.on('disconnected', () => { if (!p.destroyed) p.reconnect(); });
}
function vigiaLista() {
  const want = temLista() && !!net.room && net.host && lobby.show;
  if (want === lobby.want) return; lobby.want = want;
  if (want) anunciar(); else { lobby.peer?.destroy(); lobby.peer = null; }
}
function procurar() {
  lobby.scan?.destroy(); lobby.rows = [];
  if (!temLista()) return desenhaRede('A lista de salas só existe no site do jogo.');
  const p = lobby.scan = new window.Peer(window.PEER_OPTS || {}), fim = txt => { if (lobby.scan === p) desenhaRede(lobby.rows.length ? '' : txt); };
  desenhaRede('Procurando salas…');
  p.on('open', () => {
    for (let i = 0; i < VAGAS; i++) {
      const c = p.connect(LOBBY(i), { reliable: true, serialization: 'json' }); let t0 = 0;
      c.on('open', () => { t0 = performance.now(); c.send({ q: 1 }); });
      c.on('data', d => { if (lobby.scan !== p || !d || !/^[a-z0-9]{4}$/i.test(d.code) || d.code === net.code) return; lobby.rows.push({ code: String(d.code).toUpperCase(), n: d.n | 0, modo: String(d.modo).slice(0, 40), ms: Math.round(performance.now() - t0) }); desenhaRede(''); });
    }
    setTimeout(() => { fim('Nenhuma sala aberta agora.'); if (lobby.scan === p) p.destroy(); }, 6000);
  });
  p.on('error', e => { if (e.type !== 'peer-unavailable') fim('Não consegui falar com o servidor.'); });
}
function textoPing() { return !net.room ? 'Você não está em uma sala.' : net.ping == null ? (net.host ? 'Sala aberta, sem convidados ainda.' : 'Medindo…') : `${net.host ? 'Ping do convidado mais lento' : 'Seu ping'}: ${net.ping} ms`; }
function desenhaRede(aviso) {
  if (aviso !== undefined) lobby.aviso = aviso;
  if ($('netdlg').hidden) return;
  $('netping').textContent = textoPing(); $('netmine').hidden = !(net.room && net.host && temLista()); $('netinfo').textContent = lobby.aviso || '';
  $('netrows').replaceChildren(...lobby.rows.map(r => {
    const d = netEl('div', {}), t = netEl('span', { textContent: `Sala ${r.code} · ${r.n} jogando${r.modo ? ' · ' + r.modo : ''} · ${r.ms} ms` }); d.append(t);
    if (!net.room) d.append(netEl('button', { type: 'button', textContent: 'Entrar', onclick: () => { $('netdlg').hidden = true; if (!$('dlg').open) openMenu(); $('p-amigo').click(); $('j-in').click(); $('code').value = r.code; } }));
    return d;
  }));
}
{
  const dlg = netEl('section', { id: 'netdlg', className: 'box', hidden: true });
  dlg.innerHTML = '<header><b>Conexão</b><button type="button" id="netx" aria-label="Fechar">×</button></header><p id="netping"></p><label class="chk" id="netmine"><input type="checkbox" id="netshow">Mostrar minha sala na lista</label><h3>Salas abertas</h3><div id="netrows"></div><p id="netinfo"></p><button type="button" id="netnew">Atualizar</button>';
  $('app').append(dlg);
  const abrir = () => { onlyOne('net'); dlg.hidden = false; procurar(); };
  $('cancel').before(netEl('button', { type: 'button', id: 'pnet', className: 'ic', title: 'Conexão e salas', textContent: '📶', onclick: abrir }));
  $('pnet').setAttribute('aria-label', 'Conexão e salas');
  $('top').append(netEl('button', { type: 'button', id: 'netbtn', className: 'box', hidden: true, onclick: abrir }));
  $('netx').onclick = () => { dlg.hidden = true; }; $('netnew').onclick = procurar;
  $('netshow').checked = lobby.show; $('netshow').onchange = e => { lobby.show = e.target.checked; try { localStorage.setItem('sandbox-lista', lobby.show ? '1' : '0'); } catch { } vigiaLista(); };
}
setInterval(() => {
  vigiaLista();
  if (!net.room) net.ping = null;
  $('netbtn').hidden = !net.room; $('netbtn').textContent = '📶' + (net.ping == null ? '' : ` ${net.ping} ms`);
  desenhaRede();
}, 1000);
