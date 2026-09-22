# Critique ignore list — falsos positivos confirmados (2026-09-21)

- `design-system-font-size` em `src/components/shell/brand-mark.tsx` (15px): tamanho da marca documentado em DESIGN.md › Brand Mark.
- `design-system-font-size` em `src/components/domain/evidence-line.tsx` (13px): variante `compact` documentada em DESIGN.md › Evidence Line.
- `layout-transition` em `src/components/ui/sidebar.tsx` (transição de largura do Sidebar): comportamento padrão do shadcn/ui; não editar `ui/*`.
- `nested-cards` na `<ul>` de Needs attention (`src/features/home/components/needs-attention.tsx`): a `<section>` não é card; a lista é o único container com borda por decisão de contrato (01 · Decision log 2026-09-19).
- `cramped-padding` / `nested-cards` no `tfoot` das tabelas do Explorer (`src/components/ui/table.tsx` TableFooter `bg-muted/50`): rodapé de totais do shadcn; células têm `px-3 py-2.5`, o fundo é da linha inteira por decisão (02 · Decision log "tabela sem moldura").
- `design-system-font-size` 13px em `src/features/performance/components/campaign-header.tsx` (landing em `font-mono`): tamanho compacto para path/URL, mesmo passo da variante Evidence Line compact.
- `design-system-font-size` 13px em `src/features/commerce/product-detail-screen.tsx` (SKU em `font-mono`): mesmo passo compacto já aceito para path/URL em `campaign-header.tsx`.
- `design-system-font-size` em `src/features/home/components/home-dashboard.tsx` (28px): valor do Metric Card documentado em DESIGN.md › Metric Card (2026-09-22).
- `nested-cards` nos Metric Cards do Início (`Card` dentro de um wrapper `relative` com link estendido) e nos cartões de lista de Rotinas/Integrações: um cartão só; o detector lê o `<a>`/`<div>` envolvente como segundo cartão (2026-09-22).
