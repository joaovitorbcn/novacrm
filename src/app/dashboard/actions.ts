'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { criarClienteServidor } from '@/lib/supabase/server'

export async function sair(): Promise<void> {
  const supabase = await criarClienteServidor()
  let falhou = false
  try {
    // `local`: encerra só este dispositivo. O auth-js apaga a sessão local (e o
    // @supabase/ssr os cookies) antes de chamar a API, então o logout daqui não
    // depende da rede; a chamada só revoga o refresh token no servidor.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    falhou = !!error
  } catch {
    falhou = true
  }
  if (falhou) {
    // Garantia: mesmo com erro, nenhum cookie de sessão sobrevive; senão o proxy
    // veria a sessão em /login e mandaria de volta ao painel.
    const loja = await cookies()
    for (const { name } of loja.getAll()) {
      // Mesmo `path` dos cookies do @supabase/ssr ('/'), senão o navegador não os substitui.
      if (name.startsWith('sb-')) loja.set(name, '', { path: '/', maxAge: 0 })
    }
  }
  redirect('/login')
}
