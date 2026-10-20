"""O que se repete entre documentos: os momentos da empresa e as empresas dos exemplos.

As empresas são fictícias e todo número dos exemplos é ilustrativo (o PDF diz "dados ilustrativos").
"""

# Os três momentos da empresa, os mesmos do Modelo de organograma: todo documento usa estes nomes.
MOMENTOS = {
    "comecando": {
        "etapa": "Momento 1",
        "nome": "Começando",
        "sinal": "Até R$ 10 mil por mês em mídia. Uma ou duas pessoas cuidam de tudo, com ajuda de parceiros.",
    },
    "crescendo": {
        "etapa": "Momento 2",
        "nome": "Crescendo",
        "sinal": "De R$ 10 mil a R$ 80 mil por mês em mídia, investimento constante e um time de 3 a 6 pessoas.",
    },
    "estruturado": {
        "etapa": "Momento 3",
        "nome": "Estruturado",
        "sinal": "Mais de R$ 80 mil por mês, várias frentes (marcas, lojas, unidades) e áreas com metas próprias.",
    },
}


def momentos(uso: dict, destaque=()):
    """Os três cartões de momento com o uso do documento em cada um. `destaque` = onde ele mais rende."""
    return [MOMENTOS[k] | {"uso": uso[k], "destaque": k in destaque} for k in ("comecando", "crescendo", "estruturado")]


# As empresas dos exemplos.
BRISA = "Loja Brisa, moda feminina"
BRISA_CONTEXTO = "Loja virtual na Nuvemshop, ticket médio de R$ 189, R$ 30 mil por mês em Meta Ads e Google Ads, time de 4 pessoas."
VITTA = "Clínica Vitta, odontologia"
VITTA_CONTEXTO = "Duas unidades em Campinas, agenda pelo WhatsApp, R$ 12 mil por mês em Meta Ads, uma gerente de marketing e uma agência."
NEXO = "Nexo, software de gestão para academias"
NEXO_CONTEXTO = "Venda B2B com demonstração, ciclo de 30 dias, R$ 45 mil por mês em Google Ads e LinkedIn Ads, time de 6 pessoas."
