/**
 * Tamanho de cada página. Deve ser <= `max_rows` do PostgREST (1000 em
 * supabase/config.jsonc e no Supabase em nuvem): uma página menor que isto
 * é lida como a última.
 */
export const TAMANHO_PAGINA = 1000

type Resposta<T, E> = { data: T[] | null; error: E | null }

/**
 * Lê todas as linhas de uma consulta paginando com `.range(de, ate)`.
 * `pagina(de, ate)` deve montar a consulta com ordenação estável (ex.: `.order('id')`).
 * Para na primeira página com menos linhas que `tamanho`; o primeiro erro é devolvido.
 */
export async function buscarTodos<T, E extends object = { message: string }>(
  pagina: (de: number, ate: number) => PromiseLike<Resposta<T, E>>,
  tamanho: number = TAMANHO_PAGINA,
): Promise<{ data: T[]; error: null } | { data: null; error: E }> {
  const todos: T[] = []
  for (let de = 0; ; de += tamanho) {
    const { data, error } = await pagina(de, de + tamanho - 1)
    if (error) return { data: null, error }
    const linhas = data ?? []
    todos.push(...linhas)
    if (linhas.length < tamanho) return { data: todos, error: null }
  }
}
