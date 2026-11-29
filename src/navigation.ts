import { Clock, HelpCircle, History, LayoutDashboard, Settings, Tag, type LucideIcon } from 'lucide-react';

export interface NavItem {
  path: string;
  /** Sidebar label. */
  label: string;
  /** Topbar title. */
  title: string;
  icon: LucideIcon;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

/** Single source for the sidebar and the page titles. */
export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Visão Geral',
    items: [{ path: '/dashboard', label: 'Dashboard', title: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Transações',
    items: [
      { path: '/pending', label: 'Pendentes', title: 'Transações Pendentes', icon: Clock },
      { path: '/history', label: 'Histórico', title: 'Histórico', icon: History },
    ],
  },
  {
    label: 'Configurações',
    items: [
      { path: '/categories', label: 'Categorias', title: 'Categorias', icon: Tag },
      { path: '/settings', label: 'Configurações', title: 'Configurações', icon: Settings },
      { path: '/help', label: 'Ajuda', title: 'Ajuda', icon: HelpCircle },
    ],
  },
];

export function pageTitle(pathname: string): string {
  for (const section of NAV_SECTIONS) {
    const item = section.items.find((i) => i.path === pathname);
    if (item) return item.title;
  }
  return 'FinanceTracker';
}
