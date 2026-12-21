'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { entrar } from './actions'

export function FormularioLogin() {
  const [estado, acao, pendente] = useActionState(entrar, {})

  return (
    <form action={acao} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="senha">Senha</Label>
        <Input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <Button type="submit" disabled={pendente}>
        {pendente ? 'Entrando…' : 'Entrar'}
      </Button>
      {estado.erro && (
        <p role="alert" className="text-sm text-red-500">
          {estado.erro}
        </p>
      )}
    </form>
  )
}
