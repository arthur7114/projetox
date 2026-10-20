# Lacunas

Tudo o que falta ou está errado, num lugar só. As skills de `docs/qualidade/README.md` escrevem aqui; o Arthur também.
Antes de abrir uma lacuna, procure se ela já existe (por tela e por regra) e some a evidência nela.

Gravidade: P0 quebra a confiança ou o job · P1 o job termina com esforço ou beco · P2 realismo e acabamento · P3 detalhe.
Status: aberta · em correção · resolvida · decidir (pede decisão de produto: Claude decide, registra a PD e a lacuna volta a aberta ou resolvida) · não é lacuna (com o motivo).

Formato:

```
## L-NNN · título curto, o problema e não a solução
Status · Gravidade · Fonte (auditar-tela | jornada-e2e | mapear-casos-de-uso | pesquisar-mercado | Arthur) · Data
Onde       tela (contrato nº) · rota · 1440 ou 390 px · empresa
Regra      R-xx da régua, contrato ou PD
Visto      o fato, como aconteceu
Esperado   o que deveria acontecer
Evidência  URL, passos para repetir, print (docs/qualidade/evidencias/L-NNN.jpg, se houver)
```

Próximo id: L-024.

## Abertas

## L-002 · Conta de mensagens aparece com 1 conversão: o resultado só conta compra ou lead
Status resolvida (PD-097, conferida em produção 19/10: 129 conversas e custo por conversa R$ 7,71 no Início, Desempenho, campanha e Metas) · P0 · auditar-tela · 2026-10-19
Onde       01 Início e 02 Desempenho · / e /performance · 1440 px · Fronte (Meta Ads Grand Design)
Regra      R-01 · R-06 · PD-081 (o evento que vira resultado) · `interno.acao_do_resultado`
Visto      Em 1–19 out a conta teve 129 conversas iniciadas (`onsite_conversion.messaging_conversation_started_7d`) e 4.306 cliques no link, mas o Início diz "Conversões: 1" e CPA R$ 995. A campanha principal é "GD | WhatsApp | Cobertas". O resultado vem de `interno.acao_do_resultado`: `lead` para quem capta, `omni_purchase` para o resto.
Esperado   O resultado é o que a conta otimiza. Conta de WhatsApp ou Direct (comum em pequena empresa no Brasil) precisa contar conversas, ou a empresa escolher o evento. Pede decisão: evento por empresa, por campanha (o objetivo da Meta) ou um terceiro vocabulário "conversas".
Evidência  Consulta em `midia_dias` (soma de `acoes` por chave, 1–19 out). Início em 19/10 às 18h. Jornada J1 (19/10): a campanha principal (`/performance/campaigns/6858009159905`) tem "Objetivo: Engajamento" e 7 anúncios com "Enviar mensagem pelo WhatsApp"; Achados diz "Nada fora do esperado" com CPA de R$ 995, porque as regras de resultado não têm o que medir.

## L-003 · ROAS 0,0x e "R$ 0 receita atribuída" em conta sem compra com valor
Status aberta (PD-097 resolveu para conta de conversa ou lead, sem ROAS na Fronte desde 19/10; falta conta de venda sem valor de compra) · P1 · auditar-tela · 2026-10-19
Onde       01 Início (destaque e cartão ROAS) e 02 Desempenho (cartão, tabela) · Fronte
Regra      R-03 (lacuna em vez de zero) · R-06
Visto      A conta não registra compra com valor (nenhum `omni_purchase` com valor no período); a tela mostra "0,0x" e "R$ 0 receita atribuída" como se fosse resultado ruim.
Esperado   Sem evento de compra com valor, o cartão diz que a conta não mede receita na Meta Ads (e como medir), sem número. Talvez nem mostrar ROAS para essa empresa (ligado à L-002).
Evidência  / e /performance em 19/10. Metas (/goals) também oferece "Definir" para ROAS com "0,0x em outubro".

## L-004 · Início e Desempenho levam uns 8 segundos para mostrar os números
Status aberta · P1 · auditar-tela · 2026-10-19
Onde       01 Início e 02 Desempenho · produção · 1440 px
Regra      R-70
Visto      Depois de abrir a rota, o esqueleto ficou entre 6 e 10 s antes dos números, nas duas telas e nas duas vezes. Medido a olho, sem a aba de rede; a conta tem 13 meses e 2.306 linhas em `midia_dias`.
Esperado   Algo útil em até 2 s. Próximo passo: medir as chamadas de `/api` na aba de rede e ver qual leitura demora (função do banco, cold start da função da Vercel ou várias chamadas em série).
Evidência  https://projetox-phi.vercel.app/ e /performance, 19/10 às 18h.

## L-005 · Gráfico de CPA vazio, com eixo de 49 a 58 que não tem relação com o dado
Status resolvida (2026-10-19) · P2 · auditar-tela · 2026-10-19
Onde       02 Desempenho › gráfico, métrica CPA · /performance?metrica=cpl
Regra      R-21 · R-63
Visto      Com 1 conversão no mês, o gráfico de CPA por dia não desenha nada, o eixo vai de 49 a 58 (o CPA é R$ 995) e o texto acessível diz "CPA em 19 out: — (atual) vs — (período anterior)".
Esperado   Gráfico sem ponto diz por quê ("Sem conversão na maior parte dos dias para calcular o CPA por dia") e não mostra eixo inventado.
Evidência  /performance?metrica=cpl em 19/10.

## L-006 · Conversões e CPA sem comparação, sem dizer por quê
Status resolvida (2026-10-19) · P2 · auditar-tela · 2026-10-19
Onde       01 Início (destaque, cartão CPA) e 02 Desempenho (cartões Conversões, CPA, ROAS)
Regra      R-08
Visto      Investimento, CTR e CPM mostram "vs período anterior"; Conversões, CPA e ROAS não mostram nada, provavelmente porque o período anterior não tem conversão.
Esperado   Quando não dá para comparar, dizer ("sem conversão no período anterior"), para não parecer que a comparação sumiu.
Evidência  / e /performance em 19/10.

## L-007 · Cartão de CPA abre o Desempenho com `metrica=cpl` e sem a visão
Status resolvida (2026-10-19) · P3 · auditar-tela · 2026-10-19
Onde       01 Início › cartão CPA → 02 Desempenho
Regra      R-14 · contrato 01 (cartão → `/performance?visao=…&metrica=…`)
Visto      O link vai para `/performance?metrica=cpl` numa empresa que vende (CPA) e sem `visao`. Pode ser só o nome interno da métrica de custo por resultado.
Esperado   O endereço diz a métrica que a tela mostra e a visão, como o contrato pede.
Evidência  Clique no cartão CPA do Início em 19/10.

## L-008 · Projeção do mês ignora o atraso da Meta Ads e a hora da última sincronização
Status aberta (decidido no contrato 01, 2026-10-19: só dias fechados, hoje e ontem "ainda chegando", meta por dia no gráfico) · P1 · pesquisar-mercado · 2026-10-19
Onde       01 Início (ritmo e projeção do mês) · /
Regra      R-08 · R-01 · referencias/inicio-de-midia-paga.md
Visto      A projeção usa `decorridoDoMes` (`src/lib/conta/metricas.ts`, usado em `inicio-empresa-real.tsx`), que conta o tempo até agora; a Meta Ads atribui conversões com atraso e a última sincronização pode ser de horas atrás. Os dias recentes entram como se estivessem fechados.
Esperado   Projetar pelo tempo até a última sincronização, ou só pelos dias fechados, e marcar os dias recentes como "ainda chegando". Ideias do cartão que mudam a composição (meta repartida por dia no gráfico, Insights com janela e hora) pedem OK do Arthur.
Evidência  Leitura do código e do cartão de referência, 19/10.

## L-009 · Período escolhido some ao recarregar ou mandar o link
Status resolvida (2026-10-19) · P1 · jornada-e2e · 2026-10-19
Onde       Topo (Período ▾), todas as telas · /performance, /intelligence · 1440 px · Fronte
Regra      R-14
Visto      Em Achados, escolhi "Últimos 30 dias"; ao abrir /performance pelo endereço, voltou para "1–19 out". Trocar o período em /performance atualiza a tela, mas a URL continua `/performance`, sem o período.
Esperado   O período (e a comparação) vai na URL, ou ao menos sobrevive ao recarregar; o link mandado para alguém abre no mesmo período.
Evidência  Jornada J1 em produção, 19/10 às 18h30.

## L-010 · Decisão em acompanhamento nunca é verificada na data
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       04.1 Achado · 04 Achados · 01 Início › Em acompanhamento
Regra      T5 (jobs-to-be-done) · J2 · PD-031
Visto      `triar_achado` grava `decisao.verificarEm` = hoje+7, mas nenhuma função lê esse campo. `interno.detectar` só resolve quando a regra para de disparar; enquanto ela dispara, o achado fica `decidido` sem prazo, e o critério escrito nunca é comparado.
Esperado   Na data, o achado sai de acompanhamento: resolvido se ficou dentro do critério, de volta a Precisa de ação (com o sino) se ficou fora.
Evidência  `supabase/migrations/20261001150000_metas_e_achados.sql:497-540` e `:330-335`; o grep de `verificarEm` em `src/` só mostra o dia. UC-26.

## L-011 · Prévia de impacto saiu da tela real, mas o job T4 diz que existe
Status resolvida (PD-098: sem prévia na V1; a verificação na data é a L-010) · P1 · mapear-casos-de-uso · 2026-10-19
Onde       04.1 Achado · /intelligence/:id
Regra      T4 · PD-034 · PD-038
Visto      O contrato 04.1 diz que a prévia não existe na tela real desde 16/10 (PD-087 · PD-090), e `achado-empresa-real.tsx` não tem prévia. Mesmo assim, `jobs-to-be-done.md` › T4 continua com ✓.
Esperado   Ou a prévia volta, calculada do dado real, ou uma PD tira a prévia e o T4 é reescrito.
Evidência  `docs/product/screen-contracts.md:756`. UC-20.

## L-012 · Conta sem trocar senha, trocar e-mail, sair de todos os aparelhos e excluir
Status aberta (PD-099 decidiu; falta implementar) · P1 · mapear-casos-de-uso · 2026-10-19
Onde       12 Configurações
Regra      PRD § 8 · § 32 (LGPD) · PD-079
Visto      O único `auth.updateUser` do código é o da Nova senha pelo link. Trocar e-mail, sair de todos os aparelhos e excluir a conta não existem.
Esperado   Um contrato de Configurações com essas ações, ou a confirmação de que elas ficam de fora para quem vai usar já.
Evidência  O grep de `auth.*` em `src/`. UC-108 a UC-111.

## L-013 · Termos e política de privacidade fora do repositório
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       20.1 Criar conta · /criar-conta
Regra      PRD § 8 · § 32
Visto      O aceite grava `termos_versao` "2026-09", mas o texto não está no repositório. O link só aparece com `URL_TERMOS` e `URL_PRIVACIDADE` no deploy.
Esperado   Páginas publicadas e as variáveis conferidas em produção. A Meta também pede a política de privacidade.
Evidência  `src/lib/conta/links.ts`; `src/features/conta/conta-layout.tsx:63`; `.env.example:24-25`. UC-104.

## L-014 · Sem contratar plano nem pedir empresa ou pessoa adicional
Status aberta (PD-100 decidiu; falta o Solicitar adicional) · P1 · mapear-casos-de-uso · 2026-10-19
Onde       12 › Plano · Espaço de trabalho · Usuários e perfis
Regra      PRD § 11 · § 37 itens 2 e 16 · PD-053 · PD-074
Visto      O plano é só leitura. No limite, Adicionar empresa some e Usuários diz "No limite do plano", sem Solicitar.
Esperado   Decidir a cobrança da V1 ou, no mínimo, ter um "Solicitar adicional", como o pedido de créditos.
Evidência  `src/features/settings/settings-screen.tsx:133-140, 169-192`; `equipe-real.tsx:115`. UC-100 e UC-125.

## L-015 · Operação interna só pelo SQL Editor
Status aberta (PD-101 decidiu; falta o roteiro docs/operacao.md) · P2 · mapear-casos-de-uso · 2026-10-19
Onde       nenhuma tela (recarga, andamento de serviço, painel)
Regra      PRD § 30 · PD-084 · PD-094
Visto      A recarga entra por `interno.lancar_recarga` e o andamento do serviço por `interno.andar_pedido_de_servico`. A equipe não tem tela para isso.
Esperado   Decidir se a V1 tem um painel mínimo para a equipe: recarga, pedidos e falhas.
Evidência  `supabase/migrations/20261001160000_ia.sql:100-115`; `20261016170000_conteudo.sql:531`. UC-86, UC-129 e UC-130.

## L-016 · Sem arquivar empresa nem sair de uma empresa
Status aberta (PD-102 decidiu; falta implementar) · P2 · mapear-casos-de-uso · 2026-10-19
Onde       12 › Espaço de trabalho · Usuários e perfis
Regra      PRD § 9 · PD-053
Visto      Não há função nem botão para arquivar ou excluir uma empresa, nem para a pessoa sair de uma empresa. Só um Administrador consegue remover alguém.
Esperado   Uma decisão sobre arquivar empresa e sobre sair por conta própria.
Evidência  A lista de funções de `supabase/migrations`; `equipe-real.tsx:132`. UC-120 e UC-121.

## L-017 · Sem saldo e saldo baixo nunca testados
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       05 · 06.1 · 16.2 · 08 · 15
Regra      R-24 · PD-057 · fluxo de dinheiro sem teste
Visto      O `scripts/e2e/conta.e2e.mjs` não tem "sem saldo", "Sem créditos" nem "Saldo baixo".
Esperado   Um passo no e2e que zera o saldo e confere três coisas: nada roda, nada é cobrado e o sino avisa.
Evidência  grep no roteiro. UC-48, UC-78 e UC-79.

## L-018 · Agenda de relatórios e resumos nunca testada
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       08 Relatórios · /api/tarefas/relatorios
Regra      J6 · J7 · PD-092
Visto      O e2e roda Gerar agora e Enviar agora, mas nunca chama `/api/tarefas/relatorios` nem confere a cobrança de quem criou.
Esperado   Um passo que faz a agenda vencer e confere a entrega, o e-mail e o crédito.
Evidência  O grep de `tarefas/relatorios` no roteiro dá 0. UC-39 e UC-47.

## L-019 · Multiempresa nunca testada
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       seletor de empresa · 12 › Adicionar empresa · telas de dado
Regra      R-06 · R-07 · T12 · PD-042 · PD-048
Visto      O e2e só confere que o botão Adicionar empresa aparece. Ele não cria a segunda empresa, não troca de empresa e não usa uma empresa de leads.
Esperado   Um passo com duas empresas, uma que vende e outra que capta, conferindo a troca e o isolamento.
Evidência  `scripts/e2e/conta.e2e.mjs:358, 881`. UC-96 a UC-98.

## L-020 · Gestão de acesso nunca testada
Status aberta · P1 · mapear-casos-de-uso · 2026-10-19
Onde       12 › Usuários e perfis · 20.3
Regra      PRD § 10 · PD-053 · fluxo de acesso
Visto      Trocar perfil, remover pessoa, reenviar ou cancelar convite e aceitar convite já tendo conta não aparecem no roteiro.
Esperado   Passos que removem e rebaixam alguém e conferem que o acesso some na hora.
Evidência  O grep de "Remover" no roteiro dá 0. UC-99 e UC-116 a UC-118.

## L-021 · Docs dizem 17 agentes, o catálogo tem 21
Status aberta · P3 · mapear-casos-de-uso · 2026-10-19
Onde       v1-scope.md › Marketing OS · CLAUDE.md
Regra      fonte de verdade (doc viva)
Visto      `server/ia/agentes/catalogo.ts` declara 21 agentes, mas o `v1-scope` e a PD-085 falam em 17.
Esperado   Doc e código com o mesmo número.
Evidência  `grep -c 'id: "' server/ia/agentes/catalogo.ts` = 21.

## L-022 · Campanha que otimiza outra coisa mostra custo por resultado da conta
Status aberta · P2 · auditar-tela · 2026-10-19
Onde       02 Desempenho › tabela de campanhas · /performance · Fronte
Regra      R-01 · PD-097
Visto      "GD | Instagram | Visitas ao perfil" otimiza visitas ao perfil e aparece com 1 conversa e Custo por conversa R$ 230, como se fosse uma campanha ruim de conversa.
Esperado   Campanha cujo objetivo não é o resultado da conta mostra "—" no custo por resultado e o resultado dela (o que ela otimiza) numa nota, como a coluna Resultados do Gerenciador de Anúncios.
Evidência  /performance em 19/10, depois da PD-097.

## Resolvidas

## L-023 · O roteiro e2e não roda nesta máquina (precisa do Go)
Status resolvida · P2 · Claude · 2026-10-19
Onde       scripts/e2e/rodar.sh
Regra      CLAUDE.md › Validar antes de concluir
Visto      `npm run e2e` para com "precisa do Go (go.dev/dl)". A PD-097 subiu validada por typecheck, lint, build, db:test e auditoria em produção, sem o e2e.
Esperado   Instalar o Go (brew install go) ou rodar o e2e no CI a cada push.
Evidência  Saída do comando em 19/10. Resolvida em 20/10 (frente Ferramentas): Node 24, Go e Postgres 17 portáteis em `C:\Users\kbrit\tools` e os scripts de `scripts/db-test` e `scripts/e2e` rodando no Windows (README de cada pasta). As quedas ao acaso do e2e vinham do Node 22 desta máquina (o coletor de lixo estraga o corpo do POST depois do `clone()` do Mastra; a produção roda Node 24) e de frentes rodando o e2e ao mesmo tempo (agora há trava por máquina).

## L-001 · Lista de contas da Meta empurra o botão para fora do diálogo
Status resolvida · P0 · Arthur · 2026-10-19
Onde       14 Integrações › Conectar Meta Ads, passo 2 · /integrations?conectar=meta_ads · 1440 px
Regra      R-51
Visto      Com 70 contas no login da Meta, o diálogo crescia além da tela e o botão de continuar sumia; não dava para escolher a conta.
Esperado   A lista rola por dentro e a ação fica visível.
Evidência  Print do Arthur na conversa de 19/10. Corrigido em 8ab6c15 (`conectar-meta-dialog.tsx`: lista com altura máxima e rolagem).
