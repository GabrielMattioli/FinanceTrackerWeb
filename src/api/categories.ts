import { supabase } from '../supabaseClient';
import { checkError } from './common';
import type { Database } from '../types/supabase';
import type { Category, CategoryInput, CategoryRule, CategoryRuleInput } from '../types/domain';

type CategoryInsert = Database['public']['Tables']['categories']['Insert'];
type CategoryUpdate = Database['public']['Tables']['categories']['Update'];

export const getCategories = async (): Promise<Category[]> => {
  const { data, error } = await supabase.from('categories').select('*').order('name');
  if (error) throw error;
  return data.map((c) => ({
    ...c,
    isEssential: c.is_essential ?? false,
    isSavings: c.is_savings ?? false,
    isMainIncome: c.is_main_income ?? false,
  }));
};

export const createCategory = async (dto: CategoryInput) => {
  const payload: CategoryInsert = {
    name: dto.name,
    color: dto.color,
    is_essential: dto.isEssential,
    is_savings: dto.isSavings,
    is_main_income: dto.isMainIncome,
  };
  const { data, error } = await supabase.from('categories').insert([payload]).select().single();
  return checkError(error, data);
};

export const updateCategory = async (id: string, dto: CategoryInput) => {
  const payload: CategoryUpdate = {
    name: dto.name,
    color: dto.color,
    is_essential: dto.isEssential,
    is_savings: dto.isSavings,
    is_main_income: dto.isMainIncome,
  };
  const { data, error } = await supabase.from('categories').update(payload).eq('id', id).select().single();
  return checkError(error, data);
};

export const deleteCategory = async (id: string): Promise<void> => {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
};

export const bulkDeleteCategories = async (categoryIds: string[]): Promise<void> => {
  const { error } = await supabase.from('categories').delete().in('id', categoryIds);
  if (error) throw error;
};

// --- Category Rules ---
export const getCategoryRules = async (): Promise<CategoryRule[]> => {
  const { data, error } = await supabase
    .from('category_rules')
    .select('*, categories (id, name, color)')
    .order('keyword');
  if (error) throw error;
  return data.map((rule) => ({
    ...rule,
    category: rule.categories,
  }));
};

export interface SaveCategoryRuleResult {
  ruleId: string;
  /** Pending transactions that the rule categorized right away. */
  appliedCount: number;
}

/**
 * Creates (or, with `id`, updates) a rule and applies it to pending transactions in a
 * single database transaction. Creating a keyword that already exists updates that rule.
 */
export const saveCategoryRule = async (
  dto: CategoryRuleInput & { id?: string }
): Promise<SaveCategoryRuleResult> => {
  const { data, error } = await supabase.rpc('save_category_rule', {
    p_keyword: dto.keyword,
    p_category_id: dto.categoryId,
    p_rule_id: dto.id,
  });

  if (error) {
    if (error.code === '23505') throw new Error('Já existe outra regra com essa palavra-chave.');
    throw new Error(error.message);
  }

  const row = data?.[0];
  if (!row) throw new Error('Não foi possível salvar a regra.');
  return { ruleId: row.rule_id, appliedCount: row.applied_count };
};

export const deleteCategoryRule = async (id: string): Promise<void> => {
  const { error } = await supabase.from('category_rules').delete().eq('id', id);
  if (error) throw error;
};
