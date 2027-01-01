# Histórico de alterações — Mundo Sandbox

Registro compartilhado entre Pedro, Claude e ChatGPT. Entradas mais recentes primeiro. Registre código e documentação; distinga desenvolvimento, teste e publicação. Não registre segredos.

## 2027-01-01 — 1.314 proposta: correção da inicialização
- Autor: ChatGPT. Branch: chatgpt/fix-inicializacao-1314.
- Confirmado na versão 1.313 do link principal: `ReferenceError: moradorBalao is not defined` interrompe o laço; mapa e minimapa vazios, comando de atributo não processado.
- Correções: aguardar DOMContentLoaded antes de iniciar; mover a regra do balão para fase6.js; proteger a chamada de desenho; corrigir endereço principal no AGENTS.md.
- Testes: `node --test tests/boot.test.cjs` (3 falhas antes, 4/4 testes passam depois); geração e sintaxe do módulo do servidor; simulação local com inteligência 19 → 20, pontos 2 → 1, restauração JSON do mundo bem-sucedida.
- Limitações: navegador local indisponível; o jogo corrigido ainda precisa de teste visual em preview e no iPhone. WebSocket real e deploy não testados nesta mudança.
- Publicação: proposta em branch de revisão; sem merge/deploy por ChatGPT.

## 2027-01-01 — Coordenação entre IAs
- Autor: ChatGPT.
- Documentação: proposta de regras compartilhadas de desenvolvimento em AGENTS.md e deste histórico.
- Referência: na data da verificação, `main` e `claude/project-thread-7sfpta` declaravam a versão 1.313; a URL pública `/version.json` retornava 1.309.
- Testes: leitura das branches e da versão pública; nenhum teste de funcionalidade, integração ou desempenho foi realizado nesta mudança documental.
- Publicação: pendente de revisão e merge; nenhuma alteração na engine, configuração de produção ou dados persistentes.

## Modelo para novas entradas
- Data, autor/IA e versão (quando aplicável):
- Resumo e áreas/arquivos alterados:
- Testes executados e resultado:
- Limitações ou pendências:
- Branch/PR e situação de publicação:
