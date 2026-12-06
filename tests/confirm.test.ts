import { describe, expect, it } from 'vitest'
import { answerConfirm, askConfirm, cancelConfirm, pendingConfirm } from '../src/composables/useConfirm'

describe('askConfirm', () => {
  it('resolves with the answer and clears the question', async () => {
    const answer = askConfirm({ title: 'Erase?', confirm: 'Erase everything' })
    expect(pendingConfirm.value?.title).toBe('Erase?')
    expect(answerConfirm(true)).toBe(true)
    expect(pendingConfirm.value).toBeNull()
    expect(await answer).toBe(true)
  })

  it('cancelConfirm resolves false and reports whether a question was open', async () => {
    expect(cancelConfirm()).toBe(false)
    const answer = askConfirm({ title: 'Give up?', confirm: 'Give up this week' })
    expect(cancelConfirm()).toBe(true)
    expect(pendingConfirm.value).toBeNull()
    expect(await answer).toBe(false)
  })

  it('a new question cancels the previous one', async () => {
    const first = askConfirm({ title: 'A', confirm: 'A' })
    const second = askConfirm({ title: 'B', confirm: 'B' })
    expect(await first).toBe(false)
    expect(pendingConfirm.value?.title).toBe('B')
    cancelConfirm()
    expect(await second).toBe(false)
  })
})
