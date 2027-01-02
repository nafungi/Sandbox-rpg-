// Sala online fora do Claude (GitHub Pages). Imita a sala do artefato usada pelo net.js.
// O anfitrião é o centro: cada convidado fala só com ele.
// Na versão de teste (servida pelo Worker da Cloudflare, *.workers.dev), as mensagens passam por ele (servidor/sala.js).
// Fora dela, os celulares se ligam direto (WebRTC, PeerJS; o servidor público só apresenta um ao outro).

// Peer com a mesma interface do PeerJS, só que por WebSocket no Worker.
function cfPeer(base) {
  return function (hid) {
    const ev = {}, links = new Map(), id = hid || 'g' + Math.random().toString(36).slice(2, 12);
    let ws = null, ready = false;
    const emit = (f, ...a) => f && f(...a);
    const out = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
    const link = (who, para) => {
      const on = {}, l = { peer: who, open: false, on: (k, f) => { on[k] = f; }, emit: (k, a) => emit(on[k], a),
        send: m => out({ para, m }), dataChannel: { get bufferedAmount() { return ws ? ws.bufferedAmount : 0; } },
        close: () => { l.open = false; links.delete(who); if (!hid) peer.destroy(); } };
      links.set(who, l); return l;
    };
    const start = l => { l.open = true; l.emit('open'); };
    const gone = who => { const l = links.get(who); if (!l) return; links.delete(who); l.open = false; l.emit('close'); };
    const open = (sala, novo = window.salaNova, vez = 0) => {
      const mundo = !hid && /^sandboxrpg-mundo-([a-z0-9]{4})$/.exec(sala); window.salaNova = null; // o mundo roda no servidor
      let veio = false; // já chegou alguma coisa do mundo por esta conexão
      const s = ws = new WebSocket(base.replace(/^http/, 'ws').replace(/\/+$/, '') + (mundo ? '/mundo/' + mundo[1] : '/sala/' + sala) + '?id=' + id + (hid ? '&h=1' : '') + (mundo && novo ? '&' + new URLSearchParams(novo) : ''));
      s.onmessage = e => {
        const o = JSON.parse(e.data);
        if (o.erro) return emit(ev.error, Object.assign(Error(o.erro), { type: o.erro }));
        if (o.m && o.m.t) veio = true;
        if (o.ok) { if (hid) { ready = true; emit(ev.open, id); } else if (!vez) start(links.get(sala)); }
        else if (o.in) { const l = link(o.in, o.in); emit(ev.connection, l); start(l); }
        else if (o.out) gone(o.out);
        else if (o.m) { const l = links.get(o.de || sala); if (l) l.emit('data', o.m); }
      };
      s.onclose = () => { if (peer.destroyed || ws !== s) return;
        // o servidor às vezes derruba a primeira conexão logo depois de carregar um mundo; a seguinte entra
        if (mundo && !veio && vez < 3 && links.has(sala)) return void setTimeout(() => { if (!peer.destroyed && links.has(sala)) open(sala, novo, vez + 1); }, 700 * (vez + 1));
        for (const who of [...links.keys()]) gone(who); if (hid) setTimeout(() => emit(ev.disconnected), 2000); };
      s.onerror = () => { if (!ready && hid) emit(ev.error, Object.assign(Error('rede'), { type: 'network' })); };
    };
    const peer = { id, destroyed: false, on: (k, f) => { ev[k] = f; },
      connect: sala => { const l = link(sala); open(sala); return l; },
      reconnect: () => { if (!peer.destroyed) open(hid); },
      destroy: () => { peer.destroyed = true; if (ws) ws.close(); } };
    if (hid) open(hid); else setTimeout(() => emit(ev.open, id), 0);
    return peer;
  };
}

const cfUrl = window.SALA_CF || (/\.workers\.dev$/.test(location.hostname) ? location.origin : '');
const PeerSala = cfUrl ? cfPeer(cfUrl) : window.Peer;
const webRoom = !(window.claude && window.claude.use) && PeerSala ? {
  strict: true,
  join(name, host) {
    return new Promise((resolve, reject) => {
      const hid = 'sandboxrpg-' + name, conns = new Map(), subs = {}, watch = [], deads = [];
      const peer = new PeerSala(host ? hid : undefined, window.PEER_OPTS || {});
      let mine = {}, left = false, done = false, beat = 0, heard = Date.now();
      const all = () => [{ peer: peer.id, sameTab: true, presence: mine }, ...[...conns].map(([id, c]) => ({ peer: id, sameTab: false, presence: c.presence }))];
      const changed = () => watch.forEach(f => f({ peers: all() }));
      const lost = () => { if (left) return; deads.forEach(f => f({ code: 'lost' })); };
      const drop = id => { const c = conns.get(id); if (!c) return; conns.delete(id); c.link.close(); if (host) changed(); else lost(); };
      const fail = e => { if (done) return; done = true; clearTimeout(limit); clearInterval(beat); left = true; peer.destroy(); reject(e); };
      const limit = setTimeout(() => fail(Error('sem-sala')), 14000);
      const room = {
        emit(topic, data) { for (const [id, c] of conns) if (c.link.open && (!data.to || data.to === id) && !((c.link.dataChannel?.bufferedAmount > 32000) && /^[UFP]$/.test(data.k))) c.link.send({ t: topic, d: data }); return Promise.resolve(); },
        on(topic, f, dead) { (subs[topic] = subs[topic] || []).push(f); if (dead) deads.push(dead); return () => { subs[topic] = []; }; },
        onPeers(f, dead) { watch.push(f); if (dead) deads.push(dead); setTimeout(changed, 0); return () => { watch.length = 0; }; },
        presence(p) { mine = { ...mine, ...p }; for (const c of conns.values()) if (c.link.open) c.link.send({ p: mine }); return Promise.resolve(); },
        peers: all,
        leave() { left = true; clearInterval(beat); setTimeout(() => peer.destroy(), 300); return Promise.resolve(); }
      };
      const wire = link => {
        const c = { link, presence: {}, at: Date.now() };
        link.on('open', () => { conns.set(link.peer, c); if (!host && !done) { done = true; clearTimeout(limit); resolve(room); } });
        link.on('data', m => { c.at = heard = Date.now(); if (!m) return; if (m.p) { c.presence = m.p; changed(); } else if (m.t) (subs[m.t] || []).forEach(f => f({ topic: m.t, data: m.d, peer: link.peer })); });
        link.on('close', () => drop(link.peer)); link.on('error', () => drop(link.peer));
      };
      peer.on('open', () => {
        if (!host) return wire(peer.connect(hid, { reliable: true, serialization: 'json' }));
        done = true; clearTimeout(limit); resolve(room);
      });
      if (host) peer.on('connection', wire);
      peer.on('error', e => fail(e.type === 'peer-unavailable' ? Error('sem-anfitriao') : e));
      peer.on('disconnected', () => { if (!left && !peer.destroyed) peer.reconnect(); });
      beat = setInterval(() => { // sinal de vida: tira quem sumiu sem avisar
        for (const [id, c] of conns) { if (c.link.open) c.link.send({ hb: 1 }); if (Date.now() - c.at > 15000) drop(id); }
      }, 2000);
    });
  }
} : null;
