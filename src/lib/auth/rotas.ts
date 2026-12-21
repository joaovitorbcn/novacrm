export function decidirRedirecionamento(
  caminho: string,
  logado: boolean,
): string | null {
  if (caminho === '/') return logado ? '/dashboard' : '/login'
  if (caminho === '/login') return logado ? '/dashboard' : null
  if (caminho === '/dashboard' || caminho.startsWith('/dashboard/')) {
    return logado ? null : '/login'
  }
  return null
}
