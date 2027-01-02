// Regressão da inicialização: node --test tests/boot.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const ui = read('ui.js');
const boot = ui.slice(ui.indexOf('const hot = window.claude'), ui.indexOf('// com amigos conectados'));
const render = read('render.js');
const drawStart = render.slice(render.indexOf('function drawUnit(u) {'), render.indexOf('  if (u.resto) return drawResto(u.resto);')) + '\nreturn "normal";\n}';
const core = read('fase6.js');

function launch(readyState, hot) {
  const timers = [], listeners = [], starts = [];
  const context = { window: { claude: hot ? { hot } : undefined },
    document: { readyState, addEventListener: (event, cb, opts) => listeners.push({ event, cb, opts }) },
    setTimeout: cb => timers.push(cb), start: d => starts.push(d) };
  vm.runInNewContext(boot, context);
  return { timers, listeners, starts };
}

test('não inicia enquanto os scripts finais estão carregando', () => {
  const { timers, listeners, starts } = launch('loading');
  assert.equal(timers.length, 0);
  assert.equal(starts.length, 0);
  assert.equal(listeners.length, 1);
  assert.equal(listeners[0].event, 'DOMContentLoaded');
  assert.equal(listeners[0].opts.once, true);
  listeners[0].cb();
  assert.equal(starts.length, 1);
});

test('inicia depois de DOM pronto e preserva hot.ready', () => {
  const hot = { data: { save: true }, ready: cb => cb(hot.data) };
  const { timers, starts } = launch('complete', hot);
  assert.equal(timers.length, 1);
  timers[0]();
  assert.deepEqual(starts, [hot.data]);
});

test('renderização tolera o auxiliar de balão ainda indisponível', () => {
  const ctx = { molhado: () => {}, BEASTS: [], G: {} };
  vm.runInNewContext(drawStart, ctx);
  assert.equal(ctx.drawUnit({ k: 0, id: 7, job: 'mineiro' }), 'normal');
});

test('regra de balão pertence ao motor e é igual para cliente e servidor', () => {
  const predicate = core.match(/^function moradorBalao\(u\) \{[^\n]+\}/m);
  assert.ok(predicate, 'auxiliar precisa estar em fase6.js (incluído no servidor)');
  const calls = [];
  const ctx = { molhado: () => {}, BEASTS: [], G: {}, drawMontado: u => calls.push(u.mt) };
  vm.runInNewContext(predicate[0] + '\n' + drawStart, ctx);
  const u = { k: 0, id: 7, job: 'mineiro' };
  ctx.drawUnit(u);
  assert.deepEqual(calls, [7]);
  assert.equal(u.mt, 0);
  assert.equal(ctx.moradorBalao({ ...u, pl: 'eu' }), false);
  assert.equal(ctx.moradorBalao({ ...u, id: 8 }), false);
});

test('multiplayer conserva os IDs textuais de ofício, pet, montaria e comandos numéricos', () => {
  const source = read('net.js');
  const code = source.slice(source.indexOf('const TEXT_CMDS'), source.indexOf('const sig ='));
  const p = { id: 'pguest', peer: 'guest', q: [], seqIn: 0 };
  const ctx = { redeServidor: () => false, net: { godPeer: '', velhos: new Set() }, PL: new Map([[p.id,p]]), performance:{now:()=>0} };
  vm.runInNewContext(code,ctx);
  const q = [[1,'oficio','ferreiro'],[2,'pet','lobo'],[3,'av','comprar:balao:2'],[4,'ordem','lutar'],[5,'ponto','3'],[6,'codigo','TPA']];
  const peer={peer:'guest',presence:{g:{q}}};
  ctx.hostPeers([peer]);
  assert.deepEqual(JSON.parse(JSON.stringify(p.q)), q.map(([,c,x])=>[c,c==='ponto'?3:x]));
  ctx.hostPeers([peer]); assert.equal(p.q.length,6,'não executa comando repetido');
  assert.equal(ctx.netCmdArg('av','x'.repeat(150)).length,80);
  assert.equal(ctx.netCmdArg('ponto','abc'),0);
  assert.match(source,/ofs: p\.ofs \|\| \[\]/);
  assert.match(ui,/p\.prof, p\.ofs, p\.forja/);
});

test('ofício e pet mantêm as regras de seleção e compra', () => {
  const source=read('oficios.js');
  const chunks=source.slice(source.indexOf('const OFICIOS'),source.indexOf('// Mestres de serviço'))+
    source.slice(source.indexOf('const ofNv'),source.indexOf('function ofColeta'))+
    source.slice(source.indexOf('const PET_TIPOS'),source.indexOf('function petTick'));
  let perto=false;const ctx={tell:(p,msg)=>p.msg=msg,servicoPerto:()=>perto};
  vm.runInNewContext(chunks,ctx);
  const p={gold:700};
  ctx.escolheOficio(p,'ferreiro'); assert.equal(p.ofs[0],'ferreiro');
  ctx.escolheOficio(p,'ferreiro'); assert.equal(p.ofs.length,0);
  ctx.petCmd(p,{},'lobo'); assert.equal(p.gold,700);
  perto=true; ctx.petCmd(p,{},'lobo'); assert.equal(p.gold,100);assert.equal(p.pet,'lobo');
  ctx.petCmd(p,{},'lobo'); assert.equal(p.gold,100);assert.equal(p.pet,'');
});
