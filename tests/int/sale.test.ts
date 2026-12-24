import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { parseCatalogParams } from '@/lib/catalog/params'
import { getProductBySlug, listProducts } from '@/lib/catalog/queries'
import { quickSwitchProduct } from '@/lib/quick-switch'

import {
  createCategory,
  createMedia,
  createOwner,
  createProduct,
  expectFailure,
  ownerUser,
  resetDatabase,
  testPayload,
} from './helpers'

const NAMES = { ckb: 'ئەڵقە', ar: 'خاتم', en: 'Ring' }

function query(qs: string) {
  const parsed = parseCatalogParams('en', new URLSearchParams(qs))
  if (!parsed.ok) {
    throw new Error('invalid')
  }
  return parsed.query
}

describe('sale prices', () => {
  let payload: Payload
  let category: number
  let photo: number

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload)
    category = (await createCategory(payload, { ckb: 'ئەڵقە', ar: 'خواتم', en: 'Rings' })).id
    photo = (await createMedia(payload)).id
  })

  const ring = (en: string, priceIqd = 50000) =>
    createProduct(
      payload,
      { names: { ...NAMES, en }, category, photos: [photo], priceIqd },
      { publish: true },
    )
  const save = (id: number, data: Record<string, unknown>, draft = false) =>
    payload.update({
      collection: 'products',
      id,
      data: { ...data, _status: draft ? 'draft' : 'published' },
      draft,
      overrideAccess: true,
    })
  const read = (id: number, draft: boolean) =>
    payload.findByID({ collection: 'products', id, draft, depth: 0, overrideAccess: true })

  it('starts, shows, filters and ends a sale', async () => {
    await ring('Full price ring')
    const product = await ring('Sale ring')
    const slug = product.slug as string
    expect((await getProductBySlug(slug, 'en'))?.oldPriceIqd).toBeNull()
    expect((await listProducts(query('sale=1'))).total).toBe(0)

    await save(product.id, { priceIqd: 40000, oldPriceIqd: 50000 })
    expect(await getProductBySlug(slug, 'ckb')).toMatchObject({
      priceIqd: 40000,
      oldPriceIqd: 50000,
    })
    const onSale = await listProducts(query('sale=1'))
    expect(onSale.items.map((item) => item.slug)).toEqual([slug])
    // The price filter uses what the customer pays, and search combines with the filter.
    expect((await listProducts(query('sale=1&max=40000'))).total).toBe(1)
    expect((await listProducts(query('sale=1&min=45000'))).total).toBe(0)
    expect((await listProducts(query('q=ring&sale=1'))).total).toBe(1)

    await save(product.id, { priceIqd: 50000, oldPriceIqd: null })
    expect((await getProductBySlug(slug, 'en'))?.oldPriceIqd).toBeNull()
    expect((await listProducts(query('sale=1'))).total).toBe(0)
  })

  it('refuses an old price that is not above the price, drafts included', async () => {
    const product = await ring('Checked ring')
    for (const draft of [false, true]) {
      for (const oldPriceIqd of [50000, 40000, 60000.5, -1, 0]) {
        const message = await expectFailure(() => save(product.id, { oldPriceIqd }, draft))
        expect(message, `${oldPriceIqd}, draft ${draft}`).toContain('oldPriceIqd')
      }
    }
    await save(product.id, { priceIqd: 40000, oldPriceIqd: 50000 })
    // Raising only the price above the old one would turn the discount backwards.
    expect(await expectFailure(() => save(product.id, { priceIqd: 55000 }))).toContain(
      'oldPriceIqd',
    )
    expect((await read(product.id, false)).priceIqd).toBe(40000)
  })

  it('keeps a sale waiting in a draft private when Available is switched from the list', async () => {
    const product = await ring('Waiting ring')
    await save(product.id, { priceIqd: 40000, oldPriceIqd: 50000 }, true)
    const req = await createLocalReq({ user: await ownerUser(payload) }, payload)
    await quickSwitchProduct({
      payload,
      req,
      id: product.id,
      field: 'isAvailable',
      value: false,
    })
    const live = await read(product.id, false)
    expect(live.priceIqd).toBe(50000)
    expect(live.oldPriceIqd ?? null).toBeNull()
    expect(await read(product.id, true)).toMatchObject({ priceIqd: 40000, oldPriceIqd: 50000 })
  })
})
