#!/usr/bin/env node
// Gate: every example of docs/api/ against the real API, the way PA#4 is marked. For each
// contract file: seed again, start the server, run the official tools/contract-check.mjs
// --only <file>, stop the server. Exits 1 when any file fails or runs no example.
//
//   DATABASE_URL=postgres://…/an_empty_database node tools/contract-check-all.mjs
//
// It WIPES that database, so DATABASE_URL must be given on purpose: it is never taken from
// server/.env. Every other variable keeps its server/.env.example value.
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = path.join(repo, 'server')
if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL to an empty test database: this gate wipes it before each file.')
  process.exit(2)
}
const port = process.env.PORT || '3001'
const base = `http://localhost:${port}`
const env = { ...process.env, PORT: port, JWT_SECRET: randomBytes(48).toString('hex') }
const withExampleEnv = (file) => ['--env-file=.env.example', file]

const isUp = () => fetch(`${base}/api/catalogue`).then((r) => r.ok, () => false)
async function waitUntilUp(child) {
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null) throw new Error('the server stopped before it answered')
    if (await isUp()) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error('the server did not answer within 30 s')
}

if (await isUp()) {
  console.error(`Something already answers on ${base}: stop it, or set PORT to a free port.`)
  process.exit(2)
}

const failed = []
for (const file of readdirSync(path.join(repo, 'docs/api')).filter((f) => /^\d.*\.md$/.test(f)).sort()) {
  const seed = spawnSync(process.execPath, withExampleEnv('src/db/seed.js'), { cwd: server, env, encoding: 'utf8' })
  if (seed.status !== 0) {
    console.error(seed.stdout + seed.stderr)
    process.exit(1)
  }
  const api = spawn(process.execPath, withExampleEnv('src/server.js'), { cwd: server, env, stdio: ['ignore', 'ignore', 'inherit'] })
  const stopped = new Promise((resolve) => api.once('exit', resolve))
  try {
    await waitUntilUp(api)
    const check = spawnSync(process.execPath, ['tools/contract-check.mjs', '--base', base, '--only', file], { cwd: repo, encoding: 'utf8' })
    const passed = (check.stdout.match(/^PASS /gm) || []).length
    const ok = check.status === 0 && passed > 0
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${file}: ${passed} example(s) answered as written`)
    if (!ok) {
      console.log(check.stdout + check.stderr)
      failed.push(file)
    }
  } finally {
    api.kill()
    await stopped
  }
}
console.log(failed.length ? `\nFAIL: ${failed.join(', ')}` : '\nEvery contract file passes.')
process.exit(failed.length ? 1 : 0)
