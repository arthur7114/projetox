import { Link } from "react-router"

import { useLearn } from "@/app/use-learn"
import { AplicarComAgente } from "@/components/domain/aplicar-com-agente"
import { Button } from "@/components/ui/button"
import type { Material } from "@/content/materiais"
import { useCatalogoDeAgentes } from "@/lib/conta/agentes"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

import { baixarMaterial } from "../learn-lib"
import { MaterialMeta } from "./material-meta"

/**
 * Documentos de Processos (PD-072) do tema da formação, na formação e na aula. Baixar registra o "baixado" da pessoa
 * no banco (PD-094); "Aplicar com agente" abre o agente do Marketing OS com o documento no contexto.
 */
/** Quantos documentos a formação e a aula mostram; o resto fica na galeria de Processos. */
const LIMITE = 4

export function MaterialList({ materiais: todos, baixados, onBaixado }: { materiais: Material[]; baixados: Set<string>; onBaixado: () => void }) {
  const materiais = todos.slice(0, LIMITE)
  const { avisar } = useLearn()
  const { dados: catalogo } = useCatalogoDeAgentes(empresaAberta?.id)
  const baixar = async (m: Material) => {
    const r = await baixarMaterial(m)
    if (r.ok) onBaixado()
    avisar(`Documento baixado: ${m.titulo}`)
  }
  return (
    <ul className="divide-y divide-border/70 text-sm">
      {materiais.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{m.titulo}</span>
            <MaterialMeta material={m} />
          </span>
          <span className="flex items-center gap-1">
            <Button variant="outline" size="xs" onClick={() => void baixar(m)} aria-label={`Baixar ${m.titulo}`}>
              {baixados.has(m.id) ? "Baixar de novo" : "Baixar"}
            </Button>
            {m.agente && <AplicarComAgente material={m} agente={m.agente} catalogo={catalogo} tamanho="xs" />}
          </span>
        </li>
      ))}
      {todos.length > LIMITE && (
        <li className="pt-2.5">
          <Link to="/processes" className="text-xs font-medium text-link underline-offset-2 hover:underline">
            Ver mais documentos em Processos
          </Link>
        </li>
      )}
    </ul>
  )
}
