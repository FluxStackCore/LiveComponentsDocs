---
titulo: Problemas comuns
descricao: A mensagem que apareceu, o motivo e o que fazer.
---

## Ao ligar

### "EADDRINUSE" ou porta em uso

Há outro servidor na porta. Feche-o, ou use outra: `bun run dev --port 4000`. Ao rodar dois projetos juntos, mude também a porta do Vite, com `VITE_PORT`.

### "O pacote fluxstack instalado é o ..., e os arquivos deste projeto são da ...: não funcionam juntos"

O pacote mudou de versão sem os arquivos do projeto, ou o contrário. A mensagem traz os comandos: um leva o projeto à versão nova, o outro volta o pacote à do projeto. Veja [os dois jeitos de atualizar](/docs/guias/atualizar).

### "make:component saiu na 1.27.0"

Use `make:live`, com as mesmas opções.

### Uma migração com erro

O servidor não liga, e a mensagem diz o arquivo. Nada dele ficou no banco: corrija e ligue de novo. Se o arquivo **já tinha sido aplicado** antes, editar não adianta: escreva [outro](/docs/guias/banco#mudar-uma-tabela).

### Avisos em produção

Nenhum impede de ligar. Falta de `LIVE_STATE_SECRET` ou `RSC_ACTIONS_KEY`: veja [as duas chaves](/docs/guias/trocar-de-versao#as-duas-chaves). "Esqueci a senha" sem envio: veja [Mandar o e-mail](/docs/guias/contas#mandar-o-e-mail). Variável que não muda nada: apague-a do `.env`.

## No build

### "Código do servidor no navegador"

Uma tela `'use client'` importou um valor de `app/server/`, `config/` ou de um módulo do Bun. Esse código iria para todo visitante. O mesmo vale para um web worker, um `url(...)` de CSS ou o `index.html` que aponte para lá. Escolha:

- É só um tipo? `import type { Produto } from '@server/produtos'`.
- É uma constante usada dos dois lados? Mova para `app/shared/`.
- É um dado? Leia na página e passe por propriedade.

### "usa useState, que só funciona no navegador"

O arquivo está rodando como server component. Comece-o com `'use client'`.

### "defaultState cannot be sent to the browser"

O estado inicial de um Live Component é copiado para o navegador, e por isso precisa estar escrito por extenso, sem constante importada nem função. Preencha o que for calculado em `onMount()`.

### Link para uma página que não existe

O endereço do `<RscLink>` não tem um arquivo em `pages/`. Confira a escrita. Se ele só se conhece ao rodar, use `endereco as Href`, de `@core/utils/href`. Logo depois de criar a página, salve com o `bun run dev` ligado: é ele que refaz a lista.

## Nas páginas

### `currentUser()` dá erro

A página é guardada e igual para todos. Declare `export const cache = false`. Veja [Dados e cache](/docs/guias/dados-e-cache#pagina-de-cada-pessoa).

### Mudei o dado e a página não mudou

Faltou `await revalidateTag(...)` com a mesma tag do `cached`. Se você gravou por fora do servidor, com um script, ele não fica sabendo: reinicie, ou use `revalidate` com um prazo.

## No tempo real

### A ação não faz nada, ou é recusada

- O nome está em `publicActions`?
- O botão esperou `$ready`?

### O campo não grava, ou volta ao que era

Falta o nome dele em `static updatableFields`. Para o `initialState` do `Live.use`, em `static mountFields`. No desenvolvimento, a tela e o terminal mostram a linha a escrever; em produção, o navegador recebe `PROPERTY_REJECTED`.

### Mudei uma lista e a tela não mudou

`push` e mudanças por dentro não avisam. Troque a lista: `this.state.itens = [...this.state.itens, novo]`.

### Os outros veem, e quem clicou não

`this.$room(...).emit()` avisa todos **menos** quem chamou. Use `{ includeSelf: true }`, ou emita de dentro da sala.

### Funciona local, e no servidor não conecta

O proxy está segurando as respostas. Veja a configuração em [Publicar](/docs/guias/publicar#o-proxy-na-frente).

## Na API

### 400 com `CSRF_TOKEN_MISSING`

Todo pedido que grava precisa do token. No navegador, o `fetch` já manda. De fora, veja [Quem pode chamar](/docs/guias/api#quem-pode-chamar).

### 403 em `/api/metrics`, `/api/jobs` ou `/api/rooms`

Em produção elas ficam fechadas até você definir `MONITORING_TOKEN` ou `LIVE_API_TOKEN`.

### 404 em `/swagger`

Em produção a documentação da API vem desligada. `SWAGGER_ENABLED=true` a liga.

## No servidor

### O login funciona local, e no servidor não

Em produção o cookie só vale com HTTPS, a não ser em `localhost`. Ponha o HTTPS na frente e defina `TRUST_PROXY=true`.

### O contêiner fica `unhealthy`

Ele pergunta em `/api/ready`. Uma conferência falhou, e o motivo está no log: em geral, o banco, ou um volume em que o usuário 1001 não pode gravar. Se a resposta traz `"pacotes": "failed"`, faltou [instalar o que `dist/` pede](/docs/guias/publicar#so-a-pasta-dist-sem-docker).

Não achou? [Abra uma issue](https://github.com/FluxStackCore/FluxStack/issues) com a mensagem inteira e a versão.
