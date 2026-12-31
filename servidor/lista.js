// Salas abertas: cada mundo avisa de 10 em 10 s; quem some sai sozinho.
import { DurableObject } from 'cloudflare:workers';
export class Lista extends DurableObject {
  salas = new Map();
  avisar(codigo, n, modo) { if (n > 0) this.salas.set(codigo, { code: codigo, n, modo, t: Date.now() }); else this.salas.delete(codigo); }
  abertas() { const lim = Date.now() - 25000; for (const [k, s] of this.salas) if (s.t < lim) this.salas.delete(k); return [...this.salas.values()].slice(0, 20).map(({ t, ...s }) => s); }
}
