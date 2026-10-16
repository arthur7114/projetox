# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primário:** gestor de marketing/growth interno de uma PME com aquisição digital e loja online (e-commerce/D2C, SaaS ou B2B com mídia paga). Usa diariamente: abre a Home, investiga no Explorer, roda Agents, monta Reports. Confirmado em 2026-09-21.
- **Secundário (PD-006):** dono/fundador (leitura rápida da Home e dos Reports) · agências e gestores multi-company (troca de Company, Performance e Reports para clientes). No protótipo o job da agência é demonstrável (PD-040..042): duas empresas — Norte (e-commerce) e Clínica Aurora (lead, sem loja) —, seletor com "precisa de ação · metas fora" por empresa e tudo separado por empresa.
- Situação: dados espalhados entre mídia (Meta Ads · Google Ads · GA4), loja (Shopify · Nuvemshop) e planilhas; pouco tempo e sem time analítico.

## Product Purpose

Command center de growth e loja que mostra o que mudou e ajuda a agir. Conecta dados, inteligência artificial, conhecimento e execução para que a PME entenda o que está acontecendo, decida o próximo passo e cresça com mais clareza. Sucesso = decisões tomadas com evidência, em menos tempo, com ação registrada.

## Positioning

Não é dashboard, plataforma de cursos, ferramenta de tráfego nem conjunto de agentes: é a combinação. Detecção **determinística** (regras do produto) + interpretação e recomendação **por IA com evidência** (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO, PD-016), sempre rastreável (fonte · conta · período · métrica). Nada executa sozinho: recomendação → preview → confirmação → registro.

## Operating Context

- Company = unidade de contexto (metas · conexões Growth + Commerce · contexto de negócio). Workspace pode ter várias companies.
- Fluxos: Home → Insight → Investigate (Performance/Commerce) → Ask AI → Recomendação → Action Preview / Agent / Report. Módulos funcionam sozinhos (entrada direta em Formações, Processos, Dashboards, Marketing OS, Relatórios, Serviços).
- Menu da revisão de 24/09 (PD-065): Início · Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações). Análise competitiva e Monitor de GEO estão "em breve". Desempenho e E-commerce (dashboards) e Achados (do Início) ficam fora do menu, a um clique. E-commerce e CRM são conectores adicionais (PD-074).
- Ask AI é ação global persistente no header, painel lateral não-modal com contexto pinned; não é rota (PD-002 · PD-012).
- Português (pt-BR) em **todo** texto visível da interface (PD-023). Exceção só para marca de terceiro (Meta Ads · Google Ads · GA4 · Shopify · Nuvemshop · WhatsApp), a marca do produto (The Growth · PD-045), sigla que é o nome da coisa no mercado (ROAS · CPL · CPA · CPM · CTR · UTM · SKU) e os dois nomes de menu do print, "Dashboards" e "Marketing OS" (PD-044). Glossário completo em `docs/product/decisions.md` › PD-023.
- Resultado da mídia no vocabulário da empresa (PD-048): quem vende fala **conversões e CPA** (Norte); quem capta fala **leads e CPL** (Clínica Aurora). Vem de `activeCompany.vocab`.

## Capabilities and Constraints

- Módulos V1 (menu da PD-065): Início (visões escolhidas pela pessoa, Geração de demanda padrão, PD-067; Insights, PD-068; Achados + Detalhe como "ver todos") · Inteligência › Dashboards (predefinidos com "para quem", criar por prompt, compartilhar por link, enviar como relatório, PD-070; Desempenho, E-commerce com Produtos, Clientes e Auditoria da loja, PD-075, e Product Detail fora do menu) · Relatórios (relatórios e resumos da IA, e-mail, WhatsApp, PD-066) · Metas (benchmark, PD-071) · Marketing OS (21 agentes do PRD em conversa, PD-058; vai diminuir) · Formações · Processos (galeria de documentos, PD-072) · Serviços (catálogo, PD-073) · Administração › Integrações (Mídia, E-commerce e CRM adicionais, PD-043 · PD-069 · PD-074) · Configurações (critério de MQL, plano Performance, perfis e convites, créditos de IA) · Onboarding. Em breve: Análise competitiva · Monitor de GEO. Fonte: `docs/product/v1-scope.md`, contratos em `docs/product/screen-contracts.md`.
- Fase atual: **mockup navegável** — seeds estáticos, estado guardado neste navegador (PD-036, "Restaurar dados de exemplo" em Configurações). Com as variáveis do banco no deploy, há login por e-mail e senha (PD-079), a empresa da pessoa ao lado das duas de exemplo, sem número inventado até a primeira fonte (PD-080), a equipe por convite (PD-053 · PD-078) e a Meta Ads conectada de verdade (fase 2 do ADR-002: 13 meses de histórico e sincronização de hora em hora pelo Supabase Cron · PD-081 · PD-082) e Início, Desempenho, Metas e Achados lendo esse dado, com as regras de detecção rodando no banco (fase 3 · PD-083), e a IA de verdade: o Perguntar à IA com o Claude Opus 5.5 e as conversas no banco, a leitura da IA nos achados, os Insights do Início e os Créditos de IA do espaço, com o pedido de recarga ao time (fase 4 · PD-084); sem elas, o protótipo de sempre.
- Notificações no aplicativo chegam ao sino do header (PD-037); e-mail entra com o backend.
- Créditos de IA (PD-057): um saldo da conta para as duas empresas, franquia de 300 por mês. Gasta o que a IA escreve (resposta do Perguntar à IA, entrega de agente, execução de rotina; nas duas conversas, só a resposta com dado custa 1, PD-063 · PD-064), com o custo à vista antes de executar; relatórios, achados, metas e dashboards não gastam. Sem saldo a ação não roda e a tela leva à compra: pacotes de 100 a 500, R$ 0,50 o crédito no de 100 (PD-059); o real só aparece na compra.
- Empresa sem loja (PD-040): o que depende de receita ou loja sai da tela (ROAS · E-commerce) em vez de virar zero; Vendas lê o CRM (PD-069); a relação da campanha é com a página de destino (GA4: sessão → formulário → lead).
- Stack (PD-021): React · TypeScript · Vite · React Router · shadcn/ui (Vega, referência Geist · PD-076 · Base UI · Lucide · CSS variables) · Recharts via shadcn chart · TanStack Table v8. Conversas (Perguntar à IA e Marketing OS): AI SDK (`useChat`) + AI Elements; backend de agentes = Mastra, ainda não implementado — o mock usa transporte simulado e o Copiloto é um agente como os outros (ADR-001). Sem design system paralelo.
- Regras de detecção: thresholds do produto (PROVISIONAL DEFAULTS, PD-020); usuário edita metas e liga/desliga regras.
- Não decidido: dark mode · DataGrid · animação · state global · API layer. Backend (Vercel + Supabase), login (Supabase Auth), primeira fonte real (Meta Ads, PD-060) e modelo padrão (Claude Opus 5) decididos no ADR-002: fases 1 (login, espaço, equipe) e 2 (Meta Ads conectando e sincronizando) implementadas. Decididos depois do PD-021: raio 14px dos contêineres (PD-024) e o Marketing OS — catálogo do PRD (copilotos · apresentações · imagens e design), chat puro, ação só com confirmação, custo por entrega nos créditos da conta (PD-058, substitui a PD-039 · créditos: PD-057).

## Brand Commitments

- Nome **The Growth** (PD-045, marca real entregue pelo usuário em 2026-09-23; antes Growth Co. · PD-022). Símbolo: três barras que sobem num quadrado navy; logotipo "The Growth" + as barras. Transcrição em `docs/product/brand.md`. Repositório continua `projetox`.
- Paleta e tipografia do design system da marca (PD-086 · skill `thegrowth-design`), no modo claro: texto oceano #060B18 · azul #2563EB (ação, link, série atual) · ciano #34D3EA (destaque sobre o oceano) · névoa nos neutros · barra lateral e destaque no oceano. Geist na interface, Poppins no h1 e no KPI. O navy #023759 do símbolo e o preto #000 ficam só no logotipo, que é vetor, não fonte. Recursos de marca (caixa alta acima de título, tile com gradiente, vidro, brilho, grão) só em materiais, nunca nas telas.
- Personalidade (herdada): inteligente · clara · confiante · contemporânea · tecnológica, mas humana.
- Sistema: o elemento da marca são **as barras que sobem**; IA representada por nós, conexões, camadas, movimento — **nunca robôs ou símbolos óbvios**. DO: grids e respiro · destacar dados e decisões · azul como sinal · IA útil. DON'T: foguetes/robôs · poluir · parecer agência · exagerar no neon.
- Voz: linguagem de negócio, densa e analítica; nunca "causa provável" — a hipótese é hipótese. Sem "AI slop" (PD-046): frase curta, sem travessão, sem cadeia "·" longa, sem metacomentário de protótipo, sem frase que explica o produto, sem rótulo em caixa alta acima de título, uma atribuição de IA por bloco. Regras e glossário em `DESIGN.md` › Voz e `decisions.md` › PD-023 · PD-046.

## Evidence on Hand

- Brand Guidelines v1.0 (imagem entregue pelo usuário) → `docs/product/brand.md`.
- PRD gerado com IA em `docs/source/PRD-demand-intelligence.pdf` (vigente desde 2026-09-23; texto em `.txt`; v2 em `PRD-growth-v2.md`, v1 em `PRD-growth.pdf`) — hipóteses, não verdade (hierarquia em `CLAUDE.md`). Conflitos PRD × decisões: `decisions.md` › Conflitos C1–C29; nenhuma pergunta aberta em `open-questions.md` (Q34–Q45 respondidas em 2026-09-23 → PD-047..056).
- **Todos os dados da UI são mock** (`src/mocks/*`): empresas Norte e Clínica Aurora, campanhas, produtos, insights, threads. Não existem clientes, depoimentos, benchmarks, preços ou métricas reais; nada disso pode ser apresentado como real.

## Product Principles

1. Evidência antes de opinião: toda leitura segue DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO.
2. Simplicidade PME: poucas telas, visões prontas, linguagem de negócio, onboarding progressivo.
3. IA em contexto e como apoio à decisão: pergunta onde ela surge; nada executa sem confirmação.
4. Modular: cada módulo vale sozinho e se conecta quando faz sentido; sem jornada obrigatória.
5. Opera acima dos sistemas: não substitui ads, analytics, loja ou ERP.

## Accessibility & Inclusion

WCAG 2.2 AA como piso (confirmado 2026-09-21): contraste ≥ 4.5:1 em texto, foco visível, tudo operável por teclado. Slate #94A3B8 nunca como cor de texto.
