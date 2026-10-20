"""Marca The Growth nos documentos de Conhecimento (PD-045 · PD-072 · PD-086 · PD-157).

O PDF leva o logotipo vetorial, desenhado a partir dos mesmos contornos de `src/components/shell/brand-paths.ts`
(nunca raster, nunca fonte parecida). DOCX e XLSX levam o nome em texto no cabeçalho: não recriam o logotipo.
"""

import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SAIDA = RAIZ / "public" / "materiais"

# O nome da área no rodapé, no cabeçalho e nas propriedades de todo documento: um lugar só.
AREA = "Conhecimento"
MARCA = "The Growth"
RODAPE = f"{MARCA} · {AREA}"

# Paleta do design system da marca (PD-086 · `.claude/skills/thegrowth-design/tokens/colors.css`).
NAVY = "023759"  # só no logotipo (PD-045)
OCEANO = "060B18"  # fundo de capa e texto principal
OCEANO_850 = "0D1426"
OCEANO_800 = "121C36"
OCEANO_700 = "1A2A52"  # texto de corpo no papel
OCEANO_600 = "1E3A8A"
AZUL = "2563EB"  # sinal, número, link
AZUL_500 = "3B82F6"
AZUL_400 = "60A5FA"
CIANO = "34D3EA"  # destaque sobre o oceano
CIANO_600 = "0EA5C6"
VIOLETA = "7C3AED"  # uso pontual
NEVOA_50 = "F5F8FD"
NEVOA_100 = "EEF3FB"
NEVOA_150 = "E6EDF6"
NEVOA_200 = "D6E0EE"  # hairline
NEVOA_250 = "C9D5E6"
NEVOA_400 = "98A9C4"
NEVOA_500 = "6D7D99"
NEVOA_600 = "55647F"  # texto secundário
BRANCO = "FFFFFF"
# Semântica de dado fora da paleta (brand.md): positivo, risco e negativo, só para marcar certo e errado.
VERDE = "059669"
AMBAR = "D97706"
VERMELHO = "DC2626"

# Compatibilidade com os nomes antigos.
COBALTO = AZUL
AQUA = CIANO_600
CLOUD = NEVOA_100
SLATE = NEVOA_400
TINTA = OCEANO_700

_paths = (RAIZ / "src/components/shell/brand-paths.ts").read_text()
WORDMARK_TEXT = re.search(r'WORDMARK_TEXT = "([^"]+)"', _paths).group(1)
WORDMARK_BARS = [
    tuple(float(v) for v in m)
    for m in re.findall(r"\{ x: ([\d.]+), y: ([\d.]+), w: ([\d.]+), h: ([\d.]+) \}", _paths.split("WORDMARK_BARS")[1].split("]")[0])
]


def _tokens(d: str):
    for cmd, args in re.findall(r"([MLCZ])([^MLCZ]*)", d):
        nums = [float(n) for n in re.findall(r"-?\d*\.?\d+", args)]
        yield cmd, nums


def desenhar_logotipo(canvas, x: float, y: float, largura: float, cor_letras=(0, 0, 0), cor_barras=None):
    """Logotipo em (x, y) = canto inferior esquerdo, com a largura pedida (viewBox 2000 × 246)."""
    from reportlab.lib.colors import HexColor, Color

    escala = largura / 2000
    altura = 246 * escala
    canvas.saveState()
    canvas.translate(x, y + altura)
    canvas.scale(escala, -escala)
    p = canvas.beginPath()
    for cmd, n in _tokens(WORDMARK_TEXT):
        if cmd == "M":
            p.moveTo(n[0], n[1])
        elif cmd == "L":
            for i in range(0, len(n), 2):
                p.lineTo(n[i], n[i + 1])
        elif cmd == "C":
            for i in range(0, len(n), 6):
                p.curveTo(*n[i : i + 6])
        elif cmd == "Z":
            p.close()
    canvas.setFillColor(Color(*cor_letras))
    canvas.drawPath(p, fill=1, stroke=0, fillMode=0)  # evenodd: contraformas do "e" e do "o"
    canvas.setFillColor(HexColor("#" + (cor_barras or NAVY)))
    for bx, by, bw, bh in WORDMARK_BARS:
        canvas.roundRect(bx, by, bw, bh, bw / 2, fill=1, stroke=0)
    canvas.restoreState()
    return altura
