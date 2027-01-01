---
titulo: Live Components on the server
descricao: Everything the class can declare, the moments when it is called, and the room.
---

Guides with examples: [Real time](/docs/guias/tempo-real) and [Rooms](/docs/guias/salas).

A file in `app/server/live/` with a class that extends `LiveComponent`, from `@core/types/types` or `@fluxstack/live`.

## Static fields

| Field | What it is |
| --- | --- |
| `componentName` | Required. The name of the class |
| `defaultState` | Required. Written out in full: it is copied to the browser |
| `publicActions` | What the browser may call. Use `as const` |
| `updatableFields` | Fields the browser may write, with `$field` and `$set`. **Without it, none**. `'*'` allows all |
| `mountFields` | Fields accepted only when mounting, in `initialState` |
| `singleton` | `true`: a single instance, for everyone |
| `stateVersion` | Increase it when a field changes type: [the old state is dropped](/docs/guias/trocar-de-versao#quando-o-estado-muda-de-formato) |
| `auth` | Who may open it: `{ required, roles, permissions, authorize }` |
| `actionAuth` | The same, per action |
| `actionSchemas` | Checks what each action receives. Accepts Zod schemas |
| `actionRateLimit` | `{ maxCalls, windowMs, perAction }` |
| `upload` | `true`, or `{ maxSize, types }` |
| `persistent` | Data that survives reloading during development |

In `roles`, having one is enough; in `permissions`, all of them are needed.

## Inside the class

| Member | What it is |
| --- | --- |
| `this.state` | The state. Assigning to it updates the screens |
| `this.setState({ ... })` | Several fields in a single update. Accepts a function |
| `this.$private` | Data that never leaves the server |
| `this.$auth` | `authenticated`, `session`, `hasRole()`, `hasPermission()` |
| `this.$room(Room, id)` | A room |
| `this.id` | Id of this instance |

In a list whose items have an `id`, [only the difference travels](/docs/guias/tempo-real#listas).

Only assignment updates the screens. `this.state.list.push(x)` does not reach them, unless you declare `static $options = { recursiveProxy: true }`.

## Actions

A method listed in `publicActions` receives up to two parameters:

1. What the browser sent. The type is only a promise: **check the value**.
2. `{ connectionId, auth }` of whoever called. This is the one that counts in a `singleton`.

What it returns reaches the caller. For an expected error, throw `new LiveError('CODE', 'text')`.

## Moments

| Method | When |
| --- | --- |
| `onConnect()` | The instance was created |
| `onMount()` | Ready to use. Can be `async` |
| `onRehydrate(previous)` | The state came back from the browser, after a drop or a reload |
| `onStateChange(changes)` | The state changed |
| `onAction(name, data)` | Before an action. `false` cancels it |
| `onAuthChange()` | Someone signed in or out with the screen open. `this.$auth` is already the new one |
| `onClientJoin(id, count)`, `onClientLeave` | In a `singleton`, someone arrived or left |
| `onDisconnect()` | The connection dropped |
| `onDestroy()` | Before it goes away. Stop timers here |

Declare them as `protected`. The browser cannot call them.

A `singleton` is destroyed when the last person leaves.

## Room

A file in `app/server/live/rooms/` with a class that extends `LiveRoom<State, Meta, Events, Person>`.

| In the class | What it is |
| --- | --- |
| `static roomName` | Unique name of the room type |
| `static defaultState`, `defaultMeta` | How each room starts |
| `static $options` | `{ maxMembers, clientEvents }` |
| `static presence` | `true`, or `{ graceMs }`: keeps track of [who is in the room](/docs/guias/salas#quem-esta-na-sala) |
| `this.state`, `this.setState()` | The state, seen by all members |
| `this.meta` | Data that never leaves the server |
| `this.emit(event, data)` | Tells all members |
| `this.memberCount` | How many are in it |
| `onJoin({ payload, session })` | Someone wants to enter. `false` refuses |
| `onLeave({ reason })` | Someone left |
| `onCreate()`, `onDestroy()` | The room started, or is about to go away |

In the component, `this.$room(Room, id)` returns:

| Member | What it does |
| --- | --- |
| `await join(data?)` | Enters. Returns `{ rejected, reason }` |
| `await leave()` | Leaves |
| `on(event, fn)` | Listens. Returns a function that stops |
| `emit(event, data, { includeSelf? })` | Tells the other members |
| `state`, `memberCount` | The state and how many are in it |
| `presence.set({ ... })` | What this person shows to the others. Merges with what was there; `null` removes a field |
| `presence.list` | Who is in the room |
| Your methods | `room.say(...)`, with types |

## From outside the component

`getLiveServer()`, from `@core/server/live`, reaches the real-time server from anywhere in the code. Another system can send events to a room through the API, at `/api/rooms/*`, with the `LIVE_API_TOKEN`.
