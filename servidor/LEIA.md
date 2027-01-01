# Versão na Cloudflare

O Worker `sandbox-rpg` serve o jogo e repassa as salas (`/sala/<nome>`); o anfitrião roda o mundo.
Publica sozinho a cada envio ao branch de produção (Workers Builds). Configuração em `wrangler.jsonc`.
O link de teste aparece no painel do Worker, em Overview (termina em `.workers.dev`).

## Fora da Cloudflare (qualquer máquina com Node 22)
`node servidor/monta.mjs && npm install --prefix servidor && node servidor/node.mjs`
Usa o mesmo `sala.js`/`mundo.js`. Mundos salvos em `servidor/dados` (ou `DADOS=...`), porta em `PORT`. Na internet precisa de HTTPS na frente (a hospedagem costuma dar). Os mundos que estão hoje na Cloudflare não vão junto.
