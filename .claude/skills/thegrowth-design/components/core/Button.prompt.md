Primary action trigger — use one `default` button per view; everything else secondary/outline/ghost.
```jsx
<Button>Salvar</Button>
<Button variant="outline" size="sm"><i data-lucide="download"></i>Exportar</Button>
<Button variant="ghost" size="icon" aria-label="Mais"><i data-lucide="ellipsis"></i></Button>
```
Variants: default, secondary, outline, ghost, destructive, link. Sizes: sm (32px), default (36px), lg (40px), icon/icon-sm/icon-lg.