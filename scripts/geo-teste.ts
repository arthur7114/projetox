// Teste da coleta do Monitor de GEO/AEO com a fonte parada (PD-221) sem rede nem banco: um banco do job e uma DataForSEO
// de mentira, contando as chamadas. Roda com `node --import tsx scripts/geo-teste.ts` (npm run geo:test); sai com erro se
// falhar.
import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../server/ambiente.js"
import { ErroDaDataForSeo, type DataForSeo } from "../server/dataforseo/cliente.js"
import { enviar, type Pronto } from "../server/geo/coleta.js"
import { eCanal } from "../server/geo/extrator.js"
import { achadosDoGeo, acoesDaRegra, chaveDoTitulo, montarPainel, type MarcaDoMonitor, type RespostaGuardada, type RodadaGuardada } from "../server/geo/metricas.js"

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

// ─── O que mudou, coleta escolhida, achados e ações (PD-220 · PD-223 · PD-224) ─────────────────────────────────
{
  const marcas: MarcaDoMonitor[] = [
    { id: "eu", tipo: "propria", nome: "Loja Teste", apelidos: [], dominios: ["loja.com.br"] },
    { id: "rival", tipo: "concorrente", nome: "Rival", apelidos: [], dominios: ["rival.com.br"] },
  ]
  const perguntas = [1, 2, 3].map((n) => ({ id: `q${n}`, tema: null, texto: `Pergunta ${n}?`, ativa: true }))
  const resp = (rodada: string, q: number, motor: "chatgpt" | "gemini", quem: string[], citacoes: string[] = []): RespostaGuardada => ({
    id: `${rodada}-${q}-${motor}`, pergunta: `q${q}`, texto: `Pergunta ${q}?`, tema: null, motor, estado: "extraida",
    mencoes: quem.map((m) => ({ marca: m, nome: m === "eu" ? "Loja Teste" : "Rival", recomendada: false, tom: "neutro" as const })),
    citacoes: citacoes.map((d) => ({ url: `https://${d}/x`, dominio: d, titulo: null, marca: d === "rival.com.br" ? "rival" : null })),
  })
  const rodada = (id: string, em: string, respostas: RespostaGuardada[]): RodadaGuardada => ({ id, por: "agenda", estado: "pronta", criadaEm: em, concluidaEm: em, recomendacoes: null, respostas })
  // 1ª coleta: a marca aparece em q1 (os dois) e q2 no ChatGPT; ninguém em q3.
  const r1 = rodada("r1", "2026-10-12", [resp("r1", 1, "chatgpt", ["eu"]), resp("r1", 1, "gemini", ["eu"]), resp("r1", 2, "chatgpt", ["eu"]), resp("r1", 2, "gemini", []), resp("r1", 3, "chatgpt", []), resp("r1", 3, "gemini", [])])
  // 2ª coleta: a marca sai de q2 no ChatGPT e o Rival entra em q2 (as duas IAs) e em q3 no ChatGPT, onde a marca não aparece.
  const r2 = rodada("r2", "2026-10-19", [resp("r2", 1, "chatgpt", ["eu"]), resp("r2", 1, "gemini", ["eu"]), resp("r2", 2, "chatgpt", ["rival"], ["rival.com.br"]), resp("r2", 2, "gemini", ["rival"], ["rival.com.br"]), resp("r2", 3, "chatgpt", ["rival"], ["rival.com.br"]), resp("r2", 3, "gemini", [])])

  const so = montarPainel([r1], marcas, perguntas)!
  confere(so.mudancas.length === 0, "uma coleta só: nada em o que mudou")
  const p = montarPainel([r1, r2], marcas, perguntas)!
  confere(p.mudancas.filter((m) => m.tipo === "saiu").length === 1 && p.mudancas.some((m) => m.tipo === "saiu" && m.pergunta === "q2" && m.motor === "chatgpt"), "saiu de q2 no ChatGPT")
  confere(p.mudancas.filter((m) => m.tipo === "concorrente_entrou").length === 3 && p.mudancas[0].tipo === "concorrente_entrou", "o Rival entrou em 3 respostas, primeiro na lista")
  const antiga = montarPainel([r1, r2], marcas, perguntas, "r1")!
  confere(antiga.rodada.id === "r1" && antiga.anterior === null && antiga.mudancas.length === 0, "coleta escolhida: a primeira, sem anterior")

  const achados = achadosDoGeo(p, r2, r1, marcas)
  confere(achados.some((a) => a.regra === "GEO2" && a.metrica === "geo_concorrente:rival"), "GEO2: o Rival entrou em 2 perguntas")
  confere(!achados.some((a) => a.regra === "GEO1"), "GEO1: base de 6 respostas não dispara")
  const grande = { ...p, presenca: { valor: 30, base: 24, anterior: 42 } }
  confere(achadosDoGeo(grande, r2, r1, marcas).some((a) => a.regra === "GEO1" && a.titulo.includes("12 p.p.")), "GEO1: caiu 12 p.p. com 24 respostas")
  confere(!achadosDoGeo({ ...grande, presenca: { valor: 30, base: 16, anterior: 42 } }, r2, r1, marcas).some((a) => a.regra === "GEO1"), "GEO1: com 16 respostas não dispara")

  const acoes = acoesDaRegra(p, marcas[0])
  confere(acoes.some((a) => a.chave === "pergunta:q2" && a.oportunidade === "alta") && acoes.some((a) => a.chave === "fonte:rival.com.br"), "ações: responder q2 (alta) e estar em rival.com.br")
  confere(JSON.stringify(acoesDaRegra(p, marcas[0]).map((a) => a.chave)) === JSON.stringify(acoes.map((a) => a.chave)), "ações: a chave é estável")
  confere(chaveDoTitulo("Página comparativa: Você × Rival!") === "ia:pagina comparativa voce rival", "chave da IA sem acento nem pontuação")

  // Muitas marcas de fora citadas e os concorrentes acompanhados com 0: eles continuam na lista (a participação depende deles).
  const muitas = rodada("r3", "2026-10-26", Array.from({ length: 12 }, (_, i) => ({ ...resp("r3", 1, "chatgpt", []), id: `r3-${i}`, mencoes: Array.from({ length: 12 }, (_, k) => ({ marca: null, nome: `Marca ${k}`, recomendada: false, tom: "neutro" as const })) })))
  const pm = montarPainel([muitas], marcas, perguntas)!
  confere(pm.marcas.some((x) => x.id === "rival") && pm.marcas.filter((x) => x.tipo === "outra").length === 8, "o concorrente com 0 continua; das outras, as 8 mais citadas")

  // Canais (PD-228): pelo tipo gravado ou pela lista de conhecidos (extração antiga), fora de "quem aparece" e das outras.
  confere(eCanal("WhatsApp") && eCanal("Instagram Direct") && eCanal("Google Meu Negócio") && eCanal("chatgpt") && !eCanal("HubSpot") && !eCanal("Microsoft Copilot Studio") && !eCanal("ChatGPT Enterprise"),
    "canal: a lista acha WhatsApp, Instagram Direct, Google Meu Negócio e ChatGPT; não HubSpot nem a plataforma vendida")
  const comCanais = rodada("r4", "2026-10-27", Array.from({ length: 3 }, (_, i) => ({
    ...resp("r4", 1, "chatgpt", []),
    id: `r4-${i}`,
    mencoes: [
      { marca: null, nome: "WhatsApp", recomendada: true, tom: "neutro" as const },
      { marca: null, nome: "Canal Novo", recomendada: false, tom: "neutro" as const, tipo: "canal" as const },
      { marca: null, nome: "HubSpot", recomendada: true, tom: "positivo" as const, tipo: "marca" as const },
    ],
  })))
  const pc = montarPainel([comCanais], marcas, perguntas)!
  const outras = pc.marcas.filter((x) => x.tipo === "outra").map((x) => x.nome)
  const quemNaQ1 = Object.values(pc.perguntas[0]?.motores ?? {}).flatMap((m) => m?.quem ?? [])
  confere(outras.join() === "HubSpot" && quemNaQ1.join() === "HubSpot", "canal: WhatsApp e o canal gravado saem das marcas e de quem aparece")
}

if (falhas) {
  console.error(`\n${falhas} regra(s) falharam`)
  process.exit(1)
}
console.log("\ncoleta do GEO: todas as regras passaram")
