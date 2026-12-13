import { Upload, Menu } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

interface TopbarProps {
  title: string;
  onImportClick: () => void;
  onMenuClick?: () => void;
}

export default function Topbar({ title, onImportClick, onMenuClick }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-title-container" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={onMenuClick}
          aria-label="Abrir menu de navegação"
        >
          <Menu size={20} />
        </button>
        <span className="topbar-title">{title}</span>
      </div>
      <div className="topbar-actions">
        <ThemeToggle />
        <button type="button" className="btn btn-primary" onClick={onImportClick}>
          <Upload size={15} />
          Importar
        </button>
      </div>
    </header>
  );
}
