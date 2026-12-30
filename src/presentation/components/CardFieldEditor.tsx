import { useId } from 'react';
import type { TemplateFieldSnapshot } from '../../domain/templates/TemplateField';

interface CardFieldEditorProps {
  field: TemplateFieldSnapshot;
  value: string;
  onChange: (value: string) => void;
}

export function CardFieldEditor({ field, value, onChange }: CardFieldEditorProps) {
  const inputId = useId();
  const describedById = `${inputId}-hint`;

  return (
    <div className={`form-field form-field--${field.type}`}>
      <label htmlFor={inputId}>
        {field.label}
        {field.required && <span className="required-marker" aria-label="required"> *</span>}
      </label>
      {field.type === 'textarea' ? (
        <textarea
          id={inputId}
          value={value}
          onChange={(changeEvent) => onChange(changeEvent.target.value)}
          placeholder={field.label}
          rows={field.key === 'rules' ? 6 : 3}
          aria-describedby={describedById}
        />
      ) : field.type === 'select' ? (
        <select
          id={inputId}
          value={value}
          onChange={(changeEvent) => onChange(changeEvent.target.value)}
        >
          {!field.required && <option value="">None</option>}
          {field.options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input
          id={inputId}
          type={field.type === 'number' ? 'number' : 'text'}
          value={value}
          onChange={(changeEvent) => onChange(changeEvent.target.value)}
          placeholder={
            field.type === 'image'
              ? 'https://example.com/artwork.jpg or /artwork/local.svg'
              : `Enter ${field.label.toLowerCase()}`
          }
          aria-describedby={describedById}
        />
      )}
      {field.type === 'image' && (
        <span className="field-hint" id={describedById}>
          Use an image URL or a local path from your project.
        </span>
      )}
    </div>
  );
}
