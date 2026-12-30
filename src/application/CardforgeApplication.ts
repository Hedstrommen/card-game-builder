import type { CardFieldValues } from '../domain/cards/Card';
import type { CardRepository } from '../domain/cards/CardRepository';
import type { CollectionDetails } from '../domain/collections/Collection';
import type { CollectionRepository } from '../domain/collections/CollectionRepository';
import type { EntityId } from '../domain/shared/DomainPrimitives';
import type { CardTemplateRepository } from '../domain/templates/CardTemplateRepository';
import type { CardforgeApplication as ApplicationContract } from './ApplicationContract';
import type { Clock } from './ports/Clock';
import type { IdGenerator } from './ports/IdGenerator';
import type { WorkspaceBackupRepository } from './ports/WorkspaceBackupRepository';
import type { WorkspaceDto } from './WorkspaceDto';
import {
  AssignTemplateToCard,
  CreateCard,
  DeleteCard,
  DuplicateCard,
  UpdateCard,
  type CardTemplateAssignment,
  type CreateCardInput,
  type UpdateCardInput,
} from './use-cases/CardUseCases';
import {
  ChangeCardCollectionMembership,
  CreateCollection,
  DeleteCollection,
  UpdateCollection,
} from './use-cases/CollectionUseCases';
import { GetWorkspace } from './use-cases/GetWorkspace';
import {
  ApplyTemplateToCardType,
  CreateTemplate,
  DeleteTemplate,
  RestoreTemplateVersion,
  SaveTemplateVersion,
  type CreateTemplateInput,
  type SaveTemplateVersionInput,
} from './use-cases/TemplateUseCases';
import { ExportWorkspace, ImportWorkspace } from './use-cases/WorkspaceBackupUseCases';

export class CardforgeApplication implements ApplicationContract {
  private readonly getWorkspaceUseCase: GetWorkspace;
  private readonly createCollectionUseCase: CreateCollection;
  private readonly updateCollectionUseCase: UpdateCollection;
  private readonly deleteCollectionUseCase: DeleteCollection;
  private readonly changeCardCollectionMembershipUseCase: ChangeCardCollectionMembership;
  private readonly createTemplateUseCase: CreateTemplate;
  private readonly saveTemplateVersionUseCase: SaveTemplateVersion;
  private readonly restoreTemplateVersionUseCase: RestoreTemplateVersion;
  private readonly applyTemplateToCardTypeUseCase: ApplyTemplateToCardType;
  private readonly deleteTemplateUseCase: DeleteTemplate;
  private readonly createCardUseCase: CreateCard;
  private readonly updateCardUseCase: UpdateCard;
  private readonly assignTemplateToCardUseCase: AssignTemplateToCard;
  private readonly duplicateCardUseCase: DuplicateCard;
  private readonly deleteCardUseCase: DeleteCard;
  private readonly exportWorkspaceUseCase: ExportWorkspace;
  private readonly importWorkspaceUseCase: ImportWorkspace;

  constructor(
    collectionRepository: CollectionRepository,
    cardTemplateRepository: CardTemplateRepository,
    cardRepository: CardRepository,
    workspaceBackupRepository: WorkspaceBackupRepository,
    idGenerator: IdGenerator,
    clock: Clock,
  ) {
    this.getWorkspaceUseCase = new GetWorkspace(
      collectionRepository,
      cardTemplateRepository,
      cardRepository,
    );
    this.createCollectionUseCase = new CreateCollection(
      collectionRepository,
      idGenerator,
      clock,
    );
    this.updateCollectionUseCase = new UpdateCollection(collectionRepository, clock);
    this.deleteCollectionUseCase = new DeleteCollection(collectionRepository);
    this.changeCardCollectionMembershipUseCase = new ChangeCardCollectionMembership(
      collectionRepository,
      cardRepository,
      clock,
    );
    this.createTemplateUseCase = new CreateTemplate(
      cardTemplateRepository,
      idGenerator,
      clock,
    );
    this.saveTemplateVersionUseCase = new SaveTemplateVersion(
      cardTemplateRepository,
      idGenerator,
      clock,
    );
    this.restoreTemplateVersionUseCase = new RestoreTemplateVersion(
      cardTemplateRepository,
      idGenerator,
      clock,
    );
    this.applyTemplateToCardTypeUseCase = new ApplyTemplateToCardType(
      cardTemplateRepository,
      cardRepository,
      clock,
    );
    this.deleteTemplateUseCase = new DeleteTemplate(cardTemplateRepository, cardRepository);
    this.createCardUseCase = new CreateCard(
      cardRepository,
      cardTemplateRepository,
      collectionRepository,
      idGenerator,
      clock,
    );
    this.updateCardUseCase = new UpdateCard(cardRepository, cardTemplateRepository, clock);
    this.assignTemplateToCardUseCase = new AssignTemplateToCard(
      cardRepository,
      cardTemplateRepository,
      clock,
    );
    this.duplicateCardUseCase = new DuplicateCard(
      cardRepository,
      collectionRepository,
      idGenerator,
      clock,
    );
    this.deleteCardUseCase = new DeleteCard(cardRepository, collectionRepository, clock);
    this.exportWorkspaceUseCase = new ExportWorkspace(this.getWorkspaceUseCase, clock);
    this.importWorkspaceUseCase = new ImportWorkspace(workspaceBackupRepository, clock);
  }

  getWorkspace(): Promise<WorkspaceDto> {
    return this.getWorkspaceUseCase.execute();
  }

  createCollection(details: CollectionDetails) {
    return this.createCollectionUseCase.execute(details);
  }

  updateCollection(collectionId: EntityId, details: CollectionDetails) {
    return this.updateCollectionUseCase.execute(collectionId, details);
  }

  deleteCollection(collectionId: EntityId): Promise<void> {
    return this.deleteCollectionUseCase.execute(collectionId);
  }

  changeCardCollectionMembership(
    cardId: EntityId,
    collectionId: EntityId,
    shouldIncludeCard: boolean,
  ): Promise<void> {
    return this.changeCardCollectionMembershipUseCase.execute(
      cardId,
      collectionId,
      shouldIncludeCard,
    );
  }

  createTemplate(input: CreateTemplateInput) {
    return this.createTemplateUseCase.execute(input);
  }

  saveTemplateVersion(input: SaveTemplateVersionInput) {
    return this.saveTemplateVersionUseCase.execute(input);
  }

  restoreTemplateVersion(templateId: EntityId, versionId: EntityId) {
    return this.restoreTemplateVersionUseCase.execute(templateId, versionId);
  }

  applyTemplateToCardType(templateId: EntityId): Promise<number> {
    return this.applyTemplateToCardTypeUseCase.execute(templateId);
  }

  deleteTemplate(templateId: EntityId): Promise<void> {
    return this.deleteTemplateUseCase.execute(templateId);
  }

  createCard(input: CreateCardInput) {
    return this.createCardUseCase.execute(input);
  }

  updateCard(input: UpdateCardInput) {
    return this.updateCardUseCase.execute(input);
  }

  assignTemplateToCard(
    cardId: EntityId,
    templateId: EntityId,
    assignment: CardTemplateAssignment = {},
  ) {
    return this.assignTemplateToCardUseCase.execute(cardId, templateId, assignment);
  }

  duplicateCard(cardId: EntityId) {
    return this.duplicateCardUseCase.execute(cardId);
  }

  deleteCard(cardId: EntityId): Promise<void> {
    return this.deleteCardUseCase.execute(cardId);
  }

  async exportWorkspace(): Promise<string> {
    const backup = await this.exportWorkspaceUseCase.execute();
    return JSON.stringify(backup, null, 2);
  }

  importWorkspace(serializedBackup: string): Promise<void> {
    return this.importWorkspaceUseCase.execute(serializedBackup);
  }
}

export type { CardFieldValues };
