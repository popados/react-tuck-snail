// Runs after `npm run build` (the `postbuild` script).
//
// Hostinger builds every Next.js app with `output: 'standalone'` and starts
// `.next/standalone/server.js`. That server does not serve `public/` or
// `.next/static` unless they are copied next to it, and every screen here is
// rendered in the browser, so without them the pages come up blank.
//
// A normal local build has no `.next/standalone`, and then this does nothing.
import { cpSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')

if (existsSync(standalone)) {
  cpSync(join(root, 'public'), join(standalone, 'public'), { recursive: true })
  cpSync(join(root, '.next', 'static'), join(standalone, '.next', 'static'), {
    recursive: true,
  })
  console.log('copied public/ and .next/static into .next/standalone')
}
