import type { CardSnapshot } from '../domain/cards/Card';
import type { CollectionSnapshot } from '../domain/collections/Collection';
import type { CardTemplateSnapshot } from '../domain/templates/CardTemplate';
import type { IsoDateString } from '../domain/shared/DomainPrimitives';

export interface WorkspaceDto {
  collections: CollectionSnapshot[];
  templates: CardTemplateSnapshot[];
  cards: CardSnapshot[];
}

export interface WorkspaceBackupDto extends WorkspaceDto {
  formatVersion: 1;
  exportedAt: IsoDateString;
}
