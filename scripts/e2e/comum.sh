# Incluído por preparar-auth.sh, subir.sh e parar.sh: a pasta de cache e o que muda no Windows (Git Bash).
aqui="${E2E_CACHE:-/tmp/thegrowth-e2e}"
# Um e2e por máquina (rodar.sh): a trava fica num caminho fixo da máquina, fora da worktree e do E2E_CACHE.
trava=/tmp/thegrowth-e2e.trava
windows=
exe=
case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*)
    windows=1
    exe=.exe
    # Caminho C:/… nos dois lados: o Postgres, o Go, o gotrue e o Node são nativos e não entendem /tmp do Git Bash.
    aqui="$(cygpath -m "$aqui")" trava="$(cygpath -m "$trava")"
    # Sem o Chromium do Playwright: o Chrome ou o Edge da máquina.
    if [ -z "${E2E_CHROMIUM:-}" ]; then
      for c in "C:/Program Files/Google/Chrome/Application/chrome.exe" \
        "${LOCALAPPDATA:-}/Google/Chrome/Application/chrome.exe" \
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; do
        if [ -f "$c" ]; then export E2E_CHROMIUM="$c"; break; fi
      done
    fi
    ;;
esac
export E2E_CACHE="$aqui"
# O que o subir.sh levantou (PIDs ou portas, a pasta do Postgres, o dono), para o parar.sh. Numa subpasta: a versão
# antiga dos scripts, ainda em outras worktrees, gravava esses arquivos na raiz do cache e sobrescrevia os de outro e2e.
estado="$aqui/ambiente"
# O app e a API do roteiro: por padrão as portas de desenvolvimento; outras se o `npm run dev` estiver de pé nelas.
export E2E_PORTA_WEB="${E2E_PORTA_WEB:-5173}" E2E_PORTA_API="${E2E_PORTA_API:-4111}"
# Endereço do app e da API no roteiro. No Windows, 127.0.0.1: o `vite preview --host localhost` escuta só em [::1] e o
# Chrome às vezes vai a 127.0.0.1 (um arquivo do app ou um reload davam ERR_CONNECTION_REFUSED no meio do roteiro).
export E2E_HOST="${E2E_HOST:-$([ -n "$windows" ] && echo 127.0.0.1 || echo localhost)}"
# A porta tem alguém escutando (em 127.0.0.1 ou ::1)?
ocupada() {
  ! node -e 'const p=+process.argv[1],n=require("net");let f=2;for(const h of["127.0.0.1","::1"])n.connect(p,h).once("connect",()=>process.exit(1)).once("error",()=>--f||process.exit(0))' "$1"
}
# initdb não roda como root: no container, o cluster fica com o usuário postgres.
como=()
if [ "$(id -u)" = "0" ]; then como=(runuser -u postgres --); fi
