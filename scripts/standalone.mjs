import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, readdir, writeFile } from 'node:fs/promises'
const bundle = await build({
  configFile: false,
  plugins: [react()],
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = {}
const data = async (file, mime) =>
  'data:' + mime + ';base64,' + (await readFile('public' + file)).toString('base64')
for (const [dir, ext, mime] of [
  ['art', '.webp', 'image/webp'],
  ['music', '.mp3', 'audio/mpeg'],
  ['models', '.glb', 'model/gltf-binary'],
]) {
  for (const name of await readdir('public/assets/' + dir)) {
    if (!name.endsWith(ext)) continue
    const url = '/assets/' + dir + '/' + name
    files[url] = await data(url, mime)
  }
}
const js = bundle.output.filter((f) => f.type === 'chunk')
if (js.length !== 1) throw new Error('Expected one bundled script')
const code = js[0].code.replace(/<\/script/gi, '<\\/script')
const styles = bundle.output.find((f) => f.fileName.endsWith('.css')).source
const css = styles.replace(/url\(["']?(\/assets\/art\/(\w+)\.webp)["']?\)/g, (_, url, name) => {
  if (!files[url]) throw new Error('Missing ' + url)
  return 'var(--art-' + name + ')'
})
const licenses = await Promise.all(
  ['public/THIRD-PARTY.txt', 'public/Noto-Serif-JP-LICENSE.txt'].map((f) => readFile(f, 'utf8'))
)
const html = (await readFile('index.html', 'utf8'))
  .replace(
    '</body>',
    () => '<script type="text/plain" id="licenses">' + licenses.join('\\n\\n') + '</script></body>'
  )
  .replace('/mon.svg', await data('/mon.svg', 'image/svg+xml'))
  .replace(/<link rel="preload".*\n/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module".*<\/script>/,
    () => `<script>
  window.hanaFiles=${JSON.stringify(files)}
  for(const [key,url] of Object.entries(window.hanaFiles)){
    const name=key.split('/').pop().split('.')[0]
    if(key.endsWith('.webp') && isNaN(+name)) document.documentElement.style.setProperty('--art-'+name,'url("'+url+'")')
  }
  </script><script type="module">${code}</script>`
  )
await writeFile('花ノ陣.html', html)
console.log('花ノ陣.html', (Buffer.byteLength(html) / 1e6).toFixed(1), 'MB')
