'use client'

import { useId, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { FormNegocio, type ClienteOpcao } from '@/components/form-negocio'
import { Button } from '@/components/ui/button'
import { formatarData, formatarMoeda } from '@/lib/formato'
import { aplicarMovimentosPendentes, moverCartao, resumoColuna, restaurarCartao } from '@/lib/quadro'
import { ETAPAS, ROTULO_ETAPA, type Etapa, type NegocioComCliente } from '@/lib/tipos'
import { moverNegocio } from './actions'

type DadosQuadro = Record<Etapa, NegocioComCliente[]>

const BORDA_COLUNA: Partial<Record<Etapa, string>> = {
  ganho: 'border-t-2 border-t-emerald-500',
  perdido: 'border-t-2 border-t-red-500',
}

function CartaoNegocio({ negocio, arrastando }: { negocio: NegocioComCliente; arrastando?: boolean }) {
  return (
    <div
      className={`rounded-lg border border-border bg-background p-3 text-left shadow-sm ${
        arrastando ? 'cursor-grabbing ring-2 ring-primary' : 'cursor-grab'
      }`}
    >
      <p className="text-sm font-medium">{negocio.titulo}</p>
      <p className="mt-1 text-sm font-semibold text-cyan-500">{formatarMoeda(negocio.valor)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{negocio.clientes?.nome ?? '—'}</p>
      {negocio.previsao_fechamento && (
        <p className="text-xs text-muted-foreground">Previsão {formatarData(negocio.previsao_fechamento)}</p>
      )}
    </div>
  )
}

function CartaoArrastavel({ negocio, aoAbrir }: { negocio: NegocioComCliente; aoAbrir: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: negocio.id })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={aoAbrir}
      className={`touch-manipulation ${isDragging ? 'opacity-40' : ''}`}
    >
      <CartaoNegocio negocio={negocio} />
    </div>
  )
}

function Coluna({
  etapa,
  lista,
  aoAbrir,
}: {
  etapa: Etapa
  lista: NegocioComCliente[]
  aoAbrir: (n: NegocioComCliente) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa })
  const { quantidade, total } = resumoColuna(lista)
  return (
    <section
      ref={setNodeRef}
      aria-label={ROTULO_ETAPA[etapa]}
      className={`flex w-72 shrink-0 flex-col gap-2 rounded-xl border border-border bg-card p-3 ${
        BORDA_COLUNA[etapa] ?? ''
      } ${isOver ? 'ring-2 ring-primary' : ''}`}
    >
      <header className="text-sm font-semibold">
        {ROTULO_ETAPA[etapa]} · {quantidade} · {formatarMoeda(total)}
      </header>
      <div className="flex min-h-24 flex-col gap-2">
        {lista.map((n) => (
          <CartaoArrastavel key={n.id} negocio={n} aoAbrir={() => aoAbrir(n)} />
        ))}
      </div>
    </section>
  )
}

export function Quadro({ quadro: quadroServidor, clientes }: { quadro: DadosQuadro; clientes: ClienteOpcao[] }) {
  const idDnd = useId()
  const [quadro, setQuadro] = useState(quadroServidor)
  const [propsAnteriores, setPropsAnteriores] = useState(quadroServidor)
  // Movimentos ainda esperando a Server Action: id → cartão original e etapa de destino.
  const [pendentes, setPendentes] = useState<Record<string, { original: NegocioComCliente; destino: Etapa }>>({})
  const [ativo, setAtivo] = useState<NegocioComCliente | null>(null)
  const [dialogo, setDialogo] = useState<{ negocio?: NegocioComCliente } | null>(null)
  const arrastou = useRef(false)

  // Ressincroniza com o servidor (após revalidatePath) sem useEffect,
  // reaplicando os movimentos que ainda estão em voo.
  if (propsAnteriores !== quadroServidor) {
    setPropsAnteriores(quadroServidor)
    const destinos = Object.fromEntries(Object.entries(pendentes).map(([id, p]) => [id, p.destino]))
    setQuadro(aplicarMovimentosPendentes(quadroServidor, destinos, new Date()))
  }

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  function localizar(id: string): NegocioComCliente | null {
    for (const e of ETAPAS) {
      const n = quadro[e].find((x) => x.id === id)
      if (n) return n
    }
    return null
  }

  function aoComecar(e: DragStartEvent) {
    arrastou.current = true
    setAtivo(localizar(String(e.active.id)))
  }

  async function aoSoltar(e: DragEndEvent) {
    setAtivo(null)
    // O clique que sucede o arraste não deve abrir a edição.
    setTimeout(() => {
      arrastou.current = false
    }, 0)

    if (!e.over) return
    const id = String(e.active.id)
    const destino = String(e.over.id) as Etapa
    const negocio = localizar(id)
    if (!negocio || !ETAPAS.includes(destino) || negocio.etapa === destino) return

    setPendentes((p) => ({ ...p, [id]: { original: negocio, destino } }))
    setQuadro((q) => moverCartao(q, id, destino, new Date()))

    let falhou = false
    try {
      const r = await moverNegocio(id, destino)
      falhou = !r.ok
    } catch {
      falhou = true
    }
    setPendentes((p) => {
      const resto = { ...p }
      delete resto[id]
      return resto
    })
    if (falhou) {
      setQuadro((q) => restaurarCartao(q, negocio))
      toast.error('Não foi possível mover o negócio.')
    }
  }

  function abrir(n: NegocioComCliente) {
    if (arrastou.current) return
    setDialogo({ negocio: n })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setDialogo({})}>
          <Plus /> Novo negócio
        </Button>
      </div>

      <DndContext
        id={idDnd}
        sensors={sensores}
        onDragStart={aoComecar}
        onDragEnd={aoSoltar}
        onDragCancel={() => setAtivo(null)}
      >
        <div className="flex items-start gap-3 overflow-x-auto pb-2">
          {ETAPAS.map((etapa) => (
            <Coluna key={etapa} etapa={etapa} lista={quadro[etapa]} aoAbrir={abrir} />
          ))}
        </div>
        <DragOverlay>{ativo ? <CartaoNegocio negocio={ativo} arrastando /> : null}</DragOverlay>
      </DndContext>

      {dialogo && (
        <FormNegocio
          key={dialogo.negocio?.id ?? 'novo'}
          negocio={dialogo.negocio}
          clientes={clientes}
          aoFechar={() => setDialogo(null)}
        />
      )}
    </div>
  )
}
