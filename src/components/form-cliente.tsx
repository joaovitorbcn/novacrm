'use client'

import { unstable_rethrow } from 'next/navigation'
import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { atualizarCliente, criarCliente } from '@/app/dashboard/clientes/actions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ROTULO_STATUS, STATUS_CLIENTE, type Cliente, type StatusCliente } from '@/lib/tipos'

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]
const SEM_UF = '__nenhuma__'

function Campo({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  )
}

export function FormCliente({ cliente, children }: { cliente?: Cliente; children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [uf, setUf] = useState(cliente?.uf ?? SEM_UF)
  const [status, setStatus] = useState<StatusCliente>(cliente?.status ?? 'ativo')
  const [pendente, iniciar] = useTransition()

  function aoMudar(valor: boolean) {
    // Enquanto salva, não fecha (Esc, fora, X): o fim da ação é que fecha este diálogo.
    if (!valor && pendente) return
    setAberto(valor)
    if (valor) {
      setErros({})
      setUf(cliente?.uf ?? SEM_UF)
      setStatus(cliente?.status ?? 'ativo')
    }
  }

  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    enviar(new FormData(e.currentTarget))
  }

  function enviar(form: FormData) {
    iniciar(async () => {
      try {
        const r = cliente ? await atualizarCliente(cliente.id, form) : await criarCliente(form)
        if (r.ok) {
          toast.success('Cliente salvo.')
          setAberto(false)
        } else {
          setErros(r.campos ?? {})
          toast.error(r.erro)
        }
      } catch (erro) {
        unstable_rethrow(erro) // redirect da action (ex.: sessão expirou → /login) segue para o Next
        toast.error('Não foi possível salvar o cliente. Tente novamente.')
      }
    })
  }

  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{cliente ? 'Editar cliente' : 'Novo cliente'}</DialogTitle>
          <DialogDescription>Informe os dados do cliente. Apenas o nome é obrigatório.</DialogDescription>
        </DialogHeader>
        <form onSubmit={aoEnviar} className="flex flex-col gap-3" noValidate>
          <Campo id="nome" rotulo="Nome" erro={erros.nome}>
            <Input id="nome" name="nome" defaultValue={cliente?.nome ?? ''} aria-invalid={!!erros.nome} />
          </Campo>
          <Campo id="empresa" rotulo="Empresa" erro={erros.empresa}>
            <Input id="empresa" name="empresa" defaultValue={cliente?.empresa ?? ''} />
          </Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id="email" rotulo="E-mail" erro={erros.email}>
              <Input id="email" name="email" type="email" defaultValue={cliente?.email ?? ''} aria-invalid={!!erros.email} />
            </Campo>
            <Campo id="telefone" rotulo="Telefone" erro={erros.telefone}>
              <Input id="telefone" name="telefone" defaultValue={cliente?.telefone ?? ''} />
            </Campo>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_6rem_1fr]">
            <Campo id="cidade" rotulo="Cidade" erro={erros.cidade}>
              <Input id="cidade" name="cidade" defaultValue={cliente?.cidade ?? ''} />
            </Campo>
            <Campo id="uf" rotulo="UF" erro={erros.uf}>
              <input type="hidden" name="uf" value={uf === SEM_UF ? '' : uf} />
              <Select value={uf} onValueChange={setUf}>
                <SelectTrigger id="uf" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM_UF}>—</SelectItem>
                  {UFS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
            <Campo id="status" rotulo="Status" erro={erros.status}>
              <input type="hidden" name="status" value={status} />
              <Select value={status} onValueChange={(v) => setStatus(v as StatusCliente)}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_CLIENTE.map((s) => (
                    <SelectItem key={s} value={s}>
                      {ROTULO_STATUS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pendente}>
              {pendente ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
