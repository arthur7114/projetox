# Teste com usuários

Rodada 1 · preparada em 2026-09-24 · recrutamento com o usuário.
Pergunta da rodada: **quem cuida de mídia paga termina cada job sozinho no protótipo, e confia no que a IA diz?**
A análise de usabilidade (`usability-review.md`) percorreu as jornadas por dentro. Esta rodada põe gente de fora nas mesmas jornadas.

## Onde está

| O quê | Onde |
|---|---|
| Kit: roteiro, registro por sessão e resultados somados | https://claude.ai/artifact/QftxjDSq2oSrWpuB1shFgs · privado; os participantes não usam o kit. Para alguém anotar junto, compartilhar com permissão de interagir |
| Protótipo que os participantes usam | https://projetox-phi.vercel.app · produção da branch padrão, abre sem login. Links de preview da Vercel pedem login e não servem para o teste |

## Quem

3 a 5 pessoas, remoto, com compartilhamento de tela.

```
2       agência ou freela que atende mais de uma empresa        persona A
1 ou 2  loja online: dono, marketing ou e-commerce               G · D
1       clínica ou serviço que capta leads (empresa sem loja)    G · PD-040
```
Critério: cuida de Meta Ads ou Google Ads todo mês e presta contas do resultado para alguém. Ninguém que participou da construção do produto.

## Sessão · 50 a 60 min

```
Abertura 5 → Aquecimento 5 → Tarefas 1–9 (~35) → 10 e 11 se sobrar → Fechamento 5
```
Antes de cada sessão: janela anônima nova (ou Administração › Configurações › Espaço de trabalho › Restaurar dados de exemplo), Norte no topo, licença para gravar.
Moderação: não explicar a tela; ajudar só depois de uns 2 min travada e marcar "Com ajuda".

## Tarefas

| # | Tarefa | Jornada · job | Conta como sucesso |
|---|---|---|---|
| 1 | Rotina da manhã | J1 · T1 | diz que o investimento está acima do ritmo (R$ 66.300 projetados para R$ 45.000) e aponta um item de Precisa de ação |
| 2 | Entender e decidir | J2 · T4 | registra a decisão pela prévia de "Investimento projetado 47% acima do orçamento" e a encontra em Em acompanhamento |
| 3 | Mídia e loja | J3 · T3 | acha a queda no pagamento do Vestido Midi Linho (−45%) e cita a hipótese: frete, meio de pagamento ou erro na finalização |
| 4 | Perguntar à IA | J2 · Não ser enganado | pergunta de dentro da Prospecção \| Coleção Primavera (CPA +21%) e separa dado de hipótese na resposta |
| 5 | Produzir com um agente | J5 · T6 | recebe a entrega de um agente de criativos e salva |
| 6 | Prestar contas | J6 · T7 | cria um relatório de mídia com a agenda Toda sexta 18:00 |
| 7 | Delegar a vigilância | J7 · T8 | cria um resumo da IA diário (Relatórios) que avisa quando uma campanha para de entregar |
| 8 | Outro cliente | J9 · T12 | troca para a Clínica Aurora e aponta o CPL +40% em Leads \| Implante Dentário |
| 9 | Créditos de IA | J10 · T13 | lê o saldo e o consumo por pessoa e compra créditos |
| 10 | Aprender e aplicar, se sobrar | J8 · T11 | abre um playbook ou uma formação de mídia paga e começa |
| 11 | Confiar nos dados, se sobrar | J4 · T10 | percebe a falha simulada da Meta Ads (Simular falha, antes da tarefa) e reconecta |

As tarefas 6 e 7 pedem o que a Norte ainda não tem: o Executivo semanal (toda segunda) e o resumo da IA Campanhas da manhã já estão no seed.
Texto de cada tarefa para ler em voz alta, o que observar e o caminho esperado: no kit.

## Registro

Uma sessão por pessoa, na coleção `sessoes` do kit.
```
sessão   código (P1, P2…) · perfil · data · observações
tarefa   resultado: sozinha | com ajuda | não concluiu | não fez
         facilidade 1–7 · gravidade 1–3 · onde travou · frase da pessoa
fecho    recomendação 0–10 · o que ajudou · o que atrapalhou · usaria toda semana
```
Gravidade: 1 atrasou pouco · 2 atrasou muito ou precisou de dica · 3 impediu.
Resultados, no próprio kit: conclusão por tarefa, facilidade média, recomendação média e a lista do que travou, da mais grave para a mais leve.

## Depois das sessões

```
registro no kit ──→ Claude lê o registro ──→ usability-review.md: rodada nova, um U-id por problema
                                         ├─→ muda produto → PD-NNN ou NEED DECISION
                                         ├─→ só uma tela  → Decision log do contrato
                                         └─→ correção → a mesma tarefa volta na rodada seguinte
```
Vira correção: gravidade 3 em qualquer sessão, ou o mesmo ponto em 2 sessões ou mais.

## Quando o seed mudar

As tarefas citam números do seed (R$ 66.300, R$ 45.000, 47%, −45%, CPA +21%, CPL +40%) e rótulos de tela e de menu. Mudou um deles → atualizar o kit e esta página na mesma tarefa.
