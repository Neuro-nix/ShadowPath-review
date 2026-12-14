// Pack the standalone browser demo without a web server or external asset fetches.
import { readFileSync, writeFileSync } from 'node:fs'

const read = (name) => readFileSync('dist/' + name, 'utf8')
const html = read('index.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g,
    (_, file) => '<style>' + read(file) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g,
    (_, file) => '<script type="module">' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (html.includes('./assets/') || !html.includes('data:image/webp')) throw Error('Unbundled assets')
writeFileSync('dist/Shadow-Path.html', html)
