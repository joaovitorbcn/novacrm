'use server'

import { redirect } from 'next/navigation'
import { criarClienteServidor } from '@/lib/supabase/server'

export async function entrar(
  _estado: { erro?: string },
  form: FormData,
): Promise<{ erro?: string }> {
  const email = String(form.get('email') ?? '').trim()
  const senha = String(form.get('senha') ?? '')

  const supabase = await criarClienteServidor()
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: senha,
  })

  if (error) {
    if (error.code === 'invalid_credentials') {
      return { erro: 'E-mail ou senha incorretos.' }
    }
    return { erro: 'Não foi possível entrar. Tente novamente.' }
  }

  redirect('/dashboard')
}
