"""PDFs da galeria de Processos: os seis playbooks, a checagem de página de destino e o modelo de organograma."""

import json
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Flowable, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from marca import CLOUD, COBALTO, NAVY, SAIDA, SLATE, TINTA, desenhar_logotipo

AQUI = Path(__file__).resolve().parent
MATERIAIS = {
    "a1": "Plano de mídia mensal (XLSX)",
    "a2": "Matriz de campanhas (XLSX)",
    "a3": "Checagem de página de destino (PDF)",
    "a4": "Modelos de texto para anúncios (DOCX)",
    "a5": "Convenção de UTM (XLSX)",
    "a6": "Calendário comercial 2026 (XLSX)",
}
FORMACOES = {
    "c1": "ROAS, CPL e taxa de conversão",
    "c2": "Estrutura de campanhas na Meta Ads",
    "c3": "Diagnóstico de CPL alto",
    "c4": "Funil de e-commerce e pagamento",
    "c5": "Rastreamento e UTMs na prática",
    "c6": "Como ler uma recomendação de IA",
    "c7": "SEO para e-commerce de moda",
    "c8": "Réguas de relacionamento no CRM",
    "c9": "Google Ads: pesquisa e Performance Max",
}
AGENTES = {
    "creative": "Analista de criativos",
    "landing": "Analista de funil",
    "media-plan": "Analista de mídia paga",
    "content": "Redator de anúncios e mensagens",
    "tracking": "Especialista em rastreamento",
}

S = {
    "titulo": ParagraphStyle("titulo", fontName="Helvetica-Bold", fontSize=22, leading=27, textColor=HexColor("#" + NAVY), spaceAfter=4),
    "meta": ParagraphStyle("meta", fontName="Helvetica", fontSize=9.5, leading=13, textColor=HexColor("#" + TINTA)),
    "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=12.5, leading=16, textColor=HexColor("#" + NAVY), spaceBefore=10, spaceAfter=3),
    "corpo": ParagraphStyle("corpo", fontName="Helvetica", fontSize=10, leading=14.5, textColor=HexColor("#" + TINTA), alignment=TA_LEFT),
    "rotulo": ParagraphStyle("rotulo", fontName="Helvetica-Bold", fontSize=9, leading=12, textColor=HexColor("#" + NAVY)),
    "pequeno": ParagraphStyle("pequeno", fontName="Helvetica", fontSize=8.5, leading=11.5, textColor=HexColor("#64748B")),
}


class Caixa(Flowable):
    """Quadradinho para marcar à mão."""

    def __init__(self, lado=9):
        super().__init__()
        self.lado = lado
        self.width = self.height = lado

    def draw(self):
        self.canv.setStrokeColor(HexColor("#" + SLATE))
        self.canv.setLineWidth(0.8)
        self.canv.roundRect(0, 0, self.lado, self.lado, 1.5, stroke=1, fill=0)


def _cabecalho(titulo_rodape: str):
    def desenhar(canvas, doc):
        largura, altura = doc.pagesize
        desenhar_logotipo(canvas, doc.leftMargin, altura - 16 * mm, 34 * mm)
        canvas.setStrokeColor(HexColor("#E2E8F0"))
        canvas.setLineWidth(0.6)
        canvas.line(doc.leftMargin, altura - 19 * mm, largura - doc.rightMargin, altura - 19 * mm)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(HexColor("#64748B"))
        canvas.drawString(doc.leftMargin, 10 * mm, f"The Growth · Processos · {titulo_rodape}")
        canvas.drawRightString(largura - doc.rightMargin, 10 * mm, f"{doc.page}")

    return desenhar


def _doc(nome: str, titulo: str, pagesize=A4):
    return SimpleDocTemplate(
        str(SAIDA / nome),
        pagesize=pagesize,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=26 * mm,
        bottomMargin=18 * mm,
        title=titulo,
        author="The Growth",
        subject="Processos",
    )


def playbook(p: dict):
    doc = _doc(f"playbook-{p['id']}.pdf", p["title"])
    h = []
    h.append(Paragraph(p["title"], S["titulo"]))
    h.append(Paragraph(f"Playbook · {p['category']} · {len(p['steps'])} etapas em {p['duration']}", S["meta"]))
    h.append(Spacer(1, 8))
    quadro = Table(
        [
            [Paragraph("Objetivo", S["rotulo"]), Paragraph(p["objective"], S["corpo"])],
            [Paragraph("Quando usar", S["rotulo"]), Paragraph(p["whenToUse"], S["corpo"])],
        ],
        colWidths=[30 * mm, None],
    )
    quadro.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), HexColor("#" + CLOUD)),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    h.append(quadro)
    for n, etapa in enumerate(p["steps"], start=1):
        bloco = [Paragraph(f"{n}. {etapa['title']}", S["h2"]), Paragraph(etapa["todo"], S["corpo"]), Spacer(1, 4)]
        linhas = [[Caixa(), Paragraph(item["label"], S["corpo"])] for item in etapa["items"]]
        t = Table(linhas, colWidths=[7 * mm, None])
        t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
        bloco.append(t)
        extras = []
        if etapa.get("material"):
            extras.append(f"Material: {MATERIAIS.get(etapa['material'], etapa['material'])}, na galeria de Processos")
        if etapa.get("agent"):
            extras.append(f"Com IA: {AGENTES.get(etapa['agent'], etapa['agent'])}, no Marketing OS")
        if etapa.get("screen"):
            extras.append(f"Onde fazer na plataforma: {etapa['screen']['label'].replace('Abrir ', '')}")
        for e in extras:
            bloco.append(Paragraph(e, S["pequeno"]))
        h.append(KeepTogether(bloco))
    fim = [Paragraph("Para ir além", S["h2"])]
    rel = [FORMACOES[c] for c in p.get("courses", []) if c in FORMACOES]
    if rel:
        fim.append(Paragraph("Formações: " + ", ".join(rel) + ".", S["corpo"]))
    ag = [AGENTES[a] for a in p.get("agents", []) if a in AGENTES]
    if ag:
        fim.append(Paragraph("Agentes do Marketing OS: " + ", ".join(ag) + ".", S["corpo"]))
    h.append(KeepTogether(fim))
    doc.build(h, onFirstPage=_cabecalho(p["title"]), onLaterPages=_cabecalho(p["title"]))


CHECAGEM = [
    ("Antes do clique", [
        "O anúncio e a página falam da mesma oferta, com as mesmas palavras e o mesmo preço",
        "A página abre em menos de 3 segundos no celular, em 4G (teste no PageSpeed Insights)",
        "O endereço tem UTM e a UTM chega inteira ao GA4",
    ]),
    ("Primeira dobra", [
        "O título diz o que a pessoa ganha, não o nome do produto",
        "Há um único botão principal, visível sem rolar, com verbo de ação",
        "A imagem mostra o produto ou o resultado, não um banco de imagens genérico",
        "Preço, condição ou próximo passo aparecem sem precisar procurar",
    ]),
    ("Prova e confiança", [
        "Depoimentos com nome, foto ou cidade, perto do botão",
        "Selos, garantias e política de troca ou cancelamento à vista",
        "Contato alternativo visível (WhatsApp, telefone ou chat) e rastreado como evento",
    ]),
    ("Formulário ou checkout", [
        "Só os campos que a venda ou o atendimento precisam (cada campo a mais custa conversão)",
        "Máscara e teclado certos no celular (telefone numérico, e-mail com @)",
        "Mensagem de erro diz o que corrigir, no próprio campo",
        "Frete e prazo calculados antes do pagamento, sem surpresa no fim",
        "Envio testado de ponta a ponta no celular esta semana",
    ]),
    ("Medição", [
        "Evento de conversão dispara uma vez por envio ou compra (confira no DebugView do GA4)",
        "Clique no WhatsApp registrado como evento próprio",
        "A conversão chega à Meta Ads e ao Google Ads (API de conversões ou tag)",
    ]),
]


def checagem_pagina():
    doc = _doc("checagem-pagina-de-destino.pdf", "Checagem de página de destino")
    h = [Paragraph("Checagem de página de destino", S["titulo"]), Paragraph("Modelo · 19 pontos em 5 blocos · 20 minutos por página", S["meta"]), Spacer(1, 6)]
    h.append(Paragraph("Use antes de subir tráfego para uma página nova e toda vez que a taxa de conversão cair sem motivo na mídia. Marque o que está certo; o que ficar em branco é a lista de correções, na ordem.", S["corpo"]))
    for titulo, itens in CHECAGEM:
        bloco = [Paragraph(titulo, S["h2"])]
        t = Table([[Caixa(), Paragraph(i, S["corpo"])] for i in itens], colWidths=[7 * mm, None])
        t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
        bloco.append(t)
        h.append(KeepTogether(bloco))
    h.append(Spacer(1, 8))
    h.append(Paragraph("Página avaliada: ______________________________   Data: ___/___/_____   Responsável: ____________________", S["corpo"]))
    doc.build(h, onFirstPage=_cabecalho("Checagem de página de destino"), onLaterPages=_cabecalho("Checagem de página de destino"))


class Organograma(Flowable):
    """Caixas ligadas por linhas, desenhadas por níveis: [(nível, rótulo, detalhe, pai)]."""

    def __init__(self, nos, largura, altura):
        super().__init__()
        self.nos = nos
        self.width = largura
        self.height = altura

    def draw(self):
        c = self.canv
        niveis = {}
        for i, n in enumerate(self.nos):
            niveis.setdefault(n[0], []).append(i)
        caixa_w, caixa_h = 44 * mm, 15 * mm
        pos = {}
        total_niveis = max(niveis) + 1
        passo_y = (self.height - caixa_h) / max(total_niveis - 1, 1)
        for nivel, idx in niveis.items():
            passo_x = self.width / len(idx)
            for k, i in enumerate(idx):
                cx = passo_x * k + passo_x / 2
                cy = self.height - caixa_h / 2 - nivel * passo_y
                pos[i] = (cx, cy)
        c.setStrokeColor(HexColor("#" + SLATE))
        c.setLineWidth(0.8)
        for i, n in enumerate(self.nos):
            pai = n[3]
            if pai is not None:
                (x1, y1), (x2, y2) = pos[pai], pos[i]
                meio = (y1 - caixa_h / 2 + y2 + caixa_h / 2) / 2
                c.line(x1, y1 - caixa_h / 2, x1, meio)
                c.line(x1, meio, x2, meio)
                c.line(x2, meio, x2, y2 + caixa_h / 2)
        for i, n in enumerate(self.nos):
            x, y = pos[i]
            topo = n[0] == 0
            c.setFillColor(HexColor("#" + (NAVY if topo else "FFFFFF")))
            c.setStrokeColor(HexColor("#" + (NAVY if topo else SLATE)))
            c.roundRect(x - caixa_w / 2, y - caixa_h / 2, caixa_w, caixa_h, 3 * mm, fill=1, stroke=1)
            c.setFillColor(HexColor("#FFFFFF" if topo else "#" + NAVY))
            c.setFont("Helvetica-Bold", 8.5)
            c.drawCentredString(x, y + 1.2 * mm, n[1])
            c.setFont("Helvetica", 7)
            c.setFillColor(HexColor("#DCE6F0" if topo else "#64748B"))
            c.drawCentredString(x, y - 3.2 * mm, n[2])


ESTRUTURAS = [
    (
        "Time enxuto (3 pessoas)",
        "Para empresas que começam a investir em mídia com constância. Uma pessoa decide, duas executam; design e desenvolvimento ficam com parceiros.",
        [(0, "Gerente de marketing", "estratégia · metas · verba", None), (1, "Analista de mídia paga", "Meta Ads · Google Ads", 0), (1, "Analista de conteúdo", "texto · redes · e-mail", 0)],
    ),
    (
        "Time em crescimento (6 pessoas)",
        "Quando a mídia passa de R$ 30 mil por mês ou a empresa tem loja e CRM. Growth e CRM ganham dono.",
        [
            (0, "Head de marketing", "metas · verba · prioridades", None),
            (1, "Coordenador de growth", "funil · testes · dados", 0),
            (1, "Coordenador de conteúdo", "marca · orgânico", 0),
            (2, "Analista de mídia paga", "aquisição", 1),
            (2, "Analista de CRM", "e-mail · WhatsApp · base", 1),
            (2, "Designer", "criativos · páginas", 2),
        ],
    ),
    (
        "Time estruturado (12 pessoas)",
        "Para operações com várias marcas, lojas ou unidades. Aquisição, retenção e marca viram áreas com metas próprias.",
        [
            (0, "Diretor de marketing", "receita · margem · marca", None),
            (1, "Aquisição", "mídia paga · SEO", 0),
            (1, "Retenção e CRM", "base · recompra", 0),
            (1, "Marca e conteúdo", "criativo · social", 0),
            (1, "Dados", "rastreamento · BI", 0),
            (2, "Mídia paga (2)", "Meta · Google · TikTok", 1),
            (2, "SEO e site", "orgânico · CRO", 1),
            (2, "CRM (2)", "automação · WhatsApp", 2),
            (2, "Criação (2)", "design · vídeo · texto", 3),
            (2, "Analista de dados", "GA4 · painéis", 4),
        ],
    ),
]


def organograma():
    doc = _doc("modelo-de-organograma.pdf", "Modelo de organograma de marketing", pagesize=landscape(A4))
    largura = landscape(A4)[0] - 36 * mm
    h = []
    for i, (titulo, texto, nos) in enumerate(ESTRUTURAS):
        bloco = [
            Paragraph(f"Modelo de organograma de marketing · {titulo}" if i == 0 else titulo, S["titulo"] if i == 0 else S["h2"]),
            Paragraph(texto, S["corpo"]),
            Spacer(1, 8),
            Organograma(nos, largura, 70 * mm if max(n[0] for n in nos) > 1 else 45 * mm),
            Spacer(1, 10),
        ]
        h.append(KeepTogether(bloco))
    h.append(Paragraph("Como usar: escolha a estrutura mais próxima da sua, troque os rótulos pelos nomes do time e marque quem responde por cada meta do mês. A descrição de cada cargo está no documento Descrição de cargos de marketing, na mesma galeria.", S["corpo"]))
    doc.build(h, onFirstPage=_cabecalho("Modelo de organograma"), onLaterPages=_cabecalho("Modelo de organograma"))


def gerar():
    for p in json.loads((AQUI / "playbooks.json").read_text()):
        playbook(p)
    checagem_pagina()
    organograma()
