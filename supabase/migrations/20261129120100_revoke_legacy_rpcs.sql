-- Fase 2 de 2: fecha o acesso às RPCs antigas que aceitam `user_uuid` do cliente.
--
-- Aplicar SOMENTE depois que o front que chama get_my_* estiver publicado; o front
-- antigo chama get_balance_before_date / get_min_monthly_main_income e vai parar de
-- carregar o dashboard.
--
-- As funções continuam existindo (REVOKE é reversível com GRANT); o front atual não
-- usa as variantes get_account_*. Se nada mais depender delas, dá para removê-las
-- depois com DROP FUNCTION.

revoke execute on function public.get_balance_before_date(date, uuid) from public, anon, authenticated;
revoke execute on function public.get_min_monthly_main_income(uuid) from public, anon, authenticated;
revoke execute on function public.get_account_balance_before_date(date, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.get_account_min_monthly_main_income(uuid, uuid) from public, anon, authenticated;
