// Central · "Para fazer agora": o que pede a Equipe hoje, em ordem de importância e com o caminho para resolver.
import { describe, expect, it } from 'vitest'
import { tarefasDaEquipe, type DadosDasTarefas } from '@/lib/tarefas'

const base: DadosDasTarefas = { hoje: '2026-12-10', revisao: 0, semDocumento: [], pendentes: [], realizadasSemLista: 0 }

describe('Central · tarefas da Equipe', () => {
  it('nada pendente: lista vazia', () => {
    expect(tarefasDaEquipe(base)).toEqual([])
  })

  it('ordem: revisão, documentos, cobrança do mês mais antigo, plano', () => {
    const ts = tarefasDaEquipe({
      ...base, revisao: 3, realizadasSemLista: 4,
      semDocumento: [{ id: 'l1', title: 'Formação Cantos de Leitura', date: '2026-11-28' }],
      pendentes: [{ mes: '2026-11', total: 5, semContato: 5 }, { mes: '2026-10', total: 4, semContato: 3 }],
    })
    expect(ts.map(t => t.titulo)).toEqual([
      'Revisar 3 respostas do formulário', 'Enviar o documento de 1 lista',
      'Cobrar 4 escolas que não responderam outubro/2026', 'Cobrar 5 escolas que não responderam novembro/2026',
      'Criar a lista de 4 formações já realizadas',
    ])
    expect(ts.map(t => t.href)).toEqual(['/espacos/revisao', '/listas/l1', '/espacos?ciclo=2026-10', '/espacos?ciclo=2026-11', '/plano'])
  })

  it('cada tarefa diz por que importa, no singular e no plural', () => {
    const [doc, cobrar] = tarefasDaEquipe({ ...base, semDocumento: [{ id: 'l1', title: 'Formação A', date: '2026-11-28' }], pendentes: [{ mes: '2026-11', total: 1, semContato: 1 }] })
    expect(doc.por).toBe('Formação A, de 28/11, há 12 dias.')
    expect(cobrar).toMatchObject({ titulo: 'Cobrar 1 escola que não respondeu novembro/2026', por: 'Ainda não recebeu nenhum contato.' })
    const de = (total: number, semContato: number) => tarefasDaEquipe({ ...base, pendentes: [{ mes: '2026-11', total, semContato }] })[0].por
    expect(de(5, 5)).toBe('Nenhuma delas recebeu contato ainda.')
    expect(de(5, 2)).toBe('2 delas ainda não receberam contato.')
    expect(de(5, 1)).toBe('1 delas ainda não recebeu contato.')
    expect(de(5, 0)).toBe('Todas já receberam contato; vale insistir.')
  })

  it('várias listas sem documento: abre as listas e cita a mais antiga', () => {
    const [t] = tarefasDaEquipe({ ...base, semDocumento: [{ id: 'b', title: 'Formação B', date: '2026-12-01' }, { id: 'a', title: 'Formação A', date: '2026-08-07' }] })
    expect(t).toMatchObject({ titulo: 'Enviar o documento de 2 listas', href: '/listas', por: 'A mais antiga é Formação A, de 07/08, há 125 dias.' })
  })

  it('o mês que ainda não terminou não é cobrado, e mês sem pendência não aparece', () => {
    expect(tarefasDaEquipe({ ...base, pendentes: [{ mes: '2026-12', total: 9, semContato: 9 }, { mes: '2026-11', total: 0, semContato: 0 }] })).toEqual([])
  })
})
