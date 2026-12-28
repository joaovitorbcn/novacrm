import { describe, it, expect } from 'vitest'
import { normalizarPagina, paginaDeRecuo, totalDePaginas } from './paginacao'

describe('normalizarPagina', () => {
  it('aceita inteiros positivos', () => {
    expect(normalizarPagina('3')).toBe(3)
    expect(normalizarPagina('2.9')).toBe(2)
  })
  it('cai para 1 em valores inválidos', () => {
    for (const t of ['', 'abc', '0', '-4', 'Infinity', '1e21', 'NaN']) expect(normalizarPagina(t)).toBe(1)
  })
})

describe('totalDePaginas', () => {
  it('arredonda para cima e tem no mínimo 1', () => {
    expect(totalDePaginas(0, 20)).toBe(1)
    expect(totalDePaginas(20, 20)).toBe(1)
    expect(totalDePaginas(21, 20)).toBe(2)
  })
})

describe('paginaDeRecuo', () => {
  it('página válida não recua', () => {
    expect(paginaDeRecuo(1, 0, 20)).toBeNull()
    expect(paginaDeRecuo(1, 20, 20)).toBeNull()
    expect(paginaDeRecuo(2, 21, 20)).toBeNull()
  })
  it('offset igual ao total (excluiu o único da última página) volta à última', () => {
    expect(paginaDeRecuo(2, 20, 20)).toBe(1)
    expect(paginaDeRecuo(3, 40, 20)).toBe(2)
  })
  it('offset além do total volta à última; sem registros volta à 1', () => {
    expect(paginaDeRecuo(9, 41, 20)).toBe(3)
    expect(paginaDeRecuo(4, 0, 20)).toBe(1)
  })
})
