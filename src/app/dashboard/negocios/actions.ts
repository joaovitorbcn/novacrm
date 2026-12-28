'use server'

import { revalidatePath } from 'next/cache'
import { aplicarMudancaDeEtapa } from '@/lib/quadro'
import { exigirUsuario } from '@/lib/supabase/server'
import { ETAPAS, type Etapa, type Resultado } from '@/lib/tipos'
import { errosDeCampo, negocioSchema } from '@/lib/validacao'

const NAO_ENCONTRADO: Resultado = { ok: false, erro: 'Registro não encontrado.' }
const ERRO_SALVAR: Resultado = { ok: false, erro: 'Não foi possível salvar o negócio. Tente novamente.' }
const ERRO_MOVER: Resultado = { ok: false, erro: 'Não foi possível mover o negócio. Tente novamente.' }

function atualizarTelas() {
  revalidatePath('/dashboard/negocios')
  revalidatePath('/dashboard')
}

function lerFormulario(form: FormData) {
  const dados = negocioSchema.safeParse(Object.fromEntries(form))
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

export async function criarNegocio(form: FormData): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const lido = lerFormulario(form)
  if (lido.erro) return lido.erro

  const { fechado_em } = aplicarMudancaDeEtapa({ etapa: 'lead', fechado_em: null }, lido.dados.etapa, new Date())

  const { error } = await supabase.from('negocios').insert({ ...lido.dados, fechado_em })
  if (error) return ERRO_SALVAR

  atualizarTelas()
  return { ok: true }
}

export async function atualizarNegocio(id: string, form: FormData): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const lido = lerFormulario(form)
  if (lido.erro) return lido.erro

  const { data: atual, error: erroLeitura } = await supabase
    .from('negocios')
    .select('etapa, fechado_em')
    .eq('id', id)
    .maybeSingle()
  if (erroLeitura) return ERRO_SALVAR
  if (!atual) return NAO_ENCONTRADO

  const mudanca = aplicarMudancaDeEtapa(atual, lido.dados.etapa, new Date())
  const { data, error } = await supabase
    .from('negocios')
    .update({ ...lido.dados, ...mudanca })
    .eq('id', id)
    .select('id')
  if (error) return ERRO_SALVAR
  if (!data || data.length === 0) return NAO_ENCONTRADO

  atualizarTelas()
  return { ok: true }
}

export async function moverNegocio(id: string, etapa: Etapa): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  if (!ETAPAS.includes(etapa)) return { ok: false, erro: 'Etapa inválida.' }

  const { data: atual, error: erroLeitura } = await supabase
    .from('negocios')
    .select('etapa, fechado_em')
    .eq('id', id)
    .maybeSingle()
  if (erroLeitura) return ERRO_MOVER
  if (!atual) return NAO_ENCONTRADO

  const mudanca = aplicarMudancaDeEtapa(atual, etapa, new Date())
  const { data, error } = await supabase.from('negocios').update(mudanca).eq('id', id).select('id')
  if (error) return ERRO_MOVER
  if (!data || data.length === 0) return NAO_ENCONTRADO

  atualizarTelas()
  return { ok: true }
}

export async function excluirNegocio(id: string): Promise<Resultado> {
  const supabase = await exigirUsuario() // sem sessão → /login
  const { data, error } = await supabase.from('negocios').delete().eq('id', id).select('id')
  if (error) return { ok: false, erro: 'Não foi possível excluir o negócio. Tente novamente.' }
  if (!data || data.length === 0) return NAO_ENCONTRADO

  atualizarTelas()
  return { ok: true }
}
