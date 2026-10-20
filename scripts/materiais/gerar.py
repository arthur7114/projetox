"""Gera os documentos de Conhecimento (era Processos) em public/materiais (PD-072 · PD-157).

    npm install                                   # as fontes da marca vêm de node_modules
    pip install python-docx openpyxl reportlab fonttools brotli
    python scripts/materiais/gerar.py             # tudo
    python scripts/materiais/gerar.py organograma # só os documentos cujo id ou arquivo contém o termo

Cada documento é um POP: responde a uma pergunta prática, com a mesma estrutura (para que serve e em que momento
usar, passo a passo, exemplo preenchido, checklist, erros comuns e como fazer na The Growth). O texto fica em
`conteudo/`, um módulo por documento; a forma fica em `pop_pdf.py`, `docxs.py` e `xlsxs.py`.

No fim, o script apaga de public/materiais o que saiu do catálogo e grava o tamanho de cada arquivo em
`src/content/materiais.ts` (o catálogo é a fonte única de id, título e arquivo).
"""

import importlib
import pkgutil
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import conteudo  # noqa: E402
import docxs  # noqa: E402
import pop_pdf  # noqa: E402
import xlsxs  # noqa: E402
from marca import RAIZ, SAIDA  # noqa: E402

CATALOGO = RAIZ / "src/content/materiais.ts"


def pdfs():
    """Os módulos de `conteudo/` com DOC (ou DOCS): geram PDF pelo POP, ou pela função `gerar` do próprio módulo."""
    tarefas = []
    for m in pkgutil.iter_modules(conteudo.__path__):
        mod = importlib.import_module(f"conteudo.{m.name}")
        docs = list(getattr(mod, "DOCS", [])) + ([mod.DOC] if hasattr(mod, "DOC") else [])
        docs = [d for d in docs if d["arquivo"].endswith(".pdf")]
        fazer = getattr(mod, "gerar", pop_pdf.gerar_pop)
        tarefas += [(d["id"], d["arquivo"], lambda d=d, fazer=fazer: fazer(d)) for d in docs]
    return tarefas


def catalogo():
    ts = CATALOGO.read_text(encoding="utf-8")
    return ts, re.findall(r'\{ id: "([^"]+)",[^\n]*?arquivo: "([^"]+)"', ts)


def gravar_tamanhos(ts: str):
    def trocar(m):
        arquivo = m.group(3)
        caminho = SAIDA / arquivo
        if not caminho.exists():
            raise SystemExit(f"falta o arquivo {arquivo} do catálogo")
        return f"{m.group(1)}bytes: {caminho.stat().st_size}{m.group(2)}arquivo: \"{arquivo}\""

    novo = re.sub(r'(\{ id: "[^"]+",[^\n]*?)bytes: \d+(, )arquivo: "([^"]+)"', trocar, ts)
    CATALOGO.write_text(novo, encoding="utf-8")


if __name__ == "__main__":
    filtro = sys.argv[1] if len(sys.argv) > 1 else None
    SAIDA.mkdir(parents=True, exist_ok=True)
    tarefas = pdfs() + docxs.tarefas() + xlsxs.tarefas()
    ts, itens = catalogo()
    no_catalogo = {arq for _, arq in itens}
    gerados = {arq for _, arq, _ in tarefas}
    sem_gerador = no_catalogo - gerados
    if sem_gerador and not filtro:
        raise SystemExit(f"no catálogo sem gerador: {sorted(sem_gerador)}")
    for id_, arquivo, fazer in tarefas:
        if filtro and filtro not in id_ and filtro not in arquivo:
            continue
        if arquivo not in no_catalogo:
            raise SystemExit(f"{arquivo} ({id_}) não está em src/content/materiais.ts")
        fazer()
        print(f"{(SAIDA / arquivo).stat().st_size:>8}  {arquivo}")
    if filtro:
        raise SystemExit(0)  # parcial: não apaga nem grava tamanhos
    for velho in SAIDA.iterdir():
        if velho.name not in no_catalogo:
            velho.unlink()
            print(f"  saiu  {velho.name}")
    gravar_tamanhos(ts)
