import { expect, it } from 'bun:test'
import { appInstance } from '@server/app'

it('a API responde', async () => {
  const response = await appInstance.handle(new Request('http://localhost/api/health'))
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ status: 'ok' })
})
