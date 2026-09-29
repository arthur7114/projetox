import { criarApp } from "../server/app.js"

// Vercel Function da API. Toda /api/* chega aqui (vercel.json › rewrites) e o Hono roteia pelo caminho original.
export default await criarApp()
