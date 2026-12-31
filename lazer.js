// Pesca em rios e lagos e jogo de dados na taverna.
const PEIXES = [['Lambari', 5, '#b8c6d8'], ['Tilápia', 12, '#7fb8a0'], ['Dourado', 40, '#f2c14e']].map(([n, preco, cor]) => ({ i: MATS.push([n, preco]) - 1, n, cor }));
SHAPE.fish = ['..........', '....##....', '#..####...', '##+#####..', '##+###o##.', '#..#####..', '...ooo....', '..........'];
for (const f of PEIXES) MAT_ICON[f.i] = ['fish', f.cor];
CTX_ICON.fish = () => iconOf('fish', '#8fd0ff');

// água (rio, lago ou mar) na casa ao lado, só na superfície
function aguaPerto(u) {
  const x = u.x | 0, y = u.y | 0; if (y >= SH || u.boat) return false;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inside(x + a, y + b) && ter[at(x + a, y + b)] <= TER.SHOAL) return true;
  return false;
}

// ---- regras (rodam no anfitrião) ----
function pescar(p, u, bom) {
  if (!aguaPerto(u) || roomOf(u)) return tell(p, 'Chegue na beira da água');
  if (G.t < (u.pescaT || 0)) return; u.pescaT = G.t + 50;
  const r = rnd() - (bom ? .1 : 0), f = PEIXES[r < .07 ? 2 : r < .38 ? 1 : 0];
  if (!addItem(p, 'm', f.i)) return tell(p, 'Mochila cheia. Venda itens na loja de uma vila');
  gain(u, 2); tell(p, `Você pescou: ${f.n} (vale ${MATS[f.i][1]} de ouro)`);
}
function jogarDados(p, u, aposta) {
  const r = roomOf(u); if (!r || r.k !== 'taverna') return tell(p, 'Só dá para jogar dentro da taverna');
  if (aposta !== 10 && aposta !== 50) return; if (p.gold < aposta) return tell(p, `Faltam ${Math.ceil(aposta - p.gold)} de ouro`);
  const d = () => 1 + (rnd() * 6 | 0), a = d(), b = d(), c = d(), e = d(), eu = a + b, casa = c + e;
  p.gold += eu > casa ? aposta : eu < casa ? -aposta : 0;
  tell(p, `Você ${a}+${b}, casa ${c}+${e}. ${eu > casa ? `Ganhou ${aposta} de ouro!` : eu < casa ? `Perdeu ${aposta} de ouro` : 'Empate, a aposta volta'}`);
}

// ---- tela ----
function podePescar() { const u = mode === 'aventura' && meUnit(); return !!u && ctxIcon(u) === 'fish'; }
let pesca = null;
function fimPesca(msg) { if (!pesca) return; cancelAnimationFrame(pesca.raf); pesca.box.remove(); pesca = null; if (msg) toast(msg); }
function abrirPesca() {
  if (pesca) return puxar();
  const box = el('div', 'box'), txt = el('b', '', 'Esperando o peixe...'), zona = el('i'), marca = el('i'), barra = el('div', '', zona, marca), sair = el('button', '', 'Guardar a vara');
  box.id = 'pesca'; sair.type = 'button'; box.append(txt, barra, sair);
  const larg = .18 + Math.random() * .08, ini = .1 + Math.random() * (.8 - larg), t0 = performance.now(), morde = t0 + 900 + Math.random() * 2000, vel = 900 + Math.random() * 500;
  zona.className = 'zona'; zona.style.left = ini * 100 + '%'; zona.style.width = larg * 100 + '%'; marca.className = 'marca';
  pesca = { box, ini, larg, morde, pos: 0, x: meUnit().x, y: meUnit().y };
  sair.onpointerdown = e => { e.stopPropagation(); fimPesca(); };
  box.onpointerdown = e => { e.preventDefault(); puxar(); };
  const passo = now => {
    const u = meUnit(); if (!u || Math.hypot(u.x - pesca.x, u.y - pesca.y) > .6) return fimPesca('Você saiu do lugar');
    if (now > morde) { if (now > morde + 6000) return fimPesca('O peixe escapou'); txt.textContent = 'Fisgou! Toque na faixa verde'; const s = (now - morde) / vel % 2; pesca.pos = s < 1 ? s : 2 - s; marca.style.left = pesca.pos * 100 + '%'; }
    pesca.raf = requestAnimationFrame(passo);
  };
  $('app').append(box); pesca.raf = requestAnimationFrame(passo);
}
function puxar() {
  if (!pesca) return; if (performance.now() < pesca.morde) return fimPesca('Puxou cedo demais');
  const d = (pesca.pos - pesca.ini) / pesca.larg;
  if (d < 0 || d > 1) return fimPesca('O peixe escapou');
  fimPesca(); cmd('peixe', d > .3 && d < .7 ? 1 : 0);
}
function agir() { if (pesca || podePescar()) { abrirPesca(); return true; } cmd('agir'); return false; }
