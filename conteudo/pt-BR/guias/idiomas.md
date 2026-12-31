---
titulo: Vários idiomas
descricao: Cada página em /sobre e em /en/sobre, com textos conferidos pelo TypeScript.
---

Crie a pasta `messages/` e o site passa a ter idiomas. Sem ela, nada disso entra no projeto. Este site funciona assim: experimente trocar para inglês no topo.

## Os textos

```ts app/client/src/messages/pt-BR.ts
export default {
  boasVindas: {
    titulo: 'Fale conosco',
    enviar: 'Enviar',
    recados: { one: '{count} recado', other: '{count} recados' },
  },
}
```

```ts app/client/src/messages/en.ts
import type ptBR from './pt-BR'
type Same<T> = { [K in keyof T]: T[K] extends string ? string : Same<T[K]> }

export default {
  boasVindas: {
    titulo: 'Contact us',
    enviar: 'Send',
    recados: { one: '{count} message', other: '{count} messages' },
  },
} satisfies Same<typeof ptBR>
```

```ts app/client/src/messages/index.ts
import { createI18n } from '../framework/i18n'
import type { Texts } from '../framework/translate'
import en from './en'
import ptBR from './pt-BR'

export const i18n = createI18n({ 'pt-BR': ptBR }, { en }) // o padrão; depois, os outros
export const { getT, getLang, href, LanguageSwitch } = i18n

export type TextsOf<Group extends keyof typeof ptBR> = Texts<keyof (typeof ptBR)[Group] & string>
```

O `satisfies` faz o build falhar se faltar uma tradução. Sem ele, o texto sai no idioma padrão, com um aviso.

## Na página

```tsx app/client/src/pages/fale/index.tsx
import type { Metadata } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'
import { getT, href } from '../../messages'
import { Botao } from './Botao'

export const metadata = (): Metadata => ({ title: getT('boasVindas')('titulo') })
export const nav = () => getT('boasVindas')('titulo')

export default function Fale() {
  const t = getT('boasVindas')
  return (
    <div className="p-10 text-white">
      <h1>{t('titulo')}</h1>
      <p>{t('recados', { count: 3 })}</p>
      <RscLink href={href('/')}>←</RscLink>
      <Botao textos={t.texts} />
    </div>
  )
}
```

`metadata` e `nav` são **funções**, porque o idioma muda a cada página. E todo link passa por `href()`; sem ele, leva ao idioma padrão.

## Numa tela do navegador

Ela recebe por propriedade só o grupo de que precisa, já traduzido:

```tsx app/client/src/pages/fale/Botao.tsx
'use client'
import { createT } from '../../framework/translate'
import type { TextsOf } from '../../messages'

export function Botao({ textos }: { textos: TextsOf<'boasVindas'> }) {
  const t = createT(textos)
  return <button>{t('enviar')}</button>
}
```

## O que vem junto

- `<html lang>`, endereço oficial e os links entre idiomas para os buscadores. Defina `APP_URL`, porque eles só aceitam o endereço inteiro.
- Os endereços de cada idioma no `/sitemap.xml` e no build.
- Quem abre `/` pela primeira vez vai para o idioma do navegador. A troca feita no site fica guardada.

## Textos longos

Artigos e produtos não são mensagens. Busque-os por `getLang()`, e em `staticParams` devolva a lista de cada idioma. Este site lê um arquivo por página e por idioma.
