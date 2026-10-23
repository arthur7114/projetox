// Teste da coleta do Monitor de GEO/AEO com a fonte parada (PD-221) sem rede nem banco: um banco do job e uma DataForSEO
// de mentira, contando as chamadas. Roda com `node --import tsx scripts/geo-teste.ts` (npm run geo:test); sai com erro se
// falhar.
import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../server/ambiente.js"
import { ErroDaDataForSeo, type DataForSeo } from "../server/dataforseo/cliente.js"
import { enviar, type Pronto } from "../server/geo/coleta.js"

let falhas = 0
const confere = (ok: boolean, regra: string) => {
  if (!ok) falhas++
  console.log(`${ok ? "ok  " : "FALHOU"} ${regra}`)
}

type Chamada = { nome: string; args: Record<string, unknown> }
type Registro = { resposta: string; tarefa?: string; erro?: string }

function cenario(o: { parada: boolean; codigo: number | null; parouNova?: boolean }) {
  const chamadas: Chamada[] = []
  let postagens = 0
  const itens = ["r1", "r2", "r3"].map((r) => ({ resposta: r, empresa: "e", rodada: "x", motor: "chatgpt", pergunta: "Qual a melhor loja?" }))
  const job = {
    rpc: async (nome: string, args: Record<string, unknown>) => {
      chamadas.push({ nome, args })
      if (nome === "geo_rodadas_para_enviar") return { data: itens, error: null }
      if (nome === "geo_fonte_parada") return { data: o.parada ? { desde: "2026-10-21", motivo: "40104" } : null, error: null }
      if (nome === "geo_fonte_parou") return { data: o.parouNova ?? !o.parada, error: null }
      return { data: null, error: null }
    },
  } as unknown as SupabaseClient
  const dfs = {
    postar: async () => {
      postagens++
      if (o.codigo !== null) throw new ErroDaDataForSeo("falha", o.codigo)
      return [{ id: `t${postagens}`, custo: 0.0012, resultado: [] }]
    },
    ler: async () => [],
  } as unknown as DataForSeo
  const p: Pronto = { job, dfs, segredo: "segredo" }
  const ambiente = { appUrl: "https://app.test" } as unknown as Ambiente
  const registrados = () => chamadas.filter((c) => c.nome === "geo_registrar_envio").flatMap((c) => c.args.p_itens as Registro[])
  const vezes = (nome: string) => chamadas.filter((c) => c.nome === nome).length
  return { rodar: () => enviar(ambiente, p, Date.now() + 60_000), registrados, vezes, postagens: () => postagens }
}

// Fonte livre, a conta recusa (40104): nada vira erro, a parada é gravada.
{
  const c = cenario({ parada: false, codigo: 40104 })
  const n = await c.rodar()
  confere(n === 0, "40104: nenhuma enviada")
  confere(c.registrados().every((r) => !r.erro), "40104: as respostas não viram erro (ficam na fila)")
  confere(c.vezes("geo_fonte_parou") === 1, "40104: a parada é gravada uma vez")
}

// Fonte parada, a sonda passa: só uma chamada e a parada sai.
{
  const c = cenario({ parada: true, codigo: null })
  const n = await c.rodar()
  confere(c.postagens() === 1, "parada: só uma sonda")
  confere(n === 1 && c.registrados().length === 1 && !!c.registrados()[0].tarefa, "parada: a sonda aceita é registrada")
  confere(c.vezes("geo_fonte_voltou") === 1, "parada: a fonte volta")
}

// Fonte parada, a sonda falha: uma chamada, nada registrado, sem e-mail de novo.
{
  const c = cenario({ parada: true, codigo: 40104, parouNova: false })
  await c.rodar()
  confere(c.postagens() === 1, "parada e falha: só uma sonda")
  confere(c.registrados().length === 0, "parada e falha: nada registrado")
  confere(c.vezes("geo_fonte_voltou") === 0, "parada e falha: a fonte não volta")
}

// Erro que não é de conta segue como antes: a resposta vira erro com o código.
{
  const c = cenario({ parada: false, codigo: 40501 })
  await c.rodar()
  confere(c.registrados().length === 3 && c.registrados().every((r) => r.erro === "envio_40501"), "40501: erro da tarefa, como antes")
  confere(c.vezes("geo_fonte_parou") === 0, "40501: não para a fonte")
}

if (falhas) {
  console.error(`\n${falhas} regra(s) falharam`)
  process.exit(1)
}
console.log("\ncoleta do GEO: todas as regras passaram")
