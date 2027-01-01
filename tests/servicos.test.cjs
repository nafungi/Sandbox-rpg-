const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const oficio=read('oficios.js'), fase=read('fase6.js');
test('serviços são determinísticos, diferentes, próximos das capitais e sem mutar save',()=>{
 const G={t:1,central:{v:1},realms:[{cap:1},{cap:2}]},vils=new Map([[1,{x:40,y:40}],[2,{x:100,y:100}]]), snapshot=JSON.stringify([G,[...vils]]);
 const ctx={G,vils,SH:160,GENERAL_R:3,inside:(x,y)=>x>=0&&y>=0&&x<160&&y<160,at:(x,y)=>y*160+x,free:()=>true,X:i=>i%160,Y:i=>Math.floor(i/160)};
 vm.runInNewContext(oficio.slice(oficio.indexOf('const SERVICOS'),oficio.indexOf('// ícones')),ctx);
 const list=ctx.servicosNoMapa();assert.equal(list.length,10);assert.equal(new Set(list.map(a=>a.x+','+a.y)).size,10);
 for(const a of list) assert.equal(ctx.servicoPerto(a,a.fixo),true);
 assert.equal(ctx.servicoPerto({x:0,y:0},'estabulo'),false);assert.equal(ctx.servicoPerto({x:0,y:161},'estabulo'),false);
 assert.equal(JSON.stringify([G,[...vils]]),snapshot);
 G.t++;assert.equal(JSON.stringify(ctx.servicosNoMapa()),JSON.stringify(list));
});
test('dragão exige conquista, estábulo e preço; montaria adquirida não cobra novamente',()=>{
 const a=fase.slice(fase.indexOf('const MONTARIAS'),fase.indexOf('const afinMont')) + fase.slice(fase.indexOf('function avCmd'),fase.indexOf('// desenhos das peças'));
 let near=false;const ctx={adDe:p=>p.ad||(p.ad={}),n6:(p,k)=>p.ad?.n?.[k]||0,temMont:(p,k)=>p.ad?.mt?.[k]!==undefined,ganhaMont:(p,k)=>(p.ad.mt||={})[k]=0,tell:(p,m)=>p.msg=m,servicoPerto:()=>near};
 vm.runInNewContext(a,ctx);const p={gold:5000,ad:{n:{dragao:0}}};const u={};
 near=true;ctx.avCmd(p,u,'comprar:dragao');assert.equal(p.gold,5000);
 p.ad.n.dragao=1;near=false;ctx.avCmd(p,u,'comprar:dragao');assert.equal(p.gold,5000);
 near=true;ctx.avCmd(p,u,'comprar:dragao');assert.equal(p.gold,2500);assert.equal(p.ad.mt.dragao,0);
 ctx.avCmd(p,u,'comprar:dragao');assert.equal(p.gold,2500);
});
test('inventário conserva apenas ações de itens adquiridos; catálogo exige NPC',()=>{
 const aventure=read('fase6ui.js').split('// montaria desenhada')[0];
 assert.match(aventure,/if \(temMont\(p,id\)\)/);assert.doesNotMatch(aventure,/'comprar:'|comprar:balao|Forjar /);
 const painel=oficio.slice(oficio.indexOf('function oficiosPane'));
 assert.doesNotMatch(painel,/cmd\('oficio'|cmd\('forjar'|cmd\('encantar'/);
 assert.match(painel,/p\.pets \|\| \{\}/);
 assert.match(read('potions.js'),/servicoPerto\(u, 'alquimista'\)/);
 assert.match(read('player.js'),/servicoPerto\(u, 'mestre'\)/);
});
