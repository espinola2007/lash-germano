# Checklist de atualização — Lash Germano

## Resultado final da publicação (prevalece sobre registros históricos)

- [x] Raiz correta em Production, Previews Base e prévia da branch; configurações salvas e confirmadas.
- [x] Wrangler preview compatível e bloco previews declarado com D1 separado.
- [x] Testes locais/build/auditoria/E2E aprovados; check Cloudflare da prévia aprovado.
- [x] Backup completo de produção realizado, hash conferido e restauração validada.
- [x] PR #1 mesclado com check aprovado, merge 2241130.
- [x] Build e deploy automáticos de produção aprovados; versão funcional 45b85b8d publicada.
- [x] Comparação completa de configurações, fotografias e reservas antes/depois aprovada.
- [x] Smoke tests desktop/mobile de produção somente leitura aprovados, sem erros inesperados.
- [x] Nenhuma migração de produção, alteração de preços, reserva fictícia ou mensagem WhatsApp real.
- [x] Relatório final e evidências atualizados fora das áreas de dados sensíveis.

Pendências de cobertura, sem falha crítica identificada: comparação pixel a pixel/fontes externas e login com senha real de produção não executados. Entradas pendentes abaixo são registros históricos de etapas anteriores, não o status final acima.

## Correção do diretório de build

- [x] Comparar manifests/lockfiles e identificar raiz atualizada versus cópia histórica `atelier-cilios/`.
- [x] Confirmar ausência de wrangler.jsonc e de Wrangler declarado na pasta histórica.
- [x] Reproduzir as 2 dependências vulneráveis antigas: sharp e zod.
- [x] Confirmar Wrangler 4.173.0 da raiz e suporte ao comando preview.
- [x] Confirmar `/atelier-cilios` no build Cloudflare que falhou.
- [x] Documentar a raiz como origem única da aplicação Cloudflare, preservando a cópia histórica.
- [x] Root directory remoto conferido: produção já era `/`; Previews Base corrigido de `/atelier-cilios` para `/`, salvo e confirmado após recarregar a página.
- [ ] Atualizar a branch e aprovar novo check usando o diretório corrigido.
- [ ] Merge e publicação após checks aprovados.

## Publicação autorizada em 16/12/2026

- [x] Autorização expressa recebida para backup, push, PR, merge e deploy.
- [x] Build, 11/11 unitários, auditoria zero, E2E e persistência repetidos e aprovados no clone.
- [x] Remoto consultado: main sem divergência da base 739d1f7.
- [x] Conta Cloudflare, Worker, D1 e bindings confirmados.
- [x] Backup completo fora do Git concluído e validado por restauração em memória, integridade e referências de imagens.
- [x] Schema remoto confirmado: não exige migração.
- [x] Versão anterior do Worker registrada para rollback.
- [x] Commit 2d17192, push e PR #1 criados.
- [ ] Bloqueado: check Cloudflare Builds falhou; logs via OAuth retornam 403. Diagnóstico solicitado à usuária. Merge suspenso.
- [ ] Deploy e comparação não destrutiva dos dados antes/depois.

## Atualização em 16/12/2026 (prevalece sobre pendências históricas abaixo)

- [x] Revisão integral e proteção do E2E: URL local fixa, porta própria, persistência D1 exclusiva, credenciais fictícias e encerramento garantido.
- [x] E2E headless aprovado: serviços e fotos, catálogo/formulário, agenda automática/manual e disponibilidade às 16h.
- [x] Concorrência real API/D1: configuração 200/409, fotos versus preço 200/409, reservas sobrepostas 201/409.
- [x] Conflito 409 na interface mantém campos pendentes.
- [x] Duração configurável 90/120, manutenção 60, manual 18–19, consecutivos 14–16/16–18 e liberação após excluir.
- [x] Navegação do calendário entre anos e meses (05/01/2027) e fuso do estabelecimento.
- [x] Persistência de configuração e reserva após reiniciar Worker isolado.
- [x] WhatsApp interceptado no contexto incluindo pop-ups; mensagem validada com dados fictícios.
- [x] Capturas desktop/mobile, painel mobile, sem rolagem horizontal nas telas verificadas, sem erros inesperados de console/rede.
- [x] Clone separado e branch `feat/gerenciamento-servicos-agenda` preparados; arquivos integrados por lista explícita.
- [x] `npm ci` no clone aprovado, com auditoria zero.
- [x] Rodada final build/unitários/auditoria/E2E e reinício na pasta integrada: aprovados; 11 unitários e 1 suíte E2E composta, nenhuma falha final.
- [x] Cancelamento da remoção, bloqueio por preço desatualizado e preservação de preço pendente após remover foto.
- [x] API: nome/preço inválido, limite 51 serviços, upload inválido 415, upload acima do limite 413, acesso anônimo 401, origem inválida 403.
- [ ] Comparação pixel a pixel com original e fontes externas reais não executada; tipografia externa bloqueada propositalmente pela política de teste sem rede externa.
- [ ] Publicação e operações remotas: aguardam autorização.

Status desta validação: concluído, pendente, bloqueado ou não aplicável. Nenhuma operação remota, deploy, push, merge ou alteração no D1 de produção foi feita.

## Etapas anteriores

- [x] Configuração do ambiente e dependências verificadas localmente.
- [x] Schema aplicado ao D1 local com `wrangler d1 execute --local`.
- [x] Gerenciamento de serviços e cálculo automático presentes no código.
- [x] Build e testes de base executados nesta validação.

## A — Agenda

- [x] Cálculo de aplicação, manutenção, transporte de minutos, limite do dia e entradas inválidas: 6 testes unitários aprovados.
- [x] Regra de intervalos semiabertos: testes cobrem consecutivos permitidos e quatro sobreposições rejeitadas.
- [x] D1/Worker local: blocos consecutivos retornaram 201; sobreposição retornou 409; período fora do expediente retornou 400.
- [x] Exclusão dos dois blocos fictícios usados no teste; consulta posterior não encontrou os blocos.
- [x] A disponibilidade pública local retornou os dois blocos enquanto existiam.
- [ ] Verificar visualmente no navegador o preenchimento automático, edição manual, retorno ao automático e recálculos após alterar campos.
- [ ] Verificar visualmente persistência após atualizar página, fusos e bloqueios manuais.

## B — Gerenciamento de serviços

- [x] Testes unitários aprovam edição de nome/preço, inclusão/remoção/reordenação, limite, IDs e proteção de imagens.
- [ ] Testar no navegador criação, fotos, remoção, persistência, concorrência e compatibilidade visual. A automação de navegador foi interrompida por interação manual.

## C — Integração catálogo/agendamento

- [x] Página pública local carregou catálogo e formulário; catálogo exibiu os serviços e preços presentes no D1 local.
- [x] O código consulta novamente configuração e disponibilidade antes de abrir o WhatsApp; nenhuma mensagem foi enviada.
- [ ] Exercitar visualmente todos os passos do formulário, alteração/remover serviço em aba concorrente e formato final do WhatsApp sem envio.

## D — Segurança

- [x] `npm audit --omit=dev --json`: 0 vulnerabilidades após atualizar `zod` e `sharp`.
- [x] Auditoria completa após atualizar `wrangler`: 0 vulnerabilidades (resultado real do npm).
- [x] Endpoints locais: acesso administrativo sem sessão 401, origem inválida 403, configuração inválida 400, upload inválido 400, login/sessão/logout 200.
- [x] `.gitignore` contém `.dev.vars`, `.dev.vars.*`, `.wrangler/` e `server/data/`.
- [x] Validação de entrada, limites de JSON/imagem, autenticação por sessão e cabeçalhos de segurança revisados no Worker.

## E — Interface e regressões

- [x] Build de produção aprovado e página pública local carregada.
- [ ] Validação visual completa em desktop e mobile, responsividade, fotos, menu, mensagens e console. A automação foi interrompida por input manual no Chrome.

## F — Validação final

- [x] Teste automatizado adicional para atendimentos consecutivos e sobrepostos criado.
- [x] D1 local, endpoints públicos/administrativos e Worker local testados.
- [x] Todos os testes automatizados aprovados (11/11).
- [x] Build aprovado.
- [x] Dados fictícios de agenda removidos.
- [x] Documentação e plano de publicação/rollback preparados no relatório.
- [x] Verificação de Git tentada; bloqueada porque esta pasta não contém `.git`.

## G — Publicação

- [ ] Pendente de autorização explícita: obter repositório Git correto, revisar diff/branch/credenciais, backup do D1, eventual migração não destrutiva, push e deploy.
