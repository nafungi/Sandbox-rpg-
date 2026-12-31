// Painel de Configuração móvel: toque numa área sem botão e arraste para qualquer lugar
(() => {
  const p = document.getElementById('cfgpanel'); let d = null;
  p.addEventListener('pointerdown', ev => {
    if (ev.target.closest('button, input, select, textarea, label, a')) return;
    const r = p.getBoundingClientRect(); d = { x: ev.clientX - r.left, y: ev.clientY - r.top }; try { p.setPointerCapture(ev.pointerId); } catch { }
  });
  p.addEventListener('pointermove', ev => {
    if (!d) return;
    const w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = Math.max(0, Math.min(innerWidth - w, ev.clientX - d.x)) + 'px';
    p.style.top = Math.max(0, Math.min(innerHeight - h, ev.clientY - d.y)) + 'px';
    p.style.right = 'auto';
  });
  const up = () => { d = null; };
  p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
})();
// Controles da tela (Aventura): Configuração > Controles da tela. Arraste os botões; com dois dedos muda o tamanho do selecionado; opacidade, mostrar e lado ficam nesta mesma tela.
(() => {
  const SEL = '#acts .act, #qpot, #cls > div, #skills button, #hudcfg, #hudcam, #mecard';
  const key = () => 'sandbox-hud-' + (document.documentElement.classList.contains('deitado') ? 'l' : 'p');
  const load = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
  const idOf = e => e.id || 'w-' + (e.firstElementChild && e.firstElementChild.id);
  const ctlOf = e => (e.id || '').replace(/^tool-/, '');
  const temCtl = e => CTL.some(c => c[0] === ctlOf(e));
  const zoomOf = e => parseFloat(getComputedStyle(e.matches('#cls > div') ? e.firstElementChild : e).zoom) || 1;
  const put = (e, [x, y]) => { const z = e.matches('#cls > div') ? 1 : zoomOf(e); e.style.translate = x || y ? `${x / z}px ${y / z}px` : ''; };
  const apply = () => { const s = load(); document.querySelectorAll(SEL).forEach(e => put(e, s[idOf(e)] || [0, 0])); };
  const ctl = () => { OPT.ctl = Object.assign({ h: {}, z: {}, o: {}, lado: false }, OPT.ctl); return OPT.ctl; };
  const salva = () => { aplicaControles(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  const nomeDe = id => (CTL.find(c => c[0] === id) || [0, id])[1];
  let on = false, drag = null, sel = null, pinch = null;
  const pts = new Map();
  const bar = document.createElement('div'); bar.id = 'movebar'; bar.className = 'box'; bar.hidden = true;
  const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; };
  const lab = (text, input) => { const l = document.createElement('label'); l.append(text, input); return l; };
  const inp = (type, id, min, max, step) => { const i = document.createElement('input'); i.type = type; i.id = id; if (type === 'range') Object.assign(i, { min, max, step }); return i; };
  const info = Object.assign(document.createElement('b'), { textContent: 'Toque num botão' });
  const opac = inp('range', 'mv-op', 0, 100, 10), mostra = inp('checkbox', 'mv-mostra'), geral = inp('range', 'o-botoes', 70, 120, 5), lado = inp('checkbox', 'c-lado');
  const syncBar = () => {
    const id = sel && ctlOf(sel), c = ctl(), ok = !!(id && temCtl(sel));
    info.textContent = ok ? nomeDe(id) : 'Toque num botão para escolher';
    opac.disabled = mostra.disabled = !ok;
    if (ok) { opac.value = c.o[id] ?? 100; mostra.checked = !c.h[id]; }
    geral.value = OPT.botoes; lado.checked = !!c.lado;
  };
  const restaurar = () => { try { localStorage.removeItem(key()); } catch { } OPT.ctl = { h: {}, z: {}, o: {}, lado: false }; OPT.botoes = 100; escalaBotoes(); apply(); salva(); syncBar(); };
  opac.oninput = () => { const id = sel && ctlOf(sel); if (id && temCtl(sel)) { ctl().o[id] = +opac.value; salva(); } };
  mostra.onchange = () => { const id = sel && ctlOf(sel); if (id && temCtl(sel)) { ctl().h[id] = !mostra.checked; salva(); } };
  geral.oninput = () => { OPT.botoes = +geral.value; escalaBotoes(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  lado.onchange = () => { ctl().lado = lado.checked; salva(); };
  const toggle = v => { on = v; drag = null; pinch = null; pts.clear(); sel = null; bar.hidden = !v; document.body.classList.toggle('movendo', v); if (v) syncBar(); };
  bar.append(
    Object.assign(document.createElement('span'), { textContent: 'Arraste os botões. Dois dedos mudam o tamanho.' }),
    btn('Restaurar', restaurar), btn('Pronto', () => toggle(false)),
    info, lab('Opacidade ', opac), lab('Mostrar ', mostra),
    lab('Tamanho geral ', geral), lab('Lado trocado ', lado));
  document.getElementById('app').append(bar);
  window.abrirControles = () => { if (document.body.dataset.mode !== 'aventura') return toast('Entre na Aventura para mover os botões'); document.getElementById('shop').hidden = true; toggle(true); };
  const hit = ev => on && ev.target.closest && ev.target.closest(SEL);
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  addEventListener('pointerdown', ev => {
    if (!on) return;
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pts.size === 2) { // segundo dedo: vira pinça no botão selecionado
      drag = null; ev.preventDefault(); ev.stopPropagation();
      if (sel && temCtl(sel)) { const id = ctlOf(sel); pinch = { id, d0: dist(), s0: ctl().z[id] || 100 }; }
      return;
    }
    const e = hit(ev);
    if (!e) { sel = null; syncBar(); return; }
    ev.preventDefault(); ev.stopPropagation();
    sel = e; syncBar();
    const k = idOf(e), s = load();
    drag = { e, k, x: ev.clientX, y: ev.clientY, at: s[k] || [0, 0], r: e.getBoundingClientRect() };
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
    if (drag && drag.now) { const s = load(); s[drag.k] = drag.now; try { localStorage.setItem(key(), JSON.stringify(s)); } catch { } }
    drag = null;
  };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', ev => { if (hit(ev)) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  addEventListener('resize', () => setTimeout(apply, 100));
  new MutationObserver(() => { if (document.body.dataset.mode !== 'aventura') toggle(false); apply(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  apply();
})();
