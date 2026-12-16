# Cópia histórica — não publicar na Cloudflare

Esta pasta preserva uma versão anterior do projeto Express.
A aplicação atualizada está um nível acima, na raiz do repositório, que contém
`cloudflare-worker.ts`, `wrangler.jsonc`, `shared/` e `tests/`.

Configure Root directory como `/` em Workers Builds, nunca `/atelier-cilios`.
Esta cópia não possui Wrangler declarado nem configuração Worker própria;
seu lockfile mantém dependências antigas e não é o lockfile de produção.

Não mova arquivos, não copie dados locais e não use esta pasta como origem
de deploy. Consulte o README da raiz para build, testes e publicação.
