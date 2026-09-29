// Termos de uso e política de privacidade (PRD § 8): páginas publicadas no domínio do produto, que a Meta e o Google
// também pedem (ADR-002 › O que começar já). Sem o endereço, o texto do aceite aparece sem link.
export const URL_TERMOS = import.meta.env.VITE_URL_TERMOS || null
export const URL_PRIVACIDADE = import.meta.env.VITE_URL_PRIVACIDADE || null

/** Versão dos termos aceita no cadastro (`pessoas.termos_versao`). Muda quando o texto publicado muda. */
export const VERSAO_DOS_TERMOS = "2026-09"

/** Regra da senha (supabase/config.toml): 8 ou mais caracteres, com letra e número. */
export const REGRA_DA_SENHA = "Pelo menos 8 caracteres, com letra e número."
export const senhaValida = (s: string) => s.length >= 8 && /[A-Za-zÀ-ÿ]/.test(s) && /\d/.test(s)

export const emailValido = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim())
