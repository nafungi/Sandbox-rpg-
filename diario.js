// Diário de objetivos: um próximo passo curto por vez, prêmio pequeno a cada um e um lendário no fim.
// [tipo, quantos, texto, ouro, poções]
const DIARIO = [
  ['monstro', 3, 'Derrote 3 monstros', 30, 1], ['comida', 10, 'Junte 10 de comida', 30, 0], ['minerio', 3, 'Extraia 3 minérios', 45, 0],
  ['presente', 1, 'Dê um presente a um morador', 35, 1], ['magia', 5, 'Use suas habilidades 5 vezes', 40, 1], ['chefe', 1, 'Derrote o chefe de uma masmorra', 90, 2],
  ['venda', 1, 'Venda algo numa loja', 40, 0], ['casa', 1, 'Construa ou melhore uma casa', 60, 1], ['monstro', 15, 'Derrote 15 monstros', 100, 2],
  ['bruxa', 1, 'Derrote Morwenna, a bruxa', 150, 2]
];
const DIARIO_TITULO = { 3: 'Aprendiz', 6: 'Caçador de masmorras', 10: 'Lenda do reino' };
const DIARIO_LENDA = ['Anel de Nenya', 'Anel de Vilya', 'Anel de Narya'];
function diarioAtual(p) {
  const d = p.diario || { i: 0, c: 0 }, n = DIARIO.length, volta = d.i / n | 0, q = DIARIO[d.i % n], m = q[1] > 1 ? q[1] * (volta + 1) : 1;
  return { i: d.i, c: d.c, k: q[0], m, t: q[2].replace(/\d+/, m), gold: q[3] * (volta + 1), pocoes: q[4], lenda: DIARIO_LENDA[volta] || '', faltam: n - d.i % n, titulo: p.titulo || '' };
}
function diarioAdd(p, u, k, n = 1) {
  const a = diarioAtual(p); if (a.k !== k) return;
  const d = p.diario || (p.diario = { i: 0, c: 0 }); d.c += n; if (d.c < a.m) return;
  d.i++; d.c = 0; p.gold += a.gold; let pocoes = 0; while (pocoes < a.pocoes && addItem(p, 'p', 0)) pocoes++;
  gainSolo(u, 20 + u.lvl * 6);
  const t = DIARIO_TITULO[d.i]; if (t) p.titulo = t;
  tell(p, `Objetivo cumprido! +${a.gold} de ouro${pocoes ? ` e ${pocoes} ${pocoes > 1 ? 'poções' : 'poção'}` : ''}${t ? `. Novo título: ${t}` : ''}`);
  if (d.i % DIARIO.length) return;
  const j = JEWELRY.findIndex(x => x.n === a.lenda);
  if (j >= 0 && addItem(p, 'j', j)) tell(p, `Prêmio lendário: ${a.lenda}!`); else { p.gold += 1000; tell(p, 'Grande prêmio: +1000 de ouro!'); }
}
