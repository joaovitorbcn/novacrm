'use client'

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { mensagemErroLogin } from '@/lib/auth/erros-login'
import { criarClienteNavegador } from '@/lib/supabase/client'

const nadaAssinar = () => () => {}

export function FormularioLogin() {
  // false no HTML do servidor, true depois da hidratação: antes disso o botão fica
  // desabilitado, porque o envio nativo não passaria pelo onSubmit.
  const hidratado = useSyncExternalStore(nadaAssinar, () => true, () => false)
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)
  const enviando = useRef(false) // barra o 2º envio antes de o botão desabilitar

  // O login sai do navegador (não de uma Server Action): o limite de tentativas do
  // Supabase Auth, que é por IP, vale para cada visitante e não para o servidor da app.
  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (enviando.current) return
    enviando.current = true
    const form = e.currentTarget
    const dados = new FormData(form)
    const email = String(dados.get('email') ?? '').trim()

    setPendente(true)
    setErro(null)
    let mensagem: string | null
    try {
      const { error } = await criarClienteNavegador().auth.signInWithPassword({
        email,
        password: String(dados.get('senha') ?? ''),
      })
      mensagem = error ? mensagemErroLogin(error) : null
    } catch (falha) {
      mensagem = mensagemErroLogin(falha)
    }

    if (mensagem === null) {
      // Cookies da sessão já gravados pelo createBrowserClient. Carregamento completo:
      // o proxy e os Server Components leem os cookies novos, sem cache do roteador
      // da época deslogada; `replace` tira o /login do histórico. O botão segue
      // "Entrando…" até a página trocar.
      window.location.replace('/dashboard')
      return
    }
    // Mantém o e-mail; só a senha é apagada.
    const senha = form.elements.namedItem('senha')
    if (senha instanceof HTMLInputElement) senha.value = ''
    setErro(mensagem)
    setPendente(false)
    enviando.current = false
  }

  return (
    // method="post": se mesmo assim houver envio nativo (Enter antes do JS), a senha vai no
    // corpo e não na URL (histórico, logs, Referer). O Next não trata esse POST como
    // action (urlencoded sem next-action) e só renderiza /login de novo.
    <form method="post" onSubmit={aoEnviar} className="flex flex-col gap-4">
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
      <Button type="submit" disabled={pendente || !hidratado}>
        {pendente ? 'Entrando…' : 'Entrar'}
      </Button>
      {erro && (
        <p role="alert" className="text-sm text-red-500">
          {erro}
        </p>
      )}
    </form>
  )
}
