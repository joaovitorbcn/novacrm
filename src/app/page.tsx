import { redirect } from 'next/navigation'

// O proxy já redireciona "/" conforme a sessão; este é só o reserva.
export default function Inicio() {
  redirect('/login')
}
