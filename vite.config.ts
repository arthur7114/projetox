import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Login (ADR-002 · PD-079): o navegador recebe só a URL do Supabase, a chave publicável e os endereços dos termos,
  // copiados um a um das mesmas variáveis da API. Nunca um prefixo inteiro: a chave secreta não pode entrar no bundle.
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env }
  const publica = (v: string | undefined) => JSON.stringify(v?.trim() ?? "")

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        // Código compartilhado com a API (a biblioteca de widgets · PD-104).
        "@shared": path.resolve(__dirname, "./shared"),
      },
    },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": publica(env.SUPABASE_URL),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": publica(env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_ANON_KEY),
      "import.meta.env.VITE_URL_TERMOS": publica(env.URL_TERMOS),
      "import.meta.env.VITE_URL_PRIVACIDADE": publica(env.URL_PRIVACIDADE),
      // O endereço oficial dos links que a tela monta (PD-103): APP_URL ou, no build de produção da Vercel, o domínio
      // oficial. Vazio (local, e2e), a tela usa a própria origem.
      "import.meta.env.VITE_APP_URL": publica(env.APP_URL?.trim() || (env.VERCEL_ENV === "production" ? "https://os.thegrowthco.com.br" : "")),
    },
    // API local (`npm run dev:api`, ADR-002): mesma origem que na Vercel, sem CORS. A porta segue a PORTA_API, para
    // várias cópias do projeto rodarem lado a lado.
    server: {
      proxy: {
        "/api": `http://localhost:${env.PORTA_API?.trim() || 4111}`,
        // Metadados do OAuth do conector MCP (PD-132): na Vercel, o vercel.json manda para a mesma função.
        "/.well-known/oauth-protected-resource": `http://localhost:${env.PORTA_API?.trim() || 4111}`,
        "/.well-known/oauth-authorization-server": `http://localhost:${env.PORTA_API?.trim() || 4111}`,
      },
    },
  }
})
