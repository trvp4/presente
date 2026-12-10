// Entrada da Equipe: falha ao consultar o banco não pode virar "não é da equipe" nem "senha incorreta".
import { describe, expect, it, vi } from 'vitest'
import { conferirEquipe, mensagemDeLogin } from '@/lib/acesso'

const falha = { data: null, error: { message: 'JWT issued at future', code: 'PGRST303' } }
const semEspera = { esperas: [0, 0] }

describe('Acesso · a pessoa é da equipe?', () => {
  it('responde sim ou não quando o banco responde, com uma consulta só', async () => {
    const sim = vi.fn(async () => ({ data: true, error: null }))
    expect(await conferirEquipe(sim, semEspera)).toEqual({ situacao: 'equipe' })
    expect(sim).toHaveBeenCalledTimes(1)

    const nao = vi.fn(async () => ({ data: false, error: null }))
    expect(await conferirEquipe(nao, semEspera)).toEqual({ situacao: 'fora' })
    expect(nao).toHaveBeenCalledTimes(1)
  })

  it('tropeço do banco: tenta de novo e deixa entrar', async () => {
    const consulta = vi.fn().mockResolvedValueOnce(falha).mockResolvedValueOnce({ data: true, error: null })
    expect(await conferirEquipe(consulta, semEspera)).toEqual({ situacao: 'equipe' })
  })

  it('se continuar falhando, diz que não conseguiu conferir (nunca libera nem acusa de estar fora da equipe)', async () => {
    const consulta = vi.fn(async () => falha)
    expect(await conferirEquipe(consulta, semEspera)).toEqual({ situacao: 'indisponivel', motivo: 'PGRST303 JWT issued at future' })
    expect(consulta).toHaveBeenCalledTimes(3)
  })

  it('resposta vazia sem erro também não libera', async () => {
    expect((await conferirEquipe(async () => ({ data: null, error: null }), semEspera)).situacao).toBe('indisponivel')
  })
})

describe('Acesso · mensagem do login', () => {
  it('só fala em senha incorreta quando a senha está mesmo incorreta', () => {
    expect(mensagemDeLogin({ code: 'invalid_credentials', status: 400 })).toBe('Usuário ou senha incorretos.')
    expect(mensagemDeLogin({ code: 'over_request_rate_limit', status: 429 })).toMatch(/Muitas tentativas/)
    expect(mensagemDeLogin({ status: 503 })).toMatch(/Não consegui conferir a senha agora/)
    expect(mensagemDeLogin({})).toMatch(/Não consegui conferir a senha agora/)
  })
})
