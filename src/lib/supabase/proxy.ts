import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { decidirRedirecionamento, ehAcaoServidor } from '@/lib/auth/rotas'

export async function atualizarSessao(
  request: NextRequest,
): Promise<NextResponse> {
  let respostaSupabase = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          respostaSupabase = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            respostaSupabase.cookies.set(name, value, options),
          )
          Object.entries(headers).forEach(([chave, valor]) =>
            respostaSupabase.headers.set(chave, valor),
          )
        },
      },
    },
  )

  // Valida o token (não confiar só em getSession) e renova se preciso.
  const { data } = await supabase.auth.getClaims()
  const logado = !!data?.claims

  // Server Actions passam (com os cookies renovados): sem sessão, a própria action
  // faz redirect('/login'), que o cliente segue; um 307 aqui só quebraria a action.
  const destino = decidirRedirecionamento(
    request.nextUrl.pathname,
    logado,
    ehAcaoServidor(request.method, request.headers),
  )
  if (!destino) return respostaSupabase

  const url = request.nextUrl.clone()
  url.pathname = destino
  url.search = ''
  const redirecionamento = NextResponse.redirect(url)
  // Preserva cookies renovados (senão o token novo se perde).
  respostaSupabase.cookies
    .getAll()
    .forEach((c) => redirecionamento.cookies.set(c))
  respostaSupabase.headers.forEach((valor, chave) => {
    if (chave.toLowerCase().startsWith('cache-control')) {
      redirecionamento.headers.set(chave, valor)
    }
  })
  return redirecionamento
}
