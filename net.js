// Multiplayer: o anfitrião roda o mundo; o amigo envia intenções e recebe o que muda.
// Usa a sala do artefato (window.claude.use('room')). Anfitrião fala por eventos, convidado por presença.
const net = { room: null, code: '', host: false, guest: false, state: '', ready: false, me: null };
const TOPIC = 'mundo', LIM = 3300;
let roomApi; const roomReady = () => roomApi || (roomApi = Promise.resolve(window.claude && window.claude.use ? window.claude.use('room') : typeof webRoom === 'undefined' ? null : webRoom).catch(() => null));
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 4096) s += String.fromCharCode(...u8.subarray(i, i + 4096)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const gz = async t => new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const ungz = async u => new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
// código deste aparelho: o anfitrião o usa para devolver o mesmo personagem
let meuK = '';
function meuCodigo() {
  if (!meuK) { try { meuK = localStorage.getItem('sandbox-eu') || ''; } catch { } }
  if (!meuK) { meuK = 'k' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); try { localStorage.setItem('sandbox-eu', meuK); } catch { } }
  return meuK;
}
const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);

async function openRoom(code, host, opts) {
  leaveRoom(); const api = await timeout(roomReady(), 15000); if (!api) throw Error('sem-sala');
  let room; try { room = api.join ? await api.join('mundo-' + code, host) : api; } catch (e) { if (api.strict) throw e; room = api; }
  const perfil = typeof Herois !== 'undefined' && !opts.god && Herois.atual(); if (perfil) opts.ap = Herois.visual(perfil); // visual do meu herói, para os outros
  Object.assign(net, { room, code, host, guest: !host, ready: false, opts, off: [], sent: new Map(), godPeer: '', seq: 0, seqOut: 0, hostPeer: '', p: null, me: null, velhos: new Set(), out: [], parts: {}, shadow: null, t: 0, since: performance.now(), heard: performance.now(), queue: [], bulk: new Map(), snapDone: new Map(), readyPeers: new Set(), pg: new Map(), ja: null, roll: 0, gone: [], godSnap: 0 });
  const dead = e => netLost(e && e.code);
  if (host) net.off.push(room.onPeers(c => hostPeers(c.peers), dead)); else { net.off.push(room.on(TOPIC, m => hear(m), dead)); pushInput(true); }
  net.timer = setInterval(host ? hostPump : guestPump, 100); return room;
}
function leaveRoom() { if (!net.room) return; G.dark = null; clearInterval(net.timer); net.off.forEach(f => f()); if (net.guest) net.room.presence({ g: null }).catch(() => {}); if (net.room.leave) net.room.leave().catch(() => {}); for (const p of [...PL.values()]) if (p.peer) dropPlayer(p.id); Object.assign(net, { room: null, host: false, guest: false, ready: false, me: null, code: '' }); }

// ---- anfitrião ----
function send(o) { net.queue.push(o); }
// O Worker envia por WebSocket: pacotes de estado novos não esperam a fila do mapa.
// A implementação antiga (sala Peer/artefato) mantém a cadência anterior.
const redeServidor = () => mode === 'servidor';
function emitirRede(o) { net.room.emit(TOPIC, o).catch(e => { if (e && e.code === 'not_permitted') netLost('not_permitted'); }); }
function sendLive(o) { if (redeServidor()) emitirRede(o); else send(o); }
async function sendBig(k, obj, to) {
  const room = net.room, lane = net.bulk, bulk = redeServidor() && k === 'S' && to;
  if (bulk) {
    if (lane.has(to) || performance.now() - (net.snapDone.get(to) ?? -Infinity) < 6000) return;
    lane.set(to, null); // reserva também durante a compressão, sem duplicar pedidos
  }
  try {
    const d = b64(await gz(JSON.stringify(obj)));
    if (net.room !== room || net.bulk !== lane || bulk && !lane.has(to)) return;
    const size = redeServidor() ? 12000 : LIM, n = Math.ceil(d.length / size), id = ++net.seq;
    const parts = Array.from({length:n}, (_,i) => ({ k, id, i, n, to, d: d.slice(i * size, (i + 1) * size) }));
    if (bulk) lane.set(to, parts); else for (const part of parts) send(part);
  } catch (e) { if (bulk && net.bulk === lane) lane.delete(to); console.warn('pacote de rede', e); }
}
// Três partes por ciclo, alternando destinatário; ninguém espera o mapa inteiro do anterior.
function drenarMapas() {
  const lane = net.bulk;
  for (let i = 0; i < 3; i++) {
    const entry = [...lane].find(([,q]) => q && q.length);
    if (!entry) break;
    const [to,q] = entry; lane.delete(to); emitirRede(q.shift());
    if (q.length) lane.set(to,q); else net.snapDone.set(to, performance.now());
  }
}
// IDs de texto fazem parte do protocolo; somente comandos conhecidos aceitam texto.
const TEXT_CMDS = new Set(['nome', 'fundar', 'codigo', 'oficio', 'pet', 'av', 'ordem']);
function netCmdArg(c, x) { return TEXT_CMDS.has(c) ? String(x ?? '').slice(0, c === 'av' ? 80 : 40) : Number(x) | 0; }
function hostPeers(peers) {
  const seen = new Set(), ms = peers.map(q => !q.sameTab && q.presence && q.presence.g ? q.presence.g.ms | 0 : 0).filter(v => v > 0); net.ping = ms.length ? Math.max(...ms) : null;
  for (const q of peers) {
    const g = q.presence && q.presence.g; if (q.sameTab || !g || typeof g !== 'object') continue; const id = 'p' + q.peer; seen.add(id);
    if (redeServidor()) {
      if (g.need) net.readyPeers.delete(q.peer);
      else if (!net.readyPeers.has(q.peer)) {
        net.readyPeers.add(q.peer); net.ja = null;
        const p = PL.get(id); if (p) p.lastP = null;
      }
    }
    if (g.pg !== undefined && (net.pg || (net.pg = new Map())).get(q.peer) !== g.pg) { net.pg.set(q.peer, g.pg); net.room.emit(TOPIC, { k: 'G', to: q.peer, pg: g.pg }).catch(() => {}); }
    if (g.god) { // um único Rei do Mal por sala
      if (net.godPeer && net.godPeer !== q.peer || mode === 'deus') { send({ k: 'X', to: q.peer, why: 'deus' }); continue; }
      if (net.godPeer !== q.peer) { net.godPeer = q.peer; net.godSeq = 0; G.dark = G.dark || newDark(); say('Um jogador é o Rei do Mal', '#c04dff'); }
      net.godView = [Number(g.cx) || 0, Number(g.cy) || 0]; net.godSel = Number(g.s) || 0;
      for (const e of Array.isArray(g.q) ? g.q.slice(-8) : []) if (Array.isArray(e) && e[0] > net.godSeq) { net.godSeq = e[0]; if (e[1] === 'chat') chatPost('Rei do Mal', e[2]); else godCast(String(e[1]), Number(e[2]), Number(e[3])); }
      if (g.need && !(net.godSnap > performance.now() - 6000)) { net.godSnap = performance.now(); snapshot(q.peer); }
      continue;
    }
    let p = PL.get(id); if (!p) {
      if (net.velhos.has(q.peer)) continue;
      const key = typeof g.k === 'string' && /^k[a-z0-9]{8,30}$/.test(g.k) ? g.k : '';
      for (const o of [...PL.values()]) if (key && o.peer && o.key === key) { net.velhos.add(o.peer); send({ k: 'X', to: o.peer, why: 'outro' }); dropPlayer(o.id); }
      if (PL.size >= 8) { send({ k: 'X', to: q.peer, why: 'cheia' }); continue; }
      p = key && voltaFicha(id, key, q.peer);
      if (p) { p.ap = limpaAp(g.ap) || p.ap; say(`${p.name} volta ao mundo`, RACES[p.race].col); }
      else { p = addPlayer(id, g.nm, [0, 1, 2, 3].includes(g.r) ? g.r : 0, q.peer, 'heroi', String(g.cl), String(g.sp)); p.key = key; p.ap = limpaAp(g.ap); say(`${p.name} entra no mundo como ${RACES[p.race].sg.toLowerCase()}`, RACES[p.race].col); }
      p.seqIn = 0;
    }
    const num = v => Math.max(-1, Math.min(1, Number(v) || 0)); p.x = num(g.x); p.y = num(g.y); p.hold = g.h ? 1 : 0; p.sel = Number(g.s) || 0;
    for (const e of Array.isArray(g.q) ? g.q.slice(-8) : []) if (Array.isArray(e) && e[0] > p.seqIn) { p.seqIn = e[0]; if (e[1] === 'chat') chatPost(p.name, e[2]); else if (p.q.length < 8) p.q.push([String(e[1]), netCmdArg(String(e[1]), e[2])]); }
    if (g.need && !(p.snapAt > performance.now() - 6000)) { p.snapAt = performance.now(); snapshot(q.peer); }
  }
  if (net.godPeer && !peers.some(q => q.peer === net.godPeer && q.presence && q.presence.g)) { net.godPeer = ''; G.dark = null; }
  if (redeServidor()) for (const map of [net.bulk, net.snapDone, net.pg]) for (const id of map.keys()) if (!seen.has('p' + id)) map.delete(id);
  if (redeServidor()) for (const id of net.readyPeers) if (!seen.has('p' + id)) net.readyPeers.delete(id);
  for (const p of [...PL.values()]) if (p.peer && !seen.has(p.id)) { say(`${p.name} saiu do mundo`, '#c9bfd6'); dropPlayer(p.id); }
}
const sig = i => ter[i] | obj[i] << 4 | (obj[i] === OB.ORE ? od[i] & 3 : obj[i] === OB.FARM ? od[i] / 67 | 0 : obj[i] === OB.BUSH ? +!!od[i] : obj[i] === OB.DECO || obj[i] === OB.PORTAL || obj[i] === OB.HOSPITAL ? od[i] & 31 : obj[i] < OB.FARM ? od[i] % 3 : obj[i] >= OB.WALL ? 0 : od[i] & 31) << 9 | (fire[i] ? 1 : 0) << 14;
function snapshot(to) { if (redeServidor() && (net.bulk.has(to) || performance.now() - (net.snapDone.get(to) ?? -Infinity) < 6000)) return;
  net.ja = null; if (!net.shadow || !redeServidor()) { net.shadow = new Uint32Array(N); for (let i = 0; i < N; i++) net.shadow[i] = sig(i) | own[i] << 15; } sendBig('S', { ter: pack(ter), obj: pack(obj), od: pack(od), own: pack(own), name: G.name, soc: social(1) }, to); }
const VK = ['id', 'r', 'n', 'x', 'y', 'pop', 'food', 'wood', 'stone', 'gold', 'houses', 'arms', 'born', 'rei', 'raio', 'muro', 'ig', 'sn', 'volta', 'minha', 'dono', 'obras', 'func', 'mina', 'quartel', 'celeiro', 'cofre', 'renda', 'alvos', 'saqueT', 'saqueN', 'vitoria', 'nivel', 'prox', 'modelos', 'forte', 'cat', 'bx', 'by'];
// visual dos heróis por unidade, para os convidados desenharem uns aos outros
const visuais = () => Object.fromEntries([...PL.values()].filter(p => p.uid && p.ap).map(p => [p.uid, p.ap]));
const social = (tudo) => ({ v: [...vils.values()].map(v => VK.map(k => typeof v[k] === 'number' ? Math.floor(v[k]) : v[k])), g: { ap: visuais(), t: G.t, vulcoes: G.vulcoes, fis: G.fis, rel: G.rel, ally: G.ally, war: G.war, realms: G.realms, trades: G.trades, mixed: G.mixed, ev: G.ev, dens: G.dens, lairs: G.lairs, cool: G.cool, mis: G.mis, mer: G.mer, evil: G.evil, marcos: G.marcos, modo: G.modo, round: G.round, saga: G.saga, dark: G.dark, central: G.central, corpos: (G.corpos || []).map(({ u, ...c }) => c), hot: G.hot, restos: tudo || net.t % 80 === 3 ? decPacote() : undefined, apod: G.apod, colhidas: G.colhidas, coveiros: G.coveiros, log: G.log.slice(0, 6) } });
function detail(u) { const v = vils.get(u.v); return { id: u.id, k: u.k, n: u.n, age: u.age, st: u.st, trait: u.trait, lvl: u.lvl, xp: u.xp, pts: u.pts, hp: u.hp, hun: u.hun, v: u.v, mix: u.mix, job: u.job, story: u.story, like: u.like, anger: u.anger, act: u.act, foe: u.foe ? 1 : 0, kills: u.kills, av: u.av, mate: u.mate, sick: u.sick, mp: u.mp, ar: u.ar, cls: u.cls, main: u.main, rank: u.rank, cp: u.cp, ccd: u.ccd, party: u.party, hero: u.hero, skills: u.skills, known: u.known, cds: u.cds, sk: u.sk, wp: u.wp, carry: u.carry, cn: u.cn, x: u.x, y: u.y }; }
function packUnits(list) { const b = new Uint8Array(list.length * 17); list.forEach((u, n) => { const o = n * 17, x = u.x * 128 | 0, y = u.y * 128 | 0; b.set([u.id & 255, u.id >> 8 & 255, u.id >> 16 & 255, u.k, x & 255, x >> 8, y & 255, y >> 8, u.dir | (u.moving ? 1 : 0) | (u.carry || 0) << 2 | (u.raid ? 16 : 0) | (u.boat ? 32 : 0) | (u.age < (u.k < 4 ? 9 : 1.5) ? 64 : 0) | (u.hit && G.t - u.hit < 5 ? 128 : 0), Math.max(0, Math.min(255, u.hp / maxHp(u) * 255)), (u.pl ? 1 : 0) | (u.av ? 2 : 0) | (u.feit ? 4 : 0) | (u.voa ? 8 : 0) | (u.totem ? 16 : 0) | (u.mini ? 32 : 0) | (u.boss ? 64 : 0) | (u.alma ? 128 : 0), u.mix >= 0 ? u.mix + 1 : 0, (u.sick ? 1 : 0) | (u.frozen > G.t ? 2 : 0) | (u.swim ? 4 : 0) | (u.hidden > G.t ? 8 : 0) | Math.max(0, JOBS.indexOf(u.job || '')) << 4 | (u.wb ? 128 : 0), u.almas ? 255 : u.ar || 0, u.wp || 0, (u.mt || 0) | ((u.balV | 0) & 3) << 3, Math.min(127, (u.k < 4 ? u.lvl : u.nv) || 1) | (u.cacou ? 128 : 0)], o); }); return b64(b); }
const team = p => !p.party ? [] : members(p.party).filter(w => w.id !== p.uid).slice(0, 9).map(w => [w.n, w.cls || '', Math.round(w.hp / maxHp(w) * 100), ...(w.pl ? [w.id, Math.round(w.x * 16) / 16, Math.round(w.y * 16) / 16] : [])]);
const leve = () => typeof webRoom !== 'undefined' && !!webRoom;
const spare = () => 3 - Math.min(3, net.queue.length / 4 | 0);
// rede: até PERTO unidades próximas por envio (as mais perto primeiro). Quem não mudou nada só é repetido a cada ~2 s
// (o convidado tira quem fica 9 s sem notícia). O resto, inclusive o que passa de PERTO, dá a volta em até VOLTA envios (~7 s).
const PERTO = 160, VOLTA = 35, REPETE = 20;
function escolhe(shown, olhos) {
  const ja = net.ja || (net.ja = new Map()); if (net.t % 600 === 0) for (const id of ja.keys()) if (!byId.has(id)) ja.delete(id);
  let perto = [...shown];
  if (perto.length > PERTO) { const d = new Map(perto.map(u => [u, Math.min(...olhos.map(([x, y]) => Math.max(Math.abs(u.x - x), Math.abs(u.y - y))))])); perto.sort((a, b) => d.get(a) - d.get(b)); }
  const l = [], feitos = new Set();
  for (const u of perto) {
    if (l.length >= PERTO) break;
    feitos.add(u);
    const s = packUnits([u]), a = ja.get(u.id); // efeitos duram poucos décimos no convidado: parado com efeito é mandado sempre
    if (a && a.s === s && net.t - a.t < REPETE && !u.pl && !(u.frozen > G.t) && !(u.hidden > G.t)) continue;
    ja.set(u.id, { s, t: net.t }); l.push(u);
  }
  return { l, feitos };
}
function hostPump() {
  net.t++; const guests = [...PL.values()].filter(p => p.peer); if (!guests.length && !net.godPeer) net.gone = []; else if (net.gone && net.gone.length) net.room.emit(TOPIC, { k: 'D', ids: net.gone.splice(0, 80) }).catch(() => { }); // direto, sem esperar a fila de pacotes
  if (!guests.length && !net.godPeer) { for (let n = 0; n < 3 && net.queue.length; n++) net.room.emit(TOPIC, net.queue.shift()).catch(() => {}); return; }
  if (net.t % 2 === 0 && (redeServidor() || spare())) {
    const shown = new Set(); for (const p of guests) { const u = byId.get(p.uid); if (u) for (const w of units) if (Math.abs(w.x - u.x) < 26 && Math.abs(w.y - u.y) < 19) shown.add(w); }
    if (net.godPeer && net.godView) for (const w of units) if (Math.abs(w.x - net.godView[0]) < 30 && Math.abs(w.y - net.godView[1]) < 20) shown.add(w);
    const olhos = [...guests.map(p => byId.get(p.uid)).filter(Boolean).map(u => [u.x, u.y]), ...(net.godPeer && net.godView ? [net.godView] : [])];
    const { l, feitos } = escolhe(shown, olhos);
    // a fila anda sobre a lista inteira (que quase não muda de ordem), para ninguém ser pulado quando quem está perto muda
    const n = Math.max(30, 90 - feitos.size, Math.ceil(units.length / VOLTA)); let i = (net.roll || 0) % Math.max(1, units.length);
    for (let k = 0, q = 0; k < units.length && q < n; k++, i = (i + 1) % units.length) if (!feitos.has(units[i])) { l.push(units[i]); q++; }
    net.roll = i; sendLive({ k: 'U', t: G.t, d: packUnits(l) });
    const f = bigFx.splice(0).slice(0, 16).map(f => ({ ...f, x: +f.x.toFixed(2), y: +f.y.toFixed(2) })); if (f.length || haz.length || net.hz) sendLive({ k: 'F', f, h: haz.slice(0, 8).map(h => ({ k: h.k, x: +h.x.toFixed(2), y: +h.y.toFixed(2), t: h.t })) }); net.hz = haz.length;
    if (net.t % 4 === 0) for (const p of guests) { const u = byId.get(p.uid), s = p.sel && byId.get(p.sel); const msg = { k: 'P', rk: rankLista(), to: p.peer, u: u ? detail(u) : null, s: s ? detail(s) : null, p: { bag: p.uid ? bagOf(p) : p.bag, target: p.target | 0, blood: p.blood, rep: G.rep && G.rep[p.id], team: team(p), sp: p.sp, race: p.race, gold: p.gold, cd2: p.cd2, mago: p.mago, magoQ: p.magoQ, tarot: p.tarot, prof: p.prof, ofs: p.ofs || [], forja: p.forja, encanto: p.encanto, pets: p.pets, pet: p.pet, ad: p.ad, alto: p.alto, ordem: p.ordem, style: p.style, score: p.score | 0, lives: p.lives, dead: p.dead, out: p.out, troca: p.dead ? racasPara(p) : [], quest: p.quest, main: G.main && G.main[p.id], side: G.side && G.side[p.id], trono: G.trono && G.trono[p.id], done: p.done || 0, diario: p.diario, best: p.best, titulo: p.titulo, n: p.n, msg: p.msg, room: roomState(p), up: p.up, ask: p.ask && p.ask.t > G.t ? p.ask : null, cd: p.cd, wait: p.wait } }; const j = JSON.stringify(msg, (k, v) => k === 'x' || k === 'y' ? undefined : v); if (j !== p.lastP || net.t % 20 === 0) { p.lastP = j; sendLive(msg); } }
    if (net.godPeer && net.t % 4 === 0) { const s = net.godSel && byId.get(net.godSel); sendLive({ k: 'P', rk: rankLista(), to: net.godPeer, u: null, s: s ? detail(s) : null, p: null }); }
  }
  if (net.shadow && net.t % 4 === 1 && spare()) { // só os tiles que mudaram, mais uma varredura lenta para corrigir perdas
    const out = [], add = i => { const s = sig(i) | own[i] << 15; net.shadow[i] = s; out.push(i & 255, i >> 8 & 255, i >> 16, s & 255, s >> 8 & 255, s >> 16 & 255, s >>> 24); };
    for (let i = 0; i < N && out.length < 1980; i++) if (net.shadow[i] !== (sig(i) | own[i] << 15) >>> 0) add(i); for (let n = 0, fim = leve() ? Math.min(2280, out.length + 300) : 2280; out.length < fim; n++) { net.sweep = ((net.sweep || 0) + 1) % N; add(net.sweep); } send({ k: 'T', d: b64(Uint8Array.from(out)) });
  }
  if (net.t % 20 === 3 && spare()) sendBig('V', social());
  if (redeServidor()) drenarMapas();
  for (let n = 0; n < 3 && net.queue.length; n++) net.room.emit(TOPIC, net.queue.shift()).catch(e => { if (e && e.code === 'not_permitted') netLost('not_permitted'); });
}
// ---- convidado ----
// enquanto espera o mundo, 'need' muda a cada 7 s: o anfitrião só relê a presença quando ela muda, e um pedaço pode se perder
function pushInput(force) { if (!net.guest || !net.room) return; const g = { k: meuCodigo(), nm: net.opts.name, r: net.opts.race, st: net.opts.style, cl: net.opts.cls, sp: net.opts.special, god: net.opts.god ? 1 : 0, cx: net.opts.god ? Math.round(cam.x / T) : 0, cy: net.opts.god ? Math.round(cam.y / T) : 0, x: +input.x.toFixed(1), y: +input.y.toFixed(1), h: input.hold ? 1 : 0, q: net.out.slice(-8), s: sel && sel.u ? sel.u.id : 0, need: net.ready ? 0 : 1 + ((performance.now() - net.since) / 7000 | 0), pg: (performance.now() - (net.pgAt || 0) > 2000 ? net.pgAt = Math.round(performance.now()) : net.pgAt), ms: net.ping || 0, ap: net.ready ? undefined : net.opts.ap }, j = JSON.stringify(g); const agora = performance.now(); if (force || j !== net.lastG && agora - (net.sentAt || 0) >= 90) { net.lastG = j; net.sentAt = agora; net.room.presence({ g }).catch(() => {}); } }
function guestPump() { pushInput(); if (net.ready && performance.now() - net.heard > 9000) netLost('silencio'); else if (!net.ready && performance.now() - net.heard > 25000) netLost('vazia'); }
async function hear(m) {
  const d = m.data; if (!d || !net.guest || net.hostPeer && m.peer !== net.hostPeer) return; const mine = !d.to || d.to === myPeer(); if (!mine) return;
  if (d.k === 'G') { const ms = Math.round(performance.now() - d.pg); net.ping = Math.max(0, ms); return; }
  try {
    if (d.k === 'S' || d.k === 'V' || d.k === 'CR') { const q = net.parts[d.k + d.id] = net.parts[d.k + d.id] || []; q[d.i] = d.d; if (q.filter(x => x !== undefined).length < d.n) return; delete net.parts[d.k + d.id]; for (const k in net.parts) if (k.startsWith(d.k) && +k.slice(d.k.length) < d.id - 6) delete net.parts[k]; const o = JSON.parse(await ungz(un64(q.join('')))); net.heard = performance.now(); if (d.k === 'CR') return criaRecebeMundo(o); if (d.k === 'S') { net.hostPeer = m.peer; guestWorld(o); } else if (net.ready) applySocial(o); return; }
    if (d.k === 'C') return chatShow(d.n, d.t); if (d.k === 'X') return netLost(d.why); if (d.k === 'U') net.heard = performance.now(); if (!net.ready) { net.heard = performance.now(); return; }
    if (d.k === 'U') applyUnits(d); else if (d.k === 'D') dropGone(d.ids); else if (d.k === 'T') applyTiles(un64(d.d)); else if (d.k === 'F') { for (const f of d.f) fx.push({ ...f }); haz = d.h; } else if (d.k === 'P') applyMe(d);
  } catch (e) { console.warn('rede', e); }
}
const myPeer = () => { const a = net.room.peers().find(p => p.sameTab); return a ? a.peer : ''; };
function guestWorld(o) { unpack(o.ter, ter); unpack(o.obj, obj); unpack(o.od, od); unpack(o.own, own); fire.fill(0); Object.assign(G, society(), { name: o.name }); units = []; vils = new Map(); fx = []; haz = []; PL.clear(); index(); applySocial(o.soc); net.ready = true; pushInput(true); guestReady(); }
function applySocial(o) { vils = new Map(o.v.map(a => { const v = Object.fromEntries(VK.map((k, i) => [k, a[i]])); return [v.id, v]; })); const t = G.t; const rr = G.restos; Object.assign(G, o.g); G.restos = o.g.restos ? decAbre(o.g.restos) : rr; if (Math.abs(t - G.t) < 40) G.t = t; terrDirty = true; }
function applyUnits(m) {
  const b = un64(m.d), now = performance.now(), now0 = now; net.ultimaU = now; if (Math.abs(G.t - m.t) > 12) G.t = m.t;
  for (let o = 0; o + 17 <= b.length; o += 17) {
    const id = b[o] | b[o + 1] << 8 | b[o + 2] << 16, x = (b[o + 4] | b[o + 5] << 8) / 128, y = (b[o + 6] | b[o + 7] << 8) / 128, f = b[o + 8]; if (b[o + 3] >= 4 + BEASTS.length || !inside(x, y)) continue; if (net.dead && now0 - (net.dead.get(id) ?? -1e9) < 3000) continue; // pacote antigo de um bicho que já morreu
    let u = byId.get(id);
    if (!u) { u = { id, x, y, st: [10, 10, 5, 5, 5, 5], n: '', lvl: 1, xp: 0 }; byId.set(id, u); units.push(u); } if (Math.abs(u.x - x) + Math.abs(u.y - y) > 5) { u.x = x; u.y = y; }
    u[b[o + 3] < 4 ? 'lvl' : 'nv'] = b[o + 16] & 127; u.cacou = b[o + 16] & 128 ? 1 : 0;
    u.evil = b[o + 12] & 128 && WBOSS[b[o + 3]] && WBOSS[b[o + 3]].evil ? 1 : 0; // o pacote não leva o flag evil: o Rei do Mal (Malakar) sai daqui
    Object.assign(u, { mt: b[o + 15] & 7, balV: b[o + 15] >> 3, k: b[o + 3], tx: x, ty: y, dir: f & 2, moving: !!(f & 1), carry: f >> 2 & 3, raid: f & 16, boat: f & 32 ? 1 : 0, job: JOBS[b[o + 12] >> 4 & 7] || '', age: f & 64 ? 1 : Math.max(u.age || 0, 20), av: b[o + 10] & 2 ? 1 : 0, feit: b[o + 10] & 4 ? 1 : 0, voa: b[o + 10] & 8 ? 1 : 0, totem: b[o + 10] & 16 ? 1 : 0, mini: b[o + 10] & 32 ? 1 : 0, boss: b[o + 10] & 64 ? 1 : 0, alma: b[o + 10] & 128 ? 1 : 0, abis: b[o + 10] & 64 && b[o + 3] === K.DEMON && camadaDe(x, y) === 5 ? 1 : 0, pl: b[o + 10] & 1 ? (net.me && net.me.id === id ? 'eu' : 'amigo') : 0, mix: b[o + 11] - 1, sick: b[o + 12] & 1, frozen: b[o + 12] & 2 ? G.t + 8 : 0, swim: b[o + 12] & 4, hidden: b[o + 12] & 8 ? G.t + 8 : 0, wb: b[o + 12] & 128 ? 1 : 0, ar: b[o + 13] < ARMORS.length ? b[o + 13] : 0, wp: b[o + 14] < WEAPONS.length ? b[o + 14] : 0, seen: now }); if (f & 128) u.hit = G.t; u.hp = Math.max(.01, b[o + 9] / 255 * maxHp(u));
  }
}
// o anfitrião avisa quem morreu: o convidado tira o bicho na hora (antes, só sumia após ~9 s sem notícia)
function dropGone(ids) {
  if (!Array.isArray(ids)) return; const now = performance.now(); net.dead = net.dead || new Map(); if (net.dead.size > 300) for (const [k, t] of net.dead) if (now - t > 5000) net.dead.delete(k);
  for (const id of ids) { net.dead.set(id, now); const u = byId.get(id); if (u) u.hp = 0; }
  units = units.filter(u => u.hp > 0); index();
}
function applyTiles(b) {
  let r = null; for (let o = 0; o + 7 <= b.length; o += 7) { const i = b[o] | b[o + 1] << 8 | b[o + 2] << 16, s = (b[o + 3] | b[o + 4] << 8 | b[o + 5] << 16 | b[o + 6] << 24) >>> 0; if (i >= N) continue; const t = s & 15, q = s >> 4 & 31, e = s >> 9 & 31, w = s >>> 15; if (t > 15 || q > 31) continue; if (ter[i] !== t) { ter[i] = t; const x = X(i), y = Y(i); r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y]; } if (own[i] !== w) { own[i] = w; terrDirty = true; } obj[i] = q; od[i] = q === OB.FARM ? e * 67 : e; fire[i] = s >> 14 & 1 ? 40 : 0; }
  if (r) redraw(r[0], r[1], 4), redraw(r[2], r[3], 4);
}
function applyMe(d) { for (const e of [d.u, d.s]) if (e) { const u = byId.get(e.id); if (u) { const { x, y, ...rest } = e; Object.assign(u, rest); } } if (d.u) { net.me = d.u; const u = byId.get(d.u.id); if (u) u.pl = 'eu'; } else net.me = null; net.p = d.p; net.rk = d.rk; }
function guestTick() { G.t++; const now = performance.now(); let gone = false; for (const u of units) if (now - u.seen > 9000) { u.hp = 0; gone = true; } if (gone) { units = units.filter(u => u.hp > 0); index(); } }
// chamado a cada quadro: os outros deslizam até a posição recebida; o meu herói anda já, sem esperar o anfitrião
function guestSmooth(dt) {
  const a = 1 - Math.exp(-dt / 130), me = net.me && !net.opts.god && byId.get(net.me.id), now = performance.now();
  for (const u of units) if (u !== me && u.tx !== undefined) { u.x += (u.tx - u.x) * a; u.y += (u.ty - u.y) * a; }
  if (!me || me.tx === undefined) return;
  // O servidor está sempre um pouco atrás (rede). Se ele está em algum ponto por onde acabei de passar, é só atraso: não puxo o herói.
  const m = Math.hypot(input.x, input.y), tr = net.trilha || (net.trilha = []), chegou = me.tx !== net.sx || me.ty !== net.sy;
  if (chegou) { net.sx = me.tx; net.sy = me.ty; net.mudou = now; }
  while (tr.length && now - tr[0][0] > 2500) tr.shift();
  let fora = Math.hypot(me.tx - me.x, me.ty - me.y); for (const p of tr) fora = Math.min(fora, Math.hypot(me.tx - p[1], me.ty - p[2]));
  const puxa = f => { me.x += (me.tx - me.x) * f; me.y += (me.ty - me.y) * f; };
  if (fora > 6) { puxa(1); tr.length = 0; return; } // teleporte, renascimento, porta
  if (m > .15 && !me.frozen && me.hp > .02) {
    const dry = walk(at(me.x, me.y), me.k), v = speedOf(me) * 1.7 * (me.carry ? .9 : 1) * (me.mt ? MONTARIAS[me.mt - 1][2] : 1) * (dry ? 1 : me.boat ? 1.3 : .55), folga = v * (net.ritmo || 1) * ((net.ping || 100) + 300) / 50, freio = Math.hypot(me.tx - me.x, me.ty - me.y) > folga * 1.3 + .4 && now - net.mudou < 500 ? .7 : 1; // fui longe demais à frente: ando mais devagar em vez de voltar
    const s = v * (net.ritmo || 1) * freio * dt / 50 / Math.max(1, m), dx = input.x * s, dy = input.y * s;
    const ok = (x, y) => inside(x, y) && y < SH === me.y < SH && (walk(at(x, y), me.k) || !dry || y < SH && ter[at(x, y)] <= 2);
    if (ok(me.x + dx, me.y)) me.x += dx; if (ok(me.x, me.y + dy)) me.y += dy;
    me.moving = true; if (Math.abs(input.x) > .05) me.dir = input.x < 0 ? 2 : 0; net.andou = now;
    if (!net.desde || Math.hypot(input.x - net.ix, input.y - net.iy) > .5) { net.desde = now; net.ix = input.x; net.iy = input.y; net.amostras = []; }
    // acerta o meu ritmo com o do servidor (bônus que só ele conhece, ou servidor mais lento)
    if (chegou && now - net.desde > 600 + (net.ping || 100)) {
      const am = net.amostras; am.push([now, me.tx, me.ty]); while (am.length > 2 && now - am[1][0] > 1500) am.shift();
      const [t0, x0, y0] = am[0], andado = Math.hypot(me.tx - x0, me.ty - y0);
      if (now - t0 > 1000 && andado > .2) net.ritmo = (net.ritmo || 1) + (Math.max(.5, Math.min(1.5, andado / (v * Math.min(1, m) * (now - t0) / 50))) - (net.ritmo || 1)) * .25;
    }
    tr.push([now, me.x, me.y]);
    const preso = now - Math.max(net.mudou, net.desde) > 1200 + (net.ping || 100) && now - (net.ultimaU || 0) < 400; // chegam notícias, mas o servidor não anda: parede ou outro bloqueio
    if (preso) { tr.length = 0; puxa(a * .5); } else if (fora > 1) puxa(a * .3);
  } else {
    net.desde = 0;
    const parado = now - (net.andou || 0) - (net.ping || 100); // há quanto tempo larguei o controle
    if (parado > 1500 || parado > 350 && now - net.mudou > 500 && now - (net.ultimaU || 0) < 500) puxa(a); // andar tocando no mapa, ou o servidor já parou também
    else if (fora > 1) puxa(a * .3);
  }
}
