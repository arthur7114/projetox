# Product Doc Guard

Hook de projeto do Claude Code que impede `docs/product/*` de ficar desatualizado.

```
mudou decisão / navegação / tela / jornada / escopo
        ↓  PostToolUse: classifica o arquivo, grava no estado da sessão, avisa Claude
        ↓  Stop: impactos da sessão × docs tocados
docs/product correspondente não mudou  →  encerramento bloqueado com o que falta
```

## Arquivos

| Arquivo | Papel |
|---|---|
| `guard.js` | script único, Node, zero dependências |
| `guard.config.json` | áreas → padrões de arquivo → docs exigidos; ignores; sinais estruturais |
| `.claude/settings.json` | wiring dos hooks (compartilhado; convive com os hooks do Impeccable) |
| `.claude/product-doc-guard/` | estado por sessão + `ack.json` (gitignored) |

## O que conta como impacto (determinístico)

| Evento | Regra |
|---|---|
| `Write` (arquivo novo/reescrito) em área | impacto sempre |
| `Edit` em área | impacto só se o trecho alterado contém sinal estrutural (`route`, `path:`, `nav`, `steps`, `tab`, `wizard`, `modal`…) |
| `Edit` em área `scope` (flags, index de módulo) | impacto sempre |
| Remoção / renomeação (via `git status` no Stop) em área | impacto sempre |
| Qualquer coisa em `ignore` (css, testes, tokens, imagens, configs, `*.md`) | nunca |

`padding 16 → 20` num arquivo de tela: sem sinal estrutural → nada acontece.

Áreas (stack PD-021 — React/Vite; `src/components/ui/**` do shadcn é ignorado):

```
navigation  src/app/router*, src/components/shell/**, **/Sidebar*, **/menu*   → information-architecture.md | screen-contracts.md
screens     src/features/*/screens/**, src/features/*/*Screen.*, **/pages/**   → screen-contracts.md
journeys    src/features/*/flows/**, src/features/onboarding/**, **/wizard*      → journeys.md | screen-contracts.md
scope       src/features/*/index.*, **/feature-flags*                          → v1-scope.md
```

`docs` por área = **qualquer um** da lista atualizado na sessão satisfaz.

## Checagens no Stop

1. Área com impacto e nenhum doc correspondente tocado.
2. `decisions.md` mudou e cita `x.md` em linhas novas → `x.md` também precisa ter mudado, salvo `(no change)` na mesma linha.
3. Assistente citou `PD-NNN` na sessão e `decisions.md` não tem `## PD-NNN`.

Bloqueia no máximo `maxBlocksPerSession` (2) vezes por sessão; depois libera com aviso em stderr (evita loop infinito).

## O que o guard NÃO exige

- PD para alteração local de UI/UX: mudança em tela → basta `screen-contracts.md` (Decision log). `decisions.md` só entra quando você mesmo cita uma `PD-NNN` nova ou edita o arquivo.
- Doc para mudança cosmética.

## Falso positivo

```
node scripts/product-doc-guard/guard.js ack "motivo curto"
```

Válido até a próxima edição relevante. Claude deve citar o ack no `FEITO`. Não é atalho para pular doc devida.

## Comandos

```
node scripts/product-doc-guard/guard.js status     # estado da última sessão + pendências agora
node scripts/product-doc-guard/guard.js selftest   # 17 cenários, sem tocar no repo
```

## Limites conhecidos

- Não detecta mudança de comportamento puramente lógica sem sinal estrutural — cobre-se pela regra de manutenção do `CLAUDE.md`.
- WIP não commitado de sessões anteriores aparece no `git status` e pode reabrir pendência (usar `ack`).
- Impeccable instala seus hooks em `.claude/settings.local.json`; aqui foram movidos para o `settings.json` compartilhado. Se `/impeccable hooks on` recriar o local, apague o duplicado.
- Erro interno do guard → exit 0 silencioso. Um guard quebrado nunca trava o trabalho.
