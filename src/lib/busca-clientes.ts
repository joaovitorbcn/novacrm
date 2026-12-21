/**
 * O `q` da URL mudou. Se é um termo que este componente enviou (talvez atrasado,
 * com o usuário já digitando outro), não mexe na caixa e descarta esse envio e os
 * anteriores a ele. Senão é navegação externa (menu, Voltar): adota a URL e zera a fila.
 */
export function reconciliarBusca(
  qUrl: string,
  enviados: readonly string[],
): { adotar: boolean; enviados: string[] } {
  const i = enviados.indexOf(qUrl)
  if (i === -1) return { adotar: true, enviados: [] }
  return { adotar: false, enviados: enviados.slice(i + 1) }
}

/** Termo a enviar após o debounce, ou null se a URL já tem esse termo (preserva `pagina`). */
export function termoAEnviar(busca: string, paramsAtuais: string): string | null {
  const termo = busca.trim()
  const atual = new URLSearchParams(paramsAtuais).get('q') ?? ''
  return termo === atual ? null : termo
}
