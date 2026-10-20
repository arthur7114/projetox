from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos

FORMULAS = [
    {
        "rotulo": "Fórmula 1",
        "titulo": "Problema, agitação, solução",
        "texto": "Nomeie a dor, mostre o custo de continuar com ela e apresente a saída. Funciona para público frio, que ainda não sabe que você existe.",
        "itens": ["Cansado de pagar caro por cada venda? Todo mês a verba sobe e o resultado não acompanha. Veja onde a sua campanha perde dinheiro em 5 minutos."],
    },
    {
        "rotulo": "Fórmula 2",
        "titulo": "Antes e depois",
        "texto": "Mostre a situação atual, a desejada e a ponte entre as duas. Cuidado: saúde, odontologia e estética restringem o antes e depois de paciente.",
        "itens": ["Antes: planilha, print e achismo toda segunda. Depois: os números da semana no seu e-mail às 7h, já com o que fazer."],
    },
    {
        "rotulo": "Fórmula 3",
        "titulo": "Prova primeiro",
        "texto": "Abra com um número ou um depoimento verificável. Funciona para quem já conhece a categoria e está comparando opções.",
        "itens": ["[Número real] clientes reduziram o custo por venda no primeiro mês. A sua empresa pode ser a próxima.", "\"[Resultado em número, nas palavras do cliente].\" [Nome, cidade]"],
    },
    {
        "rotulo": "Fórmula 4",
        "titulo": "Pergunta que filtra",
        "texto": "Uma pergunta que só o público certo responde sim. Diminui clique de curioso e melhora a taxa de conversão da página.",
        "itens": ["Você investe mais de R$ 10 mil por mês em anúncios e não sabe qual campanha dá lucro?"],
    },
    {
        "rotulo": "Fórmula 5",
        "titulo": "Oferta com prazo",
        "texto": "Condição clara, com data de fim real. Funciona para público quente: quem já visitou, já pôs no carrinho, já perguntou o preço.",
        "itens": ["Frete grátis em toda a coleção até domingo, 23h59."],
    },
    {
        "rotulo": "Fórmula 6",
        "titulo": "Objeção respondida",
        "texto": "Pegue o motivo mais comum para não comprar e responda no próprio anúncio. Pergunte ao atendimento qual é: eles ouvem todo dia.",
        "itens": ["Medo de não servir? Troca grátis em até 30 dias, sem perguntas."],
    },
]

DOC = {
    "id": "a4",
    "arquivo": "modelos-de-texto-para-anuncios.docx",
    "tipo": "Modelo",
    "area": "Texto",
    "titulo": "Modelos de texto para anúncios",
    "pergunta": "Como escrever um anúncio que faz a pessoa parar, entender e clicar, sem depender de inspiração?",
    "meta": [("Tempo", "Uma hora para as primeiras 9 variações"), ("Para quem", "Quem escreve anúncio, e-mail ou mensagem"), ("No fim você tem", "Variações prontas para testar, por fórmula e por canal")],
    "resumo": "Anúncio bom não nasce de inspiração: nasce de uma fórmula testada, aplicada à oferta e ao público certos, em várias versões. A plataforma escolhe a vencedora; o seu trabalho é dar boas opções a ela.",
    "porque": [
        "Quem escreve anúncio sem método costuma fazer uma versão, achar que ficou boa e esperar. Quando o resultado não vem, troca a imagem e mantém o texto, que muitas vezes era o problema.",
        "Este modelo traz seis fórmulas de copy que funcionam em qualquer setor, com exemplo pronto, as regras de cada canal (Meta Ads, Google Ads, e-mail e WhatsApp) e um banco de variações para preencher. A regra de ouro: mude o gancho, a primeira frase, não só a imagem.",
    ],
    "momento": {
        "titulo": "Toda vez que um anúncio novo vai ao ar",
        "texto": "O método é o mesmo para quem sobe dois anúncios por mês ou vinte por semana. O que muda é quantas variações cabem no teste.",
        "estagios": momentos(
            {
                "comecando": "Três variações por anúncio, uma de cada fórmula, já ensinam mais que trinta dias com uma versão só.",
                "crescendo": "O banco de variações vira rotina semanal: as vencedoras viram base, as perdedoras viram aprendizado.",
                "estruturado": "As fórmulas viram o guia do time de criação e o registro de testes diz qual funciona em cada público.",
            },
            destaque=("comecando", "crescendo"),
        ),
        "sinais": [
            "O CTR caiu e a única coisa que mudou nos anúncios foi a imagem.",
            "Todos os anúncios da conta começam com o nome da marca.",
            "O mesmo texto roda há mais de um mês.",
            "Ninguém sabe dizer qual frase trouxe mais venda no último trimestre.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "As fórmulas",
            "titulo": "Seis jeitos de começar um anúncio",
            "intro": "Cada fórmula serve a um momento do público. Use as três primeiras para quem não conhece você; as três últimas para quem já está perto de comprar.",
            "blocos": [{"tipo": "cartoes", "por_linha": 2, "itens": FORMULAS}],
        },
        {
            "eyebrow": "Regras por canal",
            "titulo": "O que cabe em cada lugar",
            "intro": "A mesma ideia muda de forma em cada canal. Respeite os limites de tamanho: texto cortado perde a parte mais importante.",
            "blocos": [
                {"tipo": "tabela", "cabecalho": ["Canal", "Tamanho", "O que faz diferença"], "larguras": [1.3, 1.6, 2.6], "linhas": [
                    ["Meta Ads (feed e Stories)", "Texto principal: até 125 caracteres sem cortar. Título: até 40.", "O gancho vem antes do nome da marca. Um anúncio, uma ideia."],
                    ["Google Ads (pesquisa)", "Títulos de até 30 caracteres; descrições de até 90.", "Repita a palavra que a pessoa buscou no primeiro título. Use os 15 títulos e fixe só o obrigatório."],
                    ["E-mail", "Assunto de até 45 caracteres; pré-cabeçalho completa o assunto.", "Um botão só. Sem caixa alta no assunto. Descadastro visível (LGPD)."],
                    ["WhatsApp", "Duas ou três linhas.", "Nome da pessoa, uma pergunta ou um link (não os dois), horário comercial e consentimento. Disparo em massa só com modelo aprovado pela Meta."],
                ]},
            ],
        },
    ],
    "passos_titulo": "Como escrever as variações",
    "passos_intro": "Uma hora de trabalho rende nove variações: três fórmulas, três ganchos cada.",
    "passos": [
        {"titulo": "Escolha a oferta e o público", "oque": "Antes da primeira palavra, saiba o que você está oferecendo e para quem. Sem isso, a fórmula vira frase bonita sem destino.", "como": ["Releia o briefing da campanha, se houver.", "Escreva a objeção principal do público em uma frase.", "Defina se o público é frio (não conhece), morno (conhece) ou quente (quase comprando)."], "pronto": "você tem oferta, público e temperatura escritos."},
        {"titulo": "Escolha três fórmulas", "oque": "Para público frio, use problema e agitação, antes e depois ou pergunta que filtra. Para público quente, use prova, oferta com prazo ou objeção respondida.", "pronto": "três fórmulas escolhidas, de acordo com a temperatura."},
        {"titulo": "Escreva três ganchos por fórmula", "oque": "O gancho é a primeira frase: decide se a pessoa para de rolar a tela. Varie o ângulo (dor, desejo, número, pergunta), não só as palavras.", "como": ["Gancho com até 10 palavras.", "Sem o nome da marca na abertura.", "Leia em voz alta: se soa como propaganda, reescreva."], "pronto": "nove ganchos diferentes no banco de variações.", "dica": "Os melhores ganchos costumam sair das palavras do próprio cliente. Leia avaliações, comentários e mensagens do atendimento e copie as frases que se repetem."},
        {"titulo": "Complete e ajuste ao canal", "oque": "Termine cada variação com o benefício, a prova e a chamada para ação, e corte até caber no limite do canal.", "como": ["Uma chamada para ação por anúncio, com verbo (Ver coleção, Agendar avaliação).", "Confira o limite de caracteres do canal.", "Confira que a página entrega o que o texto promete."], "pronto": "todas as variações cabem no canal e apontam para a mesma página."},
        {"titulo": "Teste e registre", "oque": "Suba as variações no mesmo conjunto e deixe a plataforma distribuir. Depois de 7 dias ou 50 cliques por variação, mantenha as duas melhores e substitua as outras.", "como": ["Uma variável por vez: se mudar o texto, mantenha a imagem.", "Anote no banco qual venceu e o CTR de cada uma.", "A vencedora vira a base da próxima rodada."], "pronto": "o banco tem o resultado de cada variação.", "plataforma": "o Analista de criativos, em Agentes, compara os anúncios da campanha e diz o que renovar primeiro."},
    ],
    "exemplo": {
        "titulo": "Nove variações para a coleção de verão da Loja Brisa",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "A Brisa lançou a coleção de verão com um único anúncio: \"Nova coleção Brisa, confira\". Em uma semana o CTR ficou em 0,6%, metade da média da conta.",
            "A redatora escreveu nove variações em três fórmulas, a partir da objeção que o atendimento mais ouvia (\"será que o linho amassa?\"), e subiu todas no mesmo conjunto, com a mesma imagem.",
        ],
        "blocos": [
            {"tipo": "tabela", "titulo": "As três melhores depois de 7 dias", "cabecalho": ["Fórmula", "Gancho", "CTR", "Custo por venda (R$)"], "larguras": [1.3, 3, 0.8, 1.2], "numericas": (2, 3), "linhas": [
                ["Objeção respondida", "Linho que não amassa na mala. A gente testou.", "1,9%", "41"],
                ["Prova primeiro", "4.200 clientes já usaram o vestido Mar no verão passado.", "1,5%", "48"],
                ["Pergunta que filtra", "Vai viajar em janeiro e quer levar só uma mala?", "1,4%", "52"],
                ["Anúncio original", "Nova coleção Brisa, confira.", "0,6%", "96"],
            ]},
        ],
        "desfecho": "A variação da objeção respondida virou a base da campanha e o custo por venda da coleção caiu de R$ 96 para R$ 45 na média do mês. As três vencedoras ganharam versões em vídeo na rodada seguinte.",
    },
    "checklist": [
        {"titulo": "Antes de escrever", "itens": ["Oferta e público definidos", "Objeção principal escrita", "Temperatura do público escolhida"]},
        {"titulo": "Variações", "itens": ["Pelo menos três fórmulas", "Ganchos diferentes, não só palavras diferentes", "Sem o nome da marca na abertura"]},
        {"titulo": "Antes de publicar", "itens": ["O texto promete o mesmo que a página entrega", "Nenhum termo proibido pelo setor ou pela plataforma", "UTM aplicada no link", "Revisado por uma pessoa, mesmo quando escrito com IA"]},
        {"titulo": "Depois de 7 dias", "itens": ["Resultado de cada variação anotado", "Duas melhores mantidas", "Próxima rodada a partir da vencedora"]},
    ],
    "erros": [
        {"erro": "Trocar só a imagem", "porque": "Se o texto é o problema, o teste não ensina nada.", "faca": "Teste o gancho com a imagem fixa, depois a imagem com o texto fixo."},
        {"erro": "Começar pelo nome da marca", "porque": "Quem não conhece a marca não tem motivo para parar.", "faca": "Comece pelo que a pessoa ganha ou pela dor que ela tem."},
        {"erro": "Prometer o que a página não mostra", "porque": "A pessoa clica, não acha e volta: o custo por venda sobe.", "faca": "Mesma oferta, mesmo preço e mesmas palavras no anúncio e na página."},
        {"erro": "Publicar texto de IA sem ler", "porque": "Sai genérico, às vezes com promessa que o setor proíbe.", "faca": "Use a IA para gerar opções e uma pessoa para escolher e ajustar."},
        {"erro": "Declarar vencedor em dois dias", "porque": "Com pouco volume, a diferença é sorte.", "faca": "Espere 7 dias ou 50 cliques por variação antes de decidir."},
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Redator de anúncios e mensagens escreve variações a partir do contexto da empresa e do que já converte; o Gerador de variações criativas parte do anúncio de melhor CTR e varia gancho, prova e formato."},
        {"onde": "Agentes", "oque": "O Analista de criativos lê os anúncios da campanha e diz qual renovar primeiro."},
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Desempenho mostra o CTR e o custo por resultado de cada anúncio para você escolher a vencedora."},
        {"onde": "Mercado › Concorrentes", "oque": "Os anúncios ativos dos concorrentes mostram quais ganchos o seu público já está vendo."},
    ],
    "relacionados": ["briefing", "experimentos", "a3", "cargo-redator"],
    "modelo": [
        {
            "eyebrow": "Modelo para preencher",
            "titulo": "Banco de variações",
            "intro": "Uma tabela por campanha. Escreva o gancho completo; depois de 7 dias, anote o resultado e marque as que ficam.",
            "blocos": [
                {"tipo": "preencher", "titulo": "A campanha", "campos": [("Campanha", "[Nome pela Convenção de UTM]"), ("Oferta", "[O que a pessoa ganha e em que condição]"), ("Público e temperatura", "[Quem é · frio, morno ou quente]"), ("Objeção principal", "[O motivo mais comum para não comprar]")]},
                {"tipo": "tabela", "titulo": "As variações", "cabecalho": ["#", "Fórmula", "Gancho (primeira frase)", "CTR", "Custo por resultado", "Fica?"], "larguras": [0.3, 1.3, 3, 0.7, 1.1, 0.6], "linhas": [[str(i), "", "", "", "", ""] for i in range(1, 10)]},
            ],
        }
    ],
}
