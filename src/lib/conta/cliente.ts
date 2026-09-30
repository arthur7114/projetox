import { createClient, type SupabaseClient } from "@supabase/supabase-js"

// Login pelo Supabase Auth (ADR-002 · PD-079). Sem as variáveis do banco o cliente não existe e o app segue como o
// protótipo de sempre, sem login e só com as empresas de exemplo (PD-080).
const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase: SupabaseClient | null = url && chave
  ? createClient(url, chave, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Os links do e-mail trazem `token_hash` e a tela confirma com `verifyOtp` (ADR-002 › Q74 A): nada na URL
        // vira sessão sozinho.
        detectSessionInUrl: false,
        storageKey: "growthco:sessao",
      },
    })
  : null

/** Há banco e login neste deploy. */
export const loginAtivo = supabase !== null
