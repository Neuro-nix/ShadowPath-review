// Bundle the web build for file:// without forcing online players to fetch every atlas.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const read = (name) => readFileSync('dist/' + name, 'utf8')
function inlineArt(file) {
  const definitions = new Map()
  // Vite emits asset references relative to the JS module with base: './'.
  const script = read(file).replace(
    /new URL\((["'`])([\w./-]+\.webp)\1,\s*import\.meta\.url\)\.href/g,
    (_, _quote, name) => {
      if (!definitions.has(name)) {
        const bytes = readFileSync(join('dist', dirname(file), name))
        definitions.set(name, {
          id: '__shadowPathAtlas' + definitions.size,
          data: 'data:image/webp;base64,' + bytes.toString('base64'),
        })
      }
      return definitions.get(name).id
    },
  )
  if (!definitions.size || script.includes('.webp')) throw Error('Unbundled artwork')
  const images = [...definitions.values()].map(({ id, data }) => 'const ' + id + '="' + data + '";')
  return images.join('\n') + '\n' + script.replace(/<\/script/gi, '<\\/script')
}
const html = read('index.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g,
    (_, file) => '<style>' + read(file) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g,
    (_, file) => '<script type="module">' + inlineArt(file) + '</script>',
  )
if (html.includes('./assets/') || !html.includes('data:image/webp')) throw Error('Unbundled assets')
writeFileSync('dist/Shadow-Path.html', html)
