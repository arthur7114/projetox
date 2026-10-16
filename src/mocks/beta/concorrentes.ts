// Análise competitiva em Beta (PD-087, exceção): dados de exemplo para a pessoa conhecer a área enquanto o
// monitoramento não está ligado. Marca fictícia ("Sua marca") e concorrentes "Marca A/B/C", nunca o nome da empresa
// real; nada aqui é lido de fonte. A tela diz isso na faixa do topo.

export const VOCE = "Sua marca"
export const MARCAS = [VOCE, "Marca A", "Marca B", "Marca C"] as const
export type Marca = (typeof MARCAS)[number]
export const CONCORRENTES = MARCAS.filter((m) => m !== VOCE)

export type Plataforma = "Meta Ads" | "Google Ads"
export type Formato = "Imagem" | "Vídeo" | "Carrossel" | "Texto"
export const PLATAFORMAS: Plataforma[] = ["Meta Ads", "Google Ads"]
export const FORMATOS: Formato[] = ["Imagem", "Vídeo", "Carrossel", "Texto"]

export const TEMAS = ["Frete grátis", "Desconto", "Parcelamento", "Prova social", "Cupom de primeira compra", "Lançamento"] as const
export type Tema = (typeof TEMAS)[number]

export type Anuncio = {
  id: string
  marca: Marca
  plataforma: Plataforma
  formato: Formato
  titulo: string
  texto: string
  /** A oferta do anúncio, quando há. */
  oferta: string | null
  temas: Tema[]
  chamada: string
  /** Há quantos dias está no ar. */
  diasNoAr: number
}

export const anuncios: Anuncio[] = [
  { id: "a1", marca: "Marca A", plataforma: "Meta Ads", formato: "Vídeo", titulo: "Coleção de verão chegou", texto: "Peças leves para os dias quentes. Frete grátis para todo o Brasil acima de R$\u00a0199.", oferta: "Frete grátis acima de R$\u00a0199", temas: ["Frete grátis", "Lançamento"], chamada: "Comprar agora", diasNoAr: 3 },
  { id: "a2", marca: "Marca A", plataforma: "Meta Ads", formato: "Carrossel", titulo: "Mais vendidos da semana", texto: "Os favoritos de quem já comprou, com nota média 4,8.", oferta: null, temas: ["Prova social"], chamada: "Ver produtos", diasNoAr: 21 },
  { id: "a3", marca: "Marca A", plataforma: "Google Ads", formato: "Texto", titulo: "Loja oficial com frete grátis", texto: "Entrega em até 3 dias úteis nas capitais. Troca grátis em 30 dias.", oferta: "Frete grátis", temas: ["Frete grátis"], chamada: "Visitar loja", diasNoAr: 64 },
  { id: "a4", marca: "Marca A", plataforma: "Meta Ads", formato: "Imagem", titulo: "10% na primeira compra", texto: "Use o cupom BEMVINDO e ganhe 10% no primeiro pedido.", oferta: "10% com cupom", temas: ["Cupom de primeira compra", "Desconto"], chamada: "Pegar cupom", diasNoAr: 38 },
  { id: "a5", marca: "Marca A", plataforma: "Meta Ads", formato: "Vídeo", titulo: "Bastidores da coleção", texto: "Como cada peça é feita, do desenho à costura.", oferta: null, temas: ["Lançamento"], chamada: "Saiba mais", diasNoAr: 5 },
  { id: "a6", marca: "Marca A", plataforma: "Google Ads", formato: "Imagem", titulo: "Até 6x sem juros", texto: "Toda a loja em até 6 vezes sem juros no cartão.", oferta: "6x sem juros", temas: ["Parcelamento"], chamada: "Comprar", diasNoAr: 47 },
  { id: "b1", marca: "Marca B", plataforma: "Meta Ads", formato: "Imagem", titulo: "Semana de ofertas: 30% de desconto", texto: "Seleção com 30% de desconto só até domingo.", oferta: "30% de desconto", temas: ["Desconto"], chamada: "Aproveitar", diasNoAr: 2 },
  { id: "b2", marca: "Marca B", plataforma: "Meta Ads", formato: "Carrossel", titulo: "30% de desconto em 40 produtos", texto: "Arraste para ver os produtos da semana de ofertas.", oferta: "30% de desconto", temas: ["Desconto"], chamada: "Comprar agora", diasNoAr: 2 },
  { id: "b3", marca: "Marca B", plataforma: "Meta Ads", formato: "Vídeo", titulo: "Últimos dias com 30% de desconto", texto: "A semana de ofertas termina domingo. Corre.", oferta: "30% de desconto", temas: ["Desconto"], chamada: "Comprar agora", diasNoAr: 1 },
  { id: "b4", marca: "Marca B", plataforma: "Google Ads", formato: "Texto", titulo: "Ofertas com até 30% de desconto", texto: "Parcelamento em até 10x. Entrega rápida.", oferta: "30% de desconto e 10x", temas: ["Desconto", "Parcelamento"], chamada: "Ver ofertas", diasNoAr: 2 },
  { id: "b5", marca: "Marca B", plataforma: "Meta Ads", formato: "Imagem", titulo: "Mais de 20 mil avaliações", texto: "Clientes que voltam todo mês. Veja o que dizem.", oferta: null, temas: ["Prova social"], chamada: "Ver avaliações", diasNoAr: 90 },
  { id: "c1", marca: "Marca C", plataforma: "Google Ads", formato: "Texto", titulo: "Atendimento que resolve", texto: "Fale com um especialista pelo WhatsApp antes de comprar.", oferta: null, temas: [], chamada: "Falar agora", diasNoAr: 120 },
  { id: "c2", marca: "Marca C", plataforma: "Meta Ads", formato: "Imagem", titulo: "Parcele em 12x", texto: "Toda a linha em até 12x sem juros.", oferta: "12x sem juros", temas: ["Parcelamento"], chamada: "Comprar", diasNoAr: 33 },
  { id: "c3", marca: "Marca C", plataforma: "Meta Ads", formato: "Vídeo", titulo: "Novidade da linha profissional", texto: "Conheça a nova linha, pensada para uso diário.", oferta: null, temas: ["Lançamento"], chamada: "Conhecer", diasNoAr: 6 },
  { id: "c4", marca: "Marca C", plataforma: "Google Ads", formato: "Imagem", titulo: "Frete grátis no Sudeste", texto: "Pedidos acima de R$\u00a0149 com entrega grátis no Sudeste.", oferta: "Frete grátis acima de R$\u00a0149", temas: ["Frete grátis"], chamada: "Comprar", diasNoAr: 55 },
  { id: "v1", marca: VOCE, plataforma: "Meta Ads", formato: "Imagem", titulo: "Troca fácil em 30 dias", texto: "Comprou e não serviu? A troca é por nossa conta.", oferta: null, temas: [], chamada: "Comprar agora", diasNoAr: 75 },
  { id: "v2", marca: VOCE, plataforma: "Meta Ads", formato: "Imagem", titulo: "Mais vendidos", texto: "Os produtos que mais saíram neste mês.", oferta: null, temas: ["Prova social"], chamada: "Ver produtos", diasNoAr: 41 },
  { id: "v3", marca: VOCE, plataforma: "Google Ads", formato: "Texto", titulo: "Loja oficial", texto: "Compre direto da marca, com garantia.", oferta: null, temas: [], chamada: "Visitar loja", diasNoAr: 140 },
  { id: "v4", marca: VOCE, plataforma: "Meta Ads", formato: "Carrossel", titulo: "Até 5x sem juros", texto: "Escolha e parcele em até 5 vezes.", oferta: "5x sem juros", temas: ["Parcelamento"], chamada: "Comprar", diasNoAr: 28 },
]

export type Alerta = { id: string; marca: Marca; texto: string; quando: string }

export const alertas: Alerta[] = [
  { id: "al1", marca: "Marca B", texto: "Marca B colocou 4 anúncios novos com 30% de desconto nos últimos 2 dias.", quando: "há 1 dia" },
  { id: "al2", marca: "Marca A", texto: "Marca A passou a anunciar frete grátis acima de R$\u00a0199 na Meta Ads.", quando: "há 3 dias" },
  { id: "al3", marca: "Marca C", texto: "Marca C lançou uma linha nova, com um anúncio em vídeo na Meta Ads.", quando: "há 6 dias" },
]

const mediana = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)
}

/** Os indicadores de uma marca, contados dos anúncios de exemplo. */
export function indicadoresDe(marca: Marca) {
  const dela = anuncios.filter((a) => a.marca === marca)
  const porFormato = FORMATOS.map((f) => ({ formato: f, n: dela.filter((a) => a.formato === f).length }))
  const maisUsado = [...porFormato].sort((a, b) => b.n - a.n)[0]
  return {
    ativos: dela.length,
    novos: dela.filter((a) => a.diasNoAr <= 7).length,
    medianaNoAr: mediana(dela.map((a) => a.diasNoAr)),
    formatoMaisUsado: maisUsado?.n ? maisUsado.formato : null,
    porFormato,
    porPlataforma: PLATAFORMAS.map((p) => ({ plataforma: p, n: dela.filter((a) => a.plataforma === p).length })),
    comOferta: dela.filter((a) => a.oferta).length,
  }
}

/** Quantos anúncios de cada marca usam o tema. */
export const usoDoTema = (tema: Tema, marca: Marca) => anuncios.filter((a) => a.marca === marca && a.temas.includes(tema)).length
