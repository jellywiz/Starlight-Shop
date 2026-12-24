import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { getShopSettings, listHappyCustomers } from '@/lib/catalog/queries'
import { publicMediaWhere } from '@/lib/public-api'
import { saveOrder } from '@/lib/reorder'

import {
  createCategory,
  createMedia,
  createOwner,
  createProduct,
  ownerUser,
  resetDatabase,
  testPayload,
} from './helpers'

describe('happy customers', () => {
  let payload: Payload
  let live: number
  let draft: number
  let photo: number
  const ids: Record<string, number> = {}

  const add = (data: Record<string, unknown>) =>
    payload.create({ collection: 'customers', data, overrideAccess: true })
  const show = (showCustomers: boolean) =>
    payload.updateGlobal({
      slug: 'shop-settings',
      data: { showCustomers },
      overrideAccess: true,
    })

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload)
    const category = (await createCategory(payload, { ckb: 'ئەڵقە', ar: 'خواتم', en: 'Rings' })).id
    const cover = (await createMedia(payload)).id
    const names = { ckb: 'ئەڵقەی زیو', ar: 'خاتم فضة', en: 'Silver ring' }
    const base = { category, photos: [cover], priceIqd: 20000 }
    live = (await createProduct(payload, { ...base, names }, { publish: true })).id
    draft = (await createProduct(payload, { ...base, names: { ...names, en: 'Secret ring' } })).id
    photo = (await createMedia(payload)).id
  })

  it('has nothing to show at first, and is switched on', async () => {
    expect(await listHappyCustomers('en')).toEqual([])
    expect((await getShopSettings('en')).settings.showCustomers).toBe(true)
  })

  it('needs a photo or a comment', async () => {
    await expect(add({ name: 'Nobody' })).rejects.toThrow('Add a photo or a comment first.')
    await expect(add({ comment: { en: '   ' } })).rejects.toThrow('Add a photo or a comment first.')

    ids.photo = (await add({ photo })).id
    await expect(
      payload.update({
        collection: 'customers',
        id: ids.photo,
        data: { photo: null },
        overrideAccess: true,
      }),
    ).rejects.toThrow('Add a photo or a comment first.')
  })

  it('gives the pages the comment, the name and the piece, never an unpublished piece', async () => {
    const said = await add({ name: '  Shilan,  Erbil ', comment: { ckb: 'سوپاس' }, product: live })
    ids.said = said.id
    expect(said.adminTitle).toBe('Shilan, Erbil')
    ids.secret = (await add({ comment: { en: 'Lovely' }, product: draft })).id
    ids.hidden = (await add({ comment: { en: 'Hidden' }, isActive: false })).id

    const shown = await listHappyCustomers('en')
    expect(shown.map((c) => c.id)).toEqual([ids.photo, ids.said, ids.secret])
    expect(shown[0]).toMatchObject({ name: null, comment: null, piece: null })
    expect(shown[0].photo?.alt).toBe('')
    expect(shown[1]).toMatchObject({
      name: 'Shilan, Erbil',
      comment: { text: 'سوپاس', locale: 'ckb' },
      photo: null,
      piece: { name: 'Silver ring' },
    })
    expect(shown[2].piece).toBeNull()
    expect(JSON.stringify(shown)).not.toContain('Secret ring')
  })

  it('follows the order the owner arranged', async () => {
    const req = await createLocalReq({ user: await ownerUser(payload) }, payload)
    const order = [ids.secret, ids.hidden, ids.said, ids.photo]
    await saveOrder({ payload, req, collection: 'customers', ids: order })
    expect((await listHappyCustomers('en')).map((c) => c.id)).toEqual([
      ids.secret,
      ids.said,
      ids.photo,
    ])
  })

  it('is hidden and shown again with one setting, leaving the other settings alone', async () => {
    await payload.updateGlobal({
      slug: 'shop-settings',
      data: { publicName: 'Star Shop', aboutText: { ckb: 'ئێمە', ar: 'نحن', en: 'About us' } },
      overrideAccess: true,
    })
    const req = await createLocalReq({}, payload)
    const allowed = async () => JSON.stringify(await publicMediaWhere(req))
    expect(await allowed()).toContain(String(photo))

    await show(false)
    const { settings } = await getShopSettings('en')
    expect(settings).toMatchObject({
      showCustomers: false,
      publicName: 'Star Shop',
      aboutText: 'About us',
    })
    // Its photos are private while the section is hidden; the customers are kept.
    expect((await publicMediaWhere(req)) as { id: { in: number[] } }).not.toMatchObject({
      id: { in: expect.arrayContaining([photo]) },
    })
    expect(await listHappyCustomers('en')).toHaveLength(3)

    await show(true)
    expect((await getShopSettings('en')).settings.showCustomers).toBe(true)
  })

  it('keeps a photo in use from being deleted, and survives deleting the piece', async () => {
    await expect(
      payload.delete({ collection: 'media', id: photo, overrideAccess: true }),
    ).rejects.toThrow(/happy customer "Customer photo"/)

    await payload.delete({ collection: 'products', id: live, overrideAccess: true })
    const said = (await listHappyCustomers('en')).find((c) => c.id === ids.said)
    expect(said).toMatchObject({ name: 'Shilan, Erbil', piece: null })
  })
})
