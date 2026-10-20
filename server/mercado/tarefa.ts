import type { Mercado, Quem } from "./consulta.js"
import { coletarEGravar, type Plataforma } from "./anuncios.js"
import { lerAuditoria } from "./auditoria.js"
import { noticias, posicaoNoGoogle, volumes } from "./seo.js"
import { assinatura, buscarPagina, lerPagina, ultimosDoBlog } from "./web.js"

// O job diário do Mercado (PD-112 · PD-115), chamado pelo Supabase Cron às 02:30 de Brasília com o CRON_SECRET:
//   1. anúncios     coleta de cada anunciante confirmado cuja vez chegou (uma vez por dia), com os criativos novos
//   2. acompanhar   blog dos concorrentes, sites, perfis e notícias monitorados
//   3. posições     as palavras do projeto cuja posição venceu (7 dias), com o volume
//   4. auditorias   as que estavam na fila da DataForSEO e terminaram
// Tudo dentro do prazo da função e do limite do mês de cada espaço; o que não coube fica para o dia seguinte.

type Item = { id: string; empresa: string; tipo: "blog" | "site" | "perfil" | "noticia"; alvo: string; assinatura: string | null }

/** Lê um acompanhamento e grava os itens (ou a falha). */
export async function verificarAcompanhamento(m: Mercado, quem: Quem, a: Item): Promise<void> {
  const job = m.job!
  const gravar = (itens: unknown[] | null, sig: string | null, falha: string | null) =>
    job.rpc("mercado_gravar_acompanhamento", { p_id: a.id, p_itens: itens, p_assinatura: sig, p_falha: falha })
  try {
    if (a.tipo === "blog") {
      const itens = await ultimosDoBlog(a.alvo, 5)
      if (itens === null) return void (await gravar(null, null, "Não foi possível abrir o site."))
      if (!itens.length) return void (await gravar([], null, "Não achamos o feed nem o mapa do blog neste endereço."))
      return void (await gravar(itens, null, null))
    }
    if (a.tipo === "noticia") {
      const n = await noticias(m, quem, a.alvo)
      return void (await gravar(n.slice(0, 10), assinatura(n.map((x) => x.url).join("|")), null))
    }
    const p = await buscarPagina(a.alvo)
    if (!p) return void (await gravar(null, null, a.tipo === "perfil" ? "A rede não deixou ler este perfil." : "Não foi possível abrir a página."))
    const l = lerPagina(p)
    const hoje = new Date().toISOString().slice(0, 10)
    const itens = [l.titulo, l.descricao, ...l.secoes.slice(0, 6)].filter((x): x is string => !!x).map((titulo) => ({ titulo, url: p.url, data: hoje }))
    await gravar(itens, assinatura([l.titulo, l.descricao, ...l.secoes].join("|")), null)
  } catch (e) {
    console.error("mercado: acompanhamento", a.id, e instanceof Error ? e.message : e)
    await gravar(null, null, "A leitura falhou; tentamos de novo amanhã.")
  }
}

/** Confere as posições das palavras (de uma empresa ou as vencidas de todas). Devolve quantas conferiu. */
export async function conferirPosicoes(m: Mercado, prazo: number, empresa?: string): Promise<number> {
  const job = m.job!
  const { data } = await job.rpc("mercado_palavras_a_verificar", { p_limite: empresa ? 50 : 300, p_empresa: empresa ?? null })
  const fila = (data ?? []) as { id: string; empresa: string; palavra: string; dominio: string }[]
  const porEmpresa = new Map<string, typeof fila>()
  for (const p of fila) porEmpresa.set(p.empresa, [...(porEmpresa.get(p.empresa) ?? []), p])
  let feitas = 0
  for (const [e, palavras] of porEmpresa) {
    if (Date.now() > prazo) break
    const quem: Quem = { empresa: e }
    const vol = await volumes(m, quem, palavras.map((p) => p.palavra)).catch(() => new Map())
    for (let i = 0; i < palavras.length; i += 5) {
      if (Date.now() > prazo) break
      await Promise.all(
        palavras.slice(i, i + 5).map(async (p) => {
          try {
            const r = await posicaoNoGoogle(m, quem, p.palavra, p.dominio)
            await job.rpc("mercado_gravar_posicao", { p_palavra: p.id, p_posicao: r.posicao, p_url: r.url, p_volume: vol.get(p.palavra)?.volume ?? null })
            feitas++
          } catch (err) {
            console.error("mercado: posição", p.palavra, err instanceof Error ? err.message : err)
          }
        }),
      )
    }
  }
  return feitas
}

/** Lê as auditorias da fila; a que passou de 24 h sem terminar vira erro. */
export async function conferirAuditorias(m: Mercado, empresa?: string): Promise<number> {
  const job = m.job!
  const { data } = await job.rpc("mercado_auditorias_rodando", { p_empresa: empresa ?? null })
  let prontas = 0
  for (const a of (data ?? []) as { id: string; empresa: string; tarefa: string | null; dominio: string; iniciadaEm: string }[]) {
    const quem: Quem = { empresa: a.empresa }
    try {
      if (!a.tarefa) throw new Error("sem tarefa")
      const r = await lerAuditoria(m, quem, a.tarefa, a.dominio)
      if (r) {
        await job.rpc("mercado_gravar_auditoria", { p_auditoria: a.id, p_estado: "ok", p_resumo: r.resumo, p_paginas: r.paginas, p_falha: null })
        prontas++
      } else if (Date.now() - new Date(a.iniciadaEm).getTime() > 24 * 3_600_000) {
        await job.rpc("mercado_gravar_auditoria", { p_auditoria: a.id, p_estado: "erro", p_resumo: null, p_paginas: null, p_falha: "A auditoria não terminou em 24 horas." })
      }
    } catch (e) {
      console.error("mercado: auditoria", a.id, e instanceof Error ? e.message : e)
      if (Date.now() - new Date(a.iniciadaEm).getTime() > 24 * 3_600_000) {
        await job.rpc("mercado_gravar_auditoria", { p_auditoria: a.id, p_estado: "erro", p_resumo: null, p_paginas: null, p_falha: "A auditoria falhou." })
      }
    }
  }
  return prontas
}

export async function rodarMercado(m: Mercado, prazo: number) {
  const job = m.job!
  const feito = { anunciantes: 0, anuncios: 0, criativos: 0, acompanhamentos: 0, posicoes: 0, auditorias: 0, cacheLimpo: 0 }
  const temTempo = () => Date.now() < prazo

  if (m.configurado.anuncios) {
    const { data } = await job.rpc("mercado_anunciantes_a_coletar", { p_limite: 40 })
    for (const a of (data ?? []) as { id: string; plataforma: Plataforma; idExterno: string; empresa: string | null }[]) {
      if (!temTempo()) break
      try {
        const r = await coletarEGravar(m, { empresa: a.empresa }, a)
        feito.anunciantes++
        feito.anuncios += r.anuncios
        feito.criativos += r.criativos
      } catch (e) {
        console.error("mercado: coleta", a.id, e instanceof Error ? e.message : e)
      }
    }
  }

  const { data: fila } = await job.rpc("mercado_acompanhamentos_a_verificar", { p_limite: 60 })
  for (const a of (fila ?? []) as Item[]) {
    if (!temTempo()) break
    if (a.tipo === "noticia" && !m.configurado.seo) continue
    await verificarAcompanhamento(m, { empresa: a.empresa }, a)
    feito.acompanhamentos++
  }

  if (m.configurado.seo && temTempo()) {
    feito.posicoes = await conferirPosicoes(m, prazo)
    feito.auditorias = await conferirAuditorias(m)
  }

  const { data: limpos } = await job.rpc("mercado_limpar_cache")
  feito.cacheLimpo = Number(limpos ?? 0)
  return feito
}
