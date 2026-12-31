// Tarot com o mago da Vila Central (Reino Central). Carrega depois de magos.js. Arcanos maiores, desenhos próprios.
const TAROT_PRECO = 10;
// [nome, número, sentido direito, sentido invertido, desenho 11x11]
const TAROT = [
  ['O Louco', '0', 'Novos começos, liberdade e coragem para arriscar', 'Imprudência, descuido, um passo sem olhar', ['......yy...', '.....yyyy..', '..w...yy...', '.www.......', '..w..rr....', '.n..rrrr...', '.nnn.rr....', '....rrrr...', '....b..b...', 'vvvvb..b...', 'vvvvvv.....']],
  ['O Mago', 'I', 'Vontade, habilidade e poder de realizar', 'Truques, talento desperdiçado, engano', ['.....y.....', '....www....', '...w.w.w...', '....yyy....', '....www....', '..rrrrrrr..', '...rrwrr...', '..y.rwr.b..', '.nnnnnnnnn.', '.n.......n.', '.n.......n.']],
  ['A Sacerdotisa', 'II', 'Intuição, segredos e sabedoria interior', 'Segredos que pesam, ignorar a própria intuição', ['.w.......w.', '.ww.yyy.ww.', '.ww.www.ww.', '....bbb....', '.g.bbbbb.g.', '.g.bwwwb.g.', '.g.bbbbb.g.', '.g.bbbbb.g.', '.g.bbbbb.g.', '.g..yyy..g.', 'ggg.....ggg']],
  ['A Imperatriz', 'III', 'Fartura, cuidado e criação', 'Sufoco, dependência, criação travada', ['...y.y.y...', '...yyyyy...', '....www....', '....www....', '..vvvvvvv..', '.vvvrvrvvv.', '.vvvrrrvvv.', 'y.vvvrvvv.y', 'yy.vvvvv.yy', 'y.vvvvvvv.y', 'yvvvvvvvvvy']],
  ['O Imperador', 'IV', 'Ordem, autoridade e proteção', 'Tirania, teimosia, falta de controle', ['...y.y.y...', '...yyryy...', '.g..www..g.', '.gg.www.gg.', '.g.wwwww.g.', '.grrrwrrrg.', '.grrrrrrrg.', '.g.rrrrr.g.', '.gggggggg..', '.g.rr.rr.g.', 'ggg.....ggg']],
  ['O Hierofante', 'V', 'Tradição, ensino e bons conselhos', 'Rebeldia, regras vazias, maus conselhos', ['....yyy....', '...yyyyy...', '....www....', '..y.www.y..', '.yyyrrryyy.', '..y.rrr.y..', '..n.ryr.y..', '..n.rrr....', '..nrrrrr...', '...yy.yy...', '..y.y.y.y..']],
  ['Os Enamorados', 'VI', 'Amor, união e uma escolha do coração', 'Desencontro, dúvida, escolha mal feita', ['....yyy....', '...yyyyy...', '....yyy....', '..rr...rr..', '.rrrr.rrrr.', '.rrrrrrrrr.', '..rrrrrrr..', '...rrrrr...', '.ww.rrr.ww.', '.bb..r..rr.', '.bb.....rr.']],
  ['O Carro', 'VII', 'Vitória, avanço e determinação', 'Perda de rumo, pressa, obstáculos', ['.....y.....', '....www....', '.bbbbbbbbb.', '.b..ggg..b.', '...ggggg...', '.yyyyyyyyy.', '.yyyrrryyy.', '.yyyyyyyyy.', 'kkk.....kkk', 'kgk.....kgk', 'kkk.....kkk']],
  ['A Força', 'VIII', 'Coragem serena, paciência e domínio de si', 'Insegurança, raiva solta, fraqueza', ['..ww...ww..', '.w..w.w..w.', '..ww...ww..', '...nnnnn...', '..nnyyynn..', '.nnykykynn.', '.nnyyyyynn.', '.nnyyryynn.', '..nnyyynn..', '...nnnnn...', '....nnn....']],
  ['O Eremita', 'IX', 'Busca interior, prudência e um guia', 'Isolamento, solidão, recusar ajuda', ['....ggg....', '...ggggg...', '..ggwwwgg..', '..gg.w.ggn.', 'kkk.ggg..n.', 'kyk.gggggn.', 'kkkggggggn.', '...gggggg n', '..ggggggg.n', '..ggggggg.n', '.gggggggggn']],
  ['A Roda da Fortuna', 'X', 'Sorte, ciclos e uma virada a favor', 'Azar passageiro, resistir à mudança', ['...yyyyy...', '..y..y..y..', '.yy..y..yy.', 'y..y.y.y..y', 'y...yyy...y', 'yyyyyryyyyy', 'y...yyy...y', 'y..y.y.y..y', '.yy..y..yy.', '..y..y..y..', '...yyyyy...']],
  ['A Justiça', 'XI', 'Equilíbrio, verdade e decisão justa', 'Injustiça, mentira, falta de equilíbrio', ['.....y.....', '....yyy....', '.yyyyyyyyy.', '.y...y...y.', 'y.y..y..y.y', 'y.y..y..y.y', 'yyy..y..yyy', '.....y.....', '.....y.....', '...yyyyy...', '..yyyyyyy..']],
  ['O Enforcado', 'XII', 'Pausa, entrega e um novo ponto de vista', 'Demora, sacrifício inútil, teimosia', ['nnnnnnnnnnn', 'n....w....n', 'n....bb...n', 'n...bbb...n', 'n....b....n', 'n...rrr...n', 'n..rrrrr..n', 'n...rrr...n', 'n...ywy...n', 'n..y.w.y..n', 'n...yyy...n']],
  ['A Morte', 'XIII', 'Fim de um ciclo e transformação', 'Apego ao passado, mudança adiada', ['...wwwww.gg', '..wwwwwwwg.', '..wkkwkkwn.', '..wkkwkkwn.', '..wwwkwwwn.', '...wwwwwn..', '...wkwkwn..', '....www.n..', '.......n...', '.vv...vnv..', 'vvvvvvvvvvv']],
  ['A Temperança', 'XIV', 'Calma, moderação e cura', 'Excessos, impaciência, desarmonia', ['....yyy....', '...ywwwy...', '.ww.www.ww.', 'wwwwrrrwwww', 'yy.wrrrw...', 'yy..rrr....', '..b.rrr....', '...b.r..yy.', '....bbbbyy.', '....rrr....', 'bbbbbbbbbbb']],
  ['O Diabo', 'XV', 'Tentação, apego e amarras', 'Libertação, quebrar um vício', ['r.........r', 'rr.......rr', '.rr.rrr.rr.', '..rrrrrrr..', '..ryrrryr..', '..rrrrrrr..', '...rwwwr...', 'kk..rrr..kk', 'k.k.....k.k', 'k..kkkkk..k', 'kk.......kk']],
  ['A Torre', 'XVI', 'Queda súbita, ruptura e revelação', 'Desastre evitado, medo de mudar', ['yy...y.....', '.yy.yyy....', '..yyggggg..', '...y.ggg...', '...ggygg.r.', '.r.gggyg...', '...gkggg...', '...ggggg.r.', '.w.ggkgg...', '...ggkgg.w.', '.ggggggggg.']],
  ['A Estrela', 'XVII', 'Esperança, inspiração e cura', 'Desânimo, fé abalada', ['.....y.....', '.....y.....', '...y.y.y...', '....yyy....', '.yyyywyyyy.', '....yyy....', '...y.y.y...', '.w...y...w.', '.....y.....', 'bbbbb.bbbbb', '.bbbbbbbbb.']],
  ['A Lua', 'XVIII', 'Sonhos, mistério e caminhos incertos', 'Confusão que se dissipa, medo vencido', ['...yyyy....', '..yyy......', '.yyy.......', '.yyk.......', '.yyy.......', '..yyy......', '...yyyy....', '.g.......g.', '.gg.....gg.', '.ggg.b.ggg.', 'bbbbbbbbbbb']],
  ['O Sol', 'XIX', 'Alegria, sucesso e clareza', 'Alegria adiada, excesso de confiança', ['y....y....y', '.y...y...y.', '..y.yyy.y..', '...yyyyy...', '..yykykyy..', 'yyyyyyyyyyy', '..yyrrryy..', '...yyyyy...', '..y.yyy.y..', '.y...y...y.', 'y....y....y']],
  ['O Julgamento', 'XX', 'Chamado, renascimento e acerto de contas', 'Culpa, hesitar diante do chamado', ['.ww.....ww.', 'wwww.r.wwww', '.wwwrrrwww.', '.....y.....', '....yyy....', '...yyyyy...', '...........', '.w...w...w.', 'www.www.www', '.w...w...w.', 'ggggggggggg']],
  ['O Mundo', 'XXI', 'Conquista, plenitude e viagem concluída', 'Algo inacabado, atraso no fim', ['...vvvvv...', '..v.....v..', '.v..www..v.', 'v...www...v', 'v..bbbbb..v', 'v.b.bbb.b.v', 'v...bbb...v', 'v...w.w...v', '.v..w.w..v.', '..v.....v..', '...vvvvv...']]
];
const CASAS_TAROT = ['Passado', 'Presente', 'Futuro'];
// o mago precisa estar (ou a torre ser) no Reino Central
function magoCentral(u) {
  const v = G.central && vils.get(G.central.v); if (!u || !v) return false;
  const q = roomOf(u); if (q) return q.k === 'torre' && (q.v && q.v.id !== undefined ? q.v.id : q.v) === v.id;
  return mageNear(u) && dist(u.x, u.y, v.x, v.y) < RAIO_CENTRAL + 3;
}
function lerTarot(p, u) {
  if (!magoCentral(u)) return tell(p, 'Só o mago do Reino Central lê as cartas');
  if (p.gold < TAROT_PRECO) return tell(p, `Faltam ${Math.ceil(TAROT_PRECO - p.gold)} de ouro`);
  p.gold -= TAROT_PRECO; const monte = TAROT.map((_, i) => i);
  p.tarot = { n: (p.tarot ? p.tarot.n : 0) + 1, c: CASAS_TAROT.map(() => [monte.splice((rnd() * monte.length) | 0, 1)[0], rnd() < .3 ? 1 : 0]) };
}
function cartaTarot(k) {
  const g = TAROT[k][4], fundo = Array.from({ length: 17 }, (_, y) => Array.from({ length: 15 }, (_, x) => {
    if (x === 0 || y === 0 || x === 14 || y === 16) return 'y';
    const c = (g[y - 3] || '')[x - 2]; return c && c !== '.' && c !== ' ' ? c : 'P';
  }).join(''));
  const c = spr(fundo, { ...PIX_COR, P: '#2c2145' }); c.style.cssText = 'width:60px;height:68px;image-rendering:pixelated;justify-self:center'; return c;
}
// seção do painel do mago
function tarotPane(p, u) {
  if (!magoCentral(u)) return [];
  const b = el('button', 'wide', pixIcon('cartas'), ` ${TAROT_PRECO}`); b.type = 'button'; b.id = 'tarot'; b.title = `${p.tarot ? 'Nova leitura' : 'Ler as cartas'} (${TAROT_PRECO} de ouro)`; b.setAttribute('aria-label', b.title); b.disabled = p.gold < TAROT_PRECO; b.onclick = () => { cmd('tarot'); bagKey = ''; };
  const cartas = (p.tarot ? p.tarot.c : []).map(([k, inv], i) => {
    const T_ = TAROT[k], arte = cartaTarot(k); if (inv) arte.style.transform = 'rotate(180deg)';
    const d = el('div', 'ivbox', el('b', '', `${CASAS_TAROT[i]}: ${T_[1]} ${T_[0]}${inv ? ' (invertida)' : ''}`), arte, el('small', '', T_[inv ? 3 : 2] + '.')); d.style.textAlign = 'center'; return d;
  });
  return [head('Tarot do mago'), ...cartas, b];
}
