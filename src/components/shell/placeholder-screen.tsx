import { useParams } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"

// Placeholder mínimo por área. Substituído pelos contratos de screen-contracts.md.
export function PlaceholderScreen({ title }: { title: string }) {
  const params = useParams()
  useAskScreenContext(title)
  const entries = Object.entries(params)
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-lg font-medium">{title}</h1>
      {entries.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {entries.map(([k, v]) => `${k}: ${v}`).join(" · ")}
        </p>
      )}
    </div>
  )
}
