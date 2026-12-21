/** Número de página (≥ 1) a partir do texto da URL; inválido, infinito ou enorme → 1. */
export function normalizarPagina(texto: string): number {
  const n = Math.floor(Number(texto))
  return Number.isSafeInteger(n) && n >= 1 ? n : 1
}
