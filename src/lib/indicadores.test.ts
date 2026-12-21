import { describe, it, expect } from 'vitest'
import { calcularIndicadores, receitaPorMes, funil } from './indicadores'
import type { Cliente, Negocio } from './tipos'

const agora = new Date('2026-12-18T15:00:00Z')

function cliente(p: Partial<Cliente>): Cliente {
  return {
    id: 'c', owner_id: 'o', nome: 'Cliente', empresa: null, email: null, telefone: null,
    cidade: null, uf: null, status: 'ativo', criado_em: '2026-01-01T12:00:00Z', ...p,
  }
}
function negocio(p: Partial<Negocio>): Negocio {
  return {
    id: 'n', owner_id: 'o', cliente_id: 'c', titulo: 'Negócio', valor: 0, etapa: 'lead',
    previsao_fechamento: null, fechado_em: null, criado_em: '2026-01-01T12:00:00Z',
    atualizado_em: '2026-01-01T12:00:00Z', ...p,
  }
}

const clientes = [
  cliente({ status: 'ativo', criado_em: '2026-12-05T12:00:00Z' }),
  cliente({ status: 'ativo' }),
  cliente({ status: 'inativo', criado_em: '2026-12-10T12:00:00Z' }),
]
const negocios = [
  negocio({ etapa: 'lead', valor: 1000 }),
  negocio({ etapa: 'negociacao', valor: 3000 }),
  negocio({ etapa: 'ganho', valor: 5000, fechado_em: '2026-12-10T12:00:00Z' }),
  negocio({ etapa: 'ganho', valor: 2000, fechado_em: '2026-12-01T02:30:00Z' }),
  negocio({ etapa: 'perdido', valor: 900, fechado_em: '2026-11-20T12:00:00Z' }),
  negocio({ etapa: 'ganho', valor: 700, fechado_em: '2026-08-01T12:00:00Z' }),
]

describe('calcularIndicadores', () => {
  const i = calcularIndicadores(clientes, negocios, agora)
  it('clientes', () => {
    expect(i.clientesAtivos).toBe(2)
    expect(i.novosClientesNoMes).toBe(2)
  })
  it('negócios em aberto', () => {
    expect(i.negociosAbertos).toBe(2)
    expect(i.valorEmAberto).toBe(4000)
  })
  it('receita do mês e variação (virada de mês em SP)', () => {
    expect(i.receitaMes).toBe(5000)
    expect(i.variacaoReceita).toBe(1.5)
  })
  it('taxa de conversão em 90 dias', () => {
    expect(i.taxaConversao).toBeCloseTo(2 / 3)
  })
  it('aceita valor como string numérica', () => {
    const r = calcularIndicadores([], [negocio({ etapa: 'lead', valor: '10.5' as unknown as number })], agora)
    expect(r.valorEmAberto).toBe(10.5)
  })
  it('sem dados: variação e conversão são null', () => {
    expect(calcularIndicadores([], [], agora).variacaoReceita).toBeNull()
    expect(calcularIndicadores([], [], agora).taxaConversao).toBeNull()
  })
  it('mês anterior sem receita: variação null (nunca Infinity)', () => {
    const r = calcularIndicadores([], [negocio({ etapa: 'ganho', valor: 100, fechado_em: '2026-12-10T12:00:00Z' })], agora)
    expect(r.variacaoReceita).toBeNull()
  })
})

describe('receitaPorMes', () => {
  const r = receitaPorMes(negocios, agora)
  it('12 meses, atual por último', () => {
    expect(r).toHaveLength(12)
    expect(r.at(-1)).toEqual({ chave: '2026-12', rotulo: 'dez/26', valor: 5000 })
  })
  it('negócio de 01/12 02:30Z conta em novembro', () => {
    expect(r.find((m) => m.chave === '2026-11')!.valor).toBe(2000)
  })
})

describe('funil', () => {
  const f = funil(negocios, agora)
  it('etapas sem perdido', () => {
    expect(f.map((x) => x.etapa)).toEqual(['lead', 'contato', 'proposta', 'negociacao', 'ganho'])
  })
  it('ganho só dos últimos 90 dias', () => {
    expect(f.find((x) => x.etapa === 'ganho')!.quantidade).toBe(2)
  })
})
