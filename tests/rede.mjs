// Mede bytes por tipo de mensagem e quantas unidades o convidado deixaria de ver (>9 s sem notícia). Não altera o jogo.
// Uso (onde existir servidor/monta.mjs): node servidor/monta.mjs && node tests/rede.mjs
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sonda = `globalThis.__x = { pump: () => hostPump(), lista: () => units, criar: n => { const base = units.filter(u => u.k < 4); for (let i = 0; i < n; i++) { const u = base[i % base.length]; const w = spawn(u.k, u.x | 0, u.y | 0); if (w) w.v = u.v; } } };\n`;
const alvo = new URL('../servidor/r.gen.mjs', import.meta.url);
writeFileSync(alvo, readFileSync(new URL('../servidor/mundo.gen.mjs', import.meta.url), 'utf8').replace('carregando = false;', () => sonda + 'carregando = false;'));
const { criarMundo } = await import(alvo);
rmSync(alvo);
let onPeers, n = 0; const bytes = {}, visto = new Map(), nasceu = new Map();
const visita = { peer: 'teste', sameTab: false, presence: { g: { nm: 'Teste', r: 0, cl: 'mago', sp: '', q: [] } } };
const room = { onPeers(cb) { onPeers = cb; return () => {}; }, on: () => () => {}, presence: async () => {}, leave: async () => {}, peers: () => [{ peer: 'servidor', sameTab: true, presence: {} }, visita],
  emit: async (t, d) => { bytes[d.k] = (bytes[d.k] || 0) + JSON.stringify(d).length; if (d.k === 'U') { const b = Buffer.from(d.d, 'base64'); for (let o = 0; o + 17 <= b.length; o += 17) visto.set(b[o] | b[o + 1] << 8 | b[o + 2] << 16, n); } } };
const m = criarMundo({ join: async () => room });
m.criar({ forma: 'principal', semente: 'rede', modo: 'coop', dif: 1, eventos: true, poder: false, god: false });
await m.openRoom('x', true, {}); clearInterval(m.net.timer);
const X = globalThis.__x; onPeers({ peers: room.peers() });
async function andar(q) { for (let i = 0; i < q; i++, n++) { for (const u of X.lista()) { if (u.pl) { u.shield = 1e12; u.hun = 0; } if (!nasceu.has(u.id)) nasceu.set(u.id, n); } m.tick(); if (n % 2 === 0) { X.pump(); await new Promise(r => setImmediate(r)); } if (n % 100 === 0) onPeers({ peers: room.peers() }); } }
async function amostra(rot) {
  for (const k in bytes) delete bytes[k]; let pior = 0, soma = 0, q = 0;
  for (let i = 0; i < 600; i += 20) { await andar(20); const velhos = X.lista().filter(u => n - nasceu.get(u.id) > 200 && n - (visto.get(u.id) ?? -1e9) > 180).length; soma += velhos; q++; pior = Math.max(pior, velhos); }
  console.log(`${rot}: ${X.lista().length} unidades | U ${((bytes.U || 0) / 30 / 1024).toFixed(1)} KB/s, total ${(Object.values(bytes).reduce((a, b) => a + b, 0) / 30 / 1024).toFixed(1)} KB/s | sumidas no convidado (>9 s sem notícia): média ${(soma / q).toFixed(0)}, máx ${pior}`);
}
await andar(600); await amostra('mundo novo');
await andar(6000 - n); await amostra('5 min');
X.criar(1000); await andar(600); await amostra('+1000');
X.criar(1500); await andar(600); await amostra('+2500');
process.exit(0);
