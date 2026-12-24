import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePath, tasks } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  tasks: [] as (() => Promise<void>)[],
}))
vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('next/server', () => ({ after: (task: () => Promise<void>) => tasks.push(task) }))

import { revalidatePublicPages, SECOND_CLEAR_DELAY_MS } from '@/hooks/revalidate'

describe('clearing the public pages after a save', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    revalidatePath.mockReset()
    tasks.length = 0
  })
  afterEach(() => vi.useRealTimers())

  it('clears at once, and again after a render that was already running', async () => {
    revalidatePublicPages()
    expect(revalidatePath).toHaveBeenCalledTimes(2)
    expect(tasks).toHaveLength(1)

    const second = tasks[0]!()
    await vi.advanceTimersByTimeAsync(SECOND_CLEAR_DELAY_MS - 1)
    expect(revalidatePath).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    await second
    expect(revalidatePath).toHaveBeenCalledTimes(4)
  })

  it('stays quiet outside a request, where there is no cache', () => {
    revalidatePath.mockImplementation(() => {
      throw new Error('Invariant: static generation store missing in revalidatePath')
    })
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => revalidatePublicPages()).not.toThrow()
    expect(tasks).toHaveLength(0)
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })
})
