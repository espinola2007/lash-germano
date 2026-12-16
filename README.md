# Lash Germano

A aplicação Cloudflare atual está na **raiz deste repositório**, junto de
`cloudflare-worker.ts`, `wrangler.jsonc`, `shared/` e `tests/`.
`atelier-cilios/` é uma cópia histórica do servidor Express e não deve ser
selecionada como diretório de build ou publicação.

## Cloudflare Workers Builds

Configure no painel do Worker existente:

| Campo | Valor |
| --- | --- |
| Root directory (produção e prévia) | `/` |
| Build command | `npm run build` |
| Deploy command de produção | `npx wrangler deploy` |
| Deploy command de prévia | `npx wrangler preview` |

O lockfile da raiz fixa a resolução validada do Wrangler em 4.173.0,
compatível com `preview`. Não instale as dependências de `atelier-cilios/`
para publicar este Worker. Não copie nem recrie D1, secrets ou bindings.

Para execução manual na raiz, `npm run preview:cloudflare` e
`npm run deploy:cloudflare` selecionam explicitamente `./wrangler.jsonc`.
Esses comandos publicam na Cloudflare; os testes locais não os executam.

O diretório de build é uma configuração do serviço Workers Builds no painel,
não uma opção de `wrangler.jsonc`:
[referência Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).
Confira também configurações específicas de prévias já existentes; alterações
na configuração base podem não atualizar uma prévia criada anteriormente.

## Validação local na raiz

```powershell
npm ci
npm run build
node --experimental-strip-types --test tests/services.test.mjs tests/agenda.test.mjs
npm audit
npm run test:e2e:local
```

O E2E cria Worker e D1 locais isolados na porta 8799 e intercepta navegações
externas. Os resultados ficam em `test-results/`, ignorado pelo Git.
