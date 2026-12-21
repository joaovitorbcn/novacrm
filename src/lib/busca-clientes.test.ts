import { describe, it, expect } from 'vitest'
import { reconciliarBusca, termoAEnviar } from './busca-clientes'

describe('reconciliarBusca', () => {
  it('termo enviado chegando atrasado não é adotado e sai da fila com os anteriores', () => {
    expect(reconciliarBusca('an', ['a', 'an', 'ana'])).toEqual({ adotar: false, enviados: ['ana'] })
  })
  it('o último termo enviado chegando esvazia a fila', () => {
    expect(reconciliarBusca('ana', ['an', 'ana'])).toEqual({ adotar: false, enviados: [] })
  })
  it('termo que não enviamos (menu lateral, Voltar) é adotado e zera a fila', () => {
    expect(reconciliarBusca('', ['ana'])).toEqual({ adotar: true, enviados: [] })
    expect(reconciliarBusca('joão', [])).toEqual({ adotar: true, enviados: [] })
  })
  it('limpar a busca (termo vazio enviado) não é tratado como externo', () => {
    expect(reconciliarBusca('', ['an', ''])).toEqual({ adotar: false, enviados: [] })
  })
})

describe('termoAEnviar', () => {
  it('não reenvia quando a URL já tem o termo (Voltar para ?q=ana&pagina=3)', () => {
    expect(termoAEnviar('ana', 'q=ana&pagina=3')).toBeNull()
    expect(termoAEnviar('  ana ', 'q=ana&pagina=3')).toBeNull()
    expect(termoAEnviar('', 'pagina=2')).toBeNull()
  })
  it('envia o termo aparado quando mudou', () => {
    expect(termoAEnviar(' anab ', 'q=ana&pagina=3')).toBe('anab')
    expect(termoAEnviar('', 'q=ana')).toBe('')
    expect(termoAEnviar('ana', 'status=ativo')).toBe('ana')
  })
})
