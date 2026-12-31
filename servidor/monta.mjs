// Junta os arquivos do mundo (sem telas) num módulo para o servidor. Roda no deploy (wrangler.jsonc "build").
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('..', import.meta.url);
const html = readFileSync(new URL('index.html', raiz), 'utf8');
const FORA = new Set(['peerjs.min.js', 'webroom.js', 'ui.js', 'insideui.js', 'mundoui.js', 'fase6ui.js', 'hudmove.js', 'ping.js', 'testes.js', 'capa.js', 'criar-ui.js']);
const arquivos = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]).filter(f => !FORA.has(f));
const corpo = arquivos.map(f => `// ==== ${f}\n${readFileSync(new URL(f, raiz), 'utf8')}`).join('\n;\n');
const base = readFileSync(new URL('base.txt', import.meta.url), 'utf8');
writeFileSync(new URL('mundo.gen.mjs', import.meta.url), base.replace('/*MUNDO*/', () => corpo));
console.log('mundo.gen.mjs:', arquivos.length, 'arquivos');
