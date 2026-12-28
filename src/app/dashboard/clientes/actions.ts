'use server'

import { revalidatePath } from 'next/cache'
import { exigirUsuario } from '@/lib/supabase/server'
import type { Resultado } from '@/lib/tipos'
import { clienteSchema, errosDeCampo } from '@/lib/validacao'

const NAO_ENCONTRADO: Resultado = { ok: false, erro: 'Registro não encontrado.' }

function atualizarTelas() {
  revalidatePath('/dashboard/clientes')
  revalidatePath('/dashboard')
}

function lerFormulario(form: FormData) {
  const dados = clienteSchema.safeParse(Object.fromEntries(form))
  if (!dados.success) {
    return {
      erro: {
        ok: false,
        erro: 'Corrija os campos destacados.',
        campos: errosDeCampo(dados.error),
      } satisfies Resultado,
    }
  }
  return { dados: dados.data }
}

export async function criarCliente(form: FormData): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const lido = lerFormulario(form)
  if (lido.erro) return lido.erro

  const { error } = await supabase.from('clientes').insert(lido.dados)
  if (error) return { ok: false, erro: 'Não foi possível salvar o cliente. Tente novamente.' }

  atualizarTelas()
  return { ok: true }
}

export async function atualizarCliente(id: string, form: FormData): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const lido = lerFormulario(form)
  if (lido.erro) return lido.erro

  const { data, error } = await supabase.from('clientes').update(lido.dados).eq('id', id).select('id')
  if (error) return { ok: false, erro: 'Não foi possível salvar o cliente. Tente novamente.' }
  if (!data || data.length === 0) return NAO_ENCONTRADO

  atualizarTelas()
  return { ok: true }
}

export async function excluirCliente(id: string): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const { data, error } = await supabase.from('clientes').delete().eq('id', id).select('id')
  if (error) return { ok: false, erro: 'Não foi possível excluir o cliente. Tente novamente.' }
  if (!data || data.length === 0) return NAO_ENCONTRADO

  atualizarTelas()
  return { ok: true }
}
