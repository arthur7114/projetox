---
name: pesquisar-mercado
description: Pesquisa como produtos de referência do mercado (analytics de marketing, BI, ferramentas de mídia e de IA) resolvem um tema e grava um cartão em docs/qualidade/referencias/ com o que vale trazer para a The Growth e o que não. Use quando pedirem "como o mercado faz X", "pesquisa referência de Y", antes de desenhar algo novo, ou quando uma tela parece "ok mas sem graça" e precisa de taste com base.
user-invocable: true
---

# Pesquisar mercado

O "taste" da The Growth vem de referências escritas, não de achismo. Esta skill produz essas referências.

Entrada: o tema ("dashboard de mídia paga", "alerta de anomalia", "conectar conta de anúncios", "relatório para
cliente de agência"), ou a tela, e de onde surgiu a pergunta.

## Antes de pesquisar

1. Leia `docs/qualidade/referencias/README.md` e veja se o tema já tem cartão. Se tem e é de menos de 6 meses,
   complemente em vez de refazer.
2. Leia `PRODUCT.md` e as personas de `docs/product/jobs-to-be-done.md`: a referência certa é a de quem tem o mesmo
   trabalho (gestor de growth, dono, agência), não a mais bonita.
3. Leia o contrato da tela envolvida e as PDs que ele cita. O que já foi decidido não se reabre pela pesquisa: se o
   mercado faz muito diferente, isso vai como observação para o Arthur, não como lacuna.

## Pesquisar

- Use `WebSearch` em modo standard e `WebFetch` em páginas de produto, documentação, changelog e central de ajuda.
  Navegador (Chrome) só para ver uma página pública que precisa de JavaScript; nunca entrar em conta nem criar teste
  gratuito.
- Escolha de 3 a 5 produtos que sejam referência no tema. Pontos de partida, não lista fechada: Triple Whale,
  Northbeam, Databox, HubSpot, Looker Studio, Supermetrics, Windsor.ai, Madgicx, Polar Analytics, Motion, Linear e
  Notion (para padrão de interface), Intercom e Perplexity (para IA conversacional).
- Para cada um, procure: o que mostra primeiro, como chega da visão geral ao detalhe, como trata dado ausente ou
  atrasado, como a IA aparece e se identifica, o que custa, o que os usuários reclamam (reviews no G2 e Capterra,
  Reddit).
- Resuma com as próprias palavras, com o link. Nada de colar texto da página. Citação, no máximo uma frase curta entre
  aspas com a fonte.

## Escrever o cartão

`docs/qualidade/referencias/<tema-em-kebab>.md`, no formato do README da pasta. O que importa:

- **O que trazer**: cada item diz a tela da The Growth e a regra da régua que melhora (ex.: "Início: o número do dia
  com a meta do lado, como o Triple Whale faz; melhora R-80 e R-83").
- **O que não trazer**, com o motivo (persona, decisão, escopo).
- Atualize a tabela de temas do README da pasta.
- Se a pesquisa mostrar que uma tela nossa fica atrás no essencial (R-84), abra a lacuna em `docs/qualidade/lacunas.md`
  citando o cartão. Se mostrar algo que pede tela nova ou mudança de jornada, status `decidir`.

## Fechar

Prosa curta ao Arthur: as 2 ou 3 ideias que mais valem, onde entrariam e o link do cartão.
