import type { Tables } from './supabase';

export type CategoryRow = Tables<'categories'>;
export type CategoryRuleRow = Tables<'category_rules'>;
export type TransactionRow = Tables<'transactions'>;
export type SettingsRow = Tables<'settings'>;

export interface CategorySummary {
  id: string;
  name: string;
  color: string | null;
}

/**
 * What a category means for the dashboard. Exactly one per category:
 * - income: "Receita" — money coming in (counts as "Entradas", drives the expected income)
 * - essential: fixed monthly bill (tracked in "Contas Fixas")
 * - savings: money set aside or invested (counts as "Poupado", not as spending)
 * - variable: every other expense
 */
export const CATEGORY_KINDS = ['income', 'essential', 'savings', 'variable'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export function toCategoryKind(value: string | null | undefined): CategoryKind {
  return CATEGORY_KINDS.includes(value as CategoryKind) ? (value as CategoryKind) : 'variable';
}

export interface Category extends Omit<CategoryRow, 'kind'> {
  kind: CategoryKind;
}

export interface CategoryInput {
  name: string;
  color: string;
  kind: CategoryKind;
}

export interface CategoryRule extends CategoryRuleRow {
  category: CategorySummary | null;
}

export interface CategoryRuleInput {
  keyword: string;
  categoryId: string;
}

export interface Transaction extends TransactionRow {
  category: CategorySummary | null;
}

export interface UserSettings {
  baseCurrency: string;
  initialBalance: number;
  expectedMonthlyIncome: number | null;
  hasSeenOnboarding: boolean;
}

export interface SettingsPatch {
  base_currency?: string;
  initial_balance?: number;
  expected_monthly_income?: number | null;
  has_seen_onboarding?: boolean;
}

export interface YearlyMonthSummary {
  month: number;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  hasData: boolean;
}
