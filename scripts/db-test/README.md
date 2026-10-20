# Teste do banco

`npm run db:test` (`run.sh`) cria um Postgres descartável numa pasta temporária, aplica o stub do Supabase
(`supabase-stub.sql`: papéis, `auth.uid()`, `auth.users`), todas as `supabase/migrations` em ordem e depois cada
`*.test.sql` desta pasta. Para no primeiro erro (`ON_ERROR_STOP`) e apaga o banco no fim. Nunca toca o Supabase de
produção.

Migration nova vem com um `*.test.sql` aqui (`AAAAMMDDHHMMSS_<frente>_<assunto>.sql` na pasta das migrations).

## macOS e Linux

Os binários do Postgres 17 (`initdb`, `pg_ctl`, `psql`) no PATH ou em `pg_config` (`brew install postgresql@17`). O
banco escuta só no socket da pasta temporária, sem TCP. Como root (container), o cluster roda com o usuário `postgres`.

## Windows (Git Bash ou PowerShell, sem administrador)

Uma vez por máquina: o Postgres 17 portátil, do zip oficial de binários da EnterpriseDB
(enterprisedb.com/download-postgresql-binaries), descompactado em `C:\Users\kbrit\tools\postgres17` (a pasta `pgsql` do
zip, sem `pgAdmin 4` e `StackBuilder`). O `node24` e o `go` das linhas abaixo são do e2e (`scripts/e2e/README.md`): as
mesmas linhas servem para os dois.

Antes do `npm run db:test`, no mesmo terminal:

```bash
export PATH="/c/Users/kbrit/tools/node24:/c/Users/kbrit/tools/postgres17/bin:/c/Users/kbrit/tools/go/bin:$PATH"
export npm_config_script_shell="C:/Program Files/Git/bin/bash.exe"
```

No PowerShell:

```powershell
$env:PATH = "C:\Users\kbrit\tools\node24;C:\Users\kbrit\tools\postgres17\bin;C:\Users\kbrit\tools\go\bin;$env:PATH"
$env:npm_config_script_shell = "C:/Program Files/Git/bin/bash.exe"
```

- `npm_config_script_shell`: no Windows o npm roda os scripts no `cmd.exe`, e o `bash` do PATH do Windows é o atalho do
  WSL (`WindowsApps\bash.exe`), que aqui não existe. Com a variável, o npm usa o bash do Git.
- No Windows o Postgres escuta em `127.0.0.1` numa porta livre (várias worktrees podem rodar ao mesmo tempo), com
  locale `C` (o `C.UTF-8` não existe lá; a codificação continua UTF8).
- Os `.sh` precisam de LF: o `.gitattributes` da raiz garante isso com `core.autocrlf=true`. Se um `.sh` velho ficou com
  CRLF na worktree (erro `$'\r': command not found`), `git checkout -- scripts/` depois de apagar o arquivo resolve.
