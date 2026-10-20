from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos

CAMPOS = [
    ("Nome da campanha", "[Plataforma | Objetivo | Público, como na Convenção de UTM]"),
    ("Objetivo de negócio", "[O que a empresa ganha: vender o produto X, encher a agenda da unidade Y]"),
    ("Meta", "[Resultado, custo máximo por resultado e prazo. Ex.: 120 agendamentos a até R$ 60 em 30 dias]"),
    ("Verba", "[Total e por dia, por plataforma]"),
    ("Público", "[Quem é, o que já sabe sobre você, o que impede a compra hoje]"),
    ("Oferta", "[O que a pessoa ganha, condição, prazo, garantia]"),
    ("Mensagem principal", "[Uma frase. Se precisar de duas, a oferta ainda não está clara]"),
    ("Provas", "[Depoimentos, números, selos, antes e depois quando o setor permite]"),
    ("Formatos", "[Feed, Stories, Reels, pesquisa, display, e-mail, WhatsApp, com as medidas]"),
    ("Página de destino", "[Endereço, ou o que a página precisa ter]"),
    ("Medição", "[Evento de conversão, UTMs, onde o resultado vai aparecer]"),
    ("Restrições", "[Termos proibidos, regras do setor e da plataforma, prazos de aprovação]"),
    ("Referências", "[Anúncios e páginas que servem de exemplo, e o que copiar de cada um]"),
    ("Responsáveis e prazos", "[Quem aprova, quem produz, data de entrega das peças e de subida]"),
]

DOC = {
    "id": "briefing",
    "arquivo": "briefing-de-campanha.docx",
    "tipo": "Modelo",
    "area": "Campanhas",
    "titulo": "Briefing de campanha",
    "pergunta": "O que escrever antes de pedir criativo, texto ou página, para a peça voltar certa na primeira vez?",
    "meta": [("Tempo", "30 minutos por campanha"), ("Para quem", "Quem pede a campanha e quem produz"), ("No fim você tem", "Uma página que criação, texto e mídia leem igual")],
    "resumo": "Briefing é o pedido por escrito. Quando ele falta, a designer adivinha a oferta, o redator adivinha o público e a mídia descobre o objetivo depois que a peça já está pronta. Cada adivinhação vira uma rodada de ajuste.",
    "porque": [
        "Quase toda peça refeita tem a mesma origem: o pedido foi feito por áudio, numa conversa de corredor ou numa mensagem de três linhas. Ninguém errou de propósito; cada pessoa preencheu as lacunas com o que achava.",
        "Este modelo cabe numa página e responde, antes de qualquer pessoa abrir o Figma, às perguntas que sempre voltam: para quem é, o que estamos oferecendo, como vamos saber se deu certo e até quando precisa ficar pronto. A primeira parte explica como preencher; o modelo em branco está na última página.",
    ],
    "momento": {
        "titulo": "Sempre que alguém produz para outra pessoa",
        "texto": "Se a mesma pessoa pensa, escreve, desenha e sobe o anúncio, o briefing pode ser mental. A partir do momento em que há uma passagem de bastão, ele precisa ser escrito.",
        "estagios": momentos(
            {
                "comecando": "Use quando pedir peça a um parceiro ou freelancer: é o que evita pagar duas vezes pela mesma arte.",
                "crescendo": "Obrigatório: designer, redator e mídia trabalham em paralelo e só o briefing garante que falam da mesma oferta.",
                "estruturado": "Vira a porta de entrada da fila de criação, com prioridade e prazo definidos pela gerência.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "Peças voltam para ajuste mais de uma vez.",
            "O anúncio promete uma coisa e a página fala de outra.",
            "A designer pergunta o tamanho da peça depois de entregar.",
            "Ninguém sabe dizer, uma semana depois, qual era a meta da campanha.",
        ],
    },
    "passos_titulo": "Como preencher, campo a campo",
    "passos_intro": "Preencha na ordem: os primeiros campos definem os outros. Se um campo ficar vazio, pare e resolva antes de mandar.",
    "passos": [
        {"titulo": "Comece pelo objetivo e pela meta", "oque": "Escreva o que a empresa ganha com a campanha e como vai medir. \"Divulgar a marca\" não é objetivo; \"120 agendamentos de avaliação a até R$ 60 cada em 30 dias\" é.", "como": ["Objetivo de negócio em uma frase, com o produto ou a unidade.", "Meta com número, custo máximo e prazo.", "Verba total e por dia."], "pronto": "qualquer pessoa do time consegue dizer, lendo só esses campos, se a campanha deu certo."},
        {"titulo": "Descreva o público pelo que ele pensa", "oque": "Idade e cidade ajudam a mídia; quem escreve e desenha precisa saber o que a pessoa já sabe, o que ela teme e o que a faria agir agora.", "como": ["O que a pessoa já sabe sobre você (nada, conhece, já comprou).", "A principal objeção (preço, medo, desconfiança, tempo).", "O gatilho do momento (data, problema, oferta)."], "pronto": "o público tem uma frase sobre a objeção, não só dados demográficos."},
        {"titulo": "Feche a oferta e a mensagem", "oque": "A oferta é o que a pessoa ganha e em que condição. A mensagem principal é a oferta dita em uma frase. Se não cabe em uma frase, a oferta ainda não está clara.", "como": ["Oferta com condição e prazo reais.", "Uma frase de mensagem principal, sem adjetivo vazio.", "Provas que sustentam a promessa: depoimento, número, selo."], "pronto": "a mensagem cabe numa linha e a prova está anexada.", "dica": "Escreva a mensagem principal antes de pedir qualquer peça. Se o time discordar dela, a discussão acontece no briefing, que custa minutos, e não na peça, que custa dias."},
        {"titulo": "Liste formatos, página e medição", "oque": "A produção precisa saber exatamente o que entregar e a mídia precisa saber como medir. Peça os formatos com medida e diga para onde o clique vai.", "como": ["Formatos: feed 1080 × 1350, Stories e Reels 1080 × 1920, pesquisa, e-mail.", "Página de destino com o endereço, ou o que ela precisa ter.", "Evento de conversão e UTMs, pela Convenção de UTM."], "pronto": "a lista de peças tem medida e o link final tem UTM."},
        {"titulo": "Combine restrições, referências e prazos", "oque": "O que não pode aparecer, o que serve de inspiração e quem aprova até quando. É o campo que evita a peça perfeita que não pode ir ao ar.", "como": ["Regras do setor (saúde, finanças, bebidas) e termos proibidos.", "Duas ou três referências com o que copiar de cada uma.", "Quem aprova e as datas de entrega e de subida."], "pronto": "há um nome para aprovar e uma data para cada entrega.", "plataforma": "o agente Redator de briefing de design, em Agentes, escreve o briefing da peça a partir da campanha e do contexto da empresa; você revisa e completa."},
    ],
    "exemplo": {
        "titulo": "O briefing da campanha de clareamento da Clínica Vitta",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "A Vitta queria encher a agenda de avaliações de clareamento em novembro, mês fraco para a clínica. A primeira versão do pedido à agência foi um áudio: \"faz uma campanha de clareamento bem bonita\". Voltaram três artes com sorriso de banco de imagem e a palavra \"promoção\", que o conselho de odontologia restringe.",
            "Na segunda tentativa, a gerente preencheu o briefing. Levou 25 minutos e as peças voltaram aprovadas na primeira rodada.",
        ],
        "blocos": [
            {"tipo": "tabela", "titulo": "Os campos principais, preenchidos", "cabecalho": ["Campo", "O que a Vitta escreveu"], "larguras": [1.3, 3.7], "linhas": [
                ["Nome da campanha", "meta | agendamento | clareamento-campinas-202611"],
                ["Meta", "120 avaliações agendadas a até R$ 60 cada, de 1 a 30 de novembro"],
                ["Verba", "R$ 7.200 no mês, R$ 240 por dia, só Meta Ads"],
                ["Público", "Mulheres e homens de 25 a 45 anos, a até 8 km das unidades. Já pensaram em clarear, têm medo de sensibilidade e de preço escondido"],
                ["Oferta", "Avaliação gratuita com orçamento na hora e parcelamento em 10 vezes"],
                ["Mensagem principal", "Descubra em 20 minutos se o clareamento é para você, sem compromisso"],
                ["Provas", "Avaliação 4,9 no Google com 870 opiniões; dentista responsável com CRO no rodapé"],
                ["Restrições", "Sem \"promoção\", sem preço no anúncio, sem antes e depois de paciente"],
                ["Medição", "Conversa iniciada no WhatsApp com UTM; agendamento marcado na agenda da clínica"],
            ]},
        ],
        "desfecho": "Com a restrição do setor escrita, a agência trocou o antes e depois por um vídeo da dentista explicando a sensibilidade. Em novembro a Vitta fez 131 avaliações a R$ 55 cada; o briefing virou o ponto de partida da campanha de dezembro.",
    },
    "checklist": [
        {"titulo": "Antes de mandar", "itens": ["Meta com número, custo e prazo", "Público com a objeção principal", "Mensagem principal em uma frase", "Provas anexadas"]},
        {"titulo": "Para a produção", "itens": ["Formatos com medida", "Página de destino definida", "Restrições do setor escritas", "Referências com o que copiar de cada uma"]},
        {"titulo": "Para a mídia", "itens": ["Nome da campanha pela convenção", "Link final com UTM", "Evento de conversão combinado"]},
        {"titulo": "Responsáveis", "itens": ["Quem aprova, com nome", "Data de entrega das peças", "Data de subida da campanha"]},
    ],
    "erros": [
        {"erro": "Briefing por áudio ou mensagem solta", "porque": "Cada pessoa lembra de uma parte diferente.", "faca": "Mande o documento preenchido, mesmo quando a conversa já aconteceu."},
        {"erro": "Público só com idade e cidade", "porque": "Quem escreve não sabe o que convencer.", "faca": "Escreva o que a pessoa teme ou duvida; é disso que o texto vai tratar."},
        {"erro": "Três mensagens principais", "porque": "A peça tenta dizer tudo e não diz nada.", "faca": "Uma mensagem por campanha. As outras viram variações de teste."},
        {"erro": "Esquecer a restrição do setor", "porque": "A peça boa não pode ir ao ar e o prazo se perde.", "faca": "Preencha Restrições antes de Referências."},
        {"erro": "Sem data de aprovação", "porque": "A peça fica pronta e espera uma semana por um sim.", "faca": "Nome e data de quem aprova no próprio briefing."},
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Redator de briefing de design escreve o briefing da peça; o Redator de anúncios e mensagens escreve as variações de texto a partir dele; o Revisor de oferta aponta o que ajustar na proposta antes de produzir."},
        {"onde": "Mercado › Concorrentes", "oque": "Os anúncios ativos dos concorrentes servem de referência para o campo Referências e mostram o que o seu público já está vendo."},
        {"onde": "Inteligência › Metas", "oque": "Cadastre a meta da campanha para o Início acompanhar o ritmo desde o primeiro dia."},
        {"onde": "Conhecimento", "oque": "A Convenção de UTM dá o nome da campanha e o link; os Modelos de texto para anúncios ajudam a escrever a mensagem principal."},
    ],
    "relacionados": ["a4", "a5", "planejamento-campanhas", "a3"],
    "modelo": [
        {
            "eyebrow": "Modelo para preencher",
            "titulo": "Briefing de campanha",
            "intro": "Apague o texto entre colchetes e escreva por cima. Uma campanha por briefing.",
            "blocos": [{"tipo": "preencher", "campos": CAMPOS}],
        }
    ],
}
