/** Número de página (≥ 1) a partir do texto da URL; inválido, infinito ou enorme → 1. */
export function normalizarPagina(texto: string): number {
  const n = Math.floor(Number(texto))
  return Number.isSafeInteger(n) && n >= 1 ? n : 1
}

/** Quantidade de páginas (mínimo 1, mesmo sem registros). */
export function totalDePaginas(total: number, porPagina: number): number {
  return Math.max(1, Math.ceil(total / porPagina))
}

/**
 * Página para onde voltar quando a pedida passou do fim (ex.: excluiu o último
 * registro da última página), ou null se a pedida é válida.
 */
export function paginaDeRecuo(pagina: number, total: number, porPagina: number): number | null {
  const ultima = totalDePaginas(total, porPagina)
  return pagina > ultima ? ultima : null
}
