"""Modelo de organograma: o time de marketing de cada momento da empresa, com cada cargo apontando para o documento dele."""

from reportlab.lib.units import mm
from reportlab.platypus import Flowable

from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos
from marca import AZUL, BRANCO, NEVOA_100, NEVOA_200, NEVOA_400, NEVOA_500, NEVOA_600, OCEANO, OCEANO_700
from pop_pdf import C, UTIL, _quebrar


class Organograma(Flowable):
    """Caixas por nível, ligadas por linhas. Nó: (nível, rótulo, detalhe, pai, tipo).

    tipo: "topo" (no oceano) · "area" (agrupamento, névoa) · "pessoa" (branca, com o número do documento do cargo) ·
    "parceiro" (tracejada: trabalho feito fora do time).
    """

    def __init__(self, nos, altura, caixa_w=34 * mm):
        super().__init__()
        self.nos, self.width, self.height, self.caixa_w = nos, UTIL, altura, caixa_w

    def draw(self):
        c = self.canv
        caixa_h = 14 * mm
        niveis = {}
        for i, n in enumerate(self.nos):
            niveis.setdefault(n[0], []).append(i)
        total = max(niveis) + 1
        passo_y = (self.height - caixa_h) / max(total - 1, 1)
        pos = {}
        for nivel, idx in niveis.items():
            passo_x = self.width / len(idx)
            for k, i in enumerate(idx):
                pos[i] = (passo_x * k + passo_x / 2, self.height - caixa_h / 2 - nivel * passo_y)
        c.setStrokeColor(C(NEVOA_400))
        c.setLineWidth(0.8)
        for i, n in enumerate(self.nos):
            if n[3] is not None:
                (x1, y1), (x2, y2) = pos[n[3]], pos[i]
                meio = (y1 - caixa_h / 2 + y2 + caixa_h / 2) / 2
                c.line(x1, y1 - caixa_h / 2, x1, meio)
                c.line(x1, meio, x2, meio)
                c.line(x2, meio, x2, y2 + caixa_h / 2)
        for i, (nivel, rot, det, pai, tipo) in enumerate(self.nos):
            x, y = pos[i]
            w = self.caixa_w
            fundo = {"topo": OCEANO, "area": NEVOA_100}.get(tipo, BRANCO)
            borda = {"topo": OCEANO, "area": NEVOA_200, "parceiro": NEVOA_400}.get(tipo, AZUL)
            c.setFillColor(C(fundo))
            c.setStrokeColor(C(borda))
            c.setLineWidth(0.9 if tipo == "pessoa" else 0.7)
            if tipo == "parceiro":
                c.setDash(2.5, 2)
            c.roundRect(x - w / 2, y - caixa_h / 2, w, caixa_h, 2.6 * mm, fill=1, stroke=1)
            c.setDash()
            fs = 7.6 if len(rot) <= 24 else 6.9
            linhas = _quebrar(rot, "Geist-SemiBold", fs, w - 4 * mm)
            c.setFillColor(C(BRANCO if tipo == "topo" else OCEANO))
            c.setFont("Geist-SemiBold", fs)
            topo_txt = y + (1.6 * mm if len(linhas) == 1 else 3.3 * mm)
            for k, ln in enumerate(linhas[:2]):
                c.drawCentredString(x, topo_txt - k * 3.1 * mm, ln)
            c.setFont("Geist", 6.4)
            c.setFillColor(C("C9D5E6" if tipo == "topo" else NEVOA_600))
            c.drawCentredString(x, y - (3.4 * mm if len(linhas) == 1 else 4.6 * mm), det)


def _org(nos, altura_mm, caixa_mm=34):
    return {"tipo": "flowable", "obj": Organograma(nos, altura_mm * mm, caixa_mm * mm)}


ENXUTO = [
    (0, "Gerente de marketing", "meta · verba · prioridade", None, "topo"),
    (1, "Analista de mídia paga", "Meta Ads · Google Ads", 0, "pessoa"),
    (1, "Social media", "redes · texto · e-mail", 0, "pessoa"),
    (1, "Parceiros", "design · site · vídeo", 0, "parceiro"),
]

CRESCIMENTO = [
    (0, "Gerente de marketing", "meta · verba · prioridade", None, "topo"),
    (1, "Coordenação de growth", "aquisição · conversão · base", 0, "area"),
    (1, "Coordenação de conteúdo", "marca · criativo · orgânico", 0, "area"),
    (2, "Analista de mídia paga", "aquisição", 1, "pessoa"),
    (2, "Analista de CRM", "e-mail · WhatsApp", 1, "pessoa"),
    (2, "Designer", "criativo · página", 2, "pessoa"),
    (2, "Redator", "anúncio · página", 2, "pessoa"),
    (2, "Social media", "redes · comunidade", 2, "pessoa"),
]

ESTRUTURADO = [
    (0, "Diretor de marketing", "receita · margem · marca", None, "topo"),
    (1, "Aquisição", "mídia · SEO · site", 0, "area"),
    (1, "Retenção e CRM", "base · recompra", 0, "area"),
    (1, "Marca e conteúdo", "criativo · redes", 0, "area"),
    (1, "Dados", "rastreio · painéis", 0, "area"),
    (2, "Mídia paga (3)", "Meta · Google · TikTok", 1, "pessoa"),
    (2, "Growth e SEO", "site · conversão", 1, "pessoa"),
    (2, "CRM (2)", "automação · WhatsApp", 2, "pessoa"),
    (2, "Criação (4)", "design · vídeo · texto", 3, "pessoa"),
    (2, "Analista de dados", "GA4 · painéis", 4, "pessoa"),
]


def _cargo(titulo, texto, doc, rotulo=None):
    return {"titulo": titulo, "texto": texto, "itens": [f"Documento do cargo: **{doc}**"], **({"rotulo": rotulo} if rotulo else {})}


DOC = {
    "id": "organograma",
    "arquivo": "modelo-de-organograma.pdf",
    "tipo": "Modelo",
    "area": "Time",
    "titulo": "Modelo de organograma",
    "pergunta": "Qual time de marketing montar no momento em que a sua empresa está, e quem contratar primeiro?",
    "meta": [("Tempo", "Uma conversa de uma hora com a diretoria"), ("Para quem", "Dono, diretoria e quem lidera marketing"), ("No fim você tem", "O time de hoje, o próximo cargo e o dono de cada meta")],
    "resumo": "O time certo não é o maior que cabe no orçamento. É o menor time em que cada meta tem um dono e nenhuma tarefa importante fica no \"alguém vê isso depois\".",
    "porque": [
        "Quase toda empresa monta o marketing por acidente. Contrata um social media porque a concorrente tem, depois um analista de mídia porque a agência saiu, depois um designer porque os criativos atrasam. Um ano depois são cinco pessoas, ninguém responde pela venda e a diretoria pergunta o que o marketing faz.",
        "Este modelo inverte a ordem. Primeiro você descobre em que momento a empresa está. Depois olha o time que funciona nesse momento, cargo por cargo, e compara com o que você tem. A diferença diz quem contratar, o que terceirizar e o que pode esperar. Cada cargo tem um documento próprio em Conhecimento, com o que faz, como medir, como entrevistar e o anúncio de vaga pronto.",
    ],
    "momento": {
        "titulo": "Em que momento a sua empresa está",
        "texto": "O momento é dado pelo tamanho do investimento e pela quantidade de frentes, não pelo faturamento. Uma empresa que fatura muito com uma loja só e pouca mídia ainda está no momento 1 de marketing.",
        "estagios": momentos(
            {
                "comecando": "Time enxuto, 3 pessoas: alguém que decide e dois que executam. Design, site e vídeo com parceiros.",
                "crescendo": "Time em crescimento, 6 pessoas: growth e conteúdo ganham coordenação, CRM ganha dono.",
                "estruturado": "Time estruturado, 12 pessoas: aquisição, retenção, marca e dados viram áreas com meta própria.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "Hora de ir do momento 1 para o 2: a verba passou de R$ 10 mil por mês e o gerente gasta mais tempo operando anúncio do que decidindo.",
            "Hora de ir do 2 para o 3: há mais de uma marca, loja ou unidade, e cada uma pede meta e verba separadas.",
            "Em qualquer momento: uma meta importante não tem dono, ou tem dois.",
            "Em qualquer momento: a mesma tarefa atrasa todo mês porque depende de alguém de fora.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "Momento 1 · Começando",
            "titulo": "Time enxuto: 3 pessoas",
            "intro": "Se você investe até R$ 10 mil por mês e uma ou duas pessoas fazem tudo, este é o seu time. Uma pessoa decide (meta, verba, prioridade) e duas executam. O que pede especialista e não é diário, como design de página, site e vídeo, fica com parceiros pagos por entrega.",
            "min_mm": 120,
            "blocos": [
                _org(ENXUTO, 42),
                {"tipo": "cartoes", "por_linha": 3, "itens": [
                    _cargo("Gerente de marketing", "Transforma a meta de venda em metas de marketing e responde pelo mês. No começo, ainda opera um pouco.", "Gerente de marketing", "Decide"),
                    _cargo("Analista de mídia paga", "Faz a Meta Ads e o Google Ads trazerem venda dentro do custo combinado. É a primeira contratação técnica.", "Analista de mídia paga", "Executa"),
                    _cargo("Social media", "Cuida das redes, escreve e alimenta a mídia com conteúdo que já provou engajamento.", "Social media", "Executa"),
                ]},
                {"tipo": "nota", "titulo": "Você tem alguém assim?", "texto": "Se hoje o dono faz o papel de gerente, tudo bem: o cargo existe, só está acumulado. O risco é quando ninguém faz o papel e a verba é decidida pela agência ou pelo humor da semana."},
            ],
        },
        {
            "eyebrow": "Momento 2 · Crescendo",
            "titulo": "Time em crescimento: 6 pessoas",
            "intro": "Com R$ 10 mil a R$ 80 mil por mês, loja ou CRM e campanhas sempre no ar, um time de três não dá conta de criar, medir e cuidar da base ao mesmo tempo. Aqui nascem duas coordenações: growth (trazer e converter) e conteúdo (marca e criativo). A coordenação pode ser o analista sênior de cada lado, sem cargo novo.",
            "min_mm": 130,
            "blocos": [
                _org(CRESCIMENTO, 62, 32),
                {"tipo": "cartoes", "por_linha": 2, "itens": [
                    _cargo("Analista de CRM", "Faz a base de contatos vender de novo: réguas de e-mail e WhatsApp, recompra e reativação. Costuma ser a contratação que mais paga a si mesma.", "Analista de CRM", "Novo"),
                    _cargo("Designer de marketing", "Produz os criativos e as páginas no ritmo que a mídia pede. Sai do parceiro quando a troca de criativo vira semanal.", "Designer de marketing", "Novo"),
                    _cargo("Redator (copywriter)", "Escreve anúncios, páginas e mensagens. Tira do social media o texto da mídia paga, que pede outro ritmo.", "Redator (copywriter)", "Novo"),
                    _cargo("Analista de growth (CRO)", "Quando a conversão do site vira o gargalo, é o próximo a entrar, muitas vezes no lugar de um segundo analista de mídia.", "Analista de growth (CRO)", "Próximo"),
                ]},
            ],
        },
        {
            "eyebrow": "Momento 3 · Estruturado",
            "titulo": "Time estruturado: 12 pessoas",
            "intro": "Com várias marcas, lojas ou unidades e mais de R$ 80 mil por mês, cada frente precisa de meta e dono. O marketing vira quatro áreas: aquisição, retenção e CRM, marca e conteúdo, e dados. O diretor cuida de receita, margem e marca; cada área responde por um pedaço do funil.",
            "min_mm": 130,
            "blocos": [
                _org(ESTRUTURADO, 62, 31),
                {"tipo": "tabela", "cabecalho": ["Área", "Responde por", "Cargos", "Documento"], "larguras": [1.4, 2.2, 2.2, 2.2], "linhas": [
                    ["Aquisição", "Venda nova dentro do CPA máximo", "3 mídia paga · 1 growth e SEO", "Analista de mídia paga · Analista de growth (CRO)"],
                    ["Retenção e CRM", "Receita da base e recompra", "2 CRM", "Analista de CRM"],
                    ["Marca e conteúdo", "Criativo, redes e voz da marca", "Designer · vídeo · redator · social media", "Designer de marketing · Redator · Social media"],
                    ["Dados", "Número confiável e painéis", "1 analista de dados", "Analista de dados de marketing"],
                ]},
                {"tipo": "nota", "titulo": "O cargo que costuma faltar", "texto": "No momento 3, quase todo time tem mídia e criação de sobra e ninguém cuidando do dado. Sem o analista de dados, cada área mede de um jeito e a reunião de resultados vira discussão sobre qual número está certo.", "tom": "atencao"},
            ],
        },
    ],
    "passos_titulo": "Como desenhar o seu",
    "passos_intro": "Faça numa folha ou num quadro, com a diretoria. O objetivo não é o desenho bonito: é sair sabendo quem responde por cada meta e qual é a próxima contratação.",
    "fluxo": ["Achar o momento", "Desenhar o time de hoje", "Dar dono às metas", "Achar a lacuna", "Decidir o próximo cargo"],
    "passos": [
        {"titulo": "Achar o momento da empresa", "oque": "Use o investimento mensal em mídia e o número de frentes (marcas, lojas, unidades) para dizer se a empresa está no momento 1, 2 ou 3.", "como": ["Some o investimento médio dos últimos três meses em todas as plataformas.", "Conte as frentes que têm meta própria.", "Escolha o momento; na dúvida entre dois, fique com o menor."], "pronto": "a diretoria concorda com o momento em que a empresa está."},
        {"titulo": "Desenhar o time de hoje", "oque": "Coloque cada pessoa (e cada parceiro) no desenho do momento, com o nome no quadro do cargo que ela faz de verdade, não do cargo que está no contrato.", "como": ["Uma pessoa pode ocupar dois quadros; escreva o nome nos dois.", "Parceiros e agências entram em quadro tracejado.", "Quadro sem nome fica em branco: é aí que mora o problema."], "pronto": "todo mundo que trabalha no marketing aparece em pelo menos um quadro."},
        {"titulo": "Dar dono a cada meta", "oque": "Liste as metas do mês (venda, custo por venda, leads, receita da base) e escreva um nome ao lado de cada uma. Um nome, não dois.", "como": ["Meta com dois donos não tem dono: escolha quem decide.", "Quem é dono precisa controlar o que move a meta (quem não controla a oferta não responde por conversão)."], "pronto": "toda meta tem exatamente um nome.", "plataforma": "Inteligência › Metas guarda as metas do mês e o Início mostra o ritmo de cada uma para o time inteiro."},
        {"titulo": "Achar a lacuna", "oque": "Compare o seu desenho com o time do seu momento. A lacuna é o quadro vazio que trava uma meta, ou a pessoa que está em três quadros e não dá conta de nenhum.", "como": ["Pergunte: qual tarefa atrasa todo mês?", "Pergunte: qual meta ninguém consegue explicar quando falha?", "Leia o documento do cargo que parece faltar e veja se os sinais batem."], "pronto": "você tem uma lacuna principal, escrita em uma frase."},
        {"titulo": "Decidir o próximo cargo", "oque": "Para a lacuna, escolha entre contratar, terceirizar ou cobrir com ferramenta. Contrate quando a tarefa é semanal e ligada a meta; terceirize quando é por projeto.", "como": ["Use o documento do cargo para escrever a vaga, a entrevista e o teste.", "Defina o que a pessoa entrega em 90 dias antes de abrir a vaga.", "Revise o desenho a cada seis meses ou quando o momento mudar."], "pronto": "a decisão está tomada, com prazo, e a vaga (ou o parceiro) tem o resultado esperado escrito.", "dica": "Antes de contratar o segundo de uma função, veja se o primeiro está sobrecarregado de tarefa que um agente faz. Muitas vezes a lacuna é de tempo, não de gente."},
    ],
    "exemplo": {
        "titulo": "A Loja Brisa saindo do momento 1",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "A Brisa tinha quatro pessoas: a sócia como gerente, um analista de mídia, uma social media e uma designer freelancer. A verba tinha passado de R$ 25 mil por mês e a base de clientes, de 18 mil contatos, não recebia nada além da newsletter mensal.",
            "No desenho, a meta \"receita da base\" não tinha dono e a social media aparecia em três quadros (redes, texto dos anúncios e e-mail). A lacuna principal ficou clara: ninguém cuidava da recompra. A decisão foi contratar um analista de CRM antes de um segundo analista de mídia.",
        ],
        "tabelas": [{
            "titulo": "Metas e donos, antes e depois",
            "cabecalho": ["Meta do mês", "Dono antes", "Dono depois"],
            "linhas": [
                ["Venda pela mídia: R$ 100 mil", "Analista de mídia", "Analista de mídia"],
                ["ROAS mínimo: 4,0", "Analista de mídia e sócia", "Analista de mídia"],
                ["Receita da base: R$ 20 mil", "Ninguém", "Analista de CRM"],
                ["Criativos novos: 12 por mês", "Designer freelancer", "Designer freelancer"],
                ["Seguidores e alcance", "Social media", "Social media"],
            ],
            "larguras": [2.4, 2, 2],
        }],
        "numeros": [("4 para 5", "pessoas no time"), ("R$ 20 mil", "nova meta com dono: receita da base"), ("90 dias", "para a primeira régua de recompra no ar")],
        "desfecho": "Em três meses, a régua de recompra e a de carrinho abandonado passaram a trazer R$ 17 mil por mês. A social media saiu do e-mail e voltou a ter tempo para as redes. O próximo quadro a preencher, no momento 2, é a coordenação de conteúdo.",
    },
    "checklist": [
        {"titulo": "Desenho", "itens": ["Momento da empresa definido com a diretoria", "Todo mundo do marketing num quadro", "Parceiros em quadro tracejado"]},
        {"titulo": "Metas", "itens": ["Toda meta com um dono só", "Dono controla o que move a meta", "Metas cadastradas onde o time acompanha"]},
        {"titulo": "Lacuna e decisão", "itens": ["Lacuna principal escrita numa frase", "Contratar, terceirizar ou ferramenta: decidido", "Entrega de 90 dias escrita antes da vaga"]},
        {"titulo": "Rotina", "itens": ["Revisão do desenho a cada seis meses", "Documento de cargo entregue a quem chega"]},
    ],
    "erros": [
        {"erro": "Copiar o time da concorrente", "porque": "O time dela responde ao momento e às metas dela.", "faca": "Comece pelo seu momento e pelas suas metas; o time vem depois."},
        {"erro": "Contratar sênior para executar e júnior para decidir", "porque": "O sênior se frustra operando; o júnior trava sem direção.", "faca": "Quem decide precisa de experiência; quem executa pode crescer no cargo, com o documento do cargo como guia."},
        {"erro": "Meta com dois donos", "porque": "Quando a meta falha, cada um aponta para o outro.", "faca": "Um nome por meta. Os outros apoiam, mas um decide."},
        {"erro": "Cobrar conversão de quem não mexe na oferta nem no site", "porque": "A pessoa responde por algo que não controla e desiste.", "faca": "Dê a meta a quem controla a alavanca, ou dê a alavanca a quem tem a meta."},
        {"erro": "Encher de executores e esquecer o dado", "porque": "No momento 3, cada área mede de um jeito.", "faca": "Coloque um analista de dados antes do quinto executor."},
    ],
    "plataforma": [
        {"onde": "Administração › Configurações", "oque": "Em Usuários e perfis, convide o time e dê a cada pessoa o perfil que ela precisa."},
        {"onde": "Inteligência › Metas", "oque": "Cadastre as metas do mês; cada uma aparece no Início com o ritmo, para o dono e para a diretoria."},
        {"onde": "Agentes", "oque": "Cobrem a lacuna enquanto a vaga não fecha: o Redator de anúncios e mensagens escreve variações, o Gestor de CRM propõe a régua e o Analista de mídia paga lê a distribuição da verba."},
        {"onde": "Inteligência › Relatórios", "oque": "Um relatório por área, com as metas daquele dono, chega por e-mail toda semana."},
    ],
    "relacionados": ["cargo-gerente-marketing", "cargo-midia-paga", "cargo-growth", "cargo-crm", "cargo-redator", "cargo-designer", "cargo-social-media", "cargo-dados"],
}
