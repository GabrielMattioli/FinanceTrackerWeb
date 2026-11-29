-- settings: corrige a geração de id e garante uma linha por usuário.
--
-- Bug: settings.id tinha DEFAULT 1 e é a chave primária. O primeiro usuário ficou com
-- id = 1, então o insert de qualquer usuário novo (onboarding, saldo inicial, moeda)
-- falhava com chave duplicada. Agora o id vem de uma sequência.
--
-- O índice único em user_id permite gravar as configurações com um único upsert,
-- em vez de "buscar e depois inserir ou atualizar" (sujeito a corrida).

create sequence if not exists public.settings_id_seq as integer owned by public.settings.id;
select setval('public.settings_id_seq', greatest((select max(id) from public.settings), 1));
alter table public.settings alter column id set default nextval('public.settings_id_seq');
grant usage, select on sequence public.settings_id_seq to authenticated;

create unique index if not exists settings_user_id_key on public.settings (user_id);
-- O índice não-único antigo em user_id fica redundante.
drop index if exists public.settings_user_id_idx;
