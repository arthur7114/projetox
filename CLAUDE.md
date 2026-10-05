# CLAUDE.md — Plataforma de Growth (projetox)

Fase atual: **protótipo navegável com dados de exemplo**, saindo para dado real (ADR-002). As telas contratadas estão implementadas, nas duas empresas do seed, e publicadas no preview da Vercel. As fases 1 (login, espaço de trabalho, empresa real e equipe), 2 (Meta Ads conectando e sincronizando de verdade), 3 (Início, Desempenho, Metas e Achados da empresa real lendo a Meta Ads · PD-083) e 4 (a IA de verdade: Perguntar à IA, leitura do achado, Insights e créditos no servidor · PD-084) estão implementadas e ligam quando o deploy tem as variáveis do banco, da Meta e da Anthropic; sem elas, o app é o protótipo sem login (PD-080). Ver "Fase atual" no fim.

## Fonte de verdade

```
1. Decisão explícita do usuário
        ↓
2. docs/product/*        (decisions.md prevalece entre eles)
        ↓
3. PRD  docs/source/PRD-demand-intelligence.pdf (vigente · 2026-09-23 · texto em .txt) · PRD-growth-v2.md (v2) · PRD-growth.pdf (v1)   (input gerado com IA: hipóteses, não verdade)
        ↓
4. Inferência do Claude
```

- Nunca usar o PRD para sobrescrever silenciosamente uma decisão registrada.
- `PRD ≠ decisão atual` → registrar o conflito em `docs/product/decisions.md` (seção Conflitos) e seguir a decisão atual.
- Inferência própria relevante nunca vira decisão em silêncio → `NEED DECISION` (abaixo).

## Comunicação

- Respostas curtas, objetivas, altamente escaneáveis. Se 5 linhas resolvem, 5 linhas.
- Não repetir contexto já conhecido. Não explicar conceitos básicos sem pedido.
- Decisão → direto ao ponto. Máximo 3–5 opções por vez.
- Perguntas de produto em formato A/B/C. Agrupar dúvidas relacionadas em uma única rodada.
- Português, inclusive na interface (PD-023): nenhum texto visível fica em inglês. Exceção só para marca de terceiro (Meta Ads · Google Ads · GA4 · Shopify), a marca do produto (The Growth · PD-045), sigla que é o nome da coisa no mercado (ROAS · CPL · CPA · CPM · CTR · UTM · SKU · MQL · GEO) e os dois nomes de menu do print (Dashboards · Marketing OS · PD-044). Glossário em `decisions.md` › PD-023.

## Comunicação visual

Telas, layouts, navegação, arquitetura de informação, jornadas, estados, componentes → **ASCII antes de descrição longa**.

```
┌─────────────────────────────────────────┐
│ Company ▾                 Last 30 days ▾│
├─────────────────────────────────────────┤
│ Revenue   ROAS   CPL   Spend            │
├──────────────────────┬──────────────────┤
│ Performance          │ Needs attention  │
│     chart            │ ⚠ CPL +21%       │
│                      │ → Investigate    │
└──────────────────────┴──────────────────┘
```

```
Home → Insight → Investigate → Performance → Ask AI → Recommendation
```

Decisão visual ambígua → validar em ASCII com o usuário **antes** de implementar.

## Resposta após alterações

```
FEITO
✓ X
✓ Y

DECISÃO
→ Z

ABERTO
? A ou B?
```

Sem relatórios enormes de alterações. Omitir seções vazias.

## Decisões e documentação viva

- Decisão nova ou mudança de decisão (em conversa ou implementação) → atualizar a documentação afetada **NA MESMA TAREFA**. Não esperar pedido.

```
"Performance não terá mais tabs por plataforma"
→ decisions.md                 (nova PD, a antiga vira Superseded)
→ information-architecture.md
→ screen-contracts.md          (se afetado)
```

- Não criar decisão nova silenciosamente durante implementação. Precisa decidir algo relevante:

```
NEED DECISION

A — ...
B — ...
```

e validar com o usuário.

- `PD-NNN` em `decisions.md` **só para decisão estrutural de produto** (módulo, nav, padrão transversal, escopo, regra). Decisão local de tela → `Decision log` no contrato em `screen-contracts.md`. Formato fixo (Status / Date / Decision / Why / Impacts).
- `open-questions.md` só recebe o que bloqueia ou altera experiência/escopo. Resposta → vira PD e sai da lista.

## Product Doc Guard (hooks)

`.claude/settings.json` roda `scripts/product-doc-guard/guard.js` em `PostToolUse` e `Stop`.
Impacto de produto sem doc atualizado → o encerramento é bloqueado com a lista do que falta.

- Impacto = navegação, tela criada/removida/renomeada, responsabilidade de tela, jornada/etapa, escopo, flags. Cosmético (padding, cor, texto) não conta.
- Falso positivo real → `node scripts/product-doc-guard/guard.js ack "<motivo curto>"` e citar o ack no FEITO. Nunca usar ack para pular documentação devida.
- Detalhes: `scripts/product-doc-guard/README.md`.

## UI

Stack (PD-021): React · TypeScript · Vite · React Router · shadcn/ui (Style Vega · Base UI · Lucide · CSS variables). `components.json` é a fonte da configuração shadcn.
Design system (PD-076 · PD-086): estilo Vega do shadcn com os tokens do design system da marca no modo claro (skill `thegrowth-design`). Botão de 32/36px com raio 5,2px, primário azul #2563EB, outline e ghost; ícone em botão só com estado ou função (nunca ✨ em ação de IA, nunca ladrilho de ícone em item); Geist na interface e Poppins só no h1 (`font-display text-2xl`) e no valor de KPI; link de texto em `text-link`; barra lateral e cartão de destaque no oceano (`bg-brand-ocean`); conversa ocupa a página. Os recursos de marca do pacote (caixa alta acima de título, tile com gradiente, vidro, brilho, grão) são para slides e materiais, não para telas.

```
UI IMPLEMENTATION ORDER

1. procurar componente existente no shadcn/ui
2. compor componentes shadcn
3. customizar com Tailwind/tokens existentes
4. criar componente próprio somente se 1–3 não resolverem
```

```
Never create a parallel design system.

Do not create generic primitives such as:
Button · Dialog · Select · Tabs · Sheet · Tooltip · Card · Table
when shadcn already provides them.
```

Componentes próprios **de domínio** são permitidos (MetricCard · InsightItem · EvidenceBlock · ContextChips), sempre compostos sobre primitives existentes.
Adicionar primitive: `npx shadcn@latest add <nome>` — nunca copiar à mão nem editar `src/components/ui/*` sem motivo.
Link com cara de botão: `<Link className={cn(buttonVariants(…))}>`, sempre dentro de `cn()` (sem o merge, o `outline` perde a borda); nunca `Button` com `nativeButton={false}` e `render={<Link />}` (o Base UI marca `role="button"` e a navegação é anunciada como botão).

IA e conversa (ADR-001 · PD-058): **AI Elements** em `src/components/ai-elements/` (registry: `npx shadcn@latest add https://registry.ai-sdk.dev/<nome>.json`) sobre `useChat` do AI SDK. Chat, mensagem, ferramenta, raciocínio, fontes, sugestão, confirmação e artefato vêm de lá, nunca de componente próprio. Ao instalar um novo: adaptar para Base UI (`render`, `in-data-panel-open`) e traduzir rótulos (PD-023). Agentes = formato do Mastra (`mocks/agent-catalog.ts` · `features/ask-ai/runtime/copilot.ts`: `id` · `instructions` · `tools`); as duas conversas (Marketing OS e Perguntar à IA) falam com a tela pelo `ScriptedTransport` (`src/lib/scripted-stream.ts`, um ChatTransport) — nunca acoplar a tela ao mock. Conversa nova carrega sob demanda (rota `lazy` ou import ao abrir): AI Elements não entra no bundle das telas. Skills: `.claude/skills/mastra` (verificar a API do Mastra na doc atual antes de escrever código) e `.claude/skills/ai-elements`.

Hierarquia de referência visual:
```
Product decisions → Screen contracts → shadcn/Vega (Geist) → Impeccable refinement
```
Impeccable refina; não pode contradizer contratos de tela nem decisões de produto.

Voz e composição sem "AI slop" (PD-046 · `DESIGN.md` › Voz): sem travessão em frase, cadeia "·" ≤ 2, sem metacomentário de protótipo ("no protótipo", "entra com o backend"), sem eyebrow acima de título, tracejado só para lacuna de dado, pílula só na exceção, uma atribuição de IA por bloco. Vale para tela e para seed.

Marca (PD-045 · PD-086 · `docs/product/brand.md`): **The Growth** · símbolo das três barras · logotipo vetorial em `src/components/shell/brand-mark.tsx` (nunca recriar com fonte parecida nem raster; o navy `#023759` fica só nele). Paleta e fontes do design system da marca: oceano, azul, ciano, névoa, Geist e Poppins. Só via tokens em `src/styles/globals.css`; nunca hex solto em componente.
Não decidido (usar default Vega): dark mode · DataGrid · animação · state global · API layer. Decidido no ADR-002 (fases 1 a 4 implementadas; as seguintes só quando o usuário pedir): backend = Vercel + Supabase (Postgres, login, arquivos) com a API do Mastra na Vercel e dados em São Paulo; login = Supabase Auth; primeira fonte real = Meta Ads, depois Google Ads + GA4 (PD-060); modelo padrão = Claude Opus 5.5 (PD-084, no lugar do Opus 5), com custo a medir antes de mexer em créditos (PD-057 · PD-059 · `interno.custo_da_ia`). Decidido: backend de agentes = Mastra (ADR-001): nos exemplos o mock não roda servidor nem modelo; na empresa real o Copiloto roda no servidor (`server/ia/*` · `server/rotas/ia.ts`), um agente por pergunta, fora do registro do Mastra; o protótipo guarda a sessão no navegador (PD-036 · `src/lib/persist.ts`), separada por empresa (PD-042); duas empresas no seed — Norte e Clínica Aurora, sem loja (PD-040 · `src/mocks/companies.ts`). Dado novo de mock é sempre por empresa, e o que depende de loja ou receita consulta `activeCompany.hasStore`; o nome do resultado vem de `activeCompany.vocab` (conversões e CPA na Norte, leads e CPL na Aurora · PD-048). Menu = o da revisão de 24/09 (PD-065 · `src/components/shell/nav.ts`, substitui o print da PD-044): não mudar item, submenu, ordem ou nome sem decisão. E-commerce e CRM são conectores adicionais (PD-074); o que depende de CRM consulta a conexão de CRM da empresa (PD-069). Conectar fonte = diálogo de 3 passos com escolha de conta (PD-043 · `features/integrations/components/connect-dialog.tsx`); conta sem histórico fica em primeira sincronização, nunca finge dado. Créditos de IA (PD-057 · `src/app/credits.tsx`): todo recurso novo que a IA escreve chama `gastar` (no Marketing OS: a entrega custa o do agente, depois dela só a resposta com dado custa 1 e nada refaz o documento, a pergunta do agente não gasta · PD-058 · PD-061 · PD-063; no Perguntar à IA, só a resposta com dado, cobrada quando chega · PD-064), mostra o custo antes e não roda sem saldo (`CreditsNote`); o saldo é da conta (escopo "pessoa"), e chave nova de escopo "pessoa" entra em `PERSON_KEYS` (`src/lib/persist.ts`).

Estrutura: `src/app` (router, providers) · `src/components/ui` (shadcn) · `src/components/ai-elements` (AI Elements) · `src/components/shell` · `src/features/<área>` · `src/lib` · `src/mocks` · `src/styles` · `server/` (API: Hono + Mastra) · `api/index.ts` (Vercel Function) · `supabase/` (migrations e config).
Validar antes de concluir: `npm run typecheck && npm run lint && npm run build` + guard selftest; mexeu em `supabase/migrations`, também `npm run db:test`; mexeu em login, conta, empresa real, fontes ou API, também `npm run e2e` (`scripts/e2e`: Supabase Auth de verdade, API, uma Meta de mentira e o build no Chromium).
Banco (ADR-002 › Notas de implementação): RLS em toda tabela; membros e convites só mudam por função do banco (confere perfil e limite, grava evento); a API chama o banco com o token de quem está logado e devolve código de erro (a tela escolhe o texto); a chave secreta só nas funções `fonte_*` (token da fonte e job) e `ia_*` (job da IA e registro de uso), depois de a sessão dizer quem é a pessoa (Administrador, nas `fonte_*`); token de fonte só cifrado (`server/fontes/cofre.ts`). Crédito de IA da empresa real é do espaço, no banco: o débito acontece no servidor (`cobrar_resposta`), nunca na tela.
Empresa real (PD-080 · `mocks/companies.ts` › `empresaReal`): com uma aberta, os mocks seguem lendo a Norte por baixo e a shell põe a lacuna de fonte no lugar das telas de dado; Início, Desempenho, Metas e Achados têm a versão `*-empresa-real.tsx`, que lê a API por `lib/conta/dados.ts` (PD-083); o Perguntar à IA, `ask-panel-empresa-real.tsx`, e Configurações › Créditos de IA, `creditos-empresa-real.tsx`, leem por `lib/conta/ia.ts` (PD-084). Tela nova que não lê dado da empresa entra em `lib/conta/rotas.ts`; dado da empresa real vem da API, nunca de `src/mocks`. Só vão para o navegador as variáveis listadas uma a uma no `vite.config.ts`.

## Ferramentas

- **Impeccable** (design skill) em `.claude/skills/impeccable`; hooks compartilhados em `.claude/settings.json`. Usar `/impeccable` só quando começar trabalho de UI.
- `PRODUCT.md` (verdade de produto para o Impeccable, derivada de `docs/product/*`) e `DESIGN.md` + `.impeccable/design.json` (sistema visual registrado a partir do código). Se divergirem de `decisions.md`/`brand.md`, estes prevalecem e o arquivo do Impeccable é atualizado.

## Fase atual — só o que foi contratado

- Tela nova, ou mudança de responsabilidade de uma tela, só com contrato validado em `screen-contracts.md`, na ordem combinada com o usuário.
- Backend e login decididos no ADR-002; fases 1 (telas 20 a 20.3 · PD-078 · PD-079 · PD-080), 2 (Meta Ads de verdade, contrato 14), 3 (Início, Desempenho, Metas e Achados lendo a Meta Ads · PD-083) e 4 (Perguntar à IA, leitura do achado, Insights, créditos no servidor e medição do custo · PD-084) implementadas, falta a configuração do usuário (ADR-002 › Notas › "Para usar de verdade"). Histórico e o evento que vira resultado estão na PD-081; pipeline e frequência na PD-082 (Supabase como banco e agenda: Supabase Cron chama `/api/tarefas/sincronizar` de hora em hora; sem lake, sem ELT de terceiros, sem n8n no pipeline); as regras de detecção rodam no banco (`interno.detectar`, `detection-rules.md` › Implementação). A IA que roda sozinha (leitura e Insights) não gasta crédito da conta e entra na medição (Q86 A). A seguir, só quando o usuário pedir: fase 4b (agentes do Marketing OS com dado real) ou fase 5 (Google Ads + GA4). State global, biblioteca de cache da API e DataGrid seguem sem decisão (as telas reais leem com fetch simples). Gráfico pelo `chart` do shadcn (Recharts) e tabela pelo TanStack Table, como já está no código. Agentes: Mastra decidido no ADR-001, implementação só quando o usuário pedir.
- Ask AI não é rota primária; estado expanded ainda sem decisão de rota.
