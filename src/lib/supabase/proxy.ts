import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { decidirRedirecionamento, ehAcaoServidor, estadoSessao } from '@/lib/auth/rotas'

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
  // Falha temporária (Supabase fora do ar, 5xx) não desloga: a sessão fica
  // "indeterminada" e a página tenta carregar (ou mostra "Tentar novamente").
  const { data, error } = await supabase.auth.getClaims()

  // Server Actions passam (com os cookies renovados): sem sessão, a própria action
  // faz redirect('/login'), que o cliente segue; um 307 aqui só quebraria a action.
  const destino = decidirRedirecionamento(
    request.nextUrl.pathname,
    estadoSessao(data, error),
    ehAcaoServidor(request.method, request.headers),
  )
  if (!destino) return respostaSupabase

  const url = request.nextUrl.clone()
  url.pathname = destino
  url.search = ''
  // 303 para não-GET: o navegador refaz como GET, sem reenviar o corpo (ex.: um POST
  // nativo do login, com a senha, já logado). Para GET/HEAD fica o 307 padrão.
  const metodoSeguro = request.method === 'GET' || request.method === 'HEAD'
  const redirecionamento = NextResponse.redirect(url, metodoSeguro ? 307 : 303)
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
