---
titulo: O que há na 1.27
descricao: O framework saiu de dentro do projeto. Uma correção chega com um comando, e nenhum arquivo seu muda.
---

Até a 1.26, criar um projeto copiava o framework inteiro para dentro dele, na pasta `core/`. Receber uma correção, mesmo de uma linha, era um merge nos seus arquivos. Na 1.27.0 o framework é o pacote `fluxstack`, em `node_modules`:

```bash sozinho
bun update fluxstack
```

É só isso para ir da 1.27.0 a uma 1.27.1. Mudam o `package.json` e o `bun.lock`, e mais nada.

## O que muda no projeto

- **Projeto novo nasce sem `core/`.** Ficam o que é seu (`app/`, `config/`, `plugins/`, `tests/`) e poucos arquivos na raiz. Veja [Pastas do projeto](/docs/referencia/pastas).
- **Os imports são os mesmos.** `@core/...` continua valendo, e agora aponta para o pacote.
- **As telas do framework vêm no pacote**: o roteador, os links, as imagens. Em `app/client/src/framework/` ficou uma linha por arquivo, para `../framework/RscLink` continuar funcionando.
- **Os campos da configuração também.** Os valores continuam no `.env`, e as configurações do seu projeto, em `config/`. Veja [Configuração](/docs/referencia/configuracao#a-sua-configuracao).
- **Uma versão nova, como a 1.28, ainda tem o seu comando**, o [`upgrade`](/docs/guias/atualizar#uma-versao-nova), porque pode mudar também os arquivos que são seus. Se o pacote e o projeto forem de versões que não combinam, o `dev` e o `build` param e dizem o que rodar.

## Já tem um projeto?

O `upgrade` tira a pasta `core/` e liga o pacote, num branch separado, a partir da versão 1.20. Se você nunca mexeu em `core/`, não deve haver nada a resolver ali. Se mexeu, ele mostra o que era e [para onde levar](/docs/guias/atualizar#se-voce-mudou-o-framework).

O passo a passo está em [Atualizar o FluxStack](/docs/guias/atualizar#da-1-26-para-a-1-27).

## Também mudou

- **Build mais rápido.** Com o Bun 1.4, um projeto novo no Linux foi de 6,8 para 3,8 segundos. Com o Bun 1.5, que já era rápido no que pesava, o ganho é pequeno.
- **Menos caminhos para vazar código do servidor.** O build já recusava uma tela que importasse código do servidor. Agora recusa também quando quem aponta para ele é um web worker, um CSS ou o `index.html`. Veja [o erro](/docs/guias/problemas#codigo-do-servidor-no-navegador).
- **O servidor diz quando falta um pacote.** Quem publica só a pasta `dist/`, sem Docker, precisa [instalar o que ela pede](/docs/guias/publicar#so-a-pasta-dist-sem-docker). Faltando, `/api/ready` responde 503 e o log diz o comando.
- **O `dev` voltou a religar sempre.** Com uma página aberta, às vezes ele parava de responder depois de uma mudança no servidor.
- **Erro de import mostra a linha certa**, a do `import` que pede o que não existe.
- **Todo `.env.*` fica fora do Git** em projeto novo, menos o `.env.example`.

## Tempo real

Os pacotes do tempo real vão para a 0.14, e você recebe isto sem mudar nada:

- **Duas pessoas no mesmo campo de uma sala** terminam vendo o mesmo valor. Antes, quem gravou por último podia ficar com o do outro na tela.
- **Menos mensagens.** Uma ação que muda várias vezes um componente `singleton` manda um aviso só a cada pessoa, e uma lista igual à que o navegador já tem não viaja de novo.
- **O que o servidor recusa numa sala volta ao que era**, com o motivo em `$error`.

Para quem usa [só o tempo real](/docs/guias/outros-servidores), com Express ou Fastify:

- **Salas em vários servidores**, com um Redis. É experimental. [Como ligar](/docs/guias/outros-servidores#varios-servidores).
- **Express:** com `app.use(live(app))`, as rotas respondem dali, e não mais do fim do app. Ponha CORS, sessão e as suas conferências antes dessa linha.
- **Fastify:** CORS e cookies valem nas rotas do tempo real, e `app.close()` termina com gente conectada.

O que pede atenção ao atualizar está no [histórico do Live](https://github.com/FluxStackCore/fluxstack-live/blob/main/CHANGELOG.md), em inglês.

## O que saiu

Os dois estavam avisados na 1.26:

- **`make:component`**: agora é só [`make:live`](/docs/referencia/linha-de-comando#gerar-codigo).
- **Plugin que manda código para o navegador como texto** (`context.clientHooks.register`): esse código vira um módulo do plugin, que o projeto importa. Se você tem um assim, o `upgrade` diz o arquivo e a linha, e o [guia de plugins](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/plugins-external.md#browser-code) mostra a troca.

A lista completa está no [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md), e o que trouxe a versão anterior, em [O que chegou na 1.26](/docs/versao-1-26).
