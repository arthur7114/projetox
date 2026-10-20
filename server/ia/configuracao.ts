import type { SupabaseClient } from "@supabase/supabase-js"

import type { Ambiente } from "../ambiente.js"
import { criarCofre } from "../fontes/cofre.js"
import { LIMITE_DA_RESERVA_USD, MODELO_DO_PROVEDOR, PROVEDORES_DIRETOS, modeloDoCatalogo, type IaPronta, type ProvedorDireto } from "./modelo.js"

// Qual IA responde a uma empresa ou espaço (PD-088 · ADR-003 · PD-130 · PD-131). As chaves do espaço ficam cifradas no
// banco (`interno.chaves_da_ia`, a do OpenRouter; `interno.chaves_diretas_da_ia`, a da Anthropic e a da OpenAI); o banco
// entrega o texto cifrado a quem é da empresa ou ao job, e só a API decifra, com CHAVE_DOS_TOKENS. A ordem:
//
//   1. a chave direta do fornecedor do modelo escolhido (Claude pela Anthropic, GPT pela OpenAI)
//   2. a do OpenRouter do espaço (qualquer modelo do catálogo)
//   3. a outra chave direta que houver, com o modelo daquele fornecedor
//   4. a reserva da plataforma (OPENROUTER_API_KEY), até LIMITE_DA_RESERVA_USD por espaço no mês
//
// Sem nenhuma, a IA fica desligada e a tela leva a Integrações › Inteligência artificial.

type Chaves = {
  espaco: string
  modelo: string | null
  openrouter: string | null
  anthropic: string | null
  openai: string | null
  reservaUsd: number | string | null
} | null

/** Por que não há IA: nenhuma chave, ou a reserva da plataforma acabou no mês. */
export type MotivoSemIa = "ia_sem_configuracao" | "ia_limite_da_reserva"

export type EstadoDaIa = {
  ia: IaPronta | null
  motivo: MotivoSemIa | null
  /** O que a reserva da plataforma já pagou no mês, para o espaço (dólar). */
  reserva: { usadoUsd: number; limiteUsd: number; existe: boolean }
}

/**
 * O contexto que prende o cifrado da chave ao espaço (AAD no cofre, formato v2): só abre no espaço em que foi guardado.
 * Em minúsculas, como o banco devolve o uuid. A chave direta leva também o fornecedor: um cifrado da Anthropic não abre
 * como chave da OpenAI.
 */
export const contextoDaChaveDaIa = (espaco: string, provedor?: ProvedorDireto) => (provedor ? `ia:${espaco.toLowerCase()}:${provedor}` : `ia:${espaco.toLowerCase()}`)

function montar(ambiente: Ambiente, cfg: Chaves): EstadoDaIa {
  const reserva = { usadoUsd: Number(cfg?.reservaUsd ?? 0) || 0, limiteUsd: LIMITE_DA_RESERVA_USD, existe: !!ambiente.ia.chavePadrao }
  // Só modelo do catálogo (ADR-003): um gravado fora dele (direto pela função do banco) vale como o padrão.
  const escolhido = cfg?.modelo && modeloDoCatalogo(cfg.modelo) ? cfg.modelo : ambiente.ia.modeloPadrao
  const base = { ...(ambiente.ia.url !== "https://openrouter.ai/api/v1" ? { url: ambiente.ia.url } : {}), appUrl: ambiente.appUrl }
  const cofre = ambiente.chaveDosTokens ? criarCofre(ambiente.chaveDosTokens) : null

  // Presa ao espaço de destino (`cfg.espaco` vem do banco): um cifrado copiado de outro espaço não abre aqui.
  const abrir = (cifrado: string | null | undefined, provedor?: ProvedorDireto): string | null => {
    if (!cifrado || !cofre || !cfg) return null
    try {
      return cofre.decifrar(cifrado, contextoDaChaveDaIa(cfg.espaco, provedor))
    } catch (e) {
      console.error(`ia: chave ${provedor ?? "openrouter"} do espaço ilegível`, e)
      return null
    }
  }
  const pronta = (ia: IaPronta): EstadoDaIa => ({ ia, motivo: null, reserva })

  const direto = modeloDoCatalogo(escolhido)?.direto
  if (direto) {
    const chave = abrir(cfg?.[direto.provedor], direto.provedor)
    if (chave) return pronta({ chave, modelo: escolhido, origem: direto.provedor })
  }
  const openrouter = abrir(cfg?.openrouter)
  if (openrouter) return pronta({ ...base, chave: openrouter, modelo: escolhido, origem: "espaco" })
  for (const provedor of PROVEDORES_DIRETOS) {
    if (provedor === direto?.provedor) continue
    const chave = abrir(cfg?.[provedor], provedor)
    if (chave) return pronta({ chave, modelo: MODELO_DO_PROVEDOR[provedor], origem: provedor })
  }
  if (ambiente.ia.chavePadrao) {
    if (reserva.usadoUsd >= reserva.limiteUsd) return { ia: null, motivo: "ia_limite_da_reserva", reserva }
    return pronta({ ...base, chave: ambiente.ia.chavePadrao, modelo: escolhido, origem: "plataforma" })
  }
  return { ia: null, motivo: "ia_sem_configuracao", reserva }
}

/**
 * A IA de uma empresa (pelo espaço dela), com o motivo quando não há. `db` é o banco com a sessão de quem é da empresa
 * (rotas) ou com a chave secreta (job); sem ele, só a reserva da plataforma, sem medir o limite.
 */
export async function estadoDaIaDaEmpresa(ambiente: Ambiente, db: SupabaseClient | null, empresa: string): Promise<EstadoDaIa> {
  if (!db) return montar(ambiente, null)
  const { data, error } = await db.rpc("ia_chaves_da_empresa", { p_empresa: empresa })
  if (error) console.error("ia: chaves da empresa", error.message)
  return montar(ambiente, (data as Chaves) ?? null)
}

/** A IA de um espaço (Integrações › Inteligência artificial), com a sessão de quem é do espaço. */
export async function estadoDaIaDoEspaco(ambiente: Ambiente, db: SupabaseClient | null, espaco: string): Promise<EstadoDaIa> {
  if (!db) return montar(ambiente, null)
  const { data, error } = await db.rpc("ia_chaves_do_espaco", { p_espaco: espaco })
  if (error) console.error("ia: chaves do espaço", error.message)
  return montar(ambiente, (data as Chaves) ?? null)
}

/** A IA de uma empresa, ou nula (sem chave, ou a reserva acabou): o atalho das rotas que só precisam saber se há IA. */
export async function iaDaEmpresa(ambiente: Ambiente, db: SupabaseClient | null, empresa: string): Promise<IaPronta | null> {
  return (await estadoDaIaDaEmpresa(ambiente, db, empresa)).ia
}

export async function iaDoEspaco(ambiente: Ambiente, db: SupabaseClient | null, espaco: string): Promise<IaPronta | null> {
  return (await estadoDaIaDoEspaco(ambiente, db, espaco)).ia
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
