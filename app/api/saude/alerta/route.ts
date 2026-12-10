import { createAdminClient } from '@/lib/supabase/admin'
import { alertasAtivos, JANELA_MIN } from '@/lib/alerta'

export const dynamic = 'force-dynamic'

// Endereço que o monitor externo consulta a cada poucos minutos: 200 = tudo em ordem, 503 = avisar.
// Público de propósito (o monitor não guarda segredo); devolve só frases gerais, sem dados.
export async function GET() {
  const admin = createAdminClient(), agora = new Date()
  const [tarefa, eventos] = await Promise.all([
    admin.from('saude_rodadas').select('quando').eq('origem', 'agendada').order('quando', { ascending: false }).limit(1),
    admin.from('saude_eventos').select('tipo, quando').gte('quando', new Date(agora.getTime() - JANELA_MIN * 60e3).toISOString()),
  ])
  const alertas = alertasAtivos({
    agora, bancoOk: !tarefa.error && !eventos.error, ultimaTarefa: tarefa.data?.[0]?.quando ?? null, eventos: eventos.data ?? [],
  })
  return Response.json({ ok: !alertas.length, alertas }, { status: alertas.length ? 503 : 200, headers: { 'Cache-Control': 'no-store' } })
}
