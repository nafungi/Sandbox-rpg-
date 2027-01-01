# Coordenação do Mundo Sandbox

Estas regras servem para Pedro, ChatGPT, Claude e demais colaboradores. O GitHub é a fonte compartilhada de verdade; a versão publicada deve ser verificada separadamente.

## Antes de trabalhar
- Leia este arquivo e CHANGELOG.md; confira o HEAD, commits recentes e PRs abertos, incluindo alterações da outra IA.
- Confira `main` e a branch de servidor `claude/project-thread-7sfpta` enquanto ela existir. Não suponha que uma branch representa a produção.
- Compare `version.json` e a versão em `index.html` com https://claude-project-thread-7sfpta-sandbox-rpg.microsftpedro18.workers.dev/version.json (link principal informado por Pedro); o domínio sem prefixo é outra publicação. Se não for possível acessar a publicação, registre essa limitação.
- Trabalhe sob demanda, sem monitoramento periódico pago. Se houver alterações concorrentes ou conflito, preserve o trabalho existente e peça orientação quando necessário.

## Durante a implementação
- Use uma branch de trabalho separada, com nome descritivo e identificador do colaborador. Não faça force-push, não apague branches e não sobrescreva código não relacionado.
- Preserve saves antigos, jogabilidade, UI móvel e compatibilidade entre cliente e servidor. Evite refatorações amplas sem testes; prefira mudanças pequenas e reversíveis.
- O jogo usa JavaScript/Canvas; não adicione dependências, serviços pagos ou mudanças de infraestrutura sem justificativa e aprovação de Pedro.
- Para mudanças no servidor, considere `servidor/monta.mjs`, `servidor/base.txt`, `servidor/mundo.js`, `servidor/sala.js`, `net.js` e `webroom.js`. Não edite o módulo gerado manualmente.
- Não exponha tokens, chaves, dados de jogadores ou saves privados. Não altere dados persistentes em produção para testar.

## Antes de concluir
- Execute os testes pertinentes. Para a branch de servidor que contém o gerador, rode `node servidor/monta.mjs && node --check servidor/mundo.gen.mjs`; isso verifica a sintaxe, não substitui testes de integração. Teste salvamento/restauração, multiplayer e desempenho no celular conforme o impacto.
- Atualize CHANGELOG.md com autor/IA, data, resumo, arquivos ou áreas alteradas, testes realizados, limitações e situação de publicação. Não declare testes que não executou.
- Em releases do jogo, mantenha o número de versão no HTML e em version.json consistente.
- Abra um PR para revisão. O workflow .github/workflows/servidor.yml sincroniza pushes em main com a branch de servidor; Pedro autorizou o ChatGPT, em 2027-01-01, a integrar e publicar correções de bugs testadas, sem pedir nova aprovação a cada correção. Preserve PRs, testes, versionamento e verificação do deploy. Essa autorização não inclui funcionalidades novas, alterações de infraestrutura/custos/segurança, migrações destrutivas ou mudanças de dados em produção; nesses casos, peça autorização específica. Outros colaboradores devem seguir a autorização que Pedro lhes concedeu. Verifique conflitos/CI e a versão publicada depois de qualquer publicação autorizada.

## Registro fiel ao concluir (instrução de Pedro, 2027-01-01)
- Antes de avisar que o trabalho terminou, atualize CHANGELOG.md com o estado real do PR (aberto, aguardando aprovação ou mergeado), o resultado dos testes efetivamente executados e cada versão observada nos links conhecidos. Registre a data da verificação; distinga a versão de uma branch da versão de cada publicação. Se um link não puder ser verificado, diga isso. Depois da publicação, atualize o registro e reconfirme o estado publicado; não declare sucesso a partir do merge sozinho.
