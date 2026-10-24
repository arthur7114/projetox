-- O Resumo da IA vira um modelo de relatório (PD-211 · F4, quarta fatia): um relatório em blocos com um bloco só, o
-- texto que a IA escreve a cada envio pela instrução da pessoa, com o dado do período. É um conceito a menos: o resumo
-- roda, se edita (no editor, dá para acrescentar seções e peças), se compartilha e vira PDF como qualquer relatório.
--
-- Os resumos que já existem passam a ser relatórios desse modelo: a mesma agenda, os mesmos e-mails, o mesmo período;
-- a instrução vira o bloco. O histórico fica como estava (as versões antigas abrem com a resposta de antes).

insert into public.relatorio_blocos (relatorio_id, empresa_id, blocos, atualizado_por)
select r.id, r.empresa_id,
       jsonb_build_array(jsonb_build_object('id', 'resumo', 'tipo', 'texto', 'modo', 'ia', 'destaque', true, 'instrucao', left(r.instrucao, 400))),
       r.criado_por
from public.relatorios r
where r.tipo = 'resumo_ia' and coalesce(btrim(r.instrucao), '') <> ''
on conflict (relatorio_id) do nothing;

update public.relatorios
set tipo = 'relatorio', escopo = 'empresa', secoes = array['resumo_executivo'], instrucao = null, atualizado_em = now()
where tipo = 'resumo_ia' and exists (select 1 from public.relatorio_blocos b where b.relatorio_id = relatorios.id);
