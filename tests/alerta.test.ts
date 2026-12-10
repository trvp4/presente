// Aviso para quem cuida do sistema: o que faz o monitor externo disparar (GET /api/saude/alerta).
import { describe, expect, it } from 'vitest'
import { alertasAtivos, repetido } from '@/lib/alerta'

const agora = new Date('2026-12-10T15:00:00Z')
const ha = (min: number) => new Date(agora.getTime() - min * 60e3).toISOString()
const base = { agora, bancoOk: true, ultimaTarefa: ha(40), eventos: [] as { tipo: string; quando: string }[] }

describe('Alerta · quando avisar', () => {
  it('tudo em ordem: nenhum alerta', () => {
    expect(alertasAtivos(base)).toEqual([])
  })

  it('banco fora do ar avisa na hora, sem olhar o resto', () => {
    expect(alertasAtivos({ ...base, bancoOk: false, ultimaTarefa: null })).toEqual(['O site não alcança o banco de dados'])
  })

  it('tarefa de hora em hora: tolera um atraso, avisa quando falha duas vezes ou nunca rodou', () => {
    expect(alertasAtivos({ ...base, ultimaTarefa: ha(110) })).toEqual([])
    expect(alertasAtivos({ ...base, ultimaTarefa: ha(160) })).toEqual(['A tarefa automática de hora em hora parou'])
    expect(alertasAtivos({ ...base, ultimaTarefa: null })).toEqual(['A tarefa automática de hora em hora parou'])
  })

  it('falha no login e formulário recusado avisam por uma hora e depois somem sozinhos', () => {
    const eventos = [{ tipo: 'login_indisponivel', quando: ha(5) }, { tipo: 'formulario_recusado', quando: ha(59) }]
    expect(alertasAtivos({ ...base, eventos })).toEqual(['A Equipe está tendo problema para entrar', 'Respostas de formulário estão sendo recusadas'])
    expect(alertasAtivos({ ...base, eventos: eventos.map(e => ({ ...e, quando: ha(61) })) })).toEqual([])
  })

  it('o registro de backup não é alerta', () => {
    expect(alertasAtivos({ ...base, eventos: [{ tipo: 'backup', quando: ha(1) }] })).toEqual([])
  })
})

describe('Alerta · registro das falhas', () => {
  it('a mesma falha não é gravada de novo em menos de 10 minutos (121 respostas recusadas = 1 registro)', () => {
    expect(repetido(null, agora)).toBe(false)
    expect(repetido(ha(3), agora)).toBe(true)
    expect(repetido(ha(11), agora)).toBe(false)
  })
})
