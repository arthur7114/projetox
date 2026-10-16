import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { executar } from "./executar.js"
import { leitorComo } from "./leitor.js"
import type { ContextoDaExecucao } from "./tipos.js"

// A agenda dos relatórios e resumos (PD-092): o Supabase Cron chama /api/tarefas/relatorios a cada 15 minutos, e o job
// roda os vencidos até o prazo da função. Três de cada vez; cada um é pego da fila só quando há tempo para ele (um
// resumo da IA leva até um minuto e meio), então nenhum fica pego sem rodar. A fila já devolve a execução aberta
// (`relatorios_a_rodar` chama `relatorio_iniciar` no mesmo passo que marca a próxima vez): a vez que não abre fica no
// histórico com erro e avisa quem criou. Roda em nome de quem criou: lê como ela (leitor.ts), envia para a lista e o
// resumo é cobrado dela (a reserva ao abrir, confirmada em `relatorio_concluir`).

/** O tempo que precisa sobrar para pegar mais um da fila. */
const FOLGA_MS = 100_000
const AO_MESMO_TEMPO = 3

export type ResumoDaAgenda = { execucoes: number; ok: number; semSaldo: number; falhas: number }

type ItemDaFila = ContextoDaExecucao | { falhou: string; execucao: string }

export async function rodarAgenda(ambiente: Ambiente, job: SupabaseClient, prazo: number): Promise<ResumoDaAgenda> {
  const resumo: ResumoDaAgenda = { execucoes: 0, ok: 0, semSaldo: 0, falhas: 0 }
  let fim = false

  const trabalhador = async () => {
    while (!fim && Date.now() < prazo - FOLGA_MS) {
      const { data, error } = await job.rpc("relatorios_a_rodar", { p_limite: 1 })
      if (error) {
        console.error("relatorios: fila", error.message)
        fim = true
        return
      }
      const item = (data as ItemDaFila[] | null)?.[0]
      if (!item) {
        fim = true
        return
      }
      if ("falhou" in item) {
        console.error("relatorios: não abriu", item.falhou, item.execucao)
        resumo.falhas++
        continue
      }
      const r = await executar(ambiente, job, item, { leitor: leitorComo(job, item.pessoa.id), prazo })
      resumo.execucoes++
      if (r.estado === "ok") resumo.ok++
      else if (r.estado === "sem_saldo") resumo.semSaldo++
      else resumo.falhas++
    }
  }

  await Promise.all(Array.from({ length: AO_MESMO_TEMPO }, trabalhador))
  return resumo
}
