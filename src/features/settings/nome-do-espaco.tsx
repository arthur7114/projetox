import { useRef, useState } from "react"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { chamarApi } from "@/lib/conta/api"
import type { EspacoDaPessoa } from "@/lib/conta/tipos"
import { TIPO } from "@/styles/tipo"

// O nome do espaço de trabalho (PD-207): quem gerencia o espaço (quem o criou · PD-078) renomeia aqui; quem não gerencia
// lê. Depois de salvar, a conta é relida (`/api/eu`) e o nome novo aparece no seletor de empresa e no menu da pessoa.

export const ID_DO_NOME_DO_ESPACO = "espaco-nome"
const MAXIMO = 80

const ERRO: Record<string, string> = {
  sem_permissao: "Só quem criou o espaço de trabalho muda o nome.",
  dados_invalidos: "Use de 1 a 80 caracteres no nome.",
  sem_sessao: "A sessão terminou. Entre de novo para salvar.",
  sem_conexao: "Sem conexão. Confira a internet e tente de novo.",
}

type EspacoRenomeado = { id: string; nome: string }

export function NomeDoEspaco({ espaco, avisar }: { espaco: Pick<EspacoDaPessoa, "id" | "nome" | "gerencia">; avisar: (texto: string) => void }) {
  const conta = useConta()
  const [rascunho, setRascunho] = useState(espaco.nome)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const campo = useRef<HTMLInputElement>(null)

  // A conta relida (aqui ou em outra aba) traz o nome do banco: sem edição em curso, o campo acompanha.
  const [base, setBase] = useState(espaco.nome)
  if (espaco.nome !== base) {
    setBase(espaco.nome)
    if (rascunho === base) setRascunho(espaco.nome)
  }

  if (!espaco.gerencia) {
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={TIPO.tituloDoCartao}>{espaco.nome}</span>
        <span className="text-xs text-muted-foreground">Só quem criou o espaço de trabalho muda o nome.</span>
      </span>
    )
  }

  const limpo = rascunho.trim()
  const mudou = limpo !== base

  const salvar = async () => {
    if (!limpo) {
      setErro("Digite o nome do espaço de trabalho.")
      campo.current?.focus()
      return
    }
    if (!mudou || salvando) return
    setSalvando(true)
    setErro(null)
    const r = await chamarApi<EspacoRenomeado>(`/api/espacos/${espaco.id}`, { method: "PATCH", corpo: { nome: limpo } })
    if (!r.ok) {
      setSalvando(false)
      setErro(ERRO[r.erro] ?? "Não foi possível salvar agora. Tente de novo.")
      return
    }
    setRascunho(r.dados.nome)
    setBase(r.dados.nome)
    if (conta.modo === "dentro") await conta.recarregar()
    setSalvando(false)
    avisar(`Espaço de trabalho renomeado para ${r.dados.nome}.`)
  }

  return (
    <form
      noValidate
      aria-busy={salvando || undefined}
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          ref={campo}
          id={ID_DO_NOME_DO_ESPACO}
          value={rascunho}
          onChange={(e) => {
            setRascunho(e.target.value)
            if (erro) setErro(null)
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && mudou && !salvando) {
              e.preventDefault()
              setRascunho(base)
              setErro(null)
            }
          }}
          maxLength={MAXIMO}
          required
          autoComplete="organization"
          disabled={salvando}
          aria-invalid={!!erro || undefined}
          aria-describedby={erro ? "espaco-nome-erro" : "espaco-nome-nota"}
          className="w-full max-w-xs font-medium"
        />
        <Button type="submit" size="sm" disabled={salvando || !mudou}>
          {salvando ? "Salvando…" : "Salvar"}
        </Button>
        {mudou && !salvando && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setRascunho(base)
              setErro(null)
            }}
          >
            Cancelar
          </Button>
        )}
      </div>
      {erro ? (
        <p id="espaco-nome-erro" role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        <p id="espaco-nome-nota" className="text-xs text-muted-foreground">
          Aparece no seletor de empresa e no menu da conta, para todas as pessoas do espaço.
        </p>
      )}
    </form>
  )
}
