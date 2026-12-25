# Versão de teste na Cloudflare

Só neste branch. O Worker `sandbox-rpg` serve o jogo e repassa as salas (`/sala/<nome>`); o anfitrião roda o mundo.
Publica sozinho a cada envio ao branch de produção (Workers Builds). Configuração em `wrangler.jsonc`.
O link de teste aparece no painel do Worker, em Overview (termina em `.workers.dev`).
