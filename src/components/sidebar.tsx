'use client'

import { Handshake, LayoutDashboard, LogOut, Menu, Users } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { cn } from 'cn'
import { BotaoTema } from '@/components/tema'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { sair } from '@/app/dashboard/actions'

const ITENS = [
  { href: '/dashboard', rotulo: 'Visão geral', icone: LayoutDashboard },
  { href: '/dashboard/clientes', rotulo: 'Clientes', icone: Users },
  { href: '/dashboard/negocios', rotulo: 'Negócios', icone: Handshake },
]

function ativo(pathname: string, href: string) {
  return href === '/dashboard' ? pathname === href : pathname.startsWith(href)
}

function Navegacao({ aoNavegar }: { aoNavegar?: () => void }) {
  const pathname = usePathname()
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 text-lg font-semibold">
        <span className="text-primary">◆</span> NovaCRM
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {ITENS.map(({ href, rotulo, icone: Icone }) => {
          const selecionado = ativo(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              onClick={aoNavegar}
              aria-current={selecionado ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                selecionado
                  ? 'bg-sidebar-accent text-sidebar-primary'
                  : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
              )}
            >
              <Icone className="size-4" />
              {rotulo}
            </Link>
          )
        })}
      </nav>
      <div className="flex items-center justify-between gap-2">
        <form action={sair}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut /> Sair
          </Button>
        </form>
        <BotaoTema />
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
      <Navegacao />
    </aside>
  )
}

export function MenuMovel() {
  const [aberto, setAberto] = useState(false)
  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" showCloseButton={false} className="w-60 bg-sidebar p-0 text-sidebar-foreground">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Navegação do NovaCRM</SheetDescription>
        <Navegacao aoNavegar={() => setAberto(false)} />
      </SheetContent>
    </Sheet>
  )
}

const TITULOS: [string, string][] = [
  ['/dashboard/clientes', 'Clientes'],
  ['/dashboard/negocios', 'Negócios'],
  ['/dashboard', 'Visão geral'],
]

export function TituloPagina() {
  const pathname = usePathname()
  const titulo = TITULOS.find(([prefixo]) => pathname.startsWith(prefixo))?.[1] ?? 'NovaCRM'
  return <h1 className="text-lg font-semibold">{titulo}</h1>
}
