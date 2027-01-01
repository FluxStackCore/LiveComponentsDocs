---
titulo: Receive files
descricao: One file in an ordinary form, or in chunks, with a progress bar.
---

There are two ways. For a profile photo or a document, an ordinary form is enough. For a large file, with progress on the screen, use the chunked upload.

## In a form

The file reaches the Server Action like any other field. `t.File` checks type and size, and `saveUpload` stores it:

```ts app/client/src/pages/profile/actions.ts
'use server'
import { actionRequest, parseInput, saveUpload, t } from '@server/action'
import { getRateLimiter } from '@server/auth'

export interface State {
  error?: string
  photo?: string
}

const Profile = t.Object({
  photo: t.File({ type: 'image', maxSize: '900k', error: 'Send an image of up to 900 KB.' }),
})

export async function savePhoto(_state: State, form: FormData): Promise<State> {
  const times = await getRateLimiter().hit(`photo:${actionRequest().ip}`, 3600)
  if (times > 20) return { error: 'Too many uploads. Try again later.' }
  const input = parseInput(Profile, form)
  if (!input.ok) return { error: input.errors.photo ?? 'Invalid file.' }
  return { photo: await saveUpload(input.data.photo, { folder: 'photos' }) } // save the address in the database
}
```

```tsx app/client/src/pages/profile/Form.tsx
'use client'
import { useActionState } from 'react'
import { savePhoto } from './actions'

export function Form() {
  const [state, action, pending] = useActionState(savePhoto, {})
  return (
    <form action={action}>
      <input name="photo" type="file" accept="image/*" aria-label="Photo" />
      <button disabled={pending}>Save</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.photo && <img src={state.photo} alt="Your photo" width={96} />}
    </form>
  )
}
```

```tsx app/client/src/pages/profile/index.tsx
import { Form } from './Form'

export const title = 'Profile'

export default function Profile() {
  return <Form />
}
```

- The file name is random, and the one sent by the browser is never used.
- The whole request must fit in 1 MB. For more, raise `RSC_ACTIONS_MAX_BODY_BYTES`, with some room above `maxSize`.
- The type is the one the browser declared, and it may be a lie. If the content matters, open the image with a library before accepting it.

## In chunks, with progress

Try it with an image. It is deleted from this server in ten minutes:

[demo:envio]

### On the server

No component accepts files until it declares `static upload`:

```ts app/server/live/LiveUpload.ts
import { LiveComponent } from '@core/types/types'

export class LiveUpload extends LiveComponent<typeof LiveUpload.defaultState> {
  static componentName = 'LiveUpload'
  static upload = { maxSize: 2 * 1024 * 1024, types: ['image/png', 'image/jpeg', 'image/webp'] }
  static updatableFields = [] as const
  static defaultState = { progress: 0, url: '', error: '' }

  // The upload client calls these five, in this order.
  static publicActions = ['startUpload', 'updateProgress', 'completeUpload', 'failUpload', 'reset'] as const

  async startUpload(_file: { fileName: string; fileSize: number; fileType: string }) {
    this.setState({ progress: 0, url: '', error: '' })
  }

  async updateProgress({ progress }: { progress: number; bytesUploaded: number; totalBytes: number }) {
    this.state.progress = Math.min(100, Math.max(0, Number(progress) || 0))
  }

  async completeUpload({ fileUrl }: { fileUrl: string }) {
    this.setState({ progress: 100, url: fileUrl })
  }

  async failUpload({ error }: { error: string }) {
    this.state.error = error
  }

  async reset() {
    this.setState({ progress: 0, url: '', error: '' })
  }
}
```

### On the screen

```tsx app/client/src/live/Upload.tsx
'use client'
import { Live, useLiveChunkedUpload } from '@/core/client'
import { LiveUpload } from '@server/live/LiveUpload'

export function Upload() {
  const live = Live.use(LiveUpload, { persistState: false })
  const { uploading, uploadFile } = useLiveChunkedUpload(live)
  const { progress, url, error } = live.$state
  return (
    <div>
      <input
        type="file"
        aria-label="Image"
        accept="image/png,image/jpeg,image/webp"
        disabled={!live.$ready || uploading}
        onChange={({ target }) => {
          const file = target.files?.[0]
          if (file) void uploadFile(file).catch(() => {})
        }}
      />
      <progress value={progress} max={100} />
      {url && <img src={url} alt="The uploaded image" width={96} />}
      {error && <p role="alert">That did not work. Send a PNG, JPEG or WebP of up to 2 MB.</p>}
    </div>
  )
}
```

The reason that arrives in `error` comes from the framework, in English. It is there for you to investigate; on the screen, write your own sentence.

The files go to the `uploads/` folder, with a random name, and open at `/api/uploads/...`.

### What is checked

- Size and type, against `static upload`.
- The content: a program named `photo.png` is refused by its first bytes.
- Dangerous extensions, even hidden ones, such as `note.exe.jpg`.
- A daily quota: 500 MB per person, or per IP for people who are not signed in.

The server limits live in `.env`: `LIVE_UPLOAD_MAX_FILE_MB` (50), `LIVE_UPLOAD_USER_MB_PER_DAY` and `LIVE_UPLOAD_IP_MB_PER_DAY` (500 each). With the last one at `0`, only signed-in people can upload.

> [!ATENCAO]
> The files are **public** to anyone who has the address. And, without `static auth = { required: true }`, any visitor can upload. For a private file, put a [request rule](/docs/guias/regras-de-pedido) on `/api/uploads/`, or keep it in another folder and serve it through a route that checks who is asking.

### An address that comes from the browser

`completeUpload` receives the address by way of the browser, which may lie. To show it only on that person's own screen, as here, it does no harm. Before saving it to the database, check that it starts with `/api/uploads/`.

## Delete the old ones

Nothing deletes `uploads/` for you. A [scheduled job](/docs/guias/segundo-plano) takes care of it. This is the one this site uses:

```ts app/server/jobs/cleanUploads.ts
import { readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { defineJob } from '@server/background'

const FOLDER = 'uploads'
const LIFETIME_MS = 10 * 60_000
const MAXIMUM = 40

/** The demo files are public: they go in ten minutes, or sooner if there are more than forty. */
export const cleanUploads = defineJob({
  name: 'clean-uploads',
  every: '* * * * *',
  single: true,
  run: async () => {
    const entries = await readdir(FOLDER, { withFileTypes: true }).catch(() => [])
    const names = entries.flatMap((entry) => (entry.isFile() ? [entry.name] : [])) // subfolders stay
    const files = await Promise.all(
      names.map(async (name) => ({ path: join(FOLDER, name), created: (await stat(join(FOLDER, name))).mtimeMs })),
    )
    const newestFirst = files.sort((a, b) => b.created - a.created)
    const leaving = newestFirst.filter(({ created }, i) => i >= MAXIMUM || Date.now() - created > LIFETIME_MS)
    await Promise.all(leaving.map(({ path }) => unlink(path)))
  },
})
```

```ts app/server/jobs/index.ts mudar
-export {}
+export { cleanUploads } from './cleanUploads'
```

> [!ATENCAO]
> It deletes **every** loose file in `uploads/`, because here they only serve the demo. Whatever went to a subfolder, such as `photos/`, stays. If your uploads are worth keeping for more than ten minutes, delete only the ones that no database row uses.
