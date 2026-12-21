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

  function navegar(mudancas: Record<string, string>) {
    const novo = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v)
      else novo.delete(k)
    }
    novo.delete('pagina')
    const qs = novo.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    const t = setTimeout(() => navegar({ q: busca.trim() }), 300)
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
