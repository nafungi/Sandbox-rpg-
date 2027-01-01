// Simula o convidado andando com atraso de rede: quanto o herói dele volta para trás. Uso: node --test tests/heroi.test.cjs
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'net.js'), 'utf8');
const fonte = src.slice(src.indexOf('// chamado a cada quadro'), src.indexOf('\n}\n', src.indexOf('function guestSmooth')) + 3);

// ida = atraso de ida (ms); vel = velocidade real no servidor / a que o convidado imagina; picos = travadas da rede (ms) a cada 2 s
function simular({ ida, vel = 1, picos = 0, anda = 4000, fim = 7000, parede = 1e9, toque = 0 }) {
  let agora = 10000, semente = 5; const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const me = { id: 1, x: 10, y: 10, k: 0, hp: 1, mt: 0, tx: 10, ty: 10 };
  const ctx = { Math, performance: { now: () => agora }, net: { me: { id: 1 }, opts: {}, ping: ida * 2 }, byId: new Map([[1, me]]), units: [me], input: { x: 0, y: 0 }, SH: 128, MONTARIAS: [], walk: () => true, at: () => 0, inside: () => true, ter: [5], speedOf: () => .1 };
  vm.createContext(ctx); vm.runInContext(fonte, ctx);
  const v = .1 * 1.7, ini = agora; let sx = 10, entrada = 0, voltou = 0, maior = 0, trecho = 0; const comandos = [], pacotes = []; let ultimoCmd = -1e9, ultimaU = 0, ultimoTick = agora;
  const atraso = () => ida + acaso() * 40 + (picos && (agora - ini) % 2000 < picos ? picos - (agora - ini) % 2000 : 0);
  let chegaC = 0, chegaU = 0;
  for (; agora - ini < fim; agora += 16) {
    const t = agora - ini, ix = t < anda ? 1 : 0; ctx.input.x = ix;
    if (agora - ultimoCmd >= 100) { ultimoCmd = agora; chegaC = Math.max(chegaC, agora + atraso()); comandos.push([chegaC, ix]); } // TCP: em ordem
    while (comandos.length && comandos[0][0] <= agora) entrada = comandos.shift()[1];
    while (agora - ultimoTick >= 50) { ultimoTick += 50; sx = Math.min(parede, sx + (toque && agora - ini > 1000 && sx < 10 + toque ? v : entrada * v * vel)); }
    if (agora - ultimaU >= 200) { ultimaU = agora; chegaU = Math.max(chegaU, agora + atraso()); pacotes.push([chegaU, sx]); }
    while (pacotes.length && pacotes[0][0] <= agora) { me.tx = pacotes.shift()[1]; ctx.net.ultimaU = agora; }
    const antes = me.x; ctx.guestSmooth(16); const d = me.x - antes;
    if (d < 0) { voltou -= d; trecho -= d; maior = Math.max(maior, trecho); } else trecho = 0;
  }
  return { voltou: +voltou.toFixed(2), maiorPuxao: +maior.toFixed(2), erroFinal: +Math.abs(me.x - sx).toFixed(2) };
}
const test = require('node:test'), assert = require('node:assert/strict');
const base = { anda: 10000, fim: 13000 };
test('rede estável: o herói do convidado não volta para trás', () => { for (const ida of [20, 75, 200]) assert.equal(simular({ ...base, ida }).voltou, 0); });
test('travada curta da rede não puxa o herói de volta', () => assert.ok(simular({ ...base, ida: 75, picos: 800 }).maiorPuxao < .3));
test('servidor mais lento ou mais rápido: quase sem voltar', () => { for (const vel of [.6, .8, 1.3]) assert.ok(simular({ ...base, ida: 75, vel }).maiorPuxao < 1); });
test('bloqueio no servidor ainda corrige a posição', () => assert.ok(simular({ ...base, ida: 75, parede: 13 }).erroFinal < .1));
test('andar tocando no mapa: o herói acompanha o servidor', () => assert.ok(simular({ ida: 75, anda: 0, fim: 9000, toque: 20 }).erroFinal < .1));
module.exports = { simular };
