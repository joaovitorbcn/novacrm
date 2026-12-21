import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { filtroQuadroServidor, montarQuadro } from '@/lib/quadro'
import { buscarTodos } from '@/lib/supabase/buscar-todos'
import { criarClienteServidor } from '@/lib/supabase/server'
import type { NegocioComCliente } from '@/lib/tipos'
import { Quadro } from './quadro'

async function CarregarQuadro() {
  const supabase = await criarClienteServidor()
  const agora = new Date()
  // Paginado: uma consulta única seria cortada em max_rows (1000) linhas.
  const [negociosRes, clientesRes] = await Promise.all([
    buscarTodos<NegocioComCliente>((de, ate) =>
      supabase
        .from('negocios')
        .select('*, clientes(nome)')
        .or(filtroQuadroServidor(agora))
        .order('id')
        .range(de, ate),
    ),
    buscarTodos<{ id: string; nome: string }>((de, ate) =>
      supabase.from('clientes').select('id, nome').order('nome').order('id').range(de, ate),
    ),
  ])
  if (negociosRes.error || clientesRes.error) {
    return <p className="text-sm text-destructive">Não foi possível carregar os negócios. Tente novamente.</p>
  }

  return <Quadro quadro={montarQuadro(negociosRes.data, agora)} clientes={clientesRes.data} />
}

export default function PaginaNegocios() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <CarregarQuadro />
    </Suspense>
  )
}
