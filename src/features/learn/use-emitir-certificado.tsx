import { useState } from "react"

import { emitirCertificado, textoDoErro, type Formacao } from "@/lib/conta/conteudo"

import { NomeNoCertificado } from "./components/nome-no-certificado"
import { aulasDe } from "./learn-lib"

/**
 * O certificado devido (PD-094): formação publicada, todas as aulas concluídas e nenhum certificado. Acontece quando o
 * perfil não tinha nome na última aula, ou quando a equipe tirou a aula que faltava. `emitir` tenta com o nome do
 * perfil e, sem ele, abre o pedido do nome; `pedirNome` abre direto (a conclusão da aula já disse que falta o nome).
 */
export function useEmitirCertificado(f: Formacao, aoEmitir: () => Promise<void>, avisar: (texto: string) => void) {
  const [pedindoNome, setPedindoNome] = useState(false)
  const [emitindo, setEmitindo] = useState(false)
  const s = aulasDe(f)
  const devido = f.publicada && !f.certificado && s.total > 0 && s.feitas === s.total

  const emitir = async () => {
    if (emitindo) return
    setEmitindo(true)
    const r = await emitirCertificado(f.id)
    setEmitindo(false)
    if (r.ok) return aoEmitir()
    if (r.erro === "nome_obrigatorio") return setPedindoNome(true)
    avisar(textoDoErro(r.erro))
  }

  const dialogo = <NomeNoCertificado formacao={f} open={pedindoNome} onOpenChange={setPedindoNome} onEmitido={aoEmitir} />
  return { devido, emitir, emitindo, pedirNome: () => setPedindoNome(true), dialogo }
}
