import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const unitFile = fileURLToPath(new URL('./unit.test.mjs', import.meta.url))
const jestFile = fileURLToPath(new URL('./node_modules/jest/bin/jest.js', import.meta.url))

const unit = spawnSync(process.execPath, ['--test', unitFile, fileURLToPath(new URL('./supabase-api.test.mjs', import.meta.url))], { stdio: 'inherit' })
if (unit.status !== 0) process.exit(unit.status ?? 1)

if (!existsSync(jestFile)) {
  console.log('\nJest UI tests not run: dependencies are missing.')
  console.log('Run npm run test:setup to install them, then npm run test:ui.')
} else {
  const ui = spawnSync(process.execPath, [jestFile, '--runInBand'], {
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    stdio: 'inherit',
  })
  process.exitCode = ui.status ?? 1
}
