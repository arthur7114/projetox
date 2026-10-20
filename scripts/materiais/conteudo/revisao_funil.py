"""Revisão do funil: achar a etapa entre o clique e o pedido (ou a venda) em que a compra se perde."""

from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos

DOC = {
    "id": "revisao-funil",
    "arquivo": "playbook-revisao-funil.pdf",
    "tipo": "Playbook",
    "area": "Conversão",
    "titulo": "Revisão do funil",
    "pergunta": "Como achar a etapa em que a venda se perde?",
    "meta": [("Tempo", "Um dia para achar, uma semana para medir"), ("Para quem", "Quem cuida do site ou da loja e quem opera a mídia"), ("No fim você tem", "A etapa que perde, a correção no ar e a prova")],
    "resumo": "Quando o custo por venda sobe e o clique não ficou mais caro, o problema quase nunca está no anúncio. Está em alguma etapa entre o clique e o pedido, e pôr mais verba só leva mais gente até o mesmo buraco.",
    "porque": [
        "A cena se repete em toda conta. O CPA sobe 40% em duas semanas e o gestor de mídia faz o que sabe: troca criativo, muda público, corta a verba do público frio. Nada muda. Ninguém olhou o que acontecia depois do clique: o frete passou a aparecer só no último passo, o botão de pagar sumiu no celular, o cupom do anúncio expirou na sexta.",
        "Revisar o funil é medir cada etapa, achar a que caiu, ver com os próprios olhos o que trava e corrigir uma coisa por vez. Este playbook faz isso em seis etapas e serve para quem vende (da sessão ao pedido) e para quem capta (do clique à venda fechada). Na maioria das vezes, a correção custa menos que uma semana de mídia e devolve mais do que qualquer troca de criativo.",
    ],
    "momento": {
        "titulo": "Quando o CPA sobe e a mídia está igual",
        "texto": "Revise sempre que a conversão cair com o tráfego estável, e de rotina uma vez por trimestre. Funil que ninguém olha acumula atrito aos poucos, e cada atrito parece pequeno sozinho.",
        "estagios": momentos(
            {
                "comecando": "Faça com o que tiver: o relatório da loja ou do formulário e uma compra de teste no seu celular. Uma tarde resolve.",
                "crescendo": "Aqui o funil é o melhor investimento: levar a conversão de 1,2% para 1,5% rende o mesmo que 25% a mais de verba, sem pagar a mídia.",
                "estruturado": "Cada loja, unidade ou linha de produto tem o seu funil. Revise primeiro o de maior receita e compare as frentes entre si.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A taxa de conversão caiu e as sessões ficaram iguais.",
            "O CPA subiu, mas o CPM e o CTR das campanhas não mudaram.",
            "A loja mudou algo nas últimas semanas: tema, frete, meio de pagamento, formulário.",
            "Os leads chegam, mas o comercial diz que ninguém fecha.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "A lógica",
            "titulo": "Dois funis, a mesma leitura",
            "intro": "Funil é a sequência de etapas entre o clique e o dinheiro. Em cada etapa uma parte das pessoas segue e o resto fica. A taxa que importa é a de cada etapa sobre a anterior: é ela que aponta onde o problema está. A taxa de conversão geral só diz que existe um problema.",
            "min_mm": 70,
            "blocos": [
                {"tipo": "tabela", "titulo": "Para quem vende: da sessão ao pedido", "cabecalho": ["Etapa, sobre a anterior", "Faixa comum", "Quando cai, olhe primeiro"], "larguras": [2.3, 1.1, 4.4], "linhas": [
                    ["Sessão para produto visto", "45% a 65%", "Anúncio levando para a página inicial, produto esgotado, página lenta no celular"],
                    ["Produto visto para carrinho", "6% a 12%", "Preço, frete estimado, fotos, tabela de medidas, variação sem estoque"],
                    ["Carrinho para início do pagamento", "40% a 60%", "Cadastro obrigatório, cupom que não aplica, frete que aparece alto só agora"],
                    ["Início do pagamento para pedido", "45% a 70%", "Pix, parcelamento, cartão recusado, antifraude, erro de página no celular"],
                ]},
                {"tipo": "tabela", "titulo": "Para quem capta: do clique à venda", "cabecalho": ["Etapa, sobre a anterior", "Faixa comum", "Quando cai, olhe primeiro"], "larguras": [2.3, 1.1, 4.4], "linhas": [
                    ["Clique para lead (formulário ou conversa)", "8% a 30%", "Formulário com campo demais, WhatsApp que demora a abrir, promessa diferente da página"],
                    ["Lead para lead qualificado", "30% a 60%", "Anúncio que promete grátis, público largo demais, falta de pergunta de filtro"],
                    ["Qualificado para venda", "10% a 30%", "Tempo até o primeiro contato, roteiro do comercial, proposta, preço"],
                ], "nota": "Faixas comuns só para orientar. A régua melhor é a sua própria média dos últimos 90 dias, no mesmo aparelho e na mesma origem."},
                {"tipo": "nota", "titulo": "A conta que mostra o tamanho do problema", "texto": "Pedidos perdidos = pessoas que chegaram à etapa × (taxa de antes − taxa de agora). Se 400 pessoas começaram o pagamento e a taxa caiu de 60% para 41%, foram 76 pedidos a menos no período. Com ticket de R$ 189, são R$ 14,4 mil. É esse número que decide o que corrigir primeiro."},
                {"tipo": "lista", "titulo": "Onde está cada número", "itens": [
                    "Sessões e etapas do site: no GA4 ou nas estatísticas da plataforma da loja.",
                    "Pedidos: no painel da loja, que é a fonte da verdade quando o GA4 e a loja discordam.",
                    "Leads qualificados e vendas: no CRM ou na planilha do comercial, com a origem de cada lead.",
                    "CPM, CTR e CPA: no gerenciador de anúncios ou no dashboard Desempenho.",
                ]},
            ],
        },
    ],
    "passos_titulo": "Seis etapas, do número ao conserto",
    "passos_intro": "As três primeiras cabem num dia e dizem onde está o problema. A quarta mostra o que é. As duas últimas consertam e provam que o conserto funcionou. Não pule a quarta: é nela que a causa aparece.",
    "fluxo": ["Montar o funil", "Achar a queda", "Isolar o recorte", "Comprar como cliente", "Corrigir um atrito", "Medir de novo"],
    "passos": [
        {
            "titulo": "Montar o funil com dois períodos",
            "oque": "Conte quantas pessoas passaram por cada etapa no período atual e num período anterior do mesmo tamanho. Sem a comparação, uma taxa de 45% não diz se está boa ou ruim.",
            "como": [
                "Escolha 14 dias contra os 14 anteriores, começando no mesmo dia da semana. Se um dos períodos tem data comercial, compare com o mesmo período do ano passado.",
                "Para quem vende: sessões, produto visto, carrinho, início do pagamento e pedido. No GA4, são os eventos view_item, add_to_cart, begin_checkout e purchase.",
                "Para quem capta: cliques no link, leads (formulário enviado ou conversa iniciada), leads qualificados e vendas, estes dois do CRM ou da planilha do comercial.",
                "Calcule a taxa de cada etapa sobre a anterior, nos dois períodos, lado a lado.",
            ],
            "pronto": "você tem uma tabela com cada etapa, o número de pessoas e a taxa sobre a anterior, nos dois períodos.",
            "plataforma": "o Analista de funil, em Agentes, monta essa tabela a partir do GA4 e aponta a maior queda. Ele roda com o GA4 conectado, que está chegando em Administração › Integrações. Até lá, use o relatório da loja ou do formulário.",
        },
        {
            "titulo": "Achar a etapa que caiu",
            "oque": "Compare as taxas e fique com a etapa que mais caiu em relação a ela mesma. Uma etapa que vai de 10% para 9% caiu 10%; uma que vai de 60% para 41% caiu 32%. A segunda é a suspeita.",
            "como": [
                "Calcule a variação de cada taxa: taxa de agora dividida pela de antes, menos 1.",
                "Ignore variação em etapa com pouco volume: com menos de 50 pedidos no período, oscilar 10% é normal.",
                "Use a conta da seção 02 para dizer quantos pedidos (ou vendas) a queda custou.",
                "Antes de seguir, confirme na mídia que o problema é mesmo depois do clique: CPM e CTR estáveis, CPA subindo.",
            ],
            "pronto": "você escolheu uma etapa e sabe quanto ela custou no período, em pedidos e em reais.",
            "atencao": "Medição quebrada parece queda de funil. Se um evento parou de disparar depois de uma atualização do tema, a etapa \"cai\" sem nenhum cliente a menos. Confira se os pedidos da loja (ou os leads no CRM) caíram também antes de culpar a página.",
            "plataforma": "Inteligência › Dashboards › Desempenho, na visão Mídia, mostra CPM e CTR por campanha. Se ficaram estáveis, o problema está mesmo depois do clique.",
        },
        {
            "titulo": "Isolar o recorte que caiu",
            "oque": "Quase nenhuma queda é da loja toda. Corte a etapa suspeita em pedaços até achar onde ela se concentra: é o recorte que aponta a causa.",
            "como": [
                "Por aparelho: celular e computador e, no celular, iPhone e Android. Mais de 75% das sessões de uma loja de moda vêm do celular.",
                "Por produto ou categoria: a queda está num produto (estoque, preço, foto) ou em todos?",
                "Por origem: Meta, Google, orgânico, e-mail. Queda só numa origem costuma ser promessa do anúncio diferente da página.",
                "Por meio de pagamento, quando a etapa é o pagamento. Se a queda é igual em todos os recortes, procure o que mudou na loja inteira no dia em que ela começou.",
            ],
            "pronto": "você escreveu a queda numa frase: \"a etapa X caiu no recorte Y desde o dia Z\".",
            "plataforma": "o Analista de e-commerce, em Agentes, separa a loja por produto, funil e canal. Ele roda com a loja conectada; a Nuvemshop está chegando em Administração › Integrações.",
        },
        {
            "titulo": "Comprar como cliente",
            "oque": "Com o recorte em mãos, faça a jornada que o cliente faz, no aparelho e na origem que caíram. Relatório diz onde; só a compra de teste mostra o quê.",
            "como": [
                "Comece pelo anúncio (ou pelo link com as UTMs da campanha), não pela página inicial.",
                "Vá até o pagamento aprovado, com Pix e com cartão. Cancele o pedido depois.",
                "Anote cada atrito com print e com o tempo que levou: página que demora, campo que não aceita o dado, frete que muda, botão que não responde.",
                "Para quem capta: preencha o formulário ou mande a mensagem e cronometre quanto tempo a empresa leva para responder.",
            ],
            "pronto": "você tem uma lista de atritos com print, do que trava mais gente para o que trava menos.",
            "dica": "Peça para alguém de fora do time fazer a compra enquanto você só olha. Quem montou a loja não enxerga o atrito: já sabe onde clicar.",
            "plataforma": "a Checagem de página de destino, em Conhecimento, tem dezenove pontos para revisar durante a compra.",
        },
        {
            "titulo": "Corrigir o maior atrito",
            "oque": "Corrija uma coisa só: a que trava mais gente e você consegue mudar mais rápido. Cinco correções de uma vez deixam a página melhor e você sem saber qual delas funcionou.",
            "como": [
                "Ordene os atritos por gente travada (o recorte da etapa 3) e por esforço para corrigir.",
                "Corrija o primeiro da lista e anote a data e a hora em que a mudança entrou no ar.",
                "Até medir, não mude mais nada na página nem nas campanhas que mandam tráfego para ela.",
            ],
            "pronto": "a correção está no ar, com a data anotada, e nada mais mudou junto.",
        },
        {
            "titulo": "Medir de novo em sete dias",
            "oque": "Compare a etapa corrigida, no mesmo recorte, nos sete dias depois da mudança contra os sete dias antes. É a prova de que o problema era aquele.",
            "como": [
                "Se a taxa voltou para perto da média de antes da queda, registre a causa e passe ao próximo atrito. Se não voltou, desfaça a mudança ou volte à etapa 3 com outro recorte.",
                "Confira também o CPA das campanhas que mandam tráfego para a página: ele deve cair junto, sem nenhuma mudança na mídia.",
            ],
            "pronto": "a taxa da etapa foi medida antes e depois, e a decisão (manter, desfazer, próximo atrito) está registrada.",
            "dica": "Guarde cada revisão numa linha: data, etapa, recorte, causa, correção e resultado. Em seis meses, essa lista é o manual de tudo que já quebrou na sua loja.",
            "plataforma": "Inteligência › Relatórios: agende um relatório para sete dias depois da correção, com o CPA das campanhas que levam à página.",
        },
    ],
    "exemplo": {
        "titulo": "O Pix que sumiu no iPhone da Loja Brisa",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "No começo de outubro, o CPA da Meta na Brisa subiu de R$ 56 para R$ 83 em duas semanas. CPM e CTR estavam iguais. O gestor de mídia trocou dois criativos e cortou a verba do público frio; o custo não se mexeu. Na reunião, a sócia perguntou se alguém tinha feito uma compra no site naquela semana. Ninguém tinha.",
            "O funil respondeu em meia hora. Todas as etapas estavam estáveis menos uma: do início do pagamento ao pedido, a taxa caiu de 60% para 41%. No recorte por aparelho, computador e Android quase não mudaram; no iPhone, a etapa foi de 58% para 15%. A queda começou em 30 de setembro, o dia em que a loja trocou o intermediador de pagamento para pagar uma taxa menor no cartão.",
        ],
        "tabelas": [
            {
                "titulo": "O funil, 14 dias antes e 14 dias depois da queda",
                "cabecalho": ["Etapa", "16/9 a 29/9", "Taxa", "30/9 a 13/10", "Taxa", "Variação"],
                "linhas": [
                    ["Sessões", "14.000", "", "13.800", "", ""],
                    ["Produto visto", "8.120", "58,0%", "7.990", "57,9%", "0%"],
                    ["Carrinho", "812", "10,0%", "795", "9,9%", "-1%"],
                    ["Início do pagamento", "410", "50,5%", "398", "50,1%", "-1%"],
                    ["**Pedido**", "**246**", "**60,0%**", "**164**", "**41,2%**", "**-31%**"],
                    ["Conversão geral", "", "1,76%", "", "1,19%", "-32%"],
                ],
                "larguras": [2.4, 1.3, 1, 1.4, 1, 1.1],
                "numericas": (1, 2, 3, 4, 5),
                "total": True,
            },
            {
                "cabecalho": ["Do pagamento ao pedido, por aparelho", "Pagamentos iniciados, depois", "Taxa antes", "Taxa depois"],
                "linhas": [
                    ["Computador", "88", "66%", "65%"],
                    ["Celular Android", "151", "59%", "55%"],
                    ["**Celular iPhone**", "**159**", "**58%**", "**15%**"],
                ],
                "larguras": [2.4, 2.2, 1.4, 1.4],
                "numericas": (1, 2, 3),
                "nota": "Na compra de teste num iPhone, o código do Pix abria numa janela nova que o Safari bloqueava. Quem escolhia Pix via uma tela em branco e desistia. No computador e no Android, a janela abria normalmente.",
            },
        ],
        "numeros": [("75", "pedidos perdidos em 14 dias, R$ 14,2 mil"), ("15%", "do pagamento ao pedido no iPhone, eram 58%"), ("59%", "a etapa inteira, sete dias depois da correção")],
        "desfecho": "Em 15 de outubro, o intermediador passou a mostrar o Pix na mesma página, sem janela nova. Nos sete dias seguintes, a etapa voltou a 59% e o CPA da Meta, a R$ 58, sem nenhuma mudança na mídia. Os dois criativos trocados no susto voltaram ao ar. Desde então, toda mudança no pagamento passa por uma compra de teste no iPhone e outra no Android antes de ir ao ar.",
    },
    "checklist_intro": "Use no dia da revisão e de novo na medida de sete dias depois.",
    "checklist": [
        {"titulo": "Funil medido", "itens": ["Dois períodos do mesmo tamanho, começando no mesmo dia da semana", "Taxa de cada etapa sobre a anterior", "Pedidos da loja conferidos contra os eventos"]},
        {"titulo": "Queda isolada", "itens": ["Etapa que mais caiu escolhida", "Custo da queda em pedidos e em reais", "Recorte por aparelho, produto e origem", "CPM e CTR confirmados estáveis"]},
        {"titulo": "Compra de teste", "itens": ["Feita a partir do anúncio, no aparelho do recorte", "Pix e cartão até o pagamento aprovado", "Atritos anotados com print"]},
        {"titulo": "Correção e prova", "itens": ["Um atrito corrigido por vez", "Data e hora da mudança anotadas", "Sete dias medidos sem outra mudança", "Resultado registrado na lista de revisões"]},
    ],
    "erros": [
        {"erro": "Mexer na mídia quando o problema é a loja", "porque": "Criativo e público novos reiniciam o aprendizado e o buraco depois do clique continua lá.", "faca": "Com CPM e CTR estáveis e CPA subindo, olhe o funil antes de tocar na campanha."},
        {"erro": "Olhar só a conversão geral", "porque": "Uma queda forte numa etapa some na média das outras, e o número geral só diz que algo piorou.", "faca": "Calcule a taxa de cada etapa sobre a anterior e compare etapa com etapa."},
        {"erro": "Testar no computador do escritório", "porque": "Três de cada quatro clientes compram pelo celular, e os erros de página quase sempre aparecem lá.", "faca": "Faça a compra de teste no aparelho do recorte que caiu, a partir do anúncio."},
        {"erro": "Corrigir cinco coisas de uma vez", "porque": "A taxa volta (ou não) e ninguém sabe qual mudança foi responsável.", "faca": "Um atrito por vez, com a data anotada e sete dias de medida antes do próximo."},
        {"erro": "Contar lead em vez de lead qualificado", "porque": "O anúncio que traz o lead mais barato pode trazer o que nunca compra, e o funil parece bom até a venda.", "faca": "Leve o funil até a venda, com o CRM ou a planilha do comercial, e compare o custo por lead qualificado."},
    ],
    "plataforma": [
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Desempenho, na visão Mídia, confirma que CPM e CTR ficaram estáveis; na visão Aquisição, mostra a taxa de conversão de cada campanha, do clique ao resultado."},
        {"onde": "Início", "oque": "Os achados avisam quando o CPA de uma campanha sai do normal, já com a leitura da IA. É o primeiro sinal para abrir o funil."},
        {"onde": "Agentes", "oque": "O Analista de funil lê o funil do GA4 e aponta a maior queda; o Analista de e-commerce separa a loja por produto e canal. O primeiro precisa do GA4 conectado e o segundo, da loja."},
        {"onde": "Inteligência › Relatórios", "oque": "Agende a leitura de sete dias depois da correção e receba por e-mail."},
        {"onde": "Conhecimento", "oque": "A Checagem de página de destino é o roteiro da compra de teste; a Convenção de UTM garante que a origem de cada pedido apareça no recorte."},
    ],
    "plataforma_fecho": "Hoje a The Growth lê a Meta Ads. O funil do site e da loja entra com GA4 e Nuvemshop, que estão chegando em Administração › Integrações; até lá, monte a tabela da etapa 1 com o relatório da sua loja.",
    "relacionados": ["a3", "analise-performance", "experimentos", "a5", "estruturacao-midia"],
}
