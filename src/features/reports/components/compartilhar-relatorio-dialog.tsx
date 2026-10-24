import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { diaDoInstante } from "@/features/dashboards/textos"
import { criarLinkDoRelatorio, pararLinksDoRelatorio, useLinksDoRelatorio } from "@/lib/conta/relatorios"

// Compartilhar o relatório (PD-211 · contrato 08.6): um link para quem não tem login, que mostra sempre a última versão
// gerada. O endereço aparece uma vez, ao criar (o banco guarda só o hash); "Parar de compartilhar" desliga todos os
// links do relatório na hora.

export function CompartilharRelatorioDialog({ empresa, relatorio, nome, onFechar }: { empresa: string; relatorio: string; nome: string; onFechar: () => void }) {
  const links = useLinksDoRelatorio(empresa, relatorio)
  const [url, setUrl] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<"criar" | "parar" | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const ativos = links.dados?.links ?? []

  const criar = async () => {
    setOcupado("criar")
    setAviso(null)
    const r = await criarLinkDoRelatorio(empresa, relatorio)
    setOcupado(null)
    if (!r.ok) return setAviso(r.erro === "limite_links" ? "A empresa chegou ao limite de links ativos. Pare de compartilhar algum antes." : "Não foi possível criar o link agora. Tente de novo.")
    setUrl(r.dados.url.startsWith("http") ? r.dados.url : `${window.location.origin}${r.dados.url}`)
    void links.recarregar()
  }
  const parar = async () => {
    setOcupado("parar")
    setAviso(null)
    const r = await pararLinksDoRelatorio(empresa, relatorio)
    setOcupado(null)
    if (!r.ok) return setAviso("Não foi possível parar agora. Tente de novo.")
    setUrl(null)
    setAviso(r.dados.revogados === 1 ? "Link desligado: quem tinha não abre mais." : `${r.dados.revogados} links desligados: quem tinha não abre mais.`)
    void links.recarregar()
  }
  const copiar = async () => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setAviso("Link copiado.")
    } catch {
      setAviso("Selecione o link e copie.")
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Compartilhar o relatório</DialogTitle>
          <DialogDescription>
            Quem tiver o link vê {nome} sem entrar na The Growth, só leitura. O link mostra sempre a última versão gerada: a cada envio, ele já mostra a nova.
          </DialogDescription>
        </DialogHeader>
        {url && (
          <div className="flex flex-col gap-2">
            <label htmlFor="link-do-relatorio" className="text-sm font-medium">
              Link do relatório
            </label>
            <div className="flex gap-2">
              <Input id="link-do-relatorio" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
              <Button variant="outline" onClick={() => void copiar()}>
                Copiar
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Guarde o link agora: por segurança, ele só aparece aqui.</p>
          </div>
        )}
        {!url && ativos.length > 0 && (
          <p className="text-sm text-ink-2">
            {ativos.length === 1 ? "Um link ativo" : `${ativos.length} links ativos`}, o mais novo de {diaDoInstante(ativos[0].criadoEm)}
            {ativos[0].criadoPor ? ` por ${ativos[0].criadoPor}` : ""}.
          </p>
        )}
        {aviso && (
          <p role="status" className="text-xs text-muted-foreground">
            {aviso}
          </p>
        )}
        <DialogFooter className="gap-2 sm:justify-between">
          {ativos.length > 0 ? (
            <Button variant="ghost" onClick={() => void parar()} disabled={ocupado !== null} aria-busy={ocupado === "parar" || undefined}>
              {ocupado === "parar" ? "Parando…" : "Parar de compartilhar"}
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={() => void criar()} disabled={ocupado !== null} aria-busy={ocupado === "criar" || undefined}>
            {ocupado === "criar" ? "Criando…" : ativos.length ? "Criar outro link" : "Criar link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
