# Próxima rodada

Quando o Arthur pedir para continuar, de qualquer jeito ("comece", "bora", "segue", "o que falta?") ou abrindo a conversa sem tarefa definida, é daqui que se parte. Este arquivo é o estado do trabalho
entre máquinas: leia inteiro, faça na ordem, e atualize no fim (o que ficou feito sai, o que sobrou fica).

Escrito em 2026-10-22, depois da F0 do plano de 22/10; atualizado em 2026-10-23, com a F4 publicada e a F5 começada.

## Onde está o código

- `claude/practical-keller-6xg9vy`: o branch de produção. Push nele publica na Vercel (os.thegrowthco.com.br).
- O plano da rodada, aprovado pelo Arthur com "A em tudo" em 22/10: `docs/planos/2026-10-22-plano-da-rodada.md`.
  As decisões estão na `decisions.md` (PD-208 a PD-214).
- O branch `claude/proxima-rodada` (trabalho de 19/10) foi trazido para o código atual na F0 e não precisa mais ser
  aberto: as migrations dele viraram `20261022122000_verificar_decisoes.sql` e `20261022123000_conta_e_empresa.sql`.

## Antes de tudo, nesta máquina

- O `npm run e2e` precisa do Go e o `npm run db:test`, do Postgres 17: no Windows, os portáteis de
  `C:\Users\kbrit\tools` e as variáveis de `scripts/e2e/README.md` › Windows; no Mac, `brew install go postgresql@17`.
- Leia o CLAUDE.md. Vale a regra de 2026-10-19: Claude decide o produto, registra a PD e audita sozinho; o Arthur revisa.

## Esperando o Arthur

- **Conta de demonstração (PD-231, 05/11):** a Brisa Home está no espaço The Growth OS da conta `contato@revstack.com.br` (a IA de lá já responde); atualizar com `select demo_carga.rodar();`. A conta `brisa.demo@thegrowthco.com.br` ficou sem empresa e pode sair. Falta:
  1. publicar o código do Mercado inventado e do gráfico da meta (commits do branch `claude/conta-demo` depois de `ae18b0b`);
  2. rodar `select demo_carga.rodar();` na manhã da gravação.

  Passo a passo em `scripts/demo/README.md`.

- **Grand Design no GEO:** a marca dela está como "Fronte" com o site escale.biz, e as perguntas são de IA para empresas
  (a empresa diz "Serviços de manutenção", sem site). Perguntar ao Arthur qual é o cadastro certo antes de mexer.
- Texto dos termos e da política (L-013) e preço do "Solicitar adicional" (L-014).

## O que fazer, na ordem (plano de 22/10)

F1 a F4 estão publicadas (22 e 23/10).

1. **F1 · Botão flutuante e caixa única** (PD-208 · PD-209): a bolinha no canto no lugar do botão do cabeçalho, o
   painel flutuante, a bandeja na edição, anexo em toda conversa e "Solte o arquivo para anexar na conversa".
2. **F2 · Editor de dashboard** (PD-210): Editar na própria tela, peça clicável como contexto, ajustes à mão, cópia do
   predefinido, Duplicar, versões e o id fixo da peça.
3. **F3 · Dados da empresa e Metas** (PD-212 · PD-213): a página nova em Administração, o catálogo de métricas, a
   taxonomia em todas as telas, o padrão de nomes, o resultado por tipo de campanha e as metas por recorte.
4. **F4 · Relatórios como documento** (PD-211).
5. **F5 · Mercado** (a DataForSEO foi verificada em 23/10). Feito em 23/10: Concorrentes e Tendências auditados em
   produção com dado real e corrigidos (L-028 a L-031). Falta: ver o gráfico e a média de Tendências na tela com um
   termo cadastrado (cadastrar grava em produção: pedir ao Arthur ou usar a empresa dele), e o Monitor de GEO, que a
   frente GEO (PD-220 a PD-228) está levando em outra sessão.

Cada fase: brainstorming curto do que falta, o contrato da tela em ASCII, implementar, typecheck, lint, build,
`db:test` quando mexe no banco, `e2e`, conferir no navegador e publicar com o OK do Arthur.

## Depois disso

O e2e de 05/11 tem 3 falhas que já estavam no `d1db9e5`, antes da conta de demonstração. Provavelmente vêm de ser
começo de mês:
- as minilinhas da média de 7 dias no Início;
- os achados G4 e G5 de meta por recorte.

Rodada de lacunas de 24/10: L-003, L-004, L-017 a L-022 fechadas (PD-229; e2e com a agenda, duas empresas e a gestão
de acesso). Abertas: L-008 (o "ainda chegando" no gráfico do Início), L-013 e L-014 (esperam o Arthur), L-015 (o roteiro de
operação), L-032 (Tendências, para a passada da frente de Tendências) e a coleta do GEO e do Mercado ignorar empresa
arquivada (nota da L-016).
