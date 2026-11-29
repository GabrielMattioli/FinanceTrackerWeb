import { useId, useRef, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { List, Hash, type LucideIcon } from 'lucide-react';
import CategoryManager from '../components/categories/CategoryManager';
import RuleManager from '../components/categories/RuleManager';

type TabId = 'categories' | 'rules';

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'categories', label: 'Categorias', icon: List },
  { id: 'rules', label: 'Categorização Automática', icon: Hash },
];

export default function CategoriesPage() {
  // Tab in the URL (?tab=rules) so the back button and links keep it.
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: TabId = searchParams.get('tab') === 'rules' ? 'rules' : 'categories';
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const idPrefix = useId();

  const selectTab = (tab: TabId, focus = false) => {
    setSearchParams(tab === 'categories' ? {} : { tab }, { replace: true });
    if (focus) tabRefs.current[tab]?.focus();
  };

  // WAI-ARIA tabs pattern: arrows move between tabs, Home/End jump to the ends.
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.findIndex((t) => t.id === activeTab);
    const next =
      event.key === 'ArrowRight' ? (index + 1) % TABS.length
      : event.key === 'ArrowLeft' ? (index - 1 + TABS.length) % TABS.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? TABS.length - 1
      : null;
    if (next === null) return;
    event.preventDefault();
    selectTab(TABS[next].id, true);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Categorias & Automação</h2>
          <p>Gerencie suas categorias e regras de automação</p>
        </div>
      </div>

      <div role="tablist" aria-label="Gerenciamento de categorias" className="tab-list">
        {TABS.map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${id}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${id}`}
              tabIndex={selected ? 0 : -1}
              className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => selectTab(id)}
              onKeyDown={onTabKeyDown}
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`${idPrefix}-panel-${activeTab}`} aria-labelledby={`${idPrefix}-tab-${activeTab}`}>
        {activeTab === 'categories' ? <CategoryManager /> : <RuleManager />}
      </div>
    </div>
  );
}
