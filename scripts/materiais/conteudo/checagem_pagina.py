"""Checagem de página de destino: os 19 pontos em 5 blocos, com o porquê e o como de cada um, e a folha para imprimir.

A folha para imprimir fecha o documento, depois de "Na The Growth": por isso o módulo tem `gerar` própria (o
`gerar.py` usa a função do módulo quando ela existe).
"""

from reportlab.lib.units import mm
from reportlab.platypus import KeepTogether, PageBreak, Spacer, Table, TableStyle

import pop_pdf
from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos
from pop_pdf import P, bloco, checklist, paragrafos, rotulo

# (bloco, [(ponto curto para a folha, ponto, por que importa, como checar)])
PONTOS = [
    ("Antes do clique", [
        ("Anúncio e página com a mesma oferta e o mesmo preço",
         "O anúncio e a página falam da mesma oferta, com as mesmas palavras e o mesmo preço",
         "Quem clica procura na página a promessa do anúncio. Se não acha em segundos, volta, e o clique já foi cobrado.",
         "Anúncio e página lado a lado: a oferta, o preço e a palavra principal do anúncio aparecem na primeira tela."),
        ("Abre em menos de 3 segundos no celular, em 4G",
         "A página abre em menos de 3 segundos no celular, em 4G",
         "Cada segundo a mais derruba a conversão. Quem desiste antes de a página abrir não aparece em lugar nenhum, nem no GA4.",
         "PageSpeed Insights, aba Celular: LCP abaixo de 3 s. Confirme no seu celular, com o Wi-Fi desligado."),
        ("UTM no endereço e chegando inteira ao GA4",
         "O endereço tem UTM e a UTM chega inteira ao GA4",
         "Sem UTM, a venda aparece como direta ou orgânica e a campanha que a trouxe fica sem crédito.",
         "Depois que a página abre, a UTM continua na barra de endereço? No GA4, em Tempo real, a sessão aparece com a origem e o meio certos?"),
    ]),
    ("Primeira dobra", [
        ("Título diz o que a pessoa ganha",
         "O título diz o que a pessoa ganha, não o nome do produto",
         "Quem chega pela mídia não conhece a marca. \"Implante com avaliação sem custo\" vende; o nome da clínica não diz nada.",
         "Mostre a primeira tela a alguém por 5 segundos e pergunte o que se vende ali. Se a pessoa não souber, o título falhou."),
        ("Um botão principal, visível sem rolar, com verbo",
         "Há um único botão principal, visível sem rolar, com verbo de ação",
         "Dois botões dividem a atenção. Botão abaixo da dobra só é visto por quem já decidiu rolar.",
         "No celular, sem rolar: um botão só, com verbo (\"Agendar avaliação\", \"Comprar agora\"), e não \"Saiba mais\"."),
        ("Imagem do produto ou do resultado",
         "A imagem mostra o produto ou o resultado, não um banco de imagens genérico",
         "Foto de banco de imagens parece anúncio genérico e não ajuda ninguém a decidir.",
         "Pergunte: esta imagem poderia estar no site da concorrente? Se sim, troque por foto do produto, do lugar ou do resultado."),
        ("Preço, condição ou próximo passo à vista",
         "Preço, condição ou próximo passo aparecem sem precisar procurar",
         "Quem não acha o preço ou o que acontece depois do clique vai perguntar ao Google, e lá encontra a concorrente.",
         "Em 10 segundos, sem rolar mais de uma tela, você sabe quanto custa ou o que acontece quando clica?"),
        ("Nada cobre a primeira tela no celular",
         "Nada cobre a primeira tela no celular: pop-up, aviso de cookies ou chat aberto sozinho",
         "No celular, quem vê uma janela por cima do título fecha a página, não a janela. O Google Ads também pesa isso na experiência da página.",
         "Em aba anônima, no celular: a primeira coisa que aparece é o título, não uma janela para fechar."),
    ]),
    ("Prova e confiança", [
        ("Depoimentos com nome perto do botão",
         "Depoimentos com nome, foto ou cidade, perto do botão",
         "A dúvida aparece na hora de clicar. Depoimento no fim da página chega tarde; sem nome, parece inventado.",
         "Do botão principal, há prova a uma rolagem de distância? Cada depoimento tem nome e mais um detalhe real?"),
        ("Selos, garantia e política de troca à vista",
         "Selos, garantias e política de troca ou cancelamento à vista",
         "Quem não conhece a marca quer saber o que acontece se der errado antes de passar os dados ou pagar.",
         "Sem usar o menu, procure a garantia ou a política de troca. Se levou mais de uma rolagem, suba para perto do botão."),
        ("Contato alternativo visível",
         "Contato alternativo visível (WhatsApp, telefone ou chat), para quem não quer preencher",
         "Parte das pessoas quer perguntar antes de decidir. Sem um canal, elas saem; com um, viram conversa.",
         "O WhatsApp aparece no celular sem cobrir o botão principal? O toque abre a conversa com uma mensagem pronta?"),
    ]),
    ("Formulário ou checkout", [
        ("Só os campos que o atendimento precisa",
         "Só os campos que a venda ou o atendimento precisam",
         "Cada campo a mais custa conversão. CPF, endereço e \"como nos conheceu\" podem ficar para depois.",
         "Para cada campo, pergunte: o atendimento consegue começar sem isso? Se consegue, tire."),
        ("Máscara e teclado certos no celular",
         "Máscara e teclado certos no celular (telefone numérico, e-mail com @)",
         "Digitar telefone num teclado de letras é o atrito que ninguém relata e todo mundo sente.",
         "Toque em cada campo e veja o teclado que abre. Digite um telefone com e sem DDD."),
        ("Erro explicado no próprio campo",
         "A mensagem de erro diz o que corrigir, no próprio campo",
         "\"Erro ao enviar\" no topo da página faz a pessoa desistir sem saber o que errou.",
         "Envie com um erro de propósito, como e-mail sem @. A mensagem aparece ao lado do campo e diz o que fazer?"),
        ("Frete e prazo antes do pagamento",
         "Frete e prazo calculados antes do pagamento, sem surpresa no fim",
         "Custo que aparece só no último passo é um dos motivos mais comuns de carrinho abandonado.",
         "Simule com um CEP de outra região: frete e prazo aparecem antes de pedir o cartão? Em serviço, vale para taxa e horário."),
        ("Envio testado no celular esta semana",
         "Envio testado de ponta a ponta no celular esta semana",
         "Plugin atualizado, formulário trocado, confirmação caindo no spam: a página quebra sem avisar ninguém.",
         "Faça um envio ou uma compra de teste e confirme que chegou a quem atende e que a confirmação chegou ao cliente."),
    ]),
    ("Medição", [
        ("Conversão dispara uma vez por envio",
         "O evento de conversão dispara uma vez por envio ou compra",
         "Evento duplicado faz a plataforma achar que a campanha converte o dobro; evento que não dispara a deixa aprendendo com nada.",
         "No DebugView do GA4, com o Tag Assistant ligado, faça um envio e conte: o evento aparece uma vez só."),
        ("Clique no WhatsApp como evento próprio",
         "O clique no WhatsApp é registrado como evento próprio",
         "Em quem atende por mensagem, o WhatsApp é a conversão. Sem evento, ela fica invisível para a mídia.",
         "No DebugView, toque no botão do WhatsApp e veja aparecer um evento com nome próprio, como clique_whatsapp."),
        ("Conversão chega à Meta Ads e ao Google Ads",
         "A conversão chega à Meta Ads e ao Google Ads (API de conversões ou tag)",
         "O GA4 vê a venda, mas quem decide o lance é a plataforma de anúncio. Se ela não recebe, otimiza para clique.",
         "Na Meta, Gerenciador de Eventos, aba Testar eventos; no Google Ads, o status da ação de conversão. O envio de teste chega aos dois?"),
    ]),
]

assert sum(len(p) for _, p in PONTOS) == 19


def _junto(flowables):
    """Subtítulo e tabela numa célula só: não se separam e, ao contrário do KeepTogether, podem ir dentro de outro
    bloco que se mantém junto (o cabeçalho da seção vai preso ao primeiro bloco)."""
    t = Table([[flowables]], colWidths=[pop_pdf.UTIL])
    t.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return t


def _blocos_dos_pontos():
    """Uma tabela por bloco; o título fica preso à tabela e a tabela pode continuar na página seguinte."""
    saida, n = [], 1
    for i, (nome, pontos) in enumerate(PONTOS, start=1):
        linhas = []
        for _, ponto, porque, como in pontos:
            linhas.append([str(n), ponto, porque, como])
            n += 1
        saida.append({"tipo": "tabela", "titulo": f"{i}. {nome}, {len(pontos)} pontos", "cabecalho": ["Nº", "Ponto", "Por que importa", "Como checar"], "linhas": linhas, "larguras": [0.42, 2.1, 2.5, 2.7]})
    return saida


DOC = {
    "id": "a3",
    "arquivo": "checagem-pagina-de-destino.pdf",
    "tipo": "Modelo",
    "area": "Conversão",
    "titulo": "Checagem de página de destino",
    "pergunta": "Como saber se uma página está pronta para receber tráfego pago?",
    "meta": [("Tempo", "20 minutos por página, com o celular na mão"), ("Para quem", "Quem sobe campanha e quem cuida do site"), ("No fim você tem", "A nota da página e as correções na ordem certa")],
    "resumo": "Mandar tráfego pago para uma página que não está pronta é pagar para a pessoa desistir. Esta checagem leva 20 minutos, cabe numa folha e diz o que corrigir antes de gastar o primeiro real.",
    "porque": [
        "O clique é cobrado antes de a página abrir. Se ela demora seis segundos no 4G, boa parte de quem clicou desiste antes de ver o título. Se o formulário pede CPF para marcar uma avaliação, mais gente desiste no último passo. E se o evento de conversão não dispara, a campanha otimiza para a pessoa errada e o custo sobe sem que ninguém saiba por quê.",
        "Os 19 pontos seguem o caminho de quem clica, em cinco blocos: antes do clique, primeira dobra, prova e confiança, formulário ou checkout, e medição. Cada ponto tem o porquê e o jeito de checar em um minuto. O que ficar em branco é a lista de correções.",
    ],
    "momento": {
        "titulo": "Toda página que recebe mídia passa por aqui",
        "texto": "Use em três situações: antes de subir campanha para uma página nova, depois de qualquer mudança grande no site e quando a conversão cai sem que nada tenha mudado na mídia.",
        "estagios": momentos(
            {
                "comecando": "Uma página e uma campanha: faça a checagem inteira antes de subir e de novo a cada mudança no site.",
                "crescendo": "Várias páginas e campanhas: cheque toda página nova antes da verba e, todo mês, as cinco que mais recebem tráfego.",
                "estruturado": "A checagem vira regra de publicação: página só recebe mídia com os 19 pontos marcados e o nome de quem checou.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A taxa de conversão caiu e nada mudou na mídia.",
            "A campanha nova tem muitos cliques e quase nenhuma conversão.",
            "A Meta Ads e o GA4 contam conversões muito diferentes.",
            "O site mudou (tema, plugin, checkout) e ninguém fez um envio de teste depois.",
        ],
    },
    "passos_titulo": "A checagem em 20 minutos",
    "passos_intro": "Imprima a folha da última página e siga os blocos na ordem em que o cliente passa por eles. Os minutos de cada etapa são um teto: se um ponto pede mais tempo, anote como correção e siga.",
    "fluxo": ["Preparar o celular", "Antes do clique", "Ler como cliente", "Enviar um teste", "Conferir a medição", "Ordenar as correções"],
    "passos": [
        {
            "titulo": "Preparar o celular (2 minutos)",
            "oque": "Cheque do jeito que o cliente chega. No computador do escritório, com Wi-Fi rápido e a página guardada no navegador, toda página parece boa.",
            "como": [
                "Desligue o Wi-Fi e abra uma aba anônima, para não carregar a página guardada nem entrar logado.",
                "Abra pelo link exato do anúncio, com a UTM, copiado da prévia no gerenciador. Se o seu cliente usa um celular simples, cheque num parecido.",
            ],
            "pronto": "a página está aberta no celular, em 4G e em aba anônima, pelo link do anúncio.",
        },
        {
            "titulo": "Checar antes do clique: pontos 1 a 3 (3 minutos)",
            "oque": "Três perguntas antes de ler a página: ela promete o que o anúncio prometeu, abre rápido e guarda a UTM?",
            "como": [
                "Ponha o anúncio e a página lado a lado e procure a oferta, o preço e a palavra principal na primeira tela.",
                "Rode o endereço no PageSpeed Insights, aba Celular, e anote o LCP. Abaixo de 3 s passa; acima de 4 s é correção urgente.",
                "Olhe a barra de endereço depois que a página abriu. Se a UTM sumiu, um redirecionamento cortou.",
            ],
            "pronto": "os pontos 1 a 3 estão marcados ou anotados, com o LCP escrito na folha.",
        },
        {
            "titulo": "Ler como cliente: pontos 4 a 11 (5 minutos)",
            "oque": "Leia como quem nunca ouviu falar da empresa. A primeira tela tem 5 segundos para dizer o que é, quanto custa e o que fazer.",
            "como": [
                "Teste dos 5 segundos: olhe a primeira tela, bloqueie o celular e diga o que é vendido e qual é o próximo passo. Melhor ainda se for alguém de fora do marketing.",
                "Conte os botões, procure janelas sobre o título e role até o botão principal atrás de prova: depoimento com nome, garantia, troca.",
                "Toque no WhatsApp: abre a conversa certa, com mensagem pronta?",
            ],
            "pronto": "os pontos 4 a 11 estão marcados ou com a correção escrita em uma linha.",
        },
        {
            "titulo": "Enviar um teste: pontos 12 a 16 (5 minutos)",
            "oque": "Preencha o formulário ou faça a compra como cliente, no celular. É o único jeito de saber se o caminho funciona até o fim.",
            "como": [
                "Conte os campos, toque em cada um para ver o teclado e envie uma vez com um erro de propósito.",
                "Na loja, simule o frete com um CEP de outra região antes do pagamento.",
                "Envie de verdade, com o nome \"Teste Checagem\", e confirme que o lead chegou a quem atende. Avise antes, para o teste não entrar na meta do comercial.",
            ],
            "pronto": "o envio de teste chegou do outro lado e os pontos 12 a 16 estão marcados ou anotados.",
        },
        {
            "titulo": "Conferir a medição: pontos 17 a 19 (4 minutos)",
            "oque": "A medição se confere no computador, pelo mesmo link. Se ela falha, a campanha aprende com o número errado e nenhuma outra correção aparece no resultado.",
            "como": [
                "Ligue o Tag Assistant do Google e abra o DebugView do GA4 (Administrador › Exibição de dados). Envie e conte: o evento aparece uma vez só. Toque no WhatsApp e procure o evento dele.",
                "No Gerenciador de Eventos da Meta, use Testar eventos; no Google Ads, veja o status da ação de conversão.",
            ],
            "pronto": "você viu o evento chegar uma vez no GA4 e nas plataformas de anúncio.",
            "plataforma": "com o GA4 conectado, o Especialista em rastreamento, em Agentes, encontra páginas sem evento de conversão e campanhas sem UTM.",
        },
        {
            "titulo": "Contar e ordenar as correções (1 minuto)",
            "oque": "Some os pontos de cada bloco e escreva as correções na ordem em que pesam, não na ordem em que são fáceis. Ponto que não se aplica (frete numa página de agendamento) conta como marcado.",
            "como": [
                "Primeiro Medição e Formulário, que quebram a venda e o aprendizado da campanha. Depois velocidade e primeira dobra. Por último, prova.",
                "Para cada correção, escreva quem faz e até quando.",
            ],
            "pronto": "a folha tem o total, as correções em ordem e um dono para cada uma.",
            "atencao": "Regra para subir a campanha: nenhum ponto em branco nos blocos Medição e Formulário. O resto pode ser corrigido com a campanha no ar, com prazo combinado.",
        },
    ],
    "secoes_depois_passos": [
        {
            "eyebrow": "Os 19 pontos",
            "titulo": "Cada ponto, com o porquê e o como",
            "intro": "Os números são os mesmos da folha de checagem. Quando um ponto falhar, volte aqui para explicar a correção a quem vai fazer.",
            "min_mm": 90,
            "blocos": _blocos_dos_pontos(),
        }
    ],
    "exemplo": {
        "titulo": "A página de implante da Clínica Vitta",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "Em março, a agência entregou a página nova de implante da Vitta, com R$ 4 mil por mês na Meta Ads. Em dez dias, com R$ 1.300, o gerenciador contou 26 leads, R$ 50 cada. Na recepção, chegaram 13. Na página antiga, o lead custava R$ 38.",
            "A gerente rodou a checagem no próprio celular, em 22 minutos: 11 de 19. O evento de lead disparava duas vezes, no botão e na página de obrigado. A Meta via o dobro, e o lead de verdade custava R$ 100.",
        ],
        "tabelas": [
            {
                "titulo": "A contagem por bloco",
                "cabecalho": ["Bloco", "Pontos", "Marcados", "O que falhou"],
                "linhas": [
                    ["Antes do clique", "3", "2", "Abria em 5,8 s no 4G: imagem do topo com 3 MB (ponto 2)"],
                    ["Primeira dobra", "5", "3", "Título com o nome da clínica; dois botões, nenhum visível sem rolar (4 e 5)"],
                    ["Prova e confiança", "3", "2", "Depoimentos sem nome, no fim da página (9)"],
                    ["Formulário", "5", "3", "Sete campos, com CPF e convênio; telefone com teclado de letras (12 e 13)"],
                    ["Medição", "3", "1", "Evento de lead duplicado; clique no WhatsApp sem evento (17 e 18)"],
                    ["Total", "19", "11", "8 correções"],
                ],
                "larguras": [1.5, 0.75, 0.9, 4.6],
                "numericas": (1, 2),
                "total": True,
                "nota": "O frete (ponto 15) não se aplica a uma página de agendamento e contou como marcado.",
            },
            {
                "titulo": "A ordem das correções",
                "cabecalho": ["Ordem", "Correção", "Ponto", "Quem", "Tempo"],
                "linhas": [
                    ["1", "Evento de lead só na página de obrigado, uma vez por envio", "17", "Agência", "1 hora"],
                    ["2", "Clique no WhatsApp como evento próprio", "18", "Agência", "30 min"],
                    ["3", "Formulário de sete para três campos: nome, WhatsApp e unidade", "12", "Gerente e agência", "2 horas"],
                    ["4", "Telefone com teclado numérico e máscara", "13", "Agência", "30 min"],
                    ["5", "Imagem do topo de 3 MB para 180 KB", "2", "Agência", "1 hora"],
                    ["6", "Título \"Implante com avaliação sem custo em Campinas\"", "4", "Gerente", "1 hora"],
                    ["7", "Um botão só, \"Agendar avaliação\", visível sem rolar", "5", "Agência", "1 hora"],
                    ["8", "Três depoimentos com nome e bairro, perto do botão", "9", "Gerente", "1 semana"],
                ],
                "larguras": [0.8, 4.1, 0.65, 1.5, 0.9],
                "numericas": (0, 2),
            },
        ],
        "numeros": [("11 de 19", "pontos na primeira checagem; 19 de 19 uma semana depois"), ("2,1 s", "para abrir no celular em 4G, contra 5,8 s antes"), ("R$ 40", "por lead real depois das correções, contra R$ 100")],
        "desfecho": "As correções 1 a 7 ficaram prontas em dois dias; os depoimentos, em uma semana, depois da autorização das pacientes. Nos 14 dias seguintes, com R$ 1.860, chegaram 46 leads, o mesmo número no gerenciador e na recepção: R$ 40 por lead, perto dos R$ 38 da página antiga e, agora, com um número em que dá para confiar.",
    },
    "checklist_titulo": "Folha de checagem",
    "checklist_intro": "Marque o que está certo. O que ficar em branco é a lista de correções: comece pela Medição e pelo Formulário.",
    "checklist": [{"titulo": f"{i}. {nome}", "itens": [curto for curto, *_ in pontos]} for i, (nome, pontos) in enumerate(PONTOS, start=1)],
    "erros": [
        {"erro": "Checar no computador do escritório", "porque": "Wi-Fi rápido, tela grande e página guardada escondem o que o cliente vê no celular em 4G.", "faca": "Cheque sempre no celular, em 4G e em aba anônima, pelo link do anúncio."},
        {"erro": "Confiar no \"a página está no ar\"", "porque": "A página abre, mas o formulário não envia, ou envia e o lead não chega a ninguém.", "faca": "Faça um envio de teste toda semana e depois de qualquer mudança no site."},
        {"erro": "Subir a campanha com a medição em branco", "porque": "As primeiras semanas de verba ensinam a plataforma com o evento errado, ou com nenhum.", "faca": "Medição e Formulário são bloqueio: com um ponto em branco nesses blocos, a campanha não sobe."},
        {"erro": "Corrigir pelo que é mais fácil", "porque": "Trocar a foto dá sensação de progresso enquanto o evento duplicado continua enganando a mídia.", "faca": "Corrija na ordem: medição, formulário, velocidade, primeira dobra e prova."},
        {"erro": "Checar uma vez e esquecer", "porque": "Tema, plugin, preço e checkout mudam, e a página que passou em março quebra em maio.", "faca": "Repita a cada mudança grande no site e, todo mês, nas páginas que mais recebem verba."},
    ],
    "plataforma": [
        {"onde": "Inteligência › Dashboards", "oque": "O Desempenho mostra o custo por resultado de cada campanha. Se ele sobe sem mudança na mídia, suspeite da página."},
        {"onde": "Início", "oque": "Avisa quando o custo de uma campanha sai do normal, muitas vezes o primeiro sinal de página quebrada."},
        {"onde": "Agentes", "oque": "Com o GA4 conectado, o Analista de funil mostra onde a página perde gente. O Revisor de oferta compara a oferta da página com a dos anúncios."},
        {"onde": "Inteligência › Relatórios", "oque": "Peça à IA um relatório semanal com o custo por resultado de cada campanha, por e-mail. A página que piorou aparece antes do prejuízo."},
    ],
    "plataforma_fecho": "Conecte a Meta Ads em Administração › Integrações para ver esses números todo dia.",
    "relacionados": ["revisao-funil", "experimentos", "a5", "briefing"],
}


def folha_para_imprimir(d):
    """A última página: os 19 pontos com caixa para marcar e os campos de quem checou."""
    campos = [
        "**Página avaliada:** __________________________________________________________________",
        "**Data:** ___/___/______        **Responsável:** ______________________________________",
    ]
    fim = [
        "**Pontos marcados:** ______ de 19",
        "**Correções, na ordem:**",
        "1. ____________________________________________    Quem: ______________    Até: ___/___",
        "2. ____________________________________________    Quem: ______________    Até: ___/___",
        "3. ____________________________________________    Quem: ______________    Até: ___/___",
        "4. ____________________________________________    Quem: ______________    Até: ___/___",
        "5. ____________________________________________    Quem: ______________    Até: ___/___",
    ]
    return [
        PageBreak(),
        KeepTogether([rotulo("Para imprimir"), Spacer(1, 3), P(d["checklist_titulo"], "h1")] + paragrafos(d["checklist_intro"]) + [Spacer(1, 6)] + [P(c, "item") for c in campos]),
        Spacer(1, 10),
        checklist(d["checklist"]),
        Spacer(1, 6),
        pop_pdf.documento_para_copiar("Resultado", fim),
    ]


def gerar(d):
    base = {k: v for k, v in d.items() if k != "checklist"}  # a checklist sai no fim, como folha para imprimir
    return pop_pdf.montar(d, pop_pdf.corpo_padrao(base) + folha_para_imprimir(d))
