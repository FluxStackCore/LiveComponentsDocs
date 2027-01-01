---
titulo: 1. Criar o projeto
descricao: O que vamos construir, o primeiro servidor no ar e uma volta pelas pastas.
---

Neste tutorial você faz o **Plateia**: quem dá uma aula ou palestra cria um evento, e quem assiste manda perguntas pelo celular. As perguntas aparecem na hora para todo mundo, e as mais votadas sobem.

No fim ele terá login, banco de dados, tempo real, permissões, testes e estará pronto para ir ao ar. São oito capítulos curtos, e cada um termina com algo para conferir na tela.

> [!NOTA]
> Ajuda já ter visto React e TypeScript. Não é preciso conhecer Bun, Elysia nem Next.js.

## Instalar o Bun

O FluxStack roda no [Bun](https://bun.sh/docs/installation), versão 1.2 ou mais nova. Confira a sua:

```bash
bun --version
```

## Criar o projeto

```bash
bunx create-fluxstack plateia --db sqlite
cd plateia
bun run dev
```

`--db sqlite` guarda contas e sessões num arquivo, `data/app.sqlite`. Não há nada para instalar: o SQLite já vem no Bun. Há também [`--db postgres`](/docs/guias/postgres).

Se o terminal perguntar como montar as páginas, escolha **SSR**. Abra `http://localhost:3000`: é o app de exemplo, com contadores, chat e login.

## Tirar os exemplos

Os exemplos são bons para passear, mas vamos começar do zero. Pare o servidor com `Ctrl+C` e apague-os:

```bash
bun exec "cd app/client/src/pages && rm -rf blog ApiTestPage.tsx HomePage.tsx api-test.tsx auth.tsx counter.tsx form.tsx ping-pong.tsx room-chat.tsx shared-counter.tsx sobre.tsx"
bun exec "cd app && rm -rf client/src/live client/src/components/Welcome.tsx client/src/App.tsx client/src/main.tsx server/live && mkdir server/live"
bun exec "rm tests/blog.test.ts"
```

`bun exec` roda comandos simples do mesmo jeito no Windows, no macOS e no Linux.

`App.tsx` e `main.tsx` só servem a quem cria o projeto como SPA. As pastas `pages/entrar` e `pages/conta`, com o login, ficam: vamos usá-las no capítulo 4. Por isso não criamos com `--empty`, que tira as telas de login também.

Depois de entrar, o exemplo leva a pessoa ao blog, que acabou de sair. O TypeScript até acusa: link para página que não existe é erro. Mude os dois destinos:

```ts app/client/src/pages/entrar/actions.ts mudar
   const result = await login(input.data)
-  if (result.ok) redirect('/blog')
+  if (result.ok) redirect('/')
...
     if (canSendEmails()) after(() => requestEmailVerification(result.user))
-    redirect('/blog')
+    redirect('/')
```

Troque a página inicial:

```tsx app/client/src/pages/index.tsx
export const title = 'Plateia'
export const nav = 'Início'

export default function Inicio() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Plateia</h1>
      <p className="mt-2 text-gray-400">Perguntas ao vivo para aulas e palestras.</p>
    </div>
  )
}
```

Ligue de novo:

```bash
bun run dev
```

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `app/client/src/pages/` | As páginas. Cada arquivo é um endereço |
| `app/client/src/live/` | As telas de tempo real |
| `app/server/` | Rotas da API, login, banco e as classes de tempo real |
| `config/` | As configurações, lidas do `.env` e conferidas ao ligar |
| `tests/` | Os testes |

O framework não está entre elas: é o pacote `fluxstack`, em `node_modules`, e [se atualiza como qualquer outro](/docs/guias/atualizar). Ele vem em TypeScript, sem compilar. Quando algo surpreender, "ir para a definição" no editor mostra a resposta.

## Confira

- `http://localhost:3000` mostra o título Plateia.
- O menu do topo tem só **Início**, além do link **Entrar**.
- Mude o texto da página e salve: a tela atualiza sozinha.
