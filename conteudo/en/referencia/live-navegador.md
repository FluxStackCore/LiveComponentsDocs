---
titulo: Live Components in the browser
descricao: The options of Live.use and everything it returns.
---

`Live.use(Class, options)`, from `@/core/client`, in a `'use client'` file inside `<LivePage>`.

## Options

| Option | Default | What it is |
| --- | --- | --- |
| `initialState` | | Values when mounting. The server only accepts those in `updatableFields` and `mountFields` |
| `room` | | Separates components of the same class |
| `persistState` | `true` | Keeps the state in the browser, to bring it back after a reload |
| `persistKey` | | Name of what is kept, if the initial state changes on each visit |
| `autoMount` | `true` | `false`: mounts only with `$mount()` |
| `onMount`, `onDisconnect`, `onError` | | Functions called at those moments |

## What it returns

| Member | What it is |
| --- | --- |
| `$state` | The state, with the types of the class |
| `yourAction(data)` | Each item of `publicActions` becomes a function that returns a Promise |
| `$ready` | The component exists on the server: you can call actions. **Use this one on buttons**. A refusal does not turn it off |
| `$connected` | The line is open, but the component may not exist yet |
| `$status` | `connecting`, `disconnected`, `reconnecting`, `loading`, `mounting`, `synced` or `error` |
| `$loading` | An action is in progress |
| `$error`, `$errorCode` | The last failure, as text and as a code |
| `$authenticated`, `$auth.session` | Who is signed in |
| `$field(name, options)` | Binds a form field |
| `$set(name, value)` | Writes a field, if it is in `updatableFields` |
| `$room<Room>('room:id').presence` | Who is in the room: `[{ id, me, tabs, ... }]` |
| `$sync()` | Sends now whatever the fields have pending |
| `$mount()`, `$unmount()` | Mounts and unmounts by hand |

## $field

`{ syncOn: 'change' | 'blur' | 'manual', debounce, transform }`

Returns `value`, `onChange`, `onBlur` and `name`, to spread on the `<input>`. The field has to be in `updatableFields`, and nothing else.

Whatever is pending is sent before any action. If the connection drops, it is sent again when it comes back.

## Errors

An action that fails rejects the Promise with a `LiveError`. Decide by the code, with `isLiveError(error, 'CODE')`, from `@fluxstack/live-react`.

| Code | Reason |
| --- | --- |
| `NOT_CONNECTED`, `NOT_MOUNTED` | You called before `$ready` |
| `AUTH_DENIED` | `static auth` or `actionAuth` refused |
| `ACTION_FAILED` | The method threw a plain `Error` |
| `PROPERTY_REJECTED` | The field is not in `updatableFields` |

Live writes its own messages in English. `liveErrorOf(error)`, from `lib/live-errors`, gives the sentence in Portuguese, and keeps the one in your own `LiveError`s.

## Connection

`VITE_LIVE_TRANSPORT` chooses the path, and takes effect at build time:

| Value | Order |
| --- | --- |
| `sse` | SSE, then HTTP. This is the default |
| `websocket` or `auto` | WebSocket, then SSE, then HTTP. The lowest delay |
| `http` | HTTP only |

It comes back by itself after a drop, with no limit of attempts.

Without HTTP/2 on the proxy, the browser accepts only 6 connections per site. That is why only 4 tabs stay on SSE, and the others use WebSocket.

## Without the server HTML

If the screen uses `window` as soon as it mounts, `<LivePage ssr={false}>` leaves it to the browser only.
