import type { Ambiente } from "../ambiente.js"
import { bancoDoJob } from "../banco.js"
import { criarCofre } from "../fontes/cofre.js"

// O vídeo de um anúncio: para a transcrição na análise do criativo (PD-155), só quando a IA do espaço assiste vídeo (o
// Gemini pelo OpenRouter), até 3 minutos; e para o cartão do criativo tocar mudo ao passar o mouse (PD-160), de
// qualquer duração. O endereço vem da Graph API da Meta, com o token da conexão (cifrado no cofre, lido com a chave
// secreta depois de a rota conferir pela sessão que a pessoa é da empresa) e expira. Qualquer falha volta nulo: a
// análise segue com a imagem e o texto, e o cartão fica na miniatura.

const MAXIMO_EM_SEGUNDOS = 180

export async function videoDoAnuncio(ambiente: Ambiente, empresa: string, criativoMetaId: string | null, maximoEmSegundos: number | null = MAXIMO_EM_SEGUNDOS): Promise<string | null> {
  const fontes = ambiente.fontes
  if (!fontes?.meta || !criativoMetaId || !/^\d{1,40}$/.test(criativoMetaId)) return null
  try {
    const job = bancoDoJob(ambiente, fontes.chaveSecreta)
    const { data: conexoes } = await job.rpc("fonte_conexao", { p_empresa: empresa, p_fonte: "meta_ads" })
    const conexao = (conexoes as { id: string }[] | null)?.[0]
    if (!conexao) return null
    const { data: tokens } = await job.rpc("fonte_token", { p_conexao: conexao.id })
    const guardado = (tokens as { cifrado: string | null; expira_em: string | null }[] | null)?.[0]
    if (!guardado?.cifrado || (guardado.expira_em && Date.parse(guardado.expira_em) <= Date.now())) return null
    const token = criarCofre(fontes.chaveDosTokens).decifrar(guardado.cifrado)
    const graph = `${fontes.meta.graphUrl}/${fontes.meta.versao}`
    const pedir = async <T>(caminho: string, campos: string): Promise<T | null> => {
      const r = await fetch(`${graph}/${caminho}?${new URLSearchParams({ fields: campos, access_token: token })}`, { signal: AbortSignal.timeout(8000) })
      return r.ok ? ((await r.json()) as T) : null
    }
    const criativo = await pedir<{ video_id?: string; object_story_spec?: { video_data?: { video_id?: string } } }>(criativoMetaId, "video_id,object_story_spec")
    const videoId = criativo?.video_id ?? criativo?.object_story_spec?.video_data?.video_id
    if (!videoId || !/^\d{1,40}$/.test(videoId)) return null
    const video = await pedir<{ source?: string; length?: number }>(videoId, "source,length")
    if (!video?.source || !/^https:\/\//.test(video.source) || (maximoEmSegundos !== null && (video.length ?? 0) > maximoEmSegundos)) return null
    return video.source
  } catch (e) {
    console.error("criativos: vídeo", e instanceof Error ? e.message : e)
    return null
  }
}
