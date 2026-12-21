import { describe, it, expect } from 'vitest'
import { buscarTodos, TAMANHO_PAGINA } from './buscar-todos'

function fonte(total: number, erroNaChamada?: number) {
  const chamadas: [number, number][] = []
  const pagina = async (de: number, ate: number) => {
    chamadas.push([de, ate])
    if (erroNaChamada === chamadas.length) return { data: null, error: { message: 'falhou' } }
    const data = Array.from({ length: Math.max(0, Math.min(ate, total - 1) - de + 1) }, (_, i) => de + i)
    return { data, error: null }
  }
  return { pagina, chamadas }
}

describe('buscarTodos', () => {
  it('0 linhas: uma chamada, lista vazia', async () => {
    const f = fonte(0)
    expect(await buscarTodos(f.pagina)).toEqual({ data: [], error: null })
    expect(f.chamadas).toEqual([[0, 999]])
  })

  it('exatamente 1000: busca uma segunda página vazia', async () => {
    const f = fonte(1000)
    const r = await buscarTodos(f.pagina)
    expect(r.data).toHaveLength(1000)
    expect(f.chamadas).toEqual([
      [0, 999],
      [1000, 1999],
    ])
  })

  it('2500: três páginas, todas as linhas em ordem', async () => {
    const f = fonte(2500)
    const r = await buscarTodos(f.pagina)
    expect(r.data).toEqual(Array.from({ length: 2500 }, (_, i) => i))
    expect(f.chamadas).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ])
  })

  it('erro na 2ª página: devolve o erro e para', async () => {
    const f = fonte(2500, 2)
    expect(await buscarTodos(f.pagina)).toEqual({ data: null, error: { message: 'falhou' } })
    expect(f.chamadas).toHaveLength(2)
  })

  it('data null sem erro conta como página vazia', async () => {
    expect(await buscarTodos(async () => ({ data: null, error: null }))).toEqual({ data: [], error: null })
  })

  it('usa 1000 por padrão', () => {
    expect(TAMANHO_PAGINA).toBe(1000)
  })
})
