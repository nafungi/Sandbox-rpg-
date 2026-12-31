// Repasse das salas: um Durable Object por sala. O anfitrião fala com todos; cada convidado, só com o anfitrião.
// Só o caminho antigo (/sala/). O mundo no servidor está em mundo.js.
// Entrada: wss://<worker>/sala/<nome>?id=<quem>[&h=1 para o anfitrião]. O resto são os arquivos do jogo (wrangler.jsonc).
import { Mundo } from './mundo.js';
import { Lista } from './lista.js';
export { Mundo, Lista };
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const CONVIDADOS = 8;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origem = req.headers.get('Origin') || '';
    if (url.pathname === '/salas') { const L = ctx.exports.Lista; return Response.json(await L.get(L.idFromName('lista')).abertas(), { headers: { 'Cache-Control': 'no-store' } }); }
    const m = /^\/(sala|mundo)\/([\w-]{4,60})$/.exec(url.pathname);
    if (!m || req.headers.get('Upgrade') !== 'websocket') return new Response('não encontrado', { status: 404 });
    if (origem !== url.origin && !LOCAL.test(origem)) return new Response('origem não permitida', { status: 403 });
    const D = m[1] === 'mundo' ? ctx.exports.Mundo : ctx.exports.Sala;
    return D.get(D.idFromName(m[2])).fetch(req);
  }
};

export class Sala {
  constructor() { this.host = null; this.guests = new Map(); }
  fetch(req) {
    const q = new URL(req.url).searchParams, id = (q.get('id') || '').slice(0, 80), isHost = q.get('h') === '1';
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const reply = () => new Response(null, { status: 101, webSocket: client });
    const send = (to, o) => { try { to.send(JSON.stringify(o)); } catch (e) { /* já fechou */ } };
    const erro = tipo => { send(ws, { erro: tipo }); ws.close(1000, tipo); return reply(); };
    if (!id) return erro('sem-id');
    if (isHost && this.host) return erro('unavailable-id');
    if (!isHost && !this.host) return erro('peer-unavailable');
    if (!isHost && (this.guests.size >= CONVIDADOS || this.guests.has(id))) return erro('cheia');
    if (isHost) this.host = ws; else this.guests.set(id, ws);
    send(ws, { ok: 1 });
    if (!isHost) send(this.host, { in: id });
    ws.addEventListener('message', ev => {
      if (typeof ev.data !== 'string' || ev.data.length > 200000) return;
      let o; try { o = JSON.parse(ev.data); } catch (e) { return; }
      if (!o || !o.m) return;
      if (!isHost) { if (this.host) send(this.host, { de: id, m: o.m }); }
      else { const g = this.guests.get(o.para); if (g) send(g, { m: o.m }); }
    });
    const sair = () => {
      if (isHost) { if (this.host !== ws) return; this.host = null; for (const g of this.guests.values()) g.close(1000, 'sem-anfitriao'); this.guests.clear(); }
      else if (this.guests.get(id) === ws) { this.guests.delete(id); if (this.host) send(this.host, { out: id }); }
      try { ws.close(1000); } catch (e) { /* já fechou */ }
    };
    ws.addEventListener('close', sair); ws.addEventListener('error', sair);
    return reply();
  }
}
