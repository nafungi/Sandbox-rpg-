// Sala online fora do Claude (GitHub Pages): liga os celulares direto entre si (WebRTC, PeerJS).
// Imita a sala do artefato usada pelo net.js. O anfitrião é o centro: cada convidado fala só com ele.
// O servidor público do PeerJS só apresenta um ao outro; o jogo não passa por ele.
const webRoom = !(window.claude && window.claude.use) && window.Peer ? {
  strict: true,
  join(name, host) {
    return new Promise((resolve, reject) => {
      const hid = 'sandboxrpg-' + name, conns = new Map(), subs = {}, watch = [], deads = [];
      const peer = new Peer(host ? hid : undefined, window.PEER_OPTS || {});
      let mine = {}, left = false, done = false, beat = 0, heard = Date.now();
      const all = () => [{ peer: peer.id, sameTab: true, presence: mine }, ...[...conns].map(([id, c]) => ({ peer: id, sameTab: false, presence: c.presence }))];
      const changed = () => watch.forEach(f => f({ peers: all() }));
      const lost = () => { if (left) return; deads.forEach(f => f({ code: 'lost' })); };
      const drop = id => { const c = conns.get(id); if (!c) return; conns.delete(id); c.link.close(); if (host) changed(); else lost(); };
      const fail = e => { if (done) return; done = true; clearTimeout(limit); clearInterval(beat); left = true; peer.destroy(); reject(e); };
      const limit = setTimeout(() => fail(Error('sem-sala')), 14000);
      const room = {
        emit(topic, data) { for (const [id, c] of conns) if (c.link.open && (!data.to || data.to === id) && !((c.link.dataChannel?.bufferedAmount > 60000) && /^[UFP]$/.test(data.k))) c.link.send({ t: topic, d: data }); return Promise.resolve(); },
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
