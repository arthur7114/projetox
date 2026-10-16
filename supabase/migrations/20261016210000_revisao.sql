-- Correções da revisão de 2026-10-16. As migrations anteriores ficam como estão (o banco recebe todas em ordem); o que
-- muda aqui é refeito com `create or replace`, na mesma assinatura, e os grants seguem valendo.
--
--   anexos     teto por pessoa e por empresa em `guardar_anexo` (ADR-003 › Anexos): sem ele, uma conta qualquer enchia
--              o disco do banco com imagens de 4 MB, pela API ou direto pelo PostgREST
--   sair       a chave do aviso de "Sair da lista" leva o md5 do e-mail: com o e-mail inteiro, um endereço com mais de
--              78 caracteres estourava `notificacoes.chave` (até 120) e a saída voltava atrás
--   modelo     `escolher_modelo_da_ia` aceita só o catálogo (ADR-003): pela função direto, com a sessão, um espaço
--              gravava qualquer modelo do OpenRouter, e ele rodava na chave da plataforma

-- ─── Anexos: teto de abuso (ADR-003 › Anexos) ────────────────────────────────────────────────────────────────

-- A soma por empresa lê só as linhas da empresa (e a exclusão da empresa apaga os anexos sem varrer a tabela).
create index anexos_da_empresa on public.anexos (empresa_id);

/**
 * O mesmo de antes, com o teto: até 100 imagens por pessoa em 24 horas (em qualquer empresa) e até 500 MB guardados por
 * empresa. A trava por pessoa faz chamadas em paralelo esperarem a vez, para não passarem juntas do limite.
 */
create or replace function public.guardar_anexo(p_empresa uuid, p_tipo text, p_nome text, p_base64 text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_dados bytea;
begin
  if not interno.e_membro(p_empresa) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_tipo not in ('image/png', 'image/jpeg', 'image/webp', 'image/gif') or coalesce(length(p_base64), 0) not between 4 and 5600000 then
    raise exception 'dados_invalidos';
  end if;
  v_dados := decode(p_base64, 'base64');
  perform pg_advisory_xact_lock(hashtextextended('anexo:' || (select auth.uid()), 0));
  if (select count(*) from public.anexos where pessoa_id = (select auth.uid()) and criado_em > now() - interval '24 hours') >= 100
     or (select coalesce(sum(octet_length(dados)), 0) from public.anexos where empresa_id = p_empresa) + octet_length(v_dados) > 500 * 1024 * 1024 then
    raise exception 'limite_de_anexos';
  end if;
  insert into public.anexos (empresa_id, pessoa_id, nome, tipo, dados)
    values (p_empresa, (select auth.uid()), left(nullif(btrim(p_nome), ''), 200), p_tipo, v_dados)
    returning id into v_id;
  return v_id;
end;
$$;

-- ─── "Sair da lista": chave do aviso com tamanho fixo ────────────────────────────────────────────────────────

/**
 * "Sair da lista" do e-mail (o link leva um token que a API confere): tira o endereço da entrega do relatório, grava
 * evento e avisa quem criou. Nulo quando o relatório não existe mais; `saiu` falso quando o endereço já não estava.
 * A chave do aviso leva o md5 do e-mail (sempre 74 caracteres): não repete por relatório e endereço, e um e-mail longo
 * (até 254) não estoura o limite da chave.
 */
create or replace function public.relatorio_sair(p_relatorio uuid, p_email text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  r public.relatorios;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_empresa text;
begin
  select * into r from public.relatorios where id = p_relatorio for update;
  if r.id is null then
    return null;
  end if;
  select e.nome into v_empresa from public.empresas e where e.id = r.empresa_id;
  if not (v_email = any(r.emails)) then
    return jsonb_build_object('nome', r.nome, 'empresa', v_empresa, 'saiu', false);
  end if;
  update public.relatorios set emails = array_remove(emails, v_email), atualizado_em = now() where id = r.id;
  insert into public.eventos (espaco_id, empresa_id, pessoa_id, tipo, dados)
  values ((select espaco_id from public.empresas where id = r.empresa_id), r.empresa_id, null, 'relatorio.saiu_da_lista',
          jsonb_build_object('relatorio', r.id, 'nome', r.nome, 'email', v_email));
  if r.criado_por is not null then
    perform interno.notificar_pessoa(r.criado_por, r.empresa_id, case when r.tipo = 'resumo_ia' then 'resumo' else 'relatorio' end,
      v_email || ' saiu da lista de ' || r.nome, 'O endereço pediu, pelo link do e-mail, para não receber mais.',
      '/reports?aba=' || case when r.tipo = 'resumo_ia' then 'resumos' when r.agenda is null then 'salvos' else 'agendados' end,
      'saiu:' || r.id || ':' || md5(v_email));
  end if;
  return jsonb_build_object('nome', r.nome, 'empresa', v_empresa, 'saiu', true);
end;
$$;

-- ─── Modelo da IA: só o catálogo (ADR-003) ───────────────────────────────────────────────────────────────────

/**
 * O mesmo de antes, com o catálogo no lugar do formato: só os modelos de `MODELOS` (server/ia/modelo.ts), ou nulo para
 * o padrão da plataforma. A lista muda junto com o catálogo, numa migration nova. A API confere antes; aqui fecha o
 * caminho direto pelo PostgREST, com a sessão de quem gerencia o espaço.
 */
create or replace function public.escolher_modelo_da_ia(p_espaco uuid, p_modelo text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not interno.gere_espaco(p_espaco) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_modelo is not null and p_modelo not in ('openai/gpt-6.1-sol', 'anthropic/claude-opus-5.5', 'anthropic/claude-sonnet-5.5',
                                               'google/gemini-3.8-flash', 'anthropic/claude-haiku-5.5') then
    raise exception 'dados_invalidos';
  end if;
  update public.espacos set modelo_ia = p_modelo where id = p_espaco;
  perform interno.registrar(p_espaco, null, 'ia.modelo', jsonb_build_object('modelo', p_modelo));
end;
$$;
