import type { ConfigDoApp } from "../ambiente.js"
import { diaNoFuso, esperar, numero, pedirJson, Somador, type Conector } from "./conector.js"
import { ErroDaFonte } from "./meta.js"

// Nuvemshop (PD-124), pelo app de parceiro: a loja autoriza o app (o endereço de retorno fica cadastrado no app, não vai
// na chamada) e o retorno traz o código; a troca devolve o token, que não vence, e o id da loja (`user_id`), que é a
// conta. A API pede o cabeçalho `Authentication` (não `Authorization`) e um `User-Agent` que identifique o app.
// Só leitura: pedidos, produtos dos pedidos e clientes.

const AUTORIZAR = "https://www.nuvemshop.com.br/apps"
const TOKEN = "https://www.tiendanube.com/apps/authorize/token"
const API = "https://api.nuvemshop.com.br/v1"
const AGENTE = "The Growth OS (https://os.thegrowthco.com.br)"
/** As lojas da Nuvemshop no Brasil contam o dia no horário de Brasília. */
const FUSO = "America/Sao_Paulo"

type Pedido = {
  id: number
  created_at: string
  total?: string
  payment_status?: string
  status?: string
  customer?: { id?: number } | null
  products?: { product_id?: number; name?: string | Record<string, string>; quantity?: number | string; price?: string }[]
}

const nome = (n: string | Record<string, string> | undefined): string => (typeof n === "string" ? n : (n?.pt ?? n?.es ?? Object.values(n ?? {})[0] ?? "Produto sem nome"))

export function criarNuvemshop(cfg: ConfigDoApp) {
  const cabecalhos = (token: string) => ({ Authentication: `bearer ${token}`, "User-Agent": AGENTE, "Content-Type": "application/json" })

  /** Todas as páginas de uma listagem. A Nuvemshop responde 404 quando a página passa da última. */
  async function todas<T>(token: string, loja: string, caminho: string, params: Record<string, string>): Promise<T[]> {
    const out: T[] = []
    for (let pagina = 1; pagina <= 500; pagina++) {
      let lote: T[]
      try {
        lote = await pedirJson<T[]>("Nuvemshop", `${API}/${loja}${caminho}?${new URLSearchParams({ ...params, per_page: "200", page: String(pagina) })}`, { headers: cabecalhos(token) })
      } catch (e) {
        if (e instanceof ErroDaFonte && e.codigo === 404 && pagina > 1) break
        if (e instanceof ErroDaFonte && e.codigo === 404) return out
        throw e
      }
      out.push(...(lote ?? []))
      if (!lote || lote.length < 200) break
      // O balde da Nuvemshop enche a 2 chamadas por segundo.
      await esperar(500)
    }
    return out
  }

  return {
    urlDeLogin(estado: string): string {
      return `${AUTORIZAR}/${encodeURIComponent(cfg.id)}/authorize?${new URLSearchParams({ state: estado })}`
    },

    async trocarCodigo(codigo: string): Promise<{ token: string; loja: string }> {
      const r = await pedirJson<{ access_token?: string; user_id?: number | string; error?: string; error_description?: string }>("Nuvemshop", TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: cfg.id, client_secret: cfg.segredo, grant_type: "authorization_code", code: codigo }),
      })
      if (!r.access_token || !r.user_id) throw new ErroDaFonte(r.error_description ?? r.error ?? "a Nuvemshop não devolveu o token", "outro")
      return { token: r.access_token, loja: String(r.user_id) }
    },

    /** Nome, moeda e endereço da loja (a conta da conexão). */
    async loja(token: string, loja: string): Promise<{ nome: string; moeda: string; dominio: string | null }> {
      const r = await pedirJson<{ name?: string | Record<string, string>; main_currency?: string; original_domain?: string }>("Nuvemshop", `${API}/${loja}/store`, { headers: cabecalhos(token) })
      return { nome: nome(r.name) || `Loja ${loja}`, moeda: r.main_currency ?? "BRL", dominio: r.original_domain ?? null }
    },

    todas,
  }
}

export type ClienteDaNuvemshop = ReturnType<typeof criarNuvemshop>

/**
 * Pedidos (todos os não cancelados, os pagos e a receita dos pagos), produtos vendidos (unidades, receita e pedidos) e
 * clientes novos, por dia de criação. Pedido que muda de pagamento depois volta na reimportação dos últimos dias.
 */
export function conectorDaNuvemshop(n: ClienteDaNuvemshop): Conector {
  return {
    fonte: "nuvemshop",
    acesso: async (t) => t,
    recortes: ["total", "produto"],
    async dias(token, conta, de, ate) {
      const fuso = conta.fuso ?? FUSO
      const janela = { created_at_min: `${de}T00:00:00-03:00`, created_at_max: `${ate}T23:59:59-03:00` }
      const s = new Somador()
      const pedidos = await n.todas<Pedido>(token, conta.conta_id, "/orders", { ...janela, fields: "id,created_at,total,payment_status,status,customer,products" })
      for (const p of pedidos) {
        if (p.status === "cancelled") continue
        const dia = diaNoFuso(p.created_at, fuso)
        if (dia < de || dia > ate) continue
        const pago = p.payment_status === "paid"
        s.somar("total", "", dia, { pedidos: 1, pedidosPagos: pago ? 1 : 0, receita: pago ? numero(p.total) : 0 })
        if (!pago) continue
        for (const item of p.products ?? []) {
          const unidades = numero(item.quantity)
          s.somar("produto", nome(item.name), dia, { unidades, receita: unidades * numero(item.price), pedidos: 1 })
        }
      }
      const clientes = await n.todas<{ id: number; created_at: string }>(token, conta.conta_id, "/customers", { ...janela, fields: "id,created_at" })
      for (const c of clientes) {
        const dia = diaNoFuso(c.created_at, fuso)
        if (dia >= de && dia <= ate) s.somar("total", "", dia, { clientesNovos: 1 })
      }
      return s.lista()
    },
  }
}
