import { supabase } from '../supabaseClient';
import { checkError, getAuthenticatedUser } from './common';
import type { SettingsPatch, UserSettings } from '../types/domain';

const updateSettingsPatch = async (patch: SettingsPatch) => {
  const user = await getAuthenticatedUser();
  const { data: existing, error: fetchError } = await supabase
    .from('settings')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (existing) {
    const { data, error } = await supabase
      .from('settings')
      .update(patch)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('settings')
    .insert({ ...patch, user_id: user.id })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const getSettings = async (): Promise<UserSettings> => {
  const user = await getAuthenticatedUser();
  const { data, error } = await supabase.from('settings').select('*').eq('user_id', user.id).maybeSingle();

  if (error) {
    checkError(error, data);
  }

  // Se não existir (maybeSingle retorna null), retorna um padrão
  if (!data) {
    return { baseCurrency: 'EUR', initialBalance: 0, expectedMonthlyIncome: null, has_seen_onboarding: false };
  }

  return {
    baseCurrency: data.base_currency || 'EUR',
    initialBalance: data.initial_balance || 0,
    expectedMonthlyIncome: data.expected_monthly_income,
    has_seen_onboarding: data.has_seen_onboarding || false
  };
};

export const updateInitialBalance = async (initialBalance: number) => {
  const data = await updateSettingsPatch({ initial_balance: initialBalance });
  return { initialBalance: data.initial_balance };
};

export const updateCurrency = async (baseCurrency: string) => {
  const data = await updateSettingsPatch({ base_currency: baseCurrency });
  return { baseCurrency: data.base_currency };
};

export const dismissOnboarding = async () => {
  const data = await updateSettingsPatch({ has_seen_onboarding: true });
  return data.has_seen_onboarding;
};

export const updateExpectedMonthlyIncome = async (expectedIncome: number | null) => {
  const data = await updateSettingsPatch({ expected_monthly_income: expectedIncome });
  return { expectedMonthlyIncome: data.expected_monthly_income };
};
