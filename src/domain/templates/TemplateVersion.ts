import type { EntityId, IsoDateString } from '../shared/DomainPrimitives';
import { requireNonEmptyText } from '../shared/DomainPrimitives';
import { TemplateField, validateUniqueFieldKeys, type TemplateFieldSnapshot } from './TemplateField';
import { TemplateLayout, type TemplateLayoutSnapshot } from './TemplateLayout';

export interface TemplateVersionSnapshot {
  id: EntityId;
  versionNumber: number;
  note: string;
  fields: TemplateFieldSnapshot[];
  layout: TemplateLayoutSnapshot;
  createdAt: IsoDateString;
}

export class TemplateVersion {
  private constructor(private readonly state: TemplateVersionSnapshot) {}

  static create(
    id: EntityId,
    versionNumber: number,
    note: string,
    fieldSnapshots: TemplateFieldSnapshot[],
    layoutSnapshot: TemplateLayoutSnapshot,
    createdAt: IsoDateString,
  ): TemplateVersion {
    if (!Number.isInteger(versionNumber) || versionNumber < 1) {
      throw new Error('Template version numbers must be positive integers.');
    }

    const fields = fieldSnapshots.map((fieldSnapshot) =>
      TemplateField.fromSnapshot(fieldSnapshot),
    );
    validateUniqueFieldKeys(fields);

    return new TemplateVersion({
      id,
      versionNumber,
      note: note.trim(),
      fields: fields.map((field) => field.toSnapshot()),
      layout: TemplateLayout.fromSnapshot(layoutSnapshot).toSnapshot(),
      createdAt,
    });
  }

  static fromSnapshot(snapshot: TemplateVersionSnapshot): TemplateVersion {
    return TemplateVersion.create(
      snapshot.id,
      snapshot.versionNumber,
      snapshot.note,
      snapshot.fields,
      snapshot.layout,
      snapshot.createdAt,
    );
  }

  get id(): EntityId {
    return this.state.id;
  }

  get versionNumber(): number {
    return this.state.versionNumber;
  }

  get note(): string {
    return this.state.note;
  }

  get createdAt(): IsoDateString {
    return this.state.createdAt;
  }

  get fields(): readonly TemplateField[] {
    return this.state.fields.map((fieldSnapshot) =>
      TemplateField.fromSnapshot(fieldSnapshot),
    );
  }

  get layout(): TemplateLayout {
    return TemplateLayout.fromSnapshot(this.state.layout);
  }

  toSnapshot(): TemplateVersionSnapshot {
    return {
      ...this.state,
      fields: this.state.fields.map((field) => ({
        ...field,
        options: [...field.options],
      })),
      layout: { ...this.state.layout },
    };
  }
}

export function createInitialTemplateVersion(
  id: EntityId,
  fieldSnapshots: TemplateFieldSnapshot[],
  layoutSnapshot: TemplateLayoutSnapshot,
  createdAt: IsoDateString,
): TemplateVersion {
  return TemplateVersion.create(
    id,
    1,
    requireNonEmptyText('Initial version', 'Version note', 120),
    fieldSnapshots,
    layoutSnapshot,
    createdAt,
  );
}
