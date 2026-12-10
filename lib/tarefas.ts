// Central · "Para fazer agora": as tarefas da Equipe, da mais importante para a menos, cada uma com o
// endereço onde se resolve. Falhas do sistema não entram aqui: avisam quem cuida dele (lib/alerta.ts).
import { rotuloMes } from './espacos/normalizacao'

export type Tarefa = { id: string; modulo: 'presente' | 'espacos'; titulo: string; por: string; botao: string; href: string }

export type DadosDasTarefas = {
  hoje: string // AAAA-MM-DD
  revisao: number
  semDocumento: { id: string; title: string; date: string }[] // listas encerradas sem documento enviado
  pendentes: { mes: string; total: number; semContato: number }[] // um item por mês aberto
  realizadasSemLista: number
}

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`
const diaMes = (iso: string) => iso.slice(5).split('-').reverse().join('/')

function contato(total: number, sem: number) {
  if (!sem) return total === 1 ? 'Já recebeu contato; vale insistir.' : 'Todas já receberam contato; vale insistir.'
  if (sem === total) return total === 1 ? 'Ainda não recebeu nenhum contato.' : 'Nenhuma delas recebeu contato ainda.'
  return sem === 1 ? '1 delas ainda não recebeu contato.' : `${sem} delas ainda não receberam contato.`
}

export function tarefasDaEquipe(d: DadosDasTarefas): Tarefa[] {
  const ts: Tarefa[] = []

  if (d.revisao) ts.push({
    id: 'revisao', modulo: 'espacos', titulo: `Revisar ${n(d.revisao, 'resposta', 'respostas')} do formulário`,
    por: 'Sem a revisão, não entra na conta do mês nem no relatório.', botao: 'Revisar', href: '/espacos/revisao',
  })

  if (d.semDocumento.length) {
    const antiga = [...d.semDocumento].sort((a, b) => a.date.localeCompare(b.date))[0]
    const dias = Math.round((Date.parse(d.hoje) - Date.parse(antiga.date)) / 864e5)
    const qual = `${antiga.title}, de ${diaMes(antiga.date)}, ${dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`}.`
    const uma = d.semDocumento.length === 1
    ts.push({
      id: 'documentos', modulo: 'presente', titulo: `Enviar o documento de ${n(d.semDocumento.length, 'lista', 'listas')}`,
      por: uma ? qual : `A mais antiga é ${qual}`, botao: uma ? 'Abrir a lista' : 'Ver as listas', href: uma ? `/listas/${antiga.id}` : '/listas',
    })
  }

  // só meses que já terminaram: a escola responde depois que o mês fecha
  for (const p of d.pendentes.filter(p => p.total && p.mes < d.hoje.slice(0, 7)).sort((a, b) => a.mes.localeCompare(b.mes))) ts.push({
    id: `cobrar-${p.mes}`, modulo: 'espacos',
    titulo: `Cobrar ${p.total === 1 ? '1 escola que não respondeu' : `${p.total} escolas que não responderam`} ${rotuloMes(p.mes)}`,
    por: contato(p.total, p.semContato), botao: 'Cobrar', href: `/espacos?ciclo=${p.mes}`,
  })

  if (d.realizadasSemLista) ts.push({
    id: 'plano', modulo: 'presente', titulo: `Criar a lista de ${n(d.realizadasSemLista, 'formação já realizada', 'formações já realizadas')}`,
    por: 'Estão no Plano como realizadas, mas sem lista de presença.', botao: 'Ver no Plano', href: '/plano',
  })
  return ts
}
