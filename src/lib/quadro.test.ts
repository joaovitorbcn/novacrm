import { describe, it, expect } from 'vitest'
import { aplicarMovimentosPendentes, aplicarMudancaDeEtapa, montarQuadro, moverCartao, resumoColuna, restaurarCartao } from './quadro'
import { ETAPAS, type Negocio } from './tipos'

const agora = new Date('2026-12-18T15:00:00Z')

function negocio(p: Partial<Negocio> = {}): Negocio {
  return {
    id: 'n1',
    owner_id: 'o1',
    cliente_id: 'c1',
    titulo: 'Negócio',
    valor: 0,
    etapa: 'lead',
    previsao_fechamento: null,
    fechado_em: null,
    criado_em: '2026-12-01T00:00:00Z',
    atualizado_em: '2026-12-01T00:00:00Z',
    ...p,
  }
}

function diasAtras(n: number): string {
  return new Date(agora.getTime() - n * 24 * 60 * 60 * 1000).toISOString()
}

describe('aplicarMudancaDeEtapa', () => {
  it('fechar um negócio aberto grava fechado_em = agora', () => {
    expect(aplicarMudancaDeEtapa({ etapa: 'proposta', fechado_em: null }, 'ganho', agora)).toEqual({
      etapa: 'ganho',
      fechado_em: agora.toISOString(),
    })
  })
  it('reabrir limpa fechado_em', () => {
    expect(
      aplicarMudancaDeEtapa({ etapa: 'ganho', fechado_em: '2026-12-01T00:00:00Z' }, 'lead', agora),
    ).toEqual({ etapa: 'lead', fechado_em: null })
  })
  it('mesma etapa fechada mantém fechado_em', () => {
    expect(
      aplicarMudancaDeEtapa({ etapa: 'ganho', fechado_em: '2026-12-01T00:00:00Z' }, 'ganho', agora).fechado_em,
    ).toBe('2026-12-01T00:00:00Z')
  })
  it('ganho → perdido atualiza fechado_em', () => {
    expect(
      aplicarMudancaDeEtapa({ etapa: 'ganho', fechado_em: '2026-12-01T00:00:00Z' }, 'perdido', agora).fechado_em,
    ).toBe(agora.toISOString())
  })
  it('aberto → aberto continua sem fechado_em', () => {
    expect(aplicarMudancaDeEtapa({ etapa: 'lead', fechado_em: null }, 'contato', agora)).toEqual({
      etapa: 'contato',
      fechado_em: null,
    })
  })
})

describe('montarQuadro', () => {
  it('tem as 6 colunas', () => {
    expect(Object.keys(montarQuadro([], agora)).sort()).toEqual([...ETAPAS].sort())
  })
  it('ganho fechado há 100 dias fica fora; recente fica', () => {
    const q = montarQuadro(
      [
        negocio({ id: 'a', etapa: 'ganho', fechado_em: diasAtras(100) }),
        negocio({ id: 'b', etapa: 'ganho', fechado_em: diasAtras(10) }),
        negocio({ id: 'c', etapa: 'perdido', fechado_em: diasAtras(91) }),
      ],
      agora,
    )
    expect(q.ganho.map((n) => n.id)).toEqual(['b'])
    expect(q.perdido).toEqual([])
  })
  it('abertos antigos ficam', () => {
    const q = montarQuadro([negocio({ id: 'x', etapa: 'lead', criado_em: diasAtras(400) })], agora)
    expect(q.lead).toHaveLength(1)
  })
  it('ordena por criado_em decrescente', () => {
    const q = montarQuadro(
      [
        negocio({ id: 'velho', criado_em: '2026-11-01T00:00:00Z' }),
        negocio({ id: 'novo', criado_em: '2026-12-10T00:00:00Z' }),
        negocio({ id: 'meio', criado_em: '2026-11-20T00:00:00Z' }),
      ],
      agora,
    )
    expect(q.lead.map((n) => n.id)).toEqual(['novo', 'meio', 'velho'])
  })
})

describe('resumoColuna', () => {
  it('soma quantidade e total', () => {
    expect(resumoColuna([negocio({ valor: 1000 }), negocio({ valor: 2500 })])).toEqual({
      quantidade: 2,
      total: 3500,
    })
  })
  it('lista vazia', () => {
    expect(resumoColuna([])).toEqual({ quantidade: 0, total: 0 })
  })
})

describe('movimentos concorrentes', () => {
  const base = () =>
    montarQuadro(
      [negocio({ id: 'A', etapa: 'lead' }), negocio({ id: 'B', etapa: 'lead', criado_em: '2026-12-02T00:00:00Z' })],
      agora,
    )

  it('reaplica movimento pendente sobre dados novos do servidor', () => {
    const q = aplicarMovimentosPendentes(base(), { B: 'ganho' }, agora)
    expect(q.lead.map((n) => n.id)).toEqual(['A'])
    expect(q.ganho[0]).toMatchObject({ id: 'B', etapa: 'ganho', fechado_em: agora.toISOString() })
  })
  it('sem pendentes devolve o mesmo quadro', () => {
    const b = base()
    expect(aplicarMovimentosPendentes(b, {}, agora)).toBe(b)
  })
  it('reverter um cartão preserva o movimento do outro', () => {
    const original = base().lead.find((n) => n.id === 'A')!
    let q = moverCartao(base(), 'A', 'contato', agora)
    q = moverCartao(q, 'B', 'proposta', agora)
    q = restaurarCartao(q, original)
    expect(q.lead.map((n) => n.id)).toEqual(['A'])
    expect(q.contato).toEqual([])
    expect(q.proposta.map((n) => n.id)).toEqual(['B'])
  })
  it('restaurar cartão que sumiu do servidor não o ressuscita', () => {
    const original = base().lead[0]
    const vazio = montarQuadro([], agora)
    expect(restaurarCartao(vazio, original)).toBe(vazio)
  })
})
