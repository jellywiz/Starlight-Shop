import { createLocalReq, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { listDeliveryCities } from '@/lib/catalog/queries'
import { OrderChangedError, saveOrder } from '@/lib/reorder'

import { createCity, createOwner, ownerUser, resetDatabase, testPayload } from './helpers'

const city = (en: string) => ({ ckb: `${en} ckb`, ar: `${en} ar`, en })

describe('categories and cities are arranged by hand (A11)', () => {
  let payload: Payload
  const ownerReq = async () => createLocalReq({ user: await ownerUser(payload) }, payload)

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    await createOwner(payload)
  })

  it('puts a new entry last unless a number is given', async () => {
    const a = await createCity(payload, city('Alpha'), 5000)
    const b = await createCity(payload, city('Bravo'), 5000)
    const c = await createCity(payload, city('Charlie'), 5000, { isActive: false })
    expect([a.sortOrder, b.sortOrder, c.sortOrder]).toEqual([10, 20, 30])
    const explicit = await createCity(payload, city('Delta'), 5000, { sortOrder: 5 })
    expect(explicit.sortOrder).toBe(5)
  })

  it('saves the arranged order, and the site follows it', async () => {
    const all = await payload.find({
      collection: 'cities',
      sort: 'sortOrder',
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    const byName = new Map(all.docs.map((d) => [d.name?.en, d.id]))
    const order = ['Charlie', 'Bravo', 'Delta', 'Alpha'].map((n) => byName.get(n)!)

    const result = await saveOrder({
      payload,
      req: await ownerReq(),
      collection: 'cities',
      ids: order,
    })
    // Bravo keeps its number (20), so three entries are saved.
    expect(result.changed).toBe(3)
    const saved = await payload.find({
      collection: 'cities',
      sort: 'sortOrder',
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    expect(saved.docs.map((d) => [d.name?.en, d.sortOrder])).toEqual([
      ['Charlie', 10],
      ['Bravo', 20],
      ['Delta', 30],
      ['Alpha', 40],
    ])
    // Charlie is hidden, so the public list starts at Bravo.
    expect((await listDeliveryCities('en')).map((c) => c.name)).toEqual(['Bravo', 'Delta', 'Alpha'])

    // Saving the same order again changes nothing.
    expect(
      (await saveOrder({ payload, req: await ownerReq(), collection: 'cities', ids: order }))
        .changed,
    ).toBe(0)
  })

  it('refuses a list that is missing an entry or names one twice', async () => {
    const all = await payload.find({
      collection: 'cities',
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    const ids = all.docs.map((d) => d.id)
    const req = await ownerReq()
    await expect(
      saveOrder({ payload, req, collection: 'cities', ids: ids.slice(1) }),
    ).rejects.toThrow(OrderChangedError)
    await expect(
      saveOrder({ payload, req, collection: 'cities', ids: [ids[0], ...ids.slice(0, -1)] }),
    ).rejects.toThrow(OrderChangedError)
    await expect(
      saveOrder({ payload, req, collection: 'cities', ids: [...ids.slice(1), 999999] }),
    ).rejects.toThrow(OrderChangedError)
  })

  it('refuses anyone but the owner', async () => {
    const all = await payload.find({
      collection: 'cities',
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    await expect(
      saveOrder({
        payload,
        req: await createLocalReq({}, payload),
        collection: 'cities',
        ids: all.docs.map((d) => d.id).reverse(),
      }),
    ).rejects.toThrow()
  })
})
