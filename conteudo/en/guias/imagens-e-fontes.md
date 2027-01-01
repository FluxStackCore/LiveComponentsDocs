---
titulo: Images, fonts and scripts
descricao: Images at the right size, fonts from your own site, and third-party scripts that load at the right time.
---

## Images in the project

Install the converter once:

```bash
bun add -d sharp
```

Keep the image next to the page and import it with `?image`:

```tsx app/client/src/pages/about-us/index.tsx
import { Image } from '../../framework/Image'
import cover from './cover.png?image'

export const title = 'About us'

export default function AboutUs() {
  return <Image src={cover} alt="The front of the store" priority />
}
```

The build generates WebP versions at 640, 1080 and 1920 pixels, and the browser downloads the one that fits the screen. The dimensions go in the HTML, so the text does not jump when the image arrives.

- Use `priority` only on the largest image at the top of the page. The others wait until the reader gets close.
- If it does not fill the whole width, say how much it takes: `sizes="(max-width: 700px) 100vw, 50vw"`.
- Nothing is converted in `bun run dev`.
- SVG does not need this: `import logo from './logo.svg'` and `<img src={logo} alt="" />`.

An image uploaded by someone is served as it came. For those, set `width` and `height`.

## Static files

Whatever is in `app/client/public/` opens at the root of the site: `app/client/public/manual.pdf` is `/manual.pdf`.

## Fonts

The default font is the system one, which costs nothing to load. For another, serve it from your own site:

```bash
bun add @fontsource-variable/archivo
```

```css app/client/src/index.css mudar
 @import "tailwindcss";
+@import "@fontsource-variable/archivo";
+
+body {
+  font-family: "Archivo Variable", ui-sans-serif, sans-serif;
+}
```

The browser downloads only the character set the page uses. Restart `bun run dev` after installing.

## Third-party scripts

Analytics, chat, maps. A `<script>` with code inside, written in the page, runs only on the **first** visit: whoever arrives through a link never runs it. `<Script>` runs in both cases, once only:

```tsx app/client/src/pages/talk-to-us.tsx
import { Script } from '../framework/Script'

export const title = 'Talk to us'

export default function TalkToUs() {
  return (
    <div className="p-10 text-white">
      <h1>Talk to us</h1>
      <Script id="chat-queue">{`window.chatQueue = window.chatQueue || []`}</Script>
      <Script src="https://example.com/chat.js" strategy="lazy" data-account="42" />
    </div>
  )
}
```

- `strategy="lazy"` waits for the browser to be idle. Good for what nobody is waiting for.
- `onReady`, `onLoad` and `onError` tell you what happened. Like any event, they only work in a `'use client'` file.
- With code inside, `id` is required. Never build that text from something a visitor sent.

To cover the whole site, put it in `pages/_layout.tsx`.

If you turned on the [content security policy](/docs/guias/publicar#cabecalhos-de-seguranca), add the address of the service to it.
