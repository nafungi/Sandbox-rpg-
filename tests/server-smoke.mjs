// Após gerar servidor/mundo.gen.mjs: node tests/server-smoke.mjs
import assert from 'node:assert/strict';
import { criarMundo } from '../servidor/mundo.gen.mjs';
let onPeers;
const room = { onPeers(cb) { onPeers = cb; return () => {}; }, emit: async () => {}, leave: async () => {}, peers: () => [] };
const m = criarMundo({ join: async () => room });
m.criar({ forma: 'principal', semente: 'regressao', modo: 'coop', dif: 1, eventos: false, poder: false, god: false });
await m.openRoom('test', true, {});
try {
  const ap = { p: 7, b: 2, h: 1, c: ['#f2c08d', '#d6203a', '#2a1a2e', '#e8b92e', '#3a3150'], d: null, x: null };
  const guest = { peer: 'teste', sameTab: false, presence: { g: { nm: 'Teste', r: 0, cl: 'mago', sp: '', q: [], ap } } };
  onPeers({ peers: [guest] });
  const p = m.PL.get('pteste');
  assert.ok(p);
  assert.deepEqual(p.ap, ap, 'aparência do convidado guardada no servidor');
  const before = m.dump().units.find(u => u.id === p.uid);
  assert.ok(before);
  const intBefore = before.st[3], ptsBefore = before.pts;
  guest.presence.g.q = [[1, 'ponto', 3]];
  onPeers({ peers: [guest] });
  for (let i = 0; i < 6; i++) m.tick();
  const after = m.dump().units.find(u => u.id === p.uid);
  assert.equal(after.st[3], intBefore + 1);
  assert.equal(after.pts, ptsBefore - 1);
  const d = JSON.parse(JSON.stringify(m.dump()));
  const fresh = criarMundo({ join: async () => room });
  assert.equal(fresh.restore(d), true);
  assert.equal(fresh.contagem().t, m.contagem().t);
  console.log('OK: comando de atributo e restauração do mundo');
} finally {
  m.leaveRoom();
}
// O timeout de negociação da sala fica pendente por até 15 s.
process.exit(0);
