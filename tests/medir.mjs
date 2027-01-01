// Mede tempo de tick e bytes de rede do motor do servidor. Não altera o jogo.
// Uso (onde existir servidor/monta.mjs): node servidor/monta.mjs && node tests/medir.mjs [ticks] [extras]
//   ticks: quanto simular antes da última amostra (padrão 12000 = 10 min de jogo a 1x)
//   extras: moradores a mais, criados de uma vez no fim, para ver como o custo cresce (padrão 1000)
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

const TICKS = +process.argv[2] || 12000, EXTRAS = process.argv[3] === undefined ? 1000 : +process.argv[3], JANELA = 300;
const NOMES = ['live', 'think', 'index', 'census', 'repovoa', 'develop', 'village', 'nature', 'fires', 'players', 'chatter', 'affects', 'avTick', 'mundoTick', 'guerraTick', 'mapasTick', 'fase6Tick', 'torreTick', 'criaTick', 'fisicaTick', 'decompTick', 'bestTick', 'igrejaTick', 'bossTick', 'modeTick', 'evilTick', 'marchaTick', 'cercoTick', 'sagaTick', 'tronos', 'perigosTick'];
const sonda = `
  const __tempo = {};
  const __mede = (n, f) => function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { __tempo[n] = (__tempo[n] || 0) + performance.now() - t; } };
  ${NOMES.map(n => `try { ${n} = __mede('${n}', ${n}); } catch (e) {}`).join('\n  ')}
  globalThis.__medir = { tempo: __tempo, pump: () => hostPump(), lista: () => units, criar: n => { const base = units.filter(u => u.k < 4); for (let i = 0; i < n && base.length; i++) { const u = base[i % base.length]; const w = spawn(u.k, u.x | 0, u.y | 0); if (w) { w.v = u.v; } } } };
`;
const gerado = new URL('../servidor/mundo.gen.mjs', import.meta.url), copia = new URL('../servidor/mundo.medir.gen.mjs', import.meta.url);
const fonte = readFileSync(gerado, 'utf8'), marca = 'carregando = false;';
if (!fonte.includes(marca)) throw Error('marca não encontrada em mundo.gen.mjs');
writeFileSync(copia, fonte.replace(marca, () => sonda + marca));
const { criarMundo } = await import(copia);
rmSync(copia);

let onPeers; const bytes = {};
const room = { onPeers(cb) { onPeers = cb; return () => {}; }, on: () => () => {}, presence: async () => {}, leave: async () => {}, peers: () => [{ peer: 'servidor', sameTab: true, presence: {} }, visita],
  emit: async (t, d) => { bytes[d.k] = (bytes[d.k] || 0) + JSON.stringify(d).length; } };
const visita = { peer: 'teste', sameTab: false, presence: { g: { nm: 'Teste', r: 0, cl: 'mago', sp: '', q: [] } } };
const m = criarMundo({ join: async () => room });
m.criar({ forma: 'principal', semente: 'medir', modo: 'coop', dif: 1, eventos: true, poder: false, god: false });
await m.openRoom('medir', true, {});
clearInterval(m.net.timer);
const S = globalThis.__medir;
const entrar = () => onPeers({ peers: room.peers() });
entrar();

let feitos = 0;
async function andar(n) { for (let i = 0; i < n; i++, feitos++) { m.tick(); if (feitos % 2 === 0) { S.pump(); await new Promise(r => setImmediate(r)); } if (feitos % 100 === 0) entrar(); } }
async function amostra(rotulo) {
  for (const k in S.tempo) S.tempo[k] = 0; for (const k in bytes) delete bytes[k];
  const tempos = [];
  for (let i = 0; i < JANELA; i++, feitos++) { const t = performance.now(); m.tick(); tempos.push(performance.now() - t); if (feitos % 2 === 0) { S.pump(); await new Promise(r => setImmediate(r)); } }
  tempos.sort((a, b) => a - b);
  const media = tempos.reduce((a, b) => a + b, 0) / JANELA, seg = JANELA / 20, c = m.contagem();
  console.log(`\n== ${rotulo}: tick ${feitos}, ${c.unidades} unidades, ${c.vilas} vilas`);
  console.log(`tick: média ${media.toFixed(2)} ms, p95 ${tempos[JANELA * .95 | 0].toFixed(2)} ms, máx ${tempos[JANELA - 1].toFixed(2)} ms (orçamento 50 ms)`);
  console.log('mais caros (ms por tick): ' + Object.entries(S.tempo).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${(v / JANELA).toFixed(2)}`).join(', '));
  console.log('rede por jogador (KB/s, antes de compressão): ' + Object.entries(bytes).map(([k, v]) => `${k} ${(v / seg / 1024).toFixed(1)}`).join(', ') + ` | total ${(Object.values(bytes).reduce((a, b) => a + b, 0) / seg / 1024).toFixed(1)}`);
}
await andar(200); await amostra('mundo novo');
for (const alvo of [TICKS / 2, TICKS]) { await andar(Math.max(0, alvo - feitos)); await amostra('depois de ' + Math.round(alvo / 1200) + ' min de jogo'); }
if (EXTRAS) { S.criar(EXTRAS); await andar(2); await amostra(`carga artificial +${EXTRAS} moradores`); }
process.exit(0);
