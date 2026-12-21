import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Card, CardContent } from '@/components/ui/card'

export function CartaoIndicador({
  titulo,
  valor,
  detalhe,
  destaque = false,
}: {
  titulo: string
  valor: ReactNode
  detalhe?: ReactNode
  destaque?: boolean
}) {
  return (
    <Card className={cn(destaque && 'ring-2 ring-primary/60')}>
      <CardContent className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{titulo}</p>
        <p className={cn('text-2xl font-semibold tabular-nums', destaque && 'text-primary')}>{valor}</p>
        {detalhe ? <p className="text-xs text-muted-foreground">{detalhe}</p> : null}
      </CardContent>
    </Card>
  )
}
