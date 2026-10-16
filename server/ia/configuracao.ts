import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { criarCofre } from "../fontes/cofre.js"
import type { IaPronta } from "./modelo.js"

// Qual IA responde a uma empresa ou espaço (PD-088 · ADR-003): a chave do espaço, cifrada no banco
// (`interno.chaves_da_ia`; o banco entrega o texto cifrado a quem é da empresa ou ao job, e só a API decifra, com
// CHAVE_DOS_TOKENS), ou a da plataforma; o modelo que o espaço escolheu ou o padrão. Sem nenhuma chave, a IA fica
// desligada e a tela leva a Integrações › Inteligência artificial.

type Config = { espaco: string; modelo: string | null; cifrado: string | null } | null

function montar(ambiente: Ambiente, cfg: Config): IaPronta | null {
  const modelo = cfg?.modelo ?? ambiente.ia.modeloPadrao
  const base = { modelo, ...(ambiente.ia.url !== "https://openrouter.ai/api/v1" ? { url: ambiente.ia.url } : {}), appUrl: ambiente.appUrl }
  if (cfg?.cifrado && ambiente.chaveDosTokens) {
    try {
      return { ...base, chave: criarCofre(ambiente.chaveDosTokens).decifrar(cfg.cifrado), origem: "espaco" }
    } catch (e) {
      console.error("ia: chave do espaço ilegível", e)
    }
  }
  if (ambiente.ia.chavePadrao) return { ...base, chave: ambiente.ia.chavePadrao, origem: "plataforma" }
  return null
}

/**
 * A IA de uma empresa (pelo espaço dela). `db` é o banco com a sessão de quem é da empresa (rotas) ou com a chave
 * secreta (job); sem ele, só a chave da plataforma.
 */
export async function iaDaEmpresa(ambiente: Ambiente, db: SupabaseClient | null, empresa: string): Promise<IaPronta | null> {
  if (!db) return montar(ambiente, null)
  const { data, error } = await db.rpc("ia_config_da_empresa", { p_empresa: empresa })
  if (error) console.error("ia: config da empresa", error.message)
  return montar(ambiente, (data as Config) ?? null)
}

/** A IA de um espaço (Integrações › Inteligência artificial), com a sessão de quem é do espaço. */
export async function iaDoEspaco(ambiente: Ambiente, db: SupabaseClient | null, espaco: string): Promise<IaPronta | null> {
  if (!db) return montar(ambiente, null)
  const { data, error } = await db.rpc("ia_config_do_espaco", { p_espaco: espaco })
  if (error) console.error("ia: config do espaço", error.message)
  return montar(ambiente, (data as Config) ?? null)
}

/** Cache por execução do job: várias empresas do mesmo espaço não releem a chave. */
export function cacheDaIa(ambiente: Ambiente, job: SupabaseClient | null) {
  const porEmpresa = new Map<string, Promise<IaPronta | null>>()
  return (empresa: string) => {
    let p = porEmpresa.get(empresa)
    if (!p) {
      p = iaDaEmpresa(ambiente, job, empresa)
      porEmpresa.set(empresa, p)
    }
    return p
  }
}
