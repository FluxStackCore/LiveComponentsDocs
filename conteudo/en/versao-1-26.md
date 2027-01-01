---
titulo: What arrived in 1.26
descricao: From create to a live site, with login, database and real time already in place.
---

> [!NOTA]
> This page is about the previous version, and everything in it still holds. See [what is new in 1.27](/docs/novidades).

Up to 1.25, starting was easy and finishing was up to you: complete accounts, table changes and switching versions without disconnecting anyone were missing. 1.26.0 closed that path. Between `create` and the live site, what every project needs is already done.

## To start

- **`--empty`**: a project without the examples, with only the home page and the login API. See [Command line](/docs/referencia/linha-de-comando#criar-um-projeto).
- **`--db sqlite` or `--db postgres`**: accounts, sessions and jobs stored, and your tables in [migrations](/docs/guias/banco#suas-tabelas).

## Accounts

- ["Forgot password", e-mail confirmation and password change](/docs/guias/contas), screens included.
- Closed sign-up and `make:admin`, which creates [the first administrator](/docs/guias/contas#o-primeiro-administrador).

## Pages

- [A part for each person](/docs/guias/parte-pessoal) inside a cached page.
- A page whose lifetime ended [answers right away](/docs/guias/dados-e-cache#quando-o-prazo-vence), and renders again in the background.
- [Request rules](/docs/guias/regras-de-pedido): redirecting and sending people to sign in, in one place.
- [A link to a page that does not exist](/docs/guias/paginas#links-conferidos) is a type error.
- [Title and cover image of the site](/docs/guias/paginas#titulo-e-capa-para-o-site-inteiro) written once, in the layout.
- The [header](/docs/guias/paginas#o-cabecalho-do-site) is yours, outside the framework folder.
- [`<Script>`](/docs/guias/imagens-e-fontes#scripts-de-terceiros) for what comes from outside.

## Real time

- [Who is in the room](/docs/guias/salas#quem-esta-na-sala), and who is typing.
- [Lists](/docs/guias/tempo-real#listas) send only the item that changed.
- Without `updatableFields`, the browser [writes no field at all](/docs/guias/tempo-real#campos-de-formulario).

## Deploy

- A `Dockerfile` in the root, to [deploy straight from Git](/docs/guias/publicar#direto-do-git).
- [Switch versions](/docs/guias/trocar-de-versao) without losing requests.
- [`/api/ready`](/docs/guias/monitorar#saude), so the platform knows when to send visitors.

## Tests

- [`runAction`](/docs/guias/testes#um-formulario) runs a Server Action, with or without someone signed in.
- [`testLive`](/docs/guias/testes#o-tempo-real) connects several clients, without a browser.

## Coming from 1.25 or earlier?

There is one point the tests do not catch, so it is worth reading before you update: [Coming from 1.25 or earlier](/docs/guias/atualizar#quem-vem-da-1-25-ou-de-antes).
