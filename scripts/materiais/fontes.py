"""Fontes da marca nos PDFs: Poppins (títulos e números) e Geist (texto), embutidas no arquivo.

Saem dos mesmos pacotes do app (`@fontsource/poppins` e `@fontsource-variable/geist`, em node_modules): o WOFF2 vira
TTF estático numa pasta de cache (`scripts/materiais/.fontes`, fora do git) e o reportlab embute o subconjunto usado.
Rode `npm install` antes. DOCX e XLSX não usam estas fontes: usam Arial, que o Word, o Pages, o Numbers e o Google
Docs já têm (a Inter do DOCX fazia o Pages reclamar).
"""

from pathlib import Path

from marca import RAIZ

CACHE = Path(__file__).resolve().parent / ".fontes"
POPPINS = RAIZ / "node_modules/@fontsource/poppins/files"
GEIST = RAIZ / "node_modules/@fontsource-variable/geist/files"

# nome no reportlab → (origem, peso)
FONTES = {
    "Poppins": ("poppins", 400),
    "Poppins-Medium": ("poppins", 500),
    "Poppins-SemiBold": ("poppins", 600),
    "Geist": ("geist", 400),
    "Geist-Medium": ("geist", 500),
    "Geist-SemiBold": ("geist", 600),
    "Geist-Bold": ("geist", 700),
}


def _ttf(nome: str, origem: str, peso: int) -> Path:
    destino = CACHE / f"{nome}.ttf"
    if destino.exists():
        return destino
    from fontTools.ttLib import TTFont

    CACHE.mkdir(exist_ok=True)
    if origem == "poppins":
        f = TTFont(POPPINS / f"poppins-latin-{peso}-normal.woff2")
    else:
        from fontTools.varLib.instancer import instantiateVariableFont

        f = instantiateVariableFont(TTFont(GEIST / "geist-latin-wght-normal.woff2"), {"wght": peso})
    # Cada peso com nome próprio: com o nome da fonte variável ("Geist-Regular") em todos, o PDF embute um só e o
    # negrito some.
    estilo = nome.split("-")[1] if "-" in nome else "Regular"
    familia = nome.split("-")[0]
    for rec in f["name"].names:
        if rec.nameID in (1, 16):
            rec.string = familia if estilo == "Regular" else f"{familia} {estilo}"
        elif rec.nameID in (2, 17):
            rec.string = "Regular"
        elif rec.nameID == 4:
            rec.string = f"{familia} {estilo}"
        elif rec.nameID == 6:
            rec.string = nome if "-" in nome else f"{nome}-Regular"
    f.flavor = None
    f.save(destino)
    return destino


_registradas = False


def registrar():
    """Registra as fontes no reportlab (uma vez) e as famílias, para <b> funcionar nos parágrafos."""
    global _registradas
    if _registradas:
        return
    from reportlab.lib.fonts import addMapping
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    for nome, (origem, peso) in FONTES.items():
        pdfmetrics.registerFont(TTFont(nome, str(_ttf(nome, origem, peso))))
    addMapping("Geist", 0, 0, "Geist")
    addMapping("Geist", 1, 0, "Geist-SemiBold")
    addMapping("Geist", 0, 1, "Geist")
    addMapping("Geist", 1, 1, "Geist-SemiBold")
    addMapping("Poppins", 0, 0, "Poppins")
    addMapping("Poppins", 1, 0, "Poppins-SemiBold")
    addMapping("Poppins", 0, 1, "Poppins")
    addMapping("Poppins", 1, 1, "Poppins-SemiBold")
    _registradas = True
