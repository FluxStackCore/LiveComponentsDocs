---
titulo: Server Actions
descricao: As funções disponíveis dentro de uma ação, e as opções de configuração.
---

Guia com exemplos: [Formulários](/docs/guias/formularios).

## Declarar

Num arquivo que começa com `'use server'`, toda função `async` exportada é uma ação. Também dá para escrever `'use server'` na primeira linha de uma função dentro de um server component.

| Chamada | Assinatura |
| --- | --- |
| `<form action={acao}>` | `(formulario: FormData)` |
| `useActionState(acao, inicial)` | `(estado, formulario: FormData)` |
| De um evento, em `startTransition` | O que você quiser, com dados simples |

## Dentro da ação

| Função | De | O que faz |
| --- | --- | --- |
| `parseInput(schema, entrada)` | `@server/action` | `{ ok: true, data }` ou `{ ok: false, errors }`, com a mensagem de cada campo |
| `t` | `@server/action` | Os schemas do Elysia |
| `saveUpload(arquivo, { folder })` | `@server/action` | Grava o [arquivo de um formulário](/docs/guias/arquivos#num-formulario) e devolve o endereço |
| `actionRequest()` | `@server/action` | `{ url, headers, ip, cookies }` |
| `currentUser()` | `@server/auth/action` | Quem entrou, ou `null` |
| `login({ email, password })` | `@server/auth/action` | Entra. `{ ok: true, user }` ou `{ ok: false, retryAfter? }` |
| `register({ name, email, password })` | `@server/auth/action` | Cria a conta e entra |
| `requestPasswordReset(email)`, `resetPassword(token, senha)` | `@server/auth/action` | ["Esqueci a senha"](/docs/guias/contas) |
| `requestEmailVerification(pessoa, novo?)`, `verifyEmail(token)` | `@server/auth/action` | Confirma o e-mail, ou troca por outro |
| `changeOwnPassword(atual, nova)`, `checkPassword(pessoa, senha)` | `@server/auth/action` | Troca a senha de quem entrou, ou só a confere |
| `actionGuard()` | `@server/auth/action` | `logout()` e o que mais houver do login |
| `getRateLimiter().hit(chave, segundos)` | `@server/auth` | Conta e devolve quantas vezes, nesse prazo |
| `revalidateTag`, `revalidatePath` | `@server/cache` | Descarta dados e páginas |
| `after(fn)` | `@server/background` | Roda depois da resposta |

`cookies.set(nome, valor, { maxAge })` grava com `httpOnly`, `sameSite=lax` e, em produção, `secure`.

Os que mandam e-mail precisam do [envio configurado](/docs/guias/contas#mandar-o-e-mail). Para testar uma ação, [`runAction`](/docs/guias/testes#um-formulario).

## Como se comporta

- As ações de uma aba rodam uma por vez, na ordem.
- Campo em branco chega como `''`. Em `parseInput`, um campo `t.Optional` em branco é tratado como ausente.
- Erro lançado mostra o `_error.tsx` da pasta. Para o que é esperado, devolva um estado.
- Se o servidor não responde, o formulário fica como está, com um aviso para tentar de novo. O envio **pode ter chegado**: ação que não pode repetir precisa reconhecer a repetição.

## Valores presos à ação

| Como chega | No HTML |
| --- | --- |
| Variável de fora, numa ação declarada no server component | Cifrada |
| `acao.bind(null, valor)` ou `<input type="hidden">` | **Legível e alterável** |

Mesmo cifrado, o valor pode ser reenviado. Confira a permissão.

## Configuração

| Variável | Padrão | Uso |
| --- | --- | --- |
| `RSC_ACTIONS_MAX_BODY_BYTES` | `1048576` | Tamanho máximo do envio |
| `RSC_ACTIONS_ALLOWED_ORIGINS` | vazio | Endereços públicos, se o proxy troca o `Host` |
| `RSC_ACTIONS_KEY` | sorteada no build | Mantém formulários abertos funcionando entre deploys |
