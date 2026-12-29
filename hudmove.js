// Mover botões da tela (Aventura): Opções > Mover botões; arraste e toque em Pronto
(() => {
  const SEL = '#acts .act, #qpot, #cls > div, #skills button, #hudcfg, #hudcam, #mecard';
  const key = () => 'sandbox-hud-' + (document.documentElement.classList.contains('deitado') ? 'l' : 'p');
  const load = () => { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch { return {}; } };
  const idOf = e => e.id || 'w-' + (e.firstElementChild && e.firstElementChild.id);
  const zoomOf = e => parseFloat(getComputedStyle(e.matches('#cls > div') ? e.firstElementChild : e).zoom) || 1;
  const put = (e, [x, y]) => { const z = e.matches('#cls > div') ? 1 : zoomOf(e); e.style.translate = x || y ? `${x / z}px ${y / z}px` : ''; };
  const apply = () => { const s = load(); document.querySelectorAll(SEL).forEach(e => put(e, s[idOf(e)] || [0, 0])); };
  let on = false, drag = null;
  const bar = document.createElement('div'); bar.id = 'movebar'; bar.className = 'box'; bar.hidden = true;
  const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; };
  const toggle = v => { on = v; drag = null; bar.hidden = !v; document.body.classList.toggle('movendo', v); };
  const reset = () => { try { localStorage.removeItem(key()); } catch { } apply(); };
  bar.append(Object.assign(document.createElement('span'), { textContent: 'Arraste os botões' }), btn('Restaurar', reset), btn('Pronto', () => toggle(false)));
  document.getElementById('app').append(bar);
  const open = btn('Mover botões da tela', () => { document.getElementById('opts').close(); if (document.body.dataset.mode !== 'aventura') return toast('Entre na Aventura para mover os botões'); document.getElementById('shop').hidden = true; toggle(true); });
  open.id = 'o-mover';
  document.querySelector('#o-reset').parentElement.before(open);
  const hit = ev => on && ev.target.closest && ev.target.closest(SEL);
  addEventListener('pointerdown', ev => {
    const e = hit(ev); if (!e) return; ev.preventDefault(); ev.stopPropagation();
    const k = idOf(e), s = load();
    drag = { e, k, x: ev.clientX, y: ev.clientY, at: s[k] || [0, 0], r: e.getBoundingClientRect() };
  }, true);
  addEventListener('pointermove', ev => {
    if (!drag) return; ev.preventDefault(); ev.stopPropagation();
    const { r } = drag, dx = Math.max(-r.left, Math.min(innerWidth - r.right, ev.clientX - drag.x)), dy = Math.max(-r.top, Math.min(innerHeight - r.bottom, ev.clientY - drag.y));
    const rot = document.documentElement.classList.contains('girado'); // o app girado 90°: x do app é o y da tela
    drag.now = [drag.at[0] + (rot ? dy : dx), drag.at[1] + (rot ? -dx : dy)]; put(drag.e, drag.now);
  }, true);
  const end = () => { if (drag && drag.now) { const s = load(); s[drag.k] = drag.now; try { localStorage.setItem(key(), JSON.stringify(s)); } catch { } } drag = null; };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  addEventListener('click', ev => { if (hit(ev)) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  addEventListener('resize', () => setTimeout(apply, 100));
  new MutationObserver(() => { if (document.body.dataset.mode !== 'aventura') toggle(false); apply(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  apply();
})();
