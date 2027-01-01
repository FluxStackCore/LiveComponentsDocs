---
titulo: Contas completas
descricao: "Esqueci a senha", confirmar o e-mail, fechar o cadastro e criar o primeiro administrador.
---

As telas já vêm prontas. Para pôr no ar faltam duas coisas suas: por onde o e-mail sai e qual é o endereço do site.

| Tela | O que faz |
| --- | --- |
| `/entrar` | Entrar e criar conta |
| `/entrar/esqueci` | Pede o link para trocar a senha |
| `/entrar/nova-senha` | Aberta pelo link: troca a senha e encerra as sessões em todos os aparelhos |
| `/entrar/confirmar-email` | Aberta pelo link: um botão confirma o e-mail |
| `/entrar/desfazer-email` | Aberta pelo aviso ao endereço antigo: desfaz uma troca de e-mail |
| `/conta` | E-mail confirmado ou não, trocar o e-mail e trocar a senha |

São arquivos seus, em `app/client/src/pages/entrar/` e `app/client/src/pages/conta/`, e funcionam sem JavaScript. Um projeto criado com `--empty` vem sem elas, só com as rotas da API.

Em desenvolvimento não falta nada: **o link aparece no terminal**. Crie uma conta, peça "esqueci a senha" e abra o endereço que o `bun run dev` mostrar.

## Mandar o e-mail

O envio é uma função sua. Nada no framework depende de um serviço. Com o [Resend](https://resend.com), por exemplo, a chave vem do `.env`:

```ts config/mail.config.ts
import { config, defineConfig } from '@core/config/define'

export const mailConfig = defineConfig({ key: config.string('RESEND_API_KEY', '') })
```

```ts app/server/auth/mail.ts mudar
+import { mailConfig } from '@config/mail.config'
 import { appConfig } from '@config/system/app.config'
 import type { Mailer, MailMessage } from './contracts'
 
-export const mailer: Mailer | null = null
+const enviar: Mailer = async ({ to, subject, text, html }) => {
+  const resposta = await fetch('https://api.resend.com/emails', {
+    method: 'POST',
+    headers: { authorization: `Bearer ${mailConfig.key}`, 'content-type': 'application/json' },
+    body: JSON.stringify({ from: 'Meu site <oi@meusite.com>', to, subject, text, html }),
+  })
+  if (!resposta.ok) throw new Error(`O envio respondeu ${resposta.status}`)
+}
+
+export const mailer: Mailer | null = mailConfig.key ? enviar : null
```

O `null` sem a chave importa: o build e os testes também leem este arquivo. Os textos das mensagens estão logo abaixo, no mesmo arquivo.

Falta o endereço do site, no ambiente do **servidor**. É dele que saem os links, e nunca do pedido de quem pediu:

```env
APP_URL=https://meusite.com
RESEND_API_KEY=
```

Sem um dos dois, em produção, o servidor liga com um aviso, e quem pede um link lê que o site não consegue enviar e-mail.

Se a sua função falhar, a mensagem volta para a [fila](/docs/guias/segundo-plano) e é tentada de novo. Com banco, a fila sobrevive a uma queda.

## Exigir o e-mail confirmado

Por padrão, quem não confirmou usa o site normalmente. Onde isso importa, confira:

```ts app/client/src/pages/convite/actions.ts
'use server'
import { currentUser } from '@server/auth/action'
import { redirect } from '../../framework/control-flow'

export async function convidar(): Promise<{ erro?: string }> {
  const pessoa = await currentUser()
  if (!pessoa) redirect('/entrar')
  if (!pessoa.isEmailVerified?.()) return { erro: 'Confirme seu e-mail antes de convidar alguém.' }
  return {}
}
```

Num Live Component, é `this.$auth.session?.emailVerified`.

## O primeiro administrador

Com banco (`--db sqlite` ou `--db postgres`):

```bash sozinho
bun run cli make:admin ana@exemplo.com
```

- **Não há conta com esse e-mail:** pergunta nome e senha e cria, mesmo com o cadastro fechado.
- **Há, com o e-mail confirmado:** mostra de quem é e pede confirmação. Num script, use `--yes`.
- **Há, sem confirmar:** pede uma senha nova. Um estranho pode ter criado a conta com o seu e-mail, e a senha dele abriria o papel.

O papel vale em `static auth = { roles: ['admin'] }` e em `pessoa.getRoles?.()`. Um servidor que já está ligado o vê em até um minuto.

> [!NOTA]
> A imagem Docker não leva a linha de comando. Com Postgres, rode o comando na sua máquina, com o `DATABASE_URL` de produção. Com SQLite, a receita está no [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/account-emails.md#o-primeiro-administrador).

## Fechar o cadastro

Para um sistema interno, ponha no `.env`:

```env
AUTH_REGISTRATION=closed
```

O formulário de criar conta some de `/entrar`, e a API responde 403. Quem já tem conta continua entrando.

> [!ATENCAO]
> Com o cadastro **aberto**, qualquer visitante descobre se um e-mail tem conta: ao tentar se cadastrar com ele, lê "Este e-mail já está em uso". "Esqueci a senha" e o login não contam nada. Se saber quem é seu cliente já é um problema, feche o cadastro.

## O que já é cuidado

- O link vale uma vez e tem prazo: 1 hora para a senha, 24 horas para o e-mail. No banco fica só o hash dele.
- "Esqueci a senha" responde a mesma coisa com e sem conta.
- Trocar a senha encerra as outras sessões e avisa por e-mail. Quem trocou continua dentro.
- Quando o e-mail da conta muda, o endereço antigo é avisado. Se estava confirmado, o aviso traz um link que desfaz a troca por 7 dias.
- São cinco mensagens de cada tipo por hora (`AUTH_EMAILS_PER_HOUR`).
- Muitos erros de senha vindos de fora não trancam quem já entrou na conta naquele navegador.

Atrás de um proxy, defina `TRUST_PROXY=true`, ou todos os visitantes dividem os mesmos limites.

## O que não vem

Dois fatores, chaves de acesso (passkeys) e login de empresa (SSO). Para isso, use uma biblioteca de contas no lugar destas.

Entrar com Google e GitHub não vem pronto, mas há um [passo a passo](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/social-login.md) sobre estas mesmas contas. Ele foi testado com provedores de mentira: confira com os de verdade antes de publicar.
