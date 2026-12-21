import { dentroDosUltimosDias } from './datas'
import { ETAPAS, ETAPAS_ABERTAS, type Etapa, type Negocio } from './tipos'

const JANELA_FECHADOS_DIAS = 90

/** Calcula `etapa` e `fechado_em` ao mudar de etapa (única fonte da regra). */
export function aplicarMudancaDeEtapa(
  atual: Pick<Negocio, 'etapa' | 'fechado_em'>,
  nova: Etapa,
  agora: Date,
): { etapa: Etapa; fechado_em: string | null } {
  if (ETAPAS_ABERTAS.includes(nova)) return { etapa: nova, fechado_em: null }
  if (atual.etapa === nova && atual.fechado_em) return { etapa: nova, fechado_em: atual.fechado_em }
  return { etapa: nova, fechado_em: agora.toISOString() }
}

/** Agrupa por etapa; Ganho/Perdido só com fechamento nos últimos 90 dias; mais novos primeiro. */
export function montarQuadro<T extends Negocio>(negocios: T[], agora: Date): Record<Etapa, T[]> {
  const quadro = Object.fromEntries(ETAPAS.map((e) => [e, [] as T[]])) as Record<Etapa, T[]>
  for (const n of negocios) {
    if (!ETAPAS_ABERTAS.includes(n.etapa)) {
      if (!n.fechado_em || !dentroDosUltimosDias(n.fechado_em, JANELA_FECHADOS_DIAS, agora)) continue
    }
    quadro[n.etapa].push(n)
  }
  for (const e of ETAPAS) {
    quadro[e].sort((a, b) => b.criado_em.localeCompare(a.criado_em))
  }
  return quadro
}

export function resumoColuna(lista: Negocio[]): { quantidade: number; total: number } {
  return { quantidade: lista.length, total: lista.reduce((s, n) => s + n.valor, 0) }
}
