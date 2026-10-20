"""XLSX da galeria de Processos: plano de mídia, matriz de campanhas, convenção de UTM, calendário comercial 2026,
calculadora de metas e as 150 ferramentas de marketing. Fórmulas de verdade onde há conta."""

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

from marca import CLOUD, NAVY, SAIDA, TINTA

TITULO = Font(name="Inter", size=15, bold=True, color=NAVY)
SUB = Font(name="Inter", size=9, color="64748B")
CAB = Font(name="Inter", size=10, bold=True, color="FFFFFF")
CORPO = Font(name="Inter", size=10, color=TINTA)
ENTRADA = PatternFill("solid", fgColor="EFF6FF")
FUNDO_CAB = PatternFill("solid", fgColor=NAVY)
LINHA = Border(bottom=Side(style="thin", color="E2E8F0"))


def _folha(wb, nome, titulo, subtitulo, cabecalho, larguras):
    ws = wb.create_sheet(nome) if wb.worksheets and wb.active.title != "Sheet" else wb.active
    ws.title = nome
    ws["A1"] = titulo
    ws["A1"].font = TITULO
    ws["A2"] = subtitulo
    ws["A2"].font = SUB
    ws["A3"] = "The Growth · Processos"
    ws["A3"].font = SUB
    for i, c in enumerate(cabecalho, start=1):
        cel = ws.cell(row=5, column=i, value=c)
        cel.font = CAB
        cel.fill = FUNDO_CAB
        cel.alignment = Alignment(vertical="center", wrap_text=True)
    for i, w in enumerate(larguras, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.row_dimensions[5].height = 30
    ws.freeze_panes = "A6"
    return ws


def _linhas(ws, linhas, inicio=6):
    for r, linha in enumerate(linhas, start=inicio):
        for c, v in enumerate(linha, start=1):
            cel = ws.cell(row=r, column=c, value=v)
            cel.font = CORPO
            cel.border = LINHA
            cel.alignment = Alignment(vertical="top", wrap_text=True)
    return inicio + len(linhas)


def plano_midia():
    wb = Workbook()
    ws = _folha(wb, "Plano do mês", "Plano de mídia mensal", "Preencha as células azuis. Resultado esperado, participação e totais são calculados.", ["Plataforma", "Campanha", "Objetivo", "Verba do mês (R$)", "Custo por resultado alvo (R$)", "Resultado esperado", "Participação da verba", "Verba por dia (R$)"], [14, 34, 16, 16, 18, 16, 14, 14])
    linhas = [
        ["Meta Ads", "Prospecção | Público frio", "Conversão", 12000, 55],
        ["Meta Ads", "Remarketing | Visitantes 30 dias", "Conversão", 4000, 35],
        ["Google Ads", "Pesquisa | Marca", "Conversão", 3000, 20],
        ["Google Ads", "Pesquisa | Genérico", "Conversão", 9000, 45],
        ["Google Ads", "Performance Max", "Conversão", 7000, 50],
        ["", "", "", None, None],
        ["", "", "", None, None],
    ]
    for r, (plat, camp, obj, verba, cpa) in enumerate(linhas, start=6):
        ws.cell(row=r, column=1, value=plat)
        ws.cell(row=r, column=2, value=camp)
        ws.cell(row=r, column=3, value=obj)
        ws.cell(row=r, column=4, value=verba)
        ws.cell(row=r, column=5, value=cpa)
        ws.cell(row=r, column=6, value=f'=IF(AND(D{r}>0,E{r}>0),ROUND(D{r}/E{r},0),"")')
        ws.cell(row=r, column=7, value=f'=IF(D{r}>0,D{r}/$D$14,"")')
        ws.cell(row=r, column=8, value=f'=IF(D{r}>0,D{r}/$B$17,"")')
        for c in range(1, 9):
            cel = ws.cell(row=r, column=c)
            cel.font = CORPO
            cel.border = LINHA
            if c in (1, 2, 3, 4, 5):
                cel.fill = ENTRADA
        ws.cell(row=r, column=4).number_format = '"R$" #,##0'
        ws.cell(row=r, column=5).number_format = '"R$" #,##0'
        ws.cell(row=r, column=7).number_format = "0%"
        ws.cell(row=r, column=8).number_format = '"R$" #,##0'
    ws["A14"] = "Total"
    ws["A14"].font = Font(name="Inter", bold=True, color=NAVY)
    ws["D14"] = "=SUM(D6:D12)"
    ws["D14"].number_format = '"R$" #,##0'
    ws["F14"] = "=SUM(F6:F12)"
    ws["E14"] = '=IF(F14>0,D14/F14,"")'
    ws["E14"].number_format = '"R$" #,##0'
    ws["A16"] = "Orçamento aprovado (R$)"
    ws["B16"] = 35000
    ws["B16"].fill = ENTRADA
    ws["B16"].number_format = '"R$" #,##0'
    ws["A17"] = "Dias no mês"
    ws["B17"] = 30
    ws["B17"].fill = ENTRADA
    ws["A18"] = "Diferença para o orçamento"
    ws["B18"] = "=B16-D14"
    ws["B18"].number_format = '"R$" #,##0;[Red]-"R$" #,##0'
    for a in ("A16", "A17", "A18"):
        ws[a].font = CORPO
    ws2 = wb.create_sheet("Acompanhamento")
    ws2["A1"] = "Acompanhamento semanal"
    ws2["A1"].font = TITULO
    cab = ["Semana", "Verba prevista (R$)", "Gasto real (R$)", "Resultado previsto", "Resultado real", "Custo por resultado real (R$)", "No ritmo?"]
    for i, c in enumerate(cab, start=1):
        cel = ws2.cell(row=3, column=i, value=c)
        cel.font = CAB
        cel.fill = FUNDO_CAB
        ws2.column_dimensions[get_column_letter(i)].width = 20
    for s in range(1, 6):
        r = 3 + s
        ws2.cell(row=r, column=1, value=f"Semana {s}")
        ws2.cell(row=r, column=2, value=f"='Plano do mês'!$D$14/5")
        ws2.cell(row=r, column=4, value=f"='Plano do mês'!$F$14/5")
        ws2.cell(row=r, column=6, value=f'=IF(AND(C{r}>0,E{r}>0),C{r}/E{r},"")')
        ws2.cell(row=r, column=7, value=f'=IF(C{r}="","",IF(C{r}>B{r}*1.1,"Acima do ritmo",IF(C{r}<B{r}*0.9,"Abaixo do ritmo","No ritmo")))')
        for c in (3, 5):
            ws2.cell(row=r, column=c).fill = ENTRADA
        for c in (2, 3, 6):
            ws2.cell(row=r, column=c).number_format = '"R$" #,##0'
        ws2.cell(row=r, column=4).number_format = "0"
    wb.save(SAIDA / "plano-de-midia-mensal.xlsx")


def matriz_campanhas():
    wb = Workbook()
    ws = _folha(wb, "Matriz", "Matriz de campanhas", "Uma linha por combinação de etapa do funil, público e oferta. Cada linha vira uma campanha ou um conjunto de anúncios.", ["Etapa do funil", "Público", "Oferta ou mensagem", "Plataforma", "Formato", "Objetivo da campanha", "Métrica principal", "Verba (%)", "Nome pela convenção"], [16, 26, 30, 13, 16, 18, 16, 10, 40])
    linhas = [
        ["Descoberta", "Interesses do segmento, 25–45", "Problema e categoria, sem preço", "Meta Ads", "Vídeo curto", "Alcance ou tráfego", "CPM e CTR", 0.2],
        ["Descoberta", "Semelhante 1% de compradores", "Produto mais vendido", "Meta Ads", "Carrossel", "Conversão", "CPA", 0.25],
        ["Consideração", "Pesquisa pela categoria", "Benefício + prova", "Google Ads", "Pesquisa", "Conversão", "CPA", 0.2],
        ["Consideração", "Visitantes 30 dias sem compra", "Depoimento e garantia", "Meta Ads", "Estático", "Conversão", "CPA", 0.1],
        ["Decisão", "Carrinho abandonado 7 dias", "Oferta com prazo", "Meta Ads", "Dinâmico", "Conversão", "ROAS", 0.1],
        ["Decisão", "Pesquisa pela marca", "Marca + condição", "Google Ads", "Pesquisa", "Conversão", "CPA", 0.1],
        ["Retenção", "Clientes 60–180 dias sem compra", "Novidade ou reposição", "E-mail e WhatsApp", "Mensagem", "Recompra", "Receita da base", 0.05],
    ]
    fim = _linhas(ws, linhas)
    for r in range(6, fim):
        ws.cell(row=r, column=8).number_format = "0%"
        ws.cell(row=r, column=9, value=f'=D{r}&" | "&F{r}&" | "&B{r}')
    ws.cell(row=fim + 1, column=7, value="Total")
    ws.cell(row=fim + 1, column=8, value=f"=SUM(H6:H{fim - 1})").number_format = "0%"
    wb.save(SAIDA / "matriz-de-campanhas.xlsx")


def convencao_utm():
    wb = Workbook()
    ws = _folha(wb, "Regras", "Convenção de UTM", "Todo link de anúncio, e-mail e WhatsApp leva as cinco UTMs, em minúsculas, sem acento e com hífen no lugar de espaço.", ["Parâmetro", "O que diz", "Valores permitidos", "Exemplo"], [16, 36, 44, 30])
    _linhas(ws, [
        ["utm_source", "De onde veio o clique", "meta, google, tiktok, email, whatsapp, instagram, parceiro-nome", "meta"],
        ["utm_medium", "Tipo de mídia", "cpc, paid-social, email, whatsapp, organic-social, referral", "paid-social"],
        ["utm_campaign", "Campanha, igual ao nome na plataforma", "objetivo-publico-oferta-aaaamm", "conversao-lookalike-primavera-202609"],
        ["utm_content", "O anúncio ou a peça", "formato-gancho-versao", "video-frete-gratis-v2"],
        ["utm_term", "Palavra-chave ou público", "palavra-chave (Google) ou nome do conjunto (Meta)", "vestido-midi-linho"],
    ])
    ws2 = wb.create_sheet("Gerador")
    ws2["A1"] = "Gerador de link com UTM"
    ws2["A1"].font = TITULO
    ws2["A2"] = "Preencha as colunas azuis; o link sai pronto na última coluna."
    ws2["A2"].font = SUB
    cab = ["Endereço da página", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "Link final"]
    larg = [38, 14, 14, 34, 24, 20, 80]
    for i, c in enumerate(cab, start=1):
        cel = ws2.cell(row=4, column=i, value=c)
        cel.font = CAB
        cel.fill = FUNDO_CAB
        ws2.column_dimensions[get_column_letter(i)].width = larg[i - 1]
    exemplo = ["https://www.suamarca.com.br/colecao-primavera", "meta", "paid-social", "conversao-lookalike-primavera-202609", "video-frete-gratis-v2", ""]
    fonte = DataValidation(type="list", formula1='"meta,google,tiktok,email,whatsapp,instagram"', allow_blank=True)
    meio = DataValidation(type="list", formula1='"cpc,paid-social,email,whatsapp,organic-social,referral"', allow_blank=True)
    ws2.add_data_validation(fonte)
    ws2.add_data_validation(meio)
    for r in range(5, 25):
        for c in range(1, 7):
            ws2.cell(row=r, column=c).fill = ENTRADA
            if r == 5:
                ws2.cell(row=r, column=c, value=exemplo[c - 1])
        fonte.add(f"B{r}")
        meio.add(f"C{r}")
        ws2.cell(row=r, column=7, value=(
            f'=IF(A{r}="","",LOWER(A{r}&IF(ISNUMBER(SEARCH("?",A{r})),"&","?")&"utm_source="&B{r}&"&utm_medium="&C{r}&"&utm_campaign="&D{r}'
            f'&IF(E{r}="","","&utm_content="&E{r})&IF(F{r}="","","&utm_term="&F{r})))'
        ))
    wb.save(SAIDA / "convencao-de-utm.xlsx")


DATAS = [
    ("02/01/2026", "Liquidação de verão e volta às aulas", "Varejo, papelaria, moda", "15/12/2025"),
    ("16/02/2026", "Carnaval (16 e 17 de fevereiro)", "Moda, beleza, turismo", "12/01/2026"),
    ("08/03/2026", "Dia Internacional da Mulher", "Moda, beleza, serviços", "08/02/2026"),
    ("15/03/2026", "Dia do Consumidor", "Todos (semana de ofertas)", "15/02/2026"),
    ("05/04/2026", "Páscoa", "Alimentos, presentes", "01/03/2026"),
    ("10/05/2026", "Dia das Mães", "Moda, beleza, presentes, saúde", "01/04/2026"),
    ("12/06/2026", "Dia dos Namorados", "Moda, presentes, experiências", "10/05/2026"),
    ("11/06/2026", "Copa do Mundo (11/06 a 19/07)", "Esporte, bebidas, TV, bares", "01/05/2026"),
    ("24/06/2026", "Festas juninas", "Alimentos, moda, decoração", "20/05/2026"),
    ("26/07/2026", "Dia dos Avós", "Presentes, serviços", "26/06/2026"),
    ("09/08/2026", "Dia dos Pais", "Moda masculina, eletrônicos, presentes", "05/07/2026"),
    ("07/09/2026", "Semana do Brasil (1 a 13 de setembro)", "Todos (ofertas nacionais)", "01/08/2026"),
    ("15/09/2026", "Dia do Cliente", "Todos (ação para a base)", "15/08/2026"),
    ("12/10/2026", "Dia das Crianças", "Brinquedos, moda infantil, eletrônicos", "07/09/2026"),
    ("31/10/2026", "Halloween", "Fantasias, doces, decoração", "01/10/2026"),
    ("27/11/2026", "Black Friday", "Todos (a data mais forte do ano)", "01/09/2026"),
    ("30/11/2026", "Cyber Monday", "E-commerce, eletrônicos", "01/10/2026"),
    ("25/12/2026", "Natal", "Todos", "01/10/2026"),
    ("31/12/2026", "Réveillon", "Moda, bebidas, turismo", "15/11/2026"),
]


def calendario():
    wb = Workbook()
    ws = _folha(wb, "Calendário 2026", "Calendário comercial 2026", "Datas do varejo brasileiro, para quem vende e quem capta. Comece a preparar na data da última coluna: criativos, verba e estoque.", ["Data", "Ocasião", "Segmentos que mais vendem", "Começar a preparar em", "Vai participar?", "Verba prevista (R$)", "Observações"], [12, 38, 36, 20, 14, 18, 30])
    fim = _linhas(ws, [list(d) + ["", None, ""] for d in DATAS])
    dv = DataValidation(type="list", formula1='"Sim,Não,Talvez"', allow_blank=True)
    ws.add_data_validation(dv)
    for r in range(6, fim):
        dv.add(f"E{r}")
        ws.cell(row=r, column=5).fill = ENTRADA
        ws.cell(row=r, column=6).fill = ENTRADA
        ws.cell(row=r, column=6).number_format = '"R$" #,##0'
    wb.save(SAIDA / "calendario-comercial-2026.xlsx")


def calculadora():
    wb = Workbook()
    ws = wb.active
    ws.title = "Calculadora"
    ws["A1"] = "Calculadora de metas"
    ws["A1"].font = TITULO
    ws["A2"] = "Da meta de receita (ou de leads) ao investimento, ao CPA máximo e ao ROAS mínimo. Preencha as células azuis."
    ws["A2"].font = SUB
    ws.column_dimensions["A"].width = 42
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 60
    entradas = [
        ("Meta de receita do mês (R$)", 200000, '"R$" #,##0', "O que o mês precisa vender"),
        ("Ticket médio (R$)", 145, '"R$" #,##0', "Receita dividida por pedidos, no mês anterior"),
        ("Parte das vendas que vem da mídia paga", 0.68, "0%", "O resto vem de orgânico, direto e base"),
        ("Taxa de conversão do site", 0.021, "0.0%", "Pedidos divididos por sessões"),
        ("Margem de contribuição", 0.35, "0%", "O que sobra de cada venda antes do marketing"),
        ("Parte da margem que pode ir para mídia", 0.5, "0%", "Quanto da margem você aceita trocar por crescimento"),
    ]
    for i, (rot, val, fmt_, nota) in enumerate(entradas, start=4):
        ws.cell(row=i, column=1, value=rot).font = CORPO
        c = ws.cell(row=i, column=2, value=val)
        c.fill = ENTRADA
        c.number_format = fmt_
        ws.cell(row=i, column=3, value=nota).font = SUB
    saidas = [
        ("Pedidos necessários", "=B4/B5", "#,##0"),
        ("Pedidos que a mídia precisa trazer", "=B11*B6", "#,##0"),
        ("Sessões necessárias", "=B11/B7", "#,##0"),
        ("CPA máximo (R$)", "=B5*B8*B9", '"R$" #,##0.00'),
        ("Investimento máximo em mídia (R$)", "=B12*B14", '"R$" #,##0'),
        ("ROAS mínimo", "=1/(B8*B9)", '0.0"x"'),
    ]
    ws.cell(row=10, column=1, value="Resultado").font = Font(name="Inter", bold=True, color=NAVY)
    for i, (rot, form, fmt_) in enumerate(saidas, start=11):
        ws.cell(row=i, column=1, value=rot).font = CORPO
        c = ws.cell(row=i, column=2, value=form)
        c.number_format = fmt_
        c.font = Font(name="Inter", bold=True, color=NAVY)
        c.fill = PatternFill("solid", fgColor=CLOUD)
    ws["A18"] = "Quem capta leads: troque ticket por valor médio de um cliente fechado e a taxa de conversão pela taxa de lead para venda."
    ws["A18"].font = SUB
    wb.save(SAIDA / "calculadora-de-metas.xlsx")


FERRAMENTAS = {
    "Analytics e dados": [
        ("Google Analytics 4", "Medir sessões, eventos e conversões do site e do app", "Gratuito"),
        ("Google Tag Manager", "Instalar e gerenciar tags e eventos sem mexer no código", "Gratuito"),
        ("Looker Studio", "Montar dashboards a partir de GA4, planilhas e plataformas de anúncio", "Gratuito"),
        ("Microsoft Clarity", "Mapas de calor e gravações de sessão", "Gratuito"),
        ("Hotjar", "Mapas de calor, gravações e pesquisas no site", "Freemium"),
        ("Mixpanel", "Análise de produto e funis por evento", "Freemium"),
        ("Amplitude", "Análise de comportamento e retenção", "Freemium"),
        ("Metabase", "Perguntas e painéis sobre o banco de dados, sem SQL", "Freemium"),
        ("Power BI", "Painéis e relatórios de negócio", "Freemium"),
        ("Supermetrics", "Levar dados de anúncios para planilhas e BI", "Pago"),
    ],
    "Mídia paga": [
        ("Meta Ads", "Anúncios no Facebook, Instagram, Messenger e WhatsApp", "Por mídia"),
        ("Google Ads", "Pesquisa, Performance Max, YouTube e display", "Por mídia"),
        ("TikTok Ads", "Anúncios em vídeo curto no TikTok", "Por mídia"),
        ("LinkedIn Ads", "Anúncios para público profissional e B2B", "Por mídia"),
        ("Pinterest Ads", "Anúncios para descoberta de produto e inspiração", "Por mídia"),
        ("Microsoft Advertising", "Anúncios na busca do Bing", "Por mídia"),
        ("Amazon Ads", "Anúncios de produto dentro da Amazon", "Por mídia"),
        ("Mercado Ads", "Anúncios de produto dentro do Mercado Livre", "Por mídia"),
        ("Kwai Ads", "Anúncios em vídeo curto no Kwai", "Por mídia"),
        ("Taboola", "Anúncios nativos em portais de notícia", "Por mídia"),
    ],
    "SEO": [
        ("Google Search Console", "Ver como o site aparece na busca e corrigir erros", "Gratuito"),
        ("Semrush", "Palavras-chave, concorrentes e auditoria de site", "Pago"),
        ("Ahrefs", "Links, palavras-chave e conteúdo dos concorrentes", "Pago"),
        ("Moz Pro", "Autoridade de domínio e acompanhamento de posições", "Pago"),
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
        ("Salesforce", "CRM para operações comerciais grandes", "Pago"),
        ("Zoho CRM", "CRM com automação e relatórios", "Freemium"),
        ("Agendor", "CRM brasileiro para pequenas e médias empresas", "Freemium"),
        ("Ploomes", "CRM brasileiro para vendas B2B", "Pago"),
        ("Moskit", "CRM com integração a WhatsApp e telefone", "Pago"),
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
        ("Freshdesk", "Chamados e base de conhecimento", "Freemium"),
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
        ("Adobe Commerce (Magento)", "E-commerce personalizável para operações grandes", "Pago"),
        ("Yampi", "Checkout e loja com foco em conversão", "Pago"),
        ("Bagy", "Loja virtual para pequenos negócios", "Pago"),
        ("Wake Commerce", "Plataforma de e-commerce, brasileira", "Pago"),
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
        ("Etus", "Agendamento e relatórios de redes, brasileiro", "Pago"),
        ("Buffer", "Agendamento de publicações", "Freemium"),
        ("Hootsuite", "Gestão de várias redes e escuta social", "Pago"),
        ("Later", "Planejamento visual para Instagram e TikTok", "Freemium"),
        ("Metricool", "Agendamento, métricas e concorrentes", "Freemium"),
        ("Sprout Social", "Gestão de redes para times", "Pago"),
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
        ("Instapage", "Páginas de destino para campanhas pagas", "Pago"),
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
        ("VWO", "Testes A/B e personalização", "Pago"),
        ("Optimizely", "Experimentação para sites e produtos", "Pago"),
        ("AB Tasty", "Testes A/B e personalização", "Pago"),
        ("Convert", "Testes A/B com foco em privacidade", "Pago"),
        ("PostHog", "Análise de produto, gravações e testes", "Freemium"),
    ],
    "Gestão do time": [
        ("Trello", "Quadros de tarefas", "Freemium"),
        ("Asana", "Projetos e tarefas do time", "Freemium"),
        ("ClickUp", "Tarefas, documentos e metas", "Freemium"),
        ("Notion", "Documentos, wiki e bases de dados", "Freemium"),
        ("Monday.com", "Gestão de projetos e fluxos", "Pago"),
        ("Jira", "Gestão de tarefas para times técnicos", "Freemium"),
        ("Miro", "Quadro branco para planejar e mapear jornadas", "Freemium"),
        ("Slack", "Mensagens do time", "Freemium"),
    ],
    "Relatórios para clientes": [
        ("Reportei", "Relatórios de redes e anúncios", "Pago"),
        ("DashGoo", "Dashboards de marketing, brasileiro", "Pago"),
        ("Databox", "Painéis com métricas de várias fontes", "Freemium"),
        ("AgencyAnalytics", "Relatórios para agências", "Pago"),
        ("Whatagraph", "Relatórios visuais de marketing", "Pago"),
    ],
    "Influência e afiliados": [
        ("Squid", "Campanhas com influenciadores", "Pago"),
        ("Airfluencers", "Busca e gestão de influenciadores", "Pago"),
        ("Hotmart", "Venda de infoprodutos e programa de afiliados", "Por transação"),
        ("Afilio", "Rede de afiliados, brasileira", "Por resultado"),
        ("Awin", "Rede global de afiliados", "Por resultado"),
    ],
    "Concorrência e mercado": [
        ("Biblioteca de Anúncios da Meta", "Ver os anúncios ativos de qualquer página", "Gratuito"),
        ("Centro de Transparência do Google Ads", "Ver os anúncios de um anunciante no Google", "Gratuito"),
        ("Similarweb", "Tráfego estimado e canais dos concorrentes", "Freemium"),
        ("Google Trends", "Interesse de busca ao longo do tempo", "Gratuito"),
        ("SpyFu", "Palavras-chave e anúncios dos concorrentes no Google", "Pago"),
    ],
}


def ferramentas():
    total = sum(len(v) for v in FERRAMENTAS.values())
    assert total == 150, total
    wb = Workbook()
    ws = _folha(wb, "Ferramentas", "150 ferramentas de marketing", f"{total} ferramentas em {len(FERRAMENTAS)} categorias, com o uso e o modelo de preço. Filtre pela categoria na linha de cabeçalho.", ["#", "Ferramenta", "Categoria", "Para que serve", "Modelo de preço", "Usamos?"], [5, 32, 28, 60, 16, 12])
    linhas, n = [], 0
    for cat, itens in FERRAMENTAS.items():
        for nome, uso, preco in itens:
            n += 1
            linhas.append([n, nome, cat, uso, preco, ""])
    fim = _linhas(ws, linhas)
    ws.auto_filter.ref = f"A5:F{fim - 1}"
    dv = DataValidation(type="list", formula1='"Sim,Não,Testar"', allow_blank=True)
    ws.add_data_validation(dv)
    for r in range(6, fim):
        dv.add(f"F{r}")
        ws.cell(row=r, column=6).fill = ENTRADA
    ws2 = wb.create_sheet("Preços")
    ws2["A1"] = "Modelos de preço"
    ws2["A1"].font = TITULO
    for i, (k, v) in enumerate([("Gratuito", "Sem custo para o uso comum"), ("Freemium", "Tem plano gratuito com limites; os pagos liberam mais"), ("Pago", "Assinatura, com ou sem período de teste"), ("Por mídia", "Você paga o que investe em anúncio"), ("Por uso", "Cobrança pelo volume de mensagens ou chamadas"), ("Por transação", "Taxa sobre cada venda ou cobrança"), ("Por resultado", "Comissão por venda ou lead gerado")], start=3):
        ws2.cell(row=i, column=1, value=k).font = Font(name="Inter", bold=True, color=NAVY)
        ws2.cell(row=i, column=2, value=v).font = CORPO
    ws2.column_dimensions["A"].width = 16
    ws2.column_dimensions["B"].width = 60
    ws2["A11"] = "Preços e planos mudam com frequência: confira no site de cada ferramenta antes de contratar. Lista revisada em setembro de 2026."
    ws2["A11"].font = SUB
    wb.save(SAIDA / "150-ferramentas-de-marketing.xlsx")


def tarefas():
    return [
        ("a1", "plano-de-midia-mensal.xlsx", plano_midia),
        ("a2", "matriz-de-campanhas.xlsx", matriz_campanhas),
        ("a5", "convencao-de-utm.xlsx", convencao_utm),
        ("calculadora", "calculadora-de-metas.xlsx", calculadora),
        ("ferramentas", "150-ferramentas-de-marketing.xlsx", ferramentas),
    ]
