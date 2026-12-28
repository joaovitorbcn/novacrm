'use client'

import { unstable_rethrow } from 'next/navigation'
import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { toast } from 'sonner'
import { atualizarNegocio, criarNegocio, excluirNegocio } from '@/app/dashboard/negocios/actions'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ETAPAS, ROTULO_ETAPA, type Etapa, type Negocio } from '@/lib/tipos'

export type ClienteOpcao = { id: string; nome: string }

/** Identifica o diálogo aberto: id do negócio em edição, ou `'novo'`. */
export function chaveDialogoNegocio(negocio?: Pick<Negocio, 'id'>): string {
  return negocio?.id ?? 'novo'
}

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

function SeletorCliente({
  clientes,
  valor,
  aoMudar,
}: {
  clientes: ClienteOpcao[]
  valor: string
  aoMudar: (id: string) => void
}) {
  const [aberto, setAberto] = useState(false)
  const escolhido = clientes.find((c) => c.id === valor)

  return (
    <Popover open={aberto} onOpenChange={setAberto} modal>
      <PopoverTrigger asChild>
        <Button
          id="cliente_id"
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={aberto}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">{escolhido ? escolhido.nome : 'Selecione um cliente'}</span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar cliente…" />
          <CommandList>
            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
            <CommandGroup>
              {clientes.map((c) => (
                <CommandItem
                  key={c.id}
                  value={`${c.nome} ${c.id}`}
                  onSelect={() => {
                    aoMudar(c.id)
                    setAberto(false)
                  }}
                >
                  {c.nome}
                  {c.id === valor && <Check className="ml-auto" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Diálogo controlado: o pai monta o componente (com `key`) para abrir e desmonta no `aoFechar`.
 * `aoFechar` recebe a chave do diálogo (id do negócio, ou `'novo'`) para o pai fechar só este.
 */
export function FormNegocio({
  negocio,
  clientes,
  aoFechar,
}: {
  negocio?: Negocio
  clientes: ClienteOpcao[]
  aoFechar: (chave: string) => void
}) {
  const [erros, setErros] = useState<Record<string, string>>({})
  const [clienteId, setClienteId] = useState(negocio?.cliente_id ?? '')
  const [etapa, setEtapa] = useState<Etapa>(negocio?.etapa ?? 'lead')
  const [pendente, iniciar] = useTransition()
  const [confirmando, setConfirmando] = useState(false)
  const chave = chaveDialogoNegocio(negocio)

  // Enquanto salva/exclui, o diálogo não pode ser dispensado (Esc, fora, X): ao terminar,
  // a ação fecha este diálogo, e não outro aberto nesse meio-tempo.
  function aoMudarAberto(aberto: boolean) {
    if (!aberto && !pendente) aoFechar(chave)
  }

  function aoMudarConfirmacao(aberto: boolean) {
    if (aberto || !pendente) setConfirmando(aberto)
  }

  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    enviar(new FormData(e.currentTarget))
  }

  function enviar(form: FormData) {
    iniciar(async () => {
      try {
        const r = negocio ? await atualizarNegocio(negocio.id, form) : await criarNegocio(form)
        if (r.ok) {
          toast.success('Negócio salvo.')
          aoFechar(chave)
        } else {
          setErros(r.campos ?? {})
          toast.error(r.erro)
        }
      } catch (erro) {
        unstable_rethrow(erro) // redirect da action (ex.: sessão expirou → /login) segue para o Next
        toast.error('Não foi possível salvar o negócio. Tente novamente.')
      }
    })
  }

  function excluir() {
    if (!negocio) return
    iniciar(async () => {
      try {
        const r = await excluirNegocio(negocio.id)
        if (r.ok) {
          toast.success('Negócio excluído.')
          aoFechar(chave)
        } else {
          toast.error(r.erro)
          setConfirmando(false)
        }
      } catch (erro) {
        unstable_rethrow(erro) // redirect da action (ex.: sessão expirou → /login) segue para o Next
        toast.error('Não foi possível excluir o negócio. Tente novamente.')
        setConfirmando(false)
      }
    })
  }

  return (
    <Dialog open onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{negocio ? 'Editar negócio' : 'Novo negócio'}</DialogTitle>
          <DialogDescription>Informe os dados do negócio.</DialogDescription>
        </DialogHeader>
        <form onSubmit={aoEnviar} className="flex flex-col gap-3" noValidate>
          <Campo id="titulo" rotulo="Título" erro={erros.titulo}>
            <Input id="titulo" name="titulo" defaultValue={negocio?.titulo ?? ''} aria-invalid={!!erros.titulo} />
          </Campo>
          <Campo id="valor" rotulo="Valor (R$)" erro={erros.valor}>
            <Input
              id="valor"
              name="valor"
              inputMode="decimal"
              placeholder="15.500,00"
              defaultValue={negocio ? String(negocio.valor).replace('.', ',') : ''}
              aria-invalid={!!erros.valor}
            />
          </Campo>
          <Campo id="cliente_id" rotulo="Cliente" erro={erros.cliente_id}>
            <input type="hidden" name="cliente_id" value={clienteId} />
            <SeletorCliente clientes={clientes} valor={clienteId} aoMudar={setClienteId} />
          </Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo id="etapa" rotulo="Etapa" erro={erros.etapa}>
              <input type="hidden" name="etapa" value={etapa} />
              <Select value={etapa} onValueChange={(v) => setEtapa(v as Etapa)}>
                <SelectTrigger id="etapa" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ETAPAS.map((e) => (
                    <SelectItem key={e} value={e}>
                      {ROTULO_ETAPA[e]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
            <Campo id="previsao_fechamento" rotulo="Previsão de fechamento" erro={erros.previsao_fechamento}>
              <Input
                id="previsao_fechamento"
                name="previsao_fechamento"
                type="date"
                defaultValue={negocio?.previsao_fechamento ?? ''}
              />
            </Campo>
          </div>
          <DialogFooter className="sm:justify-between">
            {negocio ? (
              <AlertDialog open={confirmando} onOpenChange={aoMudarConfirmacao}>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="outline" disabled={pendente}>
                    Excluir
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir {negocio.titulo}?</AlertDialogTitle>
                    <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={pendente}>Cancelar</AlertDialogCancel>
                    <Button variant="destructive" onClick={excluir} disabled={pendente}>
                      {pendente ? 'Excluindo…' : 'Excluir'}
                    </Button>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pendente}>
              {pendente ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
