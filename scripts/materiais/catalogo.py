"""O catálogo de Conhecimento visto daqui: títulos e arquivos lidos de `src/content/materiais.ts` (a fonte única)."""

import re

from marca import RAIZ

_TS = (RAIZ / "src/content/materiais.ts").read_text(encoding="utf-8")
_ITENS = {m.group(1): m.group(2) for m in re.finditer(r'\{ id: "([^"]+)", titulo: "([^"]+)"', _TS)}


def titulo_de(id_: str) -> str:
    if id_ not in _ITENS:
        raise KeyError(f"documento {id_!r} não está em src/content/materiais.ts")
    return _ITENS[id_]
