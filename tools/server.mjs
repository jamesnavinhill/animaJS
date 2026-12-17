import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.glb': 'model/gltf-binary', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.bin': 'application/octet-stream', '.woff2': 'font/woff2',
}

export async function serve(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://localhost')
      if (pathname === '/favicon.ico') return res.writeHead(204).end()
      const key = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1))
      const path = resolve(root, key)
      const type = mime[extname(path)]
      if (!['GET', 'HEAD'].includes(req.method) || !path.startsWith(resolve(root) + sep) ||
        !/^(?:index\.html$|example\/|src\/|assets\/|extras\/sculpts\/(?:[a-z-]+\.glb|atlas\.webp)$|node_modules\/three\/(?:build|examples\/jsm)\/)/.test(key) ||
        !type || key.includes('..') || /[\\:]/.test(key)) throw new Error('Unsupported request')
      const body = await readFile(path)
      res.writeHead(200, {
        'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin',
        'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    } catch {
      res.writeHead(404).end('Not found')
    }
  })
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok))
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  return { url, close: () => { server.closeAllConnections(); server.close() } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(Number(process.argv[2] || 4871))
  console.log(url)
}
