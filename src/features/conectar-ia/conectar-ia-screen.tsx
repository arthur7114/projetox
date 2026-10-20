import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase } from "@/lib/conta/cliente"

// 21 Conecte a The Growth à sua IA (PD-132): o passo a passo para ligar o conector MCP da The Growth OS no Claude, no
// ChatGPT, no Codex e no Claude Code da pessoa, com a assinatura dela. O conector só lê (server/rotas/mcp.ts) e entra pelo
// login da The Growth (OAuth do Supabase Auth, consentimento em /autorizar-ia). Pelos termos da Anthropic e da OpenAI, a
// tela diz que funciona com o Claude e o ChatGPT, sem usar a marca nem o logotipo deles como nossos.

const FERRAMENTAS = [
  ["Empresas", "as empresas da sua conta e o nome do resultado de cada uma"],
  ["Dossiê", "o que a empresa é, vende e para quem"],
  ["Resumo do período", "investimento, resultado, custo, CTR, CPM e ROAS, com a comparação"],
  ["Campanhas", "por campanha, conjunto ou anúncio"],
  ["Criativos", "os anúncios com o texto e os números"],
  ["Achados e metas", "o que as regras encontraram e o realizado do mês"],
] as const

type Conexao = { id: string; nome: string; desde: string }

function Copiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false)
  return (
    <Button
      variant="outline"
      size="xs"
      onClick={() => {
        void navigator.clipboard?.writeText(texto).then(() => {
          setCopiado(true)
          setTimeout(() => setCopiado(false), 2000)
        })
      }}
      aria-label={rotulo}
    >
      {copiado ? "Copiado" : "Copiar"}
    </Button>
  )
}

function Comando({ texto }: { texto: string }) {
  return (
    <div className="flex items-start gap-2">
      <pre className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-muted px-3 py-2 font-mono text-xs">{texto}</pre>
      <Copiar texto={texto} rotulo="Copiar o comando" />
    </div>
  )
}

function Passos({ itens }: { itens: React.ReactNode[] }) {
  return (
    <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm marker:text-muted-foreground">
      {itens.map((p, i) => (
        <li key={i}>{p}</li>
      ))}
    </ol>
  )
}

/** Os apps de IA que a pessoa autorizou (servidor OAuth do Supabase Auth), com o desconectar. */
function useConexoesDaIa() {
  const [lista, setLista] = useState<Conexao[] | null>(null)
  const buscar = useCallback(async (): Promise<Conexao[]> => {
    if (!supabase) return []
    const { data, error } = await supabase.auth.oauth.listGrants()
    // Sem o servidor OAuth ligado no projeto, a lista não existe: a seção some.
    if (error || !data) return []
    return data.map((g) => ({ id: g.client.id, nome: g.client.name || "App de IA", desde: g.granted_at }))
  }, [])
  const ler = useCallback(async () => setLista(await buscar()), [buscar])
  useEffect(() => {
    let vivo = true
    buscar().then((l) => vivo && setLista(l))
    return () => {
      vivo = false
    }
  }, [buscar])
  return { lista, ler }
}

export function ConectarIaScreen() {
  useAskScreenContext("Conecte a sua IA", [])
  const url = `${window.location.origin}/api/mcp`
  const { lista, ler } = useConexoesDaIa()
  const [tirando, setTirando] = useState<string | null>(null)

  const desconectar = async (id: string) => {
    if (!supabase) return
    setTirando(id)
    await supabase.auth.oauth.revokeGrant({ clientId: id })
    await ler()
    setTirando(null)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Conecte a The Growth à sua IA</h1>
        <p className="text-sm text-muted-foreground">
          Pergunte sobre a mídia, as metas e os achados das suas empresas direto no Claude ou no ChatGPT, com a sua assinatura. A IA lê pela The Growth OS, com o seu login, e só lê.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-2 text-sm">
          <span className="font-medium">Endereço do conector</span>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{url}</code>
            <Copiar texto={url} rotulo="Copiar o endereço do conector" />
          </div>
          <span className="text-xs text-muted-foreground">Ao conectar, o app da IA abre o login da The Growth OS e pede a sua permissão.</span>
        </CardContent>
      </Card>

      <Tabs defaultValue="claude">
        <TabsList className="flex-wrap">
          <TabsTrigger value="claude">Claude</TabsTrigger>
          <TabsTrigger value="chatgpt">ChatGPT</TabsTrigger>
          <TabsTrigger value="codex">Codex</TabsTrigger>
          <TabsTrigger value="claude-code">Claude Code</TabsTrigger>
        </TabsList>
        <TabsContent value="claude" className="pt-4">
          <Card>
            <CardContent className="flex flex-col gap-3">
              <Passos
                itens={[
                  <>
                    No Claude (site ou app), abra <span className="font-medium">Configurações › Conectores</span> e toque em <span className="font-medium">Adicionar conector personalizado</span>.
                  </>,
                  <>
                    Nome: <span className="font-medium">The Growth OS</span>. Endereço: o do conector acima.
                  </>,
                  <>
                    Toque em <span className="font-medium">Conectar</span>, entre com o seu e-mail da The Growth OS e toque em <span className="font-medium">Permitir</span>.
                  </>,
                  <>Numa conversa, ligue o conector no menu de ferramentas e pergunte, por exemplo: “Como foi a Meta Ads da minha empresa na última semana?”</>,
                ]}
              />
              <p className="text-xs text-muted-foreground">Funciona com o Claude em qualquer plano que aceite conector personalizado. No Team e no Enterprise, quem administra a organização adiciona o conector primeiro.</p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="chatgpt" className="pt-4">
          <Card>
            <CardContent className="flex flex-col gap-3">
              <Passos
                itens={[
                  <>
                    No ChatGPT, abra <span className="font-medium">Configurações › Apps e conectores › Avançado</span> e ligue o <span className="font-medium">modo de desenvolvedor</span>.
                  </>,
                  <>
                    Toque em <span className="font-medium">Criar</span>. Nome: <span className="font-medium">The Growth OS</span>. Endereço: o do conector acima. Autenticação: OAuth.
                  </>,
                  <>
                    Entre com o seu e-mail da The Growth OS e toque em <span className="font-medium">Permitir</span>.
                  </>,
                  <>Numa conversa, escolha o conector em “Mais” e pergunte sobre as suas campanhas.</>,
                ]}
              />
              <p className="text-xs text-muted-foreground">Funciona com o ChatGPT nos planos que aceitam conector personalizado (o modo de desenvolvedor). Os nomes dos menus podem mudar com as versões do app.</p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="codex" className="pt-4">
          <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p>No terminal, com o Codex instalado e logado na sua conta do ChatGPT:</p>
              <Comando texto={`codex mcp add the-growth --url ${url}`} />
              <Comando texto="codex mcp login the-growth" />
              <p className="text-muted-foreground">O login abre no navegador: entre com o seu e-mail da The Growth OS e permita.</p>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="claude-code" className="pt-4">
          <Card>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p>No terminal, com o Claude Code instalado:</p>
              <Comando texto={`claude mcp add --transport http the-growth ${url}`} />
              <p className="text-muted-foreground">
                Depois, dentro do Claude Code, rode <code className="font-mono text-xs">/mcp</code>, escolha <span className="font-medium">the-growth</span> e entre com o seu e-mail da The Growth OS.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">O que a IA consegue ler</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,12rem)_1fr]">
            {FERRAMENTAS.map(([nome, oque]) => (
              <div key={nome} className="contents">
                <dt className="font-medium">{nome}</dt>
                <dd className="text-muted-foreground">{oque}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Só leitura: a IA não muda campanha, meta nem configuração. Ela vê as mesmas empresas que você vê. Para a IA dentro da The Growth OS, conecte a sua chave em{" "}
            <Link to="/integrations?categoria=ia" className="font-medium text-link underline-offset-4 hover:underline">
              Integrações › Inteligência artificial
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      {!!lista?.length && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Apps de IA conectados</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border/70 text-sm">
              {lista.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <span className="flex flex-col">
                    <span className="font-medium">{c.nome}</span>
                    <span className="text-xs text-muted-foreground">Desde {new Date(c.desde).toLocaleDateString("pt-BR")}</span>
                  </span>
                  <Button variant="outline" size="xs" onClick={() => void desconectar(c.id)} disabled={tirando === c.id}>
                    {tirando === c.id ? "Desconectando…" : "Desconectar"}
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
