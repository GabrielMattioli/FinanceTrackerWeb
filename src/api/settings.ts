import { supabase } from '../supabaseClient';
import type { SettingsPatch, UserSettings } from '../types/domain';

export const DEFAULT_SETTINGS: UserSettings = {
  baseCurrency: 'EUR',
  initialBalance: 0,
  expectedMonthlyIncome: null,
  hasSeenOnboarding: false,
};

/**
 * Writes the signed-in user's settings in a single upsert. RLS scopes the row and
 * user_id defaults to auth.uid(); settings_user_id_key guarantees one row per user.
 */
const saveSettings = async (patch: SettingsPatch) => {
  const { data, error } = await supabase
    .from('settings')
    .upsert(patch, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const getSettings = async (): Promise<UserSettings> => {
  const { data, error } = await supabase.from('settings').select('*').maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_SETTINGS;

  return {
    baseCurrency: data.base_currency || DEFAULT_SETTINGS.baseCurrency,
    initialBalance: data.initial_balance ?? 0,
    expectedMonthlyIncome: data.expected_monthly_income,
    hasSeenOnboarding: data.has_seen_onboarding ?? false,
  };
};

export const updateInitialBalance = async (initialBalance: number) => {
  const data = await saveSettings({ initial_balance: initialBalance });
  return { initialBalance: data.initial_balance ?? 0 };
};

export const updateCurrency = async (baseCurrency: string) => {
  const data = await saveSettings({ base_currency: baseCurrency });
  return { baseCurrency: data.base_currency || DEFAULT_SETTINGS.baseCurrency };
};

export const dismissOnboarding = async () => {
  await saveSettings({ has_seen_onboarding: true });
};

export const updateExpectedMonthlyIncome = async (expectedIncome: number | null) => {
  const data = await saveSettings({ expected_monthly_income: expectedIncome });
  return { expectedMonthlyIncome: data.expected_monthly_income };
};
