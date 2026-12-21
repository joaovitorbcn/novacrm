import { describe, it, expect } from 'vitest'
import { chaveMes, ultimasChavesDeMes, rotuloMes, dentroDosUltimosDias } from './datas'

describe('datas', () => {
  it('chaveMes usa o fuso de São Paulo (virada de mês)', () => {
    expect(chaveMes('2026-12-01T02:30:00Z')).toBe('2026-11')
    expect(chaveMes(new Date('2026-12-01T03:00:00Z'))).toBe('2026-12')
  })
  it('ultimasChavesDeMes vai da mais antiga à atual', () => {
    expect(ultimasChavesDeMes(new Date('2026-01-15T12:00:00Z'), 3)).toEqual(['2025-11', '2025-12', '2026-01'])
  })
  it('rotuloMes', () => {
    expect(rotuloMes('2026-12')).toBe('dez/26')
    expect(rotuloMes('2026-01')).toBe('jan/26')
  })
  it('dentroDosUltimosDias', () => {
    const agora = new Date('2026-12-18T12:00:00Z')
    expect(dentroDosUltimosDias('2026-09-20T12:00:00Z', 90, agora)).toBe(true)
    expect(dentroDosUltimosDias('2026-09-18T11:00:00Z', 90, agora)).toBe(false)
  })
})
