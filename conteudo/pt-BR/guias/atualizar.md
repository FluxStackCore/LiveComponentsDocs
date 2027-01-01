---
titulo: Atualizar o FluxStack
descricao: Uma correção chega com um comando e não toca nos seus arquivos. Versão nova tem outro, que junta as mudanças num branch separado.
---

O framework é um pacote, o `fluxstack`. Os arquivos de `app/` e `config/` são seus, e partiram de um modelo. Por isso há dois comandos:

| O que saiu | Comando | Mexe nos seus arquivos? |
| --- | --- | --- |
| Uma correção: da 1.27.0 para a 1.27.1 | `bun update fluxstack` | Não. Só no `package.json` e no `bun.lock` |
| Uma versão nova: da 1.27 para a 1.28 | O `upgrade`, [logo abaixo](#uma-versao-nova) | Pode mexer, num branch separado |

O `bun update` nunca pula para uma versão nova sozinho: o projeto pede o pacote com `~`, que aceita a 1.27.1 e não a 1.28. Se mesmo assim os dois não combinarem, `bun run dev` e `bun run build` param e dizem o comando a rodar.

Seu projeto tem uma pasta `core/`? Ele é da 1.26 ou de antes: vá para [Da 1.26 para a 1.27](#da-1-26-para-a-1-27).

## Uma versão nova

Com tudo commitado:

```bash sozinho
bunx create-fluxstack@latest upgrade --dry-run
bunx create-fluxstack@latest upgrade
```

O primeiro só mostra o que mudaria. O segundo atualiza **num branch novo**, instala, confere os tipos, roda os testes e o build, e diz como aceitar ou desistir. No fim, lista o que falta **você** fazer, só com o que vale para o seu projeto.

Ele preserva:

- Seus arquivos, suas mudanças, suas dependências e o `bun.lock`.
- Os exemplos que você apagou, que continuam apagados.
- O `.env`, que não é tocado. O comando lista as variáveis novas.

Quando os dois lados mudaram as mesmas linhas, ele para e lista os arquivos. Resolva como num merge comum, faça `git add` e rode o `--continue` que ele mostra.

Se os arquivos do modelo não mudaram entre as duas versões, ele diz isso e não faz nada.

## Da 1.26 para a 1.27

É a última vez que atualizar mexe no framework dentro do seu projeto: a pasta `core/` sai, e o pacote entra no lugar. Os comandos são os mesmos de cima.

O que acontece em cada lugar:

- **`core/`** sai. `@core/...` continua valendo no seu código.
- **`app/client/src/framework/`**: cada arquivo que as páginas importam fica com uma linha, que aponta para o pacote. `LivePage.tsx` e `LiveShell.tsx` continuam seus.
- **`config/system/`**: cada arquivo só aponta para o pacote. `swagger.config.ts` continua seu.
- **`package.json`**: entra `fluxstack`, saem as bibliotecas que só ele usava, e os scripts passam a chamar `flux`.
- **`tsconfig.json` e `vite.config.ts`**: `@core` e os plugins de build apontam para o pacote.

Este site passou por isso. Foram quatro conflitos, nenhum em `core/`: o README que tínhamos reescrito, um comentário em `LivePage.tsx`, uma linha do `.env.example` e a lista de rotas, de onde tínhamos tirado as de login.

### Se você mudou o framework

O `upgrade` mostra como conflito cada arquivo do framework que você tinha mudado, com o comando que lista a sua mudança. Guarde-a antes de apagar, e leve para um lugar que é seu:

| Você tinha mudado | Leve para |
| --- | --- |
| Cabeçalho, rodapé, atributos do `<html>` | `pages/_layout.tsx` |
| A tela de erro ou a de página não encontrada | `pages/_error.tsx`, `pages/_not-found.tsx` |
| Um valor padrão em `config/system/` | O `.env` |
| Um campo novo em `config/system/` | Um arquivo seu, `config/loja.config.ts`. [Como](/docs/referencia/configuracao#a-sua-configuracao) |
| O que o servidor faz ao ligar ou a cada pedido | Um plugin em `plugins/`, com `.use()` em `app/server/index.ts` |
| Uma opção do build | O `vite.config.ts` |

Nos arquivos de `config/system/` e de `framework/` em conflito, fique com o novo: `git checkout --theirs -- <arquivo>`.

> [!ATENCAO]
> Se o seu `config/index.ts` troca uma parte da configuração do framework por outra, o framework deixa de ver essa troca, e **nada falha**. O comando avisa no fim. O valor vai para o `.env`.

### Quando nada disso serve

O Bun guarda uma mudança sua num pacote e a refaz a cada instalação, também na imagem do Docker:

```bash sozinho
bun patch fluxstack
# mude os arquivos em node_modules/fluxstack
bun patch --commit node_modules/fluxstack
```

A mudança fica em `patches/`, no seu Git. Use como último recurso: **ela vale só para a versão em que foi feita**. Enquanto existir, `bun update fluxstack` não sai dessa versão, e você fica sem as correções. Para refazê-la numa versão nova, siga [os comandos do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/patterns/anti-patterns.md#never-modify-the-framework-in-node_modules).

Falta uma opção que serviria a mais gente? [Abra uma issue](https://github.com/FluxStackCore/FluxStack/issues).

### O que os testes não pegam

O comando termina com uma lista. Leia-a mesmo com tudo verde, porque tipos, testes e build passam com estes:

- Script seu que chama `core/cli/index.ts` ou `make:component`: use `bun run cli` e `make:live`.
- Arquivo que **você** criou em `core/`: ele fica lá, e deve ir para `app/` ou `plugins/`.
- Um `.use(...)` seu que se perdeu ao resolver um conflito.
- `.env.production` guardado no Git: tire-o com `git rm --cached .env.production` e troque os segredos que ele tinha.

## Desistir

Até você juntar o branch, nada do seu se perdeu. O comando mostra, no conflito e no fim, as linhas que voltam tudo a como estava:

```bash sozinho
git reset --hard
git switch main
git branch -D fluxstack-upgrade-1.27.0
bun install
```

Copie as da sua tela, e não estas: elas têm o nome do seu branch e, se for o caso, uma linha a mais, que traz de volta o que estava em `core/` fora do Git.

## Quem vem da 1.25 ou de antes

O mesmo comando leva direto à 1.27, com mais três pontos da 1.26:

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

## Se ele não acertar a versão

Num projeto da 1.27 em diante, a versão do modelo está no `package.json`, em `"fluxstack": { "template": "1.27.0" }`. Não a mude à mão. Nos mais antigos, ele lê `core/utils/version.ts` e confere pelos arquivos, porque até a 1.23.0 o build trocava esse número pelo **do seu app**. Se ainda assim errar, diga de qual partiu:

```bash sozinho
bunx create-fluxstack@latest upgrade --from 1.20.1 --dry-run
```

Não sabe qual foi? Tente as próximas da data de criação do projeto e fique com a que der menos conflitos.

## De SPA para páginas no servidor

O comando mantém o modo do projeto. Para mudar de SPA para páginas no servidor depois de atualizar, ponha `RSC_ENABLED=true` no `.env` e rode `bun run dev`: ele lista cada rota de `App.tsx` que ainda não tem página, com o arquivo a criar. Quando a lista sumir, apague `App.tsx` e `main.tsx`. O [passo a passo](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/reference/routing.md#de-spa-para-páginas-no-servidor) traz a troca de cada função do React Router.

## Falhas de segurança

Uma vez por dia, `bun run dev` e `bun run build` perguntam ao npm se há falha conhecida nas dependências, e dizem o que atualizar. Saem da sua máquina só nome e versão dos pacotes públicos. `SECURITY_CHECK=false` desliga.
