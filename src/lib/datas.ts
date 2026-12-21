export const FUSO = 'America/Sao_Paulo'

const formatadorMes = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
})

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const DIA_MS = 24 * 60 * 60 * 1000

/** 'YYYY-MM' do instante no fuso de São Paulo. */
export function chaveMes(data: string | Date): string {
  const d = typeof data === 'string' ? new Date(data) : data
  const partes = formatadorMes.formatToParts(d)
  const ano = partes.find((p) => p.type === 'year')!.value
  const mes = partes.find((p) => p.type === 'month')!.value
  return `${ano}-${mes}`
}

/** As `n` últimas chaves de mês, da mais antiga à atual. */
export function ultimasChavesDeMes(agora: Date, n: number): string[] {
  const [ano, mes] = chaveMes(agora).split('-').map(Number)
  const base = ano * 12 + (mes - 1)
  const chaves: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const total = base - i
    const a = Math.floor(total / 12)
    const m = (total % 12) + 1
    chaves.push(`${a}-${String(m).padStart(2, '0')}`)
  }
  return chaves
}

/** '2026-12' → 'dez/26' */
export function rotuloMes(chave: string): string {
  const [ano, mes] = chave.split('-')
  return `${MESES[Number(mes) - 1]}/${ano.slice(2)}`
}

/** `data` está dentro dos últimos `dias` dias até `agora`. */
export function dentroDosUltimosDias(data: string | Date, dias: number, agora: Date): boolean {
  const d = typeof data === 'string' ? new Date(data) : data
  return agora.getTime() - d.getTime() <= dias * DIA_MS
}
