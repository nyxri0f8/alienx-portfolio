import { writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { readdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const sum = createHash('sha256'); for (const d of ['public/sky', 'public/w']) for (const f of readdirSync(d).sort()) sum.update(f).update(readFileSync(resolve(d, f)))
const V = sum.digest('hex').slice(0, 8)
// While developing, bake.html paints the skies on the graphics card and saves them through here.
const save = { name: 'save-bakes', apply: 'serve', configureServer(s) {
  s.middlewares.use('/__save', (q, r) => { const n = new URL(q.url, 'http://x').searchParams.get('n') || ''; if (q.method !== 'POST' || !/^[\w-]+\.(png|webp|bin)$/.test(n)) { r.statusCode = 400; return r.end() }
    const b = []; q.on('data', d => b.push(d)); q.on('end', async () => { const dir = resolve('bake/tmp'); await mkdir(dir, { recursive: true }); await writeFile(resolve(dir, n), Buffer.concat(b)); r.end('ok') }) }) } }
export default { define: { __V__: JSON.stringify(V) }, plugins: [save], server: { host: '127.0.0.1', watch: { ignored: ['**/bake/**', '**/shots-test/**'] } }, build: { target: ['es2020', 'chrome90', 'edge90', 'firefox90', 'safari15'], assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } }
