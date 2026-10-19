---
name: auditar-tela
description: Audita uma tela da The Growth contra o contrato dela, a régua de qualidade e as referências de mercado, no navegador, em 1440 e 390 px, e registra o que achar em docs/qualidade/lacunas.md. Use quando pedirem "audita a tela X", "revisa o Início", "o que tá errado nessa tela", depois de mexer numa tela ou antes de mostrar o produto para alguém.
user-invocable: true
---

# Auditar tela

Achar o que está errado ou faltando numa tela, com evidência, sem consertar nada no meio. Consertar é outro passo.

Entrada: o número do contrato (ex.: `01`, `04.1`), o nome da tela ("Início", "Achados") ou a rota. Várias telas: uma de
cada vez, na ordem pedida.

## Antes de abrir o navegador

1. Leia `docs/qualidade/README.md` (regras do sistema) e `docs/qualidade/regua.md` inteira, inclusive as Lições.
2. Ache a seção `## SCREEN <nº>` em `docs/product/screen-contracts.md` e leia o contrato inteiro: Purpose, User sees,
   Primary actions, States, Decision log. As Convenções do topo valem para toda tela.
3. Procure a tela em `docs/qualidade/lacunas.md`: o que já está aberto não se abre de novo, só ganha evidência.
4. Se houver cartão do tema em `docs/qualidade/referencias/`, leia: é a base para as lacunas de taste.
5. Ache o código da tela (`src/features/<área>/`, rota em `src/app/`) e leia o suficiente para listar os estados que o
   código trata (carregando, vazio, erro, sem fonte, sem permissão). Estado que o contrato pede e o código não trata já é
   lacuna, mesmo sem ver no navegador.

## No navegador

Produção: `https://projetox-phi.vercel.app`, no Chrome do Arthur (Claude in Chrome), que já tem a sessão. Se não houver
sessão, pare e peça para ele entrar; nunca digite senha. Local (`npm run e2e` › `subir.sh`): só quando precisar de um
estado que produção não tem (sem fonte, sem saldo, perfil Membro).

**Só leitura em produção.** Pode navegar, abrir abas, filtrar, trocar período, abrir diálogo e cancelar. Não pode salvar,
gerar com IA (gasta crédito), enviar, convidar, conectar, desconectar nem excluir sem o Arthur pedir naquela hora.

Para cada tela:

1. **1440 px.** Abra a rota, espere o dado, tire um print. Percorra o "User sees" do contrato bloco a bloco: está lá, na
   ordem, com o dado certo? Faça as Primary actions até antes de gravar.
2. **Cruze os números (R-02).** Pegue 2 ou 3 números da tela e confira na tela vizinha (Início × Desempenho × Achado ×
   Dashboard). Diferença sem explicação na tela é P0.
3. **Confira o número contra a fonte.** Bater entre telas não basta: as duas podem estar erradas juntas. Para o
   resultado e o custo, olhe no banco (`midia_dias`, `acoes` por chave no período) o que a conta realmente gera. Se o
   evento que a conta otimiza (conversas, leads, compras) não é o que a tela conta, é P0 (2026-10-19, L-002).
4. **Estados.** Force os que der: período sem dado, filtro que zera, empresa sem fonte (troque de empresa se houver).
   O que não der para forçar, confira no código.
5. **390 px.** No Chrome do Arthur a janela não encolhe abaixo do mínimo do sistema (2026-10-19: `resize_window` 390
   não mudou nada), então não conclua nada de celular por lá. Use o navegador próprio (`mcp__Claude_Browser__*`,
   `resize_window` preset `mobile`) no ambiente local do `npm run e2e`, onde dá para entrar com a conta de teste. Repita
   o essencial: rolagem lateral (R-50), diálogos (R-51), tabelas (R-53). Sem ambiente local de pé, registre "celular não
   auditado" no fechamento, em vez de passar a regra.
6. **Teclado.** Tab pela tela e por um diálogo: foco visível, Esc fecha (R-60).
7. **Régua inteira.** Passe seção por seção. Para cada regra, ou passa, ou não se aplica, ou vira lacuna.
8. Volte o tamanho da janela ao normal no fim.

## Registrar

Cada problema vira uma entrada em `docs/qualidade/lacunas.md`, no formato do arquivo, com o próximo id:

- **Visto** é fato observado ("o CPA do Início é R$ 41,20 e o do Desempenho R$ 38,90 no mesmo período"), não opinião.
- **Regra** cita o R-xx, o contrato ou a PD. Sem regra, ou é taste com referência, ou não é lacuna.
- **Gravidade** pela escala do arquivo. Na dúvida entre duas, a menor.
- Print só quando o texto não basta: `computer` com `save_to_disk`, escala 0.5, copiado para
  `docs/qualidade/evidencias/L-NNN.jpg`.
- O que pede decisão de produto (tela nova, mudar o que a tela faz, escopo) entra com status `decidir`.
- Atualize "Próximo id".

## Fechar

Responda ao Arthur em prosa curta: quantas lacunas por gravidade, as P0 e P1 em uma linha cada, e o que precisa de
decisão dele. Sem colar a lista inteira: ela está em `lacunas.md`. Se a régua não cobriu algo que você achou importante,
diga, porque é insumo da `retrospectiva`.
