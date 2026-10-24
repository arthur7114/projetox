# Casos de uso

O que cada persona da The Growth precisa conseguir fazer, com o estado no código e se algum teste confere. Mantido pela
skill `mapear-casos-de-uso`; fontes e formato em `.claude/skills/mapear-casos-de-uso/SKILL.md`.

Última rodada: **2026-10-19** (primeira). Base: `decisions.md` até PD-096 e Conflitos C1 a C39, `jobs-to-be-done.md`,
`journeys.md` (J1 a J12), `v1-scope.md`, PRD Demand Intelligence (`docs/source/PRD-demand-intelligence.txt`, seções 8 a
31, 37 e a navegação), o código (`src/app/router.tsx`, `src/features/*`, `server/rotas/*`, `supabase/migrations/*`) e
`scripts/e2e/README.md` com `conta.e2e.mjs`.

```
134 casos      ✓ 94 · ◐ 10 · ✗ 9 · ⊘ 21
cobertura      e2e 56 · prod 1 · banco 1 · nunca 76 (21 deles são ⊘, sem o que testar; 55 existem ou existem em parte e nunca foram testados)
```

Estado: ✓ funciona · ◐ parcial (diz o que falta) · ✗ não existe · ⊘ fora do escopo por decisão (cita a PD).
Cobertura: `e2e` (o roteiro de `npm run e2e` confere) · `prod AAAA-MM-DD` · `local AAAA-MM-DD` · `nunca`.
Lacunas: os `L-NNN` de `docs/qualidade/lacunas.md`.

Personas: **G** gestor(a) de growth · **D** dono(a) ou diretoria · **A** agência · **T** todas (conta e operação) ·
**E** equipe da The Growth (operação interna).

## G · Gestor(a) de growth

### T1 Saber como estou

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-01 | Abrir o Início de manhã e saber em menos de 30 s se está no ritmo: frase do ritmo, resultado em destaque, 4 cartões, fonte e hora da atualização | 01 Início `/` | ✓ | e2e | |
| UC-02 | Clicar num cartão do Início e cair no Desempenho já na métrica (`?visao=` · `?metrica=`) | 01 → 02 `/performance` | ◐ cai na métrica, mas sem `visao` e com `metrica=cpl` | prod 2026-10-19 | L-007 |
| UC-03 | Trocar o período e a comparação no cabeçalho e ver todos os números da tela mudarem | cabeçalho (`app-header.tsx` · `lib/conta/periodo.ts`) | ✓ | nunca | |
| UC-04 | Escolher a visão do Início (Marketing · Vendas · Geração de demanda · E-commerce) | 01 | ⊘ PD-067 · PD-095: as visões voltam com Google Ads e GA4 (LATER) | nunca | |
| UC-05 | Montar os blocos do Início (dashboards, metas, relatórios recentes, últimas conversas) | 01 | ⊘ PD-051 · C26 | nunca | |

### T2 Saber o que precisa de mim

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-06 | Ver Precisa de ação no Início e a lista completa em Achados, na ordem de severidade | 01 · 04 `/intelligence` | ✓ | e2e | |
| UC-07 | Receber no sino o achado novo de Precisa de ação, abrir e ver o aviso ficar lido | 15 sino → 04.1 | ✓ | e2e | |
| UC-08 | Ler a leitura da IA no achado e os Insights do dia (Pode melhorar · Indo bem), sem gastar crédito | 01 · 04.1 (`ia_gravar_leitura` · `ia_gravar_insights`) | ✓ | e2e | |
| UC-09 | Ligar ou desligar uma regra de detecção | 07 Metas (`ligar_regra`) | ✓ | nunca | |
| UC-10 | Saber que a conexão da Meta Ads caiu (Integrações e sino) antes de decidir sobre número velho | 14 · 15 (`interno.avisar_conexao`) | ✓ | e2e | |

### T3 Entender por quê

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-11 | Do achado, Investigar e chegar a campanha → conjunto → anúncio em até 3 cliques | 04.1 → 02 → 02.3 | ✓ | e2e | |
| UC-12 | Abrir o detalhe da campanha com conjuntos, anúncios e os achados dela | 02.3 `/performance/campaigns/:id` | ✓ | e2e | |
| UC-13 | Perguntar à IA sobre a entidade da tela (achado, campanha) e receber resposta sobre ela, com 1 crédito só quando a resposta tem dado | 05 painel (`ask-context.tsx` · `/api/empresas/:e/perguntar`) | ✓ | nunca | |
| UC-14 | Mandar o print do Gerenciador de Anúncios e ter a IA comparando com a Meta Ads | 05 (PD-089) | ✓ | e2e | |
| UC-15 | Reabrir uma conversa antiga do Perguntar à IA e continuar | 05 (`listarConversas` · `abrirConversa`) | ✓ | nunca | |
| UC-16 | Ver alcance e frequência por campanha | 02 · 02.3 | ◐ a Meta Ads não sincroniza alcance nem frequência (`v1-scope.md` › Desempenho) | nunca | |
| UC-17 | Salvar os filtros e as colunas de uma visão do Desempenho | 02 | ✗ adiado em `v1-scope.md` › UNCERTAIN (sem PD) | nunca | |
| UC-18 | Cruzar mídia com loja: funil do produto, campanhas que vendem cada produto | 03 · 03.2 `/commerce` | ⊘ PD-095 · PD-074: espera conector de loja e GA4 (mostra "Nenhuma loja conectada") | nunca | |

### T4 Decidir com segurança

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-19 | Registrar a decisão no achado com texto e critério | 04.1 (`triar_achado` 'decidir') | ✓ | e2e | |
| UC-20 | Ver a prévia do impacto do valor digitado antes de decidir (orçamento novo, fechamento do mês) | 04.1 | ✗ a prévia (PD-034 · PD-038) não existe na tela real desde 16/10 (nota do contrato 04.1); `jobs-to-be-done.md` › T4 ainda diz ✓ | nunca | L-011 |
| UC-21 | Adiar o achado 7 dias e vê-lo sair dos abertos | 04 · 04.1 | ✓ | e2e | |
| UC-22 | Resolver e reabrir um achado, com Desfazer | 04 · 04.1 | ✓ | nunca | |
| UC-23 | Levar a ação proposta por um agente para o achado como decisão (nada muda na Meta Ads) | 06.1 → 04.1 (`decidir_proposta`) | ✓ | e2e | |
| UC-24 | Aplicar a mudança na Meta Ads pelo produto | 04.1 · 06.1 | ⊘ PD-090: a conexão só tem `ads_read` | nunca | |

### T5 Saber se funcionou

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-25 | Ver a decisão em Em acompanhamento, com critério e "verificar em" | 01 · 04 · 04.1 | ✓ | e2e | |
| UC-26 | Na data de verificação, saber se funcionou: o achado volta a Precisa de ação ou é resolvido conforme o critério | 01 · 04 · 15 | ✓ `interno.verificar_decisoes` roda depois da detecção: regra parou de disparar → resolvido; ainda dispara → volta a Precisa de ação com aviso no sino. O critério escrito é para a pessoa; quem confere é a regra | db-test 2026-10-19 | L-010 (resolvida) |

### T6 Produzir o que falta

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-27 | Escolher um agente no catálogo (busca sem acento, categoria) e abrir a conversa | 06 `/agents` | ✓ | e2e | |
| UC-28 | Pedir, deixar o agente perguntar o que falta (grátis) e Gerar a entrega com o custo no botão | 06.1 `/agents/:id` (`cobrar_entrega`) | ✓ | e2e | |
| UC-29 | Chamar o agente a partir do achado, da campanha ou do documento (`?achado=` · `?campanha=` · `?material=`) com o contexto já carregado | 04.1 · 02.3 · Processos → 06.1 | ✓ | nunca | |
| UC-30 | Depois da entrega: perguntar sobre ela, Gerar de novo, Exportar texto, Anexar ao achado, avaliar útil ou não útil | 06.1 (`anexar_entrega_ao_achado` · `avaliar_mensagem`) | ✓ | nunca | |
| UC-31 | Retomar, renomear, fixar, excluir e buscar conversas na barra | 06 barra (`renomear_conversa` · `fixar_conversa` · `excluir_conversa`) | ✓ | e2e | |
| UC-32 | Favoritar agentes | 06 (`app/agents.tsx`, preferência no navegador) | ✓ | nunca | |
| UC-33 | Pedir ao agente que precisa de GA4 ou de loja e ouvir o que falta, sem cobrar | 06.1 (`requer` no catálogo) | ✓ | nunca | |
| UC-34 | Gerar a imagem do anúncio pronta | 06.1 (Gerador de imagens) | ⊘ PD-085: composições (título, apoio, chamada, formato), sem gerar imagem | nunca | |

### T7 Prestar contas

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-35 | Criar relatório pelo modelo, em 3 passos, com agenda e e-mails | 08 `/reports` | ✓ | e2e | |
| UC-36 | Criar relatório a partir da campanha, do achado ou do dashboard, com o escopo da entidade (do dashboard, com as peças dele e um texto da IA · PD-211) | 02.3 · 04.1 · 16.1 → 08 | ✓ | e2e (do dashboard) | |
| UC-37 | Gerar agora e abrir a execução no Histórico | 08 | ✓ | e2e | |
| UC-134 | Compartilhar o relatório por link (sem login, a última versão) e baixar em PDF | 08.2 → 08.6 (`links_de_relatorio` · `/relatorio/:token` · `/reports/imprimir/:execucao`) | ✓ | e2e | |
| UC-133 | Montar o relatório como documento: blocos de título, texto, texto da IA, seção e peça, conversando ou à mão, com a prévia do dado | 08.5 `/reports/:id/editar` | ◐ falta acrescentar peça à mão (hoje pela IA ou pelo dashboard) (PD-211) | e2e | |
| UC-38 | Enviar agora por e-mail (lote do Resend, um por pessoa, com o link de sair) | 08 | ✓ | e2e | |
| UC-39 | Receber o relatório agendado na data, no aplicativo e por e-mail (agenda a cada 15 min) | 08 · 15 (`/api/tarefas/relatorios` · `relatorios_a_rodar`) | ✓ | nunca | L-018 |
| UC-40 | Enviar teste para mim | 08 (`/api/relatorios/:r/teste`) | ✓ | nunca | |
| UC-41 | Editar, duplicar, pausar e retomar, excluir um relatório | 08 (`salvar_relatorio` · `pausar_relatorio` · `excluir_relatorio`) | ✓ | nunca | |
| UC-42 | Ser avisado quando o e-mail do relatório não sai | 15 (`relatorio_concluir` › "E-mail não saiu") | ✓ | nunca | |
| UC-43 | Relatório em PDF, por link, com comentários, blocos reordenados ou marca do cliente | 08 | ⊘ PD-052 · C28 | nunca | |
| UC-44 | Receber relatório pelo WhatsApp | 08 | ⊘ PD-092 ("Em breve") | nunca | |
| UC-45 | Gerar a pauta da reunião de resultados pelo Copiloto | 05 | ⊘ PD-056 · C29 | nunca | |

### T8 Delegar a vigilância

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-46 | Criar um resumo da IA com instrução e frequência e rodar Gerar agora (sem crédito · PD-131; um relatório com um texto da IA só · PD-211) | 08 › Novo resumo da IA | ✓ | e2e | |
| UC-47 | Receber o resumo agendado no aplicativo e por e-mail, cobrado de quem criou | 08 · 15 (`relatorio_iniciar` · `interno.reserva_da_agenda`) | ✓ | nunca | L-018 |
| UC-48 | Resumo agendado sem saldo fica "Sem créditos" no Histórico e nada é cobrado | 08 | ✓ | nunca | L-017 |

### T9 Definir o que é sucesso

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-49 | Criar a meta do mês (com a sugestão pelo histórico) e ver virar achado na hora | 07 `/goals` (`salvar_meta` → `interno.detectar`) | ✓ | e2e | |
| UC-50 | Editar e excluir uma meta | 07 (`salvar_meta` · `excluir_meta`) | ✓ | nunca | |
| UC-51 | Ver a projeção do mês nas metas cumulativas | 07 | ✓ | nunca | |
| UC-52 | Meta com indicador personalizado (fórmula sobre a Meta Ads) ou por tipo de campanha; nome, período livre, fonte escolhida e histórico | 07 · 22 · 04 · 02 · 16.2 | ◐ métrica por fórmula (também no Desempenho e nos Dashboards), meta por recorte (com achado, G4 e G5) e meta Principal (PD-213); período livre, fonte e histórico seguem fora (PD-054 · C27) | e2e (criar a métrica e as duas metas, ver os achados, a faixa do Desempenho e a peça do dashboard; trocar a Principal) | |
| UC-53 | Probabilidade de atingir a meta, intervalo de confiança, horizonte, campanhas com potencial | 07 · 16 | ⊘ PD-054 · C24 (UNCERTAIN em `v1-scope.md`) | nunca | |

### T10 Confiar nos dados

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-54 | Conectar a Meta Ads: autorizar, escolher a conta, importar 13 meses | 14 (`conectar-meta-dialog.tsx` · `/api/.../meta_ads/*`) | ✓ | e2e | |
| UC-55 | Ver em cada número a fonte, a conta e até quando está atualizado | 01 · 02 · 16 | ✓ | e2e | |
| UC-56 | Perder o acesso (token revogado), ver "Autorização expirada" e Reconectar; erro temporário com Tentar agora | 14 (`fonte_falhou` · `pedir_sincronizacao`) | ✓ | e2e | |
| UC-57 | Trocar a conta da Meta Ads (os dados da anterior saem) | 14 | ✓ | e2e | |
| UC-58 | Desconectar a Meta Ads (o token sai, os dados ficam) | 14 (`desconectar_fonte`) | ✓ | e2e | |
| UC-59 | Conectar uma conta sem histórico e vê-la em primeira sincronização, sem número | 14 · 01 | ✓ | nunca | |
| UC-60 | Ver Google Ads, GA4, lojas e CRMs como "Em breve" e o conector que falta na tela que depende deles | 14 · 03 · 16 | ✓ | e2e | |
| UC-61 | Conectar Google Ads e GA4 | 14 | ⊘ PD-060 · PD-095 (fase 5) | nunca | |
| UC-62 | Conectar loja (Shopify · Nuvemshop) ou CRM (RD Station · HubSpot · Pipedrive) | 14 | ⊘ PD-074 · PD-095 (LATER) | nunca | |

### Dashboards (T1 · T7)

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-63 | Abrir os predefinidos com os números da Meta Ads e os que dependem de outra fonte com o conector que falta | 16 `/dashboards` · 16.1 | ✓ | e2e | |
| UC-64 | Criar dashboard por prompt (5 créditos quando a prévia chega) e salvar | 16.2 `/dashboards/novo` | ✓ | e2e | |
| UC-65 | Editar (a peça selecionada como contexto, ajustes à mão, Desfazer), duplicar, restaurar uma versão, renomear e excluir um dashboard | 16.1 · 16.2 (`salvar_dashboard` com versões · `restaurar_versao_do_dashboard` · `renomear_dashboard` · `excluir_dashboard`) | ✓ | e2e (editar, desfazer, remover, versões) | |
| UC-66 | Pedir um dashboard que depende da loja e ouvir o conector que falta, sem cobrar | 16.2 | ✓ | e2e | |
| UC-67 | Mover peças e mudar a largura à mão; pôr o dashboard no Início | 16.2 · 01 | ◐ mover e largura com botões (PD-210); arrastar livre e o Início seguem fora (PD-051) | nunca | |

### T11 Aprender aplicando

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-68 | Abrir Formações e ver o catálogo (vazio até a equipe publicar) | 09 `/learn` | ✓ | e2e | |
| UC-69 | Buscar e filtrar formação por categoria, assistir a aula, retomar de onde parou, concluir | 09 · 09.1 · 09.2 (`salvar_posicao` · `concluir_aula`) | ✓ | nunca | |
| UC-70 | Anotar na aula | 09.2 (`salvar_anotacao`) | ✓ | nunca | |
| UC-71 | Terminar a formação, emitir o certificado e mandar o link de validação | 09.1 · 09.3 `/certificados/:codigo` (`emitir_certificado` · `validar_certificado`) | ✓ | nunca | |
| UC-72 | Achar um documento em Processos, baixar e Aplicar com agente | 10 `/processes` (`registrar_download`) | ✓ | nunca | |
| UC-73 | Usar ferramenta interativa (calculadora, gerador) ou seguir playbook com etapas, checklist e progresso | 10 | ⊘ PD-072 · C35 | nunca | |
| UC-74 | Receber recomendação de formação ou processo na resposta da IA ("Para aprofundar") | 05 | ✓ | nunca | |

### T13 Controlar o gasto com IA

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-75 | Ver o custo antes de executar ("Gerar plano · 8 créditos", nota de créditos) | 05 · 06.1 · 16.2 · 08 | ✓ | e2e | |
| UC-76 | Ver saldo, franquia, consumo por funcionalidade, pessoa e empresa, e o histórico | 12 `?secao=creditos` (`creditos_do_espaco`) | ✓ | e2e | |
| UC-77 | Pedir recarga (Comprar créditos vira pedido por e-mail ao time) | 12 (`pedir_creditos`) | ✓ | e2e | |
| UC-78 | Sem saldo, a ação não roda e a nota leva a pedir recarga | 05 · 06.1 · 16.2 · 08 | ✓ | nunca | L-017 |
| UC-79 | Ser avisado de saldo baixo e de créditos esgotados no sino | 15 (`interno.avisar_saldo`) | ✓ | nunca | L-017 |
| UC-80 | Pagar os créditos (cartão, fatura) sem depender do time | 12 | ⊘ PD-084: recarga é pedido ao time (forma de pagamento UNCERTAIN) | nunca | |

### IA do espaço, contexto, serviços e avisos

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-81 | Ligar a IA: Conectar com o OpenRouter (PKCE) ou colar a chave; escolher o modelo | 14.1 `?categoria=ia` (`/api/espacos/:e/ia/*`) | ✓ | e2e | |
| UC-82 | Desconectar o OpenRouter e ver a IA parar no espaço | 14.1 | ✓ | e2e | |
| UC-83 | Sem chave, as telas de IA levam a Integrações ou dizem a quem pedir | 05 · 06 · 16.2 | ✓ | e2e | |
| UC-84 | Editar o contexto da empresa (nome, segmento, site, público, ofertas, canais, objetivos) | 12 `?secao=context` (`salvar_contexto_da_empresa`) | ✓ | nunca | |
| UC-85 | Trocar o resultado da mídia (vendas ↔ leads) e ver os achados refeitos com CPA ou CPL | 12 → 01 · 04 | ✓ | nunca | |
| UC-86 | Solicitar um serviço e acompanhar o andamento em Seus pedidos e no sino | 19 `/services` (`pedir_servico`) | ◐ pedido e e-mail ao time existem; o andamento só muda pelo SQL Editor (`interno.andar_pedido_de_servico`) | nunca | L-015 |
| UC-87 | Abrir o sino, ir ao item e marcar todas como lidas | 15 | ✓ | e2e | |
| UC-88 | Ligar e desligar cada tipo de notificação | 12 `?secao=notifications` (`salvar_preferencia`) | ✓ | nunca | |
| UC-89 | Receber as notificações por e-mail | 15 · 12 | ⊘ PD-093 ("Em breve", preferência guardada) | nunca | |
| UC-90 | Abrir qualquer área pela paleta de comandos e pelos atalhos | paleta (`command-menu.tsx`) | ✓ | nunca | |

## D · Dono(a) ou diretoria

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-91 | (T1) Ler o Início no celular, em 390 px, e saber se está no ritmo | 01 | ✓ | nunca | |
| UC-92 | (T7) Receber o relatório por e-mail sem ter conta e sair da lista pelo link | e-mail · `/api/relatorios/sair` (`relatorio_sair`) | ✓ | e2e | |
| UC-93 | (T7) Abrir o dashboard pelo link, sem login, só leitura, sem indexar | 16.3 `/compartilhado/:token` (`dashboard_publico`) | ✓ | e2e | |
| UC-94 | (T5) Ver no relatório o que foi decidido e o que está em acompanhamento | 08 (`server/relatorios/corpo.ts`) | ✓ | nunca | |
| UC-95 | Entrar com conta própria só para olhar (perfil Leitor) | 12 | ⊘ PD-096 | nunca | |

## A · Agência (multiempresa)

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-96 | (T12) Criar a segunda e a terceira empresa do espaço | 12 › Adicionar empresa (`criar_empresa`) | ✓ | nunca | L-019 |
| UC-97 | (T12) Trocar de empresa pelo seletor com resumo, ficar no mesmo módulo e não ver número da outra | seletor (`company-menu.tsx` · `switchCompany`) | ✓ | nunca | L-019 |
| UC-98 | (T12) Atender cliente que capta: leads e CPL, sem receita e ROAS | todas as telas de dado (`vocab`) | ✓ | nunca | L-019 |
| UC-99 | (T12) Convidar o cliente como Administrador só da empresa dele, sem acesso às outras nem ao saldo | 12 › Usuários e perfis (PD-078) | ✓ | nunca | L-020 |
| UC-100 | (T12) Passar do limite de 3 empresas: pedir empresa adicional | 12 | ✗ no limite o botão some; não há "Solicitar" (PRD § 9 · § 37 item 16) | nunca | L-014 |
| UC-101 | (T7) Relatório e dashboard com a marca do cliente | 08 · 16.3 | ⊘ C28 (marca branca é "Futuro" no PRD § 34) | nunca | |
| UC-102 | (T13) Ver quanto cada cliente gastou de crédito | 12 › Créditos (por empresa) | ✓ | nunca | |
| UC-132 | (T12) Atender conta com campanhas de objetivos diferentes (vendas e captação) e ver o resultado de cada campanha pelo tipo dela | 22 › Resultado › Por tipo de campanha (`resultado_por_tipo`) · 02 (a nota na linha) | ◐ só a linha da campanha no Desempenho; o total, os dashboards e as metas seguem com o da conta (PD-213) | e2e | L-022 |
| UC-131 | Classificar as campanhas pelo padrão de nomes que a agência já usa, também as novas, copiando o de outra empresa do espaço | 22 › Padrão de nomes (`padroes_de_nomes` · `padroes_do_espaco`) · 01 (Classificar) | ✓ | e2e (a cópia, no banco) | |

## T · Todas as personas: conta e operação

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-103 | Criar conta com a regra da senha e o aceite, confirmar o e-mail | 20.1 `/criar-conta` · `/confirmar` | ✓ | e2e | |
| UC-104 | Ler os termos de uso e a política de privacidade antes de aceitar | 20.1 (`TermosNaFrase`) | ◐ o texto não está no repositório; o link só aparece com `URL_TERMOS` e `URL_PRIVACIDADE` no deploy, sem eles o aceite fica sem link | nunca | L-013 |
| UC-105 | Entrar e voltar à tela onde a sessão acabou | 20 `/entrar?voltar=` | ✓ | e2e | |
| UC-106 | Recuperar a senha pelo e-mail; o link usado não vale de novo | 20.2 `/recuperar-senha` · `/nova-senha` | ✓ | e2e | |
| UC-107 | Sair | barra lateral › Sair | ✓ | e2e | |
| UC-108 | Trocar a senha com a sessão aberta | 12 | ⊘ PD-079 ("Configurações, com contrato à parte") | nunca | L-012 |
| UC-109 | Sair de todos os aparelhos | 12 | ⊘ PD-079 | nunca | L-012 |
| UC-110 | Excluir a própria conta e os dados (LGPD) | 12 | ⊘ PD-079 | nunca | L-012 |
| UC-111 | Trocar o e-mail de acesso | 12 | ✗ nenhuma tela nem PD | nunca | L-012 |
| UC-112 | Mudar o próprio nome | 12 | ◐ só pelo diálogo "Seu nome no certificado" de Formações | nunca | |
| UC-113 | Primeiro acesso: criar a empresa e cair em Comece por aqui, com o estado de cada passo | 11 · 11.1 `/onboarding` (`criar_espaco`) | ✓ | e2e | |
| UC-114 | Convidar pessoa com perfil, dentro do limite do plano | 12 › Usuários e perfis (`convidar`) | ✓ | e2e | |
| UC-115 | Aceitar o convite criando a conta | 20.3 `/convite/:token` (`aceitar_convite`) | ✓ | e2e | |
| UC-116 | Aceitar o convite já tendo conta (Entrar) | 20.3 | ✓ | nunca | L-020 |
| UC-117 | Reenviar e cancelar convite | 12 (`reenviar_convite` · `cancelar_convite`) | ✓ | nunca | L-020 |
| UC-118 | Trocar o perfil de alguém e remover uma pessoa | 12 (`trocar_perfil` · `remover_membro`) | ✓ | nunca | L-020 |
| UC-119 | Membro vê o que pode e não muda pessoas, empresa, Meta Ads, IA e modelo | todas | ✓ | e2e | |
| UC-120 | Sair de uma empresa por conta própria | 12 | ✗ remover "não a si mesmo" (PD-053) e não há "Sair da empresa" | nunca | L-016 |
| UC-121 | Arquivar ou excluir uma empresa | 12 | ✗ nenhuma tela nem função (PRD § 9 "Arquivar workspace") | nunca | L-016 |
| UC-122 | Renomear o espaço de trabalho | 12 | ✗ o nome aparece, sem edição | nunca | |
| UC-123 | Passar o espaço de trabalho para outra pessoa | 12 | ⊘ PD-078 | nunca | |
| UC-124 | Ver o plano e os limites (empresas, pessoas, créditos) | 12 `?secao=billing` | ✓ | e2e | |
| UC-125 | Contratar plano, fazer upgrade ou downgrade, cancelar a assinatura, ver a próxima cobrança | 12 | ✗ só leitura do Performance; preço e cobrança indefinidos (`v1-scope.md`), mas é o critério 2 de lançamento do PRD § 37 | nunca | L-014 |
| UC-126 | Ver Análise competitiva e Monitor de GEO com dados de exemplo rotulados | 17 `/competitors` · `/geo` | ✓ | e2e | |
| UC-127 | Usar Análise competitiva e Monitor de GEO com dado real | 17 | ⊘ PD-087 · PD-065 (LATER) | nunca | |

## E · Equipe da The Growth (operação interna)

| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
|---|---|---|---|---|---|
| UC-128 | Publicar e editar formações e aulas | 09.4 · 09.5 `/learn/editar` (`conteudo_*`, `EQUIPE_DA_PLATAFORMA`) | ✓ | nunca | |
| UC-129 | Lançar a recarga de créditos pedida por um cliente | nenhuma tela | ◐ só pelo SQL Editor (`interno.lancar_recarga`) | nunca | L-015 |
| UC-130 | Gerir clientes, espaços, planos, ajustes de crédito e falhas de integração num painel | nenhuma tela | ✗ PRD § 30 (painel administrativo) sem PD; hoje tudo pelo Supabase | nunca | L-015 |
