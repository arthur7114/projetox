"""Gera os documentos da galeria de Processos em public/materiais (PD-068).

    pip install python-docx openpyxl reportlab
    python3 scripts/materiais/gerar.py

Os arquivos são exemplos com a marca The Growth, trocáveis pelos definitivos com o mesmo nome. O conteúdo dos
playbooks vem de playbooks.json (o que era o playbook interativo da PD-050).
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import docxs  # noqa: E402
import pdfs  # noqa: E402
import xlsxs  # noqa: E402
from marca import SAIDA  # noqa: E402

if __name__ == "__main__":
    SAIDA.mkdir(parents=True, exist_ok=True)
    pdfs.gerar()
    docxs.gerar()
    xlsxs.gerar()
    tamanhos = {p.name: p.stat().st_size for p in sorted(SAIDA.iterdir())}
    print(json.dumps(tamanhos, indent=1))
