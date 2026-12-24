import config from '@payload-config'
import { REST_GET } from '@payloadcms/next/routes'
import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  createCategory,
  createMedia,
  createOwner,
  createProduct,
  resetDatabase,
  testPayload,
} from './helpers'

const get = REST_GET(config)

async function rest(path: string, headers: Record<string, string> = {}) {
  const url = new URL(path, 'http://localhost:3000')
  const slug = url.pathname.replace(/^\/api\//, '').split('/')
  return get(new Request(url, { headers: { 'x-forwarded-for': '203.0.113.9', ...headers } }), {
    params: Promise.resolve({ slug }),
  })
}

describe('the generated REST API is closed to visitors (P2-12)', () => {
  let payload: Payload
  let token: string
  let publishedPhoto: { id: number; filename: string }
  let draftPhoto: { id: number; filename: string }

  beforeAll(async () => {
    payload = await testPayload()
    await resetDatabase(payload)
    const { email, password } = await createOwner(payload)
    const login = await payload.login({ collection: 'users', data: { email, password } })
    token = login.token as string
    const category = (await createCategory(payload, { ckb: 'ئەڵقە', ar: 'خواتم', en: 'Rings' })).id
    const a = await createMedia(payload, { alt: 'Published ring' })
    const b = await createMedia(payload, { alt: 'Draft ring' })
    publishedPhoto = { id: a.id, filename: a.filename as string }
    draftPhoto = { id: b.id, filename: b.filename as string }
    const names = { ckb: 'ئەڵقە', ar: 'خاتم', en: 'Ring' }
    await createProduct(
      payload,
      { names, category, photos: [a.id], priceIqd: 50000 },
      { publish: true },
    )
    await createProduct(payload, {
      names: { ...names, en: 'Secret ring' },
      category,
      photos: [b.id],
      priceIqd: 60000,
    })
  })

  it('refuses anonymous reads of every collection and the shop settings', async () => {
    for (const path of [
      '/api/products',
      '/api/products?limit=0',
      '/api/media',
      `/api/media/${draftPhoto.id}`,
      '/api/categories',
      '/api/cities',
      '/api/customers',
      '/api/redirects',
      '/api/users',
      '/api/globals/shop-settings',
    ]) {
      const response = await rest(path)
      expect(response.status, path).toBe(403)
    }
  })

  it('still serves photo files of published products, never of unpublished ones', async () => {
    expect((await rest(`/api/media/file/${publishedPhoto.filename}`)).status).toBe(200)
    expect((await rest(`/api/media/file/${draftPhoto.filename}`)).status).toBe(403)
  })

  it('lets the owner read everything, at any page size', async () => {
    const headers = { authorization: `JWT ${token}` }
    const response = await rest('/api/media?limit=0&pagination=false&depth=0', headers)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { docs: unknown[] }
    expect(body.docs).toHaveLength(2)
    expect((await rest(`/api/media/file/${draftPhoto.filename}`, headers)).status).toBe(200)
  })
})
