# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043. Atualizado 2026-09-23.

Próxima numeração: Q46.

Rodada de 2026-09-23. Q34–Q35 vêm da limpeza de slop (PD-046) e mexem em decisão anterior ou em vocabulário do seed; Q36–Q45 são lacunas do PRD vigente sem decisão nenhuma (cruzamento da plataforma inteira). Resposta no formato "Q34 A · Q35 B · …".

## Da limpeza de slop

**Q34 — Início: anel de meta, ícone do destaque e ordem no celular** (versão "H", contrato 01, decisão do usuário)
O anel de 56px é o traço mais pesado da tela depois do navy, repete a marca e o texto de status, e diz o oposto em métrica de custo: cheio é "ótimo" no ROAS e "estourou" no Investimento. No celular, "Precisa de ação" só aparece a ~1.300px, depois do destaque e dos quatro cartões.
```
A                                    B                                    C
┌────────────┐ ┌────────────┐        ┌───────────────────┐               como está
│ ROAS       │ │ CPL        │        │ ROAS          ◔   │
│ 4,3x  +6%  │ │ R$ 50  −3% │        │ 4,3x  +6%         │
│ ✓ no alvo  │ │ ✓ no teto  │        │ ✓ no alvo · 4,0x  │
│ meta 4,0x  │ │ meta R$ 45 │        └───────────────────┘
└────────────┘ └────────────┘        arco = valor ÷ alvo em toda métrica
sem anel e sem ícone no destaque     (o excesso fica marcado)
```
- A — tirar o anel e o ícone do destaque; cartões com rótulo, valor, Δ e linha de meta, 2×2 também no celular; no celular, "Precisa de ação" logo depois do destaque.
- B — manter o anel, com o arco na mesma direção em toda métrica (valor ÷ alvo), e só mudar a ordem no celular.
- C — manter como está.

**Q35 — Norte: "Leads" ou "Conversões"**
O mesmo 840 é "Leads" no Início (visão Geração de demanda) e "Conversões" em Desempenho e nos Achados; a Norte usa CPL (custo por lead) em campanha de venda.
- A — a Norte fala "conversões" e "custo por conversão"; CPL fica só na Clínica Aurora.
- B — a Norte mantém "Leads" e CPL, e Desempenho e os achados trocam "Conversões" por "Leads".
- C — manter como está.

## Lacunas do PRD vigente

**Q36 — Desempenho: métricas de mídia** (PRD § 16)
O PRD pede impressões, alcance, frequência, cliques, CTR, CPC, conversões, taxa, custo por conversão, receita, ticket e ROAS. Desempenho tem 4 (Investimento · Conversões · CPL · ROAS), e os cartões CTR e CPM do Início abrem essa tela.
- A — abrir as métricas de mídia que Meta Ads e Google Ads entregam (seed por campanha, conjunto e anúncio).
- B — ficar nas 4; os cartões CTR e CPM do Início passam a abrir outro destino ou saem da visão Marketing.

**Q37 — Playbooks: arquivo ou processo** (PRD § 14 · C23)
O PRD descreve processo: objetivo, etapas, checklist, relacionados e marcação de progresso. Hoje são modelos para baixar com formação relacionada e "Aplicar com agente".
- A — playbook como processo (etapas e checklist com progresso); o arquivo vira material de apoio.
- B — manter modelos para baixar; C23 vira decisão.

**Q38 — Início: funil e blocos "recentes"** (PRD › Início)
O PRD lista funil, últimas conversas com agentes, relatórios recentes, rotinas recentes e próximas execuções. O Início tem visões e triagem (PD-029).
- A — faixa compacta "Recentes" abaixo de Precisa de ação (execuções de agente · relatórios · próximas rotinas) e funil na visão E-commerce.
- B — nova PD: o Início é só centro de comando (PD-001); recentes ficam nos módulos.

**Q39 — Relatórios: manual, modelos e gráficos** (PRD § 18)
Todo relatório nasce com agenda e e-mail obrigatórios; não há lista de modelos, gráfico, comentário, "adicionar ao Início" nem aviso de falha de envio.
- A — opção "Sem agenda (gerar quando quiser)" no passo 3, lista de modelos e um gráfico no bloco de indicadores.
- B — registrar no contrato 08 o recorte do protótipo (só agendados, sem gráfico).

**Q40 — Configurações: plano, papéis e convites** (PRD § 6 · § 10 · C15)
A aba Plano mostra números sem fonte ("The Growth · mensal", "4/10 usuários", "5/6 conexões", "histórico 13 meses", "1.240/5.000 consultas") e há 4 papéis (Proprietário · Administrador · Membro · Leitor); o PRD define Estruturação · Crescimento · Performance, perfis Administrador e Membro, e convites.
- A — plano do PRD como hipótese ("Performance · 3 empresas · 5 usuários · 300 créditos de IA, em avaliação"), os 2 perfis do PRD e convite simulado (convidar · pendentes · reenviar).
- B — tirar a aba Plano até os planos serem modelados e registrar os 4 papéis numa PD.

**Q41 — Metas: período, tipos e evolução** (PRD § 2.3)
Toda meta é do mês corrente, sem nome; faltam CPA, conversões e indicador personalizado, evolução e histórico.
- A — campo Período no diálogo (mês · trimestre · personalizado) e os tipos CPA e personalizado.
- B — registrar no contrato 07 que as metas são do mês corrente e os tipos são as métricas do Início.

**Q42 — Análise preditiva** (PRD § 11 · § 23 · C24)
Só existe o gasto projetado do B1 e o efeito estimado da prévia.
- A — nova PD: fora do protótipo até os planos serem modelados.
- B — projeção de fechamento por meta em Metas (a conta do B1 já existe), marcada como estimativa.

**Q43 — Falha de integração visível** (PRD § 7 · § 32)
"Erro" e "Autorização expirada" existem no tipo, mas nenhum seed ou ação os produz; não há busca nem histórico de sincronização.
- A — a Clínica Aurora começa com uma fonte em "Autorização expirada" (reconecta pelo conectar em 3 passos).
- B — ação "Simular falha" em Configurações › Dados de exemplo.

**Q44 — IA: feedback e métodos** (PRD › Copiloto · § 21 · contrato 05)
Sem "útil / não útil"; a IA não recomenda formação, playbook ou ferramenta nem monta pauta de reunião; o Marketing OS não tem busca, favoritos, duplicar nem avaliação.
- A — "útil / não útil" em cada resposta e recomendação de formação ou playbook quando o assunto casa com o catálogo.
- B — fora desta fase.

**Q45 — "Em breve" que falta** (PRD › recursos não lançados · C21)
Dashboard com IA, Marketing OS › apresentações, imagens e design, e análise preditiva não aparecem nem como "em breve".
- A — marcar "em breve" onde o PRD os põe (Dashboards · Marketing OS).
- B — seguir escondendo o que não tem contrato.
