# Escopo V1

Atualizado 2026-09-23 · base: PRD Demand Intelligence (vigente) + PD-001..046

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
| Auth · Workspace › Company › Users & roles | PRD | plataforma; **fora do protótipo** (PD-021 · C25). Papéis e convites: Q40 |
| Billing foundation (plano · assinatura · limites) | PRD | estrutura; regras comerciais indefinidas |
| Connections Growth: Meta Ads · Google Ads · GA4 | PRD · PD-006 · PD-043 | conectar em 3 passos (autorizar · escolher conta · sincronizar), uma conta por fonte na empresa, trocar conta, status, último sync; conta nova = primeira sincronização (no protótipo não termina) |
| Connections Commerce: Shopify · Nuvemshop | PRD · PD-006 · PD-043 | mesmo fluxo, escolha de loja |
| Company context (segmento · modelo · objetivos · canais · ofertas) | PRD | progressivo; alimenta IA |
| Home = Command Center + Intelligence | PD-001 | |
| Menu consolidado do PRD, como no print (Início · Inteligência › Dashboards · Relatórios · Programação · Metas · E-commerce · CRM · Marketing OS · Formações · Processos › Ferramentas · Playbooks · Serviços · Administração › Integrações · Configurações) | PRD · PD-044 | submenus abrem e fecham; CRM · Ferramentas · Serviços marcados "em breve" |
| Dashboards: central de predefinidos por área (Marketing · Geração de demanda · E-commerce · Vendas) que abrem os exploradores | PRD (2.1) · PD-044 · PD-003 | Vendas em breve (CRM); personalizados e "Criar dashboard" em breve |
| Performance + Explorer guiado | PRD (dashboards) → PD-003 | não é dashboard builder; é o dashboard de Marketing (fora do menu, PD-044) |
| Commerce: receita · pedidos · produtos · clientes · conversão | PRD (copilot e-commerce) → PD-006 · PD-009 | módulo próprio |
| Goals: ROAS · CPL · CPA · orçamento · conversões · receita (+ comercial) | PRD | por company · conta · canal · período; no protótipo, só o mês corrente e as métricas do Início (Q41) |
| Intelligence: detecção por regra + interpretação e recomendação IA | PRD (alertas) → PD-004 · PD-008 · PD-011 · PD-044 | Achados = "alertas e oportunidades" do Início (fora do menu); Home mostra top itens |
| Alertas in-app + e-mail | PRD · PD-037 | regras pré-definidas pelo produto; in-app = sino no header; e-mail com o backend |
| Ask AI: side panel contextual (contexto pinned) + expanded; threads salvas por company | PRD (copilotos) → PD-002 · PD-012 | fora da nav |
| Agents: ~5 capacidades, experiência-base | PRD → PD-005 · PD-039 · PD-044 | no menu: Marketing OS; taxonomia inicial: criativo · página de destino · plano de mídia · texto · rastreamento |
| Reports: sob demanda · recorrente · web · PDF · link · e-mail · marca do cliente | PRD · PD-007 | |
| Formações: catálogo em cards · categorias · busca · formação · aula (player) · materiais · anotações · progresso · certificado | PRD · PD-007 · PD-035 · PD-044 | item próprio do menu; professor único William Brito (PRD § 5.2); conteúdo e vídeo reais fora do escopo (mock) |
| Processos › Playbooks: catálogo · download · formação relacionada · aplicar com agente | PRD · PD-007 · PD-010 · PD-044 | página própria (/playbooks); conteúdo fora do escopo; processo com etapas e progresso (PRD § 14): Q37 · C23 |
| IA externa: API · MCP · tools com permissões | PRD | Settings; sem impacto na nav |
| Rastreabilidade: fonte · conta · período · métrica em toda análise | PRD | regra transversal |
| Detection Rules V1: regras determinísticas (goal · delta · budget · commerce · data quality) | PRD (alertas) · PD-008 · PD-020 | `detection-rules.md`; valores = PROVISIONAL DEFAULTS; usuário só metas + on/off |
| Relação Growth × Commerce via tracking (progressive enhancement) | PD-019 | sem tracking → indisponível + CTA |
| Rotinas: prompts agendados (Copiloto ou agente · frequência · entrega · histórico) | PRD v2 · PD-027 · PD-044 | no menu: Inteligência › Programação; não altera campanhas |
| Integrações e Configurações em Administração (antes Configurações › Conexões) | PRD · PD-028 · PD-044 | mesmo estado de conexões |
| Início com visões predefinidas (E-commerce · Marketing · Vendas · Demanda) | PRD v2 · PD-029 | sem personalização de blocos; sem loja, só as visões de mídia (PD-040) |
| Multiempresa: seletor com resumo por empresa · estado da empresa separado · Aprender da pessoa | PRD v2 § 9 · PD-040 · PD-041 · PD-042 | protótipo com duas empresas (Norte · Clínica Aurora); criar, editar e arquivar empresa entram com o backend |
| Empresa sem loja (lead): o que depende de receita ou loja sai da tela; funil da página de destino (GA4) no lugar de produtos | PD-040 | ROAS só com receita |

Stack do protótipo: React · TypeScript · Vite · React Router · shadcn/ui (Rhea · Base UI · Lucide · CSS variables) — PD-021.

## OUT (V1)

- Dashboard builder livre (drag-and-drop, widgets) e "Dashboard com IA" como superfície própria — PD-003 · PD-044 ("Criar dashboard" aparece como em breve)
- CRM, Ferramentas e Serviços como áreas com tela e dado — PD-044: estão no menu como "em breve", com a página dizendo o que vem; cada uma pede contrato antes (CRM segue V2)
- Personalização de blocos do Início — PD-029 (LATER)
- Atribuição cross-channel proprietária
- Execução autônoma / ação sem confirmação
- Motor avançado de anomaly detection — PD-008
- Marketplace aberto · gestão de projetos · CRM próprio · BI enterprise · orquestração multiagente complexa
- ERP / MRP / MES / WMS / PCP próprios

## LATER

- Vertical Indústria: Bling · Omie · estoque · demanda · forecast — PD-006 (extensão futura)
- Áreas secundárias — PD-007 · PD-044: Competitors (ad libraries, fora do menu) · Serviços e Ferramentas (no menu, em breve)
- PRD V2: data lake / camada semântica · CRM (HubSpot · RD · Pipedrive) · inteligência proativa avançada · competitiva orgânica · workshop tools · dashboards conversacionais

## UNCERTAIN

| Item | Por que | Resolve |
|---|---|---|
| Execução assistida nas plataformas (preview → confirmação) | depende das APIs; experiência prevista (Action Preview), entrega condicional | descoberta técnica |
| Salvar / compartilhar visões do Explorer | não decidido; não afeta arquitetura | adiado |
| Análise preditiva (projeção por meta, realizado × projetado × meta) | PRD § 11 · § 23 põe nos planos Crescimento e Performance; no protótipo só o gasto projetado do B1 e o efeito estimado da prévia (C24) | Q42 |
| Planos, créditos de IA e limites por plano | PRD § 6 · § 22; a aba Plano de Configurações mostra números sem fonte (C15) | Q40 |
| Relatório manual sem agenda, modelos e gráficos | PRD § 18; hoje todo relatório nasce agendado | Q39 |
| Métricas de mídia do dashboard de Marketing (impressões · alcance · frequência · cliques · CTR · CPC) | PRD § 16; Desempenho tem Investimento · Conversões · CPL · ROAS | Q36 |
