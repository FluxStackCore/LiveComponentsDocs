---
titulo: 8. Publicar
descricao: O Plateia num servidor seu, com HTTPS, os dados guardados e sem cair a cada versão.
---

O Plateia é um processo só, com um arquivo de banco. Um servidor pequeno (VPS) basta. Este capítulo usa Docker e o Caddy, que cuida do HTTPS sozinho.

> [!NOTA]
> Prefere uma plataforma que monta direto do Git, ou sem Docker? Os dois caminhos estão em [Publicar](/docs/guias/publicar).

## A imagem já está pronta

O projeto nasceu com um `Dockerfile` na raiz. Ele instala, monta e fica só com o necessário. Falta dizer o que vai em volta: o proxy, com o HTTPS, e onde guardar os dados.

O contêiner é descartável; o banco, não. Cada linha de `volumes` abaixo é uma pasta que sobrevive à troca:

```yaml docker-compose.yml
services:
  app:
    build:
      context: .
      args:
        APP_URL: https://plateia.exemplo.com
        RSC_PRERENDER: "false"
    env_file: .env.production.local
    restart: unless-stopped
    stop_grace_period: 15s
    volumes:
      - dados:/app/data
      - envios:/app/uploads
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - certificados:/data

volumes:
  dados:
  envios:
  certificados:
```

`RSC_PRERENDER: "false"` porque a página inicial lê o banco, e ele não existe durante o build. O servidor a monta na primeira visita.

E o `Caddyfile`, ao lado:

```text
plateia.exemplo.com {
	reverse_proxy app:3000 {
		lb_try_duration 30s
		lb_try_interval 100ms
	}
}
```

As duas linhas `lb_try` fazem o Caddy esperar o app voltar, em vez de mostrar erro, quando você troca de versão.

## Os segredos

Num arquivo `.env.production.local`, ao lado dos outros dois. Ele fica só no servidor: o Git e a imagem já o ignoram:

```env
APP_URL=https://plateia.exemplo.com
TRUST_PROXY=true
LIVE_STATE_SECRET=
RSC_ACTIONS_KEY=
```

Gere as duas últimas uma vez, cada uma com o seu valor, e não mude mais:

```bash sozinho
openssl rand -base64 32
```

- `APP_URL` completa os links para buscadores, redes sociais e e-mails.
- `TRUST_PROXY=true` faz o servidor ler o IP de cada visitante, e não o do Caddy. Só use quando houver mesmo um proxy seu na frente.
- As outras duas são para quem está com o site aberto [não perder nada](/docs/guias/trocar-de-versao#as-duas-chaves) num deploy.

## No ar

Copie o projeto para o servidor, aponte o domínio para ele e ligue:

```bash sozinho
docker compose up -d --build
```

Para publicar uma mudança, é o mesmo comando.

## Confira

- `https://plateia.exemplo.com/api/ready` responde `"status":"ready"`.
- Crie uma conta, rode `docker compose up -d --build` de novo e veja que ela continua lá.
- Deixe um evento aberto durante a troca: a tela volta sozinha.

## E agora?

Você fez páginas, formulário, banco, login, tempo real, permissões, testes e a publicação. Daqui, os caminhos mais pedidos:

- [Ligar o "esqueci a senha"](/docs/guias/contas#mandar-o-e-mail)
- [Mandar e-mail e agendar tarefas](/docs/guias/segundo-plano)
- [Receber arquivos](/docs/guias/arquivos)
- [Acompanhar o site no ar](/docs/guias/monitorar)
- [Saber os limites antes de crescer](/docs/limites)
