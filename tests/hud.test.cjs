const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const options = read('options.js'), mover = read('hudmove.js'), css = read('style.css'), ui = read('ui.js');
function context() {
  const cls = new Set(), style = { textContent: '' }, vars = {};
  const ctx = vm.createContext({
    innerWidth: 390, innerHeight: 844, OPT: { botoes: 90, ctl: { h: { 'a-agir': true }, z: { 'a-agir': 110 }, o: {}, lado: true } },
    document: {
      documentElement: { classList: { contains: k => cls.has(k), toggle: (k, v) => v ? cls.add(k) : cls.delete(k) }, style: { setProperty: (k, v) => vars[k] = v } },
      getElementById: id => id === 'ctl-css' ? style : null
    }
  });
  vm.runInContext(options.slice(options.indexOf('function orientacaoControles'), options.indexOf('function bindControles')), ctx);
  return {ctx, cls, style, vars};
}
test('perfis de HUD migram ajustes antigos sem compartilhar objetos ou alterar o save', () => {
  const {ctx, cls, vars} = context();
  const p = ctx.perfilControles();
  assert.equal(p.botoes, 90);
  assert.equal(p.z['a-agir'], 110);
  p.botoes = 120; p.h['a-agir'] = false;
  ctx.aplicaControles(); assert.equal(vars['--bz'], 1.2);
  ctx.innerWidth = 844; ctx.innerHeight = 390;
  const l = ctx.perfilControles();
  assert.notEqual(p, l); assert.equal(l.botoes, 90); assert.equal(l.h['a-agir'], true);
  l.lado = false; l.z['a-agir'] = 70;
  ctx.aplicaControles(); assert.equal(vars['--bz'], .9);
  ctx.innerWidth = 390; ctx.innerHeight = 844;
  assert.equal(ctx.perfilControles(), p); assert.equal(p.z['a-agir'], 110); assert.equal(p.lado, true);
  cls.add('girado'); assert.equal(ctx.perfilControles(), l);
  assert.equal(ctx.OPT.ctl.h['a-agir'], true); assert.equal(ctx.OPT.botoes, 90);
});
test('chat editável e botões ocultos reaparecem somente durante a edição', () => {
  const {ctx, style} = context();
  ctx.perfilControles().h.chatbtn = true;
  ctx.aplicaControles();
  assert.match(style.textContent, /body:not\(\.movendo\) #chatbtn\{display:none!important\}/);
  assert.match(mover, /const SEL = .*#chatbtn/);
  assert.match(mover, /drag\.key === key\(\)/);
  assert.match(css, /body\.movendo #chatbtn\[hidden\] \{display:block!important\}/);
  assert.match(css, /#chatbtn \{top:8px;bottom:auto/);
});
test('menu rola com toque e não repete o nome da sala; fechamento fica alcançável', () => {
  assert.match(css, /#cfgpanel\.box \{[^}]*overflow-y:auto;[^}]*touch-action:pan-y/);
  assert.match(css, /#cfgpanel #cfgx \{position:sticky;top:0/);
  assert.match(ui, /online\.textContent = net\.host \? 'Mostrar código da sala'/);
  assert.doesNotMatch(mover, /p\.setPointerCapture/);
});
test('árvore diferencia habilidades aprendidas, bloqueadas e disponíveis', () => {
  for (const label of ['Aprendida', 'Bloqueada', 'Disponível']) assert.ok(ui.includes(label));
  assert.match(css, /#wares \.tree \.node\.has/);
  assert.match(css, /#wares \.tree \.node\.lock/);
});
test('modo básico é independente por orientação e não destrói ajustes individuais', () => {
  const {ctx, cls} = context(), p = ctx.perfilControles();
  p.modo = 'basico'; ctx.aplicaControles(); assert.ok(cls.has('hud-basico'));
  ctx.innerWidth = 844; ctx.innerHeight = 390; assert.equal(ctx.perfilControles().modo, 'completo');
  ctx.aplicaControles(); assert.ok(!cls.has('hud-basico'));
  ctx.innerWidth = 390; ctx.innerHeight = 844;
  assert.equal(ctx.perfilControles().modo, 'basico'); assert.equal(p.z['a-agir'], 110);
  assert.match(css, /not\(\.hud-expanded\) #acts > \.act:not\(#tool-a-agir\):not\(#tool-a-heroica\):not\(#tool-a-especial\)/);
});
test('grupo tem lista vertical limitada, estado recolhível e nomes com reticências', () => {
  assert.match(ui, /document\.createElement\('details'\); panel\.open = perfilControles\(\)\.modo !== 'basico'/);
  assert.match(ui, /if \(list\.dataset\.sig === sig\) return/);
  assert.match(css, /\.team-list \{display:flex;flex-direction:column;[^}]*max-height:66px;overflow-y:auto/);
  assert.match(css, /\.team-name \{overflow:hidden;white-space:nowrap;text-overflow:ellipsis/);
});
test('setas de grupo só marcam aliados fora da tela, agrupando direções próximas', () => {
  const render = read('render.js'), net = read('net.js');
  const ctx = vm.createContext({});
  vm.runInContext(render.slice(render.indexOf('function posSetasGrupo('),render.indexOf('function drawSetasGrupo(')),ctx);
  const a = ctx.posSetasGrupo([[10,10],[300,50],[310,51],[-100,50],[50,300]],{s:1,ox:0,oy:0},100,100,1,1,y=>y<200);
  assert.equal(a.length,2);
  assert.ok(a[0][0]>50 && a[1][0]<50);
  assert.match(net, /w\.pl \? \[w\.id, Math\.round\(w\.x \* 16\) \/ 16/);
});
