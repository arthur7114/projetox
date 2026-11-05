# CLAUDE.md — Plataforma de Growth (projetox)

Fase atual: **produto real com login, sem dados de exemplo** (PD-087, reforma de 2026-10-16). Não há mais protótipo nem empresas de exemplo (Norte e Clínica Aurora saíram): toda tela lê o banco pela API, com a empresa da pessoa. Implementado: login, espaço de trabalho, empresas e equipe (fase 1); Meta Ads de verdade (fase 2); Início, Desempenho, Metas e Achados (fase 3); a IA pelo OpenRouter no Perguntar à IA, na leitura do achado e nos Insights, com a chave do espaço e imagens na conversa (PD-088 · PD-089 · ADR-003); Marketing OS com os agentes no servidor (PD-090); Dashboards com criar por prompt e link público (PD-091); Relatórios e Resumos da IA com agenda e e-mail (PD-092); notificações (PD-093); Formações, Processos e Serviços do banco (PD-094). Mercado › Concorrentes e Tendências (PD-110 a PD-116) e o Monitor de GEO/AEO (PD-117 a PD-121) leem dado real pela DataForSEO e pela SearchAPI: nenhuma área mostra mais dado de exemplo. Sem as variáveis do banco no deploy, o app mostra "Configuração pendente". Ver "Fase atual" no fim.

**Trabalho em andamento:** `docs/qualidade/proxima-rodada.md` guarda o que ficou pela metade entre máquinas. Leia no começo de toda sessão. Se o Arthur pedir para continuar ou retomar, ou abrir a conversa sem tarefa definida, de qualquer jeito que diga isso ("comece", "bora", "vamos", "o que falta?"), siga o roteiro antes de qualquer outra coisa.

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
- Inferência própria relevante nunca vira decisão em silêncio: vira PD registrada (abaixo, "Decisões e documentação viva").

## Comunicação

- Respostas curtas, objetivas, altamente escaneáveis. Se 5 linhas resolvem, 5 linhas.
- Não repetir contexto já conhecido. Não explicar conceitos básicos sem pedido.
- Decisão → direto ao ponto. Máximo 3–5 opções por vez.
- Perguntas de produto em formato A/B/C. Agrupar dúvidas relacionadas em uma única rodada.
- Português, inclusive na interface (PD-023): nenhum texto visível fica em inglês. Exceção só para marca de terceiro (Meta Ads · Google Ads · GA4 · Shopify), a marca do produto (Reven · PD-230), sigla que é o nome da coisa no mercado (ROAS · CPL · CPA · CPM · CTR · UTM · SKU · MQL · GEO) e os dois nomes de menu do print (Dashboards · Marketing OS · PD-044). Glossário em `decisions.md` › PD-023.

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

Português normal e curto, sem bloco FEITO/DECISÃO/ABERTO nem seções com rótulo. O usuário alterna entre muitas sessões: comece pelo resultado em uma frase, depois só o que ele precisa fazer ou decidir (lista curta, se houver). A resposta se entende sozinha, sem depender do resto da conversa.

## Decisões e documentação viva

- Decisão nova ou mudança de decisão (em conversa ou implementação) → atualizar a documentação afetada **NA MESMA TAREFA**. Não esperar pedido.

```
"Performance não terá mais tabs por plataforma"
→ decisions.md                 (nova PD, a antiga vira Superseded)
→ information-architecture.md
→ screen-contracts.md          (se afetado)
```

- Decisão de produto é do Claude (Arthur, 2026-10-19: "tu tem que tomar a decisão por conta própria e depois tem que passar no seu crivo"): decidir pela persona, pelos casos de uso (`docs/qualidade/casos-de-uso.md`), pelas referências (`docs/qualidade/referencias/`) e pela régua (`docs/qualidade/regua.md`), registrar a PD com "Decidida por Claude" e o porquê, implementar e auditar com as skills de qualidade. Nunca em silêncio: a decisão vai para o doc e para o relatório, uma linha cada, para o Arthur revisar. Só perguntar o que é irreversível ou sai do produto (dinheiro, publicar, mandar mensagem, segredo).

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
Design system (PD-076 · PD-086): estilo Vega do shadcn com os tokens do design system da marca no modo claro (skill `thegrowth-design`). Botão de 32/36px com raio 5,2px, primário azul #2563EB, outline e ghost; ícone em botão só com estado ou função (nunca ✨ em ação de IA, nunca ladrilho de ícone em item; a exceção é a arte própria de cada agente nos cartões de Agentes · PD-140); Geist na interface e Poppins só no h1 (`font-display text-2xl`) e no valor de KPI; link de texto em `text-link`; barra lateral e cartão de destaque no oceano (`bg-brand-ocean`); conversa ocupa a página. Os recursos de marca do pacote (caixa alta acima de título, tile com gradiente, vidro, brilho, grão) são para slides e materiais, não para telas.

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

IA e conversa (ADR-001 · PD-058): **AI Elements** em `src/components/ai-elements/` (registry: `npx shadcn@latest add https://registry.ai-sdk.dev/<nome>.json`) sobre `useChat` do AI SDK. Chat, mensagem, ferramenta, raciocínio, fontes, sugestão, confirmação e artefato vêm de lá, nunca de componente próprio. Ao instalar um novo: adaptar para Base UI (`render`, `in-data-panel-open`) e traduzir rótulos (PD-023). Agentes = formato do Mastra (`id` · `instructions` · `tools`), no servidor: o Copiloto do Perguntar à IA em `server/ia/copiloto.ts` e os agentes do Marketing OS em `server/ia/agentes/*` (catálogo, instruções e entrega), com o modelo do OpenRouter que o espaço escolheu (`server/ia/modelo.ts` · `server/ia/configuracao.ts` · PD-088 · ADR-003). As conversas (Perguntar à IA, Marketing OS e Criar dashboard) falam com a API pelo `DefaultChatTransport` do AI SDK; imagem vai como parte `file` com `url: "anexo:<id>"`, depois de subir por `enviarAnexos` (`src/lib/conta/anexos.ts` · PD-089). O `ScriptedTransport` e os roteiros de mock saíram na limpeza de 16/10 (PD-087). Conversa nova carrega sob demanda (rota `lazy` ou import ao abrir): AI Elements não entra no bundle das telas. Skills: `.claude/skills/mastra` (verificar a API do Mastra na doc atual antes de escrever código) e `.claude/skills/ai-elements`.

Hierarquia de referência visual:
```
Product decisions → Screen contracts → shadcn/Vega (Geist) → Impeccable refinement
```
Impeccable refina; não pode contradizer contratos de tela nem decisões de produto.

Voz e composição sem "AI slop" (PD-046 · `DESIGN.md` › Voz): sem travessão em frase, cadeia "·" ≤ 2, sem metacomentário de protótipo ("no protótipo", "entra com o backend"), sem eyebrow acima de título, tracejado só para lacuna de dado, pílula só na exceção, uma atribuição de IA por bloco. Vale para tela e para seed.

Marca (PD-045 · PD-086 · PD-230 · `docs/product/brand.md`): **Reven** (nome e logotipo com as três barras; The Growth é o grupo que vende os Serviços), vetorial em `src/components/shell/brand-mark.tsx` (nunca recriar com fonte parecida nem raster; o preto e o cinza das barras ficam só nele e no símbolo). Paleta e fontes do design system da marca: oceano, azul, ciano, névoa, Geist e Poppins. Só via tokens em `src/styles/globals.css`; nunca hex solto em componente.
Não decidido (usar default Vega): dark mode · DataGrid · state global · biblioteca de cache da API. Animação decidida (PD-163): biblioteca `motion` com os tokens de `src/components/movimento/tokens.ts` e `--dur-*`/`--ease-*` do `globals.css` (100, 160, 240, 360 e 600 ms, curva de chegada, sem quique), as primitivas de `src/components/movimento` (cascata, troca de rota, número que rola, gráfico que se desenha, as barras da marca como IA trabalhando) e o movimento reduzido do sistema respeitado; tokens de cor, sombra, raio, espaço e tipo da passada visual na PD-162. Decidido no ADR-002: backend = Vercel + Supabase (Postgres, login, arquivos) com a API (Hono + Mastra) na Vercel e dados em São Paulo; login = Supabase Auth, obrigatório (PD-087); primeira fonte real = Meta Ads, depois Google Ads + GA4 (PD-060). IA da pessoa (PD-088 · PD-130 · ADR-003): a chave é do espaço, a da Anthropic, a da OpenAI ou a do OpenRouter (Conectar por OAuth com PKCE, ou colar), com a da plataforma como reserva limitada a US$ 3 por espaço no mês (PD-131); o espaço escolhe o modelo numa lista curta (`MODELOS` em `server/ia/modelo.ts`, padrão GPT-6.1 Sol) e a ordem de quem responde está em `server/ia/configuracao.ts`; o custo entra na medição com a origem da chave (`registrarUso` › `ia_medir_uso`). Conector MCP em `/api/mcp` (PD-132): a pessoa usa a The Growth no Claude ou no ChatGPT dela, com o OAuth do Supabase Auth. Sem chave nenhuma, a API responde `ia_sem_configuracao` e a tela leva a Integrações › Inteligência artificial. Decidido: backend de agentes = Mastra (ADR-001): o Copiloto e os agentes do Marketing OS rodam no servidor, um agente por pedido, fora do registro do Mastra. O navegador guarda só preferência de interface (menu recolhido, visão escolhida, favoritos, rascunho · PD-087 · `src/lib/persist.ts`, por empresa ou por pessoa); dado de negócio (metas, decisões, conversas, relatórios, conexões, créditos) fica no banco. Sem dados de exemplo: nenhuma área fica em Beta desde 20/10 (Mercado e Monitor de GEO/AEO reais) e `src/mocks/beta/` saiu. A empresa aberta vem de `src/lib/conta/empresa-aberta.ts` (`empresaAberta`, `vocab`, `switchCompany`), nunca de `@/mocks/companies`; o nome do resultado vem de `vocab` (conversões e CPA para quem vende, leads e CPL para quem capta, conversas e custo por conversa para quem atende por mensagem · PD-048 · PD-097, automático pelo que as campanhas otimizam), e receita e ROAS só aparecem para quem vende. Menu = o do The Growth OS (PD-103 · `src/components/shell/nav.ts`, substitui a PD-065): Início · Agentes · Inteligência ▸ Dashboards, Relatórios, Metas · Mercado ▸ Concorrentes, Tendências (PD-110 a PD-116) · Monitor de GEO/AEO (PD-117) · Conhecimento · Administração; Formações e Serviços ocultos (as rotas levam ao Início). Não mudar item, submenu, ordem ou nome sem decisão. Gráfico e cartão visual só pela biblioteca de widgets (PD-104 · `shared/widgets` e `src/components/widgets`); conversa só pela caixa única (PD-105 · `src/components/conversa`). E-commerce e CRM são conectores adicionais (PD-074). Fonte sem conector (Google Ads, GA4, Shopify, Nuvemshop, CRMs) aparece em Integrações como "Em breve", e a tela que depende dela mostra o conector que falta, nunca zero nem exemplo (PD-095). Conectar a Meta Ads = autorizar, escolher a conta e importar o histórico (PD-043 · `features/integrations/conectar-meta-dialog.tsx`); conta sem histórico fica em primeira sincronização, nunca finge dado. Créditos de IA saíram do produto (PD-131, no lugar da PD-057): nenhuma tela mostra saldo ou custo, o servidor não bloqueia nem chama `cobrar*`, e o "Gerar agora" do relatório abre por `relatorio_abrir`. Sem IA (sem chave, ou a reserva acabou), a API responde `ia_sem_configuracao` ou `ia_limite_da_reserva` e a tela leva a Integrações › Inteligência artificial. O dossiê da empresa (PD-129 · `server/ia/dossie.ts`: `lerDossie`, `dossieEmTexto`) é o contexto de toda a IA. Agentes começa pela conversa (PD-141): o pedido vai a `POST /api/empresas/:id/agentes/encaminhar`, que escolhe o agente que roda na empresa ou o copiloto; os agentes respondem com widgets (`mostrar_widget`), "Aplicar com agente" só leva a agente que roda (PD-142) e as instruções seguem o vocabulário da conta (PD-143).

Estrutura: `src/app` (router, providers) · `src/components/ui` (shadcn) · `src/components/ai-elements` (AI Elements) · `src/components/shell` · `src/features/<área>` · `src/lib` (`src/lib/conta/*`: hooks e chamadas da API) · `src/content` (catálogos de Processos e Serviços) · `src/styles` · `server/` (API: Hono + Mastra; `server/rotas/*` uma por área, `server/ia/*` e `server/ia/agentes/*` a IA, `server/dashboards/*` peças e links, `server/relatorios/*` corpo, agenda e entrega, `server/fontes/*` a Meta Ads) · `api/index.ts` (Vercel Function) · `supabase/` (migrations e config). Não há mais mock (`src/mocks` saiu).
Validar antes de concluir: `npm run typecheck && npm run lint && npm run build` + guard selftest; mexeu em `supabase/migrations`, também `npm run db:test`; mexeu em login, conta, empresa, fontes, IA ou API, também `npm run e2e` (`scripts/e2e`: Supabase Auth de verdade, API, uma Meta e um OpenRouter de mentira e o build no Chromium).
Banco (ADR-002 › Notas de implementação): RLS em toda tabela; escrita só por função do banco (`security definer`, confere perfil e limite, grava evento); a API chama o banco com o token de quem está logado e devolve código de erro (a tela escolhe o texto); a chave secreta só nas funções `fonte_*` (token da fonte e job), `ia_*` (job da IA, uso e anexo), `conteudo_*` (edição das Formações pela equipe da plataforma) e nos jobs da agenda (sincronização e relatórios), depois de a sessão ou o `CRON_SECRET` dizer quem chama; o que abre sem login (link do dashboard, validação do certificado) passa por função com grant a `anon` que confere o token ou o código. Token de fonte e chave do OpenRouter do espaço só cifrados (`server/fontes/cofre.ts`). Avisos do sino por `interno.notificar_pessoa` e `interno.notificar_empresa`, com chave para não repetir (PD-093).
Empresa aberta (PD-087): toda pessoa logada tem uma, do banco; sem nenhuma, a shell leva a `/onboarding` (criar a primeira e Comece por aqui). Cada tela lê a API pelos hooks de `src/lib/conta/*` (`chamarApi` e fetch simples, sem biblioteca de cache) e cuida da própria lacuna de fonte e da própria falha ("Tentar de novo"); a shell não troca tela por aviso. Dado da empresa vem da API, nunca de `src/mocks`. Só vão para o navegador as variáveis listadas uma a uma no `vite.config.ts`.

## Ferramentas

- **Impeccable** (design skill) em `.claude/skills/impeccable`; hooks compartilhados em `.claude/settings.json`. Usar `/impeccable` só quando começar trabalho de UI.
- `PRODUCT.md` (verdade de produto para o Impeccable, derivada de `docs/product/*`) e `DESIGN.md` + `.impeccable/design.json` (sistema visual registrado a partir do código). Se divergirem de `decisions.md`/`brand.md`, estes prevalecem e o arquivo do Impeccable é atualizado.

## Fase atual — só o que foi contratado

- Tela nova, ou mudança de responsabilidade de uma tela, só com contrato validado em `screen-contracts.md`, na ordem combinada com o usuário. A reforma de 2026-10-16 (PD-087 a PD-096) foi decidida pelo Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 15/10 à noite), seguindo padrões de mercado, e os contratos foram atualizados na mesma tarefa; o usuário revisa.
- Implementado e ligado quando o deploy tem as variáveis (`.env.example`; ADR-002 › Notas › "Para usar de verdade"):
  - fases 1 a 4 do ADR-002: login e equipe (telas 20 a 20.3 · PD-078 · PD-079), Meta Ads de verdade (contrato 14 · PD-081 · PD-082), Início, Desempenho, Metas e Achados (PD-083), a IA nos achados e nos Insights e os créditos no servidor (PD-084);
  - reforma de 16/10: fim dos exemplos e login obrigatório (PD-087); IA pelo OpenRouter com a chave e o modelo do espaço (PD-088 · ADR-003); imagens nas conversas (PD-089); Marketing OS com os agentes no servidor e barra de conversas (PD-090); Dashboards predefinidos, por prompt e por link público (PD-091); Relatórios e Resumos da IA com agenda e e-mail (PD-092); notificações no banco (PD-093); Formações editadas pela equipe da The Growth, Processos e Serviços com pedido real (PD-094); fontes sem conector como "Em breve" (PD-095); o link do dashboard para quem só olha (PD-096); Comece por aqui (`/onboarding?passos=1`).
- Conta de demonstração (PD-231): a Brisa Home, empresa inventada com `empresas.demonstracao`, que só o login de `DEMO_EMAIL` vê, para gravar o produto. `npm run demo:criar` · `demo:atualizar` (na manhã da gravação) · `demo:apagar`; semente em `scripts/demo/semente.sql`, como rodar e o que não clicar em `scripts/demo/README.md`. A fila de sincronização, a agenda dos relatórios e a coleta do GEO ignoram a empresa marcada. Dado inventado só nela, nunca em conta real.
- Pipeline (PD-081 · PD-082): Supabase como banco e agenda; o Supabase Cron chama `/api/tarefas/sincronizar` de hora em hora e `/api/tarefas/relatorios` a cada 15 minutos (PD-092), com o `CRON_SECRET`; sem lake, sem ELT de terceiros, sem n8n. As regras de detecção rodam no banco (`interno.detectar`, `detection-rules.md` › Implementação). A IA que roda sozinha (leitura e Insights) não gasta crédito da conta e entra na medição (Q86 A).
- A seguir, só quando o usuário pedir: fase 5 (Google Ads + GA4), loja e CRM (hoje "Em breve" · PD-095), WhatsApp nos relatórios, e-mail das notificações, perfil só leitura (PD-096) e dado real nas áreas Beta. State global, biblioteca de cache da API e DataGrid seguem sem decisão. Gráfico pelo `chart` do shadcn (Recharts) e tabela pelo TanStack Table, como já está no código.
- Limpeza feita (16/10): saíram o resto de `src/mocks/*`, o `ScriptedTransport` e os providers de exemplo de `src/app/*` (créditos, conexões, metas, triagem, relatórios, rotinas). `src/app/providers.tsx` guarda só a sessão e preferência de interface (aviso das Formações, agentes favoritos, sino).
- Ask AI não é rota primária; estado expanded ainda sem decisão de rota.
