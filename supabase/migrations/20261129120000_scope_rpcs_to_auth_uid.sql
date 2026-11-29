-- Fase 1 de 2: RPCs que usam auth.uid() em vez de confiar no `user_uuid` do cliente.
--
-- Problema: get_balance_before_date, get_min_monthly_main_income e as variantes
-- get_account_* são SECURITY DEFINER, recebem `user_uuid` como parâmetro e podem ser
-- executadas por `anon`. Qualquer pessoa com a anon key (pública, vai no bundle) lê o
-- saldo e a renda de qualquer usuário passando o UUID dele.
--
-- Esta fase só ADICIONA funções novas, então não quebra o front que está no ar.
-- Ordem: aplicar esta migration -> publicar o front novo -> aplicar a fase 2
-- (20261129120100_revoke_legacy_rpcs.sql).
--
-- A lógica é a mesma das funções originais; só muda a origem do usuário
-- e o search_path fixo (boa prática obrigatória para SECURITY DEFINER).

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

  -- Soma dos saldos iniciais das contas; sem contas, usa o saldo inicial das configurações.
  select coalesce(sum(a.initial_balance), 0)
  into init_balance
  from public.accounts a
  where a.user_id = uid;

  if init_balance = 0 and not exists (select 1 from public.accounts a where a.user_id = uid) then
    select coalesce(s.initial_balance, 0)
    into init_balance
    from public.settings s
    where s.user_id = uid
    limit 1;
  end if;

  return total + coalesce(init_balance, 0);
end;
$$;

create or replace function public.get_my_min_monthly_main_income()
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  min_income numeric;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select min(monthly_total)
  into min_income
  from (
    select to_char(t.date, 'YYYY-MM') as month, sum(t.amount) as monthly_total
    from public.transactions t
    left join public.categories c on t.category_id = c.id
    where t.user_id = uid
      and t.ignore_in_reports = false
      and t.amount >= 0
      and (c.is_savings is null or c.is_savings = false)
      and (c.id is null or c.is_main_income = true)
    group by to_char(t.date, 'YYYY-MM')
  ) monthly
  where monthly_total > 0;

  return coalesce(min_income, 0);
end;
$$;

revoke execute on function public.get_my_balance_before_date(date) from public, anon;
revoke execute on function public.get_my_min_monthly_main_income() from public, anon;
grant execute on function public.get_my_balance_before_date(date) to authenticated;
grant execute on function public.get_my_min_monthly_main_income() to authenticated;
