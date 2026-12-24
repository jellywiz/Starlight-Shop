import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { quickSwitchProduct } from '@/lib/quick-switch'

import {
  createCategory,
  createMedia,
  createOwner,
  createProduct,
  ownerUser,
  resetDatabase,
  testPayload,
} from './helpers'

const NAMES = { ckb: 'ئەڵقە', ar: 'خاتم', en: 'Ring' }

describe('one-tap Available / Featured from the products list (A9)', () => {
  let payload: Payload
  let categoryId: number
  let mediaId: number

  const ownerReq = async () => createLocalReq({ user: await ownerUser(payload) }, payload)
  const read = (id: number, draft: boolean) =>
    payload.findByID({ collection: 'products', id, draft, depth: 0, overrideAccess: true })

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload)
    categoryId = (await createCategory(payload, { ckb: 'ئەڵقە', ar: 'خواتم', en: 'Rings' })).id
    mediaId = (await createMedia(payload, { alt: 'Ring photo' })).id
  })

  const fixture = (en: string, priceIqd = 50000) => ({
    names: { ...NAMES, en },
    category: categoryId,
    photos: [mediaId],
    priceIqd,
  })

  it('changes a published product on the site at once', async () => {
    const product = await createProduct(payload, fixture('Live ring'), { publish: true })
    const result = await quickSwitchProduct({
      payload,
      req: await ownerReq(),
      id: product.id,
      field: 'isAvailable',
      value: false,
    })
    expect(result.where).toBe('live')
    const live = await read(product.id, false)
    expect(live._status).toBe('published')
    expect(live.isAvailable).toBe(false)
  })

  it('saves an unpublished product in its draft only', async () => {
    const product = await createProduct(payload, fixture('Draft ring'))
    const result = await quickSwitchProduct({
      payload,
      req: await ownerReq(),
      id: product.id,
      field: 'featured',
      value: true,
    })
    expect(result.where).toBe('draft')
    const latest = await read(product.id, true)
    expect(latest._status).toBe('draft')
    expect(latest.featured).toBe(true)
  })

  it('keeps pending edits of a published product unpublished', async () => {
    const product = await createProduct(payload, fixture('Edited ring', 50000), {
      publish: true,
    })
    // The owner saved a draft with a new price and name, not published yet.
    await payload.update({
      collection: 'products',
      id: product.id,
      data: { priceIqd: 75000, name: { ...NAMES, en: 'Edited ring, new name' }, _status: 'draft' },
      draft: true,
      overrideAccess: true,
    })

    const result = await quickSwitchProduct({
      payload,
      req: await ownerReq(),
      id: product.id,
      field: 'featured',
      value: true,
    })
    expect(result.where).toBe('live')

    const live = await read(product.id, false)
    expect(live._status).toBe('published')
    expect(live.featured).toBe(true)
    expect(live.priceIqd).toBe(50000)
    expect(live.name?.en).toBe('Edited ring')

    const latest = await read(product.id, true)
    expect(latest._status).toBe('draft')
    expect(latest.featured).toBe(true)
    expect(latest.priceIqd).toBe(75000)
    expect(latest.name?.en).toBe('Edited ring, new name')
  })

  it('keeps pending changes to the optional details unpublished', async () => {
    const product = await createProduct(payload, fixture('Detailed ring'), { publish: true })
    const silver = { ckb: 'زیو', ar: 'فضة', en: 'Silver' }
    const gold = { ckb: 'زێڕ', ar: 'ذهب', en: 'Gold' }
    // Live: a silver ring, no colour or size, ready made.
    await payload.update({
      collection: 'products',
      id: product.id,
      data: { material: silver, _status: 'published' },
      draft: false,
      overrideAccess: true,
    })
    // Waiting in a draft: every detail changed.
    await payload.update({
      collection: 'products',
      id: product.id,
      data: { material: gold, colour: gold, size: gold, madeToOrder: true, _status: 'draft' },
      draft: true,
      overrideAccess: true,
    })

    await quickSwitchProduct({
      payload,
      req: await ownerReq(),
      id: product.id,
      field: 'isAvailable',
      value: false,
    })

    const live = await read(product.id, false)
    expect(live.isAvailable).toBe(false)
    expect(live.material).toMatchObject(silver)
    expect(live.colour?.en ?? null).toBeNull()
    expect(live.size?.en ?? null).toBeNull()
    expect(live.madeToOrder).toBe(false)

    const latest = await read(product.id, true)
    expect(latest._status).toBe('draft')
    expect(latest.isAvailable).toBe(false)
    expect(latest).toMatchObject({ material: gold, colour: gold, size: gold, madeToOrder: true })
  })

  it('refuses anyone but the owner', async () => {
    const product = await createProduct(payload, fixture('Guarded ring'), { publish: true })
    await expect(
      quickSwitchProduct({
        payload,
        req: await createLocalReq({}, payload),
        id: product.id,
        field: 'isAvailable',
        value: false,
      }),
    ).rejects.toThrow()
    expect((await read(product.id, false)).isAvailable).toBe(true)
  })
})
