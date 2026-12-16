# Atualização — gerenciamento de serviços

## Mudanças
- Painel unificado de serviços: adicionar, remover, editar nome e valores em reais, selecionar ou remover foto.
- Até 50 serviços, inclusive catálogo vazio. IDs antigos permanecem válidos; novos usam UUID.
- Salvar configurações publica os dados e depois envia as fotos selecionadas. Se o envio de uma foto falhar após salvar o catálogo, ela permanece pendente para nova tentativa enquanto o painel estiver aberto. Excluir apenas a foto continua sendo imediato, com confirmação.
- O catálogo público e o agendamento usam os mesmos dados. Antes do WhatsApp, a aplicação consulta novamente a configuração e a disponibilidade. Se o serviço ou preço mudou, pede revisão.
- Remover um serviço retira seu registro do catálogo, mas não altera blocos de agenda nem mensagens anteriores no WhatsApp. Não existe tabela de histórico de atendimentos por serviço neste projeto. Fotos de serviços removidos são mantidas no armazenamento; não há limpeza automática dessas fotos.
- O banco atual não precisa ser recriado. O schema inclui agora a tabela de bloqueios que a API já utilizava. Comandos CREATE IF NOT EXISTS são não destrutivos.
- A pasta interna atelier-cilios é uma versão anterior do projeto; foi mantida intacta. A versão Cloudflare está na raiz (onde existem wrangler.jsonc e cloudflare-worker.ts). Confirme o diretório de build na Cloudflare antes de publicar.

## Arquivos modificados
client/src/main.tsx, client/src/styles.css, cloudflare-worker.ts, server/src/index.ts, schema.sql. Novos: shared/services.ts e tests/services.test.mjs. O servidor Express legado recebeu compatibilidade de catálogo e duração; não reproduz todos os endpoints de agenda do Worker. Teste pelo Wrangler, não pelo Express.

## Teste local (PowerShell, Node 22)
Na raiz extraída, onde está wrangler.jsonc:

```powershell
npm ci
node --experimental-strip-types --test tests/services.test.mjs
npm run build:cloudflare
npx wrangler d1 execute lash-germano-db --local --file=./schema.sql
```

Crie um arquivo local `.dev.vars` com ADMIN_PASSWORD (16+ caracteres) e SESSION_SECRET (32+ caracteres), ambos novos e apenas para desenvolvimento. Não envie ao Git. Execute `npx wrangler dev` e abra a URL local apresentada. O banco local não contém os dados da produção. Confira login, adição com foto, edição, exclusão de foto, remoção, catálogo vazio, preços inválidos, atualização da página, seleção de serviço e horários, WhatsApp e visualização em celular. Teste também uma aba de cliente aberta enquanto outro administrador modifica preço ou remove o serviço. Evite editar simultaneamente em duas abas administrativas: não há controle completo de concorrência entre gravações.

## Publicação
Faça backup do banco D1 atual antes de qualquer implantação. Use uma branch separada e confira o diff. Não troque database_id, não crie outro banco, não apague tabelas ou segredos. Confirme se a tabela calendar_blocks já existe no banco de produção. Se necessário, após backup, aplique schema.sql ao banco correto. Publique somente após a compilação e os testes locais passarem. A configuração existente será lida do mesmo banco D1, sem redefinição dos sete serviços.

## Verificação realizada nesta entrega
- 5 testes unitários de regras de catálogo aprovados (Node 22).
- Transpilação sintática de TS/TSX sem diagnósticos nos quatro módulos modificados/novos.
- Schema executado duas vezes em SQLite em memória, preservando um bloqueio inserido.
- npm ci não conseguiu obter dependências; build completo bloqueado por ausência de vite/client. Não houve teste de navegador, integração real com Worker/D1, deploy ou acesso ao banco de produção. A entrega é uma versão para validação local, não uma versão certificada para produção.
