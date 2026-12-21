'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ROTULO_STATUS, STATUS_CLIENTE } from '@/lib/tipos'

export function FiltrosClientes() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [busca, setBusca] = useState(params.get('q') ?? '')
  const status = params.get('status') ?? 'todos'
  const primeira = useRef(true)
  const qUrl = params.get('q') ?? ''
  // Último termo que este componente enviou à URL (para distinguir de navegação externa).
  const [enviado, setEnviado] = useState(qUrl)
  const [qAnterior, setQAnterior] = useState(qUrl)
  // Sempre os parâmetros mais recentes, mesmo dentro de timers/handlers antigos.
  const paramsRef = useRef(params.toString())
  useEffect(() => {
    paramsRef.current = params.toString()
  }, [params])

  // Navegação externa (menu lateral, botão Voltar): adota o termo da URL.
  if (qUrl !== qAnterior) {
    setQAnterior(qUrl)
    if (qUrl !== enviado) setBusca(qUrl)
    setEnviado(qUrl)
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
    if (primeira.current) {
      primeira.current = false
      return
    }
    const t = setTimeout(() => {
      setEnviado(busca.trim())
      navegar({ q: busca.trim() })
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
