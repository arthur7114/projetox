"""O POP em DOCX, para os modelos que a pessoa preenche (PD-157).

Mesma estrutura do PDF (`pop_pdf.py`): capa no oceano com a pergunta, em que momento usar, passo a passo, exemplo
preenchido, checklist, erros comuns, como fazer na The Growth e, no fim, o modelo para preencher. Arial em tudo (texto,
títulos, tabelas e o padrão do documento), porque Word, Pages e Google Docs já têm: a Inter fazia o Pages avisar
"fonte não instalada". O logotipo é o vetor de `marca.py`, rasterizado em alta resolução.

O texto fica em `conteudo/` (módulos com DOC cujo arquivo termina em .docx).
"""

import importlib
import pkgutil
import re

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

import conteudo
from marca import (
    AMBAR,
    AREA,
    AZUL,
    BRANCO,
    CIANO,
    CIANO_600,
    MARCA,
    NEVOA_50,
    NEVOA_100,
    NEVOA_200,
    NEVOA_250,
    NEVOA_500,
    NEVOA_600,
    OCEANO,
    OCEANO_700,
    RODAPE,
    SAIDA,
    VERDE,
    VERMELHO,
)

FONTE = "Arial"
CAIXA = "□"  # □, existe na Arial
LARGURA_CM = 16.6


def _cor(hexa: str) -> RGBColor:
    return RGBColor.from_string(hexa)


def _rfonts(rpr):
    """Arial em todos os alfabetos, sem herdar a fonte do tema (Calibri, Cambria)."""
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.insert(0, rf)
    for k in list(rf.attrib):
        del rf.attrib[k]
    for k in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(k), FONTE)


def _fonte_run(r):
    _rfonts(r._r.get_or_add_rPr())


def _logotipo(branco: bool) -> str:
    """PNG do logotipo vetorial, com fundo transparente (cache em .fontes)."""
    from fontes import CACHE

    destino = CACHE / f"logotipo-{'branco' if branco else 'preto'}.png"
    if destino.exists():
        return str(destino)
    import pymupdf
    from reportlab.pdfgen import canvas as rl_canvas

    from marca import desenhar_logotipo

    CACHE.mkdir(exist_ok=True)
    pdf = CACHE / "logotipo.pdf"
    c = rl_canvas.Canvas(str(pdf), pagesize=(200, 24.6))
    desenhar_logotipo(c, 0, 0, 200, cor_letras=(1, 1, 1) if branco else (0, 0, 0), cor_barras=BRANCO if branco else None)
    c.save()
    pg = pymupdf.open(pdf)[0]
    pg.get_pixmap(matrix=pymupdf.Matrix(8, 8), alpha=True).save(destino)
    return str(destino)


def _sombra(celula, hexa):
    tc = celula._tc.get_or_add_tcPr()
    for velho in tc.findall(qn("w:shd")):
        tc.remove(velho)
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hexa)
    tc.append(shd)


def _bordas(tabela, cor=NEVOA_200, tamanho=4, quais=("top", "bottom", "insideH")):
    tblPr = tabela._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for lado in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{lado}")
        if lado in quais:
            e.set(qn("w:val"), "single")
            e.set(qn("w:sz"), str(tamanho))
            e.set(qn("w:color"), cor)
        else:
            e.set(qn("w:val"), "nil")
        b.append(e)
    tblPr.append(b)


def _borda_celula(celula, lado, cor, tamanho=18):
    tc = celula._tc.get_or_add_tcPr()
    bs = tc.find(qn("w:tcBorders"))
    if bs is None:
        bs = OxmlElement("w:tcBorders")
        tc.append(bs)
    e = OxmlElement(f"w:{lado}")
    e.set(qn("w:val"), "single")
    e.set(qn("w:sz"), str(tamanho))
    e.set(qn("w:color"), cor)
    bs.append(e)


def _margens_celula(celula, cima=110, baixo=110, esq=160, dir_=160):
    tc = celula._tc.get_or_add_tcPr()
    m = OxmlElement("w:tcMar")
    for lado, v in (("top", cima), ("left", esq), ("bottom", baixo), ("right", dir_)):
        e = OxmlElement(f"w:{lado}")
        e.set(qn("w:w"), str(v))
        e.set(qn("w:type"), "dxa")
        m.append(e)
    tc.append(m)


def _larguras(tabela, cms):
    tabela.autofit = False
    for row in tabela.rows:
        for i, w in enumerate(cms):
            row.cells[i].width = Cm(w)


def _nao_quebrar_linhas(tabela):
    for row in tabela.rows:
        trPr = row._tr.get_or_add_trPr()
        e = OxmlElement("w:cantSplit")
        e.set(qn("w:val"), "true")
        trPr.append(e)


# ─── Texto ──────────────────────────────────────────────────────────────────────────────────────────────────


def _runs(par, texto, cor=OCEANO_700, tamanho=10, negrito=False):
    """Escreve `texto` no parágrafo, com **negrito**."""
    for i, parte in enumerate(re.split(r"\*\*(.+?)\*\*", texto)):
        if not parte:
            continue
        r = par.add_run(parte)
        r.font.size = Pt(tamanho)
        r.font.color.rgb = _cor(cor)
        r.font.bold = negrito or (i % 2 == 1)
        _fonte_run(r)
    return par


def _formatar(p, depois, antes, linha=1.25):
    pf = p.paragraph_format
    pf.space_after = Pt(depois)
    pf.space_before = Pt(antes)
    pf.line_spacing = linha


def _par(alvo, texto="", cor=OCEANO_700, tamanho=10, negrito=False, depois=5, antes=0):
    p = alvo.add_paragraph()
    _formatar(p, depois, antes)
    if texto:
        _runs(p, texto, cor, tamanho, negrito)
    return p


def _celula_par(celula, texto, cor=OCEANO_700, tamanho=10, negrito=False, depois=3, antes=0):
    """Escreve na célula, reaproveitando o parágrafo vazio (sem nenhum run) que toda célula traz."""
    ps = celula.paragraphs
    if len(ps) == 1 and not ps[0]._p.findall(qn("w:r")):
        p = ps[0]
    else:
        p = celula.add_paragraph()
    _formatar(p, depois, antes, 1.2)
    _runs(p, texto, cor, tamanho, negrito)
    return p


def _rotulo(alvo, texto, cor=AZUL, depois=2):
    return _par(alvo, texto.upper(), cor=cor, tamanho=7.5, negrito=True, depois=depois)


def _marcador(alvo, texto, simbolo="•", cor_simbolo=AZUL, tamanho=10, recuo=0.55):
    p = alvo.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Cm(recuo)
    pf.first_line_indent = Cm(-recuo)
    _formatar(p, 3, 0, 1.2)
    pf.tab_stops.add_tab_stop(Cm(recuo))
    r = p.add_run(simbolo + "\t")
    r.font.color.rgb = _cor(cor_simbolo)
    r.font.size = Pt(tamanho)
    r.font.bold = True
    _fonte_run(r)
    _runs(p, texto, tamanho=tamanho)
    return p


def _quebra(d):
    d.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


# ─── Blocos ─────────────────────────────────────────────────────────────────────────────────────────────────


def _secao(d, n, eyebrow, titulo, intro=None):
    r = _rotulo(d, f"{n:02d} · {eyebrow}")
    r.paragraph_format.space_before = Pt(16)
    r.paragraph_format.keep_with_next = True
    p = _par(d, titulo, cor=OCEANO, tamanho=17, depois=6)
    p.paragraph_format.keep_with_next = True
    for t in intro if isinstance(intro, list) else ([intro] if intro else []):
        _par(d, t)


def _caixa(d, cor_borda=AZUL, fundo=NEVOA_50):
    t = d.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    _bordas(t, quais=())
    cel = t.rows[0].cells[0]
    _sombra(cel, fundo)
    _borda_celula(cel, "left", cor_borda, 24)
    _margens_celula(cel, 120, 120, 220, 200)
    _larguras(t, [LARGURA_CM])
    return cel


def _nota(d, titulo, texto, tom="dica"):
    cor = {"dica": AZUL, "atencao": AMBAR, "exemplo": CIANO_600}.get(tom, AZUL)
    cel = _caixa(d, cor)
    _celula_par(cel, titulo.upper(), cor=cor, tamanho=7.5, negrito=True, depois=2)
    for t in texto if isinstance(texto, list) else [texto]:
        _celula_par(cel, t, tamanho=9.5)
    _par(d, depois=2)


def _tabela(d, cabecalho, linhas, larguras=None, numericas=(), total=False):
    t = d.add_table(rows=1, cols=len(cabecalho))
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    _bordas(t, quais=("bottom", "insideH"))
    for i, c in enumerate(cabecalho):
        cel = t.rows[0].cells[i]
        _sombra(cel, OCEANO)
        _margens_celula(cel, 80, 80, 110, 110)
        p = _celula_par(cel, c, cor=BRANCO, tamanho=8.5, negrito=True, depois=0)
        if i in numericas:
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for k, linha in enumerate(linhas):
        cells = t.add_row().cells
        ultimo = total and k == len(linhas) - 1
        for i, v in enumerate(linha):
            _margens_celula(cells[i], 70, 70, 110, 110)
            if ultimo:
                _sombra(cells[i], NEVOA_100)
            p = _celula_par(cells[i], str(v), tamanho=9, negrito=ultimo, depois=0)
            if i in numericas:
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    trPr = t.rows[0]._tr.get_or_add_trPr()
    h = OxmlElement("w:tblHeader")
    h.set(qn("w:val"), "true")
    trPr.append(h)
    _nao_quebrar_linhas(t)
    if larguras:
        tot = sum(larguras)
        _larguras(t, [LARGURA_CM * w / tot for w in larguras])
    _par(d, depois=2)
    return t


def _preencher(d, titulo, campos, instrucao=None):
    """O modelo para preencher: campo à esquerda, na névoa; à direita, a dica entre colchetes."""
    if titulo:
        p = _par(d, titulo, cor=OCEANO, tamanho=12, negrito=True, depois=3, antes=8)
        p.paragraph_format.keep_with_next = True
    if instrucao:
        _par(d, instrucao, cor=NEVOA_600, tamanho=9)
    t = d.add_table(rows=0, cols=2)
    _bordas(t, cor=NEVOA_200, quais=("top", "bottom", "insideH", "left", "right", "insideV"))
    for campo, dica in campos:
        cells = t.add_row().cells
        _sombra(cells[0], NEVOA_100)
        _margens_celula(cells[0], 100, 100, 140, 140)
        _margens_celula(cells[1], 100, 330, 140, 140)
        _celula_par(cells[0], campo, cor=OCEANO, tamanho=9.5, negrito=True, depois=0)
        _celula_par(cells[1], dica, cor=NEVOA_500, tamanho=9.5, depois=0)
    _nao_quebrar_linhas(t)
    _larguras(t, [4.6, LARGURA_CM - 4.6])
    _par(d, depois=2)


def _copiar(d, titulo, linhas):
    t = d.add_table(rows=1, cols=1)
    _bordas(t, cor=NEVOA_250, tamanho=6, quais=("top", "bottom", "left", "right"))
    cel = t.rows[0].cells[0]
    _margens_celula(cel, 160, 160, 220, 220)
    _celula_par(cel, titulo.upper(), cor=AZUL, tamanho=7.5, negrito=True, depois=4)
    for ln in linhas:
        _celula_par(cel, ln if ln else " ", tamanho=9.5, depois=2)
    _larguras(t, [LARGURA_CM])
    _par(d, depois=2)


def _estagios(d, estagios):
    t = d.add_table(rows=1, cols=len(estagios))
    _bordas(t, cor=BRANCO, tamanho=24, quais=("insideV",))
    for i, e in enumerate(estagios):
        cel = t.rows[0].cells[i]
        ativo = e.get("destaque")
        _sombra(cel, OCEANO if ativo else NEVOA_50)
        _margens_celula(cel, 140, 160, 160, 160)
        _celula_par(cel, ("É aqui" if ativo else e["etapa"]).upper(), cor=CIANO if ativo else AZUL, tamanho=7.5, negrito=True, depois=3)
        _celula_par(cel, e["nome"], cor=BRANCO if ativo else OCEANO, tamanho=11, negrito=True, depois=3)
        _celula_par(cel, e["sinal"], cor=NEVOA_250 if ativo else OCEANO_700, tamanho=8.5, depois=5)
        if e.get("uso"):
            _celula_par(cel, e["uso"], cor=BRANCO if ativo else OCEANO_700, tamanho=8.5, depois=0)
    _nao_quebrar_linhas(t)
    _larguras(t, [LARGURA_CM / len(estagios)] * len(estagios))
    _par(d, depois=2)


def _cartoes(d, itens, por_linha=2):
    linhas = [itens[i : i + por_linha] for i in range(0, len(itens), por_linha)]
    t = d.add_table(rows=len(linhas), cols=por_linha)
    _bordas(t, cor=BRANCO, tamanho=24, quais=("insideH", "insideV"))
    for r, linha in enumerate(linhas):
        for c in range(por_linha):
            if c >= len(linha):
                continue
            cel, it = t.rows[r].cells[c], linha[c]
            _sombra(cel, NEVOA_50)
            _margens_celula(cel, 130, 140, 160, 160)
            if it.get("rotulo"):
                _celula_par(cel, it["rotulo"].upper(), cor=AZUL, tamanho=7.5, negrito=True, depois=2)
            _celula_par(cel, it["titulo"], cor=OCEANO, tamanho=10.5, negrito=True, depois=3)
            for tx in it["texto"] if isinstance(it["texto"], list) else [it["texto"]]:
                _celula_par(cel, tx, tamanho=9, depois=3)
            for item in it.get("itens", []):
                _celula_par(cel, "• " + item, tamanho=9, depois=2)
    _nao_quebrar_linhas(t)
    _larguras(t, [LARGURA_CM / por_linha] * por_linha)
    _par(d, depois=2)


def _bloco(d, b):
    tipo = b["tipo"]
    if tipo == "paragrafos":
        for t in b["texto"] if isinstance(b["texto"], list) else [b["texto"]]:
            _par(d, t)
    elif tipo == "lead":
        _par(d, b["texto"], cor=OCEANO, tamanho=12, depois=6)
    elif tipo == "subtitulo":
        p = _par(d, b["texto"], cor=OCEANO, tamanho=12, negrito=True, antes=8, depois=3)
        p.paragraph_format.keep_with_next = True
    elif tipo == "lista":
        if b.get("titulo"):
            p = _par(d, b["titulo"], cor=OCEANO, tamanho=10.5, negrito=True, depois=2)
            p.paragraph_format.keep_with_next = True
        for i in b["itens"]:
            _marcador(d, i)
    elif tipo == "tabela":
        if b.get("titulo"):
            p = _par(d, b["titulo"], cor=OCEANO, tamanho=10.5, negrito=True, depois=3)
            p.paragraph_format.keep_with_next = True
        _tabela(d, b["cabecalho"], b["linhas"], b.get("larguras"), tuple(b.get("numericas", ())), b.get("total", False))
        if b.get("nota"):
            _par(d, b["nota"], cor=NEVOA_600, tamanho=8.5)
    elif tipo == "cartoes":
        _cartoes(d, b["itens"], b.get("por_linha", 2))
    elif tipo == "nota":
        _nota(d, b["titulo"], b["texto"], b.get("tom", "dica"))
    elif tipo == "copiar":
        _copiar(d, b["titulo"], b["linhas"])
    elif tipo == "preencher":
        _preencher(d, b.get("titulo"), b["campos"], b.get("instrucao"))
    elif tipo == "quebra":
        _quebra(d)
    else:
        raise ValueError(f"bloco desconhecido no DOCX: {tipo}")


# ─── Documento ──────────────────────────────────────────────────────────────────────────────────────────────


def _tab_direita(par):
    """Uma parada à direita na margem, limpando as do estilo (centro em 8,25 cm e direita em 16,5 cm)."""
    pPr = par._p.get_or_add_pPr()
    tabs = OxmlElement("w:tabs")
    for pos, val in ((4680, "clear"), (9360, "clear"), (int(LARGURA_CM / 2.54 * 1440), "right")):
        t = OxmlElement("w:tab")
        t.set(qn("w:val"), val)
        t.set(qn("w:pos"), str(pos))
        tabs.append(t)
    pPr.append(tabs)


def _numero_pagina(par):
    r = par.add_run()
    r.font.size = Pt(8)
    r.font.color.rgb = _cor(NEVOA_500)
    _fonte_run(r)
    for tipo, texto in (("begin", None), (None, "PAGE"), ("end", None)):
        if tipo:
            f = OxmlElement("w:fldChar")
            f.set(qn("w:fldCharType"), tipo)
            r._r.append(f)
        else:
            it = OxmlElement("w:instrText")
            it.set(qn("xml:space"), "preserve")
            it.text = texto
            r._r.append(it)


def _base(p) -> Document:
    d = Document()
    estilos = d.styles.element
    _rfonts(estilos.find(qn("w:docDefaults")).find(qn("w:rPrDefault")).find(qn("w:rPr")))
    for st in estilos.findall(qn("w:style")):
        rpr = st.find(qn("w:rPr"))
        if rpr is not None and rpr.find(qn("w:rFonts")) is not None:
            _rfonts(rpr)
    normal = d.styles["Normal"]
    normal.font.size = Pt(10)
    normal.font.color.rgb = _cor(OCEANO_700)
    d.core_properties.author = MARCA
    d.core_properties.title = p["titulo"]
    d.core_properties.subject = f"{AREA} · {p['pergunta']}"
    s = d.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin = s.right_margin = Cm(2.2)
    s.top_margin = Cm(1.8)
    s.bottom_margin = Cm(1.8)
    s.header_distance = Cm(0.8)
    s.footer_distance = Cm(0.8)
    s.different_first_page_header_footer = True
    cab = s.header.paragraphs[0]
    _tab_direita(cab)
    cab.add_run().add_picture(_logotipo(False), width=Cm(3.0))
    _runs(cab, "\t" + p["titulo"], cor=NEVOA_500, tamanho=8)
    for alvo in (s.footer, s.first_page_footer):
        rod = alvo.paragraphs[0]
        _tab_direita(rod)
        _runs(rod, f"{RODAPE} · {p['titulo']}\t", cor=NEVOA_500, tamanho=8)
        _numero_pagina(rod)
    return d


def _capa(d, p):
    t = d.add_table(rows=1, cols=1)
    _bordas(t, quais=())
    cel = t.rows[0].cells[0]
    _sombra(cel, OCEANO)
    _margens_celula(cel, 420, 420, 440, 440)
    _larguras(t, [LARGURA_CM])
    par = cel.paragraphs[0]
    par.add_run().add_picture(_logotipo(True), width=Cm(3.6))
    _formatar(par, 26, 0)
    _celula_par(cel, f"{p['tipo']} · {p['area']}".upper(), cor=CIANO, tamanho=8, negrito=True, depois=6)
    _celula_par(cel, p["titulo"], cor=BRANCO, tamanho=26, depois=8)
    _celula_par(cel, p["pergunta"], cor=NEVOA_250, tamanho=13, depois=16)
    meta = cel.add_table(rows=2, cols=len(p["meta"]))
    _bordas(meta, quais=())
    for i, (k, v) in enumerate(p["meta"]):
        a, b = meta.rows[0].cells[i], meta.rows[1].cells[i]
        _sombra(a, OCEANO)
        _sombra(b, OCEANO)
        _celula_par(a, k.upper(), cor=CIANO, tamanho=7, negrito=True, depois=1)
        _celula_par(b, v, cor=BRANCO, tamanho=9, depois=0)
    _larguras(meta, [(LARGURA_CM - 1.6) / len(p["meta"])] * len(p["meta"]))
    _par(d, depois=4)


def gerar_docx(p: dict):
    d = _base(p)
    _capa(d, p)
    _par(d, p["resumo"], cor=OCEANO, tamanho=12, depois=8, antes=6)
    for t in p.get("porque", []):
        _par(d, t)
    n = 1
    if p.get("momento"):
        m = p["momento"]
        _secao(d, n, "Em que momento usar", m["titulo"], m.get("texto"))
        _estagios(d, m["estagios"])
        if m.get("sinais"):
            q = _par(d, "Sinais de que chegou a hora", cor=OCEANO, tamanho=10.5, negrito=True, depois=2)
            q.paragraph_format.keep_with_next = True
            for s_ in m["sinais"]:
                _marcador(d, s_, "›")
        n += 1

    def _extras(chave):
        nonlocal n
        for sec in p.get(chave, []):
            if sec.get("nova_pagina"):
                _quebra(d)
            _secao(d, n, sec["eyebrow"], sec["titulo"], sec.get("intro"))
            for b in sec["blocos"]:
                _bloco(d, b)
            n += 1

    _extras("secoes_antes_passos")
    if p.get("passos"):
        _secao(d, n, "Passo a passo", p["passos_titulo"], p.get("passos_intro"))
        for i, ps in enumerate(p["passos"], start=1):
            q = _par(d, depois=3, antes=8)
            r = q.add_run(f"{i:02d}   ")
            r.font.color.rgb = _cor(AZUL)
            r.font.bold = True
            r.font.size = Pt(12)
            _fonte_run(r)
            _runs(q, ps["titulo"], cor=OCEANO, tamanho=12, negrito=True)
            q.paragraph_format.keep_with_next = True
            for t in ps["oque"] if isinstance(ps["oque"], list) else [ps["oque"]]:
                _par(d, t)
            for c in ps.get("como", []):
                _marcador(d, c)
            if ps.get("pronto"):
                _marcador(d, "**Pronto quando:** " + ps["pronto"], "›", VERDE)
            if ps.get("dica"):
                _nota(d, "Dica de quem já fez", ps["dica"])
            if ps.get("atencao"):
                _nota(d, "Atenção", ps["atencao"], "atencao")
            if ps.get("plataforma"):
                _par(d, "**Na The Growth:** " + ps["plataforma"], cor=NEVOA_600, tamanho=8.5)
        n += 1
    _extras("secoes_depois_passos")
    if p.get("exemplo"):
        e = p["exemplo"]
        _secao(d, n, "Exemplo preenchido", e["titulo"])
        cel = _caixa(d, CIANO_600, NEVOA_100)
        _celula_par(cel, "EXEMPLO PREENCHIDO · DADOS ILUSTRATIVOS", cor=AZUL, tamanho=7.5, negrito=True, depois=2)
        _celula_par(cel, e["empresa"], cor=OCEANO, tamanho=11, negrito=True, depois=1)
        _celula_par(cel, e["contexto"], cor=NEVOA_600, tamanho=8.5, depois=5)
        for t in e.get("historia", []):
            _celula_par(cel, t, tamanho=9.5)
        _par(d, depois=2)
        for b in e.get("blocos", []):
            _bloco(d, b)
        if e.get("desfecho"):
            _nota(d, "Como terminou", e["desfecho"], "exemplo")
        n += 1
    if p.get("checklist"):
        _secao(d, n, "Checklist", p.get("checklist_titulo", "Antes de dar por terminado"), p.get("checklist_intro"))
        for g in p["checklist"]:
            q = _par(d, g["titulo"], cor=OCEANO, tamanho=10.5, negrito=True, depois=2, antes=4)
            q.paragraph_format.keep_with_next = True
            for it in g["itens"]:
                _marcador(d, it, CAIXA, NEVOA_500, recuo=0.6)
        n += 1
    if p.get("erros"):
        _secao(d, n, "Erros comuns", p.get("erros_titulo", "O que costuma dar errado"))
        t = d.add_table(rows=1, cols=2)
        _bordas(t, quais=("bottom", "insideH"))
        for i, c in enumerate(("Erro comum", "Faça assim")):
            _sombra(t.rows[0].cells[i], OCEANO)
            _margens_celula(t.rows[0].cells[i], 80, 80, 110, 110)
            _celula_par(t.rows[0].cells[i], c, cor=BRANCO, tamanho=8.5, negrito=True, depois=0)
        for er in p["erros"]:
            a, b = t.add_row().cells
            _margens_celula(a, 90, 90, 110, 110)
            _margens_celula(b, 90, 90, 110, 110)
            _celula_par(a, "× " + er["erro"], cor=VERMELHO, tamanho=9.5, negrito=True, depois=2)
            if er.get("porque"):
                _celula_par(a, er["porque"], cor=NEVOA_600, tamanho=8.5, depois=0)
            _celula_par(b, er["faca"], tamanho=9.5, depois=0)
        _nao_quebrar_linhas(t)
        _larguras(t, [7.4, LARGURA_CM - 7.4])
        _par(d, depois=2)
        n += 1
    _extras("secoes_fim")
    if p.get("plataforma"):
        t = d.add_table(rows=1, cols=1)
        _bordas(t, quais=())
        cel = t.rows[0].cells[0]
        _sombra(cel, OCEANO)
        _margens_celula(cel, 280, 280, 300, 300)
        _larguras(t, [LARGURA_CM])
        _nao_quebrar_linhas(t)
        _celula_par(cel, "Como fazer isso na The Growth", cor=BRANCO, tamanho=15, depois=8)
        for it in p["plataforma"]:
            _celula_par(cel, it["onde"].upper(), cor=CIANO, tamanho=7.5, negrito=True, depois=1, antes=4)
            _celula_par(cel, it["oque"], cor=NEVOA_250, tamanho=9.5, depois=3)
        if p.get("plataforma_fecho"):
            _celula_par(cel, p["plataforma_fecho"], cor=NEVOA_250, tamanho=9.5, antes=6, depois=0)
        _par(d, depois=4)
    if p.get("relacionados"):
        from catalogo import titulo_de

        r_ = _rotulo(d, "Leia junto, em Conhecimento")
        r_.paragraph_format.space_before = Pt(8)
        r_.paragraph_format.keep_with_next = True
        for rel in p["relacionados"]:
            _marcador(d, titulo_de(rel), "›")
    # o modelo para preencher fica por último, em página própria
    for sec in p.get("modelo", []):
        _quebra(d)
        _rotulo(d, sec.get("eyebrow", "Modelo para preencher"))
        _par(d, sec["titulo"], cor=OCEANO, tamanho=17, depois=4)
        if sec.get("intro"):
            _par(d, sec["intro"], cor=NEVOA_600, tamanho=9.5)
        for b in sec["blocos"]:
            _bloco(d, b)
    d.save(SAIDA / p["arquivo"])
    return SAIDA / p["arquivo"]


def tarefas():
    """Os módulos de `conteudo/` cujo DOC gera .docx."""
    out = []
    for m in pkgutil.iter_modules(conteudo.__path__):
        mod = importlib.import_module(f"conteudo.{m.name}")
        doc = getattr(mod, "DOC", None)
        if doc and doc["arquivo"].endswith(".docx"):
            out.append((doc["id"], doc["arquivo"], lambda doc=doc: gerar_docx(doc)))
    return out
