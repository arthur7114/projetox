import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { NotificationsContext, type NotificationsValue } from "@/app/notifications-context"
import { useConta } from "@/app/use-conta"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { lerNotificacoes, marcarComoLidas, type Notificacao } from "@/lib/conta/notificacoes"

/** De quanto em quanto tempo o sino lê de novo, com a aba visível. */
const INTERVALO = 60_000

// O sino (PD-093): lê `GET /api/notificacoes` da empresa aberta ao entrar, a cada minuto com a aba visível e ao voltar
// para a aba; abrir o sino lê de novo. Marcar como lida muda a tela na hora, grava no banco e lê de novo (se a gravação
// falhar, a leitura traz o estado de verdade).
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const conta = useConta()
  const ligado = conta.modo === "dentro" && !!conta.eu && !!empresaAberta
  const empresa = empresaAberta?.id ?? null
  const [items, setItems] = useState<Notificacao[]>([])
  const [unread, setUnread] = useState(0)
  const [estado, setEstado] = useState<NotificationsValue["estado"]>("carregando")
  const lendo = useRef(false)
  const ultima = useRef(0)
  // Marcar como lida enquanto uma leitura está no caminho deixaria a resposta velha desfazer a marcação: com marcação
  // pendente a resposta é descartada, e uma marcação terminada no meio do caminho faz ler de novo.
  const pendentes = useRef(0)
  const versao = useRef(0)
  const lerDeNovo = useRef<() => void>(() => {})

  const refresh = useCallback(() => {
    if (!ligado || lendo.current) return
    lendo.current = true
    const v = versao.current
    void lerNotificacoes(empresa).then((r) => {
      lendo.current = false
      ultima.current = Date.now()
      if (pendentes.current > 0) return
      if (v !== versao.current) return lerDeNovo.current()
      if (r.ok) {
        setItems(r.dados.itens)
        setUnread(r.dados.naoLidas)
        setEstado("pronto")
      } else setEstado((e) => (e === "pronto" ? e : "erro"))
    })
  }, [ligado, empresa])
  useEffect(() => {
    lerDeNovo.current = refresh
  }, [refresh])

  /** Grava a marcação e, ao terminar, lê o estado do banco. */
  const gravar = useCallback(
    (ids: number[] | null) => {
      pendentes.current += 1
      void marcarComoLidas(ids, empresa).then(() => {
        pendentes.current -= 1
        versao.current += 1
        refresh()
      })
    },
    [empresa, refresh]
  )

  useEffect(() => {
    if (!ligado) return
    refresh()
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh()
    }, INTERVALO)
    // Voltar para a aba depois de um tempo fora lê na hora, sem esperar o próximo minuto.
    const aoVoltar = () => {
      if (document.visibilityState === "visible" && Date.now() - ultima.current > INTERVALO / 2) refresh()
    }
    document.addEventListener("visibilitychange", aoVoltar)
    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", aoVoltar)
    }
  }, [ligado, refresh])

  const markRead = useCallback(
    (id: number) => {
      if (!items.some((n) => n.id === id && !n.lida)) return
      setItems((l) => l.map((n) => (n.id === id ? { ...n, lida: true } : n)))
      setUnread((u) => Math.max(0, u - 1))
      gravar([id])
    },
    [items, gravar]
  )

  const markAllRead = useCallback(() => {
    setItems((l) => l.map((n) => ({ ...n, lida: true })))
    setUnread(0)
    gravar(null)
  }, [gravar])

  // Sem empresa ainda (Configuração inicial), nenhum aviso pode chegar: o sino abre vazio, sem esqueleto.
  const value = useMemo<NotificationsValue>(
    () => (ligado ? { items, unread, estado, refresh, markRead, markAllRead } : { items: [], unread: 0, estado: "pronto", refresh, markRead, markAllRead }),
    [ligado, items, unread, estado, refresh, markRead, markAllRead]
  )
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}
