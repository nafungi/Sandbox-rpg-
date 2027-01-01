const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
const code = fs.readFileSync(path.join(root,'options.js'),'utf8');
test('banco de amostras compacto, carrega sob demanda e possui fallback', () => {
  const music = fs.statSync(path.join(root,'audio/aventura.mp3')).size, effects = fs.statSync(path.join(root,'audio/efeitos.mp3')).size;
  assert.ok(music + effects < 400000);
  assert.match(code,/if \(b\.buffer \|\| b\.loading \|\| b\.failed/);
  assert.match(code,/if \(!b\) \{ carregarBanco\('efeitos'\); return false; \}/);
  assert.match(code,/if \(amostra\) return;/);
  assert.match(code,/if \(!OPT\.musica\) pararTrilha\(\)/);
});
test('moedas, gastos, fabricação e poções usam eventos observados do jogador', () => {
  assert.match(code,/now\.gold > heard\.gold.*'coin'/);
  assert.match(code,/now\.gold < heard\.gold.*'purchase'/);
  assert.match(code,/Fabricado\|Forjado\|Arma encantada/);
  assert.match(code,/now\.pots < heard\.pots/);
});
