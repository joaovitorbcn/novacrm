'use client'

import { Bar, BarChart, Cell, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { formatarMoeda } from '@/lib/formato'

const config = { valor: { label: 'Receita', color: 'var(--chart-1)' } } satisfies ChartConfig

export function GraficoReceita({ dados }: { dados: { chave: string; rotulo: string; valor: number }[] }) {
  const atual = dados.at(-1)?.chave
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={dados} margin={{ left: 4, right: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="rotulo" tickLine={false} axisLine={false} interval={0} fontSize={11} />
        <YAxis
          width={48}
          tickLine={false}
          axisLine={false}
          fontSize={11}
          tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideIndicator
              formatter={(valor) => <span className="font-medium tabular-nums">{formatarMoeda(Number(valor))}</span>}
            />
          }
        />
        <Bar dataKey="valor" radius={4}>
          {dados.map((d) => (
            <Cell key={d.chave} fill={d.chave === atual ? 'var(--chart-1)' : 'var(--chart-2)'} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
