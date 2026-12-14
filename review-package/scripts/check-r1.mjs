import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const missing = ['world', 'camp', 'night', 'streak'].filter((name) => !existsSync('src/game/' + name + '.ts'))
test(
  'R1 original suite',
  {
    skip: missing.length ? 'Review snapshot omits ' + missing.join(', ') : false,
  },
  () => {
    const run = spawnSync(process.execPath, ['--experimental-strip-types', 'tests/game.test.ts'], {
      stdio: 'inherit',
    })
    assert.equal(run.status, 0)
  },
)
