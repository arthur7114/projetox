import { createContext, useContext } from "react"

// De onde vem o vídeo do criativo para tocar mudo no cartão (PD-160 · direção visual de 20/10 › 3.5): o app logado
// passa a busca (pela API, com a sessão); fora dele (o link público do dashboard), não há busca e o cartão fica na
// miniatura.

export type BuscarVideo = (anuncio: string) => Promise<string | null>

export const VideoDoCriativo = createContext<BuscarVideo | null>(null)

export const useVideoDoCriativo = () => useContext(VideoDoCriativo)
