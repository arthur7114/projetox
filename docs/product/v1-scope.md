# Escopo V1

Atualizado 2026-09-22 · base: PRD v2 + PD-001..042

## Lógica

```
PRD
│
├─ requisito claramente V1 ──────┐
├─ hipótese / escopo incerto ────┼─→ DECISÕES (confirmam · alteram · removem · adiam) ─→ V1-SCOPE ATUAL
└─ V2 / fora ────────────────────┘
```

Nem todo IN precisa de PD. Coluna **Base**: `PRD` requisito claro · `PD-NNN` decisão que confirma/altera.

## IN

| Item | Base | Nota |
|---|---|---|
| Auth · Workspace › Company › Users & roles | PRD | plataforma |
| Billing foundation (plano · assinatura · limites) | PRD | estrutura; regras comerciais indefinidas |
| Connections Growth: Meta Ads · Google Ads · GA4 | PRD · PD-006 | OAuth, seleção de contas, status, último sync |
| Connections Commerce: Shopify · Nuvemshop | PRD · PD-006 | seleção de loja |
| Company context (segmento · modelo · objetivos · canais · ofertas) | PRD | progressivo; alimenta IA |
| Home = Command Center + Intelligence | PD-001 | |
| Performance + Explorer guiado | PRD (dashboards) → PD-003 | não é dashboard builder |
| Commerce: receita · pedidos · produtos · clientes · conversão | PRD (copilot e-commerce) → PD-006 · PD-009 | módulo próprio |
| Goals: ROAS · CPL · CPA · orçamento · conversões · receita (+ comercial) | PRD | por company · conta · canal · período |
| Intelligence: detecção por regra + interpretação e recomendação IA | PRD (alertas) → PD-004 · PD-008 · PD-011 | módulo próprio; Home mostra top itens |
| Alertas in-app + e-mail | PRD · PD-037 | regras pré-definidas pelo produto; in-app = sino no header; e-mail com o backend |
| Ask AI: side panel contextual (contexto pinned) + expanded; threads salvas por company | PRD (copilotos) → PD-002 · PD-012 | fora da nav |
| Agents: ~5 capacidades, experiência-base | PRD → PD-005 · PD-039 | taxonomia inicial: criativo · página de destino · plano de mídia · texto · rastreamento |
| Reports: sob demanda · recorrente · web · PDF · link · e-mail · marca do cliente | PRD · PD-007 | |
| Aprender › Formações: catálogo em cards · categorias · busca · formação · aula (player) · materiais · anotações · progresso · certificado | PRD · PD-007 · PD-028 · PD-035 | conteúdo e vídeo reais fora do escopo (mock) |
| Learn › Library: catálogo · categorias · busca · filtros · preview · download | PRD · PD-007 · PD-010 | conteúdo fora do escopo |
| IA externa: API · MCP · tools com permissões | PRD | Settings; sem impacto na nav |
| Rastreabilidade: fonte · conta · período · métrica em toda análise | PRD | regra transversal |
| Detection Rules V1: regras determinísticas (goal · delta · budget · commerce · data quality) | PRD (alertas) · PD-008 · PD-020 | `detection-rules.md`; valores = PROVISIONAL DEFAULTS; usuário só metas + on/off |
| Relação Growth × Commerce via tracking (progressive enhancement) | PD-019 | sem tracking → indisponível + CTA |
| Rotinas: prompts agendados (Copiloto ou agente · frequência · entrega · histórico) | PRD v2 · PD-027 | sub-área de Inteligência; não altera campanhas |
| Integrações como item primário da nav (antes Configurações › Conexões) | PRD v2 · PD-028 | mesmo estado de conexões |
| Início com visões predefinidas (E-commerce · Marketing · Vendas · Demanda) | PRD v2 · PD-029 | sem personalização de blocos; sem loja, só as visões de mídia (PD-040) |
| Multiempresa: seletor com resumo por empresa · estado da empresa separado · Aprender da pessoa | PRD v2 § 9 · PD-040 · PD-041 · PD-042 | protótipo com duas empresas (Norte · Clínica Aurora); criar, editar e arquivar empresa entram com o backend |
| Empresa sem loja (lead): o que depende de receita ou loja sai da tela; funil da página de destino (GA4) no lugar de produtos | PD-040 | ROAS só com receita |

Stack do protótipo: React · TypeScript · Vite · React Router · shadcn/ui (Rhea · Base UI · Lucide · CSS variables) — PD-021.

## OUT (V1)

- Dashboard builder livre (drag-and-drop, widgets) e "Dashboard com IA" como superfície própria — PD-003 · PD-026
- CRM e Serviços como itens de navegação — PD-028 (CRM segue V2)
- Personalização de blocos do Início — PD-029 (LATER)
- Atribuição cross-channel proprietária
- Execução autônoma / ação sem confirmação
- Motor avançado de anomaly detection — PD-008
- Marketplace aberto · gestão de projetos · CRM próprio · BI enterprise · orquestração multiagente complexa
- ERP / MRP / MES / WMS / PCP próprios

## LATER

- Vertical Indústria: Bling · Omie · estoque · demanda · forecast — PD-006 (extensão futura)
- Áreas secundárias fora da nav primária — PD-007: Competitors (ad libraries) · Mentoring / Services · Recommended Tools
- PRD V2: data lake / camada semântica · CRM (HubSpot · RD · Pipedrive) · inteligência proativa avançada · competitiva orgânica · workshop tools · dashboards conversacionais

## UNCERTAIN

| Item | Por que | Resolve |
|---|---|---|
| Execução assistida nas plataformas (preview → confirmação) | depende das APIs; experiência prevista (Action Preview), entrega condicional | descoberta técnica |
| Salvar / compartilhar visões do Explorer | não decidido; não afeta arquitetura | adiado |
