---
name: mapear-casos-de-uso
description: Mapeia tudo o que cada persona da The Growth precisa conseguir fazer (casos de uso), cruza com o PRD, as decisões, os contratos e o código, e mantém docs/qualidade/casos-de-uso.md com o estado de cada caso e se ele já foi testado. Use quando pedirem "mapeia os casos de uso", "o que falta construir", "o que o PRD pede que não existe", quando o PRD, uma PD ou uma persona mudar, ou antes de planejar a próxima fase.
user-invocable: true
---

# Mapear casos de uso

A lista de lacunas de produto começa aqui: o que alguém precisa conseguir fazer e ainda não consegue, ou consegue mas
ninguém testou.

## Fontes, nesta ordem de autoridade (CLAUDE.md › Fonte de verdade)

1. `docs/product/decisions.md` (prevalece) e o que o Arthur disse.
2. `docs/product/jobs-to-be-done.md` (personas e jobs), `journeys.md`, `screen-contracts.md`, `v1-scope.md`.
3. O PRD vigente: `docs/source/PRD-demand-intelligence.txt` (o texto do PDF). É hipótese, não verdade: o que o PRD pede
   e uma PD tirou do escopo não é lacuna, é decisão (veja a seção Conflitos de `decisions.md`).
4. O código, para saber o que existe de fato: rotas em `src/app/`, telas em `src/features/`, API em `server/rotas/`,
   banco em `supabase/migrations/`.
5. Cobertura de teste: `scripts/e2e/README.md` (o que o roteiro automático confere) e o histórico de
   `docs/qualidade/casos-de-uso.md`.

## Mapear

1. Para cada persona (G gestor de growth, D dono ou diretoria, A agência) e cada job (T1…), escreva os casos de uso: uma
   coisa concreta que a pessoa faz, com começo e fim ("receber o aviso de que o CPA subiu e decidir pausar a campanha").
   Inclua os casos de conta e operação que nenhum job cita mas todo produto precisa: cadastro, recuperar senha, trocar
   e-mail, sair, excluir conta, convidar e remover gente, trocar perfil, pagar ou pedir créditos, desconectar fonte,
   perder o acesso da fonte, cancelar.
2. Para cada caso, preencha a linha do formato abaixo olhando o código, não só o contrato: tela existe, ação existe,
   dado vem do banco.
3. Varra o PRD seção por seção atrás do que nenhum caso cobre. Cada achado: ou vira caso novo, ou é decisão registrada
   (não é lacuna), ou é dúvida (status `decidir`).

## Formato de `docs/qualidade/casos-de-uso.md`

Agrupado por persona e depois por job. Uma tabela por grupo:

```
| UC | Caso de uso | Telas | Estado | Cobertura | Lacunas |
```

- **Estado**: ✓ funciona · ◐ parcial (diga o que falta) · ✗ não existe · ⊘ fora do escopo por decisão (cite a PD).
- **Cobertura**: `e2e` (o roteiro automático confere) · `prod AAAA-MM-DD` (testado em produção pela `jornada-e2e`) ·
  `local AAAA-MM-DD` · `nunca`.
- **Lacunas**: os L-NNN ligados.
- Ids estáveis: caso que já tem UC mantém o número; caso novo pega o próximo.
- No topo: data da última rodada, quantos casos por estado e por cobertura.

## Registrar lacunas

- Caso ✗ ou ◐ que bloqueia cliente ou job principal vira lacuna em `docs/qualidade/lacunas.md` (P0 ou P1), com a regra
  citando o job ou a PD.
- Caso ✗ que é escopo novo (nenhuma PD fala dele) vai com status `decidir`.
- Caso com cobertura `nunca` em fluxo crítico (dinheiro, dado, acesso) vira lacuna P1 de teste.

## Fechar

Prosa curta ao Arthur: quantos casos, quantos por estado, os buracos maiores em uma linha cada, o que precisa de
decisão dele e quais casos valem testar primeiro com a `jornada-e2e`.
