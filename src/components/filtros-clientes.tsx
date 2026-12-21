'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { reconciliarBusca, termoAEnviar } from '@/lib/busca-clientes'
import { ROTULO_STATUS, STATUS_CLIENTE } from '@/lib/tipos'

export function FiltrosClientes() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [busca, setBusca] = useState(params.get('q') ?? '')
  const status = params.get('status') ?? 'todos'
  const qUrl = params.get('q') ?? ''
  // Termos que este componente enviou à URL e ainda não chegaram (em ordem de envio).
  // Distingue um envio nosso que chega atrasado de uma navegação externa.
  const [enviados, setEnviados] = useState<string[]>([])
  const [qAnterior, setQAnterior] = useState(qUrl)
  const enviadosRef = useRef(enviados)
  useEffect(() => {
    enviadosRef.current = enviados
  }, [enviados])
  // Sempre os parâmetros mais recentes, mesmo dentro de timers/handlers antigos.
  const paramsRef = useRef(params.toString())
  useEffect(() => {
    const atual = new URLSearchParams(params.toString())
    // Se um envio nosso mais novo ainda está em voo, a URL que chegou é antiga: mantém o termo novo.
    const emVoo = enviadosRef.current
    if (emVoo.length > 0) {
      const ultimo = emVoo[emVoo.length - 1]
      if (ultimo) atual.set('q', ultimo)
      else atual.delete('q')
    }
    paramsRef.current = atual.toString()
  }, [params])

  // A URL mudou: adota o termo só se não foi este componente que o enviou.
  if (qUrl !== qAnterior) {
    setQAnterior(qUrl)
    const r = reconciliarBusca(qUrl, enviados)
    setEnviados(r.enviados)
    if (r.adotar) setBusca(qUrl)
  }

  function navegar(mudancas: Record<string, string>) {
    const novo = new URLSearchParams(paramsRef.current)
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v)
      else novo.delete(k)
    }
    novo.delete('pagina')
    const qs = novo.toString()
    paramsRef.current = qs
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  useEffect(() => {
    const t = setTimeout(() => {
      // Mesmo termo da URL (montagem, Voltar, termo adotado): não navega nem perde `pagina`.
      const termo = termoAEnviar(busca, paramsRef.current)
      if (termo === null) return
      setEnviados((e) => [...e, termo])
      navegar({ q: termo })
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca])

  return (
    <div className="flex flex-1 flex-wrap gap-2">
      <Input
        type="search"
        placeholder="Buscar por nome ou empresa"
        aria-label="Buscar clientes"
        className="max-w-xs"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <Select value={status} onValueChange={(v) => navegar({ status: v === 'todos' ? '' : v })}>
        <SelectTrigger className="w-40" aria-label="Filtrar por status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todos os status</SelectItem>
          {STATUS_CLIENTE.map((s) => (
            <SelectItem key={s} value={s}>
              {ROTULO_STATUS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
