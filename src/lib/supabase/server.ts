import { createServerClient } from '@supabase/ssr'
import { io } from 'next/cache'
import { cookies } from 'next/headers'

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
