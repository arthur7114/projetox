# Próxima rodada

Quando o Arthur pedir para continuar, de qualquer jeito ("comece", "bora", "segue", "o que falta?") ou abrindo a conversa sem tarefa definida, é daqui que se parte. Este arquivo é o estado do trabalho
entre máquinas: leia inteiro, faça na ordem, e atualize no fim (o que ficou feito sai, o que sobrou fica).

Escrito em 2026-10-22, depois da F0 do plano de 22/10.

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

- **Verificar a conta da DataForSEO** (e-mail e telefone em app.dataforseo.com). Sem isso, o Monitor de GEO, Tendências e
  o Google de Concorrentes não funcionam (L-026). Depois, pedir "Rodar agora" no Monitor da Grand Design e conferir.
- Texto dos termos e da política (L-013) e preço do "Solicitar adicional" (L-014).

## O que fazer, na ordem (plano de 22/10)

1. **F1 · Botão flutuante e caixa única** (PD-208 · PD-209): a bolinha no canto no lugar do botão do cabeçalho, o
   painel flutuante, a bandeja na edição, anexo em toda conversa e "Solte o arquivo para anexar na conversa".
2. **F2 · Editor de dashboard** (PD-210): Editar na própria tela, peça clicável como contexto, ajustes à mão, cópia do
   predefinido, Duplicar, versões e o id fixo da peça.
3. **F3 · Dados da empresa e Metas** (PD-212 · PD-213): a página nova em Administração, o catálogo de métricas, a
   taxonomia em todas as telas, o padrão de nomes, o resultado por tipo de campanha e as metas por recorte.
4. **F4 · Relatórios como documento** (PD-211).
5. **F5 · Mercado** depois da DataForSEO verificada: auditar Concorrentes, testar Tendências e o Monitor de ponta a
   ponta.

Cada fase: brainstorming curto do que falta, o contrato da tela em ASCII, implementar, typecheck, lint, build,
`db:test` quando mexe no banco, `e2e`, conferir no navegador e publicar com o OK do Arthur.

## Depois disso

As lacunas abertas em `docs/qualidade/lacunas.md`, por gravidade: L-003, L-004, L-008 (o "ainda chegando" no Início
refeito), L-015, L-017 a L-022, e a coleta do GEO e do Mercado ignorar empresa arquivada (nota da L-016).
