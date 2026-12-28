import { z } from 'zod'
import { ETAPAS, STATUS_CLIENTE } from './tipos'

const MILHAR = /^\d{1,3}(\.\d{3})+$/

/** Normaliza texto digitado (formato brasileiro ou simples) para string numérica com ponto decimal; inválido → null. */
export function normalizarValorBRL(texto: string): string | null {
  const t = texto.replace(/R\$/gi, '').replace(/\s/g, '')
  if (!t || !/^[\d.,]+$/.test(t)) return null

  let normalizado: string
  if (t.includes(',')) {
    const partes = t.split(',')
    if (partes.length !== 2) return null
    const [inteira, decimal] = partes
    if (!/^\d+$/.test(decimal)) return null
    if (!(/^\d+$/.test(inteira) || MILHAR.test(inteira))) return null
    normalizado = `${inteira.replace(/\./g, '')}.${decimal}`
  } else if (MILHAR.test(t)) {
    normalizado = t.replace(/\./g, '')
  } else if (/^\d+(\.\d+)?$/.test(t)) {
    normalizado = t
  } else {
    return null
  }

  return normalizado
}

/** Converte texto digitado (formato brasileiro ou simples) em número ≥ 0; inválido → null. */
export function parseValorBRL(texto: string): number | null {
  const normalizado = normalizarValorBRL(texto)
  if (normalizado === null) return null
  const n = Number(normalizado)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/**
 * Filtro `.or(...)` do PostgREST que procura o termo, literalmente e sem diferenciar
 * maiúsculas, em `nome` ou `empresa`; termo vazio → null.
 *
 * Usa `imatch` (regex `~*`) e não `ilike`: no `ilike` o PostgREST troca todo `*` por `%`,
 * então um `*` digitado nunca casaria literalmente. Na regex, todo caractere que não é
 * letra, dígito, marca ou espaço recebe `\` (em ARE, `\` + não alfanumérico = o próprio
 * caractere), o que neutraliza `.`, `*`, `%`, `(`, `\` etc.; `%` e `_` já não são curingas
 * em regex. O valor vai entre aspas duplas, com `\` e `"` escapados, para vírgulas,
 * parênteses e `:` não quebrarem o filtro.
 */
export function filtroBuscaClientes(termo: string): string | null {
  const t = termo.trim()
  if (!t) return null
  const regex = t.replace(/[^\p{L}\p{N}\p{M}\s]/gu, '\\$&')
  const valor = `"${regex.replace(/[\\"]/g, '\\$&')}"`
  return `nome.imatch.${valor},empresa.imatch.${valor}`
}

/** Confirma que `AAAA-MM-DD` é um dia real do calendário. */
function dataReal(v: string): boolean {
  const [a, m, d] = v.split('-').map(Number)
  const dt = new Date(Date.UTC(a, m - 1, d))
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

const textoOpcional = z
  .string()
  .nullish()
  .transform((v) => {
    const t = (v ?? '').trim()
    return t === '' ? null : t
  })

export const clienteSchema = z.object({
  nome: z.string({ error: 'Informe o nome.' }).trim().min(1, 'Informe o nome.'),
  empresa: textoOpcional,
  email: z
    .string()
    .nullish()
    .transform((v) => (v ?? '').trim())
    .pipe(z.union([z.literal(''), z.email('E-mail inválido.')]))
    .transform((v) => (v === '' ? null : v)),
  telefone: textoOpcional,
  cidade: textoOpcional,
  uf: z
    .string()
    .nullish()
    .transform((v) => (v ?? '').trim().toUpperCase())
    .pipe(z.union([z.literal(''), z.string().regex(/^[A-Z]{2}$/, 'UF inválida.')]))
    .transform((v) => (v === '' ? null : v)),
  status: z.enum(STATUS_CLIENTE, { error: 'Selecione o status.' }),
})

export const negocioSchema = z.object({
  titulo: z.string({ error: 'Informe o título.' }).trim().min(1, 'Informe o título.'),
  valor: z
    .string({ error: 'Informe um valor válido.' })
    .transform((v, ctx) => {
      const n = parseValorBRL(v)
      if (n === null) {
        ctx.addIssue({ code: 'custom', message: 'Informe um valor válido.' })
        return z.NEVER
      }
      if (n >= 1e10) {
        ctx.addIssue({ code: 'custom', message: 'Valor muito alto.' })
        return z.NEVER
      }
      if (!/^\d+(\.\d{1,2})?$/.test(normalizarValorBRL(v) ?? '')) {
        ctx.addIssue({ code: 'custom', message: 'Use no máximo 2 casas decimais.' })
        return z.NEVER
      }
      return n
    }),
  cliente_id: z.uuid({ error: 'Selecione um cliente.' }),
  etapa: z.enum(ETAPAS, { error: 'Selecione a etapa.' }),
  previsao_fechamento: z
    .string()
    .nullish()
    .transform((v) => (v ?? '').trim())
    .pipe(z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.').refine(dataReal, 'Data inválida.')]))
    .transform((v) => (v === '' ? null : v)),
})

/** Primeira mensagem de cada campo, para exibir ao lado do input. */
export function errosDeCampo(e: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {}
  for (const issue of e.issues) {
    const chave = String(issue.path[0] ?? '')
    if (chave && !(chave in campos)) campos[chave] = issue.message
  }
  return campos
}
