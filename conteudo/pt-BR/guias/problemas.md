---
titulo: Problemas comuns
descricao: A mensagem que apareceu, o motivo e o que fazer.
---

## Ao ligar

### "Cannot find module '@app/server/live/...'"

Você apagou componentes de exemplo **e** a pasta `app/server/live/`. Crie a pasta de novo, mesmo vazia, e ligue o servidor.

### "EADDRINUSE" ou porta em uso

Há outro servidor na porta. Feche-o, ou use outra: `bun run dev --port 4000`. Ao rodar dois projetos juntos, mude também a porta do Vite, com `VITE_PORT`.

### Falta um segredo em produção

Defina `JWT_SECRET` e `APP_SESSION_SECRET` no `.env`. Veja [Publicar](/docs/guias/publicar#o-que-definir).

## No build

### "Código do servidor no navegador"

Uma tela `'use client'` importou um valor de `app/server/`, `config/` ou de um módulo do Bun. Esse código iria para todo visitante. Escolha:

- É só um tipo? `import type { Produto } from '@server/produtos'`.
- É uma constante usada dos dois lados? Mova para `app/shared/`.
- É um dado? Leia na página e passe por propriedade.

### "usa useState, que só funciona no navegador"

O arquivo está rodando como server component. Comece-o com `'use client'`.

### "defaultState cannot be sent to the browser"

O estado inicial de um Live Component é copiado para o navegador, e por isso precisa estar escrito por extenso, sem constante importada nem função. Preencha o que for calculado em `onMount()`.

## Nas páginas

### `currentUser()` dá erro

A página é guardada e igual para todos. Declare `export const cache = false`. Veja [Dados e cache](/docs/guias/dados-e-cache#pagina-de-cada-pessoa).

### Mudei o dado e a página não mudou

Faltou `await revalidateTag(...)` com a mesma tag do `cached`. Se você gravou por fora do servidor, com um script, ele não fica sabendo: reinicie, ou use `revalidate` com um prazo.

## No tempo real

### A ação não faz nada, ou é recusada

- O nome está em `publicActions`?
- O botão esperou `$ready`?
- A classe é nova? Reinicie o `bun run dev`.

### Mudei uma lista e a tela não mudou

`push` e mudanças por dentro não avisam. Troque a lista: `this.state.itens = [...this.state.itens, novo]`.

### Os outros veem, e quem clicou não

`this.$room(...).emit()` avisa todos **menos** quem chamou. Use `{ includeSelf: true }`, ou emita de dentro da sala.

### Funciona local, e no servidor não conecta

O proxy está segurando as respostas. Veja a configuração em [Publicar](/docs/guias/publicar#o-proxy-na-frente).

## Na API

### 400 com `CSRF_TOKEN_MISSING`

Todo pedido que grava precisa do token. O cliente `api` já manda. De fora, veja [Quem pode chamar](/docs/guias/api#quem-pode-chamar).

### 403 em `/api/metrics`, `/api/jobs` ou `/api/rooms`

Em produção elas ficam fechadas até você definir `MONITORING_TOKEN` ou `LIVE_API_TOKEN`.

Não achou? [Abra uma issue](https://github.com/FluxStackCore/FluxStack/issues) com a mensagem inteira e a versão.
