import {
  type EntityId,
  type IsoDateString,
  requireEntityId,
  requireNonEmptyText,
} from '../shared/DomainPrimitives';
import type { CardType } from '../templates/CardType';
import type { CardTemplate } from '../templates/CardTemplate';
import type { TemplateVersion } from '../templates/TemplateVersion';

export type CardFieldValues = Record<string, string>;

export interface CardSnapshot {
  id: EntityId;
  name: string;
  templateId: EntityId;
  templateVersionId: EntityId;
  cardType: CardType;
  fieldValues: CardFieldValues;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export class Card {
  private constructor(private readonly state: CardSnapshot) {}

  static create(
    id: EntityId,
    name: string,
    templateId: EntityId,
    templateVersionId: EntityId,
    cardType: CardType,
    fieldValues: CardFieldValues,
    timestamp: IsoDateString,
  ): Card {
    return new Card({
      id: requireEntityId(id, 'Card id'),
      name: requireNonEmptyText(name, 'Card name', 80),
      templateId: requireEntityId(templateId, 'Template id'),
      templateVersionId: requireEntityId(templateVersionId, 'Template version id'),
      cardType,
      fieldValues: { ...fieldValues },
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  static fromSnapshot(snapshot: CardSnapshot): Card {
    const card = Card.create(
      snapshot.id,
      snapshot.name,
      snapshot.templateId,
      snapshot.templateVersionId,
      snapshot.cardType,
      snapshot.fieldValues,
      snapshot.createdAt,
    );
    card.state.updatedAt = snapshot.updatedAt;
    return card;
  }

  get id(): EntityId {
    return this.state.id;
  }

  get name(): string {
    return this.state.name;
  }

  get templateId(): EntityId {
    return this.state.templateId;
  }

  get templateVersionId(): EntityId {
    return this.state.templateVersionId;
  }

  get cardType(): CardType {
    return this.state.cardType;
  }

  get fieldValues(): Readonly<CardFieldValues> {
    return { ...this.state.fieldValues };
  }

  get createdAt(): IsoDateString {
    return this.state.createdAt;
  }

  get updatedAt(): IsoDateString {
    return this.state.updatedAt;
  }

  updateDetails(
    name: string,
    fieldValues: CardFieldValues,
    changedAt: IsoDateString,
  ): void {
    this.state.name = requireNonEmptyText(name, 'Card name', 80);
    this.state.fieldValues = { ...fieldValues };
    this.state.updatedAt = changedAt;
  }

  applyTemplate(template: CardTemplate, changedAt: IsoDateString): void {
    const currentVersion = template.currentVersion;
    const previousFieldValues = this.state.fieldValues;
    const updatedFieldValues: CardFieldValues = {};

    for (const field of currentVersion.fields) {
      updatedFieldValues[field.key] =
        previousFieldValues[field.key] ?? field.defaultValue;
    }

    this.state.templateId = template.id;
    this.state.templateVersionId = currentVersion.id;
    this.state.cardType = template.cardType;
    this.state.fieldValues = updatedFieldValues;
    this.state.updatedAt = changedAt;
  }

  isUsingCurrentTemplate(template: CardTemplate): boolean {
    return (
      this.state.templateId === template.id &&
      this.state.templateVersionId === template.currentVersionId
    );
  }

  toSnapshot(): CardSnapshot {
    return {
      ...this.state,
      fieldValues: { ...this.state.fieldValues },
    };
  }
}

export function findCardValidationErrors(
  cardName: string,
  fieldValues: CardFieldValues,
  templateVersion: TemplateVersion,
): string[] {
  const validationErrors: string[] = [];

  if (!cardName.trim()) {
    validationErrors.push('Card name is required.');
  }

  for (const field of templateVersion.fields) {
    if (field.required && !(fieldValues[field.key] ?? '').trim()) {
      validationErrors.push(`${field.label} is required.`);
    }

    if (
      field.type === 'number' &&
      (fieldValues[field.key] ?? '').trim() &&
      !Number.isFinite(Number(fieldValues[field.key]))
    ) {
      validationErrors.push(`${field.label} must be a number.`);
    }
  }

  return validationErrors;
}
