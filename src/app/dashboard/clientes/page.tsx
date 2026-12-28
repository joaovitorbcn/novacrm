import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ExcluirCliente } from '@/components/excluir-cliente'
import { FiltrosClientes } from '@/components/filtros-clientes'
import { FormCliente } from '@/components/form-cliente'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatarData } from '@/lib/formato'
import { normalizarPagina, paginaDeRecuo, totalDePaginas } from '@/lib/paginacao'
import { criarClienteServidor } from '@/lib/supabase/server'
import { ROTULO_STATUS, STATUS_CLIENTE, type Cliente, type StatusCliente } from '@/lib/tipos'
import { filtroBuscaClientes } from '@/lib/validacao'

const POR_PAGINA = 20

const COR_STATUS: Record<StatusCliente, string> = {
  ativo: 'bg-emerald-500/15 text-emerald-500',
  prospecto: 'bg-amber-500/15 text-amber-500',
  inativo: 'bg-muted text-muted-foreground',
}

type ClienteComContagem = Cliente & { negocios: { count: number }[] }
type Params = { [chave: string]: string | string[] | undefined }

function um(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? ''
}

function hrefPagina(q: string, status: string, pagina: number) {
  const p = new URLSearchParams()
  if (q) p.set('q', q)
  if (status) p.set('status', status)
  if (pagina > 1) p.set('pagina', String(pagina))
  const qs = p.toString()
  return qs ? `/dashboard/clientes?${qs}` : '/dashboard/clientes'
}

async function ListaClientes({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams
  // Termo como digitado: vai assim nos links de paginação; o filtro escapa o que precisa.
  const q = um(sp.q)
  const filtro = filtroBuscaClientes(q)
  const statusBruto = um(sp.status)
  const status = (STATUS_CLIENTE as string[]).includes(statusBruto) ? statusBruto : ''
  const pagina = normalizarPagina(um(sp.pagina))
  const de = (pagina - 1) * POR_PAGINA

  const supabase = await criarClienteServidor()
  let consulta = supabase.from('clientes').select('*, negocios(count)', { count: 'exact' })
  if (filtro) consulta = consulta.or(filtro)
  if (status) consulta = consulta.eq('status', status)
  const { data, count, error } = await consulta
    .order('nome')
    .order('id')
    .range(de, de + POR_PAGINA - 1)

  if (error?.code === 'PGRST103') {
    // Página além do fim (ex.: excluiu o último da última página): volta à última válida.
    let contagem = supabase.from('clientes').select('id', { count: 'exact', head: true })
    if (filtro) contagem = contagem.or(filtro)
    if (status) contagem = contagem.eq('status', status)
    const { count: n } = await contagem
    redirect(hrefPagina(q, status, totalDePaginas(n ?? 0, POR_PAGINA)))
  }
  if (error) {
    return <p className="text-sm text-destructive">Não foi possível carregar os clientes. Tente novamente.</p>
  }

  const clientes = (data ?? []) as ClienteComContagem[]
  const total = count ?? 0
  const totalPaginas = totalDePaginas(total, POR_PAGINA)
  // Offset igual ao total (ex.: excluiu o único cliente da última página): o PostgREST
  // responde 206 com [] e sem erro, não PGRST103. Também volta à última página válida.
  const recuo = clientes.length === 0 ? paginaDeRecuo(pagina, total, POR_PAGINA) : null
  if (recuo !== null) redirect(hrefPagina(q, status, recuo))

  return (
    <>
      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Cidade/UF</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Cliente desde</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clientes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  {filtro || status ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}
                </TableCell>
              </TableRow>
            ) : (
              clientes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.nome}</TableCell>
                  <TableCell>{c.empresa ?? '—'}</TableCell>
                  <TableCell>{[c.cidade, c.uf].filter(Boolean).join('/') || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={COR_STATUS[c.status]}>
                      {ROTULO_STATUS[c.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatarData(c.criado_em)}</TableCell>
                  <TableCell className="text-right">
                    <FormCliente cliente={c}>
                      <Button variant="ghost" size="icon" aria-label={`Editar ${c.nome}`}>
                        <Pencil />
                      </Button>
                    </FormCliente>
                    <ExcluirCliente id={c.id} nome={c.nome} negocios={c.negocios?.[0]?.count ?? 0}>
                      <Button variant="ghost" size="icon" aria-label={`Excluir ${c.nome}`}>
                        <Trash2 />
                      </Button>
                    </ExcluirCliente>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total} {total === 1 ? 'cliente' : 'clientes'} · página {Math.min(pagina, totalPaginas)} de {totalPaginas}
        </span>
        <div className="flex gap-2">
          {pagina > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={hrefPagina(q, status, pagina - 1)}>Anterior</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Anterior
            </Button>
          )}
          {pagina < totalPaginas ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={hrefPagina(q, status, pagina + 1)}>Próxima</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Próxima
            </Button>
          )}
        </div>
      </div>
    </>
  )
}

export default function PaginaClientes({ searchParams }: PageProps<'/dashboard/clientes'>) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Suspense fallback={<Skeleton className="h-9 flex-1" />}>
          <FiltrosClientes />
        </Suspense>
        <FormCliente>
          <Button>
            <Plus /> Novo cliente
          </Button>
        </FormCliente>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <ListaClientes searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
