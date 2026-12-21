import { Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { criarClienteServidor } from '@/lib/supabase/server'
import { sair } from './actions'

async function Saudacao() {
  const supabase = await criarClienteServidor()
  const { data } = await supabase.auth.getUser()

  return (
    <div className="flex flex-col items-start gap-4">
      <p>Olá, {data.user?.email}</p>
      <form action={sair}>
        <Button type="submit" variant="outline">
          Sair
        </Button>
      </form>
    </div>
  )
}

export default function PaginaDashboard() {
  return (
    <main className="flex-1 p-8">
      <Suspense fallback={<p>Carregando…</p>}>
        <Saudacao />
      </Suspense>
    </main>
  )
}
