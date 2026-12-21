'use client'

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

  function confirmar() {
    iniciar(async () => {
      const r = await excluirCliente(id)
      if (r.ok) {
        toast.success('Cliente excluído.')
        setAberto(false)
      } else {
        toast.error(r.erro)
      }
    })
  }

  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {nome}?</AlertDialogTitle>
          <AlertDialogDescription>
            Os {negocios} negócios ligados a este cliente também serão excluídos.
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
