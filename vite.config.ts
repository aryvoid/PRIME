import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Dev/preview: serve /api/chat from the same server-side handler Vercel uses (keys come from .env, never the bundle). */
function byteApi(mode: string): Plugin {
  const mount = (server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void }; ssrLoadModule?: (p: string) => Promise<any> }) => {
    server.middlewares.use(async (req, res, next) => {
      const isSync = !!req.url && req.url.startsWith('/api/sync')
      if (!req.url || !(req.url.startsWith('/api/chat') || isSync)) return next()
      try {
        const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env } as Record<string, string | undefined>
        const mod = server.ssrLoadModule ? await server.ssrLoadModule(isSync ? '/api/_sync.ts' : '/api/_byte.ts') : await import(/* @vite-ignore */ join(process.cwd(), isSync ? 'api/_sync.ts' : 'api/_byte.ts'))
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const body = chunks.length ? Buffer.concat(chunks) : undefined
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const request = new Request(`http://localhost${req.url}`, {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
        })
        const out: Response = await (isSync ? mod.handleSync(request, env) : mod.handleChat(request, env))
        res.statusCode = out.status
        out.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await out.arrayBuffer()))
      } catch (e) {
        res.statusCode = 500
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ error: 'Dev API error' }))
        console.error(e)
      }
    })
  }
  return { name: 'prime-byte-api', configureServer: mount }
}

/** After build: inject the list of built files into the service worker so the whole app works offline after first load. */
function precache(): Plugin {
  let outDir = 'dist'
  return {
    name: 'prime-precache',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    closeBundle() {
      const root = join(process.cwd(), outDir)
      const swPath = join(root, 'service-worker.js')
      if (!existsSync(swPath)) return
      const files: string[] = []
      const walk = (dir: string) => {
        for (const n of readdirSync(dir)) {
          const p = join(dir, n)
          if (statSync(p).isDirectory()) walk(p)
          else {
            const rel = '/' + relative(root, p).split('\\').join('/')
            if (rel !== '/service-worker.js' && !rel.endsWith('.map')) files.push(rel)
          }
        }
      }
      walk(root)
      const stamp = Date.now().toString(36)
      const src = readFileSync(swPath, 'utf8').replace('/*__PRECACHE__*/[]', JSON.stringify(['/', ...files])).replace('__BUILD__', stamp)
      writeFileSync(swPath, src)
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), byteApi(mode), precache()],
  build: { sourcemap: false, target: 'es2020' },
  preview: { allowedHosts: true },
  server: { allowedHosts: true },
}))
