import 'server-only'
import { createAdminClient } from './supabase/admin'
import { repetido, type TipoDeFalha } from './alerta'

// Registra uma falha em saude_eventos para o alerta (lib/alerta.ts). Nunca atrapalha quem está usando o
// sistema: se não conseguir gravar, só anota no registro da Cloudflare. O detalhe não leva dados pessoais.
export async function registrarFalha(tipo: TipoDeFalha, detalhe: string) {
  try {
    const admin = createAdminClient()
    const { data } = await admin.from('saude_eventos').select('quando').eq('tipo', tipo).order('quando', { ascending: false }).limit(1)
    if (repetido(data?.[0]?.quando ?? null, new Date())) return
    const { error } = await admin.from('saude_eventos').insert({ tipo, detalhe: detalhe.slice(0, 300) })
    if (error) throw new Error(error.message)
  } catch (e) {
    console.error(`alerta: falha ${tipo} não registrada: ${(e as Error).message}`)
  }
}
