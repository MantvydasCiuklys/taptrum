import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
import Negotiator from 'negotiator'
import { previewVariant, previewHtml } from './preview.mjs'

const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png', '.webp':'image/webp',
  '.webm':'video/webm', '.webmanifest':'application/manifest+json',
}
const encode = {
  br: promisify(brotliCompress),
  gzip: promisify(gzip),
}
const compressed = new Map()

// Start downloading the shelf alongside React for hosts. A QR invite or TV
// connection doesn't use it. Follow the build graph only to static imports.
export async function libraryHints(dist) {
  const manifest = await readFile(dist+'.vite/manifest.json','utf8').then(JSON.parse).catch(()=>null)
  const links = new Set()
  function visit(key) {
    const chunk = manifest?.[key]
    if (!chunk || chunk.isEntry) return
    const hint = '</'+chunk.file+'>; rel=modulepreload'
    if (links.has(hint)) return
    links.add(hint)
    for (const style of chunk.css ?? []) links.add('</'+style+'>; rel=preload; as=style; crossorigin')
    for (const dependency of chunk.imports ?? []) visit(dependency)
  }
  // Queue the small entry script before the optional catalog dependencies.
  // Otherwise it can be the last request served on a constrained connection.
  const entry=manifest?.['index.html']
  if(entry)links.add('</'+entry.file+'>; rel=modulepreload')
  visit('src/Library.tsx')
  return [...links].join(', ')
}

// Several people usually scan the same QR together. Share one asynchronous
// compression job per static file and encoding, even for the first requests.
function content(file, tag, encoding, variant) {
  const key = encoding + ':' + (variant ?? '') + ':' + file
  const saved = compressed.get(key)
  if (saved?.tag === tag) return saved.body
  const options = encoding === 'br' ? {params:{[constants.BROTLI_PARAM_QUALITY]:5}} : {}
  const body = readFile(file).then(raw => {
    const bytes = variant ? previewHtml(raw, variant) : raw
    return encoding === 'identity' ? bytes : encode[encoding](bytes, options)
  })
  compressed.set(key, {tag, body})
  body.catch(() => { if (compressed.get(key)?.body === body) compressed.delete(key) })
  return body
}

// The browser can request the metadata or the tail of a game teaser before
// deciding whether to play it. Fall back to the full file for multi-ranges.
function mediaRange(header, size) {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/)
  if (!match || (!match[1] && !match[2])) return
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  return {start, end}
}

export async function serveAsset(req, res, dist, hints = '') {
  const {pathname:path,searchParams} = new URL(req.url,'http://localhost')
  if (path.startsWith('/.vite/')) throw Error()
  if (hints && path==='/' && !searchParams.has('join')) res.setHeader('Link',hints)
  const file = resolve(dist, ['/', '/tv', '/tv/'].includes(path) ? 'index.html' : '.'+path)
  if (!file.startsWith(dist)) throw Error()
  const info = await stat(file)
  if (!info.isFile()) throw Error()
  const ext = extname(file)
  const size = info.size
  const variant = file === resolve(dist,'index.html') ? previewVariant(path,searchParams) : undefined
  const tag = 'W/"'+size.toString(16)+'-'+info.mtimeMs.toString(16)+(variant?'-'+variant:'')+'"'
  const text = size >= 800 && size <= 4_000_000 && ['.html','.js','.css','.svg','.webmanifest'].includes(ext)
  const method = req.method
  const headers = {
    'Content-Type':types[ext] ?? 'application/octet-stream',
    'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache',
    ETag:tag,
  }
  if (text) headers.Vary = 'Accept-Encoding'
  const encoding = text ? new Negotiator(req).encoding(['br','gzip','identity'], ['br','gzip']) : 'identity'
  if (!encoding) return res.writeHead(406, {Vary:'Accept-Encoding'}).end()
  if (method === 'GET' || method === 'HEAD') {
    const candidates = req.headers['if-none-match']?.split(',') ?? []
    if (candidates.some(v => v.trim() === '*' || v.trim().replace(/^W\//,'') === tag.slice(2))) {
      return res.writeHead(304, headers).end()
    }
  }
  if (encoding !== 'identity' || variant) {
    const body = await content(file, tag, encoding, variant)
    if (encoding !== 'identity') headers['Content-Encoding'] = encoding
    res.writeHead(200, {...headers,'Content-Length':body.length})
    return res.end(method === 'HEAD' ? undefined : body)
  }
  let range
  if (ext === '.webm') {
    headers['Accept-Ranges'] = 'bytes'
    if (method === 'GET' && !req.headers['if-range']) range = mediaRange(req.headers.range, size)
    if (range) {
      const {start,end} = range
      if (start > end) return res.writeHead(416, {'Content-Range':'bytes */'+size}).end()
      headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+size
    }
  }
  headers['Content-Length'] = range ? range.end - range.start + 1 : size
  res.writeHead(range ? 206 : 200, headers)
  if (method === 'HEAD') return res.end()
  const stream = createReadStream(file, range)
  res.once('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy()).pipe(res)
}
