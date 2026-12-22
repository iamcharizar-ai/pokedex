import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The sprites (about 100 MB) are not part of the app build: they live in sprites/, are deployed once as
// their own Vercel project (npm run sprites:deploy) and reach the app through the /sprites rewrite in
// vercel.json. Locally, the dev and preview servers serve the folder at the same path.
const SPRITES = path.resolve(import.meta.dirname, 'sprites')
const TYPES: Record<string, string> = { '.png': 'image/png', '.gif': 'image/gif', '.json': 'application/json', '.webp': 'image/webp' }

const serveSprites: Connect.NextHandleFunction = (req, res, next) => {
  const url = req.url?.split('?')[0] ?? ''
  if (!url.startsWith('/sprites/')) return next()
  const file = path.join(SPRITES, decodeURIComponent(url.slice('/sprites/'.length)))
  if (!file.startsWith(SPRITES + path.sep)) { res.statusCode = 404; res.end(); return }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.statusCode = 404; res.end(); return }
    res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream')
    res.setHeader('Access-Control-Allow-Origin', '*')
    fs.createReadStream(file).pipe(res)
  })
}

const sprites = (): Plugin => ({
  name: 'local-sprites',
  configureServer: (s) => { s.middlewares.use(serveSprites) },
  configurePreviewServer: (s) => { s.middlewares.use(serveSprites) },
})

// Every script and style of the build, named in the page. The worker keeps what the page names (public/sw.js), all of it or none, so the parts
// fetched later (src/lib/later.ts) are there offline too, and always from the same version.
const named = (): Plugin => ({
  name: 'name-build-files',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (html, ctx) => html.replace('</head>', `  <meta name="build-files" content="${Object.keys(ctx.bundle ?? {}).filter((f) => /\.(js|css)$/.test(f)).map((f) => '/' + f).join(' ')}" />\n  </head>`) },
})

export default defineConfig({
  plugins: [react(), sprites(), named()],
  server: { port: 5190 },
})
