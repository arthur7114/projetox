import { serve } from "@hono/node-server"

import { criarApp } from "./app.js"

// API local: `npm run dev:api`, lendo .env.local (ver .env.example). O Vite repassa /api para cá.
const PORTA = Number(process.env.PORTA_API ?? 4111)

const app = await criarApp()
serve({ fetch: app.fetch, port: PORTA }, (info) => {
  console.log(`API em http://localhost:${info.port}/api/saude`)
})
