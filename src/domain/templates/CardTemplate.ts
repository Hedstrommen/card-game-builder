import {
  DomainValidationError,
  type EntityId,
  type IsoDateString,
  requireEntityId,
  requireNonEmptyText,
} from '../shared/DomainPrimitives';
import type { CardType } from './CardType';
import type { TemplateFieldSnapshot } from './TemplateField';
import type { TemplateLayoutSnapshot } from './TemplateLayout';
import { TemplateVersion, type TemplateVersionSnapshot } from './TemplateVersion';

export interface CardTemplateSnapshot {
  id: EntityId;
  name: string;
  description: string;
  cardType: CardType;
  versions: TemplateVersionSnapshot[];
  currentVersionId: EntityId;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export class CardTemplate {
  private constructor(private readonly state: CardTemplateSnapshot) {}

  static create(
    id: EntityId,
    name: string,
    description: string,
    cardType: CardType,
    initialVersion: TemplateVersion,
    timestamp: IsoDateString,
  ): CardTemplate {
    if (initialVersion.versionNumber !== 1) {
      throw new DomainValidationError('A new template must start at version 1.');
    }

    return new CardTemplate({
      id: requireEntityId(id, 'Template id'),
      name: requireNonEmptyText(name, 'Template name', 80),
      description: description.trim(),
      cardType,
      versions: [initialVersion.toSnapshot()],
      currentVersionId: initialVersion.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  static fromSnapshot(snapshot: CardTemplateSnapshot): CardTemplate {
    if (snapshot.versions.length === 0) {
      throw new DomainValidationError('A template must contain at least one version.');
    }

    const versions = snapshot.versions.map((versionSnapshot) =>
      TemplateVersion.fromSnapshot(versionSnapshot).toSnapshot(),
    );

    if (!versions.some((version) => version.id === snapshot.currentVersionId)) {
      throw new DomainValidationError('The current template version does not exist.');
    }

    return new CardTemplate({
      id: requireEntityId(snapshot.id, 'Template id'),
      name: requireNonEmptyText(snapshot.name, 'Template name', 80),
      description: snapshot.description.trim(),
      cardType: snapshot.cardType,
      versions,
      currentVersionId: snapshot.currentVersionId,
      createdAt: snapshot.createdAt,
      updatedAt: snapshot.updatedAt,
    });
  }

  get id(): EntityId {
    return this.state.id;
  }

  get name(): string {
    return this.state.name;
  }

  get description(): string {
    return this.state.description;
  }

  get cardType(): CardType {
    return this.state.cardType;
  }

  get currentVersionId(): EntityId {
    return this.state.currentVersionId;
  }

  get updatedAt(): IsoDateString {
    return this.state.updatedAt;
  }

  get versions(): readonly TemplateVersion[] {
    return this.state.versions.map((versionSnapshot) =>
      TemplateVersion.fromSnapshot(versionSnapshot),
    );
  }

  get currentVersion(): TemplateVersion {
    return this.getVersion(this.state.currentVersionId);
  }

  getVersion(versionId: EntityId): TemplateVersion {
    const versionSnapshot = this.state.versions.find((version) => version.id === versionId);

    if (!versionSnapshot) {
      throw new DomainValidationError(`Template version "${versionId}" was not found.`);
    }

    return TemplateVersion.fromSnapshot(versionSnapshot);
  }

  updateDetails(
    name: string,
    description: string,
    changedAt: IsoDateString,
  ): void {
    this.state.name = requireNonEmptyText(name, 'Template name', 80);
    this.state.description = description.trim();
    this.state.updatedAt = changedAt;
  }

  createVersion(
    versionId: EntityId,
    note: string,
    fieldSnapshots: TemplateFieldSnapshot[],
    layoutSnapshot: TemplateLayoutSnapshot,
    changedAt: IsoDateString,
  ): TemplateVersion {
    const nextVersionNumber = Math.max(
      ...this.state.versions.map((version) => version.versionNumber),
    ) + 1;
    const newVersion = TemplateVersion.create(
      versionId,
      nextVersionNumber,
      note,
      fieldSnapshots,
      layoutSnapshot,
      changedAt,
    );

    this.state.versions.push(newVersion.toSnapshot());
    this.state.currentVersionId = newVersion.id;
    this.state.updatedAt = changedAt;
    return newVersion;
  }

  restoreVersion(
    versionId: EntityId,
    newVersionId: EntityId,
    changedAt: IsoDateString,
  ): TemplateVersion {
    const versionToRestore = this.getVersion(versionId);
    return this.createVersion(
      newVersionId,
      `Restored from version ${versionToRestore.versionNumber}`,
      versionToRestore.toSnapshot().fields,
      versionToRestore.toSnapshot().layout,
      changedAt,
    );
  }

  toSnapshot(): CardTemplateSnapshot {
    return {
      ...this.state,
      versions: this.state.versions.map((version) => ({
        ...version,
        fields: version.fields.map((field) => ({
          ...field,
          options: [...field.options],
        })),
        layout: { ...version.layout },
      })),
    };
  }
}
