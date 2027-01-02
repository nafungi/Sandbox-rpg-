// O mesmo servidor do jogo em qualquer máquina com Node, fora da Cloudflare.
// Uso: node servidor/monta.mjs && npm install --prefix servidor && node servidor/node.mjs
// PORT (8787) e DADOS (pasta onde os mundos ficam salvos, servidor/dados) vêm do ambiente.
// sala.js e mundo.js são os mesmos da Cloudflare; aqui só se imita o que ela oferece (WebSocket e armazenamento).
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { WebSocketServer } from 'ws';

const RAIZ = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DADOS = path.resolve(process.env.DADOS || path.join(RAIZ, 'servidor', 'dados'));

// A resposta 101 (WebSocket) só existe na Cloudflare.
const Resposta = globalThis.Response;
globalThis.Response = class extends Resposta { constructor(corpo, init) { if (init && init.status === 101) super(null); else super(corpo, init); } };
let proximo = null; // o WebSocket que acabou de chegar; sala.js e mundo.js o pegam logo no começo do fetch
globalThis.WebSocketPair = class {
  constructor() {
    const real = proximo; proximo = null;
    this[0] = null;
    this[1] = {
      accept() {},
      send: m => { if (real.readyState !== 1) throw Error('fechado'); real.send(m); },
      close: (c, r) => real.close(c, r),
      addEventListener: (tipo, f) => {
        if (tipo === 'message') real.on('message', (d, binario) => f({ data: binario ? d : d.toString() }));
        else real.on(tipo, f);
      }
    };
  }
};

const { default: worker, Sala } = await import('./sala.js');
await mkdir(DADOS, { recursive: true });
const objetos = new Map(), gravando = new Map();
const arquivo = (nome, chave) => path.join(DADOS, encodeURIComponent(nome) + '.' + chave);
const exportados = {
  Sala: {
    idFromName: n => n,
    get(nome) {
      let o = objetos.get(nome);
      if (!o) objetos.set(nome, o = new Sala({
        exports: exportados,
        storage: {
          get: async k => { try { return new Uint8Array(await readFile(arquivo(nome, k))); } catch (e) { if (e.code === 'ENOENT') return undefined; throw e; } },
          // grava num arquivo à parte e troca de nome: queda no meio não estraga o mundo salvo
          put: (k, v) => {
            const f = arquivo(nome, k), fila = (gravando.get(f) || Promise.resolve()).catch(() => {}).then(async () => { await writeFile(f + '.novo', v); await rename(f + '.novo', f); });
            gravando.set(f, fila); return fila;
          }
        }
      }));
      return { fetch: (req, init) => o.fetch(typeof req === 'string' ? new Request(req, init) : req) };
    }
  }
};
const ctx = { exports: exportados };

const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', mp4: 'video/mp4', webmanifest: 'application/manifest+json', ico: 'image/x-icon', woff2: 'font/woff2' };
const enderecoDe = req => new URL(req.url, (String(req.headers['x-forwarded-proto'] || 'http').split(',')[0]) + '://' + (req.headers.host || 'localhost'));

// Só os arquivos do jogo: nada de pastas escondidas, do servidor, dos testes ou dos mundos salvos.
async function arquivoDoJogo(url, res) {
  let nome; try { nome = decodeURIComponent(url.pathname); } catch (e) { return false; }
  if (nome === '/') nome = '/index.html';
  const alvo = path.join(RAIZ, path.normalize(nome)), partes = path.relative(RAIZ, alvo).split(path.sep), tipo = TIPOS[path.extname(alvo).slice(1).toLowerCase()];
  if (!tipo || !alvo.startsWith(RAIZ + path.sep) || alvo.startsWith(DADOS + path.sep) || partes.some(p => p.startsWith('.')) || ['servidor', 'tests', 'node_modules'].includes(partes[0])) return false;
  let corpo; try { corpo = await readFile(alvo); } catch (e) { return false; }
  // o jogo só procura o servidor sozinho em *.workers.dev; aqui a página avisa onde ele está
  if (partes.join('/') === 'index.html') corpo = corpo.toString().replace(/<head[^>]*>/i, h => h + '<script>window.SALA_CF=location.origin</script>');
  res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-cache' }); res.end(corpo);
  return true;
}

const servidor = createServer(async (req, res) => {
  try {
    const url = enderecoDe(req);
    if (req.method === 'GET' && url.pathname !== '/salas' && await arquivoDoJogo(url, res)) return;
    let corpo;
    if (req.method === 'POST') {
      const partes = []; let n = 0;
      for await (const p of req) { n += p.length; if (n > 1900000) { res.writeHead(413); return res.end(); } partes.push(p); }
      corpo = Buffer.concat(partes);
    }
    const r = await worker.fetch(new Request(url, { method: req.method, headers: { origin: req.headers.origin || '' }, body: corpo }), {}, ctx);
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error('http', e); if (!res.headersSent) res.writeHead(500); res.end(); }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1 << 20 });
servidor.on('upgrade', (req, socket, cabeca) => {
  const url = enderecoDe(req), origem = req.headers.origin || '';
  wss.handleUpgrade(req, socket, cabeca, ws => {
    ws.on('error', () => {});
    proximo = ws;
    worker.fetch({ url: url.href, method: 'GET', headers: new Headers({ origin: origem, upgrade: 'websocket' }) }, {}, ctx)
      .then(r => { if (r.status >= 400) ws.close(1008, 'recusado'); })
      .catch(e => { console.error('ws', e); ws.close(1011); });
    proximo = null;
  });
});

// Ao desligar ou atualizar, salva todos os mundos abertos.
let saindo = false;
const sair = async () => {
  if (saindo) return; saindo = true;
  for (const o of objetos.values()) if (o.jogo && o.jogo.m) await o.jogo.salvar();
  await Promise.allSettled([...gravando.values()]);
  process.exit(0);
};
process.on('SIGTERM', sair); process.on('SIGINT', sair);
servidor.listen(Number(process.env.PORT) || 8787, () => console.log('jogo em http://localhost:' + servidor.address().port));
