import { ROTULO_ETAPA, type Etapa } from '@/lib/tipos'

export function Funil({ dados }: { dados: { etapa: Etapa; quantidade: number }[] }) {
  const maximo = Math.max(1, ...dados.map((d) => d.quantidade))
  return (
    <ul className="flex flex-col gap-3">
      {dados.map(({ etapa, quantidade }) => (
        <li key={etapa} className="flex items-center gap-3 text-sm">
          <span className="w-24 shrink-0 text-muted-foreground">{ROTULO_ETAPA[etapa]}</span>
          <div className="h-5 flex-1 rounded bg-muted">
            <div
              className={`h-full rounded ${etapa === 'ganho' ? 'bg-primary' : 'bg-primary/50'}`}
              style={{ width: `${(quantidade / maximo) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right tabular-nums">{quantidade}</span>
        </li>
      ))}
    </ul>
  )
}
