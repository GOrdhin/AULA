import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Tudo, menos:
     *  - arquivos estáticos do Next (_next/static, _next/image)
     *  - o favicon
     *  - a pasta de preview (não faz parte do app)
     */
    '/((?!_next/static|_next/image|favicon.ico|preview/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
