import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { listSections } from '@/lib/catalog/queries'
import { isPublicApiRequest } from '@/lib/public-api'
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

const VALENTINE = { ckb: 'ڤالەنتاین', ar: 'عيد الحب', en: 'Valentine' }

describe('sections', () => {
  let payload: Payload
  const piece: Record<string, number> = {}
  let valentine: number
  let gifts: number

  const save = (id: number, data: Record<string, unknown>) =>
    payload.update({ collection: 'sections', id, data, overrideAccess: true })
  const names = async (index = 0) => (await listSections('en'))[index].items.map((i) => i.name)

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload)
    const category = (await createCategory(payload, { ckb: 'ئەڵقە', ar: 'خواتم', en: 'Rings' })).id
    const photos = [(await createMedia(payload)).id]
    const add = async (en: string, publish: boolean, isAvailable = true) =>
      (
        await createProduct(
          payload,
          {
            names: { ckb: `پارچە ${en}`, ar: `قطعة ${en}`, en },
            category,
            photos,
            priceIqd: 20000,
            isAvailable,
          },
          { publish },
        )
      ).id
    piece.a = await add('A', true)
    piece.b = await add('B', true)
    piece.gone = await add('Gone', true, false)
    piece.secret = await add('Secret', false)
  })

  it('needs its name in every language to be shown, and can be saved hidden without', async () => {
    await expect(
      payload.create({
        collection: 'sections',
        data: { name: { en: 'Gifts' } },
        overrideAccess: true,
      }),
    ).rejects.toThrow(/missing in Sorani Kurdish \(ckb\), Arabic \(ar\)/)

    const hidden = await payload.create({
      collection: 'sections',
      data: { name: { en: ' Gifts ' }, isActive: false, pieces: [piece.a] },
      overrideAccess: true,
    })
    gifts = hidden.id
    expect(hidden.adminTitle).toBe('Gifts')
    expect(await listSections('en')).toEqual([])
    await expect(save(gifts, { isActive: true })).rejects.toThrow(/missing in/)
  })

  it('shows its published pieces in the owner’s order, unavailable ones last', async () => {
    valentine = (
      await payload.create({
        collection: 'sections',
        data: { name: VALENTINE, pieces: [piece.gone, piece.b, piece.secret, piece.a] },
        overrideAccess: true,
      })
    ).id
    const [section] = await listSections('ar')
    expect(section).toMatchObject({ name: 'عيد الحب', address: `valentine-${valentine}` })
    expect(await names()).toEqual(['B', 'A', 'Gone'])
    expect(JSON.stringify(await listSections('en'))).not.toContain('Secret')
  })

  it('lets pieces be taken out, put in and shared between sections', async () => {
    await save(valentine, { pieces: [piece.a] })
    expect(await names()).toEqual(['A'])
    await save(valentine, { pieces: [] })
    expect(await names()).toEqual([])
    await save(valentine, { pieces: [piece.a, piece.b] })
    await save(gifts, { name: { ckb: 'دیاری', ar: 'هدايا' }, isActive: true })
    expect((await listSections('en')).map((s) => [s.name, s.items.length])).toEqual([
      ['Gifts', 1],
      ['Valentine', 2],
    ])
  })

  it('follows the order the owner arranged, and a new name', async () => {
    const req = await createLocalReq({ user: await ownerUser(payload) }, payload)
    await saveOrder({ payload, req, collection: 'sections', ids: [valentine, gifts] })
    expect((await listSections('en')).map((s) => s.id)).toEqual([valentine, gifts])
    // Arranging must not lose the pieces.
    expect(await names()).toEqual(['A', 'B'])

    await save(valentine, { name: { en: 'Mother’s Day' } })
    expect((await listSections('en'))[0]).toMatchObject({
      id: valentine,
      name: 'Mother’s Day',
      address: `mother-s-day-${valentine}`,
    })
  })

  it('drops a deleted piece and keeps the pieces when a section is deleted', async () => {
    await payload.delete({ collection: 'products', id: piece.b, overrideAccess: true })
    expect(await names()).toEqual(['A'])
    await payload.delete({ collection: 'sections', id: gifts, overrideAccess: true })
    const kept = await payload.findByID({
      collection: 'products',
      id: piece.a,
      overrideAccess: true,
    })
    expect(kept._status).toBe('published')
  })

  it('is written by the owner only and closed to visitors over the API', async () => {
    await expect(
      payload.create({
        collection: 'sections',
        data: { name: VALENTINE },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    const req = await createLocalReq({}, payload)
    req.payloadAPI = 'REST'
    expect(isPublicApiRequest(req)).toBe(true)
    await expect(
      payload.find({ collection: 'sections', overrideAccess: false, req }),
    ).rejects.toThrow()
  })
})
