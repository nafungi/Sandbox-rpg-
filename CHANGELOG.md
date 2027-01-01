# Histórico de alterações — Mundo Sandbox

Registro compartilhado entre Pedro, Claude e ChatGPT. Entradas mais recentes primeiro. Registre código e documentação; distinga desenvolvimento, teste e publicação. Não registre segredos.

## 2027-01-01 — 1.320 (proposta): visual e controles da aventura
- Autor: ChatGPT. Branch: chatgpt/feat-visual-controles-1320, baseada na main 1.318, independente do PR #325 (NPCs, 1.319). Se ambos forem aprovados, reconciliar versionamento e CHANGELOG na integração; não sobrescrever alterações do Claude.
- HUD: paleta roxa/dourada da hub, molduras, ação principal destacada, chat no topo e editável até em partida solo para configurar. Grupo abaixo das barras; perfis de posição, escala, opacidade, visibilidade e lado por orientação (migração dos ajustes antigos sem mudar saves). Menu fixo, rolável, fechamento alcançável; código de sala não duplicado no botão. Retirada a movimentação do painel de configuração para permitir rolagem.
- Inventário/equipamentos: agrupamento dos atributos e equipamentos, grade de mochila, detalhe e seleção destacados; árvore com estados claros de progresso, bloqueio, seleção e disponibilidade. Sem alterar preços, atributos ou progressão.
- Testes: 15/15 Node, incluindo migração/perfis, chat editável, menu e estados de habilidade; sintaxe JS e geração/sintaxe do servidor aprovadas. Sem teste visual ou gestos em iPhone físico, multiplayer real ou alteração de saves de produção; navegador local não dispõe de executável Chromium.
- Situação: PR em branch separada, aguardando revisão e aprovação; não mergeado nem publicado. Main e branch claude/project-thread-7sfpta declaram 1.318. Verificação direta de /version.json em 2027-01-01: principal claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev e main-sandbox-rpg.microsftpedro18.workers.dev — 1.318; sandbox-rpg.microsftpedro18.workers.dev e claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev — 1.309.

## 2027-01-01 — 1.318: LOD na simulação (longe dos jogadores)
- Autor: Claude. Branch: claude/perf-lod.
- sim.js: unidades em paz a mais de 32x24 casas de todos os heróis (e do Deus convidado) rodam o tick completo 1 vez a cada 6; nos outros, só idade, fome, cura, passo e trabalho. Longe, a busca por briga passa de 0,3 s para 0,6 s. Sem ninguém olhando, nada muda. Nenhum campo novo no save. VERSAO e version.json em 1.318.
- Testes: node --test tests/*.cjs (11/11); geração do módulo com o motor da claude/project-thread-7sfpta e tests/server-smoke.mjs aprovados. Mesmo estado salvo, com e sem LOD, na nuvem: 378-388 un 4,22 para 3,76 ms/tick; 546 un 6,74 para 6,54; 569 un 7,93 para 7,40; 1549 un 38,6 para 29,6. Após 4000 ticks, 554-567 unidades sem LOD e 567-594 com LOD (4 execuções cada): um pouco mais de sobreviventes.
- Limitações: ganho pequeno em mundos normais; celular (FPS), multiplayer real com vários jogadores e jogo manual não testados.
- Situação: PR #319 mergeado em main em 2027-01-01 (4b74ef0); workflow Atualizar link do servidor concluído com sucesso; main e claude/project-thread-7sfpta declaram 1.318.
- Verificação independente de ChatGPT em 2027-01-01: consulta direta aos quatro /version.json confirmou 1.318 no link principal `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` e em `main-sandbox-rpg.microsftpedro18.workers.dev`; os antigos `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` continuam 1.309. Revisados os diffs dos PRs #318 e #319; não repetidos os benchmarks nem testados FPS, saves ou partidas reais nesta verificação. Redução observada no benchmark de Claude: cerca de 3% a 11% na carga normal, 23% na carga artificial de 1549 unidades; não equivale à redução de ping nem garante fluidez no celular. Nenhuma mudança de código ou infraestrutura por ChatGPT nesta conferência.

## 2027-01-01 — Medição de desempenho (sem mudança no jogo, sem nova versão)
- Autor: Claude. Branch: claude/perf-medicao.
- Novo tests/medir.mjs: mede tempo de tick, funções mais caras e bytes de rede usando o motor do servidor. Rodar onde existir servidor/monta.mjs (hoje a branch claude/project-thread-7sfpta): node servidor/monta.mjs && node tests/medir.mjs.
- Resultado na nuvem (não é celular), motor da 7sfpta em d7e314c, 1 jogador: 361 unidades 3,0 ms/tick; 563 unidades 7,9 ms; 581 unidades 8,1 ms; 1557 unidades (carga artificial) 32,7 ms, p95 38 ms, máximo 153 ms (orçamento 50 ms). live() é 80 a 85% do tempo do tick; think() menos de 4%. Rede 13 a 15 KB/s por jogador antes de compressão, quase constante.
- Testes: o script rodado até o fim; tests/server-smoke.mjs aprovado no mesmo motor.
- Limitações: FPS/desenho no celular, latência real e vários jogadores não medidos.
- Situação: PR #318 mergeado em main com aprovação do DAS em 2027-01-01. Antes do merge: Versões em /version.json em 2027-01-01: 7sfpta e main-sandbox 1.317; sandbox-rpg e 9dcp2j 1.309.

## 2027-01-01 — 1.317: correções de comandos e controles
- Autor: ChatGPT. Branch: chatgpt/fix-controles-comandos-1317.
- Corrige protocolo multiplayer: IDs textuais de ofício, pet, montaria, ordem e códigos preservados; dados de ofícios selecionados enviados ao cliente, cache da aba passa a considerar seleção; validações de ouro e proximidade permanecem no motor.
- Compra de balão: corrige apenas envio do ID textual. A transferência da função Santos para o motor foi bloqueada na revisão de segurança do conector; permanece pendente e a compra no servidor não está resolvida.
- Editor de controles compacto com ajuste explícito de tamanho individual, opções secundárias recolhíveis e nomes legíveis; layout do grupo deslocado para baixo das barras, chat central inferior. Estética roxa/dourada preservada.
- Testes locais: 11/11 Node para as mudanças enviadas; testes de processamento de comandos convidados (inclusive duplicidade), escolha/soltura de ofício e compra de pet; sintaxe JS e geração/sintaxe do servidor aprovadas. Teste visual móvel, multiplayer simultâneo real e carga de late game pendentes.
- Publicação (verificação de 01/01/2027): PR #314 mergeado em main (5064b89e), por solicitação explícita de Pedro. 11/11 testes Node repetidos, geração e sintaxe do servidor aprovadas. Prévia 1.317 testada em `https://7aca7d21-sandbox-rpg.microsftpedro18.workers.dev/` (96860de): partida isolada, editor compacto, Agir selecionado e tamanho de 100 para 105, Pronto fechou, Ferreiro escolhido e contador 0/3 → 1/3; console sem erros. Nova prévia `https://ffc39e35-sandbox-rpg.microsftpedro18.workers.dev/` (7834f4e) mostrou 1.317 e editor compacto. Workflow de sincronização concluído (f7e2af22), builds Cloudflare de main e branch do servidor concluídos com sucesso. Navegador confirmou 1.317 no link principal `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` (hub mostrou Continuar Noel, mago nível 6; não alterei o save) e em `main-sandbox-rpg.microsftpedro18.workers.dev`. Os endereços antigos `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` permanecem em 1.309 nesta verificação. Compra de balão no servidor, teste multiplayer simultâneo real, iPhone físico, dash e desempenho de late game ainda pendentes; não declarar resolvidos.
- Próximas fases: mestres de ofício com diálogo (nova funcionalidade); reproduzir e medir dash; medir FPS e tempo de tick, bytes por segundo/latência, trocar difusão global de unidades por interesse por jogador (chunks), reduzir frequência de simulação distante sem descarregar saves, priorizar combate e comandos. Nenhuma mudança de infraestrutura/custos.

## 2027-01-01 — 1.316: Forja do herói e padrão visual
- Autor: ChatGPT. Branch: chatgpt/feat-forja-1316.
- Criação de personagem em três etapas (povo, classe, identidade/especial), cards de quatro povos e sete classes com sprites e ícones existentes, comparação dos atributos-base, descrição das habilidades, nome opcional na aventura solo e sorteios preservados. Rei do Mal e Criador não são obrigados a passar pelas etapas do herói.
- Identidade visual da hub estendida à criação, molduras do HUD e painéis principais (personagem/mochila, opções, configurações, criações); sem alterar mapa, valores de combate, saves, controles ou infraestrutura.
- Testes locais: 9/9 testes Node, sintaxe de ui.js e geração/sintaxe do servidor aprovadas.
- Verificação de prévia (01/01/2027): Cloudflare publicou `https://00260dd1-sandbox-rpg.microsftpedro18.workers.dev/` para o commit 97d19f6. Teste no navegador desktop: hub exibiu 1.316; Nova aventura abriu Povo → Classe → Herói; selecionar Elfo e Mago atualizou atributos e habilidades; sorteio especial reduziu contador de 3 para 2 e permitiu voltar à habilidade anterior; nome "Teste Forja" foi aceito e a aventura iniciou, com o personagem dos Elfos, HUD, habilidade especial Barreira e habilidade principal de mago. Sem alteração de saves de Pedro.
- Limitações: não testado em viewport móvel, iPhone físico ou multiplayer real; refinamento detalhado de inventário, combate e demais painéis será feito em fases.
- Publicação (verificação de 01/01/2027): PR #313 mergeado em main (0d62044d), com aprovação explícita de Pedro. Workflow de sincronização do link de servidor concluído com sucesso. Navegador confirmou 1.316 no link principal `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` e em `main-sandbox-rpg.microsftpedro18.workers.dev`; hub principal mostrou Continuar Noel, nível 6. Os links `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` confirmados em 1.309.

## 2027-01-01 — 1.315: nova hub inicial
- Autor: ChatGPT. Branch: chatgpt/feat-hub-1315.
- Hub: identidade pixel art original preservada; logotipo e contraste refinados; botões com ícones e descrições; cartão do personagem salvo (classe, nível, vila); atalhos de carregar, opções, guia, instalação e novidades.
- Fluxo: continuar retorna à partida restaurada sem criar um personagem novo; seleção do modo não se repete; criação em duas etapas; aviso e confirmação antes de substituir o autosave. Sem novos serviços, dependências ou mudanças no servidor.
- Testes locais: 8/8 testes Node (incluindo inicialização, cartão de save, continuar e etapas); geração e sintaxe do módulo de servidor aprovadas.
- Verificação visual de prévia (01/01/2027): Cloudflare gerou `https://fdc586b4-sandbox-rpg.microsftpedro18.workers.dev/` para o commit c6a151c; hub carregou e mostrou os modos, novos atalhos e versão 1.315. Partida principal e iPhone físico ainda não testados nesta atualização; multiplayer simultâneo pendente.
- Publicação (verificação de 01/01/2027): PR #311 mergeado em main (0f4ad826) com aprovação explícita de Pedro. GitHub Actions e build Cloudflare concluídos; branch de servidor sincronizada (91b6d2e2). Hub 1.315 aberta no link principal. O botão Continuar retomou Noel, mago nível 6, com 580 de ouro e mapa renderizado; nenhum erro do jogo no console. IPhone físico e multiplayer simultâneo ainda pendentes.
- Versões verificadas em /version.json: `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` (principal) e `main-sandbox-rpg.microsftpedro18.workers.dev` — 1.315; `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` — 1.309.

## 2027-01-01 — 1.314: correção da inicialização
- Autor: ChatGPT. Branch: chatgpt/fix-inicializacao-1314.
- Confirmado na versão 1.313 do link principal: `ReferenceError: moradorBalao is not defined` interrompe o laço; mapa e minimapa vazios, comando de atributo não processado.
- Correções: aguardar DOMContentLoaded antes de iniciar; mover a regra do balão para fase6.js; proteger a chamada de desenho; corrigir endereço principal no AGENTS.md.
- Testes: `node --test tests/boot.test.cjs` (3 falhas antes, 4/4 testes passam depois); geração e sintaxe do módulo do servidor; simulação local com inteligência 19 → 20, pontos 2 → 1, restauração JSON do mundo bem-sucedida.
- Teste publicado: em 01/01/2027, mapa visível e inteligência 19 → 20, pontos 6 → 5 no preview principal; sem erros do jogo no console. iPhone físico e WebSocket real não testados.
- Publicação: PR #309 mergeado em main (964f6920), sincronização do servidor concluída, build da Cloudflare concluído e preview principal confirmado em 1.314. O endereço sem prefixo ainda retornava 1.309 naquela verificação.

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
