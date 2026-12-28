'use client'

import { unstable_rethrow } from 'next/navigation'
import { useId, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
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
import { chaveDialogoNegocio, FormNegocio, type ClienteOpcao } from '@/components/form-negocio'
import { Button } from '@/components/ui/button'
import { formatarData, formatarMoeda } from '@/lib/formato'
import {
  aplicarMovimentosPendentes,
  concluirMovimento,
  moverCartao,
  registrarMovimento,
  resumoColuna,
  restaurarCartao,
  type Pendente,
} from '@/lib/quadro'
import { ETAPAS, ROTULO_ETAPA, type Etapa, type NegocioComCliente } from '@/lib/tipos'
import { moverNegocio } from './actions'

type DadosQuadro = Record<Etapa, NegocioComCliente[]>
type Estado = { quadro: DadosQuadro; pendentes: Record<string, Pendente<NegocioComCliente>> }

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
      onKeyDown={(e) => {
        // Enter abre a edição; Espaço fica com o dnd-kit para pegar/soltar o cartão.
        if (e.key === 'Enter' && e.target === e.currentTarget && !isDragging) {
          e.preventDefault()
          aoAbrir()
          return
        }
        listeners?.onKeyDown?.(e)
      }}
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
  // Quadro e movimentos em voo andam juntos para que cada atualização seja atômica.
  const [estado, setEstado] = useState<Estado>({ quadro: quadroServidor, pendentes: {} })
  const [propsAnteriores, setPropsAnteriores] = useState(quadroServidor)
  const quadro = estado.quadro
  const [ativo, setAtivo] = useState<NegocioComCliente | null>(null)
  const [dialogo, setDialogo] = useState<{ negocio?: NegocioComCliente } | null>(null)
  const arrastou = useRef(false)

  // Ressincroniza com o servidor (após revalidatePath) sem useEffect,
  // reaplicando os movimentos que ainda estão em voo.
  if (propsAnteriores !== quadroServidor) {
    setPropsAnteriores(quadroServidor)
    const destinos = Object.fromEntries(Object.entries(estado.pendentes).map(([id, p]) => [id, p.destino]))
    setEstado({
      quadro: aplicarMovimentosPendentes(quadroServidor, destinos, new Date()),
      pendentes: estado.pendentes,
    })
  }

  const sensores = useSensors(
    // Mouse e toque separados: o PointerSensor também pega o toque (pointerdown vem antes
    // do touchstart) e ignoraria o atraso do TouchSensor; o navegador rolaria o quadro e
    // cancelaria o arraste. Toque: segurar 200 ms arrasta; deslizar antes disso rola.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Tab'] },
    }),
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

  function liberarClique() {
    // O clique que sucede o arraste não deve abrir a edição.
    setTimeout(() => {
      arrastou.current = false
    }, 0)
  }

  function aoCancelar() {
    setAtivo(null)
    liberarClique()
  }

  async function aoSoltar(e: DragEndEvent) {
    setAtivo(null)
    liberarClique()

    if (!e.over) return
    const id = String(e.active.id)
    const destino = String(e.over.id) as Etapa
    const negocio = localizar(id)
    if (!negocio || !ETAPAS.includes(destino) || negocio.etapa === destino) return

    setEstado((s) => ({
      quadro: moverCartao(s.quadro, id, destino, new Date()),
      pendentes: { ...s.pendentes, [id]: registrarMovimento(s.pendentes[id], negocio, destino) },
    }))

    let falhou = false
    try {
      const r = await moverNegocio(id, destino)
      falhou = !r.ok
    } catch (erro) {
      unstable_rethrow(erro) // redirect da action (ex.: sessão expirou → /login) segue para o Next
      falhou = true
    }
    // Só a última requisição do cartão decide o quadro final (ver concluirMovimento).
    setEstado((s) => {
      const atual = s.pendentes[id]
      if (!atual) return s
      const { pendente, restaurar } = concluirMovimento(atual, destino, !falhou)
      const pendentes = { ...s.pendentes }
      if (pendente) pendentes[id] = pendente
      else delete pendentes[id]
      let q = s.quadro
      if (restaurar) {
        q = restaurar === atual.original.etapa ? restaurarCartao(q, atual.original) : moverCartao(q, id, restaurar, new Date())
      }
      return { quadro: q, pendentes }
    })
    if (falhou) toast.error('Não foi possível mover o negócio.')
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
        onDragCancel={aoCancelar}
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
          key={chaveDialogoNegocio(dialogo.negocio)}
          negocio={dialogo.negocio}
          clientes={clientes}
          // Fecha só se o diálogo aberto ainda é o que pediu (uma ação atrasada não fecha outro).
          aoFechar={(chave) => setDialogo((d) => (d && chaveDialogoNegocio(d.negocio) === chave ? null : d))}
        />
      )}
    </div>
  )
}
