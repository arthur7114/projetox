import { z } from "zod"

import { escrever } from "../ia/leituras.js"
import { custoEmUsd, registrarUso, type IaPronta } from "../ia/modelo.js"
import { VOZ } from "../ia/textos.js"
import type { Mercado, Quem } from "./consulta.js"
import { palavrasDoDominio, visaoDoDominio } from "./seo.js"
import { buscarPagina, lerPagina } from "./web.js"

// O dossiê do concorrente (PD-112): a IA lê o site dele (título, descrição, seções e texto da página inicial) e os
// números de SEO (tráfego, palavras que mais trazem visita) e escreve o que um gestor de marketing quer saber antes de
// competir. Roda com a IA do espaço (a chave da pessoa, PD-088), sem crédito; o custo entra na medição do Mercado.

const Dossie = z.object({
  resumo: z.string().describe("O que a empresa faz e para quem, em 2 frases. Até 320 caracteres."),
  publico: z.string().describe("Quem é o cliente-alvo, como o site dá a entender. Até 240 caracteres."),
  oferta: z.string().describe("Os principais produtos, serviços ou planos e como são vendidos (preço, teste, demonstração), se o site disser. Até 320 caracteres."),
  diferenciais: z.array(z.string()).describe("Até 5 argumentos que o concorrente usa para se diferenciar, cada um com até 120 caracteres."),
  temas: z.array(z.string()).describe("Até 6 temas em que o concorrente aparece no Google ou escreve, pelas palavras-chave e pelo site. Até 60 caracteres cada."),
  tom: z.string().describe("O tom de voz da comunicação, em poucas palavras. Até 120 caracteres."),
  pontosFracos: z.array(z.string()).describe("Até 4 brechas que a empresa pode explorar (o que falta no site, no SEO ou na oferta), ditas como possibilidade. Até 160 caracteres cada."),
})

export type DossieDoConcorrente = z.infer<typeof Dossie> & { fontes: string[] }

const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

export async function escreverDossie(m: Mercado, ia: IaPronta, quem: Quem, c: { nome: string; dominio: string }, empresa: { nome: string; segmento: string | null }): Promise<DossieDoConcorrente | null> {
  const [pagina, visao, palavras] = await Promise.all([
    buscarPagina(`https://${c.dominio}`),
    m.configurado.seo ? visaoDoDominio(m, quem, c.dominio).catch(() => null) : Promise.resolve(null),
    m.configurado.seo ? palavrasDoDominio(m, quem, c.dominio, 30).catch(() => null) : Promise.resolve(null),
  ])
  const site = pagina ? lerPagina(pagina) : null
  if (!site && !visao) return null
  const contexto = {
    concorrente: c,
    site: site ? { titulo: site.titulo, descricao: site.descricao, secoes: site.secoes, texto: site.texto.slice(0, 5000) } : "não foi possível ler o site",
    seo: visao
      ? {
          trafegoOrganicoMensal: visao.trafegoOrganico,
          palavrasOrganicas: visao.palavrasOrganicas,
          autoridade: visao.autoridade,
          backlinks: visao.backlinks,
          paginasQueMaisTrazemVisita: visao.principaisPaginas,
        }
      : "sem dado de SEO",
    palavrasQueMaisTrazemVisita: palavras?.palavras.slice(0, 30).map((p) => ({ palavra: p.palavra, posicao: p.posicao, volume: p.volume })) ?? [],
  }
  const sistema = [
    "Você escreve o dossiê de um concorrente para o time de marketing de uma empresa brasileira, na The Growth.",
    `A empresa: ${empresa.nome}${empresa.segmento ? ` (${empresa.segmento})` : ""}. O concorrente é ${c.nome} (${c.dominio}).`,
    "Você recebe o que o site do concorrente diz e os números de SEO dele no Google Brasil. Use só isso: o que não está no material vira 'O site não diz'.",
    "Entregue chamando a ferramenta escrever_dossie uma vez.",
    VOZ,
  ].join("\n")
  const r = await escrever(ia, "escrever_dossie", "Entrega o dossiê do concorrente.", Dossie, sistema, JSON.stringify(contexto))
  await m.registrarIa(quem, custoEmUsd(r.uso, ia.modelo))
  // Também na medição da IA, com a origem da chave: o uso da reserva da plataforma conta no limite dela (PD-131).
  if (quem.empresa) await registrarUso(m.job, { empresa: quem.empresa, pessoa: quem.pessoa ?? null, funcionalidade: "mercado", modelo: ia.modelo, uso: r.uso, origem: ia.origem })
  if (!r.saida) return null
  const d = r.saida
  return {
    resumo: cortar(d.resumo.trim(), 320),
    publico: cortar(d.publico.trim(), 240),
    oferta: cortar(d.oferta.trim(), 320),
    diferenciais: d.diferenciais.map((x) => cortar(x.trim(), 120)).filter(Boolean).slice(0, 5),
    temas: d.temas.map((x) => cortar(x.trim(), 60)).filter(Boolean).slice(0, 6),
    tom: cortar(d.tom.trim(), 120),
    pontosFracos: d.pontosFracos.map((x) => cortar(x.trim(), 160)).filter(Boolean).slice(0, 4),
    fontes: [site ? `site (${c.dominio})` : null, visao ? "SEO no Google Brasil (DataForSEO)" : null].filter((x): x is string => !!x),
  }
}
