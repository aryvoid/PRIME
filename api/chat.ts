import { handleChat } from './_byte'

// Vercel Function (Web-standard handler). Reads secrets from server-side env vars only.
export default {
  async fetch(request: Request): Promise<Response> {
    return handleChat(request, process.env as Record<string, string | undefined>)
  },
}
