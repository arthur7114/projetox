import type { Ambiente } from "../ambiente.js"
import type { Conector, FonteNova } from "./conector.js"
import { conectorDoGa4, conectorDoSearchConsole, criarGoogle } from "./google.js"
import { conectorDoHubspot, criarHubspot } from "./hubspot.js"
import { conectorDaNuvemshop, criarNuvemshop } from "./nuvemshop.js"
import { conectorDoRd } from "./rdstation.js"

// Qual conector serve cada fonte nova, com o app configurado no deploy (PD-095: sem o app, a fonte fica "Em breve").
// O RD Station CRM não tem app: liga sempre que as fontes ligam (chave secreta e CHAVE_DOS_TOKENS).

export function conectorPara(fontes: NonNullable<Ambiente["fontes"]>, fonte: string): Conector | null {
  switch (fonte as FonteNova) {
    case "ga4":
      return fontes.google ? conectorDoGa4(criarGoogle(fontes.google)) : null
    case "search_console":
      return fontes.google ? conectorDoSearchConsole(criarGoogle(fontes.google)) : null
    case "nuvemshop":
      return fontes.nuvemshop ? conectorDaNuvemshop(criarNuvemshop(fontes.nuvemshop)) : null
    case "rd_station_crm":
      return conectorDoRd()
    case "hubspot":
      return fontes.hubspot ? conectorDoHubspot(criarHubspot(fontes.hubspot)) : null
    default:
      return null
  }
}

/** As fontes que este deploy conecta (a lista `disponiveis` de Integrações). */
export function fontesDisponiveis(fontes: Ambiente["fontes"]): string[] {
  if (!fontes) return []
  const out: string[] = []
  if (fontes.meta) out.push("meta_ads")
  if (fontes.google) out.push("ga4", "search_console")
  if (fontes.nuvemshop) out.push("nuvemshop")
  out.push("rd_station_crm")
  if (fontes.hubspot) out.push("hubspot")
  return out
}
