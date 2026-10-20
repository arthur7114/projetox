// Teste do conector MCP (PD-132) sem rede nem banco: o servidor de server/rotas/mcp.ts com um banco de mentira, falando
// com um cliente MCP de verdade pela memória. Roda com `node --import tsx scripts/mcp-teste.ts`; sai com erro se falhar.
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import type { SupabaseClient } from "@supabase/supabase-js"

import { criarServidor, tokenDeConector } from "../server/rotas/mcp.js"

const EMPRESA = "11111111-1111-4111-8111-111111111111"
const respostas: Record<string, unknown> = {
  eu: { espacos: [{ id: "e", empresas: [{ id: EMPRESA, nome: "Norte", segmento: "Moda", vocabulario: "lead", perfil: "administrador" }] }] },
  dossie_da_empresa: { empresa: "Norte", marca: "Norte", sobre: "Moda praia", topicos: ["biquíni"], administrador: true },
  achados_da_empresa: [{ id: "a1", titulo: "CPL subiu 21%", regra: "A1", entidade: "Conta", estado: "aberto", severidade: "alta", evidencia: { atual: 30, referencia: 25, janela: "7d" } }],
  midia_dias_da_empresa: [],
}
const chamadas: string[] = []
const db = {
  rpc: async (nome: string) => {
    chamadas.push(nome)
    return { data: respostas[nome] ?? [], error: null }
  },
} as unknown as SupabaseClient

let falhas = 0
const confere = (ok: boolean, regra: string) => {
  if (!ok) falhas++
  console.log(`${ok ? "ok  " : "FALHOU"} ${regra}`)
}

const [lado, outro] = InMemoryTransport.createLinkedPair()
const servidor = criarServidor(db)
await servidor.connect(lado)
const cliente = new Client({ name: "teste", version: "1" })
await cliente.connect(outro)

const { tools } = await cliente.listTools()
const nomes = tools.map((t) => t.name).sort()
confere(JSON.stringify(nomes) === JSON.stringify(["achados", "campanhas", "criativos", "dossie_da_empresa", "listar_empresas", "metas", "resumo_do_periodo"]), `ferramentas: ${nomes.join(", ")}`)
confere(tools.every((t) => t.annotations?.readOnlyHint === true), "todas só de leitura")

const texto = (r: unknown) => ((r as { content: { text: string }[] }).content[0]?.text ?? "")
const empresas = await cliente.callTool({ name: "listar_empresas", arguments: {} })
confere(texto(empresas).includes("Norte") && texto(empresas).includes('"resultado": "lead"'), "lista as empresas da pessoa")

const dossie = await cliente.callTool({ name: "dossie_da_empresa", arguments: {} })
confere(texto(dossie).includes("Moda praia") && !texto(dossie).includes("administrador"), "dossiê sem o campo de permissão, com a única empresa")

const achados = await cliente.callTool({ name: "achados", arguments: { empresa: "norte" } })
confere(texto(achados).includes("CPL subiu 21%") && !texto(achados).includes('"resumo"'), "achados pela empresa por nome, sem o resumo da tela")

const outra = await cliente.callTool({ name: "achados", arguments: { empresa: "Aurora" } })
confere(outra.isError === true && texto(outra).includes("Norte"), "empresa que a pessoa não tem: erro com as dela")

const periodo = await cliente.callTool({ name: "resumo_do_periodo", arguments: { de: "2026-10-01", ate: "2099-01-01" } })
confere(periodo.isError === true, "período no futuro é recusado")

const jwt = (claims: object) => `Bearer x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`
confere(tokenDeConector(jwt({ sub: "p", client_id: "abc" })), "token com client_id é do conector")
confere(!tokenDeConector(jwt({ sub: "p" })) && !tokenDeConector(undefined), "sessão comum não é do conector")

await cliente.close()
await servidor.close()
if (falhas) {
  console.error(`${falhas} falha(s)`)
  process.exit(1)
}
console.log("mcp: todos os testes passaram")
