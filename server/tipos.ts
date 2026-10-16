import type { HonoBindings, HonoVariables } from "@mastra/hono"
import type { Hono } from "hono"

/** A app Hono da API, com o contexto que o servidor do Mastra põe em cada requisição. */
export type AppDaApi = Hono<{ Bindings: HonoBindings; Variables: HonoVariables }>
