import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_SETTINGS,
  dismissOnboarding,
  getSettings,
  updateCurrency,
  updateExpectedMonthlyIncome,
  updateInitialBalance,
} from '../api/settings';
import { queryKeys } from '../lib/queryKeys';
import type { UserSettings } from '../types/domain';

/**
 * The signed-in user's settings. TanStack Query is the store, so this is a plain hook
 * (no Provider): every caller shares the same cached query.
 */
export function useSettings() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const queryKey = queryKeys.settings.byUser(user?.id ?? 'signed-out');

  const query = useQuery({ queryKey, queryFn: getSettings, enabled: Boolean(user) });
  const settings = (user && query.data) || DEFAULT_SETTINGS;

  const save = useMutation({
    mutationFn: (write: () => Promise<Partial<UserSettings>>) => write(),
    onSuccess: (patch) => {
      qc.setQueryData<UserSettings>(queryKey, (prev) => ({ ...(prev ?? DEFAULT_SETTINGS), ...patch }));
      // Balance and expected income feed the dashboard projections.
      if ('initialBalance' in patch || 'expectedMonthlyIncome' in patch) {
        void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      }
    },
  });

  return {
    baseCurrency: settings.baseCurrency,
    initialBalance: settings.initialBalance,
    expectedIncome: settings.expectedMonthlyIncome,
    hasSeenOnboarding: settings.hasSeenOnboarding,
    loadingSettings: Boolean(user) && query.isPending,
    updateBaseCurrency: async (currency: string) => {
      await save.mutateAsync(() => updateCurrency(currency));
    },
    updateInitialBalance: async (value: number) => {
      await save.mutateAsync(() => updateInitialBalance(value));
    },
    updateExpectedIncome: async (value: number | null) => {
      await save.mutateAsync(() => updateExpectedMonthlyIncome(value));
    },
    dismissOnboarding: async () => {
      await save.mutateAsync(async () => {
        await dismissOnboarding();
        return { hasSeenOnboarding: true };
      });
    },
  };
}
