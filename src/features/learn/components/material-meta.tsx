import { Link } from "react-router"

import { enderecoNaGaleria, tamanho, type Material } from "@/content/materiais"

/** "XLSX, 7 KB · Processos": o formato, o tamanho e o documento na galeria de Processos (PD-072). */
export function MaterialMeta({ material: m }: { material: Material }) {
  return (
    <span className="text-xs text-muted-foreground">
      {m.formato}, {tamanho(m.bytes)}
      {" · "}
      <Link to={enderecoNaGaleria(m.id)} className="rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring">
        Processos
      </Link>
    </span>
  )
}
