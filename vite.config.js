import { readFileSync } from 'node:fs'

// In the built page `src/bring.js` loads the game instead of the plain script tag, which stays while developing.
const bring = {
  name: 'bring',
  transformIndexHtml: {
    order: 'post',
    handler(html, { chunk }) {
      if (!chunk) return html
      if (chunk.imports.length) throw new Error('src/bring.js starts the game from a single file')
      const [tag, game] = html.match(/\s*<script type="module"[^>]* src="([^"]+)"><\/script>/)
      const script = `<script data-game="${game}" data-size="${Buffer.byteLength(chunk.code)}">\n${readFileSync('src/bring.js', 'utf8')}</script>\n`
      return html.replace(tag, '').replace('</body>', () => `${script}</body>`)
    },
  },
}
export default {
  // The page lies in a folder of its host, so the paths in it are relative.
  base: './',
  plugins: [bring],
  // Phones that are too old for the game still have to show the words that tell them so.
  build: { chunkSizeWarningLimit: 4500, cssTarget: 'safari12' },
}
