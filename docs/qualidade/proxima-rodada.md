# Próxima rodada

Quando o Arthur pedir para continuar, de qualquer jeito ("comece", "bora", "segue", "o que falta?") ou abrindo a conversa sem tarefa definida, é daqui que se parte. Este arquivo é o estado do trabalho
entre máquinas: leia inteiro, faça na ordem, e atualize no fim (o que ficou feito sai, o que sobrou fica).

Escrito em 2026-10-19, na máquina antiga, ao pausar.

## Onde está o código

- `claude/practical-keller-6xg9vy`: o branch de produção. Push nele publica na Vercel (projetox-phi.vercel.app).
  Está em `ef62970`, com a PD-097 (o resultado é o que a conta otimiza) no ar e conferida.
- `claude/proxima-rodada`: o trabalho pausado, **sem validar e sem aplicar no banco**. Nunca dê push dele no branch de
  produção antes de terminar os passos abaixo, porque o código chama funções que o banco de produção ainda não tem.

```bash
git fetch origin
git switch claude/proxima-rodada
npm install
```

## Antes de tudo, nesta máquina

- O `npm run e2e` precisa do Go: no Mac, `brew install go`; no Windows, o portátil e as variáveis de `scripts/e2e/README.md` › Windows.
- O `npm run db:test` precisa do Postgres 17 no PATH: no Mac, `brew install postgresql@17` (o script ajusta o locale); no Windows, `scripts/db-test/README.md`.
- Leia o CLAUDE.md. Vale a regra de 2026-10-19: Claude decide o produto, registra a PD e audita sozinho; o Arthur revisa.

## O que fazer, na ordem

1. **Período na URL e acabamento (L-005, L-006, L-007, L-009).** Código pronto, marcado como resolvido em
   `lacunas.md`, com typecheck, lint e build passando. Falta conferir no navegador, nos três vocabulários (venda, lead e
   conversa): o período sobrevive ao recarregar, o gráfico de custo sem ponto explica por quê e o cartão de custo abre
   o Desempenho na métrica certa.
2. **Achado verificado na data e projeção por dias fechados (L-010, L-008).** Código e migration
   `20261019140000_verificar_decisoes.sql` prontos, com o teste `fundacao_9i_verificacao.test.sql`. Falta conferir o
   Início no navegador: a projeção usa só os dias fechados, e hoje e ontem aparecem como "ainda chegando".
3. **Conta e empresa (L-012 · PD-099, L-016 · PD-102).** **Incompleto**: a sessão foi interrompida no meio. Já existem
   `20261019150000_conta_e_empresa.sql`, `fundacao_9i_conta_e_empresa.test.sql`, `src/features/settings/sua-conta.tsx`,
   `empresas-arquivadas.tsx` e mudanças em `server/rotas/conta.ts`, `equipe.ts`, `server/banco.ts` e
   `settings-screen.tsx`. Releia a PD-099 e a PD-102, compare com o que existe, termine o que falta e atualize o
   contrato 12. Depois marque L-012 e L-016 em `lacunas.md`.
4. **Validar tudo junto:** `npm run typecheck && npm run lint && npm run build`, `node scripts/product-doc-guard/guard.js selftest`,
   `npm run db:test` e `npm run e2e`.
5. **Banco de produção** (Supabase `gbswhcaigxkoocprgyuf`): aplicar as migrations novas, na ordem do nome, pelo MCP do
   Supabase (`apply_migration`). Depois conferir com `list_migrations`.
6. **Publicar:** juntar `claude/proxima-rodada` no branch de produção e dar push. Esperar o deploy da Vercel ficar
   READY.
7. **Auditar em produção, só olhando,** com as skills `auditar-tela` (Início, Desempenho e Configurações) e
   `jornada-e2e` (J1). Registrar o que achar em `lacunas.md`, e em Lições da `regua.md` o que a rodada ensinou.
8. **Atualizar este arquivo** e responder ao Arthur em prosa curta: o que entrou, o que decidi, o que falta.

## Depois disso

As lacunas abertas em `docs/qualidade/lacunas.md`, por gravidade (P0, depois P1). Entre elas: L-003 (conta de venda
sem valor de compra), L-004 (8 segundos para carregar), L-014 (Solicitar adicional), L-015 (roteiro em
`docs/operacao.md`), L-017 a L-020 (passos novos no e2e) e L-022 (campanha que otimiza outra coisa).
