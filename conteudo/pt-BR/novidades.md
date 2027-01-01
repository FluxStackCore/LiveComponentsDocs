---
titulo: O que há na 1.26
descricao: Do create ao site no ar, com login, banco e tempo real já prontos.
---

Até aqui, começar era fácil e terminar era com você: faltavam as contas completas, as mudanças de tabela e a troca de versão sem derrubar ninguém. A 1.26.0 fecha esse caminho. Entre o `create` e o site no ar, o que todo projeto precisa já está feito.

## Para começar

- **`--empty`**: um projeto sem os exemplos, só com a página inicial e a API de login. Veja [Linha de comando](/docs/referencia/linha-de-comando#criar-um-projeto).
- **`--db sqlite` ou `--db postgres`**: contas, sessões e tarefas guardadas, e as suas tabelas em [migrações](/docs/guias/banco#suas-tabelas).

## Contas

- ["Esqueci a senha", confirmar e-mail e trocar a senha](/docs/guias/contas), com as telas prontas.
- Cadastro fechado e `make:admin`, que cria [o primeiro administrador](/docs/guias/contas#o-primeiro-administrador).

## Páginas

- [Uma parte de cada pessoa](/docs/guias/parte-pessoal) dentro de uma página guardada.
- Página com prazo vencido [responde na hora](/docs/guias/dados-e-cache#quando-o-prazo-vence), e é refeita por trás.
- [Regras de pedido](/docs/guias/regras-de-pedido): redirecionar e levar ao login num lugar só.
- [Link para página que não existe](/docs/guias/paginas#links-conferidos) é erro de tipo.
- [Título e capa do site](/docs/guias/paginas#titulo-e-capa-para-o-site-inteiro) escritos uma vez, na moldura.
- O [cabeçalho](/docs/guias/paginas#o-cabecalho-do-site) é seu, fora da pasta do framework.
- [`<Script>`](/docs/guias/imagens-e-fontes#scripts-de-terceiros) para o que vem de fora.

## Tempo real

- [Quem está na sala](/docs/guias/salas#quem-esta-na-sala), e quem está digitando.
- [Listas](/docs/guias/tempo-real#listas) mandam só o item que mudou.
- Sem `updatableFields`, o navegador [não grava campo nenhum](/docs/guias/tempo-real#campos-de-formulario).

## Publicar

- `Dockerfile` na raiz, para [publicar direto do Git](/docs/guias/publicar#direto-do-git).
- [Trocar de versão](/docs/guias/trocar-de-versao) sem perder pedidos.
- [`/api/ready`](/docs/guias/monitorar#saude), para a plataforma saber quando mandar visitas.

## Testes

- [`runAction`](/docs/guias/testes#um-formulario) roda uma Server Action, com ou sem alguém logado.
- [`testLive`](/docs/guias/testes#o-tempo-real) liga vários clientes, sem navegador.

## Já tem um projeto?

O comando de atualização faz o merge e lista o que falta. Há um ponto que os testes não pegam, e por isso vale ler antes: [Da 1.25 ou anterior para a 1.26](/docs/guias/atualizar#para-a-1-26).

A lista completa está no [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md).
