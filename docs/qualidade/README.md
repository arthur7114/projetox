# Qualidade: como a gente acha o que falta

Um sistema para achar lacunas de produto e de qualidade sem depender de alguém lembrar de olhar. Cinco skills fazem o
trabalho, três arquivos guardam o resultado, e o que o Arthur corrige vira regra para a próxima rodada.

```
            mapear-casos-de-uso ──► casos-de-uso.md ──┐
pesquisar-mercado ──► referencias/ ──┐                │
                                     ▼                ▼
                  regua.md ◄── auditar-tela      jornada-e2e
                     ▲              │                 │
                     │              └──► lacunas.md ◄─┘
                     │                       │
                     └────── retrospectiva ◄─┘  (o que o Arthur corrigiu)
```

## Os arquivos

| Arquivo | O que guarda | Quem escreve |
|---|---|---|
| `regua.md` | O que é "bom" aqui: regras checáveis, com id (R-xx), e as lições aprendidas | `retrospectiva` (e o Arthur) |
| `lacunas.md` | Tudo o que falta ou está errado, com gravidade, onde e evidência (L-NNN) | todas as skills |
| `casos-de-uso.md` | O que cada persona precisa conseguir fazer (UC-NN), com o estado e a cobertura de teste | `mapear-casos-de-uso` |
| `referencias/` | Como o mercado resolve cada tema, com o que vale trazer | `pesquisar-mercado` |

## As skills (`.claude/skills/`)

| Skill | Quando usar | Sai |
|---|---|---|
| `auditar-tela` | "audita a tela X", depois de mexer numa tela, antes de mostrar para alguém | lacunas da tela |
| `jornada-e2e` | "testa a jornada X", depois de mexer em fluxo, antes de soltar para cliente | lacunas da jornada e, se der, um passo novo no `npm run e2e` |
| `mapear-casos-de-uso` | quando o PRD, uma PD ou uma persona muda, ou para achar o que nunca foi construído | `casos-de-uso.md` atualizado e lacunas de escopo |
| `pesquisar-mercado` | antes de desenhar algo novo, ou quando uma tela parece "ok mas sem graça" | um cartão em `referencias/` |
| `retrospectiva` | depois de uma rodada, ou quando o Arthur corrige algo ("isso não é lacuna", "isso tá feio") | `regua.md` e as próprias skills melhores |

## Regras do sistema

- **Claude decide, registra e passa no próprio crivo.** Lacuna que pede decisão de produto não volta ao Arthur como
  pergunta: Claude decide pela persona, pelos casos de uso, pelas referências e pela régua, registra a PD com o porquê
  ("Decidida por Claude"), implementa e audita o resultado com estas skills. O Arthur revisa depois. Só pergunta o que é
  irreversível ou sai do produto (dinheiro, publicar, mandar mensagem, segredo). Decisão do Arthur, 2026-10-19: "tu tem
  que tomar a decisão por conta própria e depois tem que passar no seu crivo".
- **Produção é só leitura.** Em `projetox-phi.vercel.app`, com a sessão do Arthur no Chrome: olhar, navegar, filtrar.
  Nada que grave, gaste crédito, mande e-mail, conecte ou exclua sem ele pedir. Para testar escrita, o ambiente local
  do `npm run e2e` (contas de teste, Meta e OpenRouter de mentira).
- **Uma lacuna, um lugar.** Antes de abrir uma lacuna, procurar em `lacunas.md` se ela já existe; se existe, somar a
  evidência nova nela.
- **Gravidade** (a mesma da `docs/product/usability-review.md`): P0 quebra a confiança ou o job · P1 o job termina com
  esforço ou beco · P2 realismo e acabamento · P3 detalhe.
- **Rotina noturna: ainda não.** As skills rodam quando alguém chama. A rotina que roda sozinha fica para quando as
  skills tiverem provado que acham coisa útil (decisão do Arthur, 2026-10-19).
