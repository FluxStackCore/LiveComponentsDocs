---
titulo: Atualizar o FluxStack
descricao: Um comando que junta a versão nova com as suas mudanças, num branch separado.
---

O framework fica copiado no seu projeto, então atualizar é um merge. Um comando faz isso, a partir da versão 1.20.

Com tudo commitado:

```bash sozinho
bunx create-fluxstack@latest upgrade --dry-run
bunx create-fluxstack@latest upgrade
```

O primeiro só mostra o que mudaria. O segundo atualiza **num branch novo**, instala, confere os tipos, roda os testes e o build, e diz como aceitar ou desistir. No fim, lista o que falta **você** fazer, só com o que vale para o seu projeto.

## O que ele preserva

- Seus arquivos, suas mudanças, suas dependências e o `bun.lock`.
- Os exemplos que você apagou continuam apagados.
- O `.env` não é tocado. O comando lista as variáveis novas.

## O que você decide

Quando os dois lados mudaram as mesmas linhas, ele para e lista os arquivos. Resolva como num merge comum, faça `git add` e rode o `--continue` que ele mostra.

Leia também a lista do que pede atenção entre as duas versões. Ela vem do [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md).

## Para a 1.26

Três pontos, para quem vem de uma versão anterior:

### O navegador não grava mais sem permissão

Este é o que passa despercebido: tipos, testes e build continuam verdes, e o campo para de gravar. Em cada Live Component em que a tela grava, liste os campos:

```ts app/server/live/LiveCadastro.ts
import { LiveComponent } from '@core/types/types'

export class LiveCadastro extends LiveComponent<typeof LiveCadastro.defaultState> {
  static componentName = 'LiveCadastro'
  static publicActions = ['enviar'] as const
  static updatableFields = ['nome', 'email'] as const // $field e $set
  static mountFields = ['origem'] as const // só o initialState do Live.use
  static defaultState = { nome: '', email: '', origem: '', enviado: false }

  enviar() {
    this.state.enviado = true
  }
}
```

Onde só as ações mudam o estado, `static updatableFields = [] as const`. O comando lista cada classe que falta, com os campos que as suas telas gravam, e o `bun run dev` avisa também, ao ligar.

### Variáveis que saíram

Apague do `.env` `JWT_SECRET` e `APP_SESSION_SECRET`: produção não os pede mais, e nada dependia deles. O servidor lista, ao ligar, essas e as outras que eram aceitas sem efeito. O segredo que faz diferença é o [`LIVE_STATE_SECRET`](/docs/guias/trocar-de-versao#as-duas-chaves).

### O cabeçalho mudou de lugar

`framework/RscNav.tsx` agora é `components/SiteHeader.tsx`, um arquivo seu, e quem o põe na tela é `pages/_layout.tsx`. Se você tinha mudado o antigo, o comando mostra o conflito e a sua mudança, para refazê-la no novo.

Este site passou pelos três. O que mais deu trabalho foi o cabeçalho.

## Se ele não acertar a versão

Ele lê a versão em `core/utils/version.ts` e, em projetos antigos, confere pelos arquivos, porque até a 1.23.0 o build trocava esse número pelo **do seu app**. Se ainda assim errar, diga de qual partiu:

```bash sozinho
bunx create-fluxstack@latest upgrade --from 1.20.1 --dry-run
```

Não sabe qual foi? Tente as próximas da data de criação do projeto e fique com a que der menos conflitos.

## De SPA para páginas no servidor

O comando mantém o modo do projeto. Para mudar de SPA para páginas no servidor depois de atualizar, ponha `RSC_ENABLED=true` no `.env` e rode `bun run dev`: ele lista cada rota de `App.tsx` que ainda não tem página, com o arquivo a criar. Quando a lista sumir, apague `App.tsx` e `main.tsx`. O [passo a passo](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/reference/routing.md#de-spa-para-páginas-no-servidor) traz a troca de cada função do React Router.

## Falhas de segurança

Uma vez por dia, `bun run dev` e `bun run build` perguntam ao npm se há falha conhecida nas dependências, e dizem o que atualizar. Saem da sua máquina só nome e versão dos pacotes públicos. `SECURITY_CHECK=false` desliga.
