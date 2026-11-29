import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { NAV_SECTIONS } from '../navigation';

interface SidebarProps {
  pendingCount?: number;
  /** Mobile drawer state (the sidebar is always visible on desktop). */
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ pendingCount = 0, isOpen = false, onClose }: SidebarProps) {
  const { signOut } = useAuth();
  const asideRef = useRef<HTMLElement>(null);

  // Mobile drawer: Esc closes it, focus moves in on open and back on close.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    asideRef.current?.querySelector<HTMLElement>('a, button')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      toast.error('Não foi possível sair. Tente novamente.');
    }
  };

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />}
      <aside ref={asideRef} className={`sidebar ${isOpen ? 'mobile-open' : ''}`} aria-label="Navegação principal">
        <div className="sidebar-logo">
          <div className="logo-icon" aria-hidden="true">
            <Wallet size={20} />
          </div>
          <h1>FinanceTracker</h1>
          <p>Controle Financeiro Pessoal</p>
        </div>

        <nav className="sidebar-nav" onClick={onClose}>
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="sidebar-section">
              <span className="sidebar-section-label">{section.label}</span>
              {section.items.map(({ path, label, icon: Icon }) => (
                <NavLink
                  key={path}
                  viewTransition
                  to={path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  {path === '/pending' && pendingCount > 0 && (
                    <span className="nav-badge" aria-label={`${pendingCount} pendentes`}>
                      {pendingCount > 99 ? '99+' : pendingCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" onClick={() => void handleSignOut()} className="nav-link nav-link-danger">
            <LogOut size={16} aria-hidden="true" />
            Sair
          </button>
        </div>
      </aside>
    </>
  );
}
