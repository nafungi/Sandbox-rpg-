// Facções: cada povo é uma. A reputação é a confiança que já existe (G.rep, mundo.js).
// Procurado (-50): loja e missões fechadas. Respeitado (20): missões daquele povo. Herói (60): item exclusivo na loja dele.
const FAC_ODIO = -50, FAC_MISSAO = 20, FAC_ITEM = 60;
const repP = (p, r) => { const q = p && (p.rep || G.rep && G.rep[p.id]); return q && q[r] ? q[r].c : 0; };
const recusa = (p, r) => r >= 0 && r < 4 && repP(p, r) <= FAC_ODIO && (tell(p, `Os ${RACES[r].n} não querem saber de você`), true);
for (const [fac, n, ico, slot, mod, col] of [[0, 'Selo do Reino', 'ring', 'r', [2, 4, 3, 0, 0, 5], '#f4d35e'], [1, 'Folha de Prata', 'amulet', 'n', [0, 2, 1, 5, 5, 2], '#9fe8b0'],
  [2, 'Anel da Forja', 'band', 'r', [4, 4, 6, 0, 0, 0], '#e08a3c'], [3, 'Presa do Chefe', 'fang', 'n', [6, 5, 3, 0, 0, 0], '#c94f4f']]) JEWELRY.push({ n, ico, slot, mod, col, price: 600, fac });
