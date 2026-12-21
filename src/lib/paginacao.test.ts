import { describe, it, expect } from 'vitest'
import { normalizarPagina } from './paginacao'

describe('normalizarPagina', () => {
  it('aceita inteiros positivos', () => {
    expect(normalizarPagina('3')).toBe(3)
    expect(normalizarPagina('2.9')).toBe(2)
  })
  it('cai para 1 em valores inválidos', () => {
    for (const t of ['', 'abc', '0', '-4', 'Infinity', '1e21', 'NaN']) expect(normalizarPagina(t)).toBe(1)
  })
})
