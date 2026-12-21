import { describe, it, expect } from 'vitest'
import { decidirRedirecionamento } from './rotas'

describe('decidirRedirecionamento', () => {
  it('raiz vai para login ou dashboard conforme a sessão', () => {
    expect(decidirRedirecionamento('/', false)).toBe('/login')
    expect(decidirRedirecionamento('/', true)).toBe('/dashboard')
  })

  it('dashboard exige login', () => {
    expect(decidirRedirecionamento('/dashboard', false)).toBe('/login')
    expect(decidirRedirecionamento('/dashboard/clientes', false)).toBe('/login')
    expect(decidirRedirecionamento('/dashboard/negocios', true)).toBeNull()
  })

  it('login logado volta ao dashboard; deslogado fica', () => {
    expect(decidirRedirecionamento('/login', true)).toBe('/dashboard')
    expect(decidirRedirecionamento('/login', false)).toBeNull()
  })
})
