export type EntityId = string;
export type IsoDateString = string;

export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}

export function requireNonEmptyText(
  value: string,
  fieldLabel: string,
  maximumLength = 120,
): string {
  const normalizedValue = value.trim();

  if (!normalizedValue) {
    throw new DomainValidationError(`${fieldLabel} is required.`);
  }

  if (normalizedValue.length > maximumLength) {
    throw new DomainValidationError(
      `${fieldLabel} must be ${maximumLength} characters or fewer.`,
    );
  }

  return normalizedValue;
}

export function requireHexColor(value: string, fieldLabel = 'Accent color'): string {
  const normalizedValue = value.trim();

  if (!/^#[0-9a-fA-F]{6}$/.test(normalizedValue)) {
    throw new DomainValidationError(`${fieldLabel} must be a six-digit hex color.`);
  }

  return normalizedValue.toLowerCase();
}

export function requireEntityId(value: string, fieldLabel: string): string {
  return requireNonEmptyText(value, fieldLabel, 100);
}
