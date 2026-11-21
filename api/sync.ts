import { handleSync } from './_sync.js'

// Vercel Function. `process` is read via globalThis so this compiles without @types/node.
const env = (): Record<string, string | undefined> =>
  ((globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {})

export default {
  async fetch(request: Request): Promise<Response> {
    return handleSync(request, env())
  },
}
