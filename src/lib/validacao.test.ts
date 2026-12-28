import { describe, it, expect } from 'vitest'
import {
  clienteSchema,
  errosDeCampo,
  filtroBuscaClientes,
  negocioSchema,
  parseValorBRL,
} from './validacao'

describe('parseValorBRL', () => {
  it('lê valores no formato brasileiro e simples', () => {
    expect(parseValorBRL('15.500,50')).toBe(15500.5)
    expect(parseValorBRL('R$ 2.000')).toBe(2000)
    expect(parseValorBRL('1.500')).toBe(1500)
    expect(parseValorBRL('1500.5')).toBe(1500.5)
    expect(parseValorBRL('15500')).toBe(15500)
    expect(parseValorBRL('0')).toBe(0)
    expect(parseValorBRL('1.234.567,89')).toBe(1234567.89)
  })
  it('rejeita vazio, negativo e texto', () => {
    for (const t of ['', '  ', '-5', 'abc', '1,2,3', '1,', ',5x']) {
      expect(parseValorBRL(t)).toBeNull()
    }
  })
})

/** Desfaz as aspas do PostgREST (`\x` → `x`) e devolve a regex de cada coluna. */
function regexesDoFiltro(filtro: string): RegExp[] {
  const partes = [...filtro.matchAll(/(nome|empresa)\.imatch\."((?:[^"\\]|\\.)*)"/g)]
  expect(partes.map((p) => p[1])).toEqual(['nome', 'empresa'])
  // Fora do modo `u`, a regex do JS também trata `\` + não alfanumérico como o próprio caractere (igual à ARE do Postgres).
  return partes.map((p) => new RegExp(p[2].replace(/\\(.)/g, '$1'), 'i'))
}

describe('filtroBuscaClientes', () => {
  it('termo vazio não filtra', () => {
    expect(filtroBuscaClientes('')).toBeNull()
    expect(filtroBuscaClientes('   ')).toBeNull()
  })
  it('monta o filtro entre aspas, mantendo vírgula e espaço', () => {
    expect(filtroBuscaClientes('Silva, Souza')).toBe(
      String.raw`nome.imatch."Silva\\, Souza",empresa.imatch."Silva\\, Souza"`,
    )
    expect(filtroBuscaClientes('  Ana  ')).toBe('nome.imatch."Ana",empresa.imatch."Ana"')
    expect(filtroBuscaClientes('São João')).toBe('nome.imatch."São João",empresa.imatch."São João"')
  })
  it('escapa aspas e barras invertidas dentro das aspas', () => {
    expect(filtroBuscaClientes('a"b')).toBe(String.raw`nome.imatch."a\\\"b",empresa.imatch."a\\\"b"`)
    expect(filtroBuscaClientes('a\\b')).toBe(String.raw`nome.imatch."a\\\\b",empresa.imatch."a\\\\b"`)
  })
  it('casa literalmente, sem curingas', () => {
    const casos: [string, string, string][] = [
      // termo, deve casar, não deve casar
      ['Silva, Souza', 'Silva, Souza & Cia', 'Silva Souza'],
      ['100%', 'Desconto 100% Ltda', '1000 Ltda'],
      ['a_b', 'xa_bx', 'axb'],
      ['a*b', 'a*b', 'aaab'],
      ['a.b', 'A.B', 'axb'],
      ['(Ltda)', 'Alfa (Ltda)', 'Alfa Ltda'],
      ['"Alfa": Tech', '"alfa": tech', 'Alfa Tech'],
      ['a\\b', 'a\\b', 'ab'],
      ['[x]+?^$|{2}', 'z[x]+?^$|{2}z', 'xx'],
    ]
    for (const [termo, sim, nao] of casos) {
      for (const r of regexesDoFiltro(filtroBuscaClientes(termo)!)) {
        expect(r.test(sim), `${termo} ~ ${sim}`).toBe(true)
        expect(r.test(nao), `${termo} !~ ${nao}`).toBe(false)
      }
    }
  })
})

describe('clienteSchema', () => {
  it('valida nome e e-mail', () => {
    const r1 = clienteSchema.safeParse({ nome: ' ', status: 'ativo' })
    expect(r1.success).toBe(false)
    if (!r1.success) expect(errosDeCampo(r1.error).nome).toBe('Informe o nome.')
    const r2 = clienteSchema.safeParse({ nome: 'Ana', email: 'x', status: 'ativo' })
    expect(r2.success).toBe(false)
    if (!r2.success) expect(errosDeCampo(r2.error).email).toBe('E-mail inválido.')
  })
  it('normaliza vazios e UF', () => {
    expect(clienteSchema.parse({ nome: 'Ana', email: '', uf: 'sp', status: 'ativo' })).toMatchObject({
      email: null,
      uf: 'SP',
      empresa: null,
    })
  })
  it('rejeita UF inválida e status desconhecido', () => {
    expect(clienteSchema.safeParse({ nome: 'Ana', uf: 'SPP', status: 'ativo' }).success).toBe(false)
    expect(clienteSchema.safeParse({ nome: 'Ana', status: 'x' }).success).toBe(false)
  })
})

describe('negocioSchema', () => {
  it('valida valor e cliente', () => {
    const r1 = negocioSchema.safeParse({ titulo: 'X', valor: '-1', cliente_id: crypto.randomUUID(), etapa: 'lead' })
    expect(r1.success).toBe(false)
    if (!r1.success) expect(errosDeCampo(r1.error).valor).toBe('Informe um valor válido.')
    const r2 = negocioSchema.safeParse({ titulo: 'X', valor: '100', cliente_id: '', etapa: 'lead' })
    expect(r2.success).toBe(false)
    if (!r2.success) expect(errosDeCampo(r2.error).cliente_id).toBe('Selecione um cliente.')
  })
  it('converte valor e previsão vazia', () => {
    const id = crypto.randomUUID()
    expect(
      negocioSchema.parse({ titulo: 'X', valor: '1.000,00', cliente_id: id, etapa: 'lead', previsao_fechamento: '' }),
    ).toMatchObject({ valor: 1000, previsao_fechamento: null })
  })

  it('rejeita valor alto demais e mais de 2 casas decimais', () => {
    const base = { titulo: 'X', cliente_id: crypto.randomUUID(), etapa: 'lead' }
    const erro = (valor: string) => {
      const r = negocioSchema.safeParse({ ...base, valor })
      return r.success ? null : errosDeCampo(r.error).valor
    }
    expect(erro('10000000000')).toBe('Valor muito alto.')
    expect(erro('9.999.999.999,99')).toBeNull()
    expect(erro('637.861.786,30')).toBeNull()
    expect(negocioSchema.parse({ ...base, valor: '637.861.786,30' }).valor).toBe(637861786.3)
    expect(erro('19,99')).toBeNull()
    expect(erro('0,07')).toBeNull()
    expect(erro('1,234')).toBe('Use no máximo 2 casas decimais.')
    expect(erro('1500.555')).toBe('Use no máximo 2 casas decimais.')
    expect(negocioSchema.parse({ ...base, valor: '15.500,50' }).valor).toBe(15500.5)
    expect(negocioSchema.parse({ ...base, valor: 'R$ 2.000' }).valor).toBe(2000)
    expect(negocioSchema.parse({ ...base, valor: '1500.5' }).valor).toBe(1500.5)
  })

  it('valida previsão como data real', () => {
    const base = { titulo: 'X', valor: '1', cliente_id: crypto.randomUUID(), etapa: 'lead' }
    const ok = (previsao_fechamento?: string) => negocioSchema.safeParse({ ...base, previsao_fechamento }).success
    expect(ok('2026-13-45')).toBe(false)
    expect(ok('2026-02-30')).toBe(false)
    expect(ok('2026-02-28')).toBe(true)
    expect(ok('')).toBe(true)
    expect(ok(undefined)).toBe(true)
  })
})
