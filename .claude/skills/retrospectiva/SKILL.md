---
name: retrospectiva
description: Faz o sistema de qualidade da The Growth aprender. Olha o que o Arthur corrigiu (lacuna que não era lacuna, coisa que passou e era problema, "isso tá feio", PR rejeitado) e o que as rodadas mostraram, e atualiza docs/qualidade/regua.md e as próprias skills (auditar-tela, jornada-e2e, pesquisar-mercado, mapear-casos-de-uso). Use depois de uma rodada de auditoria ou teste, quando o Arthur corrigir um achado ou disser "aprende com isso", ou com "/retrospectiva".
user-invocable: true
---

# Retrospectiva

Sem esta skill, as outras repetem os mesmos erros. Ela transforma correção em regra.

## Juntar o que aconteceu

1. A conversa atual: o que o Arthur corrigiu, discordou ou elogiou ("isso não importa", "isso tá ótimo", "faltou ver X").
2. `docs/qualidade/lacunas.md`: lacunas marcadas `não é lacuna` (com o motivo), as que mudaram de gravidade e as que
   o Arthur abriu à mão (Fonte: Arthur), porque são o que as skills deixaram passar.
3. Os commits e PRs desde a última retrospectiva (`git log --since`), atrás de correções que nenhuma lacuna previa.
4. A data da última retrospectiva está no fim da seção Lições de `docs/qualidade/regua.md`.

## Tirar a lição

Para cada coisa, pergunte qual das três é:

- **Regra que faltava na régua.** Ex.: diálogo com lista estourava a tela → R-51. Escreva na seção certa da
  `regua.md` com id novo, curta e checável olhando a tela, e cite a origem na seção Lições.
- **Passo que faltava numa skill.** Ex.: a auditoria não cruzou o número com o Dashboard → acrescente o passo no
  `SKILL.md` da skill, no lugar onde ele seria feito. Mude o mínimo; não reescreva a skill.
- **Falso positivo.** A skill acusou o que não é problema → ajuste a regra (mais precisa) ou registre a exceção na
  régua, com o motivo do Arthur.

Uma correção que contradiz uma decisão registrada não muda a régua sozinha: Claude decide de novo e registra a PD nova
em `decisions.md` antes de mudar a régua.

## Cuidar do tamanho

- A régua é para ser lida inteira antes de cada auditoria: se passar de ~120 regras, junte as parecidas.
- Lição que se repetiu duas vezes vira regra; lição de uma vez fica só em Lições.
- Skill nova só quando um trabalho se repetiu em três rodadas e não cabe em nenhuma das quatro. Para criar, siga o
  formato das que existem (pasta em `.claude/skills/<nome>/SKILL.md`, frontmatter com `name`, `description` dizendo
  quando usar e `user-invocable: true`) e registre em `docs/qualidade/README.md`.

## Fechar

Acrescente uma linha em Lições com a data e "retrospectiva" e diga ao Arthur em prosa curta o que mudou (regras novas,
passos novos, falsos positivos corrigidos).
