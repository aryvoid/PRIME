import { handleChat } from './_byte.js'

// Vercel Function (Web-standard handler). Reads secrets from server-side env vars only.
// `process` is read via globalThis so this file compiles without @types/node.
const env = (): Record<string, string | undefined> =>
  ((globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {})

export default {
  async fetch(request: Request): Promise<Response> {
    return handleChat(request, env())
  },
}
