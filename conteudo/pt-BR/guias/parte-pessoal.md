---
titulo: Uma parte de cada pessoa
descricao: A página sai guardada, na hora, e só um pedaço dela é montado para quem pediu.
---

Uma página de produto é igual para todos, menos o carrinho no canto. Montar a página inteira para cada pessoa, só por causa dele, é caro. Com `personal`, a página sai do cache na hora e o servidor monta **só o pedaço** da pessoa, na mesma resposta.

O Next.js chama isso de Partial Prerendering.

## Um exemplo

```tsx app/client/src/pages/vitrine.tsx
import { cached } from '@server/cache'
import { currentUser } from '@server/page'
import { personal } from '../framework/personal'

const lerVitrine = cached(async () => ['Caderno', 'Caneta'], { key: 'vitrine', tags: ['vitrine'] })

const Saudacao = personal('saudacao', async ({ chamada }: { chamada: string }) => {
  const pessoa = await currentUser() // só aqui dentro
  if (!pessoa) return <a href="/entrar">Entrar</a>
  return (
    <a href="/conta">
      {chamada}, {pessoa.toJSON().name}
    </a>
  )
})

export const title = 'Vitrine'
export const cache = { tags: ['vitrine'] }

export default async function Vitrine() {
  return (
    <div className="p-10 text-white">
      <Saudacao chamada="Olá" fallback={<a href="/conta">Minha conta</a>} />
      <ul>
        {(await lerVitrine()).map((nome) => (
          <li key={nome}>{nome}</li>
        ))}
      </ul>
    </div>
  )
}
```

- **O nome** (`'saudacao'`) é único no app. Repetido, o build para.
- **O `fallback`** aparece até a parte chegar, e fica no lugar dela sem JavaScript, para um robô ou se ela falhar. Ponha algo que sirva sozinho, como um link.
- **As propriedades** são dados simples: texto, número, lista, objeto. Função, data e `children` não passam.

## Quando ela se atualiza

Depois de uma Server Action, de uma gravação pelo cliente `api` e quando alguém entra ou sai, em qualquer aba. Gravou com `fetch` direto? Chame `refresh()`, de `framework/navigation`.

Ao navegar por um link, a página vem do cache e as partes chegam num segundo pedido, só de quem pediu.

## O que pode dar errado, e o que acontece

| Se a parte... | A página |
| --- | --- |
| Demora | Não espera. As outras partes também não |
| Lança um erro ou chama `notFound()` | Segue, com o `fallback`. O erro vai para o log |
| Chama `redirect()` | Vai para o outro endereço |

## O que é garantido, e o que é com você

A cópia guardada, a do build e a da CDN levam só o `fallback`. A resposta que traz uma parte nunca sai como pública.

Continua com você o que nenhum framework separa:

- **Uma variável no topo do arquivo** é de todos os pedidos. Não guarde ali o dado de alguém.
- **`cached` dentro da parte** precisa receber o id da pessoa como argumento. Crie-o no topo do arquivo.

> [!ATENCAO]
> O HTML de uma página com parte pessoal não fica na CDN, nem para quem não entrou. O seu servidor continua sem montar a página, mas responde a todas as visitas. Uma parte na moldura da raiz faz isso com o site inteiro.

## Qual dos três usar

| Você quer | Use |
| --- | --- |
| Um pedaço da pessoa, que apareça junto com a página | `personal` |
| Só o nome no menu, e a página na CDN | `useSessionUser()`, numa tela `'use client'` |
| A página toda é da pessoa | [`export const cache = false`](/docs/guias/dados-e-cache#pagina-de-cada-pessoa) |
