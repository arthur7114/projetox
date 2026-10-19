import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { chamarApi } from "@/lib/conta/api"
import type { EspacoDaPessoa } from "@/lib/conta/tipos"

// Arquivar e desarquivar empresa (12 · PD-102): quem gerencia o espaço. Arquivada, a empresa some do seletor, a
// sincronização para e a vaga do plano fica livre; os dados ficam 30 dias e voltam com Desarquivar.

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const dia = (iso: string) => {
  const d = new Date(iso)
  return `${d.getDate()} de ${MESES[d.getMonth()]}`
}

const ERRO_DE_ARQUIVAR: Record<string, string> = {
  ultima_empresa: "O espaço precisa de ao menos uma empresa ativa.",
  sem_permissao: "Só quem criou o espaço de trabalho arquiva empresa.",
  nao_encontrado: "Esta empresa já está arquivada.",
}
const ERRO_DE_DESARQUIVAR: Record<string, string> = {
  limite_empresas: "O plano está no limite de empresas. Arquive outra antes.",
  limite_pessoas: "Com as pessoas desta empresa, o plano passaria do limite de pessoas.",
  prazo_encerrado: "Passaram os 30 dias: os dados desta empresa foram apagados.",
  sem_permissao: "Só quem criou o espaço de trabalho desarquiva empresa.",
}

export function ArquivarEmpresaDialog({ empresa, onArquivada, onClose }: { empresa: { id: string; nome: string }; onArquivada: () => void | Promise<void>; onClose: () => void }) {
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const arquivar = async () => {
    setEnviando(true)
    setErro(null)
    const r = await chamarApi(`/api/empresas/${empresa.id}/arquivar`, { method: "POST" })
    if (r.ok) return void onArquivada()
    setEnviando(false)
    setErro(ERRO_DE_ARQUIVAR[r.erro] ?? "Não foi possível arquivar agora. Tente de novo.")
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !enviando && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Arquivar {empresa.nome}?</DialogTitle>
          <DialogDescription>
            A empresa some do seletor, a sincronização das fontes para e a vaga no plano fica livre. Os dados ficam guardados por 30 dias e voltam com Desarquivar; depois disso são apagados.
          </DialogDescription>
        </DialogHeader>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" disabled={enviando} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="destructive" disabled={enviando} onClick={() => void arquivar()}>
            {enviando ? "Arquivando…" : "Arquivar empresa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** As empresas arquivadas do espaço, com a data em que são apagadas. Só aparece para quem gerencia. */
export function EmpresasArquivadas({ espaco, avisar, depois }: { espaco: EspacoDaPessoa; avisar: (texto: string) => void; depois: () => Promise<void> }) {
  const [ocupada, setOcupada] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const lista = espaco.arquivadas ?? []
  if (!espaco.gerencia || lista.length === 0) return null

  const desarquivar = async (id: string, nome: string) => {
    setOcupada(id)
    setErro(null)
    const r = await chamarApi(`/api/empresas/${id}/desarquivar`, { method: "POST" })
    if (r.ok) {
      await depois()
      avisar(`${nome} voltou. Troque para ela no seletor de empresa.`)
    } else setErro(ERRO_DE_DESARQUIVAR[r.erro] ?? "Não foi possível desarquivar agora. Tente de novo.")
    setOcupada(null)
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">Arquivadas</p>
      <ul className="flex flex-col divide-y divide-border/70">
        {lista.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 first:pt-0 last:pb-0">
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{e.nome}</span>
              <span className="text-xs text-muted-foreground">Os dados são apagados em {dia(e.apagaEm)}.</span>
            </span>
            <Button variant="outline" size="xs" disabled={ocupada === e.id} onClick={() => void desarquivar(e.id, e.nome)} aria-label={`Desarquivar ${e.nome}`}>
              Desarquivar
            </Button>
          </li>
        ))}
      </ul>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  )
}
