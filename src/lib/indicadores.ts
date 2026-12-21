import { chaveMes, dentroDosUltimosDias, rotuloMes, ultimasChavesDeMes } from './datas'
import { ETAPAS_ABERTAS, type Cliente, type Etapa, type Negocio } from './tipos'

export type Indicadores = {
  clientesAtivos: number
  novosClientesNoMes: number
  negociosAbertos: number
  valorEmAberto: number
  receitaMes: number
  variacaoReceita: number | null
  taxaConversao: number | null
}

const JANELA_DIAS = 90

function receitaDoMes(negocios: Negocio[], chave: string): number {
  return negocios
    .filter((n) => n.etapa === 'ganho' && n.fechado_em !== null && chaveMes(n.fechado_em) === chave)
    .reduce((soma, n) => soma + Number(n.valor), 0)
}

export function calcularIndicadores(clientes: Cliente[], negocios: Negocio[], agora: Date): Indicadores {
  const [atual, anterior] = ultimasChavesDeMes(agora, 2).reverse()
  const abertos = negocios.filter((n) => ETAPAS_ABERTAS.includes(n.etapa))

  const receitaMes = receitaDoMes(negocios, atual)
  const receitaAnterior = receitaDoMes(negocios, anterior)

  const fechados = negocios.filter(
    (n) => (n.etapa === 'ganho' || n.etapa === 'perdido') && n.fechado_em !== null && dentroDosUltimosDias(n.fechado_em, JANELA_DIAS, agora),
  )
  const ganhos = fechados.filter((n) => n.etapa === 'ganho').length

  return {
    clientesAtivos: clientes.filter((c) => c.status === 'ativo').length,
    novosClientesNoMes: clientes.filter((c) => chaveMes(c.criado_em) === atual).length,
    negociosAbertos: abertos.length,
    valorEmAberto: abertos.reduce((soma, n) => soma + Number(n.valor), 0),
    receitaMes,
    variacaoReceita: receitaAnterior > 0 ? (receitaMes - receitaAnterior) / receitaAnterior : null,
    taxaConversao: fechados.length > 0 ? ganhos / fechados.length : null,
  }
}

export function receitaPorMes(negocios: Negocio[], agora: Date): { chave: string; rotulo: string; valor: number }[] {
  return ultimasChavesDeMes(agora, 12).map((chave) => ({
    chave,
    rotulo: rotuloMes(chave),
    valor: receitaDoMes(negocios, chave),
  }))
}

export function funil(negocios: Negocio[], agora: Date): { etapa: Etapa; quantidade: number }[] {
  const etapas: Etapa[] = [...ETAPAS_ABERTAS, 'ganho']
  return etapas.map((etapa) => ({
    etapa,
    quantidade: negocios.filter((n) => {
      if (n.etapa !== etapa) return false
      if (etapa !== 'ganho') return true
      return n.fechado_em !== null && dentroDosUltimosDias(n.fechado_em, JANELA_DIAS, agora)
    }).length,
  }))
}
