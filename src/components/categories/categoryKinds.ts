import { Home, PiggyBank, Tag, Wallet, type LucideIcon } from 'lucide-react';
import type { CategoryKind } from '../../types/domain';

interface CategoryKindInfo {
  /** Option label in the category form. */
  label: string;
  hint: string;
  /** Group heading in the category list. */
  groupTitle: string;
  groupIcon: LucideIcon;
  activeClass: string;
}

/** Display order: income first, catch-all last. */
export const CATEGORY_KIND_INFO: Record<CategoryKind, CategoryKindInfo> = {
  income: {
    label: 'Entrada Principal',
    hint: 'Fonte principal de receita, como salário.',
    groupTitle: 'Entradas Principais',
    groupIcon: Wallet,
    activeClass: 'active-income',
  },
  essential: {
    label: 'Despesa Essencial',
    hint: 'Conta fixa cobrada todo mês (aluguel, luz, internet).',
    groupTitle: 'Despesas Essenciais',
    groupIcon: Home,
    activeClass: 'active-accent',
  },
  savings: {
    label: 'Economia ou Investimento',
    hint: 'Dinheiro guardado ou investido; não conta como gasto.',
    groupTitle: 'Economias & Investimentos',
    groupIcon: PiggyBank,
    activeClass: 'active-savings',
  },
  variable: {
    label: 'Despesa Variável',
    hint: 'Qualquer outro gasto do dia a dia.',
    groupTitle: 'Outras Categorias',
    groupIcon: Tag,
    activeClass: 'active-neutral',
  },
};

export const CATEGORY_KIND_ORDER: readonly CategoryKind[] = ['income', 'essential', 'savings', 'variable'];
