# Histórico de alterações — Mundo Sandbox

Registro compartilhado entre Pedro, Claude e ChatGPT. Entradas mais recentes primeiro. Registre código e documentação; distinga desenvolvimento, teste e publicação. Não registre segredos.

## 2027-01-02 — 1.333 (em PR): habilidade inicial sorteada
- Autor: Claude (pedido de DAS). PR #354.
- personagens.js: sai a escolha da habilidade inicial; ela é sorteada ao criar o personagem e fica fixa. Personagens que já têm habilidade continuam com ela.
- Testes: node --test tests/*.cjs 47/47; personagens-browser.mjs e personagens-integracao.mjs OK. Não testado em iPhone real.
- Publicação: aguarda autorização do DAS.
- Aba Desenho (pedido de DAS): mostra o código do corpo inteiro e tem 8 cores livres com seletor, para pintar o personagem todo.

## 2027-01-02 — 1.332: revisão do criador e da seleção de personagens
- Autor: Claude (pedido de DAS). Branch: claude/project-thread-x5shne.
- Herói no jogo: o desenho 16×16 saía maior que os outros bonecos e sem andar. Agora usa o molde de cada povo, no mesmo tamanho, com quatro quadros de andar; cabelo (9), barba, cores de pele/cabelo/olhos/roupa/calça, altura e armadura aparecem no mapa.
- Editor: abas Herói, Aparência e Desenho, botões no lugar das listas, paletas de cor, prévia andando, Cancelar/Salvar fixos, avisos na tela em vez de alert. Seleção com três pedestais.
- Multiplayer: a aparência vai ao entrar na sala e é repassada aos outros (net.js; player.js valida). Convidado manda só até o mundo carregar.
- Saves: mesma chave sandbox-herois-v1. O campo `pixels` antigo é preservado; desenho 16×16 feito à mão continua valendo (reduzido no mapa) até o jogador trocar. Perfil que nunca escolheu cor passa a usar as cores do povo.
- Progressão: renomear não reinicia mais o nível; trocar povo ou classe pede confirmação; carregar um mundo antigo não rebaixa o perfil. Um mundo já começado mantém o nome antigo e para de alimentar o perfil renomeado.
- Testes: node --test tests/*.cjs 46/46; personagens-browser.mjs e personagens-integracao.mjs (Chromium, tela de celular) OK; junção de teste com claude/project-thread-7sfpta sem conflito, monta.mjs + node --check + server-smoke OK; multiplayer entre duas páginas com sala simulada (anfitrião no navegador): os dois veem o herói um do outro.
- Não testado: iPhone/Safari real; sala real na Cloudflare (mundo no servidor) com dois aparelhos.
- Publicação: DAS autorizou merge e publicação em 2027-01-02 ("Pode subir", PR #353). PR #353 mergeado (e1a42d6) e sincronização do servidor concluída. Conferido em 2027-01-02, cerca de 11:36 UTC: claude-project-thread-7sfpta e main-sandbox-rpg em 1.332; sandbox-rpg e claude-project-thread-9dcp2j seguem em 1.328; o artefato não foi atualizado. Antes, cerca de 11:25 UTC, main-sandbox-rpg e claude-project-thread-7sfpta respondiam 1.331.

## 2027-01-02 — 1.331: personagens permanentes e seleção visual
- Autor: ChatGPT, autorizado por Pedro. PR #350 integrado ao main, release 1.331 em preparação.
- Substitui a forja antiga nas telas Nova aventura e Multiplayer para heróis por seletor visual de três personagens de corpo inteiro, com anterior/próximo, destaque central e slots vazios. Exige criar um perfil antes de iniciar, sem criar personagem automaticamente por mundo.
- Editor: modelo de corpo inteiro com cabeça, braços, pernas, cabelo, barba, cores, altura, raça, classe, habilidade inicial e desenho manual com desfazer/modelo base/espelho. Persistência em sandbox-herois-v1 sem alterar chaves de saves de mundo.
- Corrige o risco de atualização de um perfil com identidade diferente; progressão solo existente e autoridade de salas multiplayer mantidas. Alterar nome/raça/classe redefine progressão do perfil para impedir importação indevida.
- Testes: GitHub Actions concluído com sucesso; 43/43 testes Node, verificação de sintaxe, Chromium móvel para seleção/edição/persistência e teste integrado no HTML real: abrir Nova aventura, confirmar forja antiga oculta, criar perfil e verificar seleção. Limitações: o jogo ainda não sincroniza sprites entre convidados nem transfere equipamentos/progressão entre servidores; não há teste Safari físico. Release 1.331 integrada no main (PR #351), sincronização da branch claude/project-thread-7sfpta concluída com sucesso. Checagem HTTP externa em 2027-01-02 às 11:14–11:15 UTC: links claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev e main-sandbox-rpg.microsftpedro18.workers.dev ainda em 1.330 (cinco tentativas). Publicação 1.331 NÃO confirmada; teste externo repetido em andamento. Não afirmar deploy concluído sem nova confirmação.

## 2027-01-02 — 1.330 (em PR): cerca de 20% menos árvores
- Autor: Claude (pedido de DAS). Branch: claude/feat-menos-arvores.
- society.js (ralearMata): tira árvores uma vez por mundo, inclusive dos já salvos (42% das casas sorteadas perto de vilas e construções, 21% no resto). sim.js: nessas casas a mata não volta a nascer sozinha. Não dá para desfazer num mundo já aberto.
- Medido no motor do servidor (3 mundos novos, antes → depois): início 2592–2674 → cerca de 1920–2220 árvores; após 15 min 4140/3515 → 2960/3173. Mundo salvo: 3360 → 2796 e 3557 → 2725, mesmas unidades, reabrir não tira mais.
- Testes: node --test tests/*.cjs 31/31; server-smoke OK com o patch sobre a branch do servidor. Não testado em celular; ganho de desempenho não medido.
- Situação: aprovado por DAS para publicar em todos os mundos, inclusive salvos (PR #349).

## 2027-01-01 — 1.329: três perfis de herói e melhorias do Criador de Pixels
- Autor: ChatGPT, com aprovação explícita de Pedro para integrar/publicar. PR #345 (personagens) e #346 (criador) mergeados no main; release 1.329 nesta proposta.
- Hub e Forja: três perfis de personagem no armazenamento local, independentes dos três saves de mundo já existentes. Editor pixel 16×16 com cores, desenho e persistência; sprite personalizado do herói local; migração não destrutiva do herói legado. Progressão básica (nível, XP, atributos e habilidades) reaproveitada entre mundos solo, sem carregar ouro, equipamentos ou progresso de missões locais. Salas multiplayer seguem com progressão autoritativa do anfitrião: ainda não há transferência completa nem compartilhamento de aparência com outros jogadores. Os perfis são locais ao navegador, não sincronizados entre dispositivos.
- Criador: ajuda contextual e atalhos; criatura criada pode explodir ao morrer com raio de 1–4 e dano de 1–30, limites de Aventura, dano em área e reações em cadeia processadas pelo anfitrião. Criações antigas permanecem válidas.
- Testes antes da release: PR #345 CI aprovada, 36/36 testes Node, sintaxe de ui.js/render.js e teste Chromium com viewport móvel para editar/salvar/recarregar perfis; PR #346 CI aprovada, 35/35 Node, sintaxe de criar.js, criar-ui.js, mundo-cria.js, sim.js, geração do servidor e server-smoke. Não houve teste real multiplayer com dois aparelhos ou teste Safari iPhone físico; mudanças combinadas ainda requerem confirmação de publicação/integração no servidor.
- Publicação verificada em 2027-01-01 (horário de Brasília), após os merges #345, #346 e release #347: main em 1.329, workflow de sincronização com claude/project-thread-7sfpta concluído com sucesso, branch do servidor em 1.329. Teste HTTP externo em GitHub Actions, sem cache, às 2027-01-02 02:10 UTC: claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev e main-sandbox-rpg.microsftpedro18.workers.dev ambos retornaram {"v":"1.329"}; sandbox-rpg.microsftpedro18.workers.dev e claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev ainda retornaram 1.328. Confirmado version.json, não teste manual de partida iPhone ou de uma sala multiplayer online. PR documental posterior registra a publicação.

## 2027-01-01 — Marca do alvo de volta e ataque pelo alvo marcado
- Autor: Claude (pedido de DAS). Branch: claude/alvo-visual. PR 339, não mergeado.
- render.js: alvo visível na tela ganha de volta a marca vermelha de cantos (sinalizador antigo). A seta na borda continua para alvo fora da tela.
- player.js: o golpe ('Agir', Espaço/J e o botão) ataca primeiro o alvo marcado, se estiver ao alcance. Antes atacava sempre o mais próximo, o que podia não ser o marcado.
- Testes: node --test tests/*.cjs (29/29); servidor 7sfpta (worktree temporária): monta.mjs gera 51 arquivos, mundo.gen.mjs com sintaxe OK, server-smoke OK.
- Não testado: no navegador (PC e celular), atacar animal e monstro com o alvo marcado.
- Situação: PR 339 aberto, sem publicação.

## 2027-01-01 — Aprovação de criações de convidados (sem mudança de versão)
- Autor: Claude (pedido de DAS, opção "Tela de aprovar ou recusar"). Branch: claude/aprovar-criacao-convidado, empilhada sobre claude/fix-config-mobs (PR 322). PR a abrir, não mergeado.
- mundo-cria.js: o pedido de convidado para criar vai para uma fila do anfitrião, em vez de entrar direto. Botão "Pedidos (n)" no Configuração abre a lista com Aprovar e Recusar. Aprovar usa as regras da Aventura; recusar avisa o convidado. Com "Convidados podem criar" desligado, o pedido continua recusado com aviso (como no PR 322). A fila zera ao sair da sala.
- Testes: node --test tests/*.cjs (11/11); node --check mundo-cria.js; servidor 7sfpta (worktree temporária): monta.mjs gerou 51 arquivos, mundo.gen.mjs com sintaxe OK, tests/server-smoke.mjs OK.
- Investigação do pedido que não chegava (DAS: com "Convidados podem criar" ligado, nada chega ao anfitrião): o transporte foi testado com o webroom.js real e um relé que imita servidor/sala.js (tests em /tmp, não versionados): a mensagem CG chega ao anfitrião com o id do convidado. Os descartes silenciosos em criaRecebe (convidado sem herói vivo, criação recusada pelo validador, erro de leitura) agora avisam o convidado e o anfitrião com o motivo. Causa exata ainda não reproduzida no jogo.
- Não testado: a tela de pedidos no navegador, aprovar/recusar com convidado real, celular.
- Situação: PR a abrir; nenhuma publicação. Versão não alterada.

## 2027-01-01 — 1.328: fila de sincronização multiplayer
- Autores: ChatGPT e Claude (PR #331, otimização das unidades, integrado à proposta 1.328 mantendo o histórico). Branch: chatgpt/fix-fila-1328. PR #342 mergeado em main (526946a); PR #331 do Claude também consta como mergeado.
- net.js: filas independentes de mapas por convidado com rodízio e deduplicação, fragmentos maiores no servidor, atualização de jogadores/unidades prioritária, limpeza de fragmentos por mensagem, atualização individual imediata na prontidão e preservação do cache ao receber novo convidado. Integra a otimização do Claude de unidades próximas/longínquas e retransmissão. Protocolo e saves preservados; sem novos serviços.
- Testes ChatGPT: node --test tests/*.cjs (31/31); gerador (51 arquivos), sintaxe e server-smoke OK. tests/rede-fila.mjs: com 8 convidados simulados, versão 1.326 acumulou até 376 pacotes, terminou com 213 pendentes e só 3 mapas completos em 5,7 s; 1.328 teve pico de 1 na fila normal, terminou vazia, 8 mapas completos em 3,66 s, primeiro P enviado a todos em 407 ms. Com 2 convidados, mapas completos em 959 ms. Ambiente local, sem latência WAN; o tráfego agregado do teste aumentou porque a entrega foi concluída (não é evidência de economia de banda).
- tests/rede.mjs (Claude, repetido com integração): 466 e 567 unidades, média 0 sumidas; 1520 unidades, média 6, máximo 12; 2762 unidades, média 13, máximo 22. Ainda há perdas temporárias no extremo. Teste com 1 convidado simulado. Não houve teste WebSocket real em iPhone nem medição de ping de combate nesta rodada.
- Publicação verificada em 2027-01-01 (horário de Brasília): main e branch claude/project-thread-7sfpta no GitHub em 1.328; workflow Atualizar link do servidor concluído com sucesso, commit de sincronização 99bac316. Cloudflare: main-sandbox-rpg.microsftpedro18.workers.dev em 1.328; link principal claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev confirmado em 1.328 após a espera da Cloudflare; sandbox-rpg.microsftpedro18.workers.dev e claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev em 1.323. Publicação principal confirmada pelo version.json e abertura da hub exibindo 1.328. Tela multiplayer aberta na versão anterior; lista sem medição disponível. Ping WebSocket e iPhone ainda pendentes. PR documental #343 mergeado; esta atualização registra a confirmação posterior.

## 2027-01-01 — 1.326: correções de multiplayer e aprovação de criações
- Autor: Claude (pedido de DAS: "só sobe"). Branch: claude/versao-1-326.
- Inclui: PR 322 (Configuração, mobs, aviso de criação desligada, morte de mob direto), já no main. Versão sobe de 1.325 para 1.326 em index.html (VERSAO e texto do menu) e version.json.
- Testes: node --test tests/*.cjs (29/29) na branch do servidor; servidor gera e smoke OK.
- Situação: PR com a versão; publicação conferida depois do merge pelos links (version.json).

## 2027-01-01 — Correções de Configuração, mobs e criação de convidados (sem mudança de versão)
- Autor: Claude (pedido de DAS). Branch: claude/fix-config-mobs. PR: a abrir para main, não mergeado.
- ui.js: com sala aberta, o botão "Jogar online" some (o código já aparece na linha da sala), o que evitava o "Sala CCRU" duplicado. Configuração gira sem travar: ao girar, o painel fecha e volta ao canto. Card da unidade mostra o botão de ataque/foco também para monstros (ele sumia).
- style.css: o painel Configuração deixa de bloquear a rolagem no toque (touch-action), para alcançar Ranking e Controles da tela.
- sim.js / net.js: o anfitrião avisa quando um bicho morre (mensagem 'D'); o convidado o remove na hora, em vez de esperar ~9 s.
- mundo-cria.js: convidado que tenta criar com "Convidados podem criar" desligado recebe aviso do anfitrião; o anfitrião vê um aviso. Antes, o pedido era descartado em silêncio.
- Testes executados: node --test tests/*.cjs (11/11 passaram); node --check em ui.js, net.js, sim.js, mundo-cria.js; na branch de servidor 7sfpta (worktree temporária com estes arquivos): servidor/monta.mjs gerou 51 arquivos, mundo.gen.mjs com sintaxe OK, tests/server-smoke.mjs OK. Smoke de simulação (t2.js) falha com "perigosTick is not defined" também sem as mudanças (harness desatualizado), não executado como teste válido.
- Não testado: celular (girar a tela, toque no painel, morte de mob com vários jogadores) e multiplayer real entre duas contas.
- Segunda rodada (DAS: mobs ainda demoram a sumir após morrer): o aviso de morte ('D') ia pela fila de pacotes, atrás de atualizações antigas. Agora sai direto, e o convidado ignora pacotes antigos de um bicho que acabou de morrer (3 s). Testes: node --test (24/24); servidor 7sfpta gera e smoke OK. Não testado no navegador.
- Pendências: (1) o pedido de criação do convidado ainda não aparece para o anfitrião aprovar: hoje só é aceito se "Convidados podem criar" estiver ligado; falta decidir se deve haver tela de aprovar/recusar. (2) A causa exata do painel que não abria após girar não foi reproduzida; a correção é defensiva. (3) Versão não alterada; subir quando for publicar.
- Situação da publicação: nenhuma. Nenhum link publicado foi alterado.
## 2027-01-01 — 1.320 (proposta integrada): interface, HUD e grupo
## 2027-01-01 — 1.323 (integração autorizada): orientação, áudio e indicadores de aliados
## 2027-01-01 — 1.325 (em PR): meu herói não volta mais para trás no online
- Autor: Claude. Branch: claude/fix-heroi-volta. Pedido de DAS: no online o herói anda e volta; no solo está bom.
- Causa: o convidado anda antes do servidor confirmar e era puxado para a posição antiga quando a rede travava, quando o servidor ficava mais lento ou quando o jogo no servidor era mais lento que o previsto (ou havia parede lá).
- net.js (guestSmooth): posição do servidor que está no caminho recente do herói é tratada como atraso; o ritmo previsto se ajusta ao medido no servidor; quem se adiantou demais anda mais devagar em vez de voltar; parado, só corrige depois que o servidor também parou. Servidor, protocolo e saves não mudam.
- Simulação (tests/heroi.test.cjs, 10 s andando), casas voltadas antes → depois: travadas de 0,8 s 2,5 → 0; travadas de 1,5 s 6,3 → 3,7 (agora num puxão só); servidor 20% mais lento 5,0 → 0,6; 40% mais lento 9,9 → 0,6; bloqueio no servidor 22 → 5,5. Rede estável: 0 antes e depois.
- Testes: node --test tests/*.cjs 29/29; server-smoke OK com o módulo gerado na branch do servidor; wrangler dev com 2 navegadores (andando em 3 direções voltou 0 a 0,18 casa, sem erros).
- Pendente: travada de rede acima de ~1 s ainda pode dar um puxão; NÃO testado em celular real. Versão 1.324 está reservada pelo PR #331.
- Situação: aprovado por DAS ("Pode subir") para merge e publicação em 2027-01-01 (PR #336).

## 2027-01-01 — Monstros do Rei voltam a fazer o domínio crescer (sem nova versão)
- Autor: Claude. Branch: claude/monstros-dominio. Pedido de DAS.
- Causa: o LOD (perf-lod, PR 319) fazia os monstros do Rei longe dos heróis pensarem só a cada 6 ticks, e a conquista de terra (society.js, u.mal) só roda no pensamento completo. Com isso o domínio quase parou.
- sim.js lodLeve(): unidades com u.mal (monstros do Rei) voltam ao tick completo, como chefes e lendários.
- Testes: node --test tests/*.cjs 29/29. Não medi a velocidade do domínio antes e depois.
- Versão: não alterada.
- Situação: PR aberto para revisão; não mergeado, não publicado.

## 2027-01-01 — Rei do Mal: mais invocados e mais pontos (sem nova versão)
- Autor: Claude. Branch: claude/equilibrio-rei-invocados. Pedido de DAS.
- eventos.js: limite de invocados do rei (callMax) × 1,5; ganho de pontos do Rei do Mal (ganho()) × 1,7, arredondado; bônus por campeão derrotado de +40 para +68 (mesma regra de pontos).
- Não alterado: tamanho de cada horda (5 × nível de domínio), custos de criaturas e teto de pontos.
- Testes: node --test tests/*.cjs 24/24. Sem simulação de ritmo do domínio depois da mudança (não medido).
- Versão: não alterada.
- Situação: PR aberto para revisão; não mergeado, não publicado.

## 2027-01-01 — Botões da tela inicial e confirmação pixel (sem nova versão)
- Autor: Claude. Branch: claude/fix-botoes-criacao-icones. Pedido de DAS (PR com captura de celular).
- index.html: a linha de Continuar/Começar recebe a classe `acoes`; style.css fixa a grade de 6 colunas com essa classe (antes dependia de `:has`, que alguns navegadores móveis não têm). Os seis ícones cabem em uma fileira em 320 e 390 px. Texto de Começar aventura reduzido.
- ui.js: o confirm() nativo ao começar nova partida virou pixConfirm(), um modal no estilo pixel do jogo (Cancelar / Começar; Esc cancela). Depois de confirmar, o envio é refeito com window.novaOK.
- Testes: node --test tests/*.cjs 11/11; medição da linha de botões em Chromium (Playwright) a 320 e 390 px; modal aberto e resolvido em Chromium. Fluxo completo de "Começar aventura" com save existente NÃO testado.
- Versão: não alterada (1.323 em index.html e version.json da main).
- Situação (verificação de 2027-01-01, 21:10 UTC): PR 321 mergeado na main em 073aabe por aprovação de DAS. Links conferidos com version.json sem cache: main-sandbox-rpg 1.323, claude-project-thread-7sfpta 1.323, sandbox-rpg 1.309 e claude-project-thread-9dcp2j 1.309 (esses dois ainda não receberam o fast-forward da main; pendente de autorização de DAS). Workflows de Pages e de Atualizar link do servidor concluídos com sucesso.

## 2027-01-01 — 1.323 (integração autorizada): orientação, áudio e indicadores de aliados

## 2027-01-01 — 1.323 (publicada): orientação, áudio e indicadores de aliados
- Autor: ChatGPT. Pedro aprovou publicação dos PRs #328 (1.321) e #329 (1.322); integração conjunta com correção do bug da hub mostrado no iPhone. A hub e criação seguem orientação física, independentemente da rotação manual de jogo; a preferência de rotação é mantida na partida. Hub preenche o app sem recorte e oculta controles por trás.
- Setas verde-água nas bordas da tela para jogadores aliados fora da vista, agrupa direções próximas e mantém os três campos originais do protocolo de grupo; não marca NPCs nem outras camadas.
- Trilha instrumental acústica original em loop e efeitos de moedas, compras, poções, fabricação/forja e espada. Dois MP3 gerados com Sound (~344 KB), carregamento sob demanda, volumes/grupos existentes e fallback sintetizado. Sem alterações nos saves, dependências ou serviços.
- Validação: 24/24 Node nas duas variantes, geração e sintaxe do servidor; teste automatizado da orientação e restauração de preferência. Smoke do servidor aprovado (restauração e comando). Chromium local indisponível; audição, iPhone físico e multiplayer real não testados.
- Situação em 2027-01-01: PR #332 mergeado na main (76dbb39), #328 e #329 fechados como mergeados. Workflow de sincronização do servidor concluído com sucesso, ambas as branches declaram 1.323. PR #331 do Claude sobre multiplayer permanece separado, aberto na verificação.
- Links verificados diretamente: principal `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` e `main-sandbox-rpg.microsftpedro18.workers.dev` 1.323; `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` 1.309. Hub principal aberta no navegador: 1.323, dialog preenche app, mundo oculto, save Noel preservado. Teste de orientação automatizado, ainda sem teste de Safari em iPhone físico.

## 2027-01-01 — 1.320 (publicada): interface, HUD e grupo
- Autor: ChatGPT. Branch chatgpt/feat-visual-controles-1320, PR #326, integra também os NPCs do PR #325 (1.319), preservando ambos os históricos. Versão final integrada 1.320.
- HUD completo (padrão) ou básico: Agir, Esquiva, poção e poderes de combate permanecem; botão Mais/Menos revela utilidades. Preferências por orientação sem apagar ajustes de posição, escala, opacidade ou visibilidade. Chat editável no topo, menu rolável e código da sala sem duplicação.
- Grupo: nomes um abaixo do outro, barra de vida e área vertical rolável de até 66px, com seção recolhível. No modo básico começa recolhida ao formar grupo; mantém a escolha enquanto o grupo existir. Indicadores de direção do grupo ficam em branch separada para aprovação, sem alterar o protocolo nesta publicação.
- Inventário/equipamentos e árvore de habilidades com a paleta da hub, estados legíveis, sem alterar progressão. Mantidos controles e atalhos existentes.
- Testes: 20/20 Node (perfis, modo básico, chat, menu, grupo, NPCs); sintaxe JS, geração e sintaxe do servidor; motor gerado testado em mundo novo com 20 mestres, cinco serviços, compras válidas e bloqueadas, profissão, poções, save/restauração e 20 ticks. Não testado em iPhone físico, gestos ou multiplayer real; não alterados saves de produção.
- Situação em 2027-01-01: PR #326 mergeado em main (20f95f5), PR #325 integrado (8830bbe), com aprovação de Pedro. Sincronização automática inicialmente falhou por conflito em ui.js; PR #327 mergeado na branch claude/project-thread-7sfpta (614e8e7), preservando subirMundo e comportamento host/guest. Testes do servidor 20/20 e smoke aprovados.
- Verificação direta dos links em 2027-01-01: principal `claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev` e `main-sandbox-rpg.microsftpedro18.workers.dev` retornaram 1.320 em /version.json; `sandbox-rpg.microsftpedro18.workers.dev` e `claude-project-thread-9dcp2j-sandbox-rpg.microsftpedro18.workers.dev` retornaram 1.309. Hub principal aberta com save Noel intacto. Partida solo de teste em main-sandbox: alternância de HUD básico e expansão de Mais verificadas no navegador. Não validado multiplayer real nem iPhone físico.
- PRs #328 e #329 aprovados posteriormente por Pedro; ver integração 1.323.

## 2027-01-01 — 1.319 (integrada na 1.320): mestres de serviços
- Autor: ChatGPT. Branch: chatgpt/feat-mestres-1319.
- Estábulo, domador, ferreiro, alquimista e mestre de ofícios: NPCs fixos próximos às capitais, com catálogos, custos e requisitos; sem novas unidades simuladas ou campos no save. Montarias, pets e ofícios já possuídos permanecem acessíveis pelo inventário; compras, aprendizado, forja, encantamento e fabricação de poções passam pelos NPCs. Santo mantém o balão.
- Mantidos preços, receitas existentes e recompensa de pet por nível. Proposta de desbloqueio alternativo: pet dragão após derrotar dragão e pagar 2500 ouro. Sem alteração de saves existentes.
- Revisão da interface 1.318: chat ainda fora do editor; perfis por orientação incompletos; nome da sala duplicado e rolagem do menu a revisar. Essas correções foram encaminhadas ao Claude; não duplicadas nesta branch. Visualização de grupo em celular pendente.
- Testes: 14/14 Node; sintaxe JS e geração/sintaxe do servidor aprovadas. Motor gerado testado com mundo novo (18 mestres, cinco serviços): bloqueio de compra distante, compras válidas, desbloqueio de dragão, aprendizado, fabricação, restauração de save e 20 ticks. Navegador local indisponível; validação visual no celular e multiplayer real pendentes. Nenhum save de produção alterado.
- Situação: PR #325 mergeado por integração do PR #326, publicado na 1.320; ver status e links na entrada 1.320.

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
