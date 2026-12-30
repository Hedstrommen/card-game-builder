import type { CardFieldValues, CardSnapshot } from '../domain/cards/Card';
import type {
  CollectionDetails,
  CollectionSnapshot,
} from '../domain/collections/Collection';
import type { EntityId } from '../domain/shared/DomainPrimitives';
import type { CardTemplateSnapshot } from '../domain/templates/CardTemplate';
import type { WorkspaceDto } from './WorkspaceDto';
import type {
  CardTemplateAssignment,
  CreateCardInput,
  UpdateCardInput,
} from './use-cases/CardUseCases';
import type {
  CreateTemplateInput,
  SaveTemplateVersionInput,
} from './use-cases/TemplateUseCases';

export interface CardforgeApplication {
  getWorkspace(): Promise<WorkspaceDto>;
  createCollection(details: CollectionDetails): Promise<CollectionSnapshot>;
  updateCollection(
    collectionId: EntityId,
    details: CollectionDetails,
  ): Promise<CollectionSnapshot>;
  deleteCollection(collectionId: EntityId): Promise<void>;
  changeCardCollectionMembership(
    cardId: EntityId,
    collectionId: EntityId,
    shouldIncludeCard: boolean,
  ): Promise<void>;
  createTemplate(input: CreateTemplateInput): Promise<CardTemplateSnapshot>;
  saveTemplateVersion(input: SaveTemplateVersionInput): Promise<CardTemplateSnapshot>;
  restoreTemplateVersion(
    templateId: EntityId,
    versionId: EntityId,
  ): Promise<CardTemplateSnapshot>;
  applyTemplateToCardType(templateId: EntityId): Promise<number>;
  deleteTemplate(templateId: EntityId): Promise<void>;
  createCard(input: CreateCardInput): Promise<CardSnapshot>;
  updateCard(input: UpdateCardInput): Promise<CardSnapshot>;
  assignTemplateToCard(
    cardId: EntityId,
    templateId: EntityId,
    assignment?: CardTemplateAssignment,
  ): Promise<CardSnapshot>;
  duplicateCard(cardId: EntityId): Promise<CardSnapshot>;
  deleteCard(cardId: EntityId): Promise<void>;
  exportWorkspace(): Promise<string>;
  importWorkspace(serializedBackup: string): Promise<void>;
}

export type { CardFieldValues };
