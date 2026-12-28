import { isAuthRetryableFetchError } from '@supabase/supabase-js'

/**
 * Situação da sessão vista pelo proxy:
 * - `logado`: `getClaims()` validou o token;
 * - `deslogado`: sem sessão, ou erro de autenticação definitivo (token inválido etc.);
 * - `indeterminado`: falha temporária ao validar/renovar (Supabase fora do ar, 5xx,
 *   rede). Só acontece quando há uma sessão nos cookies, então não é motivo para
 *   mandar ao login: a página tenta carregar e, se falhar, mostra "Tentar novamente".
 */
export type EstadoSessao = 'logado' | 'deslogado' | 'indeterminado'

export function estadoSessao(
  data: { claims?: unknown } | null | undefined,
  error: unknown,
): EstadoSessao {
  if (error && isAuthRetryableFetchError(error)) return 'indeterminado'
  return data?.claims ? 'logado' : 'deslogado'
}

/**
 * Para onde o proxy redireciona a requisição, ou null para deixar passar.
 *
 * Server Actions (`acaoServidor`) sempre passam: um 307 do proxy seria seguido pelo
 * fetch da action, que falharia sem levar o usuário ao login. Cada action checa a
 * sessão (`exigirUsuario`) e chama `redirect('/login')`, que o cliente segue.
 *
 * Sessão `indeterminado`: nunca manda ao login. Em `/dashboard*` deixa passar; em
 * `/login` só mostra a página (sem mandar ao painel, que pode estar inacessível);
 * em `/` vai ao painel, já que existe sessão nos cookies e o painel tem o
 * "Tentar novamente" (a página `/` sozinha mandaria ao login).
 */
export function decidirRedirecionamento(
  caminho: string,
  sessao: EstadoSessao,
  acaoServidor = false,
): string | null {
  if (acaoServidor) return null
  const logado = sessao === 'logado'
  const deslogado = sessao === 'deslogado'
  if (caminho === '/') return deslogado ? '/login' : '/dashboard'
  if (caminho === '/login') return logado ? '/dashboard' : null
  if (caminho === '/dashboard' || caminho.startsWith('/dashboard/')) {
    return deslogado ? '/login' : null
  }
  return null
}

/** A requisição é a chamada de uma Server Action (POST com o cabeçalho `next-action`). */
export function ehAcaoServidor(metodo: string, cabecalhos: Headers): boolean {
  return metodo === 'POST' && cabecalhos.has('next-action')
}
