import { getStaff } from '@/lib/supabase/server'
import { statusOf, todayISO, type Training } from '@/lib/format'
import { carregarEspacos, cicloPadrao } from '@/lib/espacos/banco'
import { grupoDoItem } from '@/lib/plano'
import { rotuloMes } from '@/lib/espacos/normalizacao'
import { tarefasDaEquipe } from '@/lib/tarefas'
import { Underline } from '@/components/ui'
import { num } from './espacos/ui'
import { Porta } from './Porta'

export const metadata = { title: 'Central' }

// Central: duas portas, cada uma com as próprias tarefas e números (ADR 0008: não misturar os módulos numa lista só).
export default async function Central() {
  const { supabase, name } = await getStaff()
  const [treinos, es, plano] = await Promise.all([
    supabase.from('trainings').select('id, title, date, start_time, end_time, state, keep_open_hours, open_until, pdf_sent_at'),
    carregarEspacos(supabase).catch(() => null), // se o Espaços falhar, o resto da Central continua de pé
    supabase.from('plano_capacitacoes').select('situacao, training_id, data_prevista'),
  ])
  const hojeIso = todayISO()
  const grupos = (plano.data ?? []).map(i => grupoDoItem(i as Parameters<typeof grupoDoItem>[0]))
  const st = ((treinos.data ?? []) as Training[]).map(t => ({ t, s: statusOf(t) }))
  const ciclo = es ? cicloPadrao(es.ciclos) : null

  const tarefas = tarefasDaEquipe({
    hoje: hojeIso,
    revisao: es?.revisao.length ?? 0,
    semDocumento: st.filter(x => x.s === 'done' && !x.t.pdf_sent_at).map(x => ({ id: x.t.id, title: x.t.title, date: x.t.date })),
    pendentes: (es?.ciclos ?? []).filter(c => c.situacao !== 'encerrado').map(c => {
      const faltam = es!.obrigacoes.filter(o => o.ciclo_id === c.ciclo_id && o.situacao === 'pendente')
      const comContato = new Set(es!.contatos.filter(x => x.ciclo_id === c.ciclo_id).map(x => x.vinculo_id))
      return { mes: String(c.ciclo_id), total: faltam.length, semContato: faltam.filter(o => !comContato.has(o.vinculo_id)).length }
    }),
    realizadasSemLista: grupos.filter(g => g === 'realizada-sem-lista').length,
  })

  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })

  return (
    <section className="view">
      <div className="head">
        <div>
          <h1>Olá, <Underline>{(name ?? 'equipe').split(' ')[0]}</Underline></h1>
          <p>{hoje} · o que falta em cada área.</p>
        </div>
      </div>

      <div className="doors">
        <Porta modulo="presente" nome="Presente" icone="listas" href="/listas"
          tarefas={tarefas.filter(t => t.modulo === 'presente')} incompleto={Boolean(treinos.error || plano.error)}
          numeros={[
            [st.filter(x => x.s !== 'done').length, 'acontecendo ou próximas'],
            [st.filter(x => x.s === 'done').length, 'encerradas'],
            [grupos.filter(g => g === 'sem-data').length, 'no plano, sem data'],
          ]} />
        <Porta modulo="espacos" nome="Espaços de Leitura" icone="livro" href="/espacos"
          tarefas={tarefas.filter(t => t.modulo === 'espacos')} incompleto={!es}
          numeros={[
            ciclo ? [`${num(ciclo.respondidas)}/${num(ciclo.esperadas)}`, `responderam ${rotuloMes(ciclo.ciclo_id)}`] : ['—', 'nenhum mês aberto'],
            [es?.patrocinadores.length ?? '—', 'patrocinadores'],
          ]} />
      </div>
    </section>
  )
}
