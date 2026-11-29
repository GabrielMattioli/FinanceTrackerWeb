import { useRef, useState, type FormEvent } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { CATEGORY_KIND_INFO, CATEGORY_KIND_ORDER } from './categoryKinds';
import type { Category, CategoryInput, CategoryKind } from '../../types/domain';

const DEFAULT_COLOR = '#6366f1';
const DEFAULT_COLORS = [
  '#ef4444', '#f43f5e', '#ec4899',
  '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6',
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#64748b', '#52525b', '#78716c',
];

interface CategoryModalProps {
  isOpen: boolean;
  /** Category being edited; null/undefined creates a new one. */
  category?: Category | null;
  saving: boolean;
  onSubmit: (dto: CategoryInput) => void;
  onClose: () => void;
}

/** Mount with a `key` per category so the form resets when switching between them. */
export function CategoryModal({ isOpen, category, saving, onSubmit, onClose }: CategoryModalProps) {
  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState(category?.color || DEFAULT_COLOR);
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? 'variable');
  const colorRef = useRef<HTMLInputElement>(null);
  const isEditing = Boolean(category);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onSubmit({ name: trimmed, color, kind });
  };

  return (
    <Modal
      isOpen={isOpen}
      title={isEditing ? 'Editar Categoria' : 'Nova Categoria'}
      onClose={onClose}
      maxWidth={520}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="category-form" className="btn btn-primary" disabled={!name.trim() || saving}>
            {saving ? <span className="spinner" /> : isEditing ? <Edit2 size={15} /> : <Plus size={15} />}
            {isEditing ? 'Salvar' : 'Criar'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="label" htmlFor="category-name-input">
            Nome
          </label>
          <input
            id="category-name-input"
            className="input"
            placeholder="Ex: Alimentação, Transporte..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
          />
        </div>

        <div className="form-group">
          <span className="label">Cor</span>
          <div className="color-picker-wrapper" style={{ flexWrap: 'wrap', gap: 8 }}>
            {DEFAULT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-swatch-option ${color === c ? 'selected' : ''}`}
                onClick={() => setColor(c)}
                aria-label={`Selecionar cor ${c}`}
                aria-pressed={color === c}
                style={{ background: c, boxShadow: color === c ? `0 0 0 2px ${c}` : 'none' }}
              />
            ))}
            <button
              type="button"
              className="color-swatch"
              style={{
                background: color,
                width: 28,
                height: 28,
                borderRadius: 8,
                border: '2px solid var(--border-color)',
                position: 'relative',
              }}
              onClick={() => colorRef.current?.click()}
              title="Cor personalizada"
              aria-label="Escolher cor personalizada"
            >
              <span style={{ fontSize: 12, position: 'absolute', bottom: -2, right: -2 }} aria-hidden="true">
                🎨
              </span>
            </button>
            <input
              ref={colorRef}
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Seletor de cor personalizada"
            />
          </div>
        </div>

        <fieldset className="kind-picker">
          <legend className="label">Tipo</legend>
          {CATEGORY_KIND_ORDER.map((value) => {
            const info = CATEGORY_KIND_INFO[value];
            return (
              <label key={value} className={`option-card ${kind === value ? info.activeClass : ''}`}>
                <input
                  type="radio"
                  name="category-kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                />
                <span>
                  <span className="option-card-title">{info.label}</span>
                  <span className="option-card-hint">{info.hint}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      </form>
    </Modal>
  );
}
