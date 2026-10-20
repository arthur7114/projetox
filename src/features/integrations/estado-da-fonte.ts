import { diaCurto, haQuanto, quando, type Conexao } from "@/features/integrations/conexoes-dados"
import { com, type FonteDoCatalogo } from "@/features/integrations/fontes"

// O estado de uma fonte em palavras (PD-055 · PD-122): o rótulo do selo e a linha do frescor ou da falha, para o cartão
// de Integrações e o contexto do Perguntar à IA. Fora do componente por causa do Fast Refresh.

/** Rótulo do `StatusBadge` (PD-055). Autorizada sem conta ainda é "Desconectada" para quem olha. */
const ROTULO: Record<Conexao["estado"], string> = {
  autorizada: "Desconectada",
  primeira_sincronizacao: "Sincronizando",
  ativa: "Ativa",
  erro: "Erro",
  autorizacao_expirada: "Autorização expirada",
  desconectada: "Desconectada",
}
export const rotuloDoEstado = (c: Conexao | undefined) => (c ? ROTULO[c.estado] : "Desconectada")

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** A linha do frescor (ou da falha) e a conta, como a lista de antes dizia (contrato 14). */
export function frescorDa(f: FonteDoCatalogo, c: Conexao | undefined): { linha: string; conta: string | null; atencao: boolean } {
  if (!c || c.estado === "desconectada") return { linha: c?.sincronizadaAte ? `Desconectada. Os dados param em ${diaCurto(c.sincronizadaAte)}.` : `Nenhuma ${f.conta ?? "conta"} conectada.`, conta: null, atencao: false }
  if (c.estado === "autorizada") return { linha: `Falta escolher ${f.conta === "site" ? "o site" : `a ${f.conta}`}.`, conta: null, atencao: true }
  const conta = c.contaNome
  if (c.estado === "primeira_sincronizacao") return { linha: c.sincronizadaAte ? `Importando o histórico, já até ${diaCurto(c.sincronizadaAte)}.` : "Importando o histórico.", conta, atencao: false }
  if (c.estado === "autorizacao_expirada")
    return { linha: c.sincronizadaAte ? `${cap(com(f))} pediu nova autorização. Os dados param em ${diaCurto(c.sincronizadaAte)}.` : `${cap(com(f))} pediu nova autorização. Reconecte para continuar a importação.`, conta, atencao: true }
  if (c.estado === "erro") {
    const falhou = c.falha ? `A última sincronização falhou ${quando(c.falha.em)}.` : "A última sincronização falhou."
    return { linha: c.falha?.novaTentativa ? `${falhou} Nova tentativa ${quando(c.falha.novaTentativa)}.` : falhou, conta, atencao: true }
  }
  return { linha: `Sincronizado ${haQuanto(c.ultimaSincronizacaoEm)}.`, conta, atencao: false }
}

