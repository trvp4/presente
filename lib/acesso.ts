// Entrada da Equipe: regras de quem entra e do que dizer quando algo falha (usadas em lib/supabase/server.ts e app/login).

type Resposta = { data: unknown; error: { message?: string; code?: string } | null }
export type Conferencia = { situacao: 'equipe' } | { situacao: 'fora' } | { situacao: 'indisponivel'; motivo: string }

/**
 * Pergunta ao banco se a pessoa é da equipe. Falha na consulta não é "não": tenta de novo e, se persistir,
 * devolve "indisponivel" com o motivo. Só uma resposta true libera o acesso.
 */
export async function conferirEquipe(consultar: () => PromiseLike<Resposta>, { esperas = [300, 1200] } = {}): Promise<Conferencia> {
  let motivo = ''
  for (let i = 0; i <= esperas.length; i++) {
    const { data, error } = await consultar()
    if (!error && data === true) return { situacao: 'equipe' }
    if (!error && data === false) return { situacao: 'fora' }
    motivo = error ? [error.code, error.message].filter(Boolean).join(' ') : 'resposta vazia'
    if (i < esperas.length) await new Promise(r => setTimeout(r, esperas[i]))
  }
  return { situacao: 'indisponivel', motivo }
}

/** Mensagem da tela de login para o erro devolvido pelo Supabase. */
export function mensagemDeLogin(erro: { code?: string; status?: number }) {
  if (erro.code === 'invalid_credentials') return 'Usuário ou senha incorretos.'
  if (erro.status === 429) return 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'
  return 'Não consegui conferir a senha agora. Espere um instante e tente de novo.'
}
