# Relatório de validação — Lash Germano

## Publicação concluída e verificada — 16/12/2026

**Site:** https://lash-germano.agendalash.workers.dev/

- PR funcional: https://github.com/espinola2007/lash-germano/pull/1, mesclado após check aprovado; commit de merge `2241130796bf599ec218d137997de3f281c8a2bf`, em 16/12/2026 às 17:23:16 UTC.
- Check da prévia `23c490f7-0ea5-49bf-90dd-2b184f78d4ce`: SUCCESS em 39s no commit `612b95c`.
- Build de produção `5040ba38-67b6-4ec7-87f0-35f18fdebb3d`: SUCCESS; publicação feita automaticamente pela integração Cloudflare, sem deploy manual duplicado.
- Versão funcional publicada: `45b85b8d-ebf0-4083-962f-83613489ad16`, ativa em 16/12/2026 às 17:24:18 UTC. Versão anterior para rollback: `40794bea-0be4-495f-907a-3730ef865c09`.
- Comparação imediatamente antes/depois via SELECT ordenado: settings completos, IDs/MIME/bytes das imagens e todas as reservas permaneceram idênticos. Comparação da API pública confirmou catálogo, nomes, preços, fotos, contato, expediente, dias e durações preservados; somente o novo campo revision pode ser acrescentado à resposta por compatibilidade. Nenhuma escrita em dados de negócio de produção foi feita nesta validação.
- Smoke test headless de produção exclusivamente GET/HEAD: desktop e mobile aprovados, imagens carregadas, catálogo/formulário funcionando, tela de login administrativo disponível e sessão anônima corretamente não autenticada. Zero erros inesperados de console/JavaScript/rede e zero operações de escrita. Não houve login com senha real, criação de reservas ou envio de WhatsApp em produção.
- Capturas privadas fora do Git: `test-results/production-readonly/desktop-home.png`, `desktop-booking.png`, `mobile-home.png`, `mobile-booking.png` no clone integrado.
- Backup SQL completo continua em pasta separada, com manifesto SHA-256 e restauração validada. Snapshots privados antes/depois também estão nessa pasta, nunca no repositório. Nenhuma migração de produção foi necessária. O novo D1 de prévia contém apenas o schema; secrets aleatórios de base e da prévia específica foram configurados separadamente dos secrets de produção. API da prévia retornou HTTP 200 após configurá-los.

Situação: atualização funcional publicada e preservação dos dados comprovada. Limites: fontes externas são bloqueadas nos testes visuais automatizados; não há comparação pixel a pixel nem autenticação com credencial real de produção. Atualizações documentais posteriores não alteram o código funcional da versão identificada acima. Os registros históricos abaixo mostram o percurso, incluindo falhas que já foram resolvidas.

## Deploy de prévia — configuração adicional exigida

Build `f6c23860-15c8-4363-baf9-3e3aa6a7df9e` confirmou Root directory `/`, Wrangler 4.173.0, auditoria zero e build aprovado (1.578 módulos). O log final mostrou o erro real: ausência de bloco `previews` em `wrangler.jsonc`. A configuração foi adicionada no commit `612b95c` com DB próprio `lash-germano-preview-db` (não produção), criado vazio e inicializado somente com schema.sql. O binding DB de produção continua com o mesmo identificador. Nenhuma migração foi executada no D1 de produção.

Secrets exclusivos e aleatórios foram configurados na base das prévias via stdin, sem publicar valores no código. A tentativa de aplicá-los à prévia existente antes do primeiro deploy foi recusada pelo Wrangler por ausência de deployment; não modificou secrets de produção. O primeiro build válido deve concluir antes dessa configuração individual. Check automático do commit `612b95c` identificado: build `23c490f7-0ea5-49bf-90dd-2b184f78d4ce`, em andamento neste registro. Nenhum merge foi feito com check pendente.

## Correção remota de Previews Base confirmada

A conexão com a janela nativa foi restabelecida após a usuária restaurá-la. Na seção Builds, Production já apresentava Root directory `/`; Previews Base ainda apresentava `/atelier-cilios`. Foi alterado **somente** Root directory de Previews Base para `/` e acionado Save. Após recarregar a página, Production continuou `/` com `npx wrangler deploy`, e Previews Base persistiu `/` com `npx wrangler preview`. Secrets, bindings, token de build e opções de segurança não foram modificados. É necessário validar o novo check no PR antes de merge/deploy.

A prévia já existente `feat/gerenciamento-servicos-agenda` tinha configuração própria, ainda em `/atelier-cilios`, mesmo depois de corrigir a base. Seu Root directory também foi corrigido para `/`, salvo e confirmado após recarregar. Os toggles de builds automáticos e auto-deletion permaneceram ligados; não foi desativado nenhum check. Os scripts da raiz agora selecionam explicitamente `./wrangler.jsonc`; `npm run preview:cloudflare -- --help` confirmou o comando sem publicar. A falta de checks após os pushes iniciais não foi tratada como aprovação; foi detectada antes da correção da prévia específica.

## Investigação do diretório de build (retomada após PR #1)

Comparação real dos manifests/lockfiles v3: raiz possui sharp 0.35.6, zod 4.6.7 e Wrangler 4.173.0; `atelier-cilios/` possui sharp 0.33.5 e zod 3.25.76, sem Wrangler declarado ou resolvido no seu lockfile. Ambas resolvem Vite 6.4.6 e Multer 1.4.5-lts.2. O aviso Multer aparece nas duas instalações, portanto sozinho não explica a divergência da auditoria. As funcionalidades novas (catálogo até 50 itens, shared/agenda, revision/If-Match e testes) estão na raiz. Não existe `atelier-cilios/wrangler.jsonc`.

`npm audit --prefix atelier-cilios --json` reproduziu **2 dependências com severidade alta**: sharp (advisories GHSA-f88m-g3jw-g9cj, GHSA-rgj7-g3m4-5g8c e GHSA-wq5f-xc86-pv6w) e zod (GHSA-mrhx-c7xc-m3w5). Elas já estão atualizadas no lockfile da raiz. A pasta antiga foi preservada, sem reinstalação ou atualização indiscriminada.

`npx --no-install wrangler --version` na raiz confirmou 4.173.0; `wrangler preview --help` reconheceu o comando. A pasta antiga não fixa versão do CLI: um npx em instalação limpa pode buscar outra versão; a versão efetivamente usada pelo build remoto precisa ser lida nas linhas do deploy. Não atribuir a falha ao Node 24.22.1 ou a um comando inexistente sem essas linhas.

Dados fornecidos pela usuária e leitura do painel confirmaram build #2df4eb99 em `/atelier-cilios`, compilando a cópia histórica em vez da raiz validada. A falha exata do deploy ainda requer as linhas finais do log; o diretório errado já está comprovado. A decisão é corrigir Root directory para `/` em produção e nas prévias existentes, mantendo comandos de build/deploy, Worker, D1 e secrets. Não é necessário reorganizar o repositório. READMEs da raiz e da cópia histórica agora indicam a origem correta.

Referências: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/ e https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/. Root directory é configurado no serviço Builds, não no arquivo Wrangler; prévias existentes podem ter configuração própria.

Bloqueio operacional confirmado nesta retomada: GET da configuração Builds retorna HTTP 403 usando OAuth Wrangler. O acesso browser integrado está indisponível; a leitura pela janela nativa encontrou o painel, mas cliques falharam repetidamente com `window bounds changed`. Nenhuma configuração foi salva pela automação. A usuária recebeu orientação específica para Settings → Builds → Build configuration → Edit. Não houve merge, deploy, migração ou desativação de checks.

Revalidação na raiz destinada à Cloudflare: `npm ci` adicionou 276 pacotes e auditou 277; `npm run build` aprovou TypeScript/Vite (1.578 módulos, 4,66s); 11/11 unitários aprovados; `npm audit` sem vulnerabilidades; E2E e persistência após reiniciar Worker isolado aprovados, zero erros inesperados de console/rede. Assim, os resultados diferentes da Cloudflare são consistentes com o uso do lockfile histórico, não com uma falha da auditoria da raiz. A correção remota de Root directory ainda não foi confirmada.

## Estado mais recente da publicação

- Commit funcional: `2d17192ea525d11767823a86f33a212ec6772444`, enviado à branch `feat/gerenciamento-servicos-agenda`.
- Pull request: https://github.com/espinola2007/lash-germano/pull/1.
- Backup de produção concluído e validado (registro abaixo). Nenhuma migração é necessária.
- Check automático identificado após o push: `Workers Builds: lash-germano`, build `2df4eb99-7dcb-4596-98ec-e2df76f2660e`, resultado **failure** em 32s. O GitHub não retornou o erro detalhado no check. Não há workflow GitHub Actions nem hook listado, mas há integração Cloudflare por aplicativo; portanto a ausência de workflows não significa ausência de builds automáticos.
- Merge suspenso até corrigir e aprovar esse check. Não foi realizado merge, deploy ou rollback; a versão anterior continua sendo a referência de produção.
- `wrangler auth token --json` foi usado com o token apenas em memória para consultar os logs pela API oficial. O endpoint de Builds retornou HTTP 403. Não foram alteradas permissões ou proteções para contornar a falha. A usuária recebeu o link do build e pedido das linhas finais do erro, sem credenciais, para permitir o diagnóstico.
- O CLI GitHub portátil foi obtido do repositório oficial em diretório temporário. A credencial GitHub já existente é lida pelo gerenciador oficial, nunca incorporada ao repositório.
- Empacotamento `wrangler deploy --dry-run --outdir test-results/deploy-dry-run` aprovado, sem publicação (784,92 KiB, bindings DB/assets corretos). Hash SHA-256 do arquivo SQL reconferido com o manifesto de backup. Últimas atualizações de estado são locais e serão incluídas no próximo commit após resolver o check; não houve push documental adicional que disparasse outro build sem diagnóstico.

## Publicação autorizada — 16/12/2026

A usuária autorizou expressamente backup, commit, push, PR, merge, deploy e rollback. Nesta rodada, build aprovado (5,25s), 11/11 unitários, auditoria zero e E2E/reinício aprovados novamente no clone integrado. `git fetch` confirmou origin/main ainda em `739d1f7`, sem commits divergentes.

Backup completo D1 realizado por `wrangler d1 export lash-germano-db --remote --output <arquivo privado>` antes de qualquer escrita em produção. Arquivo fora do Git: `C:\Users\vitoria\Downloads\lash-germano-backup-producao\2026-12-16\lash-germano-db.sql`. Manifesto privado acompanha data UTC e SHA-256. Restauração SQLite em memória e `PRAGMA integrity_check` aprovados; referências de fotografias conferidas. Nenhum conteúdo do backup foi incorporado ao repositório.

Schema remoto consultado somente por SELECT: `calendar_blocks` e índice já existem; sua restrição CHECK(start < end) é compatível. **Nenhuma migração é necessária.** O campo revision permanece no JSON e usa zero para dados anteriores. Contagens remotas conferiram com o backup. Worker anterior para rollback: `40794bea-0be4-495f-907a-3730ef865c09`; bindings de DB/assets e nomes dos secrets conferidos com o projeto, sem alterações de credenciais. O commit do código remoto anterior não pôde ser identificado pelo histórico de versões; a branch base original é `739d1f7`.

GitHub: acesso administrativo à conta/repositório confirmado por credencial já registrada no Git Credential Manager; workflows e hooks consultados sem entradas. O histórico do Worker mostra publicações anteriores por Wrangler/painel. Mesmo sem workflow identificado, o merge é tratado como ponto de publicação: todos os preparativos e backup foram concluídos antes dele. Ainda faltam commit, push, PR/checks, merge, deploy e comparação pós-publicação no momento deste registro.

## Retomada de 16/12/2026 — evidências adicionais

Esta seção atualiza as limitações históricas descritas abaixo, sem apagar os resultados anteriores.

- O usuário confirmou build, 11/11 unitários e auditoria zero após a última interrupção.
- Playwright 1.66.0 e Chromium já estavam instalados; não foi necessário reinstalá-los.
- `npm.cmd run test:e2e:local` passou com Chromium headless, desktop 1440×1000 e mobile 390×844, usando porta 8799 e D1 criado exclusivamente em `test-results/isolated-d1-*`.
- A suíte agora inicia/encerra seu próprio Worker, rejeita URL diferente de `http://127.0.0.1:8799`, testa se a porta está livre e utiliza senha/segredo fictícios. Não usa ou restaura o banco local principal. Nenhuma reserva de outra sessão é excluída. O diretório temporário é preservado em área ignorada para diagnóstico.
- Todas as requisições externas de páginas, pop-ups e novas abas são interceptadas no contexto do navegador. A mensagem wa.me foi conferida com cliente fictício, serviço, preço e horário; nenhuma comunicação foi enviada. Fontes externas também são substituídas por resposta local vazia: isso limita a comparação tipográfica exata.
- UI validada: criar serviço, nome/preços simultâneos, adicionar/substituir/remover fotografia, persistir após reload, remover serviço e impedir encaminhamento do serviço removido; aplicação/manutenção, início alterado, término manual e retorno automático, duração configurada de 90 e 120 minutos, bloco manual 18–19, consecutivos 14–16/16–18, rejeição de sobreposição e liberação das 16h após remover o segundo bloco.
- API/D1: duas configurações simultâneas com mesma revisão resultaram 200/409; upload versus preço e exclusão de foto versus configuração resultaram 200/409; duas reservas sobrepostas simultâneas resultaram 201/409. Não houve dupla gravação.
- Conflito na interface mostrou mensagem de outra sessão e preservou o subtítulo ainda não salvo. Não há mesclagem automática de rascunhos; a administradora precisa reconciliar seus campos com a versão atual antes de reaplicar.
- Correção adicional: foto exige `If-Match` com revisão da aba; sem isso uma aba antiga podia apagar fotografia mais recente. PUT verifica revisão antes de validar catálogo desatualizado. A comparação e escrita permanecem na mesma instrução SQL condicional (`ON CONFLICT ... WHERE revision = ?`), portanto são atômicas no D1.
- Calendário usa o dia do estabelecimento para escolher o mês inicial. Teste navega pela diferença de meses/anos e confirmou exatamente 05/01/2027.
- Reinício do Worker com o mesmo D1 exclusivo preservou integralmente configuração e reserva manual. Resultado: `Persistência após reiniciar Worker: APROVADA`.
- Sem erros inesperados de console/JavaScript ou falhas de rede local na execução aprovada; respostas 409 provocadas pelos cenários de conflito são esperadas.
- Capturas inspecionadas: `test-results/e2e-local/desktop-booking.png`, `desktop-admin.png`, `mobile-home.png`, `mobile-admin.png`. Tons, composição e imagens existentes preservados. Captura full-page pode mostrar barras fixas sobre o conteúdo; não é comparação pixel a pixel com o original.

### Integração Git preparada

Clone separado: `C:\Users\vitoria\Downloads\lash-germano-git`. Branch: `feat/gerenciamento-servicos-agenda`, baseada no histórico original e commit `739d1f7` (Adicionar agenda administrativa da Sophia). A pasta ZIP continua preservada.

Foram revisados os diffs de Worker, cliente, CSS, schema, Express legado, dependências e ignore. Integração usa lista explícita de arquivos; não copia assets existentes, duplicatas `atelier-cilios/`, ZIPs, credenciais, banco principal, node_modules ou evidências. `wrangler.jsonc` é idêntico em conteúdo ao original e foi mantido. A diferença substancial de CSS são dez linhas do editor de serviços; não há troca de cores/fontes. Demais arquivos com diferenças apenas de terminação de linha foram mantidos no clone. `npm.cmd ci` passou no clone: 276 pacotes adicionados, auditoria zero.

### Migração, backup e rollback

Comparado ao schema do repositório, faltam nele a tabela `calendar_blocks` e seu índice. O Worker original já a consulta: é necessário verificar a existência em produção após autorização. Se ausente, aplicar somente os dois `CREATE ... IF NOT EXISTS` após backup. A revisão é um campo dentro do JSON de settings, com valor padrão zero para registros antigos; não requer ALTER TABLE nem recriação. IDs antigos e caminhos de imagem são preservados.

Após autorização: exportar D1 completo (incluindo BLOBs), registrar contagens e versão atual do Worker, guardar backup restrito, confirmar bindings sem trocar database_id, aplicar apenas a criação de tabela/índice se necessária, publicar e fazer verificações não destrutivas. Rollback prioritário é reativar a versão anterior do Worker; não restaurar backup de dados indiscriminadamente se houver reservas novas após publicação. Restaurar dados somente com comparação e autorização específica.

### Limites que continuam pendentes

- Comparação visual pixel a pixel com execução do commit original e fontes remotas reais não foi realizada.
- Cobertura não equivale a todas as combinações de navegador/dispositivo. Não existe mesclagem automática de rascunhos após conflito; a interface conserva os campos e pede recarregamento, exigindo reconciliação manual das edições desejadas.
- Express legado não implementa agenda do Worker e não é o alvo de publicação. Não considerar `npm run dev` substituto do teste Cloudflare.
- Backup remoto, inspeção de schema remoto, migração, push, merge e deploy aguardam autorização. Nenhuma dessas ações foi executada.

### Resultado final na branch integrada

Rodada final no clone: `npm.cmd run build` aprovado (1.578 módulos, 4,05s); `node --experimental-strip-types --test tests/services.test.mjs tests/agenda.test.mjs`: 11/11 aprovados; `npm.cmd audit`: zero vulnerabilidades. `npm.cmd run test:e2e:local`: suíte composta aprovada, seguida de reinício com persistência aprovada, data 05/01/2027, zero erros inesperados de console e zero requisições locais falhas. Não contar cada asserção da suíte como teste independente.

Também passaram: cancelamento de remoção, bloqueio de encaminhamento após preço mudar em outra sessão, manutenção do preço 77 ainda não salvo ao remover foto, configuração antiga persistida como `{}` sem revisão, rejeição de nome vazio/preço negativo/51 serviços, upload inválido 415 e acima de 1,5 MB 413, anônimo 401 e Origin inválida 403. Captura adicional `test-results/e2e-local/mobile-booking.png` registrada no clone.

Falhas intermediárias registradas: o runner usava `Response.ok()` em vez da propriedade `ok` do fetch; uma mensagem do serviço removido era substituída pelo efeito do React antes da leitura do seletor. As duas causas foram corrigidas no teste; as regras do produto não foram relaxadas. A suíte final tem 0 falhas. Não houve reinstalação de Chromium nem mudança estética nesta retomada.

Diff revisado: 8 arquivos previamente versionados alterados e 9 arquivos novos (documentos, shared e testes). `git diff --check` sem erros; `git check-ignore` confirmou exclusão de `.dev.vars`, `.wrangler/`, node_modules e test-results. Não foi criado commit e não houve push. Avisos de depreciação do Multer 1.x e node-domexception continuam na instalação; a auditoria não reporta vulnerabilidades nesta resolução. Multer pertence ao Express legado, não ao Worker publicado.

Situação: validação funcional local principal e integração Git aprovadas, com limites visuais explícitos acima. Publicação depende de revisão/autorização da usuária e verificação do schema real com backup autorizado. Não declarar produção validada a partir destes testes locais.

## Resumo executivo

O projeto foi validado apenas no ambiente local. A correção principal foi a sessão administrativa no Worker local: o login retornava sucesso, mas o cookie `Secure` com prefixo `__Host-` não era reenviado em `http://127.0.0.1`. Em HTTPS de produção a proteção permanece inalterada. Também foram adicionados testes da regra de agenda e atualizadas dependências vulneráveis. Não houve acesso ou escrita em produção, deploy, push, merge, nem envio de WhatsApp.

## Problemas encontrados e correções

| Situação | Causa | Correção | Status |
|---|---|---|---|
| Sessão local perdida após login | Cookie de sessão sempre era `Secure`/`__Host-`, incompatível com o endpoint HTTP local | Em HTTPS mantém `__Host-lash_admin` + `Secure`; em HTTP local usa `lash_admin` sem `Secure` | Concluído |
| Cobertura insuficiente da regra de consecutividade | Havia apenas teste de cálculo do término | Adicionada `timeRangesOverlap` e teste que permite 12–14, 16–17 e 16–18 contra 14–16, e rejeita quatro sobreposições | Concluído |
| Vulnerabilidades altas | `zod@3`, `sharp@0.33` e cadeia de desenvolvimento do Wrangler | Atualizados `zod@4.6.7`, `sharp@0.35.6` e `wrangler@4.173.0` | Concluído; auditoria final sem achados |

## Arquivos modificados

- `shared/agenda.ts`: função reutilizável de sobreposição com intervalos semiabertos.
- `client/src/main.tsx`: disponibilidade pública usa a regra compartilhada.
- `cloudflare-worker.ts`: cookie seguro em HTTPS e cookie próprio para desenvolvimento HTTP local.
- `tests/agenda.test.mjs`: cenário de consecutividade/sobreposição.
- `package.json` e `package-lock.json`: atualizações de segurança.
- `CHECKLIST-ATUALIZACAO.md` e este relatório.

## Evidências e comandos executados

| Verificação | Resultado |
|---|---|
| `node --experimental-strip-types --test tests/services.test.mjs tests/agenda.test.mjs` | 11 aprovados, 0 falhas |
| `npm.cmd run build` | TypeScript e Vite aprovados; 1.578 módulos transformados |
| `npx.cmd wrangler d1 execute lash-germano-db --local --file=./schema.sql` | 6 comandos executados no D1 local |
| `npx.cmd wrangler dev --local --ip 127.0.0.1 --port 8787` | Worker iniciou com D1, assets e segredos locais |
| Teste HTTP local de sessão | login 200, sessão autenticada, logout 200, sessão final `false` |
| Teste HTTP local de agenda | consecutivos 201/201; sobreposição 409; fora do expediente 400; blocos removidos depois |
| `npm.cmd audit --omit=dev --json` após atualizações | 0 vulnerabilidades de produção |
| Auditoria completa após atualizar Wrangler | 0 vulnerabilidades |

Os testes de endpoints também confirmaram: acesso administrativo anônimo 401, `Origin` incorreta 403, configuração inválida 400 e tentativa de upload inválida 400. A página pública abriu no Chrome local e exibiu catálogo, preços e formulário. Nenhuma ação chegou ao botão de WhatsApp.

## Segurança

As vulnerabilidades inicialmente observadas eram duas altas na produção (`zod` e `sharp`) e três altas na cadeia de desenvolvimento (`wrangler`/`miniflare`/`ws`). Todas foram eliminadas na auditoria final. O aviso do npm sobre scripts de instalação de `esbuild` e `workerd` foi apenas informativo; nenhum script adicional foi aprovado manualmente.

## Limitações e pendências

- A automação visual foi interrompida ao detectar interação manual no Chrome. Restam testes manuais de responsividade desktop/mobile, fluxo completo de agendamento, edição visual da agenda, fotos e concorrência de abas administrativas.
- A pasta fornecida não contém `.git`; não foi possível produzir `git status`, diff, branch ou comparar com o remoto. É necessário localizar/clonar o repositório antes da publicação.
- O servidor Express em `server/` é legado; os testes de integração foram feitos no Worker indicado pelo projeto.

## Banco e publicação

Não é necessária migração para estas alterações de código/dependências. O `schema.sql` local usa somente `CREATE ... IF NOT EXISTS`; antes de qualquer publicação, verificar se `calendar_blocks` existe no D1 de produção. Não executar esse schema remotamente sem backup e autorização.

Plano seguro de publicação: (1) obter um clone Git válido e criar branch; (2) conferir diff e garantir que `.dev.vars`, `.wrangler/`, banco local e dados não entrem no commit; (3) fazer backup do D1; (4) verificar necessidade de aplicar o schema de forma não destrutiva; (5) executar testes, build e auditoria novamente; (6) solicitar autorização para push e deploy; (7) após deploy, fazer somente verificações HTTP não destrutivas.

Rollback: manter o commit/artefato anterior e o backup D1; se o Worker falhar, restaurar a versão anterior do Worker. Como não há migração destrutiva prevista, o rollback do código não deve exigir reversão de dados.

## Classificação final

O núcleo técnico local está concluído e validado. A publicação está pendente de autorização explícita, repositório Git válido, backup e checagens visuais manuais remanescentes.
