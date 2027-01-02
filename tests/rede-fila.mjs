// Teste de congestionamento sem rede ou storage de produção.
// node servidor/monta.mjs && node tests/rede-fila.mjs
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {gunzipSync} from 'node:zlib';
import {criarMundo} from '../servidor/mundo.gen.mjs';
const delay = ms => new Promise(r => setTimeout(r, ms));
async function run(n) {
  let onPeers, peers=[], received=[], tickTimes=[], queueMax=0;
  const room={on(){return()=>{}},onPeers(cb){onPeers=cb;return()=>{}},emit:async(t,d)=>received.push({d,at:performance.now(),bytes:Buffer.byteLength(JSON.stringify({m:{t,d}}))}),leave:async()=>{},peers:()=>peers};
  const m=criarMundo({join:async()=>room});
  m.criar({forma:'principal',semente:'regressao',modo:'coop',dif:1,eventos:false,poder:false,god:false});
  await m.openRoom('test',true,{});
  try {
    peers=Array.from({length:n},(_,i)=>({peer:'test'+i,sameTab:false,presence:{g:{nm:'Teste'+i,r:0,cl:'mago',sp:'',q:[],x:0,y:0,need:1,pg:performance.now()}}}));
    const start=performance.now(); onPeers({peers}); assert.equal(m.PL.size,n);
    const echo=received.filter(x=>x.d.k==='G'); assert.equal(echo.length,n);
    const before=[...m.PL.values()].map(p=>m.dump().units.find(u=>u.id===p.uid)?.st[3]);
    for(const p of peers) p.presence.g.q=[[1,'ponto',3]];
    // Pedido repetido antes de terminar o mapa: não duplica a transferência.
    for(const p of m.PL.values()) p.snapAt=-1e9;
    onPeers({peers});
    let next=start+50;
    const ready=new Map();
    while(performance.now()-start<5700) {
      await delay(Math.max(0,next-performance.now()));
      const a=performance.now(); m.tick(); tickTimes.push(performance.now()-a);
      queueMax=Math.max(queueMax,m.net.queue.length);
      for(const p of peers) if(!ready.has(p.peer)) {
        const chunks=received.filter(x=>x.d.k==='S'&&x.d.to===p.peer).map(x=>x.d);
        if(chunks.length && chunks.length===chunks[0].n) {
          assert.equal(new Set(chunks.map(x=>x.id)).size,1);
          assert.equal(new Set(chunks.map(x=>x.i)).size,chunks.length);
          const snap=JSON.parse(gunzipSync(Buffer.from(chunks.sort((a,b)=>a.i-b.i).map(x=>x.d).join(''),'base64')));
          assert.ok(snap.ter && snap.soc && snap.name);
          ready.set(p.peer,performance.now()-start);p.presence.g.need=0;onPeers({peers});
        }
      }
      next+=50;
    }
    const after=[...m.PL.values()].map(p=>m.dump().units.find(u=>u.id===p.uid)?.st[3]);
    assert.equal(after.filter((x,i)=>x===before[i]+1).length,n);
    const personal=peers.map(p=>received.filter(x=>x.d.k==='P'&&x.d.to===p.peer));
    const first=personal.map(p=>p.length?Math.round(p[0].at-start):null);
    const afterReady=peers.map((p,i)=>personal[i].filter(x=>x.at-start>ready.get(p.peer)).length);
    const total=received.reduce((a,x)=>a+x.bytes*(x.d.to?1:n),0);
    const sorted=tickTimes.sort((a,b)=>a-b);
    const report={players:n,units:m.contagem().unidades,tickP95:+sorted[Math.floor(sorted.length*.95)].toFixed(2),queueMax,queueEnd:m.net.queue.length,bulkLeft:m.net.bulk?.size??null,ready:ready.size,lastMapMs:Math.round(Math.max(0,...ready.values())),firstPersonalMs:first,personalAfterReady:afterReady,KB:Math.round(total/1000),pingEchoes:echo.length};
    console.log(JSON.stringify(report));
    assert.equal(ready.size,n,'todos completam mapa inicial');
    assert.ok(first.every(x=>x!==null&&x<1600),'estado individual não é bloqueado pelo mapa');
    assert.ok(afterReady.every(x=>x>0),'cada jogador recebe estado após mapa');
    assert.equal(m.net.bulk.size,0,'fila de mapas esvaziada');
    assert.ok(queueMax<80,'fila de controle permanece limitada');
  } finally { m.leaveRoom(); }
}
await run(2); await run(8);process.exit(0);
