const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const code = fs.readFileSync(require('node:path').join(__dirname,'../net.js'),'utf8');
test('mapas alternam destinatário, deduplicam compressão e não bloqueiam estado/combate', async () => {
  const messages=[], room={emit:async(_,d)=>messages.push(d)}, net={room,queue:[],bulk:new Map(),snapDone:new Map(),seq:0};
  const ctx={net,mode:'servidor',LIM:3300,TOPIC:'mundo',performance:{now:()=>10000},gz:async x=>x,b64:()=> 'a'.repeat(25000),console};
  vm.runInNewContext(code.slice(code.indexOf('function send(o)'),code.indexOf('// IDs de texto')),ctx);
  await Promise.all([ctx.sendBig('S',{},'a'),ctx.sendBig('S',{},'b'),ctx.sendBig('S',{},'a')]);
  assert.equal(net.bulk.size,2); assert.equal(net.seq,2);
  ctx.sendLive({k:'P',to:'b'}); assert.equal(messages[0].k,'P');
  ctx.drenarMapas(); assert.deepEqual(messages.slice(1).map(p=>p.to),['a','b','a']);
  ctx.drenarMapas(); assert.equal(net.bulk.size,0); assert.equal(net.snapDone.size,2);
  assert.equal(messages.filter(x=>x.k==='S').length,6);
  await ctx.sendBig('S',{},'a'); assert.equal(net.bulk.size,0);
});
test('fragmentos do mapa não são apagados por atualização social com ID mais novo', async () => {
  const received=[],net={guest:true,parts:{},ready:false,hostPeer:null};
  const ctx={net,myPeer:()=> 'a',performance:{now:()=>1},ungz:async x=>x,un64:x=>x,guestWorld:o=>received.push(o),console};
  vm.runInNewContext(code.slice(code.indexOf('async function hear('),code.indexOf('const myPeer')),ctx);
  await ctx.hear({peer:'server',data:{k:'S',id:1,i:0,n:2,to:'a',d:'{"ter":'}});
  await ctx.hear({peer:'server',data:{k:'V',id:99,i:0,n:1,d:'{}'}});
  assert.ok(net.parts.S1);
  await ctx.hear({peer:'server',data:{k:'S',id:1,i:1,n:2,to:'a',d:'1}'}});
  assert.equal(received[0].ter,1);
});
