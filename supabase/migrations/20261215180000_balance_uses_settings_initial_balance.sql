-- get_my_balance_before_date: o saldo inicial vem sempre de settings.
--
-- Bug: a tela de Configurações grava settings.initial_balance, mas a função usava a soma de
-- accounts.initial_balance sempre que o usuário tinha uma linha em accounts. Para esses
-- usuários, mudar o saldo inicial no app não tinha efeito no saldo do dashboard.
--
-- O front não lê nem grava a tabela accounts (sobra de uma versão com várias contas), então
-- settings passa a ser a única fonte. Na data desta migration os dois valores eram iguais
-- para todos os usuários: nenhum saldo muda ao aplicar.
--
-- `create or replace` preserva as permissões atuais (só authenticated executa).

create or replace function public.get_my_balance_before_date(target_date date)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  total numeric;
  init_balance numeric;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select coalesce(sum(t.amount), 0)
  into total
  from public.transactions t
  where t.date < target_date
    and t.user_id = uid
    and t.ignore_in_reports = false;

  -- Uma linha por usuário (settings_user_id_key); sem linha, o saldo inicial é 0.
  select s.initial_balance
  into init_balance
  from public.settings s
  where s.user_id = uid;

  return total + coalesce(init_balance, 0);
end;
$$;
