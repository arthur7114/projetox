import { useOutletContext } from "react-router"

import type { AgenteNaTela, CatalogoDeAgentes, ConversaNaLista, EstadoDaIaDoAgente } from "@/lib/conta/agentes"
import type { DossieSalvo } from "@/lib/conta/dossie"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

/** O que a moldura do Marketing OS (barra de conversas + área da conversa) entrega às duas telas de dentro. */
export type ValorDoMarketingOs = {
  empresa: EmpresaReal
  catalogo: CatalogoDeAgentes | null
  erroDoCatalogo: string | null
  /** Lê o catálogo de novo (o "Tentar de novo" do erro). */
  lerCatalogo: () => Promise<void>
  ia: EstadoDaIaDoAgente | null
  /** Relê o estado da IA (depois de cada resposta: a reserva da plataforma pode ter acabado · PD-131). */
  lerIa: () => Promise<void>
  /** O dossiê da empresa (PD-129): o contexto que todo agente lê; a tela mostra quando foi atualizado e leva a ele. */
  dossie: DossieSalvo | null
  agenteDe: (id: string | undefined) => AgenteNaTela | undefined
  /** Põe ou atualiza a conversa na barra antes de o servidor gravar: a primeira mensagem, o título gerado. */
  anotarConversa: (c: Pick<ConversaNaLista, "id"> & Partial<ConversaNaLista>) => void
  /** Relê a barra (depois de o servidor gravar a conversa). */
  lerConversas: () => void
  /** No celular, abre a barra de conversas (Sheet). */
  abrirConversas: () => void
  favoritos: string[]
  alternarFavorito: (id: string) => void
}

export const useMarketingOs = () => useOutletContext<ValorDoMarketingOs>()
