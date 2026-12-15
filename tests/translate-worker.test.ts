import { describe, expect, it, vi } from 'vitest'
import worker from '../translate/src/index'

function makeEnv(ai: (input: any) => unknown) {
  const store = new Map<string, string>()
  const env = {
    AI: { run: vi.fn(async (_model: string, input: any) => ai(input)) },
    CACHE: {
      get: vi.fn(async (k: string) => store.get(k) ?? null),
      put: vi.fn(async (k: string, v: string) => { store.set(k, v) }),
    },
  }
  return { env, store }
}

async function call(env: unknown, texts: string[]) {
  const req = new Request('https://t.test/v1/translate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lang: 'de', texts }),
  })
  const res = await (worker as any).fetch(req, env)
  return { res, body: await res.json() as { responseVersion: number, translations: (string | null)[] } }
}

describe('translate worker failure path', () => {
  it('answers null (not the English source) for entries the model failed on, with HTTP 200', async () => {
    const { env, store } = makeEnv(() => {
      throw new Error('model down')
    })
    const { res, body } = await call(env, ['Take a long walk today', 'Drink a glass of water'])
    expect(res.status).toBe(200)
    expect(body.responseVersion).toBe(2)
    expect(body.translations).toEqual([null, null])
    expect(store.size).toBe(0)
  })

  it('returns null only for the failed entries and caches only the good ones', async () => {
    const { env, store } = makeEnv(() => ({
      // The second entry is empty, which the worker rejects as implausible.
      response: JSON.stringify({ translations: ['Mach heute einen langen Spaziergang', ''] }),
    }))
    const { body } = await call(env, ['Take a long walk today', 'Drink a glass of water'])
    expect(body.translations).toEqual(['Mach heute einen langen Spaziergang', null])
    expect(store.size).toBe(1)
  })

  it('serves a cached entry without calling the model, and null again for a repeat failure', async () => {
    let fail = false
    const { env } = makeEnv(() => {
      if (fail)
        throw new Error('model down')
      return { response: JSON.stringify({ translations: ['Mach heute einen langen Spaziergang'] }) }
    })
    await call(env, ['Take a long walk today'])
    fail = true
    const { body } = await call(env, ['Take a long walk today', 'Drink a glass of water'])
    expect(body.translations).toEqual(['Mach heute einen langen Spaziergang', null])
  })
})
