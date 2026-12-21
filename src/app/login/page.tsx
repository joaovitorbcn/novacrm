import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { FormularioLogin } from './form'

export default function PaginaLogin() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="gap-1 text-center">
          <h1 className="text-2xl font-semibold">
            <span className="text-cyan-400">◆</span> NovaCRM
          </h1>
          <p className="text-sm text-muted-foreground">
            Entre para acessar o painel
          </p>
        </CardHeader>
        <CardContent>
          <FormularioLogin />
        </CardContent>
      </Card>
    </main>
  )
}
