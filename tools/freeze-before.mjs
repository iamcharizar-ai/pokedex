// Fold the histories with the version that is live and keep the answers (tests/before/live.json).   node tools/freeze-before.mjs [git ref, default origin/master]
// Run once, before the journey was built; again only if the live version itself changes before the journey is released.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { gist, HISTORIES } from './before-histories.mjs'
const root = path.resolve(import.meta.dirname, '..'), ref = process.argv[2] ?? 'origin/master', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-core-'))
try {
  const tar = path.join(dir, 'live.tar')
  execFileSync('git', ['archive', '-o', tar, ref, 'core', 'src/lib', 'src/linked', 'package.json'], { cwd: root })
  execFileSync('tar', ['-xf', 'live.tar'], { cwd: dir })
  const at = (p) => import(pathToFileURL(path.join(dir, p)).href)
  const { foldGame } = await at('core/fold.ts'), { buildFacts } = await at('core/facts.ts'), { ingest } = await at('src/lib/ingest.ts')
  const out = { from: execFileSync('git', ['rev-parse', ref], { cwd: root }).toString().trim(), games: {} }
  for (const { id, f } of HISTORIES) { const g = JSON.parse(JSON.stringify(foldGame(buildFacts(ingest(f.events, f.config, f.today))))); out.games[id] = { sha: createHash('sha256').update(JSON.stringify(g)).digest('hex'), ...gist(g) } }
  fs.writeFileSync(path.join(root, 'tests/before/live.json'), JSON.stringify(out, null, 1) + '\n')
  console.log(Object.keys(out.games).length, 'histories frozen from', out.from.slice(0, 7))
} finally { fs.rmSync(dir, { recursive: true, force: true }) }
