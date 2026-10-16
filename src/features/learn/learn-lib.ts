import { enderecoDoArquivo, type Material } from "@/content/materiais"
import { registrarDownload, type Aula, type Formacao, type ResumoDaFormacao } from "@/lib/conta/conteudo"

export type EstadoDaFormacao = "nao-iniciada" | "em-andamento" | "concluida"
export const ROTULO_DO_ESTADO: Record<EstadoDaFormacao, string> = { "nao-iniciada": "não iniciada", "em-andamento": "em andamento", concluida: "concluída" }

export const enderecoDaFormacao = (f: Pick<ResumoDaFormacao, "slug">) => `/learn/${f.slug}`
export const enderecoDaAula = (f: Pick<ResumoDaFormacao, "slug">, a: Pick<Aula, "slug">) => `/learn/${f.slug}/${a.slug}`
/** "Começar" e "Continuar" do catálogo: a formação abre a próxima aula que falta (ela conhece as aulas; o catálogo, não). */
export const enderecoParaContinuar = (f: Pick<ResumoDaFormacao, "slug">) => `/learn/${f.slug}?continuar=1`

/** O estado de uma formação pelo resumo do catálogo. O certificado emitido vale mesmo se a formação ganhou aula depois. */
export function estadoDoResumo(f: ResumoDaFormacao): EstadoDaFormacao {
  if (f.certificado || (f.totalDeAulas > 0 && f.concluidas >= f.totalDeAulas)) return "concluida"
  return f.concluidas > 0 || f.ultimaAula ? "em-andamento" : "nao-iniciada"
}

/** Um verbo por destino: começar e continuar abrem a aula; rever abre a formação. */
export function chamadaDoResumo(f: ResumoDaFormacao) {
  const e = estadoDoResumo(f)
  if (e === "concluida") return { rotulo: "Rever", para: enderecoDaFormacao(f) }
  return { rotulo: e === "nao-iniciada" ? "Começar" : "Continuar", para: enderecoParaContinuar(f) }
}

/** As aulas da formação em ordem, com a próxima que falta e a posição de cada uma. */
export function aulasDe(f: Formacao) {
  const aulas = f.modulos.flatMap((m) => m.aulas)
  const feitas = aulas.filter((a) => a.concluidaEm).length
  const proxima = aulas.find((a) => !a.concluidaEm) ?? null
  const estado: EstadoDaFormacao = f.certificado || (aulas.length > 0 && feitas >= aulas.length) ? "concluida" : feitas > 0 || f.ultimaAula ? "em-andamento" : "nao-iniciada"
  return { aulas, feitas, total: aulas.length, proxima, estado }
}

export function posicaoDaAula(f: Formacao, slug: string) {
  const aulas = f.modulos.flatMap((m) => m.aulas)
  const i = aulas.findIndex((a) => a.slug === slug)
  return { indice: i, numero: i + 1, total: aulas.length, aula: aulas[i] as Aula | undefined, anterior: aulas[i - 1], seguinte: aulas[i + 1] }
}

/**
 * Onde a pessoa parou em cada aula nesta sessão: a formação lida da API pode ser de antes da última posição salva
 * (ir e voltar de aula sem recarregar), e o player retoma do que for mais novo.
 */
export const posicoesDaSessao = new Map<string, number>()

/** Baixa o documento de Processos e registra o "baixado" da pessoa (PD-094). */
export function baixarMaterial(m: Pick<Material, "id" | "arquivo">) {
  const el = document.createElement("a")
  el.href = enderecoDoArquivo(m)
  el.download = m.arquivo
  el.click()
  return registrarDownload(m.id)
}
