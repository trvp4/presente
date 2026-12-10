import Link from 'next/link'
import type { Tarefa } from '@/lib/tarefas'
import { Icone, type NomeIcone } from '@/components/ui'

const Seta = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>

type Props = { modulo: 'presente' | 'espacos'; nome: string; icone: NomeIcone; href: string; tarefas: Tarefa[]; incompleto: boolean; numeros: [React.ReactNode, string][] }

// Porta de um módulo na Central (ADR 0008): as tarefas só dele, cada uma levando direto a onde se resolve.
export function Porta({ modulo, nome, icone, href, tarefas, incompleto, numeros }: Props) {
  return (
    <section className={`door ${modulo}`} aria-label={nome}>
      <div className="top">
        <span className="ic"><Icone nome={icone} size={22} /></span>
        <Link className="btn btn-dark btn-sm" href={href} aria-label={`Entrar em ${nome}`}>Entrar <Seta /></Link>
      </div>
      <h2>{nome}</h2>

      {incompleto && <p className="door-aviso" role="alert"><b>Não consegui carregar tudo.</b> Pode haver tarefas que não aparecem aqui. Recarregue a página em alguns instantes.</p>}
      {tarefas.length > 0 ? (
        <ul className="door-tarefas">
          {tarefas.map(t => (
            <li key={t.id}><Link href={t.href}><span><b>{t.titulo}</b><small>{t.por}</small></span><Seta /></Link></li>
          ))}
        </ul>
      ) : !incompleto && <p className="door-dia"><span className="hand">Em dia!</span><br />Nada para fazer aqui agora.</p>}

      <div className="nums">{numeros.map(([n, rotulo]) => <div key={rotulo}><b>{n}</b><span>{rotulo}</span></div>)}</div>
    </section>
  )
}
