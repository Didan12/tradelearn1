// Lists interface text that has no translation yet. Chinese must be complete; Luganda falls back to English.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import zh from '../src/i18n/zh'
import lg from '../src/i18n/lg'
import { LABELS } from '../src/lib/labels'

const root = new URL('..', import.meta.url).pathname
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
const keys = new Set<string>(Object.values(LABELS))
const add = (text: string, re: RegExp) => { for (const m of text.matchAll(re)) keys.add(m[1]!.replace(/\\'/g, "'")) }
for (const f of walk(join(root, 'src')).filter((f) => /\.tsx?$/.test(f) && !f.includes('i18n/'))) {
  const s = readFileSync(f, 'utf8')
  add(s, /\bt\(\s*'((?:[^'\\]|\\.)*)'/g); add(s, /\? '([^']*)' : (?:'[^']*' : )?label\)/g)
  add(s, /[),}] ?, '([A-Z][^']+\.)'\)/g); add(s, /new Error\('([^']+)'\)/g); add(s, /return '([A-Z][^']+\.)'/g); add(s, /'([A-Z][^']+\.)'$/gm)
  add(s, /\? '([A-Z][^']+)' : '/g)
}
add(readFileSync(join(root, 'src/components/shell.tsx'), 'utf8'), /\['\/[^']*', '([^']+)'/g)
add(readFileSync(join(root, 'src/pages/landed.tsx'), 'utf8'), /\['\w+_ugx', '([^']+)'/g)
for (const f of walk(join(root, 'supabase/migrations'))) { const s = readFileSync(f, 'utf8'); add(s, /raise exception '([^']+)'/g); add(s, /constraint "([^"]+)"/g) }
for (const skip of ['/products', 'Africa/Kampala', 'UG']) keys.delete(skip)
const miss = (d: Record<string, string>) => [...keys].filter((k) => !d[k]).sort()
const [mz, ml] = [miss(zh), miss(lg)]
if (process.argv.includes('--list')) console.log((process.argv.includes('lg') ? ml : mz).join('\n'))
else { console.log(`${keys.size} texts. Chinese missing: ${mz.length}. Luganda missing: ${ml.length} (shown in English).`); if (mz.length) { console.error(mz.join('\n')); process.exit(1) } }
