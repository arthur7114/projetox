import { useState, type FormEvent } from "react"

import { useConta } from "@/app/use-conta"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { chamarApi } from "@/lib/conta/api"
import { abrirDepoisDeEntrar } from "@/lib/conta/destino"
import { VOCABULARIOS, type Vocabulario } from "@/lib/conta/tipos"

// Configuração inicial de quem acabou de criar a conta (11 · PD-080 · PD-087): o passo Empresa. Cria o espaço de trabalho
// e a primeira empresa, com a pessoa como Administrador (`POST /api/espacos` · `criar_espaco`), e abre a empresa em
// Comece por aqui (`/onboarding?passos=1`): Meta Ads, IA, contexto, metas e equipe, cada um com o estado de verdade.

const ERRO: Record<string, string> = {
  nome_obrigatorio: "Digite o nome da empresa.",
  dados_invalidos: "Confira o nome e o segmento.",
}

export function PrimeiroAcesso() {
  useAskScreenContext("Configuração inicial")
  const conta = useConta()
  const [nome, setNome] = useState("")
  const [segmento, setSegmento] = useState("")
  const [vocabulario, setVocabulario] = useState<Vocabulario>("venda")
  const [tentou, setTentou] = useState(false)
  const [criando, setCriando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function criar(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!nome.trim() || conta.modo !== "dentro") return
    setCriando(true)
    setErro(null)
    const r = await chamarApi<{ empresa: string }>("/api/espacos", { method: "POST", corpo: { nomeEmpresa: nome.trim(), segmento: segmento.trim() || undefined, vocabulario } })
    // Quem já tinha espaço (a tela ficou aberta em duas abas) segue para ele.
    if (!r.ok && r.erro !== "ja_tem_espaco") {
      setCriando(false)
      setErro(ERRO[r.erro] ?? "Não foi possível criar a empresa agora. Tente de novo.")
      return
    }
    const eu = await conta.recarregar()
    if (eu) abrirDepoisDeEntrar(eu, "/onboarding?passos=1", r.ok ? r.dados.empresa : undefined)
    else window.location.assign("/")
  }

  const semNome = tentou && !nome.trim()
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">Configuração inicial</h1>
        <p className="text-sm text-muted-foreground">Comece pela empresa. Em seguida, uma lista curta mostra o que falta para usar de verdade.</p>
      </header>
      <Card className="[--card-spacing:--spacing(6)]">
        <CardContent>
          <form onSubmit={criar} noValidate className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pa-nome">Nome da empresa</Label>
                <Input id="pa-nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} autoFocus required aria-invalid={semNome || undefined} aria-describedby={semNome ? "pa-nome-erro" : undefined} />
                {semNome && (
                  <p id="pa-nome-erro" role="alert" className="text-sm text-destructive">
                    Digite o nome da empresa.
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pa-segmento">Segmento</Label>
                <Input id="pa-segmento" value={segmento} onChange={(e) => setSegmento(e.target.value)} maxLength={120} placeholder="Ex.: Vestuário" />
              </div>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Como a empresa chama o resultado da mídia</legend>
              <RadioGroup value={vocabulario} onValueChange={(v) => setVocabulario(v as Vocabulario)} className="gap-0 divide-y divide-border/70 rounded-xl border">
                {VOCABULARIOS.map((v) => (
                  <div key={v.id} className="flex items-start gap-3 px-4 py-3">
                    <RadioGroupItem value={v.id} id={`pa-${v.id}`} aria-describedby={`pa-${v.id}-nota`} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <Label htmlFor={`pa-${v.id}`}>{v.titulo}</Label>
                      <span id={`pa-${v.id}-nota`} className="text-xs text-muted-foreground">
                        {v.nota}
                      </span>
                    </span>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
            {erro && (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
            <Button type="submit" disabled={criando} className="self-end">
              {criando ? "Criando…" : "Criar empresa"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
