import { describe, it, expect } from 'vitest'
import { decidirRedirecionamento, ehAcaoServidor } from './rotas'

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

  it('Server Action passa sem redirecionar (a própria action manda ao login)', () => {
    expect(decidirRedirecionamento('/dashboard/clientes', false, true)).toBeNull()
    expect(decidirRedirecionamento('/dashboard', false, true)).toBeNull()
    expect(decidirRedirecionamento('/', false, true)).toBeNull()
    expect(decidirRedirecionamento('/dashboard/clientes', false, false)).toBe('/login')
  })
})

describe('ehAcaoServidor', () => {
  it('só POST com o cabeçalho next-action', () => {
    expect(ehAcaoServidor('POST', new Headers({ 'Next-Action': 'abc123' }))).toBe(true)
    expect(ehAcaoServidor('POST', new Headers())).toBe(false)
    expect(ehAcaoServidor('GET', new Headers({ 'next-action': 'abc123' }))).toBe(false)
  })
})
