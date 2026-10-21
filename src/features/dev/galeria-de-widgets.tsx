import { EXEMPLOS } from "@shared/widgets/exemplos"
import { NOME_DO_TIPO } from "@shared/widgets/esquema"
import { CaixaDeConversa } from "@/components/conversa/caixa-de-conversa"
import { EsqueletoDaCaixa } from "@/components/conversa/esqueleto-da-caixa"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { GradeDeWidgets, WidgetPendente } from "@/components/widgets/widget"

// Galeria da biblioteca de widgets (PD-104), só em desenvolvimento (`npm run dev`, rota /dev/widgets, fora do login):
// um exemplo de cada tipo, para conferir o desenho em 1440 e 390 px, e as peças da base da passada visual (PD-162 ·
// PD-163): o esqueleto com a forma de cada widget, o estado vazio, a IA trabalhando, o número que rola e a caixa de
// conversa (o esqueleto, respondendo com o Parar e subindo imagens). Não entra no build de produção.

export function GaleriaDeWidgets() {
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 bg-canvas px-4 py-8 sm:px-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl/8 font-semibold">Biblioteca de widgets</h1>
        <p className="max-w-[80ch] text-sm text-ink-2">
          {EXEMPLOS.length} tipos: {EXEMPLOS.map((w) => NOME_DO_TIPO[w.tipo]).join(", ")}.
        </p>
      </header>
      <GradeDeWidgets widgets={EXEMPLOS} />
      <section className="flex flex-col gap-3">
        <h2 className="text-base/6 font-semibold">No chat (compacto)</h2>
        <div className="max-w-sm">
          <GradeDeWidgets widgets={EXEMPLOS.filter((w) => ["grade_criativos", "numeros", "linha", "cascata_meta", "insights"].includes(w.tipo)).map((w) => ({ ...w, largura: 12 }))} cx={{ moeda: "BRL", somenteLeitura: false, compacto: true }} />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-base/6 font-semibold">Carregando</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <WidgetPendente titulo="Números da conta" largura={12} estado="carregando" forma="numeros" rodape="Meta Ads · este mês" />
          <WidgetPendente titulo="Investimento por dia" largura={6} estado="carregando" forma="grafico" />
          <WidgetPendente titulo="Resultado por campanha" largura={6} estado="carregando" forma="barras" />
          <WidgetPendente titulo="Campanhas" largura={8} estado="carregando" forma="tabela" />
          <WidgetPendente titulo="Leitura da IA" largura={4} estado="carregando" forma="texto" />
        </div>
      </section>
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <EstadoVazio titulo="Nenhum relatório ainda" forma="tabela" acao={<Button size="sm">Novo relatório</Button>}>
            O relatório junta os números do período e a leitura da IA, e pode ir por e-mail toda segunda.
          </EstadoVazio>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-4">
            <SinalDeTrabalho fase="Lendo 38 anúncios da Meta Ads…" />
            <SinalDeTrabalho fase="Comparando com setembro…" pronto="Pronto em 6s" />
            <Cascata>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {["R$ 42.180,50", "1.284", "R$ 18,40", "3,2x"].map((v, i) => (
                  <ItemEmCascata key={v} i={i} className="flex flex-col gap-1 rounded-lg bg-muted/50 p-3">
                    <span className="text-[13px]/[18px] font-medium text-muted-foreground">Número {i + 1}</span>
                    <span className="font-display text-2xl/7 font-semibold">
                      <NumeroQueRola valor={v} decimaisMenores={v.startsWith("R$")} />
                    </span>
                  </ItemEmCascata>
                ))}
              </div>
            </Cascata>
          </CardContent>
        </Card>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-base/6 font-semibold">A caixa de conversa</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <EsqueletoDaCaixa placeholder="Pergunte sobre os números de Marketing" sugestoes={["O que mais mudou no período?", "Qual campanha puxou o resultado?"]} />
          <CaixaDeConversa id="galeria-respondendo" valor="" onValor={() => {}} onEnviar={() => {}} status="streaming" onParar={() => {}} placeholder="A IA respondendo: Parar" rotulo="Respondendo" />
          <CaixaDeConversa id="galeria-enviando" valor="" onValor={() => {}} onEnviar={() => {}} enviando placeholder="Subindo as imagens" rotulo="Enviando" />
        </div>
      </section>
    </main>
  )
}
