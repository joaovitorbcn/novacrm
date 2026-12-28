import { describe, it, expect } from 'vitest'
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js'
import { ERRO_CREDENCIAIS, ERRO_GENERICO, ERRO_LIMITE, mensagemErroLogin } from './erros-login'

describe('mensagemErroLogin', () => {
  it('credenciais inválidas', () => {
    expect(mensagemErroLogin(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'))).toBe(
      ERRO_CREDENCIAIS,
    )
    expect(ERRO_CREDENCIAIS).toBe('E-mail ou senha incorretos.')
  })
  it('limite de tentativas, pelo código ou pelo HTTP 429', () => {
    expect(mensagemErroLogin(new AuthApiError('Request rate limit reached', 429, 'over_request_rate_limit'))).toBe(
      ERRO_LIMITE,
    )
    expect(mensagemErroLogin(new AuthApiError('Too many requests', 429, undefined))).toBe(ERRO_LIMITE)
    expect(mensagemErroLogin({ code: 'over_request_rate_limit' })).toBe(ERRO_LIMITE)
    expect(ERRO_LIMITE).toBe('Muitas tentativas. Aguarde alguns minutos e tente novamente.')
  })
  it('qualquer outra coisa é genérica (rede, exceção, código desconhecido)', () => {
    expect(mensagemErroLogin(new AuthRetryableFetchError('Failed to fetch', 0))).toBe(ERRO_GENERICO)
    expect(mensagemErroLogin(new TypeError('Failed to fetch'))).toBe(ERRO_GENERICO)
    expect(mensagemErroLogin(new AuthApiError('x', 400, 'email_not_confirmed'))).toBe(ERRO_GENERICO)
    expect(mensagemErroLogin(new AuthApiError('x', 500, 'unexpected_failure'))).toBe(ERRO_GENERICO)
    expect(mensagemErroLogin(null)).toBe(ERRO_GENERICO)
    expect(mensagemErroLogin('erro')).toBe(ERRO_GENERICO)
    expect(ERRO_GENERICO).toBe('Não foi possível entrar. Tente novamente.')
  })
})
