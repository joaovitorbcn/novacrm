/**
 * Para onde o proxy redireciona a requisição, ou null para deixar passar.
 *
 * Server Actions (`acaoServidor`) sempre passam: um 307 do proxy seria seguido pelo
 * fetch da action, que falharia sem levar o usuário ao login. Cada action checa a
 * sessão (`exigirUsuario`) e chama `redirect('/login')`, que o cliente segue.
 */
export function decidirRedirecionamento(
  caminho: string,
  logado: boolean,
  acaoServidor = false,
): string | null {
  if (acaoServidor) return null
  if (caminho === '/') return logado ? '/dashboard' : '/login'
  if (caminho === '/login') return logado ? '/dashboard' : null
  if (caminho === '/dashboard' || caminho.startsWith('/dashboard/')) {
    return logado ? null : '/login'
  }
  return null
}

/** A requisição é a chamada de uma Server Action (POST com o cabeçalho `next-action`). */
export function ehAcaoServidor(metodo: string, cabecalhos: Headers): boolean {
  return metodo === 'POST' && cabecalhos.has('next-action')
}
