// Opções (som, música, visual) salvas no navegador; efeitos e música gerados com Web Audio, sem arquivos.
const OPT = Object.assign({ som: true, vol: 60, musica: true, musVol: 40, efx: 100, emoji: true, particulas: true, noite: true, leve: false, botoes: 100, autoAtk: false, autoRev: false, autoDen: false }, (() => { try { return JSON.parse(localStorage.getItem('sandbox-opt')) || {}; } catch { return {}; } })());
let AC = null, sfxG = null, musG = null, musTimer = null, mt = 0, mIdx = 3, mBar = 0;
const warNow = () => Object.values(G.war || {}).some(t => t > G.t);
function audio() {
  if (AC) return AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  sfxG = AC.createGain(); sfxG.connect(AC.destination); musG = AC.createGain(); musG.connect(AC.destination); applySound(); return AC;
}
// grupos de som que o jogador liga e desliga em Opções (OPT.grupos; ausente = ligado)
const GRUPOS = ['batalha', 'armas', 'magias', 'biomas', 'bardos', 'animais', 'ambiente', 'passos', 'mochila'];
const EFX = ['armas', 'magias', 'passos', 'mochila']; // volume próprio (OPT.efx) para estes grupos
const ouve = g => !(OPT.grupos && OPT.grupos[g] === false);
const GRUPO_SOM = { hit: 'armas', metal: 'armas', flecha: 'armas', golpeEspada: 'armas', golpeMachado: 'armas', golpeAdaga: 'armas', golpePunho: 'armas', golpeMagia: 'magias', magic: 'magias', boom: 'magias', tambor: 'batalha', corneta: 'batalha', fogo: 'ambiente', risada: 'ambiente', bell: 'ambiente', chime: 'ambiente', anvil: 'ambiente', drum: 'ambiente', step: 'passos', passoAgua: 'passos', passoNeve: 'passos', passoLama: 'passos', respira: 'passos', mochila: 'mochila' };
// arma do golpe: o som do impacto muda com o tipo de arma
const golpeSom = w => { const W = WEAPONS[w || 0] || {}; return W.magic ? 'golpeMagia' : /Machado/.test(W.n) ? 'golpeMachado' : /Adaga/.test(W.n) ? 'golpeAdaga' : !w ? 'golpePunho' : 'golpeEspada'; };
const grupoSom = (set, n) => set === VOICE ? 'animais' : set === SONG ? 'bardos' : GRUPO_SOM[n] || 'geral';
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
  // perto de um bardo a música baixa para ele cantar, e volta ao normal ao se afastar (a trilha continua tocando)
  const cx0 = cam.x / T, cy0 = cam.y / T, duck = units.some(u => u.bardo && u.hp > 0 && Math.hypot(u.x - cx0, u.y - cy0) < AUDIO_R) ? .35 : 1;
  musG.gain.setTargetAtTime(OPT.musica ? OPT.musVol / 100 * .22 * duck : 0, AC.currentTime, .4);
  const place = whereAmI(), biomaOn = place === 'batalha' ? ouve('batalha') : ['deserto', 'neve', 'bruxa'].includes(place) ? ouve('biomas') : true; if (place && biomaOn) return placeMusic(place);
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
// tamanho dos botões da tela (style.css usa --bz)
function escalaBotoes() { document.documentElement.style.setProperty('--bz', OPT.botoes / 100); }
// Controles da tela (Configuração > Controles da tela): mostrar, tamanho e lado. OPT.ctl guarda: h = ocultos, z = tamanho %, lado
const CTL = [['zoom', 'Zoom (+ −)', '#zoom', 1], ['hudcam', 'Câmera livre', '#hudcam'], ['hudcfg', 'Configuração', '#hudcfg'], ['mecard', 'Ficha do personagem', '#mecard'], ['purse', 'Moedas', '#purse', 1], ['qpot', 'Poção', '#qpot'], ['powers', 'Habilidades e classe', '#powers', 1], ['a-agir', 'Agir', '#tool-a-agir'], ['a-especial', 'Especial', '#tool-a-especial'], ['a-heroica', 'Heroica', '#tool-a-heroica'], ['a-loja', 'Inventário / Loja', '#tool-a-loja'], ['a-construir', 'Construir', '#tool-a-construir'], ['a-social', 'Social', '#tool-a-social']];
function aplicaControles() {
  const c = OPT.ctl; let css = '';
  for (const [id, , sel, cont] of CTL) {
    if (c.h[id]) { css += `html body ${sel}{display:none!important}`; continue; }
    if (c.z[id] && c.z[id] !== 100) { const k = c.z[id] / 100; css += `html body ${sel}{zoom:${cont ? k : `calc(var(--bz,1)*${k})`}}`; }
    if (c.o[id] !== undefined && c.o[id] !== 100) css += `html body ${sel}{opacity:${c.o[id] / 100}!important}`;
  }
  let st = document.getElementById('ctl-css'); if (!st) { st = document.createElement('style'); st.id = 'ctl-css'; document.head.append(st); }
  st.textContent = css; document.documentElement.classList.toggle('ctl-lado', !!c.lado);
}
function bindControles() {
  const $$ = id => document.getElementById(id);
  OPT.ctl = Object.assign({ h: {}, z: {}, o: {}, lado: false }, OPT.ctl);
  const salva = () => { aplicaControles(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  $$('c-lista').replaceChildren(...CTL.map(([id, nome]) => {
    const d = document.createElement('div'); d.className = 'ctl-row';
    d.innerHTML = `<label class="chk"><input type="checkbox" data-h="${id}"> ${nome}</label><label>Tamanho <input type="range" min="50" max="150" step="10" data-z="${id}"></label><label>Opacidade <input type="range" min="0" max="100" step="10" data-o="${id}"></label>`;
    return d;
  }));
  const sync = () => {
    const c = OPT.ctl;
    for (const i of document.querySelectorAll('#c-lista [data-h]')) i.checked = !c.h[i.dataset.h];
    for (const i of document.querySelectorAll('#c-lista [data-z]')) i.value = c.z[i.dataset.z] || 100;
    for (const i of document.querySelectorAll('#c-lista [data-o]')) i.value = c.o[i.dataset.o] ?? 100;
    $$('c-lado').checked = !!c.lado; $$('o-botoes').value = OPT.botoes;
  };
  $$('c-lista').addEventListener('input', e => {
    const t = e.target, c = OPT.ctl;
    if (t.dataset.h) c.h[t.dataset.h] = !t.checked; else if (t.dataset.z) c.z[t.dataset.z] = +t.value; else if (t.dataset.o) c.o[t.dataset.o] = +t.value;
    salva();
  });
  $$('c-lado').onchange = e => { OPT.ctl.lado = e.target.checked; salva(); };
  $$('cfgctl').onclick = () => { sync(); $$('ctl').showModal(); };
  $$('c-x').onclick = $$('c-close').onclick = () => $$('ctl').close();
  $$('cfgvid').onclick = () => $$('vid').showModal();
  $$('v-x').onclick = $$('v-close').onclick = () => $$('vid').close();
  $$('c-reset').onclick = () => { OPT.ctl = { h: {}, z: {}, o: {}, lado: false }; OPT.botoes = 100; escalaBotoes(); sync(); salva(); };
  aplicaControles();
}
function bindOptions() {
  const $$ = id => document.getElementById(id), set = {
    'o-som': ['som', 'checked'], 'o-musica': ['musica', 'checked'], 'o-emoji': ['emoji', 'checked'], 'o-part': ['particulas', 'checked'], 'o-noite': ['noite', 'checked'], 'o-leve': ['leve', 'checked'],
    'o-aatk': ['autoAtk', 'checked'], 'o-arev': ['autoRev', 'checked'], 'o-aden': ['autoDen', 'checked'], 'o-vol': ['vol', 'value'], 'o-musvol': ['musVol', 'value'], 'o-efx': ['efx', 'value'], 'o-botoes': ['botoes', 'value']
  };
  const show = () => { for (const [id, [k, p]] of Object.entries(set)) $$(id)[p] = OPT[k]; $$('o-testes').hidden = !!net.guest || !(mode === 'criar' && typeof perfilTem === 'function' && perfilTem('god') || PL.get('eu')?.testador); for (const k of Object.keys(FORCA)) $$('o-t-' + k).checked = !!FORCA[k]; for (const g of GRUPOS) $$('o-g-' + g).checked = ouve(g); };
  for (const g of GRUPOS) $$('o-g-' + g).addEventListener('input', e => { OPT.grupos = { ...(OPT.grupos || {}), [g]: e.target.checked }; try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } });
  for (const k of Object.keys(FORCA)) $$('o-t-' + k).addEventListener('input', e => { FORCA[k] = e.target.checked ? 1 : 0; });
  for (const [id, [k, p]] of Object.entries(set)) $$(id).addEventListener('input', e => {
    OPT[k] = p === 'checked' ? e.target.checked : +e.target.value; try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { }
    applySound(); escalaBotoes(); refreshVisual(); if (k === 'leve') aplicaLeve(); if (k === 'musica' && OPT.musica) startMusic();
  });
  $$('popt').onclick = () => { show(); $$('opts').showModal(); };
  $$('o-close').onclick = () => $$('opts').close();
  $$('o-x').onclick = () => $$('opts').close();
  // o código fica guardado até haver um herói no jogo
  let guardado = [];
  const enviar = () => { const t = $$('o-cod').value.trim(); $$('o-cod').value = ''; if (!t) return;
    if (t.toUpperCase() === 'GOD' && mode === 'criar') { perfilGuarda(['god']); setTab(tab); show(); return toast('Criador todo liberado'); }
    guardado.push(t); };
  $$('o-env').onclick = enviar; $$('o-cod').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); enviar(); } };
  setInterval(() => { if (guardado.length && mode === 'aventura' && !net.guest && meUnit()) { for (const t of guardado) cmd('codigo', t); guardado = []; } }, 500);
  $$('o-reset').onclick = () => { Object.assign(OPT, { grupos: {}, efx: 100, autoAtk: false, autoRev: false, autoDen: false, som: true, vol: 60, musica: true, musVol: 40, emoji: true, particulas: true, noite: true, leve: false }); aplicaLeve(); escalaBotoes(); show(); applySound(); refreshVisual(); try { localStorage.setItem('sandbox-opt', JSON.stringify(OPT)); } catch { } };
  escalaBotoes(); show(); bindControles();
  // o iPhone só libera o som no fim do toque, por isso vários eventos
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { audio(); if (AC && AC.state !== 'running') AC.resume(); if (OPT.musica) startMusic(); }, { passive: true, capture: true });
  setInterval(soundTick, 120);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) sfx('click'); });
}

// ---- sons dos bichos e dos efeitos ----
let sndDest = null; // saída própria do som que está tocando (com volume por distância)
const AUDIO_R = 12; // em casas: além disso o jogador não ouve
const falloff = d => Math.max(0, 1 - d / AUDIO_R) ** 1.5;
function slide(f, to, d, type, v, t, dest = sndDest || sfxG) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .03);
}
let noiseBuf = null;
function hiss(d, freq, v, t, type = 'lowpass', dest = sndDest || sfxG) {
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + d + .03);
}
const VOICE = { // uma voz por bicho (número do tipo em data.js)
  4: t => { for (let n = 0; n < 5; n++) slide(430, 390, .08, 'sawtooth', .07, t + n * .07); }, // ovelha
  5: t => { slide(300, 620, .45, 'sine', .14, t); slide(620, 340, .6, 'sine', .12, t + .45); }, // lobo
  6: t => slide(150, 105, .8, 'sawtooth', .12, t), // vaca
  7: t => { for (let n = 0; n < 3; n++) slide(760, 520, .06, 'square', .05, t + n * .11); }, // galinha
  8: t => slide(1200, 1700, .09, 'sine', .06, t), // coelho
  9: t => slide(620, 390, .25, 'triangle', .1, t), // veado
  10: t => { slide(100, 65, .7, 'sawtooth', .16, t); hiss(.6, 300, .12, t); }, // urso
  11: t => { for (let n = 0; n < 5; n++) hiss(.035, 2500, .14, t + n * .07, 'bandpass'); }, // esqueleto
  12: t => slide(240, 70, .22, 'sine', .18, t), // gosma
  13: t => slide(120, 60, .45, 'square', .1, t), // ogro
  14: t => { slide(220, 55, .7, 'sawtooth', .12, t); slide(233, 58, .7, 'sawtooth', .08, t); }, // demônio
  15: t => { hiss(1.2, 500, .3, t); slide(130, 50, 1.2, 'sawtooth', .16, t); }, // dragão
  16: t => { slide(520, 340, .5, 'sine', .08, t); slide(340, 450, .5, 'sine', .07, t + .45); }, // fantasma
  17: t => hiss(.35, 4000, .12, t, 'highpass'), // aranha
  18: t => { slide(220, 450, .5, 'sawtooth', .07, t); slide(450, 200, .6, 'sawtooth', .06, t + .5); }, // lobo negro
  19: t => hiss(.5, 700, .15, t), 20: t => hiss(.6, 3000, .1, t, 'highpass'), 21: t => slide(300, 600, .08, 'sine', .06, t),
  22: t => { slide(1900, 1400, .07, 'square', .03, t); slide(1900, 1400, .07, 'square', .03, t + .1); }, // morcego
  23: t => { hiss(.3, 180, .3, t); slide(80, 45, .4, 'square', .12, t); } // golem
};
const EFFECT = {
  hit: t => { hiss(.08, 1400, .22, t); slide(180, 80, .08, 'square', .08, t); },
  hurt: t => slide(330, 130, .18, 'square', .1, t),
  death: t => [392, 330, 262, 196].forEach((f, n) => tone(f, .3, 'triangle', .14, t + n * .2, sfxG)),
  level: t => [523, 659, 784, 1047].forEach((f, n) => tone(f, .18, 'square', .08, t + n * .09, sfxG)),
  coin: t => { tone(988, .07, 'square', .14, t, sndDest || sfxG); tone(1319, .07, 'square', .14, t + .07, sndDest || sfxG); tone(1760, .2, 'triangle', .12, t + .14, sndDest || sfxG); }, // moedinhas: três notas mais altas e audíveis
  door: t => { hiss(.18, 500, .2, t); slide(140, 90, .18, 'triangle', .1, t); },
  boom: t => { hiss(.7, 600, .45, t); slide(120, 35, .6, 'sine', .25, t); },
  thunder: t => { hiss(.15, 5000, .3, t, 'highpass'); hiss(.8, 350, .4, t + .05); },
  fall: t => slide(1400, 300, .7, 'sine', .08, t),
  magic: t => { slide(500, 1100, .22, 'triangle', .09, t); slide(750, 1500, .22, 'sine', .06, t + .08); },
  step: t => hiss(.05, 170, .035, t, 'lowpass'),
  // batalha: tambores, corneta e metal; fogo estala; criança ri
  tambor: t => { slide(120, 50, .18, 'sine', .3, t); hiss(.04, 3000, .08, t, 'highpass'); }, // um toque só, sem repetir
  corneta: t => [392, 523, 659].forEach((f, n) => tone(f, .3, 'sawtooth', .05, t + n * .18, sndDest || sfxG)),
  metal: t => { [1500, 2350].forEach(f => tone(f, .2, 'triangle', .05, t, sndDest || sfxG)); hiss(.05, 5000, .1, t, 'highpass'); },
  fogo: t => { for (let n = 0; n < 4; n++) hiss(.03, 1800 + n * 400, .07, t + n * .06, 'bandpass'); },
  golpeEspada: t => { hiss(.1, 4500, .14, t, 'highpass'); slide(700, 300, .08, 'sawtooth', .05, t); },
  golpeMachado: t => { slide(180, 60, .22, 'square', .14, t); hiss(.12, 600, .16, t); },
  golpeAdaga: t => hiss(.07, 6000, .1, t, 'highpass'),
  golpePunho: t => slide(220, 90, .08, 'triangle', .1, t),
  golpeMagia: t => { slide(1400, 300, .25, 'sine', .1, t); slide(700, 1500, .18, 'triangle', .05, t + .05); },
  passoAgua: t => { hiss(.18, 1000, .09, t, 'bandpass'); slide(500, 250, .06, 'sine', .05, t); }, // pé na água
  passoNeve: t => { hiss(.06, 3000, .05, t, 'highpass'); hiss(.04, 1800, .03, t + .05, 'highpass'); }, // neve rangendo
  passoLama: t => { slide(160, 70, .08, 'sine', .14, t); hiss(.08, 400, .04, t); }, // lama
  respira: t => { hiss(.5, 900, .05, t, 'bandpass'); hiss(.4, 900, .035, t + .55, 'bandpass'); }, // inspira e expira
  mochila: t => { tone(2600, .05, 'triangle', .07, t, sndDest || sfxG); tone(3300, .05, 'triangle', .05, t + .035, sndDest || sfxG); }, // tilintar de moedas
  flecha: t => { hiss(.25, 2500, .12, t, 'bandpass'); slide(900, 300, .2, 'sine', .04, t + .02); }, // flecha cortando o ar
  risada: t => [0, .12, .24].forEach((d, n) => slide(900 + n * 100, 1300, .1, 'triangle', .05, t + d))
};
// canções dos bardos: só se ouvem perto deles, cada bardo com a sua voz
const SONG = { bardo: t => [523, 587, 659, 784, 659, 587, 523, 440, 392, 440, 523, 0].forEach((f, n) => { if (f) tone(f, .22, 'triangle', .09, t + n * .24, sndDest || sfxG); }) };
const lastPlay = {};
// dist (em casas, de onde o som acontece até a câmera): o volume cai com a distância e some além de AUDIO_R
function playSnd(set, n, gap, dist) {
  if (!OPT.som || !AC || AC.state !== 'running' || !set[n]) return;
  const gr = grupoSom(set, n); if (!ouve(gr)) return;
  let f = dist !== undefined ? falloff(dist) : 1; if (f < .03) return; if (EFX.includes(gr)) f *= (OPT.efx ?? 100) / 100;
  let g = null; if (f !== 1) { g = AC.createGain(); g.gain.value = f; g.connect(sfxG); }
  const k = (set === VOICE ? 'v' : 'e') + n; if (AC.currentTime - (lastPlay[k] || -9) < gap) return; lastPlay[k] = AC.currentTime; sndDest = g; try { set[n](AC.currentTime + .01); } finally { sndDest = null; }
}
let heard = null, stepD = 0;
// ouve o que está na tela: bichos, golpes, efeitos e o que acontece com o seu personagem
function soundTick() {
  if (!OPT.som || !AC || AC.state !== 'running' || typeof cv === 'undefined' || $('dlg').open) return;
  const cx0 = cam.x / T, cy0 = cam.y / T, seen = [];
  for (const u of units) { const d = Math.hypot(u.x - cx0, u.y - cy0); if (!(u.hp > 0) || d >= AUDIO_R) continue; if (u.hit && u.hit !== u.hv && G.t - u.hit < 30 && !(G.t - u.hs < 9)) { u.hv = u.hit; u.hs = G.t; G.hitStop = 3; playSnd(EFFECT, golpeSom(u.wp), .18, d); playSnd(EFFECT, 'hit', .18, d); } if (VOICE[u.k]) seen.push([u, d]); }
  // bardos cantam perto do jogador; crianças riem; fogo estala; batalha tem tambores e corneta
  let batalha = null;
  for (const u of units) { if (!(u.hp > 0)) continue; const d = Math.hypot(u.x - cx0, u.y - cy0); if (d >= AUDIO_R) continue; if (u.bardo && Math.random() < .03) playSnd(SONG, 'bardo', 9, d); if (u.age < ADULT && u.k < 4 && Math.random() < .004) playSnd(EFFECT, 'risada', 3, d); if (u.hit && G.t - u.hit < 30 && (batalha === null || d < batalha)) batalha = d; }
  if (batalha !== null && Math.random() < .1) playSnd(EFFECT, Math.random() < .5 ? 'tambor' : 'corneta', 4, batalha);
  if (typeof burning !== 'undefined' && burning.size && Math.random() < .05) for (const i of burning) { const d = Math.hypot(X(i) - cx0, Y(i) - cy0); if (d < AUDIO_R) { playSnd(EFFECT, 'fogo', .4, d); break; } }
  if (seen.length && Math.random() < .09) { const [u, d] = seen[Math.random() * seen.length | 0]; playSnd(VOICE, u.k, 3, d); }
  for (const f of fx) { if (f.snd || f.k === 'p') continue; f.snd = 1; const d = Math.hypot(f.x - cx0, f.y - cy0); if (d >= AUDIO_R) continue;
    if (f.k === 'b') playSnd(EFFECT, 'thunder', .3, d); else if (f.k === 'm') playSnd(EFFECT, 'fall', .4, d); else if (f.k === 'r') playSnd(EFFECT, 'boom', .3, d); else if (f.k === 'v' && !['drop', 'ring', 'flash'].includes(f.v)) playSnd(EFFECT, f.v === 'boom' ? 'boom' : f.v === 'proj' && f.s === 'arrow' ? 'flecha' : f.s === 'fire' || f.c === '#ff8a2b' ? 'fogo' : 'magic', .25, d); }
  const u = mode === 'aventura' && meUnit(), p = u && meInfo();
  if (!u) { if (heard && mode === 'aventura') playSnd(EFFECT, 'death', 2); heard = null; return; }
  const now = { id: u.id, lvl: u.lvl, hp: u.hp, gold: p ? Math.floor(p.gold) : 0, room: under === 2, x: u.x, y: u.y };
  if (heard && heard.id === now.id) {
    const md = Math.hypot(now.x - heard.x, now.y - heard.y); if (md < 1.5) stepD += md; if (md > .05) playSnd(EFFECT, 'respira', 3.5); if (stepD > .9) { stepD = 0; const tt = terAt(now.x | 0, now.y | 0); playSnd(EFFECT, tt === TER.SNOW ? 'passoNeve' : tt === TER.SWAMP ? 'passoLama' : tt <= TER.SHOAL ? 'passoAgua' : 'step', .25); }
    if (now.lvl > heard.lvl) playSnd(EFFECT, 'level', 1);
    if (now.gold > heard.gold) playSnd(EFFECT, 'coin', .3);
    if (now.hp < heard.hp - 1) playSnd(EFFECT, 'hurt', .5);
    if (now.room !== heard.room) playSnd(EFFECT, 'door', .5);
  }
  heard = now;
}
// ---- músicas dos lugares: caverna e bar ----
function whereAmI() {
  if (typeof under === 'undefined') return ''; if (under === 1) return 'cave';
  if (under === 2) { const u = meUnit(), r = u && roomOf(u); return r && r.k === 'taverna' ? 'bar' : ''; }
  const u = meUnit(); if (!u || typeof cam === 'undefined') return '';
  const cx0 = cam.x / T, cy0 = cam.y / T; // luta perto do jogador: batalha
  if (units.some(w => w.hp > 0 && w.hit && G.t - w.hit < 60 && Math.hypot(w.x - cx0, w.y - cy0) < AUDIO_R)) return 'batalha';
  const j = G.mapas && G.mapas.porta && G.mapas.porta[1]; if (j !== undefined && Math.hypot(X(j) - cx0, Y(j) - cy0) < 14) return 'bruxa'; // floresta da bruxa
  const t = terAt(cx0 | 0, cy0 | 0); return t === TER.SNOW ? 'neve' : t === TER.SAND ? 'deserto' : '';
}
const BAR_TUNE = [523, 0, 659, 784, 880, 784, 659, 0, 587, 0, 698, 880, 784, 0, 659, 0, 523, 659, 784, 1047, 988, 880, 784, 0, 698, 659, 587, 659, 523, 0, 523, 0], BAR_BASS = [131, 196, 147, 220, 131, 196, 196, 131];
const CAVE_NOTES = [220, 262, 294, 311, 330];
// trilha de cada bioma e de batalha: cada passo toca uma nota e devolve quanto tempo dura
const BIOMA = {
  deserto: (t, n) => { const f = [294, 330, 370, 440, 494][n % 5]; if (n % 3 === 0) tone(f, .8, 'sine', .12, t, musG); if (n % 4 === 1) hiss(1.2, 800, .06, t, 'lowpass', musG); return .55; },
  neve: (t, n) => { const f = [1047, 1319, 1568, 1319, 880][n % 5]; if (n % 2 === 0) tone(f, 1.6, 'sine', .07, t, musG); tone(n % 8 === 0 ? 131 : 196, 1.4, 'sine', .15, t, musG); return .7; },
  bruxa: (t, n) => { const f = [220, 233, 262, 277, 330][n % 5]; slide(f, f * 1.12, .9, 'sine', .08, t, musG); if (n % 4 === 3) tone(f / 2, 1.2, 'triangle', .14, t, musG); return .9; },
  batalha: (t, n) => { const f = [147, 147, 175, 147, 196, 175, 147, 131][n % 8]; tone(f, .18, 'square', .05, t, musG); if (n % 2) hiss(.03, 3000, .06, t, 'highpass', musG); return .3; }
};
function placeMusic(place) {
  if (mt < AC.currentTime) mt = AC.currentTime + .05;
  while (mt < AC.currentTime + .5) {
    if (BIOMA[place]) mt += BIOMA[place](mt, mBar); else if (place === 'bar') { // alegre e saltitante
      const n = mBar % 32, step = .2, bass = BAR_BASS[n >> 2];
      if (BAR_TUNE[n]) tone(BAR_TUNE[n], step * 1.3, 'square', .14, mt, musG);
      tone(n % 2 ? bass * 2 : bass, step * .8, 'triangle', n % 2 ? .35 : .8, mt, musG); if (n % 4 === 2) hiss(.05, 6000, .25, mt, 'highpass', musG);
      mt += step;
    } else { // lenta, grave, com ecos e gotas
      if (mBar % 16 === 0) { tone(55, 7, 'sine', .9, mt, musG); tone(82.4, 7, 'sine', .4, mt, musG); }
      if (mBar % 4 === 0 && Math.random() < .8) { const f = CAVE_NOTES[Math.random() * CAVE_NOTES.length | 0]; [1, .4, .15].forEach((v, e) => tone(f, 1.6, 'triangle', .45 * v, mt + e * .34, musG)); }
      if (Math.random() < .09) slide(1500 + Math.random() * 700, 700, .09, 'sine', .25, mt, musG);
      mt += .45;
    }
    mBar++;
  }
}
