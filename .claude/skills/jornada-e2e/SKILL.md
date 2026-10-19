---
name: jornada-e2e
description: Testa uma jornada inteira da The Growth de ponta a ponta, como um cliente faria (cadastro, empresa, convite, Meta Ads, achado, Perguntar à IA, relatório, e-mail), no ambiente local do npm run e2e ou em produção só leitura, e registra as falhas em docs/qualidade/lacunas.md. Use quando pedirem "testa a jornada X", "testa de ponta a ponta", "isso funciona do começo ao fim?", depois de mexer num fluxo ou antes de soltar para cliente.
user-invocable: true
---

# Jornada de ponta a ponta

Uma tela pode estar certa e a jornada quebrar no meio: o dado não chega na tela seguinte, o e-mail não sai, o link do
convite abre errado. Esta skill testa o caminho inteiro.

Entrada: o id da jornada (`J1`…`J12` de `docs/product/journeys.md`), um caso de uso (`UC-NN` de
`docs/qualidade/casos-de-uso.md`) ou a descrição livre ("cliente novo até o primeiro relatório").

## Preparar

1. Leia `docs/qualidade/README.md`, `docs/qualidade/regua.md` e a jornada ou o caso de uso.
2. Escreva os passos e, para cada um, o que tem que ser verdade no fim dele (o "pronto quando" do job em
   `docs/product/jobs-to-be-done.md`). Isso é o roteiro; sem ele, é passeio.
3. Procure em `docs/qualidade/lacunas.md` o que já se sabe dessa jornada.
4. Veja em `scripts/e2e/README.md` se o roteiro automático (`scripts/e2e/conta.e2e.mjs`) já cobre a jornada.

## Escolher onde rodar

| Onde | Quando | Pode |
|---|---|---|
| **Local** (`npm run e2e`, ou `scripts/e2e/subir.sh` e o navegador em `localhost:5173`) | jornada que grava: criar conta, convidar, conectar, gerar com IA, mandar e-mail | tudo: contas de teste, Meta e OpenRouter de mentira, o e-mail cai no receptor local |
| **Produção** (`https://projetox-phi.vercel.app`, Chrome do Arthur) | jornada de leitura com dado real: J1 rotina da manhã, J2 até antes de decidir, J3, J9 | só ler: navegar, filtrar, abrir e cancelar diálogos |

Em produção vale a regra do `auditar-tela`: nada que grave, gaste crédito, envie, conecte ou exclua sem o Arthur pedir
naquela hora, e nunca digitar senha. Conta de teste só no ambiente local, com os dados do próprio roteiro.

`npm run e2e` demora e precisa de Go e Docker (veja `scripts/e2e/README.md`); rode em segundo plano e leia o resultado.
Ele já percorre as partes 1 a 11 do README: quando a jornada pedida já está lá, rodar e ler as falhas basta.

## Rodar

- Siga o roteiro passo a passo. Em cada passo, confira o "tem que ser verdade" e mais o que a régua pede: número batendo
  entre telas (R-02), estados (R-20 a R-25), voltar do navegador (R-15), o endereço guardando o estado (R-14).
- Nas passagens entre telas, carregue um número de uma para a outra e confira (é onde a jornada costuma mentir).
- Jornada com e-mail: abra o e-mail (local: o receptor de SMTP do `subir.sh`) e siga o link dele.
- Faça uma vez em 390 px os passos que alguém faria pelo celular (aceitar convite, abrir relatório, ver o Início).

## Registrar

- Cada falha vira lacuna em `docs/qualidade/lacunas.md` (formato e regras do arquivo), com **Evidência** contendo os
  passos para repetir desde o começo da jornada.
- Jornada que passou inteira: atualize a coluna de cobertura dela em `docs/qualidade/casos-de-uso.md` com a data e onde
  rodou.
- Jornada que ainda não está no roteiro automático e passou: proponha ao Arthur incluir no `conta.e2e.mjs` (a parte
  nova e o que ela confere) e, se ele aceitar, escreva seguindo o estilo do arquivo (`ok(cond, regra)`, fotos em
  `$E2E_CACHE/fotos`) e atualize `scripts/e2e/README.md`.

## Fechar

Prosa curta ao Arthur: a jornada passou ou onde quebrou (o passo e o que aconteceu), as lacunas novas por gravidade e o
que precisa de decisão dele.
