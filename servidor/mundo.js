// O mundo roda aqui (um Durable Object por sala, da classe Sala). Ninguém é anfitrião: todos são convidados.
// Entrada: wss://<worker>/mundo/<código>?id=<quem>[&novo=1&forma=..&semente=..&modo=..&dif=..&eventos=1&poder=1&god=0]
import { criarMundo } from './mundo.gen.mjs';
const PASSO = 50, JOGADORES = 8, SALVAR = 60000;
const gz = async t => new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const ungz = async u => new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const enviar = (ws, o) => { try { ws.send(JSON.stringify(o)); } catch (e) { /* já fechou */ } };

export class Mundo {
  constructor(ctx) { this.ctx = ctx; this.gente = new Map(); this.m = null; this.avisa = () => {}; this.codigo = ''; }

  async preparar(q, enviado, dbg = () => {}) {
    const gente = this.gente, self = this;
    const sala = {
      emit: (t, d) => { const s = JSON.stringify({ m: { t, d } }); for (const [id, c] of gente) if (!d.to || d.to === id) try { c.ws.send(s); } catch (e) { /* já fechou */ } return Promise.resolve(); },
      on: () => () => {}, onPeers: f => { self.avisa = () => f({ peers: sala.peers() }); setTimeout(self.avisa, 0); return () => { self.avisa = () => {}; }; },
      presence: () => Promise.resolve(), leave: () => Promise.resolve(),
      peers: () => [{ peer: 'servidor', sameTab: true, presence: {} }, ...[...gente].map(([peer, c]) => ({ peer, sameTab: false, presence: c.presence }))]
    };
    const salvo = await this.ctx.storage.get('mundo');
    if (!salvo && (q.get('novo') !== '1' || (q.get('envia') === '1' && !enviado))) return;
    dbg('criando');
    const m = criarMundo({ join: async () => sala });
    dbg('criado');
    if (salvo || enviado) { if (!m.restore(JSON.parse(await ungz(salvo || bytes(enviado))))) throw Error('save'); } // enviado: o jogo de quem abriu a sala
    else m.criar({ forma: q.get('forma'), semente: q.get('semente'), modo: q.get('modo'), dif: q.get('dif'), eventos: q.get('eventos') !== '0', poder: q.get('poder') !== '0', god: q.get('god') === '1' });
    dbg('restaurado');
    this.m = m;
    // o que chegou já é o jogo salvo (compactado): guarda direto, sem montar tudo de novo na memória
    if (enviado && !salvo) await this.ctx.storage.put('mundo', bytes(enviado));
    else if (!salvo) await this.salvar();
    dbg('salvo');
  }

  async ligar() {
    if (this.relogio) return;
    let antes = Date.now(), acc = 0, salvou = Date.now(), listou = 0;
    this.relogio = setInterval(() => {
      const agora = Date.now(); acc = Math.min(200, acc + agora - antes); antes = agora;
      try { while (acc >= PASSO) { acc -= PASSO; this.m.tick(); } } catch (e) { console.error('tick', e); for (const c of this.gente.values()) enviar(c.ws, { dbg: 'tick ' + String(e && e.stack || e).slice(0, 300) }); }
      if (agora - salvou > SALVAR) { salvou = agora; this.salvar(); }
      if (agora - listou > 10000) { listou = agora; this.listar(this.gente.size); }
    }, PASSO);
    await this.m.openRoom(this.codigo, true, {});
  }

  async desligar() {
    clearInterval(this.relogio); this.relogio = null;
    this.m.leaveRoom(); this.listar(0);
    await this.salvar();
  }

  async salvar() { try { await this.ctx.storage.put('mundo', await gz(JSON.stringify(this.m.dump()))); } catch (e) { console.error('salvar', e); for (const c of this.gente.values()) enviar(c.ws, { dbg: 'salvar ' + String(e).slice(0, 200) }); } }

  listar(n) { const L = this.ctx.exports.Sala; L.get(L.idFromName('#lista')).fetch('https://lista/salas', { method: 'POST', body: JSON.stringify({ code: this.codigo, n, modo: this.m.modo() }) }).catch(() => {}); }

  async fetch(req) {
    const url = new URL(req.url), q = url.searchParams, id = (q.get('id') || '').slice(0, 80);
    this.codigo = url.pathname.split('/').pop();
    const [cliente, ws] = Object.values(new WebSocketPair()); ws.accept();
    const resposta = new Response(null, { status: 101, webSocket: cliente });
    const erro = tipo => { enviar(ws, { erro: tipo }); ws.close(1000, tipo); return resposta; };
    if (!id) return erro('sem-id');
    const espera = !this.m && q.get('envia') === '1' && !(await this.ctx.storage.get('mundo')); // o mundo chega na primeira mensagem
    if (!this.m && !espera) { this.pronto = this.pronto || this.preparar(q).finally(() => { this.pronto = null; }); try { await this.pronto; } catch (e) { console.error('criar', e); return erro('network'); } }
    if (!this.m && !espera) return erro('peer-unavailable');
    if (this.gente.size >= JOGADORES || this.gente.has(id)) return erro('cheia');
    const c = { ws, presence: {} }; this.gente.set(id, c);
    enviar(ws, { ok: 1 });
    const sinal = setInterval(() => enviar(ws, { m: { hb: 1 } }), 2000);
    ws.addEventListener('message', async ev => {
      if (typeof ev.data !== 'string' || ev.data.length > (this.m ? 200000 : 4000000)) return;
      let o; try { o = JSON.parse(ev.data); } catch (e) { return; }
      if (o && typeof o.mundo === 'string' && espera && !this.m && !this.pronto) {
        enviar(ws, { dbg: 'recebido ' + o.mundo.length });
        const dbg2 = t => enviar(ws, { dbg: t });
        this.pronto = this.preparar(q, o.mundo, t => enviar(ws, { dbg: t })).finally(() => { this.pronto = null; });
        try { await this.pronto; dbg2('pronto'); await this.ligar(); dbg2('ligado'); this.avisa(); dbg2('avisado'); } catch (e) { console.error('receber', e); enviar(ws, { dbg: String(e && e.stack || e).slice(0, 400) }); enviar(ws, { erro: 'network' }); ws.close(1000, 'network'); }
        return;
      }
      const p = o && o.m && o.m.p; if (p && typeof p === 'object') { c.presence = p; try { this.avisa(); } catch (e) { console.error('jogador', e); } }
    });
    let saiu = false;
    const sair = () => {
      if (saiu) return; saiu = true; clearInterval(sinal);
      if (this.gente.get(id) === c) { this.gente.delete(id); this.avisa(); }
      try { ws.close(1000); } catch (e) { /* já fechou */ }
      if (!this.gente.size && this.m) this.desligar();
    };
    ws.addEventListener('close', sair); ws.addEventListener('error', sair);
    if (this.m) await this.ligar();
    return resposta;
  }
}
