---
titulo: Several languages
descricao: Each page at /about and at /pt-BR/about, with texts checked by TypeScript.
---

Create the `messages/` folder and the site gains languages. Without it, none of this is added to the project. This site works that way: try switching to Portuguese at the top.

## The texts

```ts app/client/src/messages/en.ts
export default {
  welcome: {
    title: 'Contact us',
    send: 'Send',
    notes: { one: '{count} message', other: '{count} messages' },
  },
}
```

```ts app/client/src/messages/pt-BR.ts
import type en from './en'
type Same<T> = { [K in keyof T]: T[K] extends string ? string : Same<T[K]> }

export default {
  welcome: {
    title: 'Fale conosco',
    send: 'Enviar',
    notes: { one: '{count} recado', other: '{count} recados' },
  },
} satisfies Same<typeof en>
```

```ts app/client/src/messages/index.ts
import { createI18n } from '../framework/i18n'
import type { Texts } from '../framework/translate'
import en from './en'
import ptBR from './pt-BR'

export const i18n = createI18n({ en }, { 'pt-BR': ptBR }) // the default; then, the others
export const { getT, getLang, href, LanguageSwitch } = i18n

export type TextsOf<Group extends keyof typeof en> = Texts<keyof (typeof en)[Group] & string>
```

`satisfies` makes the build fail if a translation is missing. Without it, the text comes out in the default language, with a warning.

## On the page

```tsx app/client/src/pages/contact-us/index.tsx
import type { Metadata } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'
import { getT, href } from '../../messages'
import { SendButton } from './SendButton'

export const metadata = (): Metadata => ({ title: getT('welcome')('title') })
export const nav = () => getT('welcome')('title')

export default function ContactUs() {
  const t = getT('welcome')
  return (
    <div className="p-10 text-white">
      <h1>{t('title')}</h1>
      <p>{t('notes', { count: 3 })}</p>
      <RscLink href={href('/')}>←</RscLink>
      <SendButton texts={t.texts} />
    </div>
  )
}
```

`metadata` and `nav` are **functions**, because the language changes from page to page. And every link goes through `href()`; without it, the link leads to the default language.

## In a client component

It receives as a prop only the group it needs, already translated:

```tsx app/client/src/pages/contact-us/SendButton.tsx
'use client'
import { createT } from '../../framework/translate'
import type { TextsOf } from '../../messages'

export function SendButton({ texts }: { texts: TextsOf<'welcome'> }) {
  const t = createT(texts)
  return <button>{t('send')}</button>
}
```

## What comes with it

- `<html lang>`, the canonical address and the links between languages for search engines. Set `APP_URL`, because search engines only accept the full address.
- The addresses of each language in `/sitemap.xml` and in the build.
- Whoever opens `/` for the first time goes to the language of their browser. A switch made on the site is remembered.

## Long texts

Articles and products are not messages. Look them up by `getLang()`, and in `staticParams` return the list for each language. This site reads one file per page and per language.
