---
titulo: Imagens e fontes
descricao: Imagens do tamanho certo para cada tela, e fontes servidas pelo próprio site.
---

## Imagens do projeto

Instale o conversor uma vez:

```bash
bun add -d sharp
```

Guarde a imagem ao lado da página e importe com `?image`:

```tsx app/client/src/pages/quem-somos/index.tsx
import { Image } from '../../framework/Image'
import capa from './capa.png?image'

export const title = 'Quem somos'

export default function QuemSomos() {
  return <Image src={capa} alt="A fachada da loja" priority />
}
```

O build gera versões em WebP de 640, 1080 e 1920 pontos, e o navegador baixa a que cabe na tela. As medidas vão no HTML, então o texto não pula quando a imagem chega.

- `priority` só na maior imagem do começo da página. As outras esperam a tela chegar perto.
- Se ela não ocupa a largura toda, diga quanto: `sizes="(max-width: 700px) 100vw, 50vw"`.
- Em `bun run dev` nada é convertido.
- SVG não precisa disso: `import logo from './logo.svg'` e `<img src={logo} alt="" />`.

Uma imagem enviada por alguém sai como chegou. Nela, informe `width` e `height`.

## Arquivos soltos

O que estiver em `app/client/public/` abre na raiz do site: `app/client/public/manual.pdf` é `/manual.pdf`.

## Fontes

A fonte padrão é a do sistema, que não pesa nada. Para outra, sirva do seu próprio site:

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

O navegador baixa só o conjunto de letras que a página usa. Reinicie o `bun run dev` depois de instalar.
