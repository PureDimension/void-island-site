// Isolated compatibility probe. Never opens the site's database or starts a listener.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const baseline = process.memoryUsage().rss
const { getPayload, handleEndpoints } = await import('payload')
const { createAccountConfig } = await import('./account-config.mjs')
const dir = await mkdtemp(join(tmpdir(), 'void-auth-'))
const password = randomBytes(24).toString('hex')
let payload
try {
  const config = createAccountConfig({
    secret: randomBytes(32).toString('hex'),
    databaseUrl: pathToFileURL(join(dir, 'auth.db')).href,
    initializeSchema: true,
  })
  payload = await getPayload({ config })
  const request = (operation, method, cookie, data) => handleEndpoints({
    config,
    request: new Request('http://localhost/api/accounts/' + operation, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: data && JSON.stringify(data),
    }),
  })
  for (const username of ['123456789', 'permanent-test']) {
    const user = await payload.create({ collection: 'accounts', data: { username, password } })
    const login = async () => {
      const response = await request('login', 'POST', null, { username, password })
      assert.equal(response.status, 200)
      const cookie = response.headers.get('Set-Cookie')
      assert.match(cookie, /HttpOnly/i)
      assert.equal((await response.json()).token, undefined)
      return cookie.split(';')[0]
    }
    const identity = async cookie => (await (await request('me', 'GET', cookie)).json()).user?.id
    const first = await login()
    const second = await login()
    assert.equal(await identity(first), user.id)
    assert.equal(await identity(second), user.id)
    assert.equal((await request('logout', 'POST', first)).status, 200)
    assert.equal(await identity(first), undefined)
    assert.equal(await identity(second), user.id)
  }
  console.log('Two email-free account formats: create, login, session isolation and revocation passed.')
  console.log('RSS increase after module load and operations (MiB):', Math.round((process.memoryUsage().rss - baseline) / 1048576))
} finally {
  try { await payload?.destroy() } finally { await rm(dir, { recursive: true, force: true }) }
}
