const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ui = read('ui.js'), html = read('index.html');
const card = ui.slice(ui.indexOf('function dadosHub('), ui.indexOf('function atualizarHub('));
const step = ui.slice(ui.indexOf('function etapaCriacao('), ui.indexOf('function navegaForja('));
test('hub displays character, class, level and village without mutating save', () => {
  const c = { CLASSES: { mago: { n: 'Mago' } } }; vm.runInNewContext(card, c);
  const p = Object.freeze({ name:'Noel', cls:'mago', race:0 }), u = Object.freeze({n:'Noel', cls:'mago',lvl:3,k:0,v:1});
  assert.equal(c.dadosHub(p,u,new Map([[1,{n:'Reino Central'}]]),{},true).info,'Mago · Nível 3 · Reino Central');
  assert.equal(c.dadosHub(p,u,new Map(),{},false),null);
  assert.equal(c.dadosHub(null,null,new Map(),{dark:true},true).nome,'Continuar como Rei do Mal');
  assert.equal(c.dadosHub(p,null,new Map(),{},true).nome,'Noel');
});
test('continue resumes active world without submitting a new game', () => {
  let closed=0;const nodes={'s-cont':{},dlg:{close:()=>closed++}};
  const c={$:id=>nodes[id],comecou:true,net:{}};
  vm.runInNewContext(ui.match(/^\$\('s-cont'\)\.onclick = .+$/m)[0],c);
  nodes['s-cont'].onclick();assert.equal(closed,1);
  c.comecou=false;nodes['s-cont'].onclick();assert.equal(closed,1);
  c.net.room=true;nodes['s-cont'].onclick();assert.equal(closed,2);
});
test('creation requires three steps for heroes; creator and villain bypass', () => {
  const fake = () => ({setAttribute(){},removeAttribute(){},classList:{toggle(){}}});
  const nodes={prace:{dataset:{step:'1'}},pnext:{},pback:{},'setup-step':{},go:{},'forge-progress1':fake(),'forge-progress2':fake(),'forge-progress3':fake()};
  const c={$:id=>nodes[id],play:'aventura',role:'heroi',viaHub:true};
  vm.runInNewContext(step,c);c.etapaCriacao(1);assert.equal(nodes.go.hidden,true);assert.equal(nodes.pback.hidden,true);
  c.etapaCriacao(2);assert.equal(nodes.go.hidden,true);assert.equal(nodes.pback.hidden,false);
  c.etapaCriacao(3);assert.equal(nodes.go.hidden,false);assert.equal(nodes.pnext.hidden,true);
  c.etapaCriacao(2);assert.equal(nodes.go.hidden,true);assert.equal(nodes.pnext.hidden,false);
  c.play='criar';c.etapaCriacao(1);assert.equal(nodes.go.hidden,false);
  c.play='amigo';c.role='deus';c.etapaCriacao(1);assert.equal(nodes.go.hidden,false);
  c.role='heroi';c.viaHub=false;c.etapaCriacao(1);assert.equal(nodes.go.hidden,true);
});
test('attribute comparison reflects actual base race and class modifiers without mutation', () => {
  const f=ui.slice(ui.indexOf('function atributosForja('),ui.indexOf('function atualizarForja('));
  const ctx={};vm.runInNewContext(f,ctx);
  const race={st:Object.freeze([8,7,6,9,7,10])}, cls={mod:Object.freeze([-1,-2,0,6,0,0])};
  assert.deepEqual(Array.from(ctx.atributosForja(race,cls,1)),[8,7,6,9,7,10]);
  assert.deepEqual(Array.from(ctx.atributosForja(race,cls,2)),[7,5,6,15,7,10]);
  assert.deepEqual(Array.from(ctx.atributosForja(race,cls,3)),[7,5,6,15,7,10]);
});
test('hub markup uses non-submitting buttons, unique IDs and consistent version', () => {
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  for(const id of ['s-cont','s-solo','s-multi','s-criar','s-load','s-options','s-guide','s-install','s-news','hub-news-close','setup-step','setup-warning']){
    assert.equal(ids.filter(x=>x===id).length,1,id);
    if(id.startsWith('s-')||id==='hub-news-close') assert.match(html,new RegExp('<button type="button" id="'+id+'"'));
  }
  assert.equal(html.match(/const VERSAO = '([^']+)'/)[1],JSON.parse(read('version.json')).v);
});
test('hub e seleção ignoram rotação manual; partida mantém a preferência', () => {
  const fn=ui.slice(ui.indexOf('function screenShape()'),ui.indexOf("$('spin').onclick"));
  const dialog={open:true}, app={style:{}}, spin={setAttribute(){}};
  const c={girar:true,turned:true,innerHeight:844,innerWidth:390,document:{activeElement:null,documentElement:{classList:{toggle(){}}}},matchMedia:()=>({matches:true}),$:id=>({dlg:dialog,app,spin})[id]};
  vm.runInNewContext(fn,c); c.screenShape(); assert.equal(c.turned,false); assert.equal(app.style.transform,''); assert.equal(c.VW,390); assert.equal(c.VH,844);
  dialog.open=false; c.screenShape(); assert.equal(c.turned,true); assert.equal(c.VW,844); assert.match(app.style.transform,/rotate\(90deg\)/);
  c.innerWidth=844;c.innerHeight=390;c.screenShape();assert.equal(c.turned,false);
  assert.match(ui,/hidden = !comecou; resize\(\);/);
  assert.match(ui,/classList.remove\('semjogo'\); resize\(\);/);
  assert.match(read('style.css'),/#dlg\.capa\{[^}]*width:100%;max-width:100%;height:100%;max-height:100%/);
});
