import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'

import { config, proxy } from '@/proxy'

const request = (path: string) => new NextRequest(new URL(path, 'https://starlight.example'))
const rewriteOf = (path: string) => proxy(request(path)).headers.get('x-middleware-rewrite')

describe('proxy', () => {
  it('leaves language paths and files alone', () => {
    for (const path of [
      '/en',
      '/en?city=abc',
      '/en?city=0',
      '/ckb/products',
      '/ar/products/x',
      '/favicon.ico',
      '/site.webmanifest',
    ]) {
      expect(rewriteOf(path), path).toBeNull()
    }
  })

  it('sends "/" to the cached redirect and a chosen city to the cached per-city home', () => {
    expect(rewriteOf('/')).toBe('https://starlight.example/start/home')
    expect(rewriteOf('/ckb?city=3')).toBe('https://starlight.example/ckb/city/3')
    expect(rewriteOf('/en?city=12&utm_source=ig')).toBe('https://starlight.example/en/city/12')
    // Only the home page reads ?city=.
    expect(rewriteOf('/en/products?city=3')).toBeNull()
  })

  it('sends site sections without a language to the default language, keeping the query', () => {
    for (const [path, target] of [
      ['/about', '/ckb/about'],
      ['/contact', '/ckb/contact'],
      ['/favourites', '/ckb/favourites'],
      ['/products', '/ckb/products'],
      ['/products?category=rings&sort=new', '/ckb/products?category=rings&sort=new'],
      ['/products/silver-ring', '/ckb/products/silver-ring'],
      ['/collections/valentine-3', '/ckb/collections/valentine-3'],
    ]) {
      const response = proxy(request(path))
      expect(response.status, path).toBe(308)
      expect(response.headers.get('location'), path).toBe(`https://starlight.example${target}`)
    }
    // Look-alikes are not sections.
    expect(rewriteOf('/aboutus')).toBe('https://starlight.example/ckb/~/aboutus')
  })

  it('sends anything else to the default language catch-all, which answers 404', () => {
    expect(rewriteOf('/fr')).toBe('https://starlight.example/ckb/~/fr')
    expect(rewriteOf('/fr/products?x=1')).toBe('https://starlight.example/ckb/~/fr/products')
    expect(rewriteOf('/wp-admin')).toBe('https://starlight.example/ckb/~/wp-admin')
  })

  it('never runs for the admin, the API, assets or the cache-drop route', () => {
    const [matcher] = config.matcher
    const pattern = new RegExp(
      `^${matcher.replace(/\/\(\(\?!/, '/((?!').replace(/\)\.\*\)$/, ').*)')}$`,
    )
    for (const path of [
      '/admin/login',
      '/api/products',
      '/_next/static/x.js',
      '/site-cache/drop',
      '/brand/logo.webp',
      '/robots.txt',
    ]) {
      expect(pattern.test(path), path).toBe(false)
    }
    for (const path of ['/en', '/fr', '/wp-admin', '/en/products/x']) {
      expect(pattern.test(path), path).toBe(true)
    }
  })
})
