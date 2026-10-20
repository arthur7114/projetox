"""O POP em PDF: a mesma estrutura para todo documento de Conhecimento (PD-157).

Capa no oceano com a pergunta que o documento responde → em que momento usar → passo a passo → exemplo preenchido →
checklist → erros comuns → como fazer na The Growth → leia junto. Cada documento é um dicionário (ver `conteudo/`);
seções extras entram em `secoes_antes_passos`, `secoes_depois_passos` e `secoes_fim` (blocos descritos em dados, ver
`bloco`).

Marcação no texto: **negrito** e quebra de parágrafo com linha em branco. Nada de HTML no conteúdo.
"""

import re
from xml.sax.saxutils import escape

from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    CondPageBreak,
    Flowable,
    Frame,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

import fontes
from marca import (
    AMBAR,
    AREA,
    AZUL,
    AZUL_400,
    BRANCO,
    CIANO,
    MARCA,
    NEVOA_50,
    NEVOA_100,
    NEVOA_150,
    NEVOA_200,
    NEVOA_250,
    NEVOA_400,
    NEVOA_500,
    NEVOA_600,
    OCEANO,
    OCEANO_700,
    OCEANO_800,
    RODAPE,
    SAIDA,
    VERDE,
    VERMELHO,
    desenhar_logotipo,
)

fontes.registrar()


def C(h: str):
    return HexColor("#" + h)


LARGURA, ALTURA = A4
MARGEM = 18 * mm
UTIL = LARGURA - 2 * MARGEM
CAPA_ALTURA = 104 * mm

S = {
    "corpo": ParagraphStyle("corpo", fontName="Geist", fontSize=10, leading=15, textColor=C(OCEANO_700), alignment=TA_LEFT, spaceAfter=5),
    "lead": ParagraphStyle("lead", fontName="Geist", fontSize=12, leading=18, textColor=C(OCEANO), spaceAfter=6),
    "pequeno": ParagraphStyle("pequeno", fontName="Geist", fontSize=8.5, leading=12, textColor=C(NEVOA_600)),
    "rotulo": ParagraphStyle("rotulo", fontName="Geist-Bold", fontSize=7.5, leading=10, textColor=C(AZUL)),
    "h1": ParagraphStyle("h1", fontName="Poppins-Medium", fontSize=19, leading=24, textColor=C(OCEANO), spaceAfter=6),
    "h2": ParagraphStyle("h2", fontName="Geist-SemiBold", fontSize=12, leading=16, textColor=C(OCEANO), spaceAfter=3),
    "h3": ParagraphStyle("h3", fontName="Geist-SemiBold", fontSize=10.5, leading=14, textColor=C(OCEANO), spaceAfter=2),
    # título de tabela ou lista: vem depois de um CondPageBreak, para não ficar sozinho no pé da página sem impedir a
    # tabela de continuar na página seguinte
    "h3_junto": ParagraphStyle("h3_junto", fontName="Geist-SemiBold", fontSize=10.5, leading=14, textColor=C(OCEANO), spaceAfter=4),
    "celula": ParagraphStyle("celula", fontName="Geist", fontSize=8.5, leading=11.5, textColor=C(OCEANO_700)),
    "celula_num": ParagraphStyle("celula_num", fontName="Geist", fontSize=8.5, leading=11.5, textColor=C(OCEANO_700), alignment=TA_RIGHT),
    "celula_cab": ParagraphStyle("celula_cab", fontName="Geist-SemiBold", fontSize=8, leading=10.5, textColor=C(BRANCO)),
    "celula_cab_num": ParagraphStyle("celula_cab_num", fontName="Geist-SemiBold", fontSize=8, leading=10.5, textColor=C(BRANCO), alignment=TA_RIGHT),
    "escuro": ParagraphStyle("escuro", fontName="Geist", fontSize=9.5, leading=14, textColor=C(NEVOA_250)),
    "escuro_forte": ParagraphStyle("escuro_forte", fontName="Geist-SemiBold", fontSize=10, leading=14, textColor=C(BRANCO)),
    "escuro_rotulo": ParagraphStyle("escuro_rotulo", fontName="Geist-Bold", fontSize=7.5, leading=10, textColor=C(CIANO)),
    "item": ParagraphStyle("item", fontName="Geist", fontSize=9.5, leading=13.5, textColor=C(OCEANO_700)),
    "numero": ParagraphStyle("numero", fontName="Poppins-SemiBold", fontSize=22, leading=26, textColor=C(AZUL)),
}


def md(texto: str) -> str:
    """**negrito** → <b>, o resto escapado."""
    t = escape(texto)
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)


def P(texto: str, estilo="corpo") -> Paragraph:
    return Paragraph(md(texto), S[estilo] if isinstance(estilo, str) else estilo)


def paragrafos(texto, estilo="corpo"):
    if isinstance(texto, (list, tuple)):
        partes = list(texto)
    else:
        partes = [p.strip() for p in texto.split("\n\n") if p.strip()]
    return [P(p, estilo) for p in partes]


def rotulo(texto: str, estilo="rotulo") -> Paragraph:
    return Paragraph(escape(texto.upper()), S[estilo])


# ─── Pequenos desenhos ──────────────────────────────────────────────────────────────────────────────────────────


class Marca(Flowable):
    """Ícone desenhado (as fontes não têm ✓ nem ×): caixa, certo, errado, ponto, seta."""

    def __init__(self, tipo="caixa", lado=9, cor=None):
        super().__init__()
        self.tipo, self.lado, self.cor = tipo, lado, cor
        self.width = self.height = lado

    def wrap(self, *_):
        return self.lado, self.lado + 2

    def draw(self):
        c, l = self.canv, self.lado
        c.saveState()
        c.translate(0, 2)
        if self.tipo == "caixa":
            c.setStrokeColor(C(self.cor or NEVOA_400))
            c.setLineWidth(0.9)
            c.roundRect(0, 0, l, l, 1.8, stroke=1, fill=0)
        elif self.tipo == "certo":
            c.setFillColor(C(self.cor or VERDE))
            c.circle(l / 2, l / 2, l / 2, stroke=0, fill=1)
            c.setStrokeColor(C(BRANCO))
            c.setLineWidth(1.3)
            c.setLineCap(1)
            p = c.beginPath()
            p.moveTo(l * 0.27, l * 0.52)
            p.lineTo(l * 0.44, l * 0.34)
            p.lineTo(l * 0.74, l * 0.66)
            c.drawPath(p, stroke=1, fill=0)
        elif self.tipo == "errado":
            c.setFillColor(C(self.cor or VERMELHO))
            c.circle(l / 2, l / 2, l / 2, stroke=0, fill=1)
            c.setStrokeColor(C(BRANCO))
            c.setLineWidth(1.3)
            c.setLineCap(1)
            a, b = l * 0.32, l * 0.68
            c.line(a, a, b, b)
            c.line(a, b, b, a)
        elif self.tipo == "ponto":
            c.setFillColor(C(self.cor or AZUL))
            c.circle(l / 2, l / 2 - 1.2, l * 0.2, stroke=0, fill=1)
        elif self.tipo == "seta":
            c.setStrokeColor(C(self.cor or AZUL))
            c.setLineWidth(1.2)
            c.setLineCap(1)
            c.line(l * 0.15, l / 2, l * 0.85, l / 2)
            c.line(l * 0.55, l * 0.8, l * 0.85, l / 2)
            c.line(l * 0.55, l * 0.2, l * 0.85, l / 2)
        c.restoreState()


class Numero(Flowable):
    """Círculo azul com o número da etapa."""

    def __init__(self, n: int, lado=22, cor=AZUL):
        super().__init__()
        self.n, self.lado, self.cor = n, lado, cor
        self.width = self.height = lado

    def draw(self):
        c, l = self.canv, self.lado
        c.setFillColor(C(self.cor))
        c.circle(l / 2, l / 2, l / 2, stroke=0, fill=1)
        c.setFillColor(C(BRANCO))
        c.setFont("Poppins-SemiBold", l * 0.46)
        c.drawCentredString(l / 2, l / 2 - l * 0.16, f"{self.n:02d}" if self.n >= 10 else str(self.n))


class Barra(Flowable):
    """Barra horizontal de proporção (0 a 1), para quadros visuais."""

    def __init__(self, valor: float, largura=40 * mm, altura=5, cor=AZUL, fundo=NEVOA_150):
        super().__init__()
        self.valor, self.largura, self.altura, self.cor, self.fundo = max(0, min(1, valor)), largura, altura, cor, fundo
        self.width, self.height = largura, altura

    def draw(self):
        c = self.canv
        c.setFillColor(C(self.fundo))
        c.roundRect(0, 0, self.largura, self.altura, self.altura / 2, stroke=0, fill=1)
        if self.valor > 0:
            c.setFillColor(C(self.cor))
            c.roundRect(0, 0, max(self.altura, self.largura * self.valor), self.altura, self.altura / 2, stroke=0, fill=1)


class Fluxo(Flowable):
    """Etapas em linha, ligadas por setas: [rótulo, ...]. Mostra o caminho do POP de um relance."""

    def __init__(self, etapas, largura=UTIL, altura=16 * mm, destaque=None):
        super().__init__()
        self.etapas, self.largura, self.altura, self.destaque = etapas, largura, altura, destaque
        self.width, self.height = largura, altura

    def draw(self):
        c = self.canv
        n = len(self.etapas)
        gap = 5 * mm
        w = (self.largura - gap * (n - 1)) / n
        for i, e in enumerate(self.etapas):
            x = i * (w + gap)
            ativo = self.destaque is not None and i == self.destaque
            c.setFillColor(C(OCEANO if ativo else NEVOA_100))
            c.setStrokeColor(C(OCEANO if ativo else NEVOA_200))
            c.roundRect(x, 0, w, self.altura, 3 * mm, stroke=1, fill=1)
            c.setFillColor(C(AZUL_400 if ativo else AZUL))
            c.setFont("Poppins-SemiBold", 9)
            c.drawString(x + 2.5 * mm, self.altura - 5.5 * mm, f"{i + 1:02d}")
            c.setFillColor(C(BRANCO if ativo else OCEANO))
            tam = 7.2 if n > 5 else 8.2
            c.setFont("Geist-SemiBold", tam)
            linhas = _quebrar(e, "Geist-SemiBold", tam, w - 5 * mm)
            for k, linha in enumerate(linhas[:2]):
                c.drawString(x + 2.5 * mm, self.altura - 10 * mm - k * 3.3 * mm, linha)
            if i < n - 1:
                c.setStrokeColor(C(NEVOA_400))
                c.setLineWidth(1)
                ax = x + w + 1 * mm
                ay = self.altura / 2
                c.line(ax, ay, ax + gap - 2 * mm, ay)
                c.line(ax + gap - 3.4 * mm, ay + 1.3 * mm, ax + gap - 2 * mm, ay)
                c.line(ax + gap - 3.4 * mm, ay - 1.3 * mm, ax + gap - 2 * mm, ay)


def _quebrar(texto, fonte, tamanho, largura):
    from reportlab.pdfbase.pdfmetrics import stringWidth

    palavras, linhas, atual = texto.split(), [], ""
    for p in palavras:
        teste = (atual + " " + p).strip()
        if stringWidth(teste, fonte, tamanho) <= largura:
            atual = teste
        else:
            if atual:
                linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    return linhas


# ─── Blocos ────────────────────────────────────────────────────────────────────────────────────────────────────


def secao(numero: int, eyebrow: str, titulo: str, intro=None):
    bloco = [Spacer(1, 12), rotulo(f"{numero:02d} · {eyebrow}"), Spacer(1, 3), P(titulo, "h1")]
    if intro:
        bloco += paragrafos(intro)
    return bloco


def caixa(conteudo, fundo=NEVOA_50, borda=AZUL, padding=9, largura=UTIL):
    t = Table([[conteudo]], colWidths=[largura])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), C(fundo)),
                ("LINEBEFORE", (0, 0), (0, -1), 2.2, C(borda)),
                ("LEFTPADDING", (0, 0), (-1, -1), padding + 2),
                ("RIGHTPADDING", (0, 0), (-1, -1), padding),
                ("TOPPADDING", (0, 0), (-1, -1), padding - 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), padding - 1),
            ]
        )
    )
    return t


def nota(titulo: str, texto, tipo="dica", largura=UTIL):
    cor = {"dica": AZUL, "atencao": AMBAR, "exemplo": CIANO}.get(tipo, AZUL)
    corpo = [rotulo(titulo), Spacer(1, 2)] + paragrafos(texto, "item")
    return caixa(corpo, fundo=NEVOA_50, borda=cor, largura=largura)


def lista(itens, marca="ponto", estilo="item", largura=UTIL, cor=None):
    linhas = [[Marca(marca, 9 if marca != "ponto" else 8, cor), P(i, estilo)] for i in itens]
    t = Table(linhas, colWidths=[6 * mm, largura - 6 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 1.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5)]))
    return t


def tabela(cabecalho, linhas, larguras=None, numericas=(), destaque_ultima=False, largura=UTIL):
    """Tabela com cabeçalho no oceano e linhas com hairline. `numericas` = índices alinhados à direita."""
    if larguras is None:
        larguras = [largura / len(cabecalho)] * len(cabecalho)
    else:
        total = sum(larguras)
        larguras = [largura * w / total for w in larguras]
    dados = [[Paragraph(md(c), S["celula_cab_num" if i in numericas else "celula_cab"]) for i, c in enumerate(cabecalho)]]
    for linha in linhas:
        dados.append([Paragraph(md(str(v)), S["celula_num" if i in numericas else "celula"]) for i, v in enumerate(linha)])
    t = Table(dados, colWidths=larguras, repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), C(OCEANO)),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, C(NEVOA_200)),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
        ("ROUNDEDCORNERS", [3, 3, 0, 0]),
    ]
    if destaque_ultima:
        estilo += [("BACKGROUND", (0, -1), (-1, -1), C(NEVOA_100)), ("FONTNAME", (0, -1), (-1, -1), "Geist-SemiBold")]
    t.setStyle(TableStyle(estilo))
    return t


def numeros(itens, largura=UTIL, escuro=False):
    """Números grandes lado a lado: [(valor, legenda)]. O jeito da marca de destacar resultado."""
    n = len(itens)
    w = largura / n
    linha = []
    for valor, legenda in itens:
        linha.append([Paragraph(escape(valor), ParagraphStyle("nv", parent=S["numero"], textColor=C(AZUL_400 if escuro else AZUL))), Spacer(1, 1), P(legenda, "escuro" if escuro else "pequeno")])
    t = Table([linha], colWidths=[w] * n)
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 8), ("LINEBEFORE", (1, 0), (-1, -1), 0.6, C(OCEANO_700 if escuro else NEVOA_200)), ("LEFTPADDING", (1, 0), (-1, -1), 10)]))
    return t


def estagios(lista_estagios, largura=UTIL):
    """Em que momento da empresa: cartões lado a lado; o que tem `destaque` fica no oceano com "É aqui"."""
    n = len(lista_estagios)
    w = largura / n
    celulas = []
    for e in lista_estagios:
        ativo = e.get("destaque")
        cor_t = "escuro_forte" if ativo else "h3"
        cor_c = "escuro" if ativo else "celula"
        conteudo = [rotulo(e.get("tag", "É aqui" if ativo else e.get("etapa", "")), "escuro_rotulo" if ativo else "rotulo"), Spacer(1, 3), P(e["nome"], cor_t), Spacer(1, 2), P(e["sinal"], cor_c)]
        if e.get("uso"):
            conteudo += [Spacer(1, 4), P(e["uso"], "escuro" if ativo else "celula")]
        celulas.append(conteudo)
    t = Table([celulas], colWidths=[w] * n)
    estilo = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 9), ("RIGHTPADDING", (0, 0), (-1, -1), 9), ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 9)]
    for i, e in enumerate(lista_estagios):
        if e.get("destaque"):
            estilo += [("BACKGROUND", (i, 0), (i, 0), C(OCEANO))]
        else:
            estilo += [("BACKGROUND", (i, 0), (i, 0), C(NEVOA_50)), ("BOX", (i, 0), (i, 0), 0.6, C(NEVOA_200))]
    t.setStyle(TableStyle(estilo))
    return t


def passo(n: int, p: dict):
    """Uma etapa: número, título, o que fazer, como fazer, pronto quando, dica e onde na plataforma."""
    w = UTIL - 12 * mm
    corpo = [[P(p["titulo"], "h2")] + paragrafos(p["oque"])]  # título e abertura nunca se separam
    if p.get("como"):
        corpo += [lista(p["como"], largura=w), Spacer(1, 3)]
    if p.get("pronto"):
        corpo.append(Table([[Marca("certo", 9), P("**Pronto quando:** " + p["pronto"], "item")]], colWidths=[6 * mm, w - 6 * mm], style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 1), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    if p.get("dica"):
        corpo += [Spacer(1, 3), nota("Dica de quem já fez", p["dica"], largura=w)]
    if p.get("atencao"):
        corpo += [Spacer(1, 3), nota("Atenção", p["atencao"], "atencao", largura=w)]
    if p.get("plataforma"):
        corpo += [Spacer(1, 3), P("**Na The Growth:** " + p["plataforma"], "pequeno")]
    # Uma linha por parte, para a etapa poder continuar na página seguinte sem deixar buraco.
    linhas = [[Numero(n) if i == 0 else "", parte] for i, parte in enumerate(corpo)]
    t = Table(linhas, colWidths=[12 * mm, w])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, -1), (-1, -1), 12)]))
    return t


def exemplo(e: dict):
    """Exemplo preenchido: empresa fictícia, história, tabela e o que ela decidiu. Sempre "Exemplo ilustrativo"."""
    topo = [rotulo("Exemplo preenchido · dados ilustrativos"), Spacer(1, 3), P(e["empresa"], "h2"), P(e["contexto"], "pequeno"), Spacer(1, 5)]
    corpo = topo + paragrafos(e.get("historia", []))
    bloco = [caixa(corpo, fundo=NEVOA_100, borda=CIANO)]
    for t in e.get("tabelas", []):
        bloco += [Spacer(1, 7)]
        if t.get("titulo"):
            bloco += [CondPageBreak(38 * mm), P(t["titulo"], "h3_junto")]
        bloco.append(tabela(t["cabecalho"], t["linhas"], t.get("larguras"), tuple(t.get("numericas", ())), t.get("total", False)))
        if t.get("nota"):
            bloco += [Spacer(1, 3), P(t["nota"], "pequeno")]
    if e.get("numeros"):
        bloco += [Spacer(1, 8), numeros(e["numeros"])]
    if e.get("desfecho"):
        bloco += [Spacer(1, 7), nota("Como terminou", e["desfecho"], "exemplo")]
    return bloco


def checklist(grupos):
    """Grupos de itens com caixa para marcar, em duas colunas."""
    w = (UTIL - 8 * mm) / 2
    cartoes = []
    for g in grupos:
        cartoes.append([P(g["titulo"], "h3"), Spacer(1, 3), lista(g["itens"], marca="caixa", largura=w - 4)])
    linhas = []
    for i in range(0, len(cartoes), 2):
        par = cartoes[i : i + 2]
        if len(par) == 1:
            par.append("")
        linhas.append(par)
    t = Table(linhas, colWidths=[w + 4 * mm, w + 4 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 8 * mm), ("BOTTOMPADDING", (0, 0), (-1, -1), 10)]))
    return t


def erros(lista_erros):
    """Erro comum → por que acontece → faça assim."""
    linhas = []
    for e in lista_erros:
        erro, faca = e["erro"], e["faca"]
        esquerda = [Table([[Marca("errado", 10), P("**" + erro + "**", "item")]], colWidths=[6.5 * mm, UTIL * 0.46 - 6.5 * mm], style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0)])]
        if e.get("porque"):
            esquerda += [Spacer(1, 2), P(e["porque"], "pequeno")]
        direita = Table([[Marca("certo", 10), P(faca, "item")]], colWidths=[6.5 * mm, UTIL * 0.54 - 6.5 * mm - 12], style=[("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0)])
        linhas.append([esquerda, direita])
    t = Table(linhas, colWidths=[UTIL * 0.46, UTIL * 0.54])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LINEBELOW", (0, 0), (-1, -2), 0.5, C(NEVOA_200)), ("LEFTPADDING", (0, 0), (0, -1), 0), ("LEFTPADDING", (1, 0), (1, -1), 12), ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7)]))
    return t


def na_plataforma(itens, fechamento=None):
    """Cartão no oceano: onde, na The Growth, cada parte do POP acontece."""
    linhas = []
    for i in itens:
        linhas.append([rotulo(i["onde"], "escuro_rotulo"), [P(i["oque"], "escuro")]])
    t = Table(linhas, colWidths=[46 * mm, UTIL - 46 * mm - 24])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 6), ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5), ("LINEBELOW", (0, 0), (-1, -2), 0.5, C(OCEANO_700))]))
    corpo = [P("Como fazer isso na The Growth", ParagraphStyle("nt", parent=S["h1"], textColor=C(BRANCO), fontSize=16, leading=21)), Spacer(1, 6), t]
    if fechamento:
        corpo += [Spacer(1, 8)] + paragrafos(fechamento, "escuro")
    card = Table([[corpo]], colWidths=[UTIL])
    card.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), C(OCEANO)), ("LEFTPADDING", (0, 0), (-1, -1), 12), ("RIGHTPADDING", (0, 0), (-1, -1), 12), ("TOPPADDING", (0, 0), (-1, -1), 12), ("BOTTOMPADDING", (0, 0), (-1, -1), 12), ("ROUNDEDCORNERS", [6, 6, 6, 6])]))
    return card


def colunas(cols, largura=UTIL):
    """Duas ou três colunas de listas tituladas: [{"titulo", "itens"?, "texto"?, "marca"?}]."""
    n = len(cols)
    gap = 7 * mm
    w = (largura - gap * (n - 1)) / n
    celulas = []
    for col in cols:
        cel = [P(col["titulo"], "h3"), Spacer(1, 3)]
        if col.get("texto"):
            cel += paragrafos(col["texto"], "item")
        if col.get("itens"):
            cel.append(lista(col["itens"], marca=col.get("marca", "ponto"), largura=w))
        celulas.append(cel)
    t = Table([celulas], colWidths=[w + (gap if i < n - 1 else 0) for i in range(n)])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-2, -1), gap)]))
    return t


def cartoes(itens, por_linha=2, largura=UTIL):
    """Cartões com título e texto, em grade: [{"titulo", "texto", "rotulo"?, "itens"?}]. Devolve uma lista."""
    gap = 4 * mm
    w = (largura - gap * (por_linha - 1)) / por_linha
    linhas, atual = [], []
    for it in itens:
        cel = []
        if it.get("rotulo"):
            cel += [rotulo(it["rotulo"]), Spacer(1, 2)]
        cel += [P(it["titulo"], "h3"), Spacer(1, 1)] + paragrafos(it["texto"], "celula")
        if it.get("itens"):
            cel += [Spacer(1, 2), lista(it["itens"], estilo="celula", largura=w - 16)]
        atual.append(cel)
        if len(atual) == por_linha:
            linhas.append(atual)
            atual = []
    if atual:
        linhas.append(atual + [""] * (por_linha - len(atual)))
    # Uma tabela por linha de cartões, para a grade poder quebrar entre linhas.
    saida = []
    for linha in linhas:
        dados, larg = [], []
        estilo = [("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]
        for k, cel in enumerate(linha):
            col = 2 * k
            dados.append(cel)
            larg.append(w)
            if cel != "":
                estilo += [("BACKGROUND", (col, 0), (col, 0), C(NEVOA_50)), ("BOX", (col, 0), (col, 0), 0.6, C(NEVOA_200))]
            if k < len(linha) - 1:
                dados.append("")
                larg.append(gap)
                estilo += [("LEFTPADDING", (col + 1, 0), (col + 1, 0), 0), ("RIGHTPADDING", (col + 1, 0), (col + 1, 0), 0)]
        t = Table([dados], colWidths=larg)
        t.setStyle(TableStyle(estilo))
        saida += [t, Spacer(1, gap)]
    return saida[:-1]


def documento_para_copiar(titulo, linhas_texto, largura=UTIL):
    """Texto pronto para copiar (anúncio de vaga, mensagem, roteiro), em caixa com borda tracejada."""
    corpo = [rotulo(titulo), Spacer(1, 4)]
    for ln in linhas_texto:
        corpo.append(P(ln, "item") if ln else Spacer(1, 4))
    t = Table([[corpo]], colWidths=[largura])
    t.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.8, C(NEVOA_400), None, (3, 2)), ("BACKGROUND", (0, 0), (-1, -1), C(BRANCO)), ("LEFTPADDING", (0, 0), (-1, -1), 11), ("RIGHTPADDING", (0, 0), (-1, -1), 11), ("TOPPADDING", (0, 0), (-1, -1), 9), ("BOTTOMPADDING", (0, 0), (-1, -1), 10)]))
    return t


def bloco(b: dict):
    """Um bloco de conteúdo descrito em dados (para as seções extras dos módulos de `conteudo/`). Devolve flowables.

    Tipos: paragrafos · lead · subtitulo · lista · tabela · colunas · cartoes · nota · numeros · copiar · fluxo ·
    estagios · checklist · quebra · flowable (um Flowable pronto em "obj").
    """
    tipo = b["tipo"]
    if tipo == "paragrafos":
        return paragrafos(b["texto"])
    if tipo == "lead":
        return paragrafos(b["texto"], "lead")
    if tipo == "subtitulo":
        return [Spacer(1, 4), P(b["texto"], "h2")]
    if tipo == "lista":
        out = [CondPageBreak(38 * mm), P(b["titulo"], "h3_junto")] if b.get("titulo") else []
        return out + [lista(b["itens"], marca=b.get("marca", "ponto"))]
    if tipo == "tabela":
        out = [CondPageBreak(38 * mm), P(b["titulo"], "h3_junto")] if b.get("titulo") else []
        out.append(tabela(b["cabecalho"], b["linhas"], b.get("larguras"), tuple(b.get("numericas", ())), b.get("total", False)))
        if b.get("nota"):
            out += [Spacer(1, 3), P(b["nota"], "pequeno")]
        return out
    if tipo == "colunas":
        return [colunas(b["colunas"])]
    if tipo == "cartoes":
        return cartoes(b["itens"], b.get("por_linha", 2))
    if tipo == "nota":
        return [nota(b["titulo"], b["texto"], b.get("tom", "dica"))]
    if tipo == "numeros":
        return [numeros(b["itens"])]
    if tipo == "copiar":
        return [documento_para_copiar(b["titulo"], b["linhas"])]
    if tipo == "fluxo":
        return [Fluxo(b["etapas"], destaque=b.get("destaque"))]
    if tipo == "estagios":
        return [estagios(b["estagios"])]
    if tipo == "checklist":
        return [checklist(b["grupos"])]
    if tipo == "quebra":
        return [PageBreak()]
    if tipo == "flowable":
        return [b["obj"]]
    raise ValueError(f"bloco desconhecido: {tipo}")


def secoes(lista_secoes, n_inicial):
    """Seções extras numeradas em sequência: [{"eyebrow", "titulo", "intro"?, "blocos": [...], "min_mm"?}]."""
    h, n = [], n_inicial
    for sec in lista_secoes:
        cab = secao(n, sec["eyebrow"], sec["titulo"], sec.get("intro"))
        corpo = []
        for b in sec["blocos"]:
            corpo += [Spacer(1, 5)] + bloco(b)
        # o cabeçalho vai junto com o primeiro bloco
        h += [CondPageBreak(sec.get("min_mm", 60) * mm), KeepTogether(cab + corpo[:2])] + corpo[2:]
        n += 1
    return h, n


# ─── Página ────────────────────────────────────────────────────────────────────────────────────────────────────


def _brilho(c, x, y, raio, cor_hex, alpha_max=0.35):
    """Brilho difuso da marca (camadas concêntricas com transparência)."""
    cor = C(cor_hex)
    passos = 26
    for i in range(passos, 0, -1):
        r = raio * i / passos
        a = alpha_max * (1 - i / passos) ** 1.6 / 3
        c.setFillColor(Color(cor.red, cor.green, cor.blue, alpha=a))
        c.circle(x, y, r, stroke=0, fill=1)


def _capa(doc_pop):
    def desenhar(c, doc):
        p = doc_pop
        c.saveState()
        topo = ALTURA - CAPA_ALTURA
        c.setFillColor(C(OCEANO))
        c.rect(0, topo, LARGURA, CAPA_ALTURA, stroke=0, fill=1)
        c.saveState()
        pth = c.beginPath()
        pth.rect(0, topo, LARGURA, CAPA_ALTURA)
        c.clipPath(pth, stroke=0, fill=0)
        _brilho(c, LARGURA - 20 * mm, topo + 18 * mm, 120 * mm, AZUL, 0.9)
        _brilho(c, LARGURA - 52 * mm, topo + CAPA_ALTURA - 8 * mm, 70 * mm, CIANO, 0.45)
        c.restoreState()
        desenhar_logotipo(c, MARGEM, ALTURA - 17 * mm, 36 * mm, cor_letras=(1, 1, 1), cor_barras=BRANCO)
        c.setFont("Geist", 8)
        c.setFillColor(C(NEVOA_400))
        c.drawRightString(LARGURA - MARGEM, ALTURA - 15.2 * mm, f"{AREA} · {p['tipo']}")
        # eyebrow, título, pergunta
        y = ALTURA - 38 * mm
        c.setFont("Geist-Bold", 8)
        c.setFillColor(C(CIANO))
        c.drawString(MARGEM, y, f"{p['tipo']} · {p['area']}".upper())
        tam = 30 if len(p["titulo"]) <= 34 else 25
        linhas = _quebrar(p["titulo"], "Poppins-Medium", tam, UTIL - 20 * mm)
        y -= 12 * mm
        c.setFillColor(C(BRANCO))
        c.setFont("Poppins-Medium", tam)
        for ln in linhas:
            c.drawString(MARGEM, y, ln)
            y -= tam * 1.18
        c.setFont("Poppins", 13)
        c.setFillColor(C(NEVOA_250))
        y -= 1 * mm
        for ln in _quebrar(p["pergunta"], "Poppins", 13, UTIL - 30 * mm):
            c.drawString(MARGEM, y, ln)
            y -= 17
        # meta: tempo · para quem · resultado
        metas = p.get("meta", [])
        if metas:
            base = topo + 9 * mm
            w = UTIL / len(metas)
            for i, (k, v) in enumerate(metas):
                x = MARGEM + i * w
                if i:
                    c.setStrokeColor(Color(1, 1, 1, alpha=0.14))
                    c.setLineWidth(0.6)
                    c.line(x - 4 * mm, base - 1 * mm, x - 4 * mm, base + 11 * mm)
                c.setFont("Geist-Bold", 7)
                c.setFillColor(C(CIANO))
                c.drawString(x, base + 7.5 * mm, k.upper())
                c.setFont("Geist-Medium", 9)
                c.setFillColor(C(BRANCO))
                for k2, ln in enumerate(_quebrar(v, "Geist-Medium", 9, w - 8 * mm)[:2]):
                    c.drawString(x, base + 2.8 * mm - k2 * 11, ln)
        c.restoreState()
        _rodape(c, doc, p)

    return desenhar


def _rodape(c, doc, p):
    c.saveState()
    c.setFont("Geist", 7.5)
    c.setFillColor(C(NEVOA_500))
    c.drawString(MARGEM, 10 * mm, f"{RODAPE} · {p['titulo']}")
    c.drawRightString(LARGURA - MARGEM, 10 * mm, str(doc.page))
    c.restoreState()


def _corpo(doc_pop):
    def desenhar(c, doc):
        p = doc_pop
        desenhar_logotipo(c, MARGEM, ALTURA - 14 * mm, 26 * mm, cor_letras=(0.024, 0.043, 0.094))
        c.saveState()
        c.setFont("Geist", 7.5)
        c.setFillColor(C(NEVOA_500))
        c.drawRightString(LARGURA - MARGEM, ALTURA - 12.6 * mm, p["titulo"])
        c.setStrokeColor(C(NEVOA_200))
        c.setLineWidth(0.5)
        c.line(MARGEM, ALTURA - 17 * mm, LARGURA - MARGEM, ALTURA - 17 * mm)
        c.restoreState()
        _rodape(c, doc, p)

    return desenhar


def montar(p: dict, historia):
    """Gera o PDF de um POP. `historia` é a lista de flowables do corpo (de `corpo_padrao` ou própria)."""
    caminho = SAIDA / p["arquivo"]
    doc = BaseDocTemplate(
        str(caminho),
        pagesize=A4,
        leftMargin=MARGEM,
        rightMargin=MARGEM,
        topMargin=24 * mm,
        bottomMargin=18 * mm,
        title=p["titulo"],
        author=MARCA,
        subject=f"{AREA} · {p['pergunta']}",
        creator=MARCA,
    )
    capa = Frame(MARGEM, 18 * mm, UTIL, ALTURA - CAPA_ALTURA - 26 * mm, id="capa", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    corpo = Frame(MARGEM, 18 * mm, UTIL, ALTURA - 24 * mm - 18 * mm, id="corpo", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate("capa", [capa], onPage=_capa(p)), PageTemplate("corpo", [corpo], onPage=_corpo(p))])
    doc.build([NextPageTemplate("corpo")] + historia)
    return caminho


def corpo_padrao(p: dict, titulos=None):
    """A história padrão do POP a partir do dicionário."""
    from catalogo import titulo_de

    t = {
        "momento": "Em que momento usar",
        "passos": "Passo a passo",
        "exemplo": "Exemplo preenchido",
        "checklist": "Checklist",
        "erros": "Erros comuns",
        "plataforma": "Na The Growth",
    } | (titulos or {})
    h = []
    # Página 1, sob a capa: em uma frase, o que você tem no fim, o caminho.
    h += [P(p["resumo"], "lead"), Spacer(1, 4)]
    if p.get("porque"):
        h += paragrafos(p["porque"])
    for b in p.get("blocos_inicio", []):
        h += [Spacer(1, 5)] + bloco(b)
    n = 1
    # Em que momento usar.
    if p.get("momento"):
        h += [Spacer(1, 6), KeepTogether(secao(n, t["momento"], p["momento"]["titulo"], p["momento"].get("texto")) + [Spacer(1, 4), estagios(p["momento"]["estagios"])])]
        if p["momento"].get("sinais"):
            h += [Spacer(1, 8), KeepTogether([P(p["momento"].get("sinais_titulo") or ("Sinais de que você precisa de alguém assim" if p["tipo"] == "Cargo" else "Sinais de que chegou a hora"), "h3"), Spacer(1, 2), lista(p["momento"]["sinais"], marca="seta")])]
        n += 1
    extra, n = secoes(p.get("secoes_antes_passos", []), n)
    h += extra
    # Passo a passo.
    if p.get("passos"):
        h += [CondPageBreak(80 * mm)] + secao(n, t["passos"], p["passos_titulo"], p.get("passos_intro"))
        if p.get("fluxo"):
            h += [Spacer(1, 4), Fluxo(p["fluxo"]), Spacer(1, 4)]
        h.append(Spacer(1, 6))
        for i, ps in enumerate(p["passos"], start=1):
            h.append(passo(i, ps))
        n += 1
    extra, n = secoes(p.get("secoes_depois_passos", []), n)
    h += extra
    # Exemplo.
    if p.get("exemplo"):
        h += [CondPageBreak(120 * mm)] + secao(n, t["exemplo"], p["exemplo"]["titulo"])
        h += [Spacer(1, 3)] + exemplo(p["exemplo"])
        n += 1
    # Checklist.
    if p.get("checklist"):
        h += [CondPageBreak(110 * mm)] + secao(n, t["checklist"], p.get("checklist_titulo", "Antes de dar por terminado"), p.get("checklist_intro"))
        h += [Spacer(1, 4), checklist(p["checklist"])]
        n += 1
    # Erros.
    if p.get("erros"):
        h += [CondPageBreak(80 * mm)] + secao(n, t["erros"], p.get("erros_titulo", "O que costuma dar errado"))
        h += [Spacer(1, 2), erros(p["erros"])]
        n += 1
    extra, n = secoes(p.get("secoes_fim", []), n)
    h += extra
    # Na The Growth.
    if p.get("plataforma"):
        h += [CondPageBreak(95 * mm), Spacer(1, 10), KeepTogether([na_plataforma(p["plataforma"], p.get("plataforma_fecho"))])]
    if p.get("relacionados"):
        nomes = [titulo_de(r) for r in p["relacionados"]]
        texto = ", ".join(nomes[:-1]) + " e " + nomes[-1] if len(nomes) > 1 else nomes[0]
        h += [Spacer(1, 8), KeepTogether([rotulo("Leia junto, em Conhecimento"), Spacer(1, 2), P(texto + ".", "item")])]
    return h


def gerar_pop(p: dict):
    return montar(p, corpo_padrao(p))
