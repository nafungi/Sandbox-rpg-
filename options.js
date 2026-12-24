// Opções (som, música, visual) salvas no navegador; efeitos e música gerados com Web Audio, sem arquivos.
const OPT = Object.assign({ som: true, vol: 60, musica: true, musVol: 40, emoji: true, particulas: true, noite: true }, (() => { try { return JSON.parse(localStorage.getItem('sandbox-opt')) || {}; } catch { return {}; } })());
let AC = null, sfxG = null, musG = null, musTimer = null, mt = 0, mIdx = 3, mBar = 0;
const warNow = () => Object.values(G.war || {}).some(t => t > G.t);
function audio() {
  if (AC) return AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  sfxG = AC.createGain(); sfxG.connect(AC.destination); musG = AC.createGain(); musG.connect(AC.destination); applySound(); return AC;
}
function applySound() { if (!AC) return; sfxG.gain.value = OPT.som ? OPT.vol / 100 * .5 : 0; musG.gain.value = OPT.musica ? OPT.musVol / 100 * .22 : 0; }
function tone(f, d, type, v, t, dest) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .03);
}
const SFX = {
  click: [[660, .04, 'square', .05, 0]], spell: [[520, .08, 'triangle', .1, 0], [780, .12, 'triangle', .08, .06]],
  war: [[220, .3, 'sawtooth', .07, 0], [165, .4, 'sawtooth', .07, .22]], peace: [[523, .2, 'sine', .1, 0], [659, .2, 'sine', .1, .2], [784, .35, 'sine', .1, .4]],
};
function sfx(n) { if (!OPT.som || !audio() || !SFX[n]) return; if (AC.state !== 'running') return; for (const [f, d, ty, v, w] of SFX[n]) tone(f, d, ty, v, AC.currentTime + w, sfxG); }
const SCALE = { paz: [262, 294, 330, 392, 440, 523, 587], guerra: [220, 247, 262, 330, 349, 392, 440] };
function musicTick() {
  if (!AC || !OPT.musica || AC.state !== 'running') return;
  const war = warNow(), sc = SCALE[war ? 'guerra' : 'paz'], step = war ? .3 : .42;
  if (mt < AC.currentTime) mt = AC.currentTime + .05;
  while (mt < AC.currentTime + .5) {
    mIdx = Math.max(0, Math.min(sc.length - 1, mIdx + Math.floor(Math.random() * 5) - 2));
    if (Math.random() > .25) tone(sc[mIdx], step * 1.5, 'triangle', .6, mt, musG);
    if (mBar % 4 === 0) tone(sc[0] / 2, step * 3.6, 'sine', .8, mt, musG);
    mt += step; mBar++;
  }
}
function startMusic() { if (!audio()) return; if (AC.state !== 'running') AC.resume(); if (!musTimer) musTimer = setInterval(musicTick, 150); }
function refreshVisual() { terrDirty = true; miniDirty = true; }
function bindOptions() {
  const $$ = id => document.getElementById(id), set = {
    'o-som': ['som', 'checked'], 'o-musica': ['musica', 'checked'], 'o-emoji': ['emoji', 'checked'], 'o-part': ['particulas', 'checked'], 'o-noite': ['noite', 'checked'],
    'o-vol': ['vol', 'value'], 'o-musvol': ['musVol', 'value']
  };
  const show = () => { for (const [id, [k, p]] of Object.entries(set)) $$(id)[p] = OPT[k]; };
  for (const [id, [k, p]] of Object.entries(set)) $$(id).addEventListener('input', e => {
    OPT[k] = p === 'checked' ? e.target.checked : +e.target.value; try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { }
    applySound(); refreshVisual(); if (k === 'musica' && OPT.musica) startMusic();
  });
  $$('popt').onclick = () => { show(); $$('opts').showModal(); };
  $$('o-close').onclick = () => $$('opts').close();
  $$('o-reset').onclick = () => { Object.assign(OPT, { som: true, vol: 60, musica: true, musVol: 40, emoji: true, particulas: true, noite: true }); show(); applySound(); refreshVisual(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  show();
  addEventListener('pointerdown', () => { audio(); if (AC && AC.state !== 'running') AC.resume(); if (OPT.musica) startMusic(); }, { passive: true });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) sfx('click'); });
}
