import { createServer } from 'node:http'
import { createReadStream, stat } from 'node:fs'
import { pipeline } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { resolve, extname } from 'node:path'
import { attachPresence } from './presence.mjs'

const root = fileURLToPath(new URL('./dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}
const http = createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (req.url === '/healthz') return res.writeHead(200, { 'Cache-Control': 'no-store' }).end('ok')
  const missing = () => res.writeHead(404).end()
  let path
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  } catch {
    return missing()
  }
  const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
  if (!file.startsWith(root) || file.includes('\0')) return missing()
  stat(file, (error, info) => {
    if (error || !info.isFile()) return missing()
    const headers = {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': path.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : extname(file) === '.html'
          ? 'no-cache'
          : 'public, max-age=3600',
    }
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
    let bounds
    if (range) {
      const start = Number(range[1])
      const end = range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + info.size }).end()
      bounds = { start, end }
      headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`
      headers['Content-Length'] = end - start + 1
    }
    res.writeHead(bounds ? 206 : 200, headers)
    if (req.method === 'HEAD') return res.end()
    // Release the file descriptor when a visitor seeks or stops streaming media.
    pipeline(createReadStream(file, bounds), res, (err) => {
      if (err && err.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('File stream error', err.code)
    })
  })
})
const flowers = Number(process.env.INITIAL_FLOWERS)
attachPresence(http, Number.isSafeInteger(flowers) && flowers >= 0 ? flowers : 0)
http.listen(Number(process.env.PORT || 4173), process.env.BIND_ADDRESS || '0.0.0.0', () =>
  console.log('Memorial listening on port', http.address().port),
)
