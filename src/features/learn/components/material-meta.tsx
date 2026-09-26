import { Link } from "react-router"

import { findMaterial, materialHref } from "@/mocks/materials"

/** "XLSX, 7 KB · Processos": o formato, o tamanho e o documento na galeria de Processos (PD-068). */
export function MaterialMeta({ id, format }: { id: string; format: string }) {
  const m = findMaterial(id)
  return (
    <span className="text-xs text-muted-foreground">
      {format}
      {m && `, ${m.size}`}
      {" · "}
      <Link to={materialHref(id)} className="rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring">
        Processos
      </Link>
    </span>
  )
}
