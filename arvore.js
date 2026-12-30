// Árvore de habilidades: 15 por classe (5 fileiras x 3 ramos). O herói nasce com uma habilidade,
// aprende outras com pontos (1 por nível) e equipa até 4 de todas as que tem.
const TREE_COST = [1, 2, 3, 4, 6], TREE_LVL = [3, 6, 11, 17, 25], TREE_POW = [1, 1.35, 1.75, 2.25, 2.9], TREE_TIER = [1, 1, 2, 3, 4];
// nível da habilidade aprendida (1 a 3): dano/cura, duração (gelo, veneno, buffs, invocações), vida e quantidade das invocações
const LVMAX = 7, LVF = [1, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8], LVD = [1, 1.5, 2, 2.5, 3, 3.5, 4], LVH = [1, 1.4, 1.8, 2.2, 2.6, 3, 3.4];
const skLv = (u, id) => (u.srk && u.srk[id]) || 1;
// [nome, efeito, elemento] — cada linha da lista é uma fileira (ramo 1, ramo 2, ramo 3)
const TREE_RAW = {
  guerreiro: 'Corte pesado:golpe|Pisão:area|Couraça:escudo|Golpe flamejante:golpe:fogo|Redemoinho de aço:area|Sangue quente:furia|Arremesso de machado:tiro|Onda de choque:area:gelo|Fôlego de batalha:cura|Fenda da terra:area:fogo|Carga brutal:salto|Muralha viva:escudo|Lâmina do trovão:cadeia:raio|Cataclismo:meteoro:fogo|Último bastião:furia',
  arqueiro: 'Flecha dupla:salva|Passo leve:veloz|Flecha perfurante:tiro|Flecha de fogo:tiro:fogo|Flecha de gelo:tiro:gelo|Flecha venenosa:tiro:veneno|Leque de flechas:salva|Camuflagem:sumir|Falcão caçador:invocar:lobo|Rajada:salva|Flecha elétrica:cadeia:raio|Olho de águia:furia|Tempestade de flechas:area|Tiro do dragão:meteoro:fogo|Flecha da aurora:cadeia:luz',
  mago: 'Faísca:tiro:raio|Estilhaço de gelo:tiro:gelo|Escudo de mana:escudo|Lança de fogo:tiro:fogo|Prisão de gelo:area:gelo|Relâmpago:cadeia:raio|Anel de chamas:area:fogo|Passo arcano:salto|Orbes arcanos:salva:sombra|Tornado:tornado|Geada eterna:area:gelo|Arco voltaico:cadeia:raio|Chuva de fogo:meteoro:fogo|Buraco do vazio:area:sombra|Juízo dos céus:meteoro:raio',
  clerigo: 'Luz curativa:cura|Martelo sagrado:golpe:luz|Aura protetora:escudo|Raio de luz:tiro:luz|Água benta:area:luz|Pressa divina:veloz|Prece do grupo:cura|Correntes de luz:cadeia:luz|Fervor:furia|Círculo sagrado:area:luz|Guardião:invocar:golem|Santuário:escudo|Aurora:cura|Lança celeste:meteoro:luz|Ira dos anjos:meteoro:luz',
  necromante: 'Toque frio:golpe:sangue|Dardo sombrio:tiro:sombra|Manto de ossos:escudo|Esqueleto servo:invocar:esqueleto|Nuvem pútrida:area:veneno|Sifão:tiro:sangue|Lâminas de ossos:salva:sombra|Forma espectral:sumir|Espectros:invocar:fantasma|Corrente de almas:cadeia:sangue|Peste:area:veneno|Pacto de sangue:furia|Legião de ossos:invocar:legiao|Ceifa:area:sangue|Fim dos vivos:meteoro:sombra',
  invocador: 'Morcego espiritual:tiro:sombra|Matilha:invocar:lobo|Casca de pedra:escudo|Aranhas:invocar:aranha|Chicote místico:cadeia:sombra|Seiva vital:cura|Gosmas fiéis:invocar:gosma|Grito da fera:furia|Fantasmas guardiões:invocar:fantasma|Ogro amigo:invocar:ogro|Espinhos:area:veneno|Vento dos espíritos:veloz|Dois golens:invocar:golens|Demônio servo:invocar:demonio|Dragão ancestral:invocar:dragao',
  assassino: 'Punhalada:golpe|Faca de arremesso:tiro|Passo sombrio:salto|Lâmina envenenada:golpe:veneno|Fumaça:sumir|Leque de facas:salva|Golpe sangrento:golpe:sangue|Reflexos:veloz|Armadilha de gelo:area:gelo|Dança das lâminas:area|Marca da morte:tiro:sombra|Fúria silenciosa:furia|Mil cortes:cadeia:sombra|Eclipse:area:sombra|Golpe fatal:golpe:sombra'
};
const EL = { '': ['', '#e8ecf5'], fogo: ['de fogo', '#ff7a1f'], gelo: ['de gelo, que congela', '#7fd4ff'], veneno: ['venenoso', '#7fd04a'], sangue: ['que rouba vida', '#e0324a'], raio: ['elétrico', '#ffe14a'], sombra: ['sombrio', '#b07bff'], luz: ['de luz', '#fff0b0'] };
const PETS = { lobo: [K.BLACKWOLF, 2], esqueleto: [K.SKEL, 2], fantasma: [K.GHOST, 2], golem: [K.GOLEM, 1], golens: [K.GOLEM, 2], legiao: [K.SKEL, 6], aranha: [K.SPIDER, 3], gosma: [K.SLIME, 3], ogro: [K.OGRE, 1], demonio: [K.DEMON, 1], dragao: [K.DRAGON, 1] };
// efeito: [ícone, recarga, descrição, animação]
const KIND = {
  golpe: ['fist', 5, 'Golpe forte no inimigo mais próximo', 'golpe'], tiro: ['arrow', 6, 'Ataca um inimigo à distância', 'flecha'], area: ['star', 12, 'Acerta todos ao redor', 'tremor'], cadeia: ['bolt', 12, 'Salta entre vários inimigos', 'corrente'],
  salva: ['arrows', 9, 'Acerta vários inimigos de uma vez', 'meteoros'], escudo: ['shield', 18, 'Escudo para você e os aliados', 'e0'], cura: ['cross', 18, 'Cura você e os aliados', 'bencao'], veloz: ['boot', 16, 'Corre muito mais rápido', 'corrida'], furia: ['shout', 25, 'Bate mais forte por um tempo', 'imortal'],
  sumir: ['eye', 20, 'Fica invisível por um tempo', 'assassino1'], salto: ['dash', 10, 'Salta até o inimigo e golpeia', 'assassino0'], invocar: ['wolf', 35, 'Chama criaturas para lutar por você', 'invocador0'], tornado: ['spin', 18, 'Um tornado persegue os inimigos', 'furacao'], meteoro: ['meteor', 35, 'Atinge todos os inimigos à vista', 'mago2']
};
const TREE = {};
for (const [cls, raw] of Object.entries(TREE_RAW)) TREE[cls] = raw.split('|').map((s, n) => {
  const [name, kind, arg = ''] = s.split(':'), row = n / 3 | 0, id = `${cls}:${n}`, [icon, cd, desc, anim] = KIND[kind], pet = kind === 'invocar' ? PETS[arg] : null, el = pet ? '' : arg;
  const text = desc + (el ? ` (${EL[el][0]})` : '');
  SKILLS[id] = [name, TREE_TIER[row], cd + row * 3, text];
  if (typeof SKILL_ICON !== 'undefined') SKILL_ICON[id] = [el === 'fogo' && kind !== 'meteoro' ? 'fire' : el === 'gelo' ? 'snow' : el === 'veneno' ? 'cloud' : el === 'sangue' ? 'drop' : icon, el ? EL[el][1] : ['#e8ecf5', '#ffd23f', '#ff8a2b', '#b07bff', '#ff4a5e'][row]];
  SPELL[id] = (u, o, t) => SPELL[el === 'fogo' && kind === 'tiro' ? 'fogo' : el === 'gelo' && kind === 'tiro' ? 'gelo' : el === 'sangue' && kind === 'tiro' ? 'dreno' : anim](u, o, t);
  return { id, name, kind, el, pet, row, col: n % 3 };
});
const treeNode = id => { const [c, n] = id.split(':'); return TREE[c] && TREE[c][n]; };
const knownOf = u => u.known || (u.known = [...(u.skills || [])]);
const treePoints = u => (u.lvl || 1) - 1 - knownOf(u).filter(id => id.startsWith(u.cls + ':')).reduce((s, id) => { const L = skLv(u, id); return s + TREE_COST[treeNode(id).row] + L * (L - 1) / 2; }, 0);
// por que o nó não pode ser aprendido ('' = pode)
function treeBlock(u, n) {
  const N_ = TREE[u.cls][n]; if (!N_) return 'x';
  if (knownOf(u).includes(N_.id)) return 'Você já sabe';
  if (u.lvl < TREE_LVL[N_.row]) return `Pede nível ${TREE_LVL[N_.row]}`;
  if (N_.row && !u.known.includes(TREE[u.cls][n - 3].id)) return `Aprenda antes: ${TREE[u.cls][n - 3].name}`;
  return treePoints(u) >= TREE_COST[N_.row] ? '' : `Custa ${TREE_COST[N_.row]} pontos. Suba de nível`;
}
function learnNode(p, u, n) {
  if (!u.cls || !TREE[u.cls][n]) return; const no = treeBlock(u, n); if (no) return tell(p, no);
  const id = TREE[u.cls][n].id; u.known.push(id); u.skills = u.skills || []; if (u.skills.length < 4) u.skills.push(id);
  puff(u.x, u.y - .6, '#8df0d0', 12, 1); tell(p, `Você aprendeu: ${SKILLS[id][0]}`);
}
// sobe o nível de uma habilidade já aprendida (até 7): subir do nível L para L+1 custa L pontos
function upNode(p, u, n) {
  const N_ = u.cls && TREE[u.cls][n]; if (!N_) return; const id = N_.id, L = skLv(u, id);
  if (!knownOf(u).includes(id)) return tell(p, 'Aprenda a habilidade antes');
  if (L >= LVMAX) return tell(p, 'Já está no nível máximo');
  if (treePoints(u) < L) return tell(p, `Custa ${L} ponto${L > 1 ? 's' : ''}. Suba de nível`);
  u.srk = u.srk || {}; u.srk[id] = L + 1; puff(u.x, u.y - .6, '#ffe98a', 10, 1); tell(p, `${SKILLS[id][0]} subiu para o nível ${L + 1}`);
}
function wearSkill(p, u, k) {
  const id = knownOf(u)[k]; if (!id) return; u.skills = u.skills || []; const at_ = u.skills.indexOf(id);
  if (at_ >= 0) u.skills.splice(at_, 1); else if (u.skills.length < 4) u.skills.push(id); else return tell(p, 'Só dá para equipar 4. Tire uma antes');
}
// o efeito das habilidades da árvore
function castTree(u, id) {
  const n = treeNode(id), L = skLv(u, id), g = LVD[L - 1], m = TREE_POW[n.row] * LVF[L - 1], power = (5 + stat(u, 3) * .5 + u.lvl * 1.2) * m, atk = atkOf(u) * m, el = n.el;
  const magic = ['mago', 'clerigo', 'necromante', 'invocador'].includes(n.id.split(':')[0]), dmg = magic ? power : (atk + power) / 2;
  const aim = u.pl && PL.get(u.pl) ? PL.get(u.pl).target : 0;
  const foes = r => units.filter(w => w.hp > 0 && hostile(u, w) && dist(u.x, u.y, w.x, w.y) < r).sort((a, b) => (b.id === aim) - (a.id === aim) || dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y));
  const friends = r => units.filter(w => w.hp > 0 && (w === u || u.party && w.party === u.party || w.ally === u.id || w.k < 4 && !isMon(u.k) && !hostile(u, w)) && dist(u.x, u.y, w.x, w.y) < r);
  const tg = [], from = { x: u.x, y: u.y };
  const hit = (w, d) => {
    if (!tg.includes(w)) tg.push(w); conflict(u, w);
    if (el === 'fogo') { if (w.y < SH) ignite(at(w.x, w.y), 15); aplica(w, 'queim', 3 * g, Math.min(dmg * .12, maxHp(w) * .04), u); } else if (el === 'gelo') w.frozen = G.t + (30 + n.row * 10) * g; else if (el === 'veneno') aplica(w, 'ven', 3 * g, Math.min(dmg * .12, maxHp(w) * .04), u); else if (el === 'sangue') u.hp = Math.min(maxHp(u), u.hp + d * .35);
    if (el === 'sangue') aplica(w, 'sang', 3 * g, Math.min(dmg * .1, maxHp(w) * .03), u);
    hurt(w, d); if (w.hp <= 0) kill(u, w);
  };
  const list = (r, d, max = 99) => { const l = foes(r).slice(0, max); l.forEach(w => hit(w, d)); return l.length > 0; };
  let ok = true;
  switch (n.kind) {
    case 'golpe': ok = list(rangeOf(u) + .9, dmg * 2.1, 1); break;
    case 'tiro': ok = list(8, dmg * 1.6, 1); break;
    case 'area': abreVulcao(u.x, u.y, 1.5); ok = list(3.5 + n.row * .6, dmg * 1.3); break;
    case 'cadeia': ok = list(7.5, dmg * 1.3, 3 + n.row); break;
    case 'salva': ok = list(8, dmg, 3 + n.row); break;
    case 'meteoro': abreVulcao(u.x, u.y, 2); ok = list(10, dmg * 1.7); if (ok) { G.shake = 12; for (const w of tg) puff(w.x, w.y - .5, EL[el][1], 14, 2); for (const w of tg.slice(0, 3)) explode(w.x, w.y, 1.2); } break;
    case 'escudo': for (const w of friends(5)) { w.shield = G.t + (40 + n.row * 20) * g; tg.push(w); } break;
    case 'cura': { const n_ = reviver(u, 6, 1), l = friends(6).filter(w => w.hp < maxHp(w) * .93); ok = n_ > 0 || l.length > 0; for (const w of l) { w.hp = Math.min(maxHp(w), w.hp + maxHp(w) * (.25 + n.row * .12) * LVF[L - 1]); w.sick = 0; tg.push(w); } break; }
    case 'veloz': u.haste = G.t + (100 + n.row * 40) * g; break;
    case 'furia': u.rage = G.t + (120 + n.row * 40) * g; u.haste = G.t + 60 * g; break;
    case 'sumir': u.hidden = G.t + (80 + n.row * 20) * g; for (const w of units) if (w.foe === u.id) w.foe = 0; break;
    case 'salto': { const w = foes(7)[0]; if (!w) return false; const x = w.x + (w.x > u.x ? .8 : -.8); if (inside(x, w.y) && walk(at(x, w.y), u.k)) { u.x = x; u.y = w.y; u.path = null; } hit(w, dmg * 2); break; }
    case 'tornado': { const f = foes(8)[0]; if (!f && !u.pl) return false; const [dx, dy] = f ? [f.x - u.x, f.y - u.y] : [u.dir === 2 ? -1 : 1, 0], d = Math.hypot(dx, dy) || 1; haz.push({ k: 't', own: u.id, dmg: power * .45, x: u.x + dx / d * 1.2, y: u.y + dy / d * 1.2, vx: dx / d * .1, vy: dy / d * .1, t: 200 }); break; }
    case 'invocar': { const [k, q] = n.pet; for (const w of units) if (w.ally === u.id && !w.pet && w.k === k) w.hp = 0; summon(u, k, q + (L >= 5 ? 2 : L >= 2 ? 1 : 0),(25 + n.row * 5) * g, LVH[L - 1]); for (const w of units) if (w.ally === u.id && !w.pet && w.k === k && w.hp > 0) tg.push(w); break; }
  }
  if (ok) { u.hit = G.t; if (n.kind !== 'sumir') u.hidden = 0; spellFx(id, u, from, tg); }
  return ok;
}
