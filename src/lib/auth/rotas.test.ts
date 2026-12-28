import { describe, it, expect } from 'vitest'
import {
  AuthApiError,
  AuthInvalidJwtError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from '@supabase/supabase-js'
import { decidirRedirecionamento, ehAcaoServidor, estadoSessao } from './rotas'

describe('estadoSessao', () => {
  it('com claims está logado', () => {
    expect(estadoSessao({ claims: { sub: 'u1' } }, null)).toBe('logado')
  })

  it('sem claims e sem erro está deslogado', () => {
    expect(estadoSessao(null, null)).toBe('deslogado')
    expect(estadoSessao(undefined, undefined)).toBe('deslogado')
  })

  it('erro de autenticação definitivo desloga', () => {
    expect(estadoSessao(null, new AuthInvalidJwtError('Invalid JWT signature'))).toBe('deslogado')
    expect(estadoSessao(null, new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found'))).toBe('deslogado')
    expect(estadoSessao(null, new AuthSessionMissingError())).toBe('deslogado')
  })

  it('falha temporária (rede/5xx) fica indeterminada', () => {
    expect(estadoSessao(null, new AuthRetryableFetchError('Failed to fetch', 0))).toBe('indeterminado')
    expect(estadoSessao(null, new AuthRetryableFetchError('Bad Gateway', 502))).toBe('indeterminado')
  })
})

describe('decidirRedirecionamento', () => {
  it('raiz vai para login ou dashboard conforme a sessão', () => {
    expect(decidirRedirecionamento('/', 'deslogado')).toBe('/login')
    expect(decidirRedirecionamento('/', 'logado')).toBe('/dashboard')
  })

  it('dashboard exige login', () => {
    expect(decidirRedirecionamento('/dashboard', 'deslogado')).toBe('/login')
    expect(decidirRedirecionamento('/dashboard/clientes', 'deslogado')).toBe('/login')
    expect(decidirRedirecionamento('/dashboard/negocios', 'logado')).toBeNull()
  })

  it('login logado volta ao dashboard; deslogado fica', () => {
    expect(decidirRedirecionamento('/login', 'logado')).toBe('/dashboard')
    expect(decidirRedirecionamento('/login', 'deslogado')).toBeNull()
  })

  it('sessão indeterminada nunca manda ao login', () => {
    expect(decidirRedirecionamento('/dashboard', 'indeterminado')).toBeNull()
    expect(decidirRedirecionamento('/dashboard/negocios', 'indeterminado')).toBeNull()
    expect(decidirRedirecionamento('/login', 'indeterminado')).toBeNull()
    expect(decidirRedirecionamento('/', 'indeterminado')).toBe('/dashboard')
  })

  it('Server Action passa sem redirecionar (a própria action manda ao login)', () => {
    expect(decidirRedirecionamento('/dashboard/clientes', 'deslogado', true)).toBeNull()
    expect(decidirRedirecionamento('/dashboard', 'deslogado', true)).toBeNull()
    expect(decidirRedirecionamento('/', 'deslogado', true)).toBeNull()
    expect(decidirRedirecionamento('/dashboard/clientes', 'deslogado', false)).toBe('/login')
  })
})

describe('ehAcaoServidor', () => {
  it('só POST com o cabeçalho next-action', () => {
    expect(ehAcaoServidor('POST', new Headers({ 'Next-Action': 'abc123' }))).toBe(true)
    expect(ehAcaoServidor('POST', new Headers())).toBe(false)
    expect(ehAcaoServidor('GET', new Headers({ 'next-action': 'abc123' }))).toBe(false)
  })
})
