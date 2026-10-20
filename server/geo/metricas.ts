import { MOTORES, type Motor } from "./motores.js"

// As métricas do Monitor de GEO/AEO (PD-121), calculadas das respostas guardadas (`geo_resultados`). Sem posição média
// ("não existe posição", reunião de 19/10): a menção não guarda a ordem. As definições seguem as do mercado (Peec):
//
//   presença       respostas que citam a marca ÷ respostas com texto
//   participação   aparições da marca ÷ aparições de todas as marcas acompanhadas (cada marca conta uma vez por resposta)
//   fontes         os domínios e páginas que as respostas citam, de quem são, e em quantas respostas a marca é a fonte
//   evolução       a presença por rodada, em cada IA
//   por pergunta   em cada IA, aparece ou não aparece, e quem aparece
//
// A resposta "sem_resposta" (o Google não mostrou IA para a pergunta) não entra no denominador: a tela diz quantas foram.

export type MencaoGuardada = { marca: string | null; nome: string; recomendada: boolean; tom: "positivo" | "neutro" | "negativo" }
export type CitacaoGuardada = { url: string; dominio: string; titulo: string | null; marca: string | null }
export type RespostaGuardada = {
  id: string
  pergunta: string | null
  texto: string
  tema: string | null
  motor: Motor
  estado: "preparada" | "aguardando" | "recebida" | "extraida" | "sem_resposta" | "erro"
  mencoes: MencaoGuardada[]
  citacoes: CitacaoGuardada[]
}
export type Recomendacao = { titulo: string; porque: string; acao: string }
export type RodadaGuardada = {
  id: string
  por: "agenda" | "pessoa"
  estado: "coletando" | "analisando" | "pronta"
  criadaEm: string
  concluidaEm: string | null
  recomendacoes: Recomendacao[] | null
  respostas: RespostaGuardada[]
}
export type MarcaDoMonitor = { id: string; tipo: "propria" | "concorrente"; nome: string; apelidos: string[]; dominios: string[] }
export type PerguntaDoMonitor = { id: string; tema: string | null; texto: string; ativa: boolean }

export type Taxa = { valor: number | null; base: number }
export type EstadoNaPergunta = "aparece" | "nao_aparece" | "sem_resposta" | "erro" | "coletando"

export type Painel = {
  rodada: { id: string; em: string; estado: RodadaGuardada["estado"] }
  anterior: { id: string; em: string } | null
  presenca: Taxa & { anterior: number | null }
  participacao: Taxa & { anterior: number | null }
  fontes: { dominios: number; respostasComVoce: number; respostasComFonte: number }
  respostas: { validas: number; semIa: number; total: number }
  porMotor: { motor: Motor; presenca: Taxa; anterior: number | null; semIa: number }[]
  evolucao: { rodada: string; em: string; todas: number | null; porMotor: Partial<Record<Motor, number | null>> }[]
  marcas: { id: string | null; nome: string; tipo: "propria" | "concorrente" | "outra"; presenca: number; participacao: number | null; recomendada: number; respostas: number }[]
  perguntas: {
    id: string | null
    texto: string
    tema: string | null
    motores: Partial<Record<Motor, { estado: EstadoNaPergunta; resposta: string; quem: string[] }>>
  }[]
  dominios: {
    dominio: string
    respostas: number
    marca: { id: string; nome: string; tipo: "propria" | "concorrente" } | null
    paginas: { url: string; titulo: string | null; respostas: number }[]
  }[]
  recomendacoes: { itens: Recomendacao[]; origem: "ia" | "regra" }
}

const pct = (n: number, d: number) => (d > 0 ? (100 * n) / d : null)
const comTexto = (r: RespostaGuardada) => r.estado === "extraida"

function presencaDe(respostas: RespostaGuardada[], propria: string | null): Taxa {
  const validas = respostas.filter(comTexto)
  const com = propria ? validas.filter((r) => r.mencoes.some((m) => m.marca === propria)).length : 0
  return { valor: pct(com, validas.length), base: validas.length }
}

function participacaoDe(respostas: RespostaGuardada[], propria: string | null, acompanhadas: Set<string>): Taxa {
  let todas = 0
  let dela = 0
  for (const r of respostas.filter(comTexto)) {
    const marcas = new Set(r.mencoes.map((m) => m.marca).filter((m): m is string => !!m && acompanhadas.has(m)))
    todas += marcas.size
    if (propria && marcas.has(propria)) dela += 1
  }
  return { valor: pct(dela, todas), base: todas }
}

/** As recomendações por regra, quando a IA não escreveu as da rodada. Até 4, das mais fortes para as mais fracas. */
export function recomendacoesPorRegra(p: Omit<Painel, "recomendacoes">, propria: MarcaDoMonitor | undefined): Recomendacao[] {
  const itens: Recomendacao[] = []
  const nome = propria?.nome ?? "sua marca"
  const ausentes = p.perguntas.filter((q) => {
    const estados = Object.values(q.motores)
    return estados.some((m) => m.estado === "nao_aparece" && m.quem.length > 0) && !estados.some((m) => m.estado === "aparece")
  })
  if (ausentes.length) {
    const q = ausentes[0]
    const quem = [...new Set(Object.values(q.motores).flatMap((m) => m.quem))].slice(0, 3).join(", ")
    itens.push({
      titulo: `Responda a "${q.texto.slice(0, 70)}${q.texto.length > 70 ? "…" : ""}"`,
      porque: `${ausentes.length === 1 ? "Nesta pergunta" : `Nesta e em mais ${ausentes.length - 1} perguntas`} as IAs citam ${quem} e não citam ${nome}.`,
      acao: "Publique no site uma página que responda a pergunta de forma direta, com dados e comparação honesta.",
    })
  }
  const semVoce = p.dominios.filter((d) => d.marca?.tipo !== "propria" && d.respostas >= 2)
  if (semVoce.length) {
    const d = semVoce[0]
    itens.push({
      titulo: `Esteja em ${d.dominio}`,
      porque: `É a fonte que as IAs mais citam (${d.respostas} respostas) e ${nome} não aparece por lá.`,
      acao: d.marca ? `É um site de ${d.marca.nome}: veja o que ele publica que o seu site ainda não responde.` : "Busque uma menção, avaliação ou artigo nesse site.",
    })
  }
  const fraco = [...p.porMotor].filter((m) => m.presenca.base > 0 && (m.presenca.valor ?? 0) < 25).sort((a, b) => (a.presenca.valor ?? 0) - (b.presenca.valor ?? 0))[0]
  if (fraco) {
    itens.push({
      titulo: `Melhore a presença no ${ROTULO[fraco.motor]}`,
      porque: `${nome} aparece em ${Math.round(fraco.presenca.valor ?? 0)}% das respostas dele, o menor número entre as IAs.`,
      acao: fraco.motor.startsWith("google") ? "O Google com IA lê as páginas que já ranqueiam: reforce o SEO das páginas que respondem a essas perguntas." : "Ganhe citações em sites que as IAs usam de fonte (guias, comparativos, imprensa) e mantenha o site claro sobre o que você oferece.",
    })
  }
  if (p.fontes.respostasComVoce === 0 && p.respostas.validas > 0) {
    itens.push({
      titulo: "Faça o seu site virar fonte",
      porque: "Nenhuma resposta citou uma página sua como fonte.",
      acao: "Crie páginas de perguntas frequentes e comparativos com respostas curtas e diretas, que a IA consiga citar.",
    })
  }
  return itens.slice(0, 4)
}

export const ROTULO: Record<Motor, string> = { chatgpt: "ChatGPT", gemini: "Gemini", google_resumo: "visão geral do Google", google_modo_ia: "Modo IA do Google" }

/** O painel da rodada mais recente com resultado, comparada com a anterior. Nulo sem rodada com resultado. */
export function montarPainel(rodadas: RodadaGuardada[], marcas: MarcaDoMonitor[], perguntas: PerguntaDoMonitor[]): Painel | null {
  // A rodada que ainda coleta não entra: a presença de meia coleta engana (a tela mostra o andamento à parte).
  const comResultado = rodadas.filter((r) => r.estado !== "coletando")
  const atual = comResultado.at(-1)
  if (!atual) return null
  const anterior = comResultado.length > 1 ? comResultado.at(-2)! : null
  const propria = marcas.find((m) => m.tipo === "propria")
  const idPropria = propria?.id ?? null
  const acompanhadas = new Set(marcas.map((m) => m.id))
  const marcaPorId = new Map(marcas.map((m) => [m.id, m]))
  const rs = atual.respostas
  const validas = rs.filter(comTexto)

  const presenca = presencaDe(rs, idPropria)
  const participacao = participacaoDe(rs, idPropria, acompanhadas)

  const porMotor = MOTORES.filter((m) => rs.some((r) => r.motor === m)).map((motor) => {
    const doMotor = rs.filter((r) => r.motor === motor)
    return {
      motor,
      presenca: presencaDe(doMotor, idPropria),
      anterior: anterior ? presencaDe(anterior.respostas.filter((r) => r.motor === motor), idPropria).valor : null,
      semIa: doMotor.filter((r) => r.estado === "sem_resposta").length,
    }
  })

  const evolucao = comResultado.map((r) => ({
    rodada: r.id,
    em: r.criadaEm,
    todas: presencaDe(r.respostas, idPropria).valor,
    porMotor: Object.fromEntries(MOTORES.filter((m) => r.respostas.some((x) => x.motor === m)).map((m) => [m, presencaDe(r.respostas.filter((x) => x.motor === m), idPropria).valor])),
  }))

  // Quem aparece: as acompanhadas sempre; as outras, as que aparecem em pelo menos duas respostas (até 10 no total).
  const contagem = new Map<string, { id: string | null; nome: string; respostas: number; recomendada: number }>()
  for (const r of validas) {
    const vistas = new Set<string>()
    for (const m of r.mencoes) {
      const chave = m.marca ?? `nome:${m.nome.toLowerCase()}`
      if (vistas.has(chave)) continue
      vistas.add(chave)
      const c = contagem.get(chave) ?? { id: m.marca, nome: m.marca ? (marcaPorId.get(m.marca)?.nome ?? m.nome) : m.nome, respostas: 0, recomendada: 0 }
      c.respostas += 1
      if (m.recomendada) c.recomendada += 1
      contagem.set(chave, c)
    }
  }
  for (const m of marcas) if (!contagem.has(m.id)) contagem.set(m.id, { id: m.id, nome: m.nome, respostas: 0, recomendada: 0 })
  const totalAcompanhadas = [...contagem.values()].filter((c) => c.id).reduce((a, c) => a + c.respostas, 0)
  const listaDeMarcas = [...contagem.values()]
    .filter((c) => c.id || c.respostas >= 2)
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      tipo: (c.id ? marcaPorId.get(c.id)?.tipo : "outra") ?? ("outra" as const),
      presenca: pct(c.respostas, validas.length) ?? 0,
      participacao: c.id ? pct(c.respostas, totalAcompanhadas) : null,
      recomendada: c.recomendada,
      respostas: c.respostas,
    }))
    .sort((a, b) => (a.tipo === "propria" ? -1 : b.tipo === "propria" ? 1 : b.respostas - a.respostas))
    .slice(0, 10)

  // A tabela segue as perguntas da rodada (o texto daquele dia); a pergunta excluída fica com o texto guardado.
  const porPergunta = new Map<string, Painel["perguntas"][number]>()
  const temaAtual = new Map(perguntas.map((q) => [q.id, q.tema]))
  for (const r of rs) {
    const chave = r.pergunta ?? `texto:${r.texto}`
    const linha = porPergunta.get(chave) ?? { id: r.pergunta, texto: r.texto, tema: r.tema, motores: {} }
    const estado: EstadoNaPergunta =
      r.estado === "extraida" ? (idPropria && r.mencoes.some((m) => m.marca === idPropria) ? "aparece" : "nao_aparece")
      : r.estado === "sem_resposta" ? "sem_resposta"
      : r.estado === "erro" ? "erro"
      : "coletando"
    const quem = [...new Set(r.mencoes.filter((m) => m.marca !== idPropria).map((m) => (m.marca ? (marcaPorId.get(m.marca)?.nome ?? m.nome) : m.nome)))].slice(0, 6)
    linha.motores[r.motor] = { estado, resposta: r.id, quem }
    if (r.pergunta && temaAtual.has(r.pergunta) && !linha.tema) linha.tema = r.tema
    porPergunta.set(chave, linha)
  }

  // Fontes: domínio → respostas e páginas.
  const dominios = new Map<string, { dominio: string; respostas: Set<string>; marca: string | null; paginas: Map<string, { url: string; titulo: string | null; respostas: Set<string> }> }>()
  let comVoce = 0
  let comFonte = 0
  for (const r of rs.filter((x) => x.estado === "extraida" || x.estado === "recebida")) {
    if (r.citacoes.length) comFonte += 1
    if (idPropria && r.citacoes.some((c) => c.marca === idPropria)) comVoce += 1
    for (const c of r.citacoes) {
      const d = dominios.get(c.dominio) ?? { dominio: c.dominio, respostas: new Set(), marca: c.marca, paginas: new Map() }
      d.respostas.add(r.id)
      const p = d.paginas.get(c.url) ?? { url: c.url, titulo: c.titulo, respostas: new Set() }
      p.respostas.add(r.id)
      d.paginas.set(c.url, p)
      dominios.set(c.dominio, d)
    }
  }
  const listaDeDominios = [...dominios.values()]
    .map((d) => {
      const m = d.marca ? marcaPorId.get(d.marca) : undefined
      return {
        dominio: d.dominio,
        respostas: d.respostas.size,
        marca: m ? { id: m.id, nome: m.nome, tipo: m.tipo } : null,
        paginas: [...d.paginas.values()].map((p) => ({ url: p.url, titulo: p.titulo, respostas: p.respostas.size })).sort((a, b) => b.respostas - a.respostas).slice(0, 5),
      }
    })
    .sort((a, b) => b.respostas - a.respostas)
    .slice(0, 20)

  const semRecomendacao: Omit<Painel, "recomendacoes"> = {
    rodada: { id: atual.id, em: atual.criadaEm, estado: atual.estado },
    anterior: anterior ? { id: anterior.id, em: anterior.criadaEm } : null,
    presenca: { ...presenca, anterior: anterior ? presencaDe(anterior.respostas, idPropria).valor : null },
    participacao: { ...participacao, anterior: anterior ? participacaoDe(anterior.respostas, idPropria, acompanhadas).valor : null },
    fontes: { dominios: dominios.size, respostasComVoce: comVoce, respostasComFonte: comFonte },
    respostas: { validas: validas.length, semIa: rs.filter((r) => r.estado === "sem_resposta").length, total: rs.length },
    porMotor,
    evolucao,
    marcas: listaDeMarcas,
    perguntas: [...porPergunta.values()],
    dominios: listaDeDominios,
  }
  const daIa = atual.recomendacoes?.filter((x) => x?.titulo) ?? []
  return {
    ...semRecomendacao,
    recomendacoes: daIa.length ? { itens: daIa.slice(0, 5), origem: "ia" } : { itens: recomendacoesPorRegra(semRecomendacao, propria), origem: "regra" },
  }
}
