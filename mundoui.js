// Tela do mundo vivo: menu do NPC, painel da cidade, casa e seta de volta para quem deu a missão.
(() => {
  const bt = (t, fn, off) => { const b = el('button', '', t); b.type = 'button'; b.disabled = !!off; b.onclick = fn; return b; };
  const caixa = el('div', 'mundo'); $('card').append(caixa); let chave = '';
  function tick() {
    if ($('card').hidden || !sel) { chave = ''; return; }
    const u = mode === 'aventura' && meUnit(), w = sel.u, v = !w && sel.v, pid = u && u.pl, itens = [];
    if (u && w && w.k < 4 && !w.pl) {
      const m = memDe(w, pid), r = repDe(pid, w.k), cmdN = a => () => { cmd('npc', w.id * 10 + a); chave = ''; };
      itens.push(note(`${RACES[w.k].n}: ${nomeRep(r.c)} (confiança ${Math.round(r.c)}, medo ${Math.round(r.f)})`));
      if (m) itens.push(note(`Com você: confiança ${Math.round(m.c)}${m.f ? `, medo ${Math.round(m.f)}` : ''}`));
      itens.push(bt('Presentear', cmdN(3)), bt(`Trocar (${MATS[trocaDe(w)[0]()][0]})`, cmdN(6)), bt('Chamar p/ grupo', cmdN(4)), bt('Recrutar', cmdN(7)));
      const tr = a => () => { cmd('tropa', w.id * 10 + a); chave = ''; }, exer = tropaDe(pid).length;
      if (ehReal(w)) itens.push(bt('Pedir tropas', tr(2)), bt(`Convocar o rei (domínio ${dominio(pid, u, w.k)}%)`, tr(3), dominio(pid, u, w.k) < DOMINIO_REI));
      else itens.push(bt('Alistar no exército (30)', tr(1), w.ex === pid));
      if (exer) itens.push(note(`Seu exército: ${exer}`), bt('Dispensar exército', tr(4)));
      if (u.mate !== w.id) { itens.push(bt('Casar', cmdN(5), !podeCasar(m))); if (!podeCasar(m)) itens.push(note(faltaCasar(m))); }
    } else if (u && v && administra(pid, u, v)) {
      const c = a => () => { cmd('cidade', v.id * 10 + a); chave = ''; }, g = units.filter(q => q.v === v.id && q.job === 'soldado').length;
      itens.push(note(`Sua cidade. Impostos ${IMPOSTOS[v.taxa ?? 1]}, muralhas ${v.muro || 0}/3, guardas ${g}, felicidade ${Math.round(v.hum ?? 60)}, cofre ${Math.floor(v.cofre || 0)}`));
      itens.push(bt('Mudar impostos', c(1)), bt('Muralha', c(2)), bt('Contratar guarda', c(3)), bt('Estradas', c(4)), bt('Comprar comida', c(5)), bt('Recolher cofre', c(6)), bt('Chamar tropa', c(7)));
    }
    const k = (w ? 'u' + w.id : v ? 'v' + v.id : '') + itens.map(e => e.textContent + e.disabled).join();
    if (k !== chave) { chave = k; caixa.replaceChildren(...itens); }
  }
  setInterval(tick, 300);
  // casa própria: só Opções e Sair; Opções mostra as outras ações
  let casaOpc = false;
  setInterval(() => {
    const u = mode === 'aventura' && meUnit(), box = $('roomacts'); if (!u || $('inside').hidden) return;
    const r = roomOf(u); if (!r || r.k !== 'casa' || !u.pl) { casaOpc = false; return; }
    if (!box.querySelector('#casaopc')) {
      const o = bt('Opções', () => { casaOpc = !casaOpc; }); o.id = 'casaopc'; o.className = 'casab'; box.insertBefore(o, box.lastChild);
      for (const [t, a] of [['Guardar no baú', 1], ['Pegar do baú', 2], ['Oficina', 3], ['Horta', 4], ['Convidar morador', 5], ['Mover móvel', 6], ['Arrumar como antes', 7]]) { const b = bt(t, () => cmd('casa', a)); b.className = 'casab'; b.id = 'casa' + a; box.insertBefore(b, box.lastChild); }
    }
    const mv = box.querySelector('#casa6'); if (mv) mv.textContent = r.held != null ? 'Soltar móvel' : 'Mover móvel';
    for (const b of box.querySelectorAll('.casab')) b.hidden = b.id !== 'casaopc' && !casaOpc;
  }, 300);
})();
// seta em volta do herói apontando para quem vai pagar uma missão cumprida
function setaMissao() {
  const u = mode === 'aventura' && meUnit(); if (!u || u.y >= SH) return;
  const alvos = NPCS.filter(n => { const s = npcEstado(n.id), q = npcMissao(n.id, s); return s.on && q && s.c >= q[1]; }).map(n => npcAlvo(n.id)).filter(i => i >= 0).map(i => [X(i) + .5, Y(i) + .5]);
  if (!alvos.length) return;
  const [x, y] = alvos.sort((a, b) => Math.hypot(a[0] - u.x, a[1] - u.y) - Math.hypot(b[0] - u.x, b[1] - u.y))[0]; if (Math.hypot(x - u.x, y - u.y) < 3) return;
  cx.save(); cx.translate(u.x * T, u.y * T - 6); cx.rotate(Math.atan2(y - u.y, x - u.x)); cx.translate(16 + ((frame >> 3) & 1), 0);
  cx.fillStyle = OUT; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-2, -6); cx.lineTo(-2, 6); cx.fill(); cx.fillStyle = '#ffd23f'; cx.beginPath(); cx.moveTo(6, 0); cx.lineTo(-1, -4); cx.lineTo(-1, 4); cx.fill(); cx.restore();
}
