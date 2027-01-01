// Controles da tela (Aventura): Configuração > Controles da tela. Arraste os botões; com dois dedos muda o tamanho do selecionado; opacidade, mostrar e lado ficam nesta mesma tela.
(() => {
  const SEL = '#acts .act, #qpot, #cls > div, #skills button, #hudcfg, #hudcam, #mecard, #zoom, #spin, #chatbtn';
  const key = () => 'sandbox-hud-' + orientacaoControles();
  const load = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
  const ctlOf = e => e.id ? e.id.replace(/^tool-/, '') : (e.matches('#cls > div') ? 'cl' : 'sk') + [...e.parentNode.children].indexOf(e);
  const zoomOf = e => parseFloat(getComputedStyle(e.matches('#cls > div') ? e.firstElementChild : e).zoom) || 1;
  const put = (e, [x, y]) => { const z = e.matches('#cls > div') ? 1 : zoomOf(e), v = x || y ? `${x / z}px ${y / z}px` : ''; if (e.style.translate !== v) e.style.translate = v; };
  let on = false, drag = null, sel = null, pinch = null, bd = null;
  const pts = new Map();
  // marca cada botão com a sua chave e aplica a posição salva; roda ao girar, ao mudar a tela e a cada segundo (botões novos)
  const mark = () => { if (drag) return; const s = load(); document.querySelectorAll(SEL).forEach(e => { const k = ctlOf(e); if (e.dataset.ed !== k) e.dataset.ed = k; put(e, s[k] || [0, 0]); }); };
  const ctl = perfilControles;
  const hudMais = document.createElement('button');
  hudMais.id = 'hud-more'; hudMais.type = 'button'; hudMais.textContent = 'Mais ▾';
  hudMais.setAttribute('aria-expanded', 'false');
  hudMais.setAttribute('aria-label', 'Mais controles');
  document.getElementById('acts').append(hudMais);
  const fechaMais = () => { document.body.classList.remove('hud-expanded'); hudMais.setAttribute('aria-expanded', 'false'); hudMais.textContent = 'Mais ▾'; };
  hudMais.onclick = () => {
    const abrir = document.body.classList.toggle('hud-expanded');
    hudMais.setAttribute('aria-expanded', abrir); hudMais.textContent = abrir ? 'Menos ▴' : 'Mais ▾';
    if (!abrir) document.getElementById('social').hidden = true;
  };
  const modoBtn = document.createElement('button');
  modoBtn.id = 'cfg-hudmode'; modoBtn.type = 'button';
  document.getElementById('cfgpanel').append(modoBtn);
  modoBtn.onclick = () => { ctl().modo = ctl().modo === 'basico' ? 'completo' : 'basico'; fechaMais(); salva(); syncBar(); };

  const salva = () => { aplicaControles(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  const nomeDe = id => (CTL.find(c => c[0] === id) || [0, sel?.title || sel?.textContent?.trim() || id])[1];
  const bar = document.createElement('div'); bar.id = 'movebar'; bar.className = 'box'; bar.hidden = true; 
  const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; };
  const lab = (text, input) => { const l = document.createElement('label'); l.append(text, input); return l; };
  const inp = (type, id, min, max, step) => { const i = document.createElement('input'); i.type = type; i.id = id; if (type === 'range') Object.assign(i, { min, max, step }); return i; };
  const info = Object.assign(document.createElement('b'), { textContent: 'Toque num botão' });
  const size = inp('range', 'mv-size', 50, 150, 5), opac = inp('range', 'mv-op', 0, 100, 10), mostra = inp('checkbox', 'mv-mostra'), geral = inp('range', 'o-botoes', 70, 120, 5), lado = inp('checkbox', 'c-lado');
  const modo = document.createElement('select');
  modo.id = 'mv-modo'; modo.setAttribute('aria-label', 'Modo da HUD');
  for (const [value, textContent] of [['completo','Completo'], ['basico','Básico']]) modo.append(Object.assign(document.createElement('option'), {value, textContent}));
  modo.onchange = () => { ctl().modo = modo.value; fechaMais(); salva(); };
  const syncBar = () => {
    const id = sel && ctlOf(sel), c = ctl();
    info.textContent = (id ? nomeDe(id) : 'Escolha um botão') + (orientacaoControles() === 'l' ? ' · Deitado' : ' · Em pé');
    size.disabled = opac.disabled = mostra.disabled = !id;
    if (id) { size.value = c.z[id] ?? 100; opac.value = c.o[id] ?? 100; mostra.checked = !c.h[id]; }
    modo.value = c.modo === 'basico' ? 'basico' : 'completo'; geral.value = c.botoes; lado.checked = !!c.lado;
  };
  const restaurar = () => { try { localStorage.removeItem(key()); } catch { } OPT.perfisHud[orientacaoControles()] = { h: {}, z: {}, o: {}, lado: false, botoes: 100, modo: 'completo' }; escalaBotoes(); mark(); salva(); syncBar(); };
  size.oninput = () => { const id = sel && ctlOf(sel); if (id) { ctl().z[id] = +size.value; salva(); } };
  opac.oninput = () => { const id = sel && ctlOf(sel); if (id) { ctl().o[id] = +opac.value; salva(); } };
  mostra.onchange = () => { const id = sel && ctlOf(sel); if (id) { ctl().h[id] = !mostra.checked; salva(); } };
  geral.oninput = () => { ctl().botoes = +geral.value; escalaBotoes(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  lado.onchange = () => { ctl().lado = lado.checked; salva(); };
  const toggle = v => { fechaMais(); on = v; drag = null; pinch = null; pts.clear(); sel = null; bar.hidden = !v; document.body.classList.toggle('movendo', v); aplicaControles(); enquadra(); if (v) { bar.style.left = ''; bar.style.top = ''; bar.style.transform = ''; more.open = false; syncBar(); } };
  const main = document.createElement('div'); main.className = 'mv-main';
  const more = document.createElement('details'); more.className = 'mv-more';
  const summary = document.createElement('summary'); summary.textContent = 'Mais opções';
  main.append(info, lab('HUD ', modo), lab('Tamanho ', size), btn('Pronto', () => toggle(false)));
  more.append(summary, lab('Opacidade ', opac), lab('Mostrar ', mostra), lab('Tamanho geral ', geral), lab('Lado trocado ', lado), btn('Restaurar', restaurar));
  bar.append(main, more);
  const A = document.getElementById('app'); A.append(bar);
  window.abrirControles = () => { if (document.body.dataset.mode !== 'aventura') return toast('Entre na Aventura para mover os botões'); document.getElementById('shop').hidden = true; toggle(true); };
  // a barra de edição arrasta por qualquer área sem botão (coordenadas do app, inclusive girado)
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  bar.addEventListener('pointerdown', ev => {
    if (!ev.target.closest('.mv-main b')) return;
    bd = { x: ev.clientX, y: ev.clientY, l: bar.offsetLeft - (bar.style.transform === 'none' ? 0 : bar.offsetWidth / 2), t: bar.offsetTop };
    bar.style.transform = 'none'; bar.style.left = bd.l + 'px'; bar.style.top = bd.t + 'px';
    try { bar.setPointerCapture(ev.pointerId); } catch { }
  });
  bar.addEventListener('pointermove', ev => {
    if (!bd) return;
    const dx = ev.clientX - bd.x, dy = ev.clientY - bd.y, rot = document.documentElement.classList.contains('girado');
    const ax = rot ? dy : dx, ay = rot ? -dx : dy;
    bar.style.left = clamp(bd.l + ax, 0, A.clientWidth - bar.offsetWidth) + 'px';
    bar.style.top = clamp(bd.t + ay, 0, A.clientHeight - bar.offsetHeight) + 'px';
  });
  const barUp = () => { bd = null; };
  bar.addEventListener('pointerup', barUp); bar.addEventListener('pointercancel', barUp);
  const hit = ev => on && ev.target.closest && ev.target.closest(SEL);
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  addEventListener('pointerdown', ev => {
    if (!on || ev.target.closest && ev.target.closest('#movebar')) return;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size === 2) { // segundo dedo: vira pinça no botão selecionado
      drag = null; ev.preventDefault(); ev.stopPropagation();
      if (sel) { const id = ctlOf(sel); pinch = { id, d0: dist(), s0: ctl().z[id] || 100 }; }
      return;
    }
    const e = hit(ev);
    if (!e) { sel = null; syncBar(); return; }
    ev.preventDefault(); ev.stopPropagation();
    sel = e; syncBar();
    const k = ctlOf(e), s = load();
    drag = { e, k, key: key(), x: ev.clientX, y: ev.clientY, at: s[k] || [0, 0], r: e.getBoundingClientRect() };
  }, true);
  addEventListener('pointermove', ev => {
    if (!on) return;
    if (pts.has(ev.pointerId)) pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinch && pts.size >= 2) { ev.preventDefault(); ev.stopPropagation(); ctl().z[pinch.id] = Math.round(Math.max(50, Math.min(150, pinch.s0 * dist() / pinch.d0)) / 5) * 5; aplicaControles(); return; }
    if (!drag) return; ev.preventDefault(); ev.stopPropagation();
    const { r } = drag, dx = Math.max(-r.left, Math.min(innerWidth - r.right, ev.clientX - drag.x)), dy = Math.max(-r.top, Math.min(innerHeight - r.bottom, ev.clientY - drag.y));
    const rot = document.documentElement.classList.contains('girado'); // o app girado 90°: x do app é o y da tela
    drag.now = [drag.at[0] + (rot ? dy : dx), drag.at[1] + (rot ? -dx : dy)]; put(drag.e, drag.now);
  }, true);
  const end = ev => {
    if (on) pts.delete(ev.pointerId);
    if (pinch && pts.size < 2) { pinch = null; salva(); syncBar(); }
    if (drag && drag.now && drag.key === key()) { const s = load(); s[drag.k] = drag.now; try { localStorage.setItem(key(), JSON.stringify(s)); } catch { } }
    drag = null;
  };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', ev => { if (hit(ev)) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  // ao girar a tela a classe muda depois do redimensionamento: reaplica em alguns instantes
  let perfilAtual = orientacaoControles();
  const enquadra = () => {
    mark(); const offsets = load();
    // Clamp only on viewport changes, in screen coordinates (also works with app rotated 90°).
    document.querySelectorAll(SEL).forEach(e => {
      if (!e.getClientRects().length) return;
      const r = e.getBoundingClientRect(), xy = offsets[ctlOf(e)] || [0, 0];
      const dx = Math.max(-r.left, Math.min(0, innerWidth - r.right)) || Math.max(0, -r.left);
      const dy = Math.max(-r.top, Math.min(0, innerHeight - r.bottom)) || Math.max(0, -r.top);
      const rot = document.documentElement.classList.contains('girado');
      if (dx || dy) put(e, [xy[0] + (rot ? dy : dx), xy[1] + (rot ? -dx : dy)]);
    });
  };
  const turnou = () => {
    const k = orientacaoControles();
    if (perfilAtual !== k) {
      perfilAtual = k; fechaMais(); drag = pinch = bd = null; pts.clear();
      bar.style.left = bar.style.top = bar.style.transform = ''; sel = null;
      aplicaControles(); if (on) syncBar();
    }
    enquadra();
  };
  addEventListener('resize', turnou); addEventListener('orientationchange', turnou);
  new MutationObserver(turnou).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => { if (document.body.dataset.mode !== 'aventura') { fechaMais(); toggle(false); } mark(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  setInterval(() => { const s = load(); document.querySelectorAll(SEL).forEach(e => { const k = ctlOf(e); if (e.dataset.ed !== k) { e.dataset.ed = k; put(e, s[k] || [0, 0]); } }); }, 1000);
  mark(); aplicaControles();
})();
