import Link from 'next/link'
import { getStaff } from '@/lib/supabase/server'
import { statusOf, todayISO, type Training } from '@/lib/format'
import { carregarEspacos, cicloPadrao } from '@/lib/espacos/banco'
import { grupoDoItem } from '@/lib/plano'
import { rotuloMes } from '@/lib/espacos/normalizacao'
import { tarefasDaEquipe } from '@/lib/tarefas'
import { Icone, Underline } from '@/components/ui'
import { num } from './espacos/ui'

export const metadata = { title: 'Central' }

// Central: primeiro o que pede a Equipe hoje, com o botão que resolve; embaixo, as portas dos dois módulos.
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
  const incompleto = Boolean(treinos.error || plano.error || !es)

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
  const seta = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>

  return (
    <section className="view">
      <div className="head">
        <div>
          <h1>Olá, <Underline>{(name ?? 'equipe').split(' ')[0]}</Underline></h1>
          <p>{hoje} · {tarefas.length ? `${tarefas.length} ${tarefas.length === 1 ? 'coisa pede' : 'coisas pedem'} você.` : incompleto ? 'não consegui carregar tudo.' : 'nada pendente.'}</p>
        </div>
      </div>

      {incompleto && (
        <p className="es-note" role="alert"><b>Faltou carregar uma parte.</b> Pode haver tarefas que não aparecem aqui. Recarregue a página em alguns instantes.</p>
      )}

      {tarefas.length > 0 ? (
        <section className="tf">
          <div className="sec-title"><h2>Para fazer agora</h2><span>o mais importante primeiro</span></div>
          <ul>
            {tarefas.map(t => (
              <li key={t.id}>
                <i className={t.modulo} title={t.modulo === 'presente' ? 'Presente' : 'Espaços de Leitura'} />
                <div><b>{t.titulo}</b><small>{t.por}</small></div>
                <Link className="btn btn-dark btn-sm" href={t.href} aria-label={`${t.botao}: ${t.titulo}`}>{t.botao}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : !incompleto && (
        <div className="empty"><span className="hand wipe">Tudo em dia!</span><br />Quando alguma coisa precisar de você, ela aparece aqui.</div>
      )}

      <div className="doors">
        <Link className="door curta presente" href="/listas">
          <div className="top"><span className="ic"><Icone nome="listas" size={22} /></span><span className="enter">Entrar {seta}</span></div>
          <h2>Presente</h2>
          <div className="nums">
            <div><b>{st.filter(x => x.s !== 'done').length}</b><span>acontecendo ou próximas</span></div>
            <div><b>{st.filter(x => x.s === 'done').length}</b><span>encerradas</span></div>
            <div><b>{grupos.filter(g => g === 'sem-data').length}</b><span>no plano, sem data</span></div>
          </div>
        </Link>

        <Link className="door curta espacos" href="/espacos">
          <div className="top"><span className="ic"><Icone nome="livro" size={22} /></span><span className="enter">Entrar {seta}</span></div>
          <h2>Espaços de Leitura</h2>
          <div className="nums">
            {ciclo
              ? <div><b>{num(ciclo.respondidas)}/{num(ciclo.esperadas)}</b><span>responderam {rotuloMes(ciclo.ciclo_id)}</span></div>
              : <div><b>—</b><span>nenhum mês aberto</span></div>}
            <div><b>{es?.patrocinadores.length ?? '—'}</b><span>patrocinadores</span></div>
          </div>
        </Link>
      </div>
    </section>
  )
}
