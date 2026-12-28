'use client'

import { unstable_rethrow } from 'next/navigation'
import { useState, useTransition, type ReactNode } from 'react'
import { toast } from 'sonner'
import { excluirCliente } from '@/app/dashboard/clientes/actions'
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

export function ExcluirCliente({
  id,
  nome,
  negocios,
  children,
}: {
  id: string
  nome: string
  negocios: number
  children: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  const [pendente, iniciar] = useTransition()

  // Enquanto exclui, não fecha (Esc): o fim da ação é que fecha este diálogo.
  function aoMudar(valor: boolean) {
    if (valor || !pendente) setAberto(valor)
  }

  function confirmar() {
    iniciar(async () => {
      try {
        const r = await excluirCliente(id)
        if (r.ok) {
          toast.success('Cliente excluído.')
          setAberto(false)
        } else {
          toast.error(r.erro)
        }
      } catch (erro) {
        unstable_rethrow(erro) // redirect da action (ex.: sessão expirou → /login) segue para o Next
        toast.error('Não foi possível excluir o cliente. Tente novamente.')
      }
    })
  }

  return (
    <AlertDialog open={aberto} onOpenChange={aoMudar}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {nome}?</AlertDialogTitle>
          <AlertDialogDescription>
            {negocios === 0
              ? 'Este cliente não tem negócios ligados.'
              : negocios === 1
                ? 'O negócio ligado a este cliente também será excluído.'
                : `Os ${negocios} negócios ligados a este cliente também serão excluídos.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendente}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" onClick={confirmar} disabled={pendente}>
            {pendente ? 'Excluindo…' : 'Excluir'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
