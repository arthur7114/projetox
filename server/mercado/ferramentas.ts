import { createTool } from "@mastra/core/tools"
import type { SupabaseClient } from "@supabase/supabase-js"
import { z } from "zod"

import type { Mercado } from "./consulta.js"
import { ErroDoMercado } from "./consulta.js"
import { dominioLimpo, palavrasDoDominio, visaoDoDominio } from "./seo.js"

// Ferramentas do Mercado para a IA (PD-116), as mesmas para o Copiloto do Perguntar à IA e para os agentes que
// planejam, escrevem ou analisam criativo: os concorrentes da empresa (com o dossiê), os anúncios deles nas três
// bibliotecas e o SEO de um domínio no Google Brasil. Os concorrentes e os anúncios saem do banco com a sessão de quem
// conversa (o banco confere a empresa); o SEO passa pelo cache e pelo limite do mês do espaço, como na tela.

export const TITULOS_DO_MERCADO: Record<string, string> = {
  concorrentes: "Concorrentes",
  anuncios_dos_concorrentes: "Anúncios dos concorrentes",
  seo_de_dominio: "SEO no Google",
}

const TEXTO_DO_ERRO: Record<string, string> = {
  mercado_sem_configuracao: "A consulta de SEO ainda não está configurada nesta plataforma.",
  limite_do_mes: "O limite de consultas de mercado do mês acabou neste espaço.",
  fornecedor_indisponivel: "A fonte de SEO não respondeu agora.",
  fornecedor_sem_saldo: "A fonte de SEO está sem saldo.",
  fornecedor_nao_verificado: "A conta da plataforma na fonte de SEO ainda não foi verificada.",
  fornecedor_recusou: "A fonte de SEO recusou o acesso da plataforma.",
}

type Concorrente = { id: string; nome: string; dominio: string; resumo: string | null; anuncios: { ativos: number; novos7d: number; formatoMaisUsado: string | null } }

export function ferramentasDoMercado(banco: SupabaseClient, mercado: Mercado | null, p: { empresa: string; pessoa?: string | null }) {
  const lerConcorrentes = async (): Promise<{ dominio: string | null; concorrentes: Concorrente[] }> => {
    const { data, error } = await banco.rpc("mercado_da_empresa", { p_empresa: p.empresa })
    if (error) throw new Error(error.message)
    const d = data as { projeto: { dominio: string } | null; concorrentes: Concorrente[] }
    return { dominio: d.projeto?.dominio ?? null, concorrentes: d.concorrentes ?? [] }
  }

  const concorrentes = createTool({
    id: "concorrentes",
    title: TITULOS_DO_MERCADO.concorrentes,
    description: "Os concorrentes que a empresa acompanha em Mercado › Concorrentes: nome, domínio, o resumo do dossiê e os anúncios ativos e novos em 7 dias. Também diz o site da empresa.",
    inputSchema: z.object({}),
    execute: async () => {
      const r = await lerConcorrentes()
      return {
        resumo: { concorrentes: r.concorrentes.length, "site da empresa": r.dominio ?? "sem projeto" },
        siteDaEmpresa: r.dominio,
        concorrentes: r.concorrentes.map((c) => ({ id: c.id, nome: c.nome, dominio: c.dominio, dossie: c.resumo, anuncios: c.anuncios })),
      }
    },
  })

  const anuncios_dos_concorrentes = createTool({
    id: "anuncios_dos_concorrentes",
    title: TITULOS_DO_MERCADO.anuncios_dos_concorrentes,
    description:
      "Os anúncios que os concorrentes estão veiculando agora (Meta, Google e LinkedIn, coletados todo dia nas bibliotecas públicas), dos mais novos para os mais antigos: texto, título, chamada, formato, onde roda, desde quando e o link. Sem gasto nem alcance (as bibliotecas não mostram no Brasil). Um concorrente só com \"concorrente\" (o id de concorrentes).",
    inputSchema: z.object({
      concorrente: z.string().uuid().optional(),
      plataforma: z.enum(["meta", "google", "linkedin"]).optional(),
      formato: z.enum(["imagem", "video", "carrossel", "texto"]).optional(),
      incluirEncerrados: z.boolean().default(false),
    }),
    execute: async ({ concorrente, plataforma, formato, incluirEncerrados }) => {
      const { data, error } = await banco.rpc("anuncios_dos_concorrentes", {
        p_empresa: p.empresa,
        p_concorrente: concorrente ?? null,
        p_plataforma: plataforma ?? null,
        p_formato: formato ?? null,
        p_so_ativos: !incluirEncerrados,
        p_limite: 40,
        p_antes: null,
      })
      if (error) throw new Error(error.message)
      type A = { concorrente: { nome: string }; pagina: { plataforma: string; nome: string }; formato: string; ativo: boolean; plataformas: string[]; titulo: string | null; texto: string | null; chamada: string | null; link: string | null; inicio: string | null; primeiraVez: string; saiuEm: string | null }
      const lista = ((data ?? []) as A[]).map((a) => ({
        concorrente: a.concorrente.nome,
        pagina: `${a.pagina.nome} (${a.pagina.plataforma})`,
        formato: a.formato,
        ativo: a.ativo,
        ondeRoda: a.plataformas,
        titulo: a.titulo,
        texto: a.texto?.slice(0, 600) ?? null,
        chamada: a.chamada,
        link: a.link,
        // Sem a data de início (o LinkedIn não diz), só o dia em que a coleta viu o anúncio pela primeira vez (L-028).
        noArDesde: a.inicio,
        vistoPelaPrimeiraVez: a.primeiraVez.slice(0, 10),
        saiuEm: a.saiuEm?.slice(0, 10) ?? null,
      }))
      return { resumo: { "anúncios": lista.length, concorrentes: new Set(lista.map((x) => x.concorrente)).size }, anuncios: lista }
    },
  })

  const seo_de_dominio = createTool({
    id: "seo_de_dominio",
    title: TITULOS_DO_MERCADO.seo_de_dominio,
    description:
      "O SEO de um site no Google Brasil (estimativa da DataForSEO, como o Ubersuggest): tráfego orgânico por mês, palavras-chave, autoridade, backlinks, as páginas e as palavras que mais trazem visita. Sirva para o site da empresa ou de um concorrente (o domínio, sem https).",
    inputSchema: z.object({ dominio: z.string().max(253), palavras: z.number().int().min(5).max(50).default(20) }),
    execute: async ({ dominio, palavras }) => {
      const alvo = dominioLimpo(dominio)
      if (!alvo) return { erro: "Domínio inválido: use só o domínio, como exemplo.com.br." }
      if (!mercado) return { erro: TEXTO_DO_ERRO.mercado_sem_configuracao }
      // Só domínio da empresa ou de concorrente cadastrado: o limite do mês é do espaço.
      const r = await lerConcorrentes()
      if (alvo !== r.dominio && !r.concorrentes.some((c) => c.dominio === alvo)) {
        return { erro: "Consulto o SEO do site da empresa e dos concorrentes cadastrados em Mercado › Concorrentes." }
      }
      try {
        const quem = { empresa: p.empresa, pessoa: p.pessoa ?? null }
        const [v, k] = await Promise.all([visaoDoDominio(mercado, quem, alvo), palavrasDoDominio(mercado, quem, alvo, palavras)])
        return {
          resumo: { "domínio": alvo, "tráfego orgânico/mês": v.trafegoOrganico, "palavras-chave": v.palavrasOrganicas },
          dominio: alvo,
          trafegoOrganicoMensal: v.trafegoOrganico,
          palavrasOrganicas: v.palavrasOrganicas,
          autoridade: v.autoridade,
          backlinks: v.backlinks,
          posicoes: v.posicoes,
          ultimosMeses: v.historico.slice(-6).map((h) => ({ mes: h.mes, trafego: h.organico, palavras: h.palavras })),
          paginas: v.principaisPaginas,
          palavras: k.palavras.map((x) => ({ palavra: x.palavra, posicao: x.posicao, volume: x.volume, visitas: x.visitas, cpcEmReais: x.cpc, url: x.url })),
        }
      } catch (e) {
        if (e instanceof ErroDoMercado) return { erro: TEXTO_DO_ERRO[e.codigo] }
        throw e
      }
    },
  })

  return { concorrentes, anuncios_dos_concorrentes, seo_de_dominio }
}

/** Os agentes do catálogo que ganham as ferramentas do Mercado (planejar, escrever e analisar criativo e oferta). */
export const AGENTES_COM_MERCADO = new Set(["campaign-plan", "media-plan", "content-plan", "offer-review", "creative", "content", "growth-plan", "marketing-plan", "campaign-deck", "creative-variations", "exec-diagnosis"])
