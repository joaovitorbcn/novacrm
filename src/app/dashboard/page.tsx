import { Suspense } from 'react'
import { CartaoIndicador } from '@/components/cartao-indicador'
import { Funil } from '@/components/funil'
import { GraficoReceita } from '@/components/grafico-receita'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatarMoeda } from '@/lib/formato'
import { calcularIndicadores, funil, receitaPorMes } from '@/lib/indicadores'
import { buscarTodos } from '@/lib/supabase/buscar-todos'
import { criarClienteServidor } from '@/lib/supabase/server'
import { ROTULO_ETAPA, type Cliente, type NegocioComCliente } from '@/lib/tipos'

function formatarVariacao(v: number | null) {
  if (v === null) return <span className="text-muted-foreground">—</span>
  const pct = Math.round(Math.abs(v) * 100)
  if (v >= 0) return <span className="text-emerald-500">+{pct}%</span>
  return <span className="text-red-500">−{pct}%</span>
}

function Vazio() {
  return <p className="py-8 text-center text-sm text-muted-foreground">Nenhum dado ainda</p>
}

async function VisaoGeral() {
  const supabase = await criarClienteServidor()
  // Paginado: uma consulta única seria cortada em max_rows (1000) linhas.
  const [clientesRes, negociosRes] = await Promise.all([
    buscarTodos<Cliente>((de, ate) => supabase.from('clientes').select('*').order('id').range(de, ate)),
    buscarTodos<NegocioComCliente>((de, ate) =>
      supabase.from('negocios').select('*, clientes(nome)').order('id').range(de, ate),
    ),
  ])
  if (clientesRes.error || negociosRes.error) {
    return <p className="text-sm text-destructive">Não foi possível carregar os dados. Tente novamente.</p>
  }

  const clientes = clientesRes.data
  const negocios = negociosRes.data
  const agora = new Date()

  const ind = calcularIndicadores(clientes, negocios, agora)
  const receita = receitaPorMes(negocios, agora)
  const etapas = funil(negocios, agora)
  const ultimos = [...negocios].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 5)
  const semReceita = receita.every((m) => m.valor === 0)
  const semFunil = etapas.every((e) => e.quantidade === 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoIndicador
          titulo="Clientes ativos"
          valor={ind.clientesAtivos}
          detalhe={`+${ind.novosClientesNoMes} no mês`}
        />
        <CartaoIndicador
          titulo="Negócios em aberto"
          valor={ind.negociosAbertos}
          detalhe={`· ${formatarMoeda(ind.valorEmAberto)}`}
        />
        <CartaoIndicador
          destaque
          titulo="Receita do mês"
          valor={formatarMoeda(ind.receitaMes)}
          detalhe={<>vs. mês anterior: {formatarVariacao(ind.variacaoReceita)}</>}
        />
        <CartaoIndicador
          titulo="Taxa de conversão"
          valor={ind.taxaConversao === null ? '—' : `${Math.round(ind.taxaConversao * 100)}%`}
          detalhe="últimos 90 dias"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Receita ganha — últimos 12 meses</CardTitle>
          </CardHeader>
          <CardContent>{semReceita ? <Vazio /> : <GraficoReceita dados={receita} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Funil de vendas</CardTitle>
          </CardHeader>
          <CardContent>{semFunil ? <Vazio /> : <Funil dados={etapas} />}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Últimos negócios</CardTitle>
        </CardHeader>
        <CardContent>
          {ultimos.length === 0 ? (
            <Vazio />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Etapa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ultimos.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="font-medium">{n.titulo}</TableCell>
                    <TableCell>{n.clientes?.nome ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatarMoeda(Number(n.valor))}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{ROTULO_ETAPA[n.etapa]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Carregando() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

export default function PaginaVisaoGeral() {
  return (
    <Suspense fallback={<Carregando />}>
      <VisaoGeral />
    </Suspense>
  )
}
