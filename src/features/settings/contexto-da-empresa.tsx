import { useState, type FormEvent } from "react"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { DL } from "@/features/settings/layout"
import { CAMPOS, salvarContexto, useContextoDaEmpresa, type CampoDoContexto, type ContextoDaEmpresa, type EdicaoDaEmpresa } from "@/lib/conta/empresa"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { VOCABULARIOS, type Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

// 12 Configurações › Contexto da empresa (PD-093 · fase 4b): o que os agentes do Marketing OS leem sobre o negócio antes
// da entrega. O Perguntar à IA lê só o nome, o segmento e o resultado da mídia (`contexto_da_pergunta`). O Administrador
// edita (nome, resultado da mídia e os campos do contexto, numa gravação só); o Membro lê. O MQL precisa de CRM ou de
// formulário conectado, que ainda não existem (PD-095).

type Escolha = Vocabulario | "automatico"
type Rascunho = { nome: string; vocabulario: Escolha } & Record<CampoDoContexto, string>

const ERRO: Record<string, string> = {
  nome_obrigatorio: "Digite o nome da empresa.",
  sem_permissao: "Só o Administrador edita o contexto da empresa.",
  dados_invalidos: "Confira os campos: algum passou do tamanho.",
}

/** Quem lê o quê: os agentes, o contexto inteiro; o Perguntar à IA, só o nome, o segmento e o resultado da mídia. */
const QUEM_LE = "Os agentes do Marketing OS leem este contexto antes da entrega. O Perguntar à IA usa o nome, o segmento e o resultado da mídia."

const escolhaDe = (c: ContextoDaEmpresa): Escolha => (c.vocabularioAutomatico ? "automatico" : c.vocabulario)
const tituloDe = (v: Vocabulario) => VOCABULARIOS.find((x) => x.id === v)?.titulo ?? v

/** O resultado da mídia por escrito (PD-097): no automático, o que a conta otimiza agora. */
function notaDoResultado(escolha: Escolha, atual: Vocabulario): string {
  if (escolha === "automatico") return `Segue o que as campanhas otimizam na Meta Ads, pelo investimento dos últimos 30 dias. Agora: ${tituloDe(atual)}.`
  return VOCABULARIOS.find((v) => v.id === escolha)?.nota ?? ""
}

const rascunhoDe = (c: ContextoDaEmpresa): Rascunho => ({
  nome: c.nome,
  vocabulario: escolhaDe(c),
  ...(Object.fromEntries(CAMPOS.map((f) => [f.id, c[f.id] ?? ""])) as Record<CampoDoContexto, string>),
})

/** Só o que mudou: campo ausente mantém o valor no banco e texto vazio apaga. */
function edicaoDe(c: ContextoDaEmpresa, r: Rascunho): EdicaoDaEmpresa {
  const e: EdicaoDaEmpresa = {}
  if (r.nome.trim() !== c.nome) e.nome = r.nome.trim()
  if (r.vocabulario !== escolhaDe(c)) e.vocabulario = r.vocabulario
  for (const f of CAMPOS) if (r[f.id].trim() !== (c[f.id] ?? "")) e[f.id] = r[f.id].trim() || null
  return e
}

const Mql = () => (
  <>
    <dt className="text-muted-foreground">Lead qualificado (MQL)</dt>
    <dd>
      <span className="font-medium">Em breve.</span> <span className="text-muted-foreground">Precisa de CRM ou de formulário conectado para separar o lead pronto para conversar.</span>
    </dd>
  </>
)

export function ContextoDaEmpresa({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = useContextoDaEmpresa(empresa.id)

  if (!dados) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-3" aria-busy={!erro}>
          {erro ? (
            <div className="flex flex-col items-start gap-2 text-sm">
              <p className="text-muted-foreground">Não foi possível carregar o contexto da empresa.</p>
              <Button variant="outline" size="xs" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <>
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
            </>
          )}
        </CardContent>
      </Card>
    )
  }
  return dados.administrador ? <EditarContexto key={JSON.stringify(dados)} empresa={empresa} contexto={dados} avisar={avisar} aoSalvar={recarregar} /> : <LerContexto contexto={dados} />
}

function LerContexto({ contexto }: { contexto: ContextoDaEmpresa }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 text-sm">
        <dl className={DL}>
          <dt className="text-muted-foreground">Nome</dt>
          <dd className="font-medium">{contexto.nome}</dd>
          <dt className="text-muted-foreground">Resultado da mídia</dt>
          <dd>{contexto.vocabularioAutomatico ? notaDoResultado("automatico", contexto.vocabulario) : `${tituloDe(contexto.vocabulario)}. ${notaDoResultado(contexto.vocabulario, contexto.vocabulario)}`}</dd>
          {CAMPOS.map((f) => (
            <div key={f.id} className="contents">
              <dt className="text-muted-foreground">{f.rotulo}</dt>
              <dd className={cn("whitespace-pre-line", !contexto[f.id] && "text-muted-foreground")}>{contexto[f.id] || "Não preenchido"}</dd>
            </div>
          ))}
          <Mql />
        </dl>
        <p className="text-xs text-muted-foreground">{QUEM_LE} Só o Administrador da empresa edita.</p>
      </CardContent>
    </Card>
  )
}

function EditarContexto({ empresa, contexto, avisar, aoSalvar }: { empresa: EmpresaReal; contexto: ContextoDaEmpresa; avisar: (texto: string) => void; aoSalvar: () => Promise<void> }) {
  const conta = useConta()
  const [r, setR] = useState<Rascunho>(() => rascunhoDe(contexto))
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const edicao = edicaoDe(contexto, r)
  const mudou = Object.keys(edicao).length > 0
  const semNome = !r.nome.trim()
  const muda = (campo: keyof Rascunho) => (e: { target: { value: string } }) => setR((x) => ({ ...x, [campo]: e.target.value }))

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (semNome) {
      setErro(ERRO.nome_obrigatorio)
      document.getElementById("ctx-nome")?.focus()
      return
    }
    if (!mudou) return
    setSalvando(true)
    setErro(null)
    const res = await salvarContexto(empresa.id, edicao)
    if (!res.ok) {
      setSalvando(false)
      setErro(ERRO[res.erro] ?? "Não foi possível salvar agora. Tente de novo.")
      return
    }
    // Nome e resultado da mídia são lidos uma vez, na carga (seletor, CPA ou CPL em todas as telas): a conta é relida e a
    // página recarrega na mesma seção.
    if (edicao.nome !== undefined || edicao.vocabulario !== undefined) {
      if (conta.modo === "dentro") await conta.recarregar()
      window.location.reload()
      return
    }
    // O formulário segue em "Salvando…" até a releitura trazer o contexto novo (sem isso, "Salvar alterações" e
    // "Descartar" voltavam ativos com o valor velho por um instante).
    avisar("Contexto da empresa salvo.")
    await aoSalvar()
    setSalvando(false)
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={salvar} noValidate className="flex flex-col gap-5 text-sm">
          <div className={cn(DL, "gap-y-4 sm:items-start")}>
            <Label htmlFor="ctx-nome" className="text-muted-foreground sm:pt-2">
              Nome
            </Label>
            <Input id="ctx-nome" value={r.nome} onChange={muda("nome")} maxLength={80} required aria-invalid={(!!erro && semNome) || undefined} className="max-w-md" />

            <span id="ctx-vocab" className="text-muted-foreground sm:pt-2">
              Resultado da mídia
            </span>
            <div className="flex flex-col gap-1.5">
              <RadioGroup value={r.vocabulario} onValueChange={(v) => setR((x) => ({ ...x, vocabulario: v as Escolha }))} aria-labelledby="ctx-vocab" className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                {[{ id: "automatico" as const, titulo: "Automático", nota: notaDoResultado("automatico", contexto.vocabulario) }, ...VOCABULARIOS].map((v) => (
                  <span key={v.id} className="flex items-center gap-2">
                    <RadioGroupItem value={v.id} id={`ctx-${v.id}`} aria-describedby={`ctx-${v.id}-nota`} />
                    <Label htmlFor={`ctx-${v.id}`} className="font-normal">
                      {v.titulo}
                    </Label>
                    <span id={`ctx-${v.id}-nota`} className="sr-only">
                      {v.nota}
                    </span>
                  </span>
                ))}
              </RadioGroup>
              <span className="text-xs text-muted-foreground">{notaDoResultado(r.vocabulario, contexto.vocabulario)} Trocar refaz os achados com o novo nome.</span>
            </div>

            {CAMPOS.map((f) => (
              <div key={f.id} className="contents">
                <Label htmlFor={`ctx-${f.id}`} className="text-muted-foreground sm:pt-2">
                  {f.rotulo}
                </Label>
                {f.longo ? (
                  <Textarea id={`ctx-${f.id}`} value={r[f.id]} onChange={muda(f.id)} maxLength={f.max} placeholder={f.exemplo} className="min-h-20 max-w-2xl" />
                ) : (
                  <Input id={`ctx-${f.id}`} value={r[f.id]} onChange={muda(f.id)} maxLength={f.max} placeholder={f.exemplo} className="max-w-md" />
                )}
              </div>
            ))}
          </div>

          <dl className={DL}>
            <Mql />
          </dl>

          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-4">
            <Button type="submit" size="sm" disabled={salvando || !mudou}>
              {salvando ? "Salvando…" : "Salvar alterações"}
            </Button>
            {mudou && !salvando && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setR(rascunhoDe(contexto))
                  setErro(null)
                }}
              >
                Descartar
              </Button>
            )}
            <p className="max-w-md text-xs text-muted-foreground sm:ml-auto">{QUEM_LE}</p>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
