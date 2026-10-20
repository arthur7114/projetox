import { MastraServer } from "@mastra/hono"
import { Hono } from "hono"

import { lerAmbiente } from "./ambiente.js"
import { criarMastra } from "./mastra.js"
import { rotasDosAgentes } from "./rotas/agentes.js"
import { rotasDosAnexos } from "./rotas/anexos.js"
import { rotasDaConfigDaIa } from "./rotas/ia-config.js"
import { rotasDaConta } from "./rotas/conta.js"
import { rotasDaEmpresa } from "./rotas/empresa.js"
import { rotasDoConteudo } from "./rotas/conteudo.js"
import { rotasDosDashboards } from "./rotas/dashboards.js"
import { rotasDaEquipe } from "./rotas/equipe.js"
import { rotasDaIa } from "./rotas/ia.js"
import { rotasDasFontes } from "./rotas/fontes.js"
import { rotasDasFontesNovas } from "./rotas/fontes-novas.js"
import { rotasDaMidia } from "./rotas/midia.js"
import { rotasDasMetas } from "./rotas/metas.js"
import { rotasDasNotificacoes } from "./rotas/notificacoes.js"
import { rotasDosServicos } from "./rotas/servicos.js"
import { rotasDosRelatorios } from "./rotas/relatorios.js"
import type { AppDaApi } from "./tipos.js"

// API da The Growth (ADR-002): Hono com o servidor do Mastra, tudo sob /api. Na Vercel roda como uma função
// (api/index.ts), no mesmo deploy das telas; localmente, `npm run dev:api` (server/dev.ts) e o Vite repassa /api.
export async function criarApp(env: NodeJS.ProcessEnv = process.env): Promise<AppDaApi> {
  const app: AppDaApi = new Hono()
  const { ambiente, faltam } = lerAmbiente(env)

  // Antes do Mastra: responde mesmo sem configuração, e não expõe valor de variável, só o nome do que falta.
  app.get("/api/saude", (c) => (ambiente ? c.json({ ok: true }) : c.json({ ok: false, faltam }, 503)))

  app.notFound((c) => c.json({ erro: "nao_encontrado" }, 404))
  app.onError((erro, c) => {
    console.error("api:", erro)
    return c.json({ erro: "erro_interno" }, 500)
  })

  if (!ambiente) {
    app.all("/api/*", (c) => c.json({ erro: "api_sem_configuracao" }, 503))
    return app
  }

  const mastra = criarMastra(ambiente)
  const servidor = new MastraServer({ app, mastra, prefix: "/api" })
  await servidor.init()

  rotasDaConta(app, mastra, ambiente)
  rotasDaEquipe(app, mastra, ambiente)
  rotasDasFontes(app, mastra, ambiente)
  // Depois das da Meta Ads: as rotas com `:fonte` não passam na frente das dela.
  rotasDasFontesNovas(app, mastra, ambiente)
  rotasDaMidia(app, mastra, ambiente)
  rotasDasMetas(app, mastra, ambiente)
  rotasDaIa(app, mastra, ambiente)
  rotasDaConfigDaIa(app, mastra, ambiente)
  rotasDosAnexos(app, mastra, ambiente)
  rotasDasNotificacoes(app, mastra, ambiente)
  rotasDaEmpresa(app, mastra, ambiente)
  rotasDoConteudo(app, mastra, ambiente, env)
  rotasDosServicos(app, mastra, ambiente)
  rotasDosDashboards(app, mastra, ambiente)
  rotasDosRelatorios(app, mastra, ambiente)
  rotasDosAgentes(app, mastra, ambiente)
  return app
}
