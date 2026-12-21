import { dentroDosUltimosDias } from './datas'
import { ETAPAS, ETAPAS_ABERTAS, type Etapa, type Negocio } from './tipos'

const JANELA_FECHADOS_DIAS = 90
const DIA_MS = 24 * 60 * 60 * 1000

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

/**
 * Filtro PostgREST (`.or(...)`) que pré-seleciona no banco o que o quadro pode mostrar:
 * etapas abertas, ou fechamento a partir de `agora` − (janela + 1 dia). É só otimização:
 * a margem de um dia garante um superconjunto, e `montarQuadro` continua decidindo.
 */
export function filtroQuadroServidor(agora: Date): string {
  const corte = new Date(agora.getTime() - (JANELA_FECHADOS_DIAS + 1) * DIA_MS).toISOString()
  return `etapa.in.(${ETAPAS_ABERTAS.join(',')}),fechado_em.gte."${corte}"`
}

export function resumoColuna(lista: Negocio[]): { quantidade: number; total: number } {
  return { quantidade: lista.length, total: lista.reduce((s, n) => s + n.valor, 0) }
}

function achar<T extends Negocio>(quadro: Record<Etapa, T[]>, id: string): T | null {
  for (const e of ETAPAS) {
    const n = quadro[e].find((x) => x.id === id)
    if (n) return n
  }
  return null
}

function inserirOrdenado<T extends Negocio>(lista: T[], n: T): T[] {
  return [...lista, n].sort((a, b) => b.criado_em.localeCompare(a.criado_em))
}

/** Move um cartão para outra coluna (atualiza etapa/fechado_em). Id ausente ou mesma etapa → mesmo quadro. */
export function moverCartao<T extends Negocio>(
  quadro: Record<Etapa, T[]>,
  id: string,
  destino: Etapa,
  agora: Date,
): Record<Etapa, T[]> {
  const n = achar(quadro, id)
  if (!n || n.etapa === destino) return quadro
  const movido = { ...n, ...aplicarMudancaDeEtapa(n, destino, agora) }
  return {
    ...quadro,
    [n.etapa]: quadro[n.etapa].filter((x) => x.id !== id),
    [destino]: inserirOrdenado(quadro[destino], movido),
  }
}

/** Reaplica movimentos ainda em voo (id → etapa de destino) sobre dados novos do servidor. */
export function aplicarMovimentosPendentes<T extends Negocio>(
  quadro: Record<Etapa, T[]>,
  pendentes: Record<string, Etapa>,
  agora: Date,
): Record<Etapa, T[]> {
  let q = quadro
  for (const [id, destino] of Object.entries(pendentes)) q = moverCartao(q, id, destino, agora)
  return q
}

/** Desfaz um único movimento: recoloca o cartão original na sua coluna, sem tocar nos demais. */
export function restaurarCartao<T extends Negocio>(quadro: Record<Etapa, T[]>, original: T): Record<Etapa, T[]> {
  if (!achar(quadro, original.id)) return quadro
  const semEle = Object.fromEntries(
    ETAPAS.map((e) => [e, quadro[e].filter((x) => x.id !== original.id)]),
  ) as Record<Etapa, T[]>
  return { ...semEle, [original.etapa]: inserirOrdenado(semEle[original.etapa], original) }
}

/** Movimentos em voo de um mesmo cartão (a Server Action roda em série). */
export type Pendente<T extends Negocio> = {
  original: T // cartão antes do primeiro movimento em voo
  destino: Etapa // etapa mais recente pedida (é a que o quadro mostra)
  confirmado: Etapa // etapa que o servidor tem até agora (última com sucesso, ou a original)
  restantes: number // requisições ainda em voo
}

export function registrarMovimento<T extends Negocio>(
  atual: Pendente<T> | undefined,
  negocio: T,
  destino: Etapa,
): Pendente<T> {
  if (atual) return { ...atual, destino, restantes: atual.restantes + 1 }
  return { original: negocio, destino, confirmado: negocio.etapa, restantes: 1 }
}

/**
 * Uma requisição terminou. Só quando a última termina decide-se o quadro final:
 * `restaurar` é a etapa que o servidor realmente tem, se o quadro mostra outra; senão null.
 */
export function concluirMovimento<T extends Negocio>(
  p: Pendente<T>,
  destino: Etapa,
  ok: boolean,
): { pendente: Pendente<T> | null; restaurar: Etapa | null } {
  const confirmado = ok ? destino : p.confirmado
  const restantes = p.restantes - 1
  if (restantes > 0) return { pendente: { ...p, confirmado, restantes }, restaurar: null }
  return { pendente: null, restaurar: confirmado !== p.destino ? confirmado : null }
}
