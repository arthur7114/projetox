"""DOCX da galeria de Processos: descrição de cargos, modelo de relatório mensal, briefing de campanha e modelos de
texto para anúncios. O cabeçalho leva o nome da marca em texto (o logotipo vetorial fica nos PDFs)."""

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor, Cm

from marca import NAVY, SAIDA, TINTA

FONTE = "Inter"


def _cor(hexa: str) -> RGBColor:
    return RGBColor.from_string(hexa)


def _base(titulo: str, subtitulo: str) -> Document:
    d = Document()
    for s in d.sections:
        s.left_margin = s.right_margin = Cm(2.2)
        s.top_margin = Cm(2)
        cab = s.header.paragraphs[0]
        r = cab.add_run("The Growth · Processos")
        r.font.size = Pt(8.5)
        r.font.color.rgb = _cor("64748B")
        r.font.name = FONTE
    st = d.styles["Normal"]
    st.font.name = FONTE
    st.font.size = Pt(10.5)
    st.font.color.rgb = _cor(TINTA)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONTE)
    for nome, tam in (("Title", 24), ("Heading 1", 15), ("Heading 2", 12)):
        h = d.styles[nome]
        h.font.name = FONTE
        h.font.size = Pt(tam)
        h.font.bold = True
        h.font.color.rgb = _cor(NAVY)
    d.core_properties.author = "The Growth"
    d.core_properties.title = titulo
    d.add_paragraph(titulo, style="Title")
    p = d.add_paragraph(subtitulo)
    p.runs[0].font.color.rgb = _cor("64748B")
    return d


def _lista(d: Document, itens):
    for i in itens:
        d.add_paragraph(i, style="List Bullet")


def _sombra(celula, hexa="F1F5F9"):
    tc = celula._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hexa)
    tc.append(shd)


def _tabela(d: Document, cabecalho, linhas, larguras=None):
    t = d.add_table(rows=1, cols=len(cabecalho))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    for i, c in enumerate(cabecalho):
        cel = t.rows[0].cells[i]
        cel.text = c
        cel.paragraphs[0].runs[0].font.bold = True
        cel.paragraphs[0].runs[0].font.color.rgb = _cor(NAVY)
        _sombra(cel)
    for linha in linhas:
        cells = t.add_row().cells
        for i, v in enumerate(linha):
            cells[i].text = v
    if larguras:
        for row in t.rows:
            for i, w in enumerate(larguras):
                row.cells[i].width = Cm(w)
    return t


CARGOS = [
    {
        "nome": "Gerente de marketing (ou Head de growth)",
        "missao": "Transformar a meta de receita da empresa em metas de marketing, verba e prioridades, e responder pelo resultado do mês.",
        "resp": ["Definir metas mensais de investimento, resultado, custo por resultado e ROAS", "Distribuir a verba entre canais e revisar o ritmo toda semana", "Priorizar testes e projetos do time pelo impacto esperado", "Conduzir a reunião mensal de resultados com a diretoria", "Contratar e desenvolver o time e os parceiros (agência, freelancers)"],
        "kpis": ["Receita ou leads contra a meta do mês", "Custo por resultado (CPA ou CPL) e ROAS", "Investimento contra o orçamento"],
        "comp": "Visão de funil de ponta a ponta, leitura de dados, negociação, comunicação com a diretoria.",
        "reporta": "Diretoria ou CEO",
    },
    {
        "nome": "Analista de mídia paga",
        "missao": "Gerar demanda qualificada pelas plataformas de anúncio dentro do custo por resultado combinado.",
        "resp": ["Estruturar campanhas, conjuntos e anúncios na Meta Ads e no Google Ads", "Acompanhar diariamente investimento, CTR, CPM, CPA ou CPL e frequência", "Renovar criativos antes da saturação e pedir novas peças ao design", "Aplicar a convenção de UTM em todo anúncio", "Propor redistribuição de verba com base em evidência"],
        "kpis": ["CPA ou CPL por campanha contra a meta", "ROAS (quem vende) ou taxa de lead qualificado (quem capta)", "Investimento no ritmo do orçamento"],
        "comp": "Gerenciadores de anúncio, GA4, planilhas, análise de criativos, noção de estatística para testes.",
        "reporta": "Gerente de marketing ou coordenador de growth",
    },
    {
        "nome": "Analista de growth (CRO)",
        "missao": "Aumentar a conversão do que já recebe tráfego: páginas, formulários, checkout e jornadas.",
        "resp": ["Mapear o funil e achar a etapa que mais perde", "Desenhar e rodar testes A/B com hipótese, métrica e prazo", "Revisar páginas de destino com a checagem da galeria", "Garantir que eventos de conversão estejam medidos no GA4", "Documentar aprendizados em um registro de experimentos"],
        "kpis": ["Taxa de conversão por etapa do funil", "Testes concluídos por mês e impacto acumulado", "Tempo de carregamento das páginas principais"],
        "comp": "GA4, Clarity ou Hotjar, ferramentas de teste, noções de UX e de texto persuasivo.",
        "reporta": "Coordenador de growth",
    },
    {
        "nome": "Analista de CRM",
        "missao": "Fazer a base de contatos e clientes gerar receita recorrente: nutrição, recompra e reativação.",
        "resp": ["Manter a base limpa, segmentada e com consentimento", "Criar réguas de e-mail e WhatsApp por etapa da jornada", "Definir com vendas o critério de lead qualificado (MQL)", "Acompanhar a passagem de lead para venda no CRM", "Montar campanhas para clientes inativos"],
        "kpis": ["Taxa de lead para venda", "Receita vinda da base (recompra, reativação)", "Abertura, clique e descadastro por régua"],
        "comp": "RD Station, HubSpot ou similar, segmentação, texto para e-mail e WhatsApp, LGPD.",
        "reporta": "Coordenador de growth",
    },
    {
        "nome": "Redator (copywriter)",
        "missao": "Escrever o que faz a pessoa parar, entender e agir: anúncios, páginas, e-mails e mensagens.",
        "resp": ["Escrever variações de anúncio por gancho, prova e oferta", "Escrever páginas de destino a partir do briefing", "Adaptar a mensagem por canal (Meta, Google, e-mail, WhatsApp)", "Manter o guia de voz da marca", "Revisar textos gerados por IA antes de publicar"],
        "kpis": ["CTR dos anúncios que escreveu", "Taxa de conversão das páginas que escreveu", "Prazo de entrega das peças"],
        "comp": "Escrita clara, pesquisa de público, fórmulas de copy, uso crítico de IA.",
        "reporta": "Coordenador de conteúdo",
    },
    {
        "nome": "Designer",
        "missao": "Produzir criativos e páginas que comunicam a oferta em segundos, dentro da identidade da marca.",
        "resp": ["Criar peças estáticas e vídeos curtos nos formatos de cada plataforma", "Produzir variações a partir do criativo vencedor", "Desenhar páginas de destino com o redator", "Manter a biblioteca de marca organizada", "Entregar arquivos nomeados pela convenção do time"],
        "kpis": ["CTR e taxa de retenção dos vídeos", "Peças entregues por semana", "Retrabalho por peça"],
        "comp": "Figma, Canva, edição de vídeo (CapCut ou Premiere), noção de hierarquia visual e de mídia paga.",
        "reporta": "Coordenador de conteúdo",
    },
    {
        "nome": "Social media",
        "missao": "Construir presença e audiência nas redes com constância e dar munição de conteúdo à mídia paga.",
        "resp": ["Planejar e publicar o calendário editorial", "Responder comentários e mensagens no prazo", "Identificar conteúdos orgânicos com potencial para virar anúncio", "Acompanhar seguidores, alcance e interações", "Apoiar ações com criadores e influenciadores"],
        "kpis": ["Seguidores e alcance orgânico", "Taxa de interação por publicação", "Tempo de resposta"],
        "comp": "Ferramentas de agendamento, linguagem de cada rede, criação rápida de conteúdo.",
        "reporta": "Coordenador de conteúdo",
    },
    {
        "nome": "Analista de dados de marketing",
        "missao": "Garantir que o time decide com números confiáveis: rastreamento certo, painéis úteis e leituras honestas.",
        "resp": ["Manter GA4, Tag Manager e as conversões das plataformas", "Montar e manter os dashboards do time", "Conciliar mídia, site, loja e CRM", "Apoiar testes com cálculo de amostra e significância", "Documentar definições de métrica (o que é lead, conversão, MQL)"],
        "kpis": ["Diferença entre plataformas e GA4 dentro do limite combinado", "Painéis usados na reunião semanal", "Tempo para responder uma pergunta de negócio"],
        "comp": "GA4, Tag Manager, SQL, Looker Studio ou Power BI, estatística básica.",
        "reporta": "Gerente de marketing",
    },
]


def cargos():
    d = _base("Descrição de cargos de marketing", "Modelo · 8 cargos com missão, responsabilidades, indicadores e competências")
    d.add_paragraph("Use como ponto de partida para vagas, avaliações e para deixar claro quem responde por cada meta. Ajuste os indicadores às metas do seu mês e junte cargos quando o time for pequeno (o Modelo de organograma mostra três tamanhos de time).")
    for c in CARGOS:
        d.add_heading(c["nome"], level=1)
        d.add_paragraph().add_run("Missão: ").bold = True
        d.paragraphs[-1].add_run(c["missao"])
        d.add_heading("Responsabilidades", level=2)
        _lista(d, c["resp"])
        d.add_heading("Indicadores", level=2)
        _lista(d, c["kpis"])
        p = d.add_paragraph()
        p.add_run("Competências: ").bold = True
        p.add_run(c["comp"])
        p = d.add_paragraph()
        p.add_run("Responde a: ").bold = True
        p.add_run(c["reporta"])
    d.save(SAIDA / "descricao-de-cargos-de-marketing.docx")


def relatorio_mensal():
    d = _base("Modelo de relatório mensal de marketing", "Modelo · 7 seções · para a reunião de resultados")
    d.add_paragraph("Preencha os campos entre colchetes. Um relatório bom cabe em duas páginas: número, leitura e decisão. O que não leva a uma decisão fica no dashboard.")
    d.add_heading("1. Resumo em três linhas", level=1)
    _lista(d, ["[Como fechamos contra a meta principal: valor, meta e variação]", "[O que mais ajudou e o que mais atrapalhou]", "[A decisão que precisamos tomar hoje]"])
    d.add_heading("2. Indicadores contra a meta", level=1)
    _tabela(d, ["Indicador", "Meta", "Realizado", "Mês anterior", "Leitura"], [["Investimento", "[R$]", "[R$]", "[R$]", "[no ritmo, acima, abaixo]"], ["Receita ou leads", "", "", "", ""], ["CPA ou CPL", "", "", "", ""], ["ROAS", "", "", "", ""], ["Taxa de conversão", "", "", "", ""]], [3.6, 2.4, 2.4, 2.6, 5])
    d.add_heading("3. Por canal", level=1)
    _tabela(d, ["Canal", "Investimento", "Resultado", "Custo por resultado", "Participação"], [["Meta Ads", "", "", "", ""], ["Google Ads", "", "", "", ""], ["Orgânico", "—", "", "—", ""]], [3.6, 3, 3, 3.4, 3])
    d.add_heading("4. O que mudou e por quê", level=1)
    d.add_paragraph("Separe o dado da interpretação. Hipótese é hipótese: escreva \"pode ter\", não \"foi\".")
    _lista(d, ["Dado: [o que o número mostra]", "Interpretação: [o que isso significa]", "Hipótese: [a causa provável, a confirmar]"])
    d.add_heading("5. Testes do mês", level=1)
    _tabela(d, ["Teste", "Hipótese", "Resultado", "Decisão"], [["", "", "", "[manter, descartar, repetir]"]], [3.5, 5, 3.5, 4])
    d.add_heading("6. Decisões e próximos passos", level=1)
    _tabela(d, ["Decisão", "Responsável", "Prazo", "Como vamos saber se deu certo"], [["", "", "", ""], ["", "", "", ""]], [5, 3, 2.5, 5.5])
    d.add_heading("7. Riscos e pedidos", level=1)
    _lista(d, ["[O que pode atrapalhar o próximo mês]", "[O que precisamos da diretoria: verba, pessoas, aprovação]"])
    d.save(SAIDA / "modelo-de-relatorio-mensal.docx")


def briefing():
    d = _base("Briefing de campanha", "Modelo · uma página · antes de pedir criativo, texto ou página")
    campos = [
        ("Nome da campanha", "[Plataforma | Objetivo | Público, como na convenção de UTM]"),
        ("Objetivo de negócio", "[Vender o produto X, gerar leads para a unidade Y]"),
        ("Meta", "[Resultado esperado, custo por resultado máximo e prazo]"),
        ("Verba", "[Total e diária, por plataforma]"),
        ("Público", "[Quem é, o que já sabe, o que impede a compra]"),
        ("Oferta", "[O que a pessoa ganha, condição, prazo, garantia]"),
        ("Mensagem principal", "[Uma frase. Se precisar de duas, a oferta não está clara]"),
        ("Provas", "[Depoimentos, números, selos, antes e depois quando permitido]"),
        ("Formatos", "[Feed, stories, reels, pesquisa, display, e-mail, WhatsApp]"),
        ("Página de destino", "[Endereço, ou o que a página precisa ter]"),
        ("Medição", "[Evento de conversão, UTMs, onde o resultado aparece]"),
        ("Restrições", "[Termos proibidos, regras do setor, prazos de aprovação]"),
        ("Referências", "[Anúncios e páginas que servem de exemplo, e por quê]"),
        ("Responsáveis e prazos", "[Quem aprova, quem produz, data de entrega e de subida]"),
    ]
    t = d.add_table(rows=0, cols=2)
    t.style = "Table Grid"
    for k, v in campos:
        cells = t.add_row().cells
        cells[0].text = k
        cells[0].paragraphs[0].runs[0].font.bold = True
        cells[0].paragraphs[0].runs[0].font.color.rgb = _cor(NAVY)
        _sombra(cells[0])
        cells[1].text = v
        cells[0].width = Cm(4.5)
        cells[1].width = Cm(12)
    d.add_paragraph()
    d.add_paragraph("Com o briefing preenchido, o Redator de anúncios e mensagens do Marketing OS escreve as primeiras variações de texto.")
    d.save(SAIDA / "briefing-de-campanha.docx")


FORMULAS = [
    ("Problema, agitação, solução", "Nomeie a dor, mostre o custo de continuar com ela e apresente a saída.", ["Cansado de pagar caro por cada venda? Todo mês a verba sobe e o resultado não acompanha. Veja onde a sua campanha perde dinheiro em 5 minutos."]),
    ("Antes e depois", "Mostre a situação atual, a desejada e a ponte entre as duas. Atenção: alguns setores (saúde, odontologia) restringem o antes e depois.", ["Antes: planilha, print e achismo toda segunda. Depois: os números da semana no seu WhatsApp às 7h."]),
    ("Prova primeiro", "Abra com um número ou um depoimento verificável.", ["[Número real de clientes] reduziram o custo por venda no primeiro mês. A sua empresa pode ser a próxima.", "\"[Resultado em número, nas palavras do cliente].\" [Nome do cliente, cidade]"]),
    ("Pergunta que filtra", "Uma pergunta que só o público certo responde sim.", ["Você investe mais de R$ 10 mil por mês em anúncios e não sabe qual campanha dá lucro?"]),
    ("Oferta com prazo", "Condição clara, com data de fim real.", ["Frete grátis em toda a coleção até domingo, 23h59."]),
    ("Objeção respondida", "Pegue o motivo mais comum para não comprar e responda no anúncio.", ["Medo de não servir? Troca grátis em até 30 dias, sem perguntas."]),
]

CANAIS = [
    ("Meta Ads (feed e stories)", ["Texto principal: até 125 caracteres aparecem sem cortar", "Título: até 40 caracteres", "Primeira linha faz o trabalho: gancho antes do nome da marca", "Um anúncio, uma ideia"]),
    ("Google Ads (pesquisa)", ["Títulos de até 30 caracteres; descrições de até 90", "Repita a palavra que a pessoa buscou no primeiro título", "Use os 15 títulos: variações de benefício, prova, oferta e marca", "Fixe só o que é obrigatório"]),
    ("E-mail", ["Assunto de até 45 caracteres, sem caixa alta", "Pré-cabeçalho completa o assunto, não repete", "Um botão só", "Descadastro visível (LGPD)"]),
    ("WhatsApp", ["Mensagem curta, com o nome da pessoa", "Uma pergunta ou um link, não os dois", "Horário comercial e com consentimento", "Modelos aprovados na Meta para disparo em massa"]),
]


def textos_anuncios():
    d = _base("Modelos de texto para anúncios", "Modelo · 6 fórmulas com exemplos e regras por canal")
    d.add_paragraph("Escreva pelo menos três variações por anúncio, mudando o gancho (a primeira frase), não só a imagem. Teste uma variável por vez.")
    d.add_heading("Fórmulas", level=1)
    for nome, como, exemplos in FORMULAS:
        d.add_heading(nome, level=2)
        d.add_paragraph(como)
        for e in exemplos:
            p = d.add_paragraph(style="List Bullet")
            p.add_run("Exemplo: ").bold = True
            p.add_run(e)
    d.add_heading("Regras por canal", level=1)
    for canal, regras in CANAIS:
        d.add_heading(canal, level=2)
        _lista(d, regras)
    d.add_heading("Antes de publicar", level=1)
    _lista(d, ["O texto promete o mesmo que a página entrega", "Nenhum termo proibido pelo setor ou pela plataforma", "UTM aplicada no link", "Revisado por uma pessoa, mesmo quando escrito com IA"])
    d.save(SAIDA / "modelos-de-texto-para-anuncios.docx")


def gerar():
    cargos()
    relatorio_mensal()
    briefing()
    textos_anuncios()
