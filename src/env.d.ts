/// <reference types="vite/client" />

// Variáveis que o vite.config.ts copia do ambiente para o navegador, uma a uma (nunca um prefixo inteiro, para uma
// chave secreta do Supabase não vazar para o bundle). Vazias num deploy sem banco: o app mostra "Configuração pendente".
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_URL_TERMOS: string
  readonly VITE_URL_PRIVACIDADE: string
  /** O endereço oficial do app (PD-103); vazio no local e no e2e. */
  readonly VITE_APP_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
