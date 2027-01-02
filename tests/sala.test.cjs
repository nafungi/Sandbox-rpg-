// Entrada na sala do servidor: se a conexão cai antes de o mundo chegar, o jogo tenta de novo sozinho.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'webroom.js'), 'utf8');

function entrar() {
  const conexoes = [], esperas = [];
  class WS { constructor(u) { this.readyState = 1; this.url = u; this.enviado = []; conexoes.push(this); } send(s) { this.enviado.push(JSON.parse(s)); } close() {} diz(o) { this.onmessage({ data: JSON.stringify(o) }); } }
  const window = { SALA_CF: 'https://x.workers.dev', salaNova: { novo: '1' } };
  const ctx = { window, location: { hostname: 'x', origin: 'https://x' }, WebSocket: WS, URLSearchParams, Math, Date, JSON, setTimeout: (f, ms) => { esperas.push({ f, ms }); return esperas.length; }, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {} };
  vm.createContext(ctx); vm.runInContext(src + ';this.sala = webRoom;', ctx);
  const sala = ctx.sala.join('mundo-abcd', false), roda = ms => { for (const e of esperas.splice(0).filter(e => e.ms === ms)) e.f(); };
  roda(0); // o par abre no próximo passo
  return { conexoes, sala, roda };
}

test('queda logo ao entrar: tenta de novo e fica na sala', async () => {
  const { conexoes, sala, roda } = entrar();
  conexoes[0].diz({ ok: 1 }); const r = await sala; let caiu = false; r.on('w', () => {}, () => { caiu = true; });
  conexoes[0].onclose(); roda(700);
  assert.equal(conexoes.length, 2); assert.equal(conexoes[1].url, conexoes[0].url);
  conexoes[1].diz({ ok: 1 }); r.presence({ g: 1 });
  assert.deepEqual(conexoes[1].enviado.at(-1), { m: { p: { g: 1 } } }); assert.equal(caiu, false);
});

test('depois de três tentativas avisa que caiu', async () => {
  const { conexoes, sala, roda } = entrar();
  conexoes[0].diz({ ok: 1 }); const r = await sala; let caiu = 0; r.on('w', () => {}, () => caiu++);
  for (const ms of [700, 1400, 2100]) { conexoes.at(-1).onclose(); roda(ms); }
  conexoes.at(-1).onclose(); assert.equal(conexoes.length, 4); assert.equal(caiu, 1);
});

test('queda no meio do jogo continua avisando na hora', async () => {
  const { conexoes, sala } = entrar();
  conexoes[0].diz({ ok: 1 }); const r = await sala; let caiu = 0; r.on('w', () => {}, () => caiu++);
  conexoes[0].diz({ m: { t: 'w', d: {} } }); conexoes[0].onclose();
  assert.equal(conexoes.length, 1); assert.equal(caiu, 1);
});
