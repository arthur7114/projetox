# Escopo V1

Atualizado 2026-09-23 · base: PRD Demand Intelligence (vigente) + PD-001..056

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
| Auth · Workspace › Company › Users & roles | PRD · PD-053 | login e cadastro **fora do protótipo** (PD-021 · C25), no produto com Supabase Auth (ADR-002); perfis Administrador e Membro, convites (convidar · reenviar · cancelar · remover) e limite de pessoas do plano no protótipo |
| Billing foundation (plano · assinatura · limites) | PRD · PD-053 | plano Performance com os limites de hipótese do PRD (3 empresas · 5 pessoas · 300 créditos de IA); empresa e pessoa adicionais com "Solicitar", créditos com "Comprar"; preço e cobrança indefinidos |
| Créditos de IA (saldo · franquia · consumo · histórico · compra · avisos) | PRD § 22 · PD-057 | saldo da conta, um para as duas empresas; gastam Perguntar à IA, agentes (por entrega, 21 no catálogo · PD-058) e rotinas, com o custo antes de executar; saldo baixo e esgotado na tela e no sino; pacotes de 100 por R$ 50, 300 por R$ 135 e 500 por R$ 200 (PD-059) |
| Connections Growth: Meta Ads · Google Ads · GA4 | PRD · PD-006 · PD-043 · PD-055 · PD-060 | conectar em 3 passos (autorizar · escolher conta · sincronizar), uma conta por fonte na empresa, trocar conta, status, último sync; conta nova = primeira sincronização (no protótipo não termina); falha explicada (autorização expirada · erro) com Reconectar ou Tentar agora; dado real: Meta Ads primeiro, Google Ads + GA4 em seguida (PD-060 · ADR-002) |
| Connections Commerce: Shopify · Nuvemshop | PRD · PD-006 · PD-043 | mesmo fluxo, escolha de loja |
| Company context (segmento · modelo · objetivos · canais · ofertas) | PRD | progressivo; alimenta IA |
| Home = Command Center + Intelligence | PD-001 · PD-047 · PD-051 | sem blocos "recentes"; anel de meta = valor ÷ alvo |
| Menu consolidado do PRD, como no print (Início · Inteligência › Dashboards · Relatórios · Programação · Metas · E-commerce · CRM · Marketing OS · Formações · Processos › Ferramentas · Playbooks · Serviços · Administração › Integrações · Configurações) | PRD · PD-044 | submenus abrem e fecham; CRM · Ferramentas · Serviços marcados "em breve" |
| Dashboards: central de predefinidos por área (Marketing · Geração de demanda · Mídia paga · E-commerce · Vendas) que abrem os exploradores | PRD (2.1 · § 16) · PD-044 · PD-003 · PD-049 | Vendas em breve (CRM); personalizados, "Criar dashboard" e Dashboard com IA em breve |
| Performance + Explorer guiado | PRD (dashboards) → PD-003 · PD-049 | não é dashboard builder; é o dashboard de Marketing (fora do menu, PD-044); métricas de mídia (impressões · cliques · CTR · custo por clique · CPM; alcance e frequência da Meta Ads no detalhe) |
| Commerce: receita · pedidos · produtos · clientes · conversão · funil da loja | PRD (copilot e-commerce) → PD-006 · PD-009 · PD-051 | módulo próprio |
| Goals: ROAS · CPL · CPA · orçamento · conversões · receita (+ comercial) | PRD · PD-054 | por empresa · conta · canal; só o mês corrente e as métricas do Início, no vocabulário da empresa (PD-048); projeção de fechamento nas cumulativas |
| Intelligence: detecção por regra + interpretação e recomendação IA | PRD (alertas) → PD-004 · PD-008 · PD-011 · PD-044 | Achados = "alertas e oportunidades" do Início (fora do menu); Home mostra top itens |
| Alertas in-app + e-mail | PRD · PD-037 | regras pré-definidas pelo produto; in-app = sino no header; e-mail com o backend |
| Ask AI: side panel contextual (contexto pinned) + expanded; threads salvas por company | PRD (copilotos) → PD-002 · PD-012 · PD-056 | fora da nav; conversa sobre AI Elements (ADR-001); avaliação útil / não útil e "Para aprofundar" (playbook ou formação) |
| Marketing OS: catálogo do PRD (21 agentes) · conversa com o agente · ação só com confirmação · custo por entrega | PRD § 21–22 → PD-058 · PD-057 · PD-044 · PD-056 · ADR-001 | conversa sobre AI Elements com transporte simulado, sem modelo; backend = Mastra (ADR-001); avaliação em cada entrega; custos dos 21 agentes confirmados pelo usuário (PD-057 · PD-058); a prévia do achado mostra a proposta do agente e registrá-la não encerra o achado de estouro (PD-062); depois da entrega só a resposta com dado custa 1 (PD-063) e entregar de novo é ação com preço (PD-061) |
| Reports: sob demanda · recorrente · web · PDF · link · e-mail · marca do cliente | PRD · PD-007 · PD-052 | no protótipo: agendado ou salvo (sem agenda), modelos, gráfico em Indicadores vs meta; PDF, link e marca do cliente fora (C28) |
| Formações: catálogo em cards · categorias · busca · formação · aula (player) · materiais · anotações · progresso · certificado | PRD · PD-007 · PD-035 · PD-044 | item próprio do menu; professor único William Brito (PRD § 5.2); conteúdo e vídeo reais fora do escopo (mock) |
| Processos › Playbooks: processo com etapas, checklist e progresso por empresa; material, agente e tela em cada etapa | PRD § 14 · PD-044 · PD-050 | /playbooks e /playbooks/:playbookId; seis playbooks; sem busca, favoritos e histórico |
| IA externa: API · MCP · tools com permissões | PRD | Settings; sem impacto na nav |
| Rastreabilidade: fonte · conta · período · métrica em toda análise | PRD | regra transversal |
| Detection Rules V1: regras determinísticas (goal · delta · budget · commerce · data quality) | PRD (alertas) · PD-008 · PD-020 | `detection-rules.md`; valores = PROVISIONAL DEFAULTS; usuário só metas + on/off |
| Relação Growth × Commerce via tracking (progressive enhancement) | PD-019 | sem tracking → indisponível + CTA |
| Rotinas: prompts agendados (Copiloto ou agente · frequência · entrega · histórico) | PRD v2 · PD-027 · PD-044 | no menu: Inteligência › Programação; não altera campanhas |
| Integrações e Configurações em Administração (antes Configurações › Conexões) | PRD · PD-028 · PD-044 | mesmo estado de conexões |
| Início com visões predefinidas (E-commerce · Marketing · Vendas · Demanda) | PRD v2 · PD-029 | sem personalização de blocos; sem loja, só as visões de mídia (PD-040) |
| Multiempresa: seletor com resumo por empresa · estado da empresa separado · Aprender da pessoa | PRD v2 § 9 · PD-040 · PD-041 · PD-042 | protótipo com duas empresas (Norte · Clínica Aurora); criar, editar e arquivar empresa entram com o backend |
| Empresa sem loja (lead): o que depende de receita ou loja sai da tela; funil da página de destino (GA4) no lugar de produtos | PD-040 · PD-048 | ROAS só com receita; resultado = leads e CPL (quem vende: conversões e CPA) |

Stack do protótipo: React · TypeScript · Vite · React Router · shadcn/ui (Rhea · Base UI · Lucide · CSS variables) — PD-021.

## OUT (V1)

- Dashboard builder livre (drag-and-drop, widgets) e "Dashboard com IA" como superfície própria — PD-003 · PD-044 ("Criar dashboard" aparece como em breve)
- CRM, Ferramentas e Serviços como áreas com tela e dado — PD-044: estão no menu como "em breve", com a página dizendo o que vem; cada uma pede contrato antes (CRM segue V2)
- Personalização de blocos do Início e blocos "recentes" — PD-029 · PD-051 (LATER)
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
| Análise preditiva além da projeção do mês (intervalo de confiança, horizonte, probabilidade de atingir, campanhas com potencial) | PRD § 11 · § 23; no protótipo: projeção do mês nas metas cumulativas (PD-054) | descoberta com dado real |
| Custo por modelo, expiração do crédito comprado, forma de pagamento | PRD § 22 · § 39; custo por execução (PD-057) e preço (PD-059) decididos; o preço do crédito ainda sem custo de modelo medido; a estimativa do ADR-002 põe a resposta do Perguntar à IA no Opus 5 em cerca do dobro de 1 crédito | medir com a API no ar e revisar antes do lançamento (Q49 A · ADR-002); cobrança |
