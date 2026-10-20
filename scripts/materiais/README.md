# Documentos de Conhecimento (PD-157)

Os arquivos que a pessoa baixa em Conhecimento (era Processos) saem daqui para `public/materiais/`. O catálogo (id,
título, descrição, arquivo, tamanho) fica em `src/content/materiais.ts`; o `gerar.py` grava o tamanho lá sozinho.

```
npm install                                   # Poppins e Geist vêm de node_modules
pip install python-docx openpyxl reportlab fonttools brotli
python scripts/materiais/gerar.py             # tudo
python scripts/materiais/gerar.py cargo-      # só o que tem "cargo-" no id ou no arquivo
```

## O padrão: todo documento é um POP

Cada documento responde a uma pergunta prática ("como é que revisa um funil?") e tem a mesma estrutura:

```
capa no oceano      tipo · área · título · a pergunta · tempo · para quem · o que você tem no fim
abertura            o resumo em uma frase forte e a história do problema (por que isso importa)
01 em que momento   os três momentos da empresa (Começando · Crescendo · Estruturado), com o uso em cada um
02 passo a passo    etapas numeradas: o que fazer · como · pronto quando · dica · onde na The Growth
03 exemplo          uma empresa fictícia de `conteudo/comum.py`, com história, tabela e como terminou
04 checklist        grupos de caixas para marcar
05 erros comuns     erro · por que acontece · faça assim
   na The Growth    cartão no oceano: onde, na plataforma, cada parte acontece
   leia junto       outros documentos do catálogo
```

- PDF (playbooks, checagem, organograma, cargos): `pop_pdf.py`, com Poppins nos títulos e números e Geist no texto,
  embutidas no arquivo. Capa no oceano com brilho azul (os recursos de marca do pacote valem para materiais).
- DOCX (modelos para preencher): `docxs.py`, a mesma estrutura, em Arial, que Word, Pages e Google Docs já têm.
- XLSX (planilhas): `xlsxs.py`, com a aba "Comece aqui" (o POP resumido), um exemplo preenchido, a aba para preencher e
  a aba "Fórmulas explicadas". Arial.
- O rodapé diz "The Growth · Conhecimento · <documento>": o rótulo da área é `AREA` em `marca.py`, um lugar só.

## Como escrever o conteúdo

Um módulo por documento em `conteudo/`, com `DOC` (ou `DOCS`, uma lista). Veja `conteudo/planejamento_campanhas.py`
como referência de tom e de tamanho (dá 6 páginas).

Campos do `DOC` que o `pop_pdf.py` lê: `id` (o do catálogo) · `arquivo` · `tipo` · `area` · `titulo` · `pergunta` ·
`meta` (três pares) · `resumo` · `porque` · `momento` (`titulo`, `texto`, `estagios` via `comum.momentos`, `sinais`) ·
`passos_titulo` · `passos_intro` · `fluxo` · `passos` (`titulo`, `oque`, `como`, `pronto`, `dica`, `atencao`,
`plataforma`) · `exemplo` (`titulo`, `empresa`, `contexto`, `historia`, `tabelas`, `numeros`, `desfecho`) ·
`checklist_titulo` · `checklist_intro` · `checklist` · `erros_titulo` · `erros` · `plataforma` · `plataforma_fecho` ·
`relacionados` (ids do catálogo). Seções a mais entram em `secoes_antes_passos`, `secoes_depois_passos` e
`secoes_fim`, cada uma com `eyebrow`, `titulo`, `intro` e `blocos` (tipos em `pop_pdf.bloco`: paragrafos, lead,
subtitulo, lista, tabela, colunas, cartoes, nota, numeros, copiar, fluxo, estagios, checklist, quebra).

Voz (PD-023 · PD-046 · `DESIGN.md` › Voz):
- Português do Brasil, "você" para o leitor. Frase curta, verbo de ação, exemplo concreto. Didático e com história:
  "se você está no momento X, faça Y; você tem alguém assim?".
- Sem travessão no meio da frase (use vírgula, dois-pontos ou ponto). Cadeia com "·" de no máximo dois itens. Sem
  exclamação, sem emoji, sem metacomentário.
- Números no formato brasileiro (R$ 1.234, 3,4, 12%). Todo número de exemplo é ilustrativo e coerente na conta.
- Siglas do mercado ficam (ROAS, CPA, CPL, CTR, CPM, UTM, MQL); o resto, em português.
- **Negrito** com `**`. Nada de HTML.
- "Na The Growth" usa o menu atual: Início · Agentes · Inteligência › Dashboards, Relatórios, Metas · Mercado ›
  Concorrentes, Tendências · Monitor de GEO · Conhecimento · Administração › Integrações, Configurações. Os agentes pelo
  nome do catálogo (`server/ia/agentes/catalogo.ts`). Formações e Serviços não aparecem; créditos também não.

Antes de dar o documento por pronto, gere e olhe cada página em imagem (PyMuPDF), procurando texto cortado, título
órfão no pé da página, tabela estourando e página quase vazia.
