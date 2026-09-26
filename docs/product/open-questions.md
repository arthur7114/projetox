# Perguntas abertas

Só o que bloqueia ou altera experiência / escopo. Resposta → vira `PD-NNN` (ou entrada no Decision log, se for de uma tela só) e sai daqui.
Fechadas: Q1 → PD-006 · Q2 → PD-007 · Q3 → PD-008 · Q4 → PD-012 · Q5 → PD-039 · Q6 → PD-009 · Q7 → PD-010 · Q8 → PD-011 · Q9 → PD-013 · Q10 → PD-014 · Q11 → PD-015 · Q12 → PD-017 · Q13, Q14 → Decision log (04, 04.1) · Q15, Q16 → Decision log (05) · Q17 → PD-020 · Q18 → PD-022 confirmada · Q19 → PD-026 · Q20 → PD-027 · Q21 → PD-018 confirmada · Q22 → PD-028 · Q23 → PD-029 · Q24 → PD-030 · Q25 → PD-036 · Q26 → PD-037 · Q27 → PD-038 · Q28 → PD-040 · Q29 → PD-041 · Q30 → PD-042 · Q31, Q32, Q33 → PD-043 · Q34 B → PD-047 · Q35 A → PD-048 · Q36 A → PD-049 · Q37 A → PD-050 · Q38 B → PD-051 · Q39 A → PD-052 · Q40 A → PD-053 · Q41 B, Q42 B → PD-054 · Q43 B → PD-055 · Q44 A → PD-056 · Q45 A → nota no PD-044 · Q46 A, Q47 A → ADR-002 · Q48 A → PD-060 · Q49 A → ADR-002 (notas no PD-057 e PD-059). Atualizado 2026-09-24.

Próxima numeração: Q67.

Q34–Q45 foram respondidas em 2026-09-23 com "pode decidir o melhor": as escolhas e o motivo de cada uma estão nas PDs acima. O que o PRD pede e a resposta deixou fora de propósito está em `decisions.md` › Conflitos (C26–C29).

Q46–Q49 (saída dos dados de exemplo) foram respondidas em 2026-09-24 com "pode decidir": valem as recomendações do `docs/adr/ADR-002-saida-dos-dados-de-exemplo.md`, onde estão as opções avaliadas, a estimativa de custo e o que precisa começar já.

## Abertas · revisão do protótipo de 24/09 (2026-09-26)

Da call de revisão (`docs/source/revisao-2026-09-24.md`). Vários itens mexem em decisões registradas: o conflito está na coluna do meio. Bloqueiam a implementação da revisão, na ordem da call: Início e Dashboards → Relatórios → Processos → resto.

| # | Pergunta | Opções | Recomendação |
|---|---|---|---|
| Q50 | Menu final (substitui PD-044 · PD-009 · PD-027 · PD-050 · PD-007) | A Início · Inteligência › Dashboards · Relatórios · Metas · Análise competitiva (em breve) · Monitor de GEO (em breve) · Marketing OS · Formações · Processos (catálogo, sem submenu) · Serviços (catálogo) · Administração › Integrações · Configurações; E-commerce vira Dashboards › E-commerce e CRM vira conector · B igual, mas GEO e concorrentes como dashboards em breve, fora do menu · C menu atual | A |
| Q51 | Programação dentro de Relatórios (PD-027: "uma rotina não substitui um relatório") | A uma lista e uma agenda em Relatórios, com dois tipos: relatório (números, sem crédito) e resumo da IA (a rotina de hoje, gasta crédito) · B rotinas saem, fica só relatório agendado · C Programação vira aba dentro de Relatórios, sem mudar o resto | A |
| Q52 | Visão padrão do Início e nome (PD-029: a Norte abre em E-commerce) | A "Geração de demanda", padrão em toda empresa (nome neutro: na Norte o resultado é conversão) · B "Geração de leads", padrão em toda empresa · C padrão por empresa, como hoje | A |
| Q53 | A pessoa escolhe as visões (PD-029 · PD-051: sem personalização) | A no próprio Início (Personalizar: quais visões e qual é a padrão), guardado da pessoa; visão sem o conector aparece com "precisa de CRM" · B no onboarding e em Configurações · C A e também no onboarding | A |
| Q54 | Um bloco só de insights (PD-051 · PD-047) | A bloco "Insights" com três grupos: Precisa de ação · Pode melhorar · Indo bem; O que mudou e Oportunidades se dissolvem nele; Em acompanhamento segue à parte · B lista única por gravidade · C blocos como hoje | A |
| Q55 | MQL | A só com critério: Clínica Aurora com critério lido do formulário (seed), Norte sem ("Definir MQL" em Configurações › Contexto) · B nenhuma empresa com critério agora, só o convite · C fora por enquanto | A |
| Q56 | Visão Vendas = funil lead → MQL → reunião → venda, precisa de CRM (v1-scope: CRM na V2 · PD-060) | A Clínica Aurora com CRM de exemplo conectado (avaliação agendada = reunião, tratamento fechado = venda); Norte vê "Conecte o CRM" · B nenhuma com CRM: funil desenhado vazio e "Conecte o CRM" · C Vendas some até existir CRM | A |
| Q57 | Criar dashboard por prompt (PD-003 · PD-044 · v1-scope OUT) | A entra agora: descrever em texto → a IA monta com os gráficos prontos da biblioteca → salva em Personalizados; 5 créditos por dashboard gerado · B só a porta, em breve | A |
| Q58 | Compartilhar dashboard (PD-036: sem compartilhar) | A link só leitura (página sem menu, com a marca) · B convite por e-mail · C os dois | A |
| Q59 | Predefinidos novos (Meta vs Google, pago vs orgânico, campanhas que vendem, campanhas que convertem, produtos mais vendidos, criativos) | A viram dashboards, e qualquer dashboard vira relatório ("Enviar como relatório") · B só modelos de relatório · C os dois, separados | A |
| Q60 | Benchmark em Metas | A por segmento · B sugestão pelo próprio histórico no mês seguinte · C os dois: segmento enquanto não há histórico, histórico depois; só conversão e custo, nunca investimento | C |
| Q61 | Processos como galeria (PD-050: playbook é processo · PD-056 aponta playbooks) | A galeria única de documentos para baixar, filtro por categoria (Playbooks · Ferramentas · Modelos · Planilhas); o playbook com etapas e checklist sai · B galeria, mas o playbook segue abrindo com etapas | A |
| Q62 | Arquivos do catálogo | A gero documentos de verdade (DOCX · XLSX · PDF) com a marca, trocáveis depois · B espero os seus; até lá, itens sem download | A |
| Q63 | Serviços como catálogo (hoje em breve) | A catálogo agora com serviços de exemplo do PRD (agência e consultoria), cada um com Solicitar · B espero a lista | A |
| Q64 | Menos agentes (PD-058: 21 agentes) | A espero a lista do colega (seg ou ter) e só melhoro o visual · B proponho um corte agora | A |
| Q65 | Cobrar por conector (PD-053 · PD-057 · C15) | A registrar e mostrar "adicional" onde o conector aparece (Integrações, visões, Dashboards); a aba Plano fica para quando houver preço · B registrar e refazer a aba Plano (Marketing · Vendas + adicionais) · C só registrar | A |
| Q66 | Seguidores na visão Marketing (sem fonte hoje) | A do Instagram ligado à conta da Meta, na mesma conexão · B fora até existir a fonte | A |
