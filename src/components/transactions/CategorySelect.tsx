import type { CSSProperties } from 'react';
import type { Category } from '../../types/domain';

interface CategorySelectProps {
  categories: readonly Category[];
  value: string;
  onChange: (categoryId: string) => void;
  placeholder: string;
  /** When true the placeholder can't be picked back (e.g. an already categorized row). */
  placeholderDisabled?: boolean;
  ariaLabel?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  required?: boolean;
  disabled?: boolean;
}

export function CategorySelect({
  categories,
  value,
  onChange,
  placeholder,
  placeholderDisabled = false,
  ariaLabel,
  id,
  className = 'select',
  style,
  required,
  disabled,
}: CategorySelectProps) {
  return (
    <select
      id={id}
      className={className}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={style}
      required={required}
      disabled={disabled}
    >
      <option value="" disabled={placeholderDisabled}>
        {placeholder}
      </option>
      {categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
