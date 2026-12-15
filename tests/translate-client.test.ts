import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const prefs = new Map<string, string>()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    remove: vi.fn(async ({ key }: { key: string }) => { prefs.delete(key) }),
    get: vi.fn(async ({ key }: { key: string }) => ({ value: prefs.get(key) ?? null })),
    set: vi.fn(async ({ key, value }: { key: string, value: string }) => { prefs.set(key, value) }),
  },
}))

const GOOD = 'Mach heute einen langen Spaziergang'
const BAD = 'Drink a glass of water'
const SRC = 'Take a long walk today'

/** Worker stand-in: translates SRC, answers null for BAD. Records every request body. */
function stubWorker(answer: (texts: string[]) => (string | null)[], responseVersion = 2) {
  const calls: string[][] = []
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
    const { texts } = JSON.parse(init.body) as { texts: string[] }
    calls.push(texts)
    return new Response(JSON.stringify({ responseVersion, translations: answer(texts) }), { status: 200 })
  }))
  return calls
}

async function load() {
  vi.resetModules()
  return await import('../src/i18n/translate')
}

async function settle() {
  await vi.advanceTimersByTimeAsync(100)
  await vi.advanceTimersByTimeAsync(1000)
}

describe('translate client failure path', () => {
  beforeEach(() => {
    prefs.clear()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('retries legacy English fallbacks and preserves translated entries', async () => {
    prefs.set('mq.i18n.de', JSON.stringify({ [BAD]: BAD, [SRC]: GOOD }))
    const calls = stubWorker(texts => texts.map(t => `de:${t}`))
    const { tr, setLanguage } = await load()
    await setLanguage('de')
    expect(prefs.has('mq.i18n.de')).toBe(false)
    expect(JSON.parse(prefs.get('mq.i18n.v2.de')!)).toEqual({ [SRC]: GOOD })
    expect(tr(SRC)).toBe(GOOD)
    tr(BAD)
    await settle()
    expect(calls).toEqual([[BAD]])
    expect(tr(BAD)).toBe(`de:${BAD}`)
  })

  it('recovers after an older worker echoed a failed translation', async () => {
    stubWorker(texts => texts, 1)
    const first = await load()
    await first.setLanguage('de')
    first.tr(SRC)
    await settle()
    expect(JSON.parse(prefs.get('mq.i18n.v2.de')!)).toEqual({})
    const calls = stubWorker(() => [GOOD])
    const second = await load()
    await second.setLanguage('de')
    second.tr(SRC)
    await settle()
    expect(calls).toEqual([[SRC]])
    expect(second.tr(SRC)).toBe(GOOD)
  })

  it('preserves identical translations from the fixed worker across launches', async () => {
    const calls = stubWorker(texts => texts)
    const first = await load()
    await first.setLanguage('de')
    first.tr('Start')
    await settle()
    const second = await load()
    await second.setLanguage('de')
    expect(second.tr('Start')).toBe('Start')
    await settle()
    expect(calls).toEqual([['Start']])
  })

  it('does not save the next language into the previous cache', async () => {
    prefs.set('mq.i18n.es', JSON.stringify({ [SRC]: 'Paseo' }))
    stubWorker(texts => texts.map(() => GOOD))
    const { tr, setLanguage } = await load()
    await setLanguage('de')
    tr(SRC)
    await vi.advanceTimersByTimeAsync(150)
    expect(tr(SRC)).toBe(GOOD)
    await setLanguage('es')
    await settle()
    expect(tr(SRC)).toBe('Paseo')
    expect(prefs.has('mq.i18n.v2.de')).toBe(false)
  })

  it('keeps failed entries out of the dict and Preferences', async () => {
    stubWorker(texts => texts.map(t => (t === SRC ? GOOD : null)))
    const { setLanguage, tr } = await load()
    await setLanguage('de')
    expect(tr(SRC)).toBe(SRC)
    expect(tr(BAD)).toBe(BAD)
    await settle()
    expect(tr(SRC)).toBe(GOOD)
    expect(tr(BAD)).toBe(BAD)
    const saved = JSON.parse(prefs.get('mq.i18n.v2.de') ?? '{}') as Record<string, string>
    expect(saved).toEqual({ [SRC]: GOOD })
  })

  it('does not re-request a failed entry on later renders in the same session', async () => {
    const calls = stubWorker(texts => texts.map(() => null))
    const { setLanguage, tr, prefetch } = await load()
    await setLanguage('de')
    tr(BAD)
    await settle()
    expect(calls).toEqual([[BAD]])
    for (let i = 0; i < 5; i++) {
      tr(BAD)
      prefetch([BAD])
      await settle()
    }
    expect(calls).toEqual([[BAD]])
  })

  it('retries a failed entry on the next launch', async () => {
    let ok = false
    const calls = stubWorker(texts => texts.map(t => (ok ? `de:${t}` : null)))
    const first = await load()
    await first.setLanguage('de')
    first.tr(BAD)
    await settle()
    expect(calls).toEqual([[BAD]])
    expect(JSON.parse(prefs.get('mq.i18n.v2.de') ?? '{}')).toEqual({})

    ok = true
    const second = await load()
    await second.setLanguage('de')
    expect(second.tr(BAD)).toBe(BAD)
    await settle()
    expect(calls).toEqual([[BAD], [BAD]])
    expect(second.tr(BAD)).toBe(`de:${BAD}`)
  })

  it('drops a stale response that outlives a language switch (de to es to de)', async () => {
    const pending: Array<() => void> = []
    const calls: string[][] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
      const { texts } = JSON.parse(init.body) as { texts: string[] }
      calls.push(texts)
      return await new Promise<Response>((resolve) => {
        pending.push(() => resolve(new Response(JSON.stringify({ translations: texts.map(() => null) }), { status: 200 })))
      })
    }))
    const { setLanguage, tr } = await load()
    await setLanguage('de')
    tr(BAD)
    await settle()
    expect(calls).toEqual([[BAD]])

    await setLanguage('es')
    await setLanguage('de')
    pending[0]!()
    await settle()

    // The stale failure must not suppress the string in the fresh German session: it is requested again.
    tr(BAD)
    await settle()
    expect(calls).toEqual([[BAD], [BAD]])
  })
})
