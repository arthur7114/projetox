import { Link } from "react-router"

import { materialStep, playbookHref } from "@/mocks/playbooks"

/** "XLSX · Revisão do funil, etapa 3": o formato e a etapa de playbook que usa o arquivo (PD-050). */
export function MaterialMeta({ id, format }: { id: string; format: string }) {
  const uso = materialStep(id)
  return (
    <span className="text-xs text-muted-foreground">
      {format}
      {uso && (
        <>
          {" · "}
          <Link to={playbookHref(uso.playbook.id, uso.etapa)} className="rounded-sm underline decoration-dotted underline-offset-2 outline-none hover:text-foreground hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring">
            {uso.playbook.title}, etapa {uso.etapa}
          </Link>
        </>
      )}
    </span>
  )
}
