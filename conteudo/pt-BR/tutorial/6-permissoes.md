---
titulo: 6. Permissões
descricao: Só quem criou o evento marca uma pergunta como respondida.
---

Hoje qualquer conta pode perguntar e votar. Marcar uma pergunta como respondida é só para quem criou o evento.

A regra tem de estar no servidor. Esconder o botão ajuda quem usa o app, mas não protege nada: a ação pode ser chamada sem ele.

## No banco

```ts app/server/perguntas.ts mudar
 export async function criarPergunta(eventoId: number, autorId: number, texto: string) {
   db().query('INSERT INTO perguntas (evento_id, autor_id, texto) VALUES (?, ?, ?)').run(eventoId, autorId, texto)
   await revalidateTag(`perguntas:${eventoId}`)
 }
+
+export async function alternarRespondida(eventoId: number, perguntaId: number) {
+  db()
+    .query('UPDATE perguntas SET respondida = 1 - respondida WHERE id = ? AND evento_id = ?')
+    .run(perguntaId, eventoId)
+  await revalidateTag(`perguntas:${eventoId}`)
+}
```

## No componente

```ts app/server/live/LivePerguntas.ts mudar
 import { LiveComponent, LiveError } from '@fluxstack/live'
-import { alternarVoto, criarPergunta, listarPerguntas, type Pergunta } from '@server/perguntas'
+import { buscarEvento } from '@server/eventos'
+import { alternarRespondida, alternarVoto, criarPergunta, listarPerguntas, type Pergunta } from '@server/perguntas'
 import { EventoRoom } from './rooms/EventoRoom'
...
-  static publicActions = ['perguntar', 'votar'] as const
+  static publicActions = ['perguntar', 'votar', 'responder'] as const
   static updatableFields = [] as const
   static mountFields = ['eventoId', 'perguntas'] as const
-  static defaultState = { eventoId: 0, pessoas: 0, perguntas: [] as Pergunta[] }
+  static actionRateLimit = { maxCalls: 5, windowMs: 1000 }
+  static defaultState = { eventoId: 0, pessoas: 0, souDono: false, perguntas: [] as Pergunta[] }
 
   protected override async onMount() {
+    this.state.souDono = this.ehDono()
     this.sala().on('mudou', () => this.atualizar())
...
+  async responder({ id }: { id: number }) {
+    if (!this.ehDono()) throw new LiveError('SEM_PERMISSAO', 'Só quem criou o evento pode fazer isso.')
+    await alternarRespondida(this.state.eventoId, Number(id))
+    this.avisar()
+  }
+
+  private ehDono() {
+    return this.$auth.authenticated && buscarEvento(this.state.eventoId)?.donoId === this.pessoa()
+  }
+
   private sala() {
```

`souDono` vai para a tela só para mostrar o botão. Quem decide é `ehDono()`, chamado de novo dentro da ação.

`actionRateLimit` recusa mais de cinco chamadas por segundo de cada pessoa. Assim ninguém enche o evento com um programa.

## Na tela

```tsx app/client/src/live/Perguntas.tsx mudar
               {pergunta} <span className="text-gray-400">({autor})</span>
             </p>
+            {live.$state.souDono && (
+              <button
+                disabled={!live.$ready}
+                onClick={() => void tentar(() => live.responder({ id }))}
+                className="btn-theme-ghost ml-auto"
+              >
+                {respondida ? 'Reabrir' : 'Respondida'}
+              </button>
+            )}
           </li>
```

## Confira

- Entre com a conta que criou o evento: o botão "Respondida" aparece.
- Com outra conta, não aparece.
- Marque uma pergunta: ela vai riscada para o fim da lista, nas duas telas.

Regras por papel, como "só administradores", têm um atalho: veja [Login e permissões](/docs/guias/login).
