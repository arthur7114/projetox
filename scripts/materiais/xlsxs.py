"""As planilhas de Conhecimento (PD-157): plano de mídia, mapa de campanhas do funil, convenção de UTM, calculadora de
investimento pela meta e as 150 ferramentas de marketing.

Toda planilha tem a mesma ordem de abas: "Comece aqui" (o POP resumido: para que serve, em que momento usar, passo a
passo, erros comuns e como fazer na The Growth), um exemplo preenchido, a aba para preencher e "Fórmulas explicadas".
Fórmulas de verdade onde há conta; células azuis são as que a pessoa preenche. Arial em tudo, como nos DOCX.
"""

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

from marca import AZUL, BRANCO, NEVOA_100, NEVOA_200, NEVOA_500, NEVOA_600, OCEANO, OCEANO_700, RODAPE, SAIDA

FONTE = "Arial"
ENTRADA_COR = "EAF1FE"


def F(tamanho=10, cor=OCEANO_700, negrito=False):
    return Font(name=FONTE, size=tamanho, color=cor, bold=negrito)


ENTRADA = PatternFill("solid", fgColor=ENTRADA_COR)
OCEANO_F = PatternFill("solid", fgColor=OCEANO)
NEVOA_F = PatternFill("solid", fgColor=NEVOA_100)
LINHA = Border(bottom=Side(style="thin", color=NEVOA_200))
QUEBRA = Alignment(vertical="top", wrap_text=True)

REAL = '"R$" #,##0'
REAL2 = '"R$" #,##0.00'
PCT = "0%"
PCT1 = "0.0%"


def _faixa(ws, linha, colunas, altura=None):
    for c in range(1, colunas + 1):
        ws.cell(row=linha, column=c).fill = OCEANO_F
    if altura:
        ws.row_dimensions[linha].height = altura


def _larguras(ws, larguras):
    for i, w in enumerate(larguras, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w


def _titulo_aba(ws, titulo, subtitulo, colunas):
    """Faixa no oceano com o título da aba, como a capa dos PDFs."""
    _faixa(ws, 1, colunas, 30)
    _faixa(ws, 2, colunas, 20)
    ws["A1"] = titulo
    ws["A1"].font = F(16, BRANCO, True)
    ws["A1"].alignment = Alignment(vertical="center", indent=1)
    ws["A2"] = subtitulo
    ws["A2"].font = F(9.5, "C9D5E6")
    ws["A2"].alignment = Alignment(vertical="center", indent=1)
    ws.sheet_view.showGridLines = False


def _cabecalho(ws, linha, nomes):
    for i, n in enumerate(nomes, start=1):
        c = ws.cell(row=linha, column=i, value=n)
        c.font = F(9.5, BRANCO, True)
        c.fill = OCEANO_F
        c.alignment = Alignment(vertical="center", wrap_text=True)
    ws.row_dimensions[linha].height = 30


def _celula(ws, linha, coluna, valor, fmt=None, entrada=False, negrito=False, cor=OCEANO_700):
    c = ws.cell(row=linha, column=coluna, value=valor)
    c.font = F(10, cor, negrito)
    c.border = LINHA
    c.alignment = QUEBRA
    if fmt:
        c.number_format = fmt
    if entrada:
        c.fill = ENTRADA
    return c


def _rodape(ws, linha, documento):
    ws.cell(row=linha, column=1, value=f"{RODAPE} · {documento}").font = F(8, NEVOA_500)


# ─── "Comece aqui" e "Fórmulas explicadas" ──────────────────────────────────────────────────────────────────


def comece_aqui(wb, p):
    """A aba de instruções: o POP resumido (resumo, momentos, abas, passos, cores, erros e The Growth)."""
    ws = wb.active
    ws.title = "Comece aqui"
    _larguras(ws, [5, 30, 78])
    _titulo_aba(ws, p["titulo"], p["pergunta"], 3)
    r = 4

    def bloco(rotulo):
        nonlocal r
        r += 1
        ws.cell(row=r, column=2, value=rotulo.upper()).font = F(8.5, AZUL, True)
        r += 1

    def texto(t, cor=OCEANO_700, tamanho=10):
        nonlocal r
        c = ws.cell(row=r, column=2, value=t)
        c.font = F(tamanho, cor)
        c.alignment = QUEBRA
        ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3)
        ws.row_dimensions[r].height = 15 * (len(t) // 100 + 1) + 4
        r += 1

    def par(a, b, n=None, cor_a=OCEANO):
        nonlocal r
        if n is not None:
            ws.cell(row=r, column=1, value=n).font = F(10, AZUL, True)
        ca = ws.cell(row=r, column=2, value=a)
        ca.font = F(10, cor_a, True)
        cb = ws.cell(row=r, column=3, value=b)
        cb.font = F(10)
        for c in (ca, cb):
            c.alignment = QUEBRA
            c.border = LINHA
        ws.row_dimensions[r].height = 14 * max(len(b) // 75 + 1, len(a) // 28 + 1) + 4
        r += 1

    texto(p["resumo"], cor=OCEANO, tamanho=11)
    for t in p.get("porque", []):
        texto(t)
    bloco("Em que momento usar")
    for nome, uso in p["momentos"]:
        par(nome, uso)
    bloco("As abas desta planilha")
    for nome, oque in p["abas"]:
        par(nome, oque)
    bloco("Passo a passo")
    for i, (titulo, oque) in enumerate(p["passos"], start=1):
        par(titulo, oque, n=f"{i:02d}")
    if p.get("legenda", True):
        bloco("Como ler as cores")
        c = ws.cell(row=r, column=2, value="Célula azul")
        c.fill = ENTRADA
        c.font = F(10, OCEANO, True)
        ws.cell(row=r, column=3, value="Você preenche. As outras células são calculadas: não escreva por cima.").font = F(10)
        r += 1
    bloco("Erros comuns")
    for erro, faca in p["erros"]:
        par(erro, faca, cor_a="B91C1C")
    bloco("Como fazer isso na The Growth")
    for onde, oque in p["plataforma"]:
        par(onde, oque)
    r += 1
    if p.get("nota"):
        texto(p["nota"], cor=NEVOA_600, tamanho=9)
    _rodape(ws, r + 1, p["titulo"])
    return ws


def formulas_explicadas(wb, titulo, linhas):
    """Cada conta da planilha em português: onde está, o que calcula, a fórmula e como ler."""
    ws = wb.create_sheet("Fórmulas explicadas")
    _larguras(ws, [28, 32, 46, 62])
    _titulo_aba(ws, "Fórmulas explicadas", "Cada conta da planilha, em português. As fórmulas aparecem como no Excel em português.", 4)
    _cabecalho(ws, 4, ["Onde", "O que calcula", "Fórmula", "Em português"])
    for i, (onde, oque, formula, explica) in enumerate(linhas, start=5):
        for j, v in enumerate((onde, oque, formula, explica), start=1):
            c = _celula(ws, i, j, v, negrito=j == 1, cor=OCEANO if j == 1 else OCEANO_700)
            if j == 3:
                c.font = Font(name="Courier New", size=9, color=OCEANO_700)
                c.data_type = "s"  # é o texto da fórmula, não uma fórmula
                c.quotePrefix = True
        ws.row_dimensions[i].height = 14 * max(len(explica) // 60 + 1, len(formula) // 44 + 1) + 6
    _rodape(ws, 6 + len(linhas), titulo)
    return ws


MOMENTOS_PADRAO = ("Começando (até R$ 10 mil por mês em mídia)", "Crescendo (R$ 10 mil a R$ 80 mil, time de 3 a 6)", "Estruturado (mais de R$ 80 mil, várias frentes)")


def _momentos(usos):
    return list(zip(MOMENTOS_PADRAO, usos))


# ─── Plano de mídia mensal ──────────────────────────────────────────────────────────────────────────────────

# O plano de novembro da Loja Brisa, o mesmo do playbook Planejamento de campanhas (custo alvo = ticket ÷ ROAS alvo).
PLANO_EXEMPLO = [
    ("Meta Ads", "Remarketing 30 dias", "Conversão", 7000, 31.5),
    ("Meta Ads", "Público frio, vídeo novo", "Conversão", 9000, 63),
    ("Google Ads", "Pesquisa de marca", "Conversão", 3000, 21),
    ("Google Ads", "Performance Max", "Conversão", 10000, 49.74),
    ("Meta Ads", "Teste: semelhante a compradores", "Conversão", 5000, 75.6),
]


def _aba_plano(wb, nome, linhas, orcamento, ticket, exemplo):
    ws = wb.create_sheet(nome)
    _larguras(ws, [14, 34, 14, 15, 17, 14, 15, 15, 15])
    sub = "Exemplo preenchido: Loja Brisa, novembro (dados ilustrativos)." if exemplo else "Preencha as células azuis. Resultado esperado, participação, verba por dia e totais são calculados."
    _titulo_aba(ws, "Plano de mídia mensal", sub, 9)
    for celula, rotulo in (("A4", "Orçamento aprovado do mês (R$)"), ("A5", "Dias no mês"), ("A6", "Ticket médio (R$)"), ("A7", "Diferença para o orçamento")):
        ws[celula] = rotulo
        ws[celula].font = F(10, OCEANO, True)
    for celula, valor, fmt in (("D4", orcamento, REAL), ("D5", 30, "0"), ("D6", ticket, REAL)):
        ws[celula] = valor
        ws[celula].fill = ENTRADA
        ws[celula].number_format = fmt
        ws[celula].font = F(10)
    ws["D7"] = '=IF(D4="","",D4-D20)'
    ws["D7"].number_format = '"R$" #,##0;[Red]-"R$" #,##0'
    ws["D7"].font = F(10, OCEANO, True)
    _cabecalho(ws, 9, ["Plataforma", "Campanha", "Objetivo", "Verba do mês (R$)", "Custo por resultado alvo (R$)", "Resultado esperado", "Participação da verba", "Verba por dia (R$)", "Venda esperada (R$)"])
    for k in range(10):
        r = 10 + k
        dados = linhas[k] if k < len(linhas) else ("", "", "", None, None)
        for col, v in enumerate(dados, start=1):
            _celula(ws, r, col, v, REAL if col == 4 else (REAL2 if col == 5 else None), entrada=True)
        _celula(ws, r, 6, f'=IF(AND(N(D{r})>0,N(E{r})>0),ROUND(D{r}/E{r},0),"")', "#,##0")
        _celula(ws, r, 7, f'=IF(AND(N(D{r})>0,$D$20>0),D{r}/$D$20,"")', PCT)
        _celula(ws, r, 8, f'=IF(N(D{r})>0,D{r}/$D$5,"")', REAL)
        _celula(ws, r, 9, f'=IF(OR(F{r}="",N($D$6)=0),"",F{r}*$D$6)', REAL)
    _celula(ws, 20, 1, "Total", negrito=True, cor=OCEANO)
    _celula(ws, 20, 4, "=SUM(D10:D19)", REAL, negrito=True)
    _celula(ws, 20, 5, '=IF(F20>0,D20/F20,"")', REAL2, negrito=True)
    _celula(ws, 20, 6, "=SUM(F10:F19)", "#,##0", negrito=True)
    _celula(ws, 20, 8, '=IF(D20>0,D20/D5,"")', REAL, negrito=True)
    _celula(ws, 20, 9, "=SUM(I10:I19)", REAL, negrito=True)
    for c in range(1, 10):
        ws.cell(row=20, column=c).fill = NEVOA_F
    ws["A22"] = "ROAS esperado do plano"
    ws["A22"].font = F(10, OCEANO, True)
    ws["D22"] = '=IF(AND(D20>0,I20>0),I20/D20,"")'
    ws["D22"].number_format = '0.0"x"'
    ws["D22"].font = F(10, OCEANO, True)
    ws.freeze_panes = "A10"
    _rodape(ws, 24, "Plano de mídia mensal")
    return ws


def plano_midia():
    wb = Workbook()
    comece_aqui(wb, {
        "titulo": "Plano de mídia mensal",
        "pergunta": "Como dividir a verba do mês entre as campanhas e saber, toda semana, se o mês vai fechar?",
        "resumo": "O plano de mídia diz, antes de gastar, quanto cada campanha pode custar e quanto precisa trazer. Esta planilha faz as contas: resultado esperado, verba por dia, venda esperada e o ritmo semana a semana.",
        "porque": ["Use junto com o playbook Planejamento de campanhas (etapa 4, Distribuir a verba) e com a Calculadora de investimento pela meta, que dá o orçamento e o custo máximo por resultado."],
        "momentos": _momentos([
            "Duas ou três campanhas. Use só a aba Plano do mês; o acompanhamento pode ser quinzenal.",
            "É aqui que a planilha mais rende: várias campanhas disputando a verba e um time que precisa saber o ritmo.",
            "Uma cópia por frente (marca, loja, unidade), somadas numa visão da gerência.",
        ]),
        "abas": [
            ("Exemplo", "O plano de novembro da Loja Brisa, preenchido, para você ver como fica."),
            ("Plano do mês", "A sua versão: orçamento, dias, ticket e uma linha por campanha."),
            ("Acompanhamento", "O gasto e o resultado de cada semana contra o previsto, com o aviso de ritmo."),
            ("Fórmulas explicadas", "Cada conta da planilha, em português."),
        ],
        "passos": [
            ("Preencha o topo", "Orçamento aprovado, dias do mês e ticket médio (para quem vende). Quem capta leads deixa o ticket em branco."),
            ("Liste as campanhas", "Uma linha por campanha: plataforma, nome, objetivo, verba do mês e o custo por resultado que você espera (CPA ou CPL)."),
            ("Confira os totais", "A diferença para o orçamento precisa ficar perto de zero e o resultado esperado precisa bater com a meta. Se não bater, volte à calculadora."),
            ("Separe a verba de teste", "Deixe de 10% a 20% da verba numa ou duas linhas de teste (público novo, criativo novo)."),
            ("Acompanhe toda semana", "Na aba Acompanhamento, preencha o gasto real e o resultado real. A coluna No ritmo? avisa quando a semana fugiu mais de 10% do previsto."),
        ],
        "erros": [
            ("Custo alvo inventado", "Use o custo por resultado dos últimos 30 a 90 dias de cada campanha, não o que você gostaria."),
            ("Toda a verba no que funcionou", "Reserve de 10% a 20% para teste todo mês."),
            ("Olhar o plano só no fim do mês", "Preencha o acompanhamento toda semana: no dia 25 já não dá para corrigir."),
            ("Mudar a verba todo dia", "Corrija na leitura semanal e mova no máximo 20% da verba de uma campanha por vez."),
        ],
        "plataforma": [
            ("Inteligência › Dashboards", "O dashboard Desempenho mostra o gasto e o custo por resultado de cada campanha: é de onde vem o custo alvo."),
            ("Agentes", "O Analista de mídia paga propõe a distribuição da verba a partir do histórico da conta."),
            ("Inteligência › Metas", "Cadastre as metas do mês: o Início mostra o ritmo sem você abrir a planilha."),
            ("Inteligência › Relatórios", "O relatório semanal com o ritmo do orçamento chega por e-mail."),
        ],
    })
    _aba_plano(wb, "Exemplo", PLANO_EXEMPLO, 34000, 189, True)
    _aba_plano(wb, "Plano do mês", [], None, None, False)
    ws2 = wb.create_sheet("Acompanhamento")
    _larguras(ws2, [12, 17, 15, 17, 15, 18, 16])
    _titulo_aba(ws2, "Acompanhamento semanal", "Preencha o gasto e o resultado reais toda semana. O previsto vem da aba Plano do mês.", 7)
    _cabecalho(ws2, 4, ["Semana", "Verba prevista (R$)", "Gasto real (R$)", "Resultado previsto", "Resultado real", "Custo por resultado real (R$)", "No ritmo?"])
    for s in range(1, 6):
        r = 4 + s
        _celula(ws2, r, 1, f"Semana {s}")
        _celula(ws2, r, 2, "='Plano do mês'!$D$20/5", REAL)
        _celula(ws2, r, 3, None, REAL, entrada=True)
        _celula(ws2, r, 4, "='Plano do mês'!$F$20/5", "#,##0")
        _celula(ws2, r, 5, None, "#,##0", entrada=True)
        _celula(ws2, r, 6, f'=IF(AND(N(C{r})>0,N(E{r})>0),C{r}/E{r},"")', REAL2)
        _celula(ws2, r, 7, f'=IF(C{r}="","",IF(C{r}>B{r}*1.1,"Acima do ritmo",IF(C{r}<B{r}*0.9,"Abaixo do ritmo","No ritmo")))')
    _rodape(ws2, 12, "Plano de mídia mensal")
    formulas_explicadas(wb, "Plano de mídia mensal", [
        ("Plano · Resultado esperado (F)", "Quantos resultados a campanha deve trazer", "=ARRED(D10/E10;0)", "Verba do mês dividida pelo custo por resultado alvo. R$ 9.000 a R$ 63 por venda dá 143 vendas."),
        ("Plano · Participação (G)", "Quanto da verba a campanha leva", "=D10/$D$20", "Verba da campanha dividida pela verba total do plano."),
        ("Plano · Verba por dia (H)", "O orçamento diário a configurar na plataforma", "=D10/$D$5", "Verba do mês dividida pelos dias do mês."),
        ("Plano · Venda esperada (I)", "Quanto a campanha deve vender", "=F10*$D$6", "Resultado esperado vezes o ticket médio. Fica vazia se o ticket estiver em branco (quem capta leads)."),
        ("Plano · Diferença (D7)", "Se a soma das verbas bate com o aprovado", "=D4-D20", "Orçamento aprovado menos a soma das verbas. Negativo, em vermelho, é verba demais."),
        ("Plano · ROAS esperado (D22)", "Quanto o plano devolve por real investido", "=I20/D20", "Venda esperada total dividida pela verba total. Compare com o ROAS mínimo da calculadora."),
        ("Acompanhamento · Previsto (B e D)", "O que cada semana deveria gastar e trazer", "='Plano do mês'!$D$20/5", "O total do mês dividido em 5 semanas iguais. Ajuste à mão nas semanas de data forte."),
        ("Acompanhamento · No ritmo? (G)", "Se a semana fugiu do previsto", '=SE(C5>B5*1,1;"Acima do ritmo";SE(C5<B5*0,9;"Abaixo do ritmo";"No ritmo"))', "Gasto mais de 10% acima do previsto: acima do ritmo. Mais de 10% abaixo: abaixo do ritmo."),
    ])
    wb.save(SAIDA / "plano-de-midia-mensal.xlsx")


# ─── Mapa de campanhas do funil ─────────────────────────────────────────────────────────────────────────────

ETAPAS = ["Descoberta", "Consideração", "Decisão", "Retenção"]
MAPA_EXEMPLO = [
    ("Descoberta", "Interesses em moda e viagem, 25 a 45 anos", "Problema e categoria, sem preço", "Meta Ads", "Vídeo curto", "Alcance ou tráfego", "CPM e CTR", 0.15, "descoberta", "interesses-moda"),
    ("Descoberta", "Semelhante a 1% de compradores", "Vestido Mar, o mais vendido", "Meta Ads", "Carrossel", "Conversão", "CPA", 0.2, "conversao", "semelhante-compradores"),
    ("Consideração", "Quem pesquisa por vestido de linho", "Benefício e prova: linho que não amassa", "Google Ads", "Pesquisa", "Conversão", "CPA", 0.2, "conversao", "pesquisa-generica"),
    ("Consideração", "Visitantes de 30 dias sem compra", "Depoimento e troca grátis em 30 dias", "Meta Ads", "Estático", "Conversão", "CPA", 0.15, "conversao", "visitantes-30d"),
    ("Decisão", "Carrinho abandonado em 7 dias", "Frete grátis até domingo", "Meta Ads", "Catálogo dinâmico", "Conversão", "ROAS", 0.1, "conversao", "carrinho-7d"),
    ("Decisão", "Quem pesquisa a marca Brisa", "Marca e condição de frete", "Google Ads", "Pesquisa", "Conversão", "CPA", 0.1, "conversao", "pesquisa-marca"),
    ("Retenção", "Clientes de 60 a 180 dias sem compra", "Novidade da coleção e cupom de volta", "CRM", "E-mail e WhatsApp", "Recompra", "Receita da base", 0.1, "recompra", "clientes-60-180d"),
]


def _aba_mapa(wb, nome, linhas, verba, mes, exemplo):
    ws = wb.create_sheet(nome)
    _larguras(ws, [14, 32, 32, 16, 16, 17, 15, 10, 14, 22, 46])
    sub = "Exemplo preenchido: Loja Brisa (dados ilustrativos)." if exemplo else "Uma linha por campanha (ou conjunto). Preencha as azuis; o nome da campanha sai pronto."
    _titulo_aba(ws, "Mapa de campanhas do funil", sub, 11)
    for celula, rotulo, valor, fmt in (("A4", "Verba total do mês (R$)", verba, REAL), ("A5", "Mês da campanha (aaaamm)", mes, "@")):
        ws[celula] = rotulo
        ws[celula].font = F(10, OCEANO, True)
        alvo = ws.cell(row=ws[celula].row, column=3, value=valor)
        alvo.fill = ENTRADA
        alvo.number_format = fmt
        alvo.font = F(10)
    _cabecalho(ws, 7, ["Etapa do funil", "Público", "Oferta ou mensagem", "Plataforma", "Formato", "Objetivo da campanha", "Métrica principal", "Verba (%)", "Objetivo (para o nome)", "Público (para o nome)", "Nome da campanha (pela convenção)"])
    etapa_dv = DataValidation(type="list", formula1='"' + ",".join(ETAPAS) + '"', allow_blank=True)
    ws.add_data_validation(etapa_dv)
    for k in range(14):
        r = 8 + k
        dados = linhas[k] if k < len(linhas) else ("",) * 7 + (None, "", "")
        for col, v in enumerate(dados, start=1):
            _celula(ws, r, col, v, PCT if col == 8 else None, entrada=True)
        etapa_dv.add(f"A{r}")
        _celula(ws, r, 11, f'=IF(OR(D{r}="",I{r}=""),"",LOWER(SUBSTITUTE(TRIM(D{r})," ","-"))&"-"&I{r}&"-"&J{r}&"-"&$C$5)')
    _celula(ws, 22, 7, "Total", negrito=True, cor=OCEANO)
    _celula(ws, 22, 8, "=SUM(H8:H21)", PCT, negrito=True)
    _celula(ws, 23, 7, "Verba (R$)", negrito=True, cor=OCEANO)
    _celula(ws, 23, 8, "=H22*N($C$4)", REAL, negrito=True)
    ws["B25"] = "Verba por etapa do funil"
    ws["B25"].font = F(11, OCEANO, True)
    for j, n in enumerate(["Etapa", "Verba (%)", "Verba (R$)"], start=2):
        c = ws.cell(row=26, column=j, value=n)
        c.font = F(9.5, BRANCO, True)
        c.fill = OCEANO_F
    for i, etapa in enumerate(ETAPAS):
        r = 27 + i
        _celula(ws, r, 2, etapa)
        _celula(ws, r, 3, f"=SUMIF($A$8:$A$21,B{r},$H$8:$H$21)", PCT)
        _celula(ws, r, 4, f"=C{r}*N($C$4)", REAL)
    ws.freeze_panes = "A8"
    _rodape(ws, 33, "Mapa de campanhas do funil")
    return ws


def mapa_campanhas():
    wb = Workbook()
    comece_aqui(wb, {
        "titulo": "Mapa de campanhas do funil",
        "pergunta": "Que campanha fala com quem, em cada etapa do funil, e quanto da verba vai para cada uma?",
        "resumo": "Funil é o caminho da pessoa até a compra: primeiro ela descobre que você existe (descoberta), depois compara (consideração), decide (decisão) e, se der certo, volta a comprar (retenção). Este mapa põe uma campanha em cada etapa, com o público, a oferta e a verba certos, para nenhuma etapa ficar sem campanha e nenhuma pessoa receber o anúncio errado.",
        "porque": ["O erro mais comum de quem começa é ter uma campanha só, falando com todo mundo do mesmo jeito: quem nunca ouviu falar da marca recebe \"frete grátis até domingo\" e quem já pôs no carrinho recebe o vídeo de apresentação. O mapa evita isso e já dá o nome de cada campanha no padrão da Convenção de UTM. Antes, este documento se chamava Matriz de campanhas."],
        "momentos": _momentos([
            "Três ou quatro linhas: uma campanha de descoberta, uma de remarketing (decisão) e a pesquisa de marca.",
            "O mapa completo, com as quatro etapas e a retenção pela base (e-mail e WhatsApp).",
            "Um mapa por marca ou unidade; o resumo por etapa mostra se alguma frente está sem topo de funil.",
        ]),
        "abas": [
            ("Exemplo", "O mapa da Loja Brisa preenchido, com o resumo da verba por etapa."),
            ("Mapa", "O seu mapa: verba do mês, mês da campanha e uma linha por campanha."),
            ("Fórmulas explicadas", "Cada conta da planilha, em português."),
        ],
        "passos": [
            ("Preencha a verba e o mês", "A verba total do mês (a mesma do Plano de mídia) e o mês no formato aaaamm (202611 para novembro de 2026)."),
            ("Uma linha por campanha", "Escolha a etapa, descreva o público, a oferta, a plataforma, o formato e o objetivo da campanha na plataforma."),
            ("Dê a métrica certa a cada etapa", "Descoberta se mede por CPM e CTR; consideração e decisão, por CPA ou CPL; retenção, pela receita da base. Cobrar venda de campanha de descoberta mata o topo do funil."),
            ("Distribua a verba em porcentagem", "O total precisa dar 100%. Ponto de partida: 30% a 40% em descoberta, 30% a 40% em consideração, 15% a 25% em decisão e o resto em retenção."),
            ("Copie o nome", "A última coluna monta o nome pela Convenção de UTM (plataforma, objetivo, público, mês). Use igual na plataforma e no utm_campaign."),
        ],
        "erros": [
            ("Tudo em decisão", "Remarketing rende muito, mas acaba: sem descoberta, o público quente seca em semanas."),
            ("A mesma oferta em todas as etapas", "Quem não conhece precisa entender o problema; quem está no carrinho precisa de um motivo para fechar."),
            ("Públicos que se sobrepõem", "Exclua compradores das campanhas de descoberta e visitantes das de público frio, ou as campanhas disputam a mesma pessoa."),
            ("Nome livre de campanha", "Use o nome da última coluna: é ele que liga a venda no GA4 à campanha certa."),
        ],
        "plataforma": [
            ("Agentes", "O Planejador de campanhas estrutura uma campanha nova do objetivo ao orçamento; o Analista de mídia paga lê a distribuição atual."),
            ("Inteligência › Dashboards", "O dashboard Desempenho mostra cada campanha com a métrica principal da etapa."),
            ("Mercado › Concorrentes", "Os anúncios ativos dos concorrentes mostram que oferta eles usam em cada etapa."),
            ("Conhecimento", "A Convenção de UTM explica o padrão do nome; o playbook Estruturação de mídia paga explica a estrutura da conta."),
        ],
    })
    _aba_mapa(wb, "Exemplo", MAPA_EXEMPLO, 34000, "202611", True)
    _aba_mapa(wb, "Mapa", [], None, None, False)
    formulas_explicadas(wb, "Mapa de campanhas do funil", [
        ("Nome da campanha (K)", "O nome pela Convenção de UTM", '=MINÚSCULA(SUBSTITUIR(ARRUMAR(D8);" ";"-"))&"-"&I8&"-"&J8&"-"&$C$5', "Plataforma em minúsculas, com hífen no lugar do espaço, mais o objetivo, o público e o mês. Meta Ads, conversao, carrinho-7d e 202611 viram meta-ads-conversao-carrinho-7d-202611."),
        ("Total (H22)", "Se a verba fecha 100%", "=SOMA(H8:H21)", "A soma das porcentagens. Precisa dar 100%."),
        ("Verba em reais (H23)", "A verba que o mapa usa", "=H22*$C$4", "A soma das porcentagens vezes a verba do mês. Igual à verba do mês quando o total dá 100%."),
        ("Verba por etapa (C27:D30)", "Quanto cada etapa do funil recebe", "=SOMASE($A$8:$A$21;B27;$H$8:$H$21)", "Soma a porcentagem das linhas daquela etapa; a coluna ao lado converte para reais."),
    ])
    wb.save(SAIDA / "matriz-de-campanhas.xlsx")


# ─── Convenção de UTM ───────────────────────────────────────────────────────────────────────────────────────


def convencao_utm():
    wb = Workbook()
    comece_aqui(wb, {
        "titulo": "Convenção de UTM",
        "pergunta": "Como marcar cada link para saber de onde veio cada visita e cada venda?",
        "resumo": "UTM é a etiqueta que vai no fim do link (?utm_source=meta&utm_medium=paid-social...). O Google Analytics lê essa etiqueta e diz de onde veio cada visita. Sem padrão, a mesma origem aparece com cinco nomes e o relatório não fecha.",
        "porque": ["A convenção resolve com três regras: todo link de anúncio, e-mail e WhatsApp leva UTM; tudo em minúsculas, sem acento e com hífen no lugar de espaço; os valores de origem e de meio saem de uma lista fechada. O gerador monta o link pronto."],
        "momentos": _momentos([
            "Assim que existir mais de um canal: anúncio e Instagram, ou anúncio e e-mail.",
            "Obrigatória: é o que permite comparar canais e campanhas no GA4 e na reunião de resultados.",
            "Vira regra escrita do time e de toda agência e parceiro que publica em nome da empresa.",
        ]),
        "abas": [
            ("Regras", "O que cada uma das cinco UTMs diz e os valores permitidos."),
            ("Exemplos por canal", "Links prontos de Meta Ads, Google Ads, e-mail, WhatsApp e bio do Instagram."),
            ("Gerador", "Você preenche as partes; o link sai pronto na última coluna."),
            ("Fórmulas explicadas", "Como o gerador monta o link."),
        ],
        "passos": [
            ("Leia as regras", "Cinco UTMs: source (de onde), medium (tipo de mídia), campaign (a campanha), content (o anúncio ou a peça) e term (palavra-chave ou público)."),
            ("Use a lista de valores", "Source e medium só com os valores da aba Regras. É o que impede \"Facebook\", \"facebook\" e \"fb\" de virarem três origens."),
            ("Gere o link", "Na aba Gerador, preencha o endereço da página e as partes. Copie o link da última coluna."),
            ("No Google Ads, ligue a codificação automática", "O Google Ads marca os links sozinho. Use UTM nele só como complemento, com os mesmos nomes da campanha."),
            ("Confira no GA4", "Clique no próprio link e veja em Relatórios › Tempo real se a origem e o meio aparecem como você escreveu."),
        ],
        "erros": [
            ("Letra maiúscula", "O GA4 trata Meta e meta como origens diferentes. Tudo em minúsculas."),
            ("UTM em link interno do site", "UTM num link de uma página do seu site para outra reinicia a sessão e apaga a origem real. Só em link que vem de fora."),
            ("Nome da campanha diferente do da plataforma", "Use no utm_campaign o mesmo nome da campanha na Meta Ads ou no Google Ads."),
            ("Link da bio sem UTM", "Sem etiqueta, a visita da bio cai em direto ou em referência e o Instagram parece não vender."),
        ],
        "plataforma": [
            ("Administração › Integrações", "Com o GA4 conectado (chegando), a The Growth cruza a origem de cada sessão com a campanha da Meta Ads."),
            ("Agentes", "O Especialista em rastreamento encontra campanhas sem UTM e páginas sem evento de conversão (precisa do GA4 conectado)."),
            ("Inteligência › Dashboards", "O dashboard Desempenho mostra as campanhas pelo nome; nome padronizado é leitura padronizada."),
            ("Conhecimento", "O Mapa de campanhas do funil monta o nome da campanha no mesmo padrão."),
        ],
    })
    ws = wb.create_sheet("Regras")
    _larguras(ws, [16, 36, 48, 36])
    _titulo_aba(ws, "As cinco UTMs", "Tudo em minúsculas, sem acento e com hífen no lugar de espaço.", 4)
    _cabecalho(ws, 4, ["Parâmetro", "O que diz", "Valores permitidos", "Exemplo"])
    regras = [
        ("utm_source", "De onde veio o clique (o site ou app)", "meta, google, tiktok, linkedin, email, whatsapp, instagram, youtube, parceiro-<nome>", "meta"),
        ("utm_medium", "Tipo de mídia", "cpc (pesquisa paga), paid-social, display, email, whatsapp, organic-social, referral", "paid-social"),
        ("utm_campaign", "A campanha, com o mesmo nome da plataforma", "plataforma-objetivo-publico-aaaamm", "meta-ads-conversao-carrinho-7d-202611"),
        ("utm_content", "O anúncio ou a peça", "formato-gancho-versao", "video-linho-nao-amassa-v2"),
        ("utm_term", "Palavra-chave (pesquisa) ou nome do público (redes)", "palavra-chave ou público, com hífen", "vestido-de-linho"),
    ]
    for i, linha in enumerate(regras, start=5):
        for j, v in enumerate(linha, start=1):
            _celula(ws, i, j, v, negrito=j == 1, cor=OCEANO if j == 1 else OCEANO_700)
        ws.row_dimensions[i].height = 30
    _rodape(ws, 11, "Convenção de UTM")
    ws = wb.create_sheet("Exemplos por canal")
    _larguras(ws, [24, 120])
    _titulo_aba(ws, "Exemplos por canal", "Links prontos, para copiar o padrão (dados ilustrativos).", 2)
    _cabecalho(ws, 4, ["Canal", "Link"])
    exemplos = [
        ("Meta Ads (anúncio)", "https://www.lojabrisa.com.br/vestido-mar?utm_source=meta&utm_medium=paid-social&utm_campaign=meta-ads-conversao-carrinho-7d-202611&utm_content=video-linho-nao-amassa-v2"),
        ("Google Ads (complemento)", "https://www.lojabrisa.com.br/vestidos?utm_source=google&utm_medium=cpc&utm_campaign=google-ads-conversao-pesquisa-generica-202611&utm_term=vestido-de-linho"),
        ("E-mail", "https://www.lojabrisa.com.br/colecao-verao?utm_source=email&utm_medium=email&utm_campaign=email-recompra-clientes-60-180d-202611&utm_content=botao-principal"),
        ("WhatsApp", "https://www.lojabrisa.com.br/carrinho?utm_source=whatsapp&utm_medium=whatsapp&utm_campaign=whatsapp-recompra-carrinho-7d-202611"),
        ("Bio do Instagram", "https://www.lojabrisa.com.br/?utm_source=instagram&utm_medium=organic-social&utm_campaign=bio-instagram&utm_content=link-da-bio"),
    ]
    for i, (canal, link) in enumerate(exemplos, start=5):
        _celula(ws, i, 1, canal, negrito=True, cor=OCEANO)
        _celula(ws, i, 2, link)
        ws.row_dimensions[i].height = 30
    _rodape(ws, 11, "Convenção de UTM")
    ws2 = wb.create_sheet("Gerador")
    _larguras(ws2, [40, 14, 15, 38, 28, 22, 95])
    _titulo_aba(ws2, "Gerador de link com UTM", "Preencha as colunas azuis; o link sai pronto, em minúsculas e com hífen no lugar de espaço.", 7)
    _cabecalho(ws2, 4, ["Endereço da página", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "Link final"])
    fonte = DataValidation(type="list", formula1='"meta,google,tiktok,linkedin,email,whatsapp,instagram,youtube"', allow_blank=True)
    meio = DataValidation(type="list", formula1='"cpc,paid-social,display,email,whatsapp,organic-social,referral"', allow_blank=True)
    ws2.add_data_validation(fonte)
    ws2.add_data_validation(meio)
    exemplo = ["https://www.lojabrisa.com.br/vestido-mar", "meta", "paid-social", "meta-ads-conversao-carrinho-7d-202611", "video linho nao amassa v2", ""]
    for r in range(5, 25):
        for c in range(1, 7):
            _celula(ws2, r, c, exemplo[c - 1] if r == 5 else None, entrada=True)
        fonte.add(f"B{r}")
        meio.add(f"C{r}")

        def limpo(col, r=r):
            return f'SUBSTITUTE(LOWER(TRIM({col}{r}))," ","-")'

        _celula(ws2, r, 7, (
            f'=IF(A{r}="","",TRIM(A{r})&IF(ISNUMBER(SEARCH("?",A{r})),"&","?")&"utm_source="&{limpo("B")}'
            f'&"&utm_medium="&{limpo("C")}&"&utm_campaign="&{limpo("D")}'
            f'&IF(E{r}="","","&utm_content="&{limpo("E")})&IF(F{r}="","","&utm_term="&{limpo("F")}))'
        ))
    _rodape(ws2, 26, "Convenção de UTM")
    formulas_explicadas(wb, "Convenção de UTM", [
        ("Gerador · Link final (G)", "O link com as UTMs", '=SE(A5="";"";ARRUMAR(A5)&SE(ÉNÚM(LOCALIZAR("?";A5));"&";"?")&"utm_source="&...)', "Junta o endereço da página com as UTMs. Se o endereço já tem \"?\", a primeira UTM entra com \"&\"."),
        ("Gerador · cada UTM", "O valor limpo", 'SUBSTITUIR(MINÚSCULA(ARRUMAR(B5));" ";"-")', "Tira os espaços das pontas, passa para minúsculas e troca espaço por hífen: \"Video Linho\" vira \"video-linho\". Acento não sai sozinho: escreva sem acento."),
        ("Gerador · content e term", "As UTMs opcionais", 'SE(E5="";"";"&utm_content="&...)', "Só entram no link quando preenchidas."),
    ])
    wb.save(SAIDA / "convencao-de-utm.xlsx")


# ─── Calculadora de investimento pela meta ──────────────────────────────────────────────────────────────────


def _calc(ws, linha0, entradas, saidas):
    for i, (rot, val, fmt, nota) in enumerate(entradas):
        r = linha0 + i
        _celula(ws, r, 1, rot, negrito=True, cor=OCEANO)
        _celula(ws, r, 2, val, fmt, entrada=True)
        _celula(ws, r, 3, nota, cor=NEVOA_600)
        ws.row_dimensions[r].height = 28
    r0 = linha0 + len(entradas) + 1
    ws.cell(row=r0, column=1, value="O que a meta pede").font = F(11, OCEANO, True)
    for i, (rot, form, fmt, nota) in enumerate(saidas):
        r = r0 + 1 + i
        _celula(ws, r, 1, rot, negrito=True, cor=OCEANO)
        c = _celula(ws, r, 2, form, fmt, negrito=True, cor=OCEANO)
        c.fill = NEVOA_F
        _celula(ws, r, 3, nota, cor=NEVOA_600)
        ws.row_dimensions[r].height = 28


def calculadora():
    wb = Workbook()
    comece_aqui(wb, {
        "titulo": "Calculadora de investimento pela meta",
        "pergunta": "Quanto investir em mídia para bater a meta do mês, e até quanto cada venda pode custar sem dar prejuízo?",
        "resumo": "Você diz quanto quer vender no mês. A calculadora responde quantas vendas isso significa, quanto da meta precisa vir da mídia paga, quanto investir no máximo, o custo máximo por venda (CPA máximo) e o retorno mínimo por real investido (ROAS mínimo) para a conta fechar.",
        "porque": ["Ela serve para a conversa com a diretoria antes do mês começar: se a meta só fecha com um custo por venda que a conta nunca alcançou, você descobre no dia 1, não no dia 30. A aba Quem capta leads faz a mesma conta para quem vende serviço, por agendamento, conversa ou orçamento. Antes, este documento se chamava Calculadora de metas."],
        "momentos": _momentos([
            "Para saber se a verba que você tem cabe na meta, ou o contrário.",
            "Todo mês, na etapa 2 do Planejamento de campanhas, antes de distribuir a verba.",
            "Uma por frente (marca, loja, unidade), com a margem de cada uma.",
        ]),
        "abas": [
            ("Quem vende", "Para loja e e-commerce: receita, ticket médio, conversão do site e margem. Já vem preenchida com um exemplo."),
            ("Quem capta leads", "Para serviço: o valor de um cliente fechado, os leads e a taxa de lead para venda."),
            ("Fórmulas explicadas", "Cada conta, em português, com o exemplo calculado."),
        ],
        "passos": [
            ("Troque o exemplo pelos seus números", "As células azuis vêm com um exemplo ilustrativo. Use a média dos últimos três meses: ticket médio, conversão, margem."),
            ("Diga quanto da venda vem da mídia", "Parte das vendas vem do orgânico, do direto e da base. Olhe no GA4 ou na loja qual parte veio de anúncio."),
            ("Diga quanto da margem pode ir para mídia", "Margem de contribuição é o que sobra de cada venda antes do marketing. Se você aceita gastar metade dela em mídia, escreva 50%."),
            ("Leia o resultado", "CPA máximo e ROAS mínimo são o limite do lucro: acima do CPA (ou abaixo do ROAS), cada venda da mídia dá prejuízo."),
            ("Compare com a conta", "Se o CPA máximo é bem menor que o CPA real das campanhas, a meta pede outra alavanca: preço, ticket, conversão do site ou a base."),
        ],
        "erros": [
            ("Usar a margem bruta", "Use a margem de contribuição: tire custo do produto, frete, imposto e taxa de pagamento."),
            ("Contar toda venda como da mídia", "A meta de mídia é só a parte que vem de anúncio. Senão o investimento máximo sai inflado."),
            ("Conversão do melhor mês", "Use a média de três meses: um mês de Black Friday distorce tudo."),
            ("Tratar o ROAS mínimo como meta", "É o piso para não ter prejuízo. A meta boa fica acima dele."),
        ],
        "plataforma": [
            ("Inteligência › Metas", "Cadastre o CPA máximo e o ROAS mínimo como metas do mês: o Início avisa quando uma campanha passa do limite."),
            ("Inteligência › Dashboards", "O dashboard Desempenho mostra o CPA e o ROAS reais das campanhas para comparar com o limite."),
            ("Agentes", "O Analista de mídia paga usa as metas para dizer onde a verba rende menos."),
            ("Conhecimento", "O Plano de mídia mensal pega o investimento e distribui por campanha."),
        ],
    })
    ws = wb.create_sheet("Quem vende")
    _larguras(ws, [42, 18, 72])
    _titulo_aba(ws, "Quem vende", "Loja e e-commerce. Exemplo preenchido (dados ilustrativos): troque as células azuis pelos seus números.", 3)
    _calc(ws, 4, [
        ("Meta de receita do mês (R$)", 200000, REAL, "O que a empresa precisa vender no mês, em todos os canais."),
        ("Ticket médio (R$)", 189, REAL, "Receita dividida pelo número de pedidos. Média dos últimos três meses."),
        ("Parte da receita que vem da mídia paga", 0.6, PCT, "O resto vem do orgânico, do direto e da base. Veja no GA4 ou na loja."),
        ("Taxa de conversão do site", 0.018, PCT1, "Pedidos divididos por sessões. Diz quanto tráfego a mídia precisa trazer."),
        ("Margem de contribuição", 0.45, PCT, "O que sobra de cada venda depois de produto, frete, imposto e taxa, antes do marketing."),
        ("Parte da margem que pode ir para mídia", 0.5, PCT, "Quanto da margem você aceita trocar por crescimento. 50% é um ponto de partida comum."),
    ], [
        ("Pedidos no mês", "=B4/B5", "#,##0", "Meta de receita dividida pelo ticket médio."),
        ("Receita que a mídia precisa trazer (R$)", "=B4*B6", REAL, "A parte da meta que vem de anúncio."),
        ("Pedidos que a mídia precisa trazer", "=B13/B5", "#,##0", "Receita da mídia dividida pelo ticket médio."),
        ("Sessões que a mídia precisa trazer", "=B14/B7", "#,##0", "Pedidos da mídia divididos pela conversão do site."),
        ("CPA máximo (R$)", "=B5*B8*B9", REAL2, "Ticket vezes a margem vezes a parte da margem para mídia. Acima disso, cada venda da mídia dá prejuízo."),
        ("ROAS mínimo", "=1/(B8*B9)", '0.0"x"', "Quanto cada real em mídia precisa voltar em venda para não dar prejuízo."),
        ("Investimento máximo em mídia (R$)", "=B14*B16", REAL, "Pedidos da mídia vezes o CPA máximo. É o teto do mês."),
    ])
    _rodape(ws, 21, "Calculadora de investimento pela meta")
    ws = wb.create_sheet("Quem capta leads")
    _larguras(ws, [42, 18, 72])
    _titulo_aba(ws, "Quem capta leads", "Serviço: agendamento, orçamento ou conversa. Exemplo preenchido (dados ilustrativos).", 3)
    _calc(ws, 4, [
        ("Meta de receita nova do mês (R$)", 60000, REAL, "Receita de clientes novos no mês."),
        ("Valor médio de um cliente fechado (R$)", 1500, REAL, "O que um cliente novo paga no primeiro contrato ou tratamento."),
        ("Parte dos clientes que vem da mídia paga", 0.7, PCT, "O resto vem de indicação, orgânico e base."),
        ("Taxa de lead para venda", 0.12, PCT, "Clientes fechados divididos por leads (ou conversas) recebidos. Média de três meses."),
        ("Margem de contribuição", 0.5, PCT, "O que sobra de cada contrato antes do marketing."),
        ("Parte da margem que pode ir para mídia", 0.4, PCT, "Quanto da margem você aceita trocar por crescimento."),
    ], [
        ("Clientes novos no mês", "=B4/B5", "#,##0", "Meta dividida pelo valor médio de um cliente."),
        ("Clientes que a mídia precisa trazer", "=B12*B6", "#,##0", "A parte dos clientes novos que vem de anúncio."),
        ("Leads que a mídia precisa trazer", "=B13/B7", "#,##0", "Clientes da mídia divididos pela taxa de lead para venda."),
        ("Custo máximo por cliente (R$)", "=B5*B8*B9", REAL2, "Valor do cliente vezes a margem vezes a parte da margem para mídia."),
        ("CPL máximo (R$)", "=B15*B7", REAL2, "Quanto cada lead (ou conversa) pode custar: o custo máximo por cliente vezes a taxa de lead para venda."),
        ("Investimento máximo em mídia (R$)", "=B14*B16", REAL, "Leads da mídia vezes o CPL máximo. É o teto do mês."),
    ])
    _rodape(ws, 20, "Calculadora de investimento pela meta")
    formulas_explicadas(wb, "Calculadora de investimento pela meta", [
        ("Quem vende · Pedidos (B12)", "Quantos pedidos a meta pede", "=B4/B5", "Meta de receita dividida pelo ticket médio. R$ 200 mil a R$ 189 dão 1.058 pedidos."),
        ("Quem vende · Receita da mídia (B13)", "A parte da meta que vem de anúncio", "=B4*B6", "R$ 200 mil vezes 60% dá R$ 120 mil."),
        ("Quem vende · Pedidos da mídia (B14)", "Quantos pedidos a mídia traz", "=B13/B5", "R$ 120 mil divididos por R$ 189 dão 635 pedidos."),
        ("Quem vende · Sessões (B15)", "O tráfego que a mídia precisa trazer", "=B14/B7", "635 pedidos com 1,8% de conversão pedem cerca de 35 mil sessões."),
        ("Quem vende · CPA máximo (B16)", "Até quanto uma venda pode custar", "=B5*B8*B9", "R$ 189 vezes 45% de margem vezes 50% para mídia dá R$ 42,53 por venda."),
        ("Quem vende · ROAS mínimo (B17)", "O retorno mínimo por real investido", "=1/(B8*B9)", "1 dividido por (45% vezes 50%) dá 4,4: cada real em mídia precisa voltar R$ 4,44 em venda."),
        ("Quem vende · Investimento máximo (B18)", "O teto de mídia do mês", "=B14*B16", "635 pedidos vezes R$ 42,53 dá cerca de R$ 27 mil. É o mesmo que a receita da mídia dividida pelo ROAS mínimo."),
        ("Quem capta leads · Leads (B14)", "Quantos leads a mídia precisa trazer", "=B13/B7", "40 clientes novos, 70% pela mídia, são 28 clientes; com 12% de lead para venda, 233 leads."),
        ("Quem capta leads · CPL máximo (B16)", "Até quanto um lead pode custar", "=B15*B7", "Custo máximo por cliente (R$ 300) vezes a taxa de lead para venda (12%) dá R$ 36 por lead."),
    ])
    wb.save(SAIDA / "calculadora-de-metas.xlsx")


# ─── 150 ferramentas de marketing ───────────────────────────────────────────────────────────────────────────

# Revisadas em outubro de 2026: situação, nome e modelo de preço conferidos no site de cada uma. Saíram Etus (o
# produto acabou), AB Tasty (juntou-se ao VWO na Wingify), DashGoo (virou mLabs Analytics), Instapage, Moz Pro e
# Sprout Social; entraram ManyChat, Google Merchant Center, Kiwify, Perfil da Empresa no Google, Shopee Ads e Bling.
FERRAMENTAS = {
    "Analytics e dados": [
        ("Google Analytics 4", "Medir sessões, eventos e conversões do site e do app", "Gratuito"),
        ("Google Tag Manager", "Instalar e gerenciar tags e eventos sem mexer no código", "Gratuito"),
        ("Data Studio (antigo Looker Studio)", "Montar dashboards a partir de GA4, planilhas e plataformas de anúncio", "Gratuito"),
        ("Microsoft Clarity", "Mapas de calor e gravações de sessão", "Gratuito"),
        ("Contentsquare (antigo Hotjar)", "Mapas de calor, gravações e pesquisas no site", "Freemium"),
        ("Mixpanel", "Análise de produto e funis por evento", "Freemium"),
        ("Amplitude", "Análise de comportamento e retenção", "Freemium"),
        ("Metabase", "Perguntas e painéis sobre o banco de dados, sem SQL", "Freemium"),
        ("Power BI", "Painéis e relatórios de negócio", "Freemium"),
        ("Supermetrics", "Levar dados de anúncios para planilhas e BI", "Pago"),
    ],
    "Mídia paga": [
        ("Meta Ads", "Anúncios no Facebook, Instagram, Messenger e WhatsApp", "Por mídia"),
        ("Google Ads", "Pesquisa, Performance Max, YouTube e display", "Por mídia"),
        ("Google Merchant Center", "Enviar o catálogo para o Google Shopping e anúncios de produto", "Gratuito"),
        ("TikTok Ads", "Anúncios em vídeo curto no TikTok", "Por mídia"),
        ("LinkedIn Ads", "Anúncios para público profissional e B2B", "Por mídia"),
        ("Pinterest Ads", "Anúncios para descoberta de produto e inspiração", "Por mídia"),
        ("Microsoft Advertising", "Anúncios na busca do Bing", "Por mídia"),
        ("Amazon Ads", "Anúncios de produto dentro da Amazon", "Por mídia"),
        ("Mercado Ads", "Anúncios de produto dentro do Mercado Livre", "Por mídia"),
        ("Shopee Ads", "Anúncios de produto dentro da Shopee", "Por mídia"),
        ("Kwai for Business", "Anúncios em vídeo curto no Kwai", "Por mídia"),
        ("Taboola", "Anúncios nativos em portais de notícia", "Por mídia"),
    ],
    "SEO": [
        ("Google Search Console", "Ver como o site aparece na busca e corrigir erros", "Gratuito"),
        ("Perfil da Empresa no Google", "Aparecer no Maps e na busca local, com avaliações", "Gratuito"),
        ("Semrush", "Palavras-chave, concorrentes e auditoria de site", "Freemium"),
        ("Ahrefs", "Links, palavras-chave e conteúdo dos concorrentes", "Pago"),
        ("Screaming Frog", "Rastrear o site e achar erros técnicos de SEO", "Freemium"),
        ("Ubersuggest", "Ideias de palavra-chave e de conteúdo", "Freemium"),
        ("Yoast SEO", "SEO na página para WordPress", "Freemium"),
        ("Rank Math", "SEO na página para WordPress", "Freemium"),
        ("AnswerThePublic", "Perguntas que as pessoas fazem sobre um tema", "Freemium"),
        ("PageSpeed Insights", "Medir a velocidade da página no celular e no computador", "Gratuito"),
    ],
    "CRM e vendas": [
        ("RD Station CRM", "Funil de vendas e oportunidades", "Freemium"),
        ("HubSpot CRM", "Contatos, negócios e funil de vendas", "Freemium"),
        ("Pipedrive", "Funil de vendas visual para times comerciais", "Pago"),
        ("Salesforce", "CRM para operações comerciais grandes", "Freemium"),
        ("Zoho CRM", "CRM com automação e relatórios", "Freemium"),
        ("Agendor", "CRM brasileiro para pequenas e médias empresas", "Freemium"),
        ("Ploomes", "CRM brasileiro para vendas B2B", "Pago"),
        ("Ollow (antigo Moskit)", "CRM de vendas pelo WhatsApp, com funil e chatbot", "Pago"),
        ("PipeRun", "CRM brasileiro com automação de vendas", "Pago"),
        ("Kommo", "CRM de vendas por conversa (WhatsApp, Instagram)", "Pago"),
    ],
    "Automação de marketing e e-mail": [
        ("RD Station Marketing", "E-mail, landing pages, fluxos de nutrição e lead scoring", "Pago"),
        ("HubSpot Marketing Hub", "Automação, e-mail, formulários e relatórios", "Freemium"),
        ("ActiveCampaign", "Automação de e-mail e jornadas", "Pago"),
        ("Mailchimp", "E-mail marketing e automações simples", "Freemium"),
        ("Brevo", "E-mail, SMS e WhatsApp em uma plataforma", "Freemium"),
        ("Klaviyo", "E-mail e SMS para e-commerce, com dados da loja", "Freemium"),
        ("E-goi", "E-mail, SMS e push", "Freemium"),
        ("Leadlovers", "Automação e páginas para infoprodutos e serviços", "Pago"),
        ("MailerLite", "E-mail marketing simples e barato", "Freemium"),
        ("Dinamize", "E-mail e automação, brasileiro", "Pago"),
    ],
    "WhatsApp e atendimento": [
        ("WhatsApp Business", "Atendimento e catálogo no WhatsApp", "Gratuito"),
        ("Blip", "Chatbots e atendimento no WhatsApp em escala", "Pago"),
        ("Zenvia", "Mensagens por WhatsApp, SMS e voz", "Pago"),
        ("Twilio", "API de WhatsApp, SMS e voz para desenvolvedores", "Por uso"),
        ("Octadesk", "Atendimento multicanal com chatbot", "Pago"),
        ("Zendesk", "Central de atendimento e chamados", "Pago"),
        ("Intercom", "Chat e suporte dentro do site e do app", "Pago"),
        ("Freshdesk", "Chamados e base de conhecimento", "Pago"),
        ("JivoChat", "Chat no site integrado ao WhatsApp", "Freemium"),
        ("Chatwoot", "Atendimento multicanal de código aberto", "Freemium"),
    ],
    "E-commerce": [
        ("Shopify", "Plataforma de loja virtual", "Pago"),
        ("Nuvemshop", "Plataforma de loja virtual, brasileira", "Freemium"),
        ("VTEX", "Plataforma de e-commerce para operações grandes", "Pago"),
        ("Tray", "Plataforma de loja virtual, brasileira", "Pago"),
        ("Loja Integrada", "Loja virtual para começar", "Freemium"),
        ("WooCommerce", "Loja virtual no WordPress", "Gratuito"),
        ("Yampi", "Checkout e loja com foco em conversão", "Freemium"),
        ("Bagy", "Loja virtual para pequenos negócios", "Pago"),
        ("Wake Commerce", "Plataforma de e-commerce, brasileira", "Pago"),
        ("Bling", "ERP de pedidos, estoque e nota fiscal para lojas", "Pago"),
    ],
    "Pagamentos": [
        ("Mercado Pago", "Pagamentos online, Pix e maquininha", "Por transação"),
        ("PagBank", "Pagamentos online, Pix e maquininha", "Por transação"),
        ("Stripe", "Pagamentos online e assinaturas", "Por transação"),
        ("Pagar.me", "Pagamentos online para e-commerce", "Por transação"),
        ("Asaas", "Cobrança por boleto, Pix e cartão", "Por transação"),
        ("Iugu", "Cobrança recorrente e assinaturas", "Por transação"),
    ],
    "Design e vídeo": [
        ("Canva", "Peças e vídeos com modelos prontos", "Freemium"),
        ("Figma", "Design de interfaces, páginas e peças", "Freemium"),
        ("Adobe Photoshop", "Edição de imagem", "Pago"),
        ("Adobe Illustrator", "Ilustração e vetores", "Pago"),
        ("Adobe Express", "Peças rápidas com modelos", "Freemium"),
        ("CapCut", "Edição de vídeo curto no celular e no computador", "Freemium"),
        ("Adobe Premiere Pro", "Edição de vídeo profissional", "Pago"),
        ("DaVinci Resolve", "Edição e correção de cor de vídeo", "Freemium"),
        ("Unsplash", "Banco de fotos gratuito", "Gratuito"),
        ("Freepik", "Banco de imagens, vetores e modelos", "Freemium"),
    ],
    "IA para conteúdo": [
        ("ChatGPT", "Texto, ideias, análise e imagens", "Freemium"),
        ("Claude", "Texto, análise de documentos e código", "Freemium"),
        ("Gemini", "Texto, pesquisa e integração ao Google Workspace", "Freemium"),
        ("Perplexity", "Pesquisa com fontes citadas", "Freemium"),
        ("Midjourney", "Geração de imagens", "Pago"),
        ("Adobe Firefly", "Geração e edição de imagens", "Freemium"),
        ("ElevenLabs", "Locução e voz sintética", "Freemium"),
        ("HeyGen", "Vídeos com avatar e tradução de voz", "Freemium"),
        ("Runway", "Geração e edição de vídeo com IA", "Freemium"),
        ("Descript", "Edição de vídeo e áudio pelo texto", "Freemium"),
    ],
    "Redes sociais": [
        ("Meta Business Suite", "Publicar e responder no Facebook e no Instagram", "Gratuito"),
        ("mLabs", "Agendamento e relatórios de redes, brasileiro", "Pago"),
        ("ManyChat", "Automação de mensagens no Instagram, Facebook e WhatsApp", "Freemium"),
        ("Buffer", "Agendamento de publicações", "Freemium"),
        ("Hootsuite", "Gestão de várias redes e escuta social", "Pago"),
        ("Later", "Planejamento visual para Instagram e TikTok", "Pago"),
        ("Metricool", "Agendamento, métricas e concorrentes", "Freemium"),
        ("Postgrain", "Agendamento para Instagram, brasileiro", "Pago"),
        ("Linktree", "Página de links para a bio", "Freemium"),
    ],
    "Sites e páginas de destino": [
        ("WordPress", "Sites e blogs", "Gratuito"),
        ("Elementor", "Construtor visual de páginas no WordPress", "Freemium"),
        ("Webflow", "Sites visuais com CMS", "Freemium"),
        ("Framer", "Sites e páginas com design livre", "Freemium"),
        ("Wix", "Sites prontos para pequenos negócios", "Freemium"),
        ("Unbounce", "Páginas de destino com testes A/B", "Pago"),
        ("Leadpages", "Páginas de destino e formulários", "Pago"),
        ("Carrd", "Páginas simples de uma seção", "Freemium"),
        ("GreatPages", "Páginas de destino, brasileiro", "Pago"),
    ],
    "Formulários e pesquisa": [
        ("Typeform", "Formulários conversacionais", "Freemium"),
        ("Google Forms", "Formulários e pesquisas simples", "Gratuito"),
        ("Tally", "Formulários sem código", "Freemium"),
        ("Jotform", "Formulários com pagamentos e integrações", "Freemium"),
        ("SurveyMonkey", "Pesquisas de satisfação e mercado", "Freemium"),
        ("Respondi", "Formulários, brasileiro", "Freemium"),
    ],
    "Testes e experimentos": [
        ("Wingify (VWO e AB Tasty)", "Testes A/B, personalização e análise de comportamento", "Pago"),
        ("Optimizely", "Experimentação para sites e produtos", "Pago"),
        ("Convert", "Testes A/B com foco em privacidade", "Pago"),
        ("PostHog", "Análise de produto, gravações e testes", "Freemium"),
    ],
    "Gestão do time": [
        ("Trello", "Quadros de tarefas", "Freemium"),
        ("Asana", "Projetos e tarefas do time", "Freemium"),
        ("ClickUp", "Tarefas, documentos e metas", "Freemium"),
        ("Notion", "Documentos, wiki e bases de dados", "Freemium"),
        ("monday.com", "Gestão de projetos e fluxos", "Freemium"),
        ("Jira", "Gestão de tarefas para times técnicos", "Freemium"),
        ("Miro", "Quadro branco para planejar e mapear jornadas", "Freemium"),
        ("Slack", "Mensagens do time", "Freemium"),
    ],
    "Relatórios para clientes": [
        ("Reportei", "Relatórios de redes e anúncios", "Pago"),
        ("mLabs Analytics (antigo DashGoo)", "Dashboards de marketing, brasileiro", "Pago"),
        ("Databox", "Painéis com métricas de várias fontes", "Freemium"),
        ("AgencyAnalytics", "Relatórios para agências", "Pago"),
        ("Whatagraph", "Relatórios visuais de marketing", "Pago"),
    ],
    "Influência, afiliados e infoprodutos": [
        ("Squid", "Campanhas com influenciadores", "Pago"),
        ("Airfluencers", "Busca e gestão de influenciadores", "Pago"),
        ("Hotmart", "Venda de infoprodutos e programa de afiliados", "Por transação"),
        ("Kiwify", "Venda de infoprodutos, checkout e afiliados", "Por transação"),
        ("Afilio", "Rede de afiliados, brasileira", "Por resultado"),
        ("Awin", "Rede global de afiliados", "Por resultado"),
    ],
    "Concorrência e mercado": [
        ("Biblioteca de Anúncios da Meta", "Ver os anúncios ativos de qualquer página", "Gratuito"),
        ("Central de Transparência de Anúncios do Google", "Ver os anúncios de um anunciante no Google", "Gratuito"),
        ("Similarweb", "Tráfego estimado e canais dos concorrentes", "Pago"),
        ("Google Trends", "Interesse de busca ao longo do tempo", "Gratuito"),
        ("SpyFu", "Palavras-chave e anúncios dos concorrentes no Google", "Pago"),
    ],
}

KIT = [
    ("Começando", "Medir e anunciar com o mínimo", ["Google Analytics 4", "Google Tag Manager", "Meta Ads", "Google Ads", "Perfil da Empresa no Google", "WhatsApp Business", "Canva", "RD Station CRM", "Google Search Console", "Microsoft Clarity"]),
    ("Crescendo", "Automatizar a base e organizar o time", ["Data Studio (antigo Looker Studio)", "RD Station Marketing", "Klaviyo", "ManyChat", "Figma", "CapCut", "Semrush", "Notion", "Typeform", "mLabs"]),
    ("Estruturado", "Integrar dados e testar em escala", ["Power BI", "Supermetrics", "HubSpot Marketing Hub", "Salesforce", "Blip", "Wingify (VWO e AB Tasty)", "Ahrefs", "Similarweb", "Adobe Premiere Pro", "Jira"]),
]

PRECOS = [
    ("Gratuito", "Sem custo para o uso comum."),
    ("Freemium", "Tem plano gratuito permanente com limites; os planos pagos liberam mais."),
    ("Pago", "Só assinatura, com ou sem período de teste grátis."),
    ("Por mídia", "Você paga o que investe em anúncio."),
    ("Por uso", "Cobrança pelo volume de mensagens ou chamadas."),
    ("Por transação", "Taxa sobre cada venda ou cobrança."),
    ("Por resultado", "Comissão por venda ou lead gerado."),
]


def ferramentas():
    total = sum(len(v) for v in FERRAMENTAS.values())
    assert total == 150, total
    nomes = {n for itens in FERRAMENTAS.values() for n, _, _ in itens}
    assert len(nomes) == 150, "nome repetido"
    for _, _, lista in KIT:
        for n in lista:
            assert n in nomes, n
    wb = Workbook()
    comece_aqui(wb, {
        "titulo": "150 ferramentas de marketing",
        "pergunta": "Que ferramenta usar para cada parte do marketing, quanto ela custa e por onde começar?",
        "resumo": "Uma lista de 150 ferramentas em 18 áreas (analytics, mídia, SEO, CRM, automação, atendimento, loja, design, IA e mais), com o que cada uma faz e o modelo de preço. O número 150 é o tamanho da lista, não um preço.",
        "porque": ["Ninguém precisa de 150 ferramentas. A aba Kit por momento diz quais 10 fazem sentido em cada momento da empresa; a lista completa serve para achar alternativa quando uma não cabe no bolso ou no processo."],
        "momentos": _momentos([
            "Comece pelas 10 do kit Começando: quase todas gratuitas ou com plano grátis.",
            "Some o kit Crescendo quando a base de clientes e o time pedirem automação.",
            "O kit Estruturado integra dados de várias frentes e testa em escala.",
        ]),
        "abas": [
            ("Ferramentas", "As 150, com área, para que serve, modelo de preço e a coluna Usamos? para você marcar."),
            ("Kit por momento", "As 10 ferramentas por onde começar em cada momento da empresa."),
            ("Resumo", "Quantas ferramentas há por área e por modelo de preço, e quantas você marcou como Sim."),
            ("Modelos de preço", "O que quer dizer Gratuito, Freemium, Pago, Por mídia, Por uso, Por transação e Por resultado."),
            ("Fórmulas explicadas", "As contas da aba Resumo."),
        ],
        "passos": [
            ("Marque o que você já usa", "Na coluna Usamos?, escolha Sim, Não ou Testar. Use o filtro do cabeçalho para ver uma área por vez."),
            ("Compare com o kit do seu momento", "A aba Kit por momento diz o que falta para o seu momento. Comece pelo que mede (GA4, Tag Manager) antes do que produz."),
            ("Teste antes de assinar", "Plano grátis e teste grátis existem para isso: use por duas semanas num processo real antes de pagar."),
            ("Revise a cada seis meses", "Ferramenta paga que ninguém abre no mês é a primeira a sair."),
        ],
        "erros": [
            ("Comprar ferramenta antes do processo", "Defina o processo (a régua de e-mail, o funil de vendas) e depois escolha a ferramenta que faz ele."),
            ("Três ferramentas para a mesma coisa", "Uma por função. Duas ferramentas de e-mail viram duas bases desatualizadas."),
            ("Pular a medição", "Sem GA4 e Tag Manager bem instalados, nenhuma outra ferramenta mostra resultado confiável."),
            ("Confiar no preço desta lista", "Planos mudam com frequência: confira no site antes de contratar."),
        ],
        "plataforma": [
            ("Administração › Integrações", "A The Growth conecta a Meta Ads hoje; GA4, Search Console, Nuvemshop, RD Station CRM e HubSpot estão chegando."),
            ("Mercado › Concorrentes", "Junta os anúncios dos concorrentes nas bibliotecas da Meta, do Google e do LinkedIn, sem abrir cada uma."),
            ("Monitor de GEO", "Mostra se a sua marca aparece nas respostas do ChatGPT, do Gemini e do Google com IA."),
            ("Agentes", "Fazem parte do trabalho de várias ferramentas da lista: plano de mídia, texto de anúncio, briefing, relatório."),
        ],
        "nota": "Lista revisada em outubro de 2026. Nomes e preços mudam com frequência: confira no site de cada ferramenta antes de contratar.",
        "legenda": False,
    })
    ws = wb.create_sheet("Ferramentas")
    _larguras(ws, [6, 38, 32, 60, 16, 12])
    _titulo_aba(ws, "150 ferramentas de marketing", f"{total} ferramentas em {len(FERRAMENTAS)} áreas. Filtre pela área no cabeçalho; marque na última coluna.", 6)
    _cabecalho(ws, 4, ["#", "Ferramenta", "Área", "Para que serve", "Modelo de preço", "Usamos?"])
    n, r = 0, 5
    dv = DataValidation(type="list", formula1='"Sim,Não,Testar"', allow_blank=True)
    ws.add_data_validation(dv)
    for area, itens in FERRAMENTAS.items():
        for nome, uso, preco in itens:
            n += 1
            for col, v in enumerate((n, nome, area, uso, preco, None), start=1):
                _celula(ws, r, col, v, entrada=col == 6, negrito=col == 2, cor=OCEANO if col == 2 else OCEANO_700)
            dv.add(f"F{r}")
            r += 1
    ultima = r - 1
    ws.auto_filter.ref = f"A4:F{ultima}"
    ws.freeze_panes = "C5"
    _rodape(ws, r + 1, "150 ferramentas de marketing")
    ws = wb.create_sheet("Kit por momento")
    _larguras(ws, [36, 36, 36])
    _titulo_aba(ws, "Kit por momento", "As 10 por onde começar em cada momento. O kit de um momento soma ao do anterior.", 3)
    for j, (momento, foco, lista) in enumerate(KIT, start=1):
        c = ws.cell(row=4, column=j, value=momento)
        c.font = F(11, BRANCO, True)
        c.fill = OCEANO_F
        c2 = ws.cell(row=5, column=j, value=foco)
        c2.font = F(9.5, AZUL, True)
        c2.alignment = QUEBRA
        for i, nome in enumerate(lista, start=6):
            _celula(ws, i, j, nome)
    _rodape(ws, 18, "150 ferramentas de marketing")
    ws = wb.create_sheet("Resumo")
    _larguras(ws, [40, 14, 14])
    _titulo_aba(ws, "Resumo", "Contado a partir da aba Ferramentas: muda sozinho quando você marca Usamos?.", 3)
    _cabecalho(ws, 4, ["Área", "Ferramentas", "Usamos (Sim)"])
    rr = 5
    for area in FERRAMENTAS:
        _celula(ws, rr, 1, area)
        _celula(ws, rr, 2, f"=COUNTIF(Ferramentas!$C$5:$C${ultima},A{rr})", "0")
        _celula(ws, rr, 3, f'=COUNTIFS(Ferramentas!$C$5:$C${ultima},A{rr},Ferramentas!$F$5:$F${ultima},"Sim")', "0")
        rr += 1
    _celula(ws, rr, 1, "Total", negrito=True, cor=OCEANO)
    _celula(ws, rr, 2, f"=SUM(B5:B{rr - 1})", "0", negrito=True)
    _celula(ws, rr, 3, f"=SUM(C5:C{rr - 1})", "0", negrito=True)
    rr += 2
    _cabecalho(ws, rr, ["Modelo de preço", "Ferramentas", ""])
    for k, (preco, _) in enumerate(PRECOS, start=rr + 1):
        _celula(ws, k, 1, preco)
        _celula(ws, k, 2, f"=COUNTIF(Ferramentas!$E$5:$E${ultima},A{k})", "0")
    _rodape(ws, rr + len(PRECOS) + 2, "150 ferramentas de marketing")
    ws = wb.create_sheet("Modelos de preço")
    _larguras(ws, [18, 72])
    _titulo_aba(ws, "Modelos de preço", "O que cada modelo quer dizer nesta lista.", 2)
    for i, (k, v) in enumerate(PRECOS, start=4):
        _celula(ws, i, 1, k, negrito=True, cor=OCEANO)
        _celula(ws, i, 2, v)
    _rodape(ws, 13, "150 ferramentas de marketing")
    formulas_explicadas(wb, "150 ferramentas de marketing", [
        ("Resumo · Ferramentas (B)", "Quantas ferramentas a área tem", f"=CONT.SE(Ferramentas!$C$5:$C${ultima};A5)", "Conta as linhas da aba Ferramentas com aquela área."),
        ("Resumo · Usamos (C)", "Quantas da área você marcou Sim", f'=CONT.SES(Ferramentas!$C$5:$C${ultima};A5;Ferramentas!$F$5:$F${ultima};"Sim")', "Conta as linhas com aquela área e com Sim na coluna Usamos?."),
        ("Resumo · por modelo de preço", "Quantas ferramentas em cada modelo", f"=CONT.SE(Ferramentas!$E$5:$E${ultima};A26)", "Conta as linhas com aquele modelo de preço."),
    ])
    wb.save(SAIDA / "150-ferramentas-de-marketing.xlsx")


def tarefas():
    return [
        ("a1", "plano-de-midia-mensal.xlsx", plano_midia),
        ("a2", "matriz-de-campanhas.xlsx", mapa_campanhas),
        ("a5", "convencao-de-utm.xlsx", convencao_utm),
        ("calculadora", "calculadora-de-metas.xlsx", calculadora),
        ("ferramentas", "150-ferramentas-de-marketing.xlsx", ferramentas),
    ]
