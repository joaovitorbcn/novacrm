import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { montarQuadro } from '@/lib/quadro'
import { criarClienteServidor } from '@/lib/supabase/server'
import type { NegocioComCliente } from '@/lib/tipos'
import { Quadro } from './quadro'

async function CarregarQuadro() {
  const supabase = await criarClienteServidor()
  const [negociosRes, clientesRes] = await Promise.all([
    supabase.from('negocios').select('*, clientes(nome)'),
    supabase.from('clientes').select('id, nome').order('nome'),
  ])
  if (negociosRes.error || clientesRes.error) {
    return <p className="text-sm text-destructive">Não foi possível carregar os negócios. Tente novamente.</p>
  }

  const negocios = (negociosRes.data ?? []) as NegocioComCliente[]
  const clientes = (clientesRes.data ?? []) as { id: string; nome: string }[]
  return <Quadro quadro={montarQuadro(negocios, new Date())} clientes={clientes} />
}

export default function PaginaNegocios() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <CarregarQuadro />
    </Suspense>
  )
}
