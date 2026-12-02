/**
 * Restore drill for an encrypted backup (docs/operations.md "Backups"): opens the archive,
 * restores the database into a throwaway local PostgreSQL, counts what came back and checks
 * that every photo the database refers to is in the archive with the right size. Nothing
 * live is touched; everything is deleted afterwards.
 *
 *   pnpm backup:verify <starlight-backup-….tar.gz.age> [--key ~/.config/starlight/backup-key.txt]
 *
 * Needs `age` and the PostgreSQL client tools (macOS: brew install age libpq).
 */
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { startEmbeddedPostgres } from './lib/embedded-db'

const DEFAULT_KEY = path.join(os.homedir(), '.config', 'starlight', 'backup-key.txt')

type Manifest = { objects: { key: string; size: number }[] }

function args() {
  const list = process.argv.slice(2)
  const keyIndex = list.indexOf('--key')
  const key = keyIndex >= 0 ? list[keyIndex + 1] : DEFAULT_KEY
  const archive = list.find((a, i) => !a.startsWith('--') && (keyIndex < 0 || i !== keyIndex + 1))
  if (!archive || !key) {
    throw new Error('usage: pnpm backup:verify <backup.tar.gz.age> [--key <private key file>]')
  }
  return { archive: path.resolve(archive), key: path.resolve(key.replace(/^~/, os.homedir())) }
}

function run(command: string, list: string[], options: { input?: Buffer } = {}): string {
  return execFileSync(command, list, {
    input: options.input,
    stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 1024 * 1024 * 1024,
  }).toString()
}

async function main() {
  const { archive, key } = args()
  for (const file of [archive, key]) {
    if (!fs.existsSync(file)) {
      throw new Error(`Not found: ${file}`)
    }
  }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-verify-'))
  try {
    // 1. Open: only the private key can.
    let tarball: Buffer
    try {
      tarball = execFileSync('age', ['-d', '-i', key, archive], {
        maxBuffer: 1024 ** 3,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch {
      throw new Error(
        `This key cannot open the backup (${key}). It needs the private key whose public key is in scripts/backup-recipients.txt.`,
      )
    }
    run('tar', ['-xzf', '-', '-C', work], { input: tarball })
    const folder = fs
      .readdirSync(work, { withFileTypes: true })
      .find((entry) => entry.isDirectory())
    if (!folder) {
      throw new Error('The archive holds no backup folder')
    }
    const root = path.join(work, folder.name)
    console.log(`Opened ${path.basename(archive)} (backup taken ${folder.name})`)

    // 2. Restore the database into a throwaway cluster.
    const db = await startEmbeddedPostgres({
      dir: path.join(work, 'pg'),
      port: 0,
      database: 'restore_check',
      quiet: true,
    })
    try {
      const restore = spawnSync(
        'pg_restore',
        [
          '--no-owner',
          '--no-privileges',
          '--exit-on-error',
          '--dbname',
          db.connectionString,
          path.join(root, 'db.dump'),
        ],
        { encoding: 'utf8' },
      )
      if (restore.status !== 0) {
        throw new Error(`pg_restore failed:\n${restore.stderr}`)
      }
      const sql = (query: string) =>
        run('psql', [
          '--no-psqlrc',
          '-tA',
          '-F',
          '\t',
          '-d',
          db.connectionString,
          '-c',
          query,
        ]).trim()

      const counts = sql(`
        select 'products', count(*) from starlight.products union all
        select '  published', count(*) from starlight.products where _status = 'published' union all
        select 'photos', count(*) from starlight.media union all
        select 'categories', count(*) from starlight.categories union all
        select 'delivery cities', count(*) from starlight.cities union all
        select 'owner accounts', count(*) from starlight.users union all
        select 'migrations', count(*) from starlight.payload_migrations`)
      console.log('Database restored:')
      for (const line of counts.split('\n')) {
        const [name, count] = line.split('\t')
        console.log(`  ${name.padEnd(18)} ${count}`)
      }

      // 3. Every photo file the database refers to is in the archive, complete.
      const storage = path.join(root, 'storage')
      const manifestFile = path.join(storage, 'manifest.json')
      if (!fs.existsSync(manifestFile)) {
        throw new Error('The archive has no storage/manifest.json (images missing)')
      }
      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as Manifest
      const sizes = new Map(manifest.objects.map((o) => [o.key, o.size]))
      const sizeColumns = sql(`
        select column_name from information_schema.columns
        where table_schema = 'starlight' and table_name = 'media'
          and column_name like 'sizes_%_filename'`)
        .split('\n')
        .filter(Boolean)
      const files = sql(
        `select coalesce(prefix, ''), filename${sizeColumns.map((c) => `, ${c}`).join('')}
         from starlight.media`,
      )
        .split('\n')
        .filter(Boolean)
      const missing: string[] = []
      let referenced = 0
      for (const line of files) {
        const [prefix, ...names] = line.split('\t')
        for (const name of names.filter(Boolean)) {
          referenced += 1
          const objectKey = prefix ? `${prefix}/${name}` : name
          const onDisk = path.join(storage, objectKey)
          const expected = sizes.get(objectKey)
          if (
            expected === undefined ||
            !fs.existsSync(onDisk) ||
            fs.statSync(onDisk).size !== expected
          ) {
            missing.push(objectKey)
          }
        }
      }
      console.log(
        `Images: ${manifest.objects.length} files in the archive; ${referenced} referenced by the database`,
      )
      if (missing.length > 0) {
        throw new Error(
          `${missing.length} referenced image file(s) missing, e.g. ${missing.slice(0, 3).join(', ')}`,
        )
      }
      console.log('Restore check passed: this backup can rebuild the shop.')
    } finally {
      await db.stop()
    }
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
