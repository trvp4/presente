// Aviso para quem cuida do sistema: só falhas que impedem alguém de trabalhar ou fazem dados se perderem.
// O monitor externo consulta GET /api/saude/alerta e avisa no celular quando a resposta deixa de ser 200.
// Tarefas do dia a dia (cobrar escola, enviar documento) não entram aqui.

export type TipoDeFalha = 'login_indisponivel' | 'formulario_recusado'

export type DadosDoAlerta = {
  agora: Date
  bancoOk: boolean
  ultimaTarefa: string | null // última conferência da tarefa de hora em hora
  eventos: { tipo: string; quando: string }[]
}

const MIN = 60e3
export const JANELA_MIN = 60       // por quanto tempo uma falha registrada mantém o alerta
const TAREFA_PARADA_MIN = 150      // duas execuções perdidas
const REPETIDO_MIN = 10

const TEXTO: Record<TipoDeFalha, string> = {
  login_indisponivel: 'A Equipe está tendo problema para entrar',
  formulario_recusado: 'Respostas de formulário estão sendo recusadas',
}

/** Frases dos alertas ativos (vazio = tudo em ordem). São públicas: sem nomes, escolas ou detalhes técnicos. */
export function alertasAtivos(d: DadosDoAlerta): string[] {
  if (!d.bancoOk) return ['O site não alcança o banco de dados']
  const idade = (iso: string) => (d.agora.getTime() - new Date(iso).getTime()) / MIN
  const lista: string[] = []
  if (!d.ultimaTarefa || idade(d.ultimaTarefa) > TAREFA_PARADA_MIN) lista.push('A tarefa automática de hora em hora parou')
  for (const tipo of Object.keys(TEXTO) as TipoDeFalha[])
    if (d.eventos.some(e => e.tipo === tipo && idade(e.quando) <= JANELA_MIN)) lista.push(TEXTO[tipo])
  return lista
}

/** A mesma falha acabou de ser registrada? Evita uma linha por resposta recusada. */
export const repetido = (ultimo: string | null, agora: Date) => Boolean(ultimo) && agora.getTime() - new Date(ultimo!).getTime() < REPETIDO_MIN * MIN
