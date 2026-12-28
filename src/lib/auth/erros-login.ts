export const ERRO_CREDENCIAIS = 'E-mail ou senha incorretos.'
export const ERRO_LIMITE = 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
export const ERRO_GENERICO = 'Não foi possível entrar. Tente novamente.'

/** Mensagem para o erro do login (AuthError do supabase, exceção ou falha de rede). */
export function mensagemErroLogin(erro: unknown): string {
  const { code, status } = (typeof erro === 'object' && erro !== null ? erro : {}) as {
    code?: unknown
    status?: unknown
  }
  if (code === 'invalid_credentials') return ERRO_CREDENCIAIS
  if (code === 'over_request_rate_limit' || status === 429) return ERRO_LIMITE
  return ERRO_GENERICO
}
