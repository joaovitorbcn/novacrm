import { Suspense } from 'react'
import { MenuMovel, Sidebar, TituloPagina } from '@/components/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { criarClienteServidor } from '@/lib/supabase/server'

async function EmailUsuario() {
  const supabase = await criarClienteServidor()
  const { data } = await supabase.auth.getUser()
  return <span className="truncate text-sm text-muted-foreground">{data.user?.email}</span>
}

export default function LayoutDashboard({ children }: LayoutProps<'/dashboard'>) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col md:pl-60">
        <header className="flex h-14 items-center gap-2 border-b border-border px-4">
          <MenuMovel />
          <TituloPagina />
          <div className="ml-auto min-w-0">
            <Suspense fallback={<Skeleton className="h-4 w-40" />}>
              <EmailUsuario />
            </Suspense>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
