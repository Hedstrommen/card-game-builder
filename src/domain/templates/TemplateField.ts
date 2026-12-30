import {
  DomainValidationError,
  type EntityId,
  requireEntityId,
  requireNonEmptyText,
} from '../shared/DomainPrimitives';

export const TEMPLATE_FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'select',
  'image',
] as const;

export type TemplateFieldType = (typeof TEMPLATE_FIELD_TYPES)[number];
export type TemplateFieldPlacement = 'header' | 'artwork' | 'body' | 'footer';

export interface TemplateFieldSnapshot {
  id: EntityId;
  key: string;
  label: string;
  type: TemplateFieldType;
  placement: TemplateFieldPlacement;
  required: boolean;
  defaultValue: string;
  options: string[];
}

export class TemplateField {
  private constructor(private readonly state: TemplateFieldSnapshot) {}

  static fromSnapshot(snapshot: TemplateFieldSnapshot): TemplateField {
    const normalizedKey = snapshot.key.trim();

    if (!/^[a-z][a-zA-Z0-9]*$/.test(normalizedKey)) {
      throw new DomainValidationError(
        'Field keys must start with a lowercase letter and contain only letters and numbers.',
      );
    }

    if (snapshot.type === 'select' && snapshot.options.length === 0) {
      throw new DomainValidationError('Select fields need at least one option.');
    }

    return new TemplateField({
      id: requireEntityId(snapshot.id, 'Field id'),
      key: normalizedKey,
      label: requireNonEmptyText(snapshot.label, 'Field label', 60),
      type: snapshot.type,
      placement: snapshot.placement,
      required: snapshot.required,
      defaultValue: snapshot.defaultValue,
      options: snapshot.options.map((option) => option.trim()).filter(Boolean),
    });
  }

  get id(): EntityId {
    return this.state.id;
  }

  get key(): string {
    return this.state.key;
  }

  get label(): string {
    return this.state.label;
  }

  get type(): TemplateFieldType {
    return this.state.type;
  }

  get placement(): TemplateFieldPlacement {
    return this.state.placement;
  }

  get required(): boolean {
    return this.state.required;
  }

  get defaultValue(): string {
    return this.state.defaultValue;
  }

  get options(): readonly string[] {
    return this.state.options;
  }

  toSnapshot(): TemplateFieldSnapshot {
    return {
      ...this.state,
      options: [...this.state.options],
    };
  }
}

export function validateUniqueFieldKeys(fields: readonly TemplateField[]): void {
  const fieldKeys = fields.map((field) => field.key);

  if (new Set(fieldKeys).size !== fieldKeys.length) {
    throw new DomainValidationError('Each template field must have a unique key.');
  }
}
