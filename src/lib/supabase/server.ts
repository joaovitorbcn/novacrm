import { createServerClient } from '@supabase/ssr'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function criarClienteServidor() {
  const cookieStore = await cookies()
  // O supabase-js lê Date.now() (validade do token) ao usar a sessão. Com
  // prefetch parcial os cookies já existem na pré-renderização, então a leitura
  // do relógio precisa vir depois de uma operação de IO: assim fica fora do shell.
  await io()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Chamado de um Server Component: não pode gravar cookies.
            // Sem problema, o proxy renova a sessão.
          }
        },
      },
    },
  )
}

/**
 * Para o início de cada Server Action do painel: sem sessão válida, `redirect('/login')`
 * (o cliente segue o redirect da action). Falha de rede ao validar não desloga: lança,
 * e o componente mostra o erro genérico. Devolve o cliente já pronto para usar.
 */
export async function exigirUsuario() {
  const supabase = await criarClienteServidor()
  const { data, error } = await supabase.auth.getClaims()
  if (error && isAuthRetryableFetchError(error)) throw error
  if (!data?.claims) redirect('/login')
  return supabase
}
