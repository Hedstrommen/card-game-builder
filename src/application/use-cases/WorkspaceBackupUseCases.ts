import { Card } from '../../domain/cards/Card';
import { Collection } from '../../domain/collections/Collection';
import { CardTemplate } from '../../domain/templates/CardTemplate';
import { ApplicationError } from '../ApplicationError';
import type { Clock } from '../ports/Clock';
import type { WorkspaceBackupRepository } from '../ports/WorkspaceBackupRepository';
import type { WorkspaceBackupDto, WorkspaceDto } from '../WorkspaceDto';
import type { GetWorkspace } from './GetWorkspace';

export class ExportWorkspace {
  constructor(
    private readonly getWorkspace: GetWorkspace,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<WorkspaceBackupDto> {
    const workspace = await this.getWorkspace.execute();
    return {
      formatVersion: 1,
      exportedAt: this.clock.now(),
      ...workspace,
    };
  }
}

export class ImportWorkspace {
  constructor(
    private readonly workspaceBackupRepository: WorkspaceBackupRepository,
    private readonly clock: Clock,
  ) {}

  async execute(serializedBackup: string): Promise<void> {
    const parsedBackup = this.parseBackup(serializedBackup);
    const collections = parsedBackup.collections.map((snapshot) =>
      Collection.fromSnapshot(snapshot).toSnapshot(),
    );
    const templates = parsedBackup.templates.map((snapshot) =>
      CardTemplate.fromSnapshot(snapshot).toSnapshot(),
    );
    const cards = parsedBackup.cards.map((snapshot) =>
      Card.fromSnapshot(snapshot).toSnapshot(),
    );

    this.assertValidReferences({ collections, templates, cards });
    await this.workspaceBackupRepository.replaceAll({
      formatVersion: 1,
      exportedAt: this.clock.now(),
      collections,
      templates,
      cards,
    });
  }

  private parseBackup(serializedBackup: string): WorkspaceBackupDto {
    try {
      const parsedBackup: unknown = JSON.parse(serializedBackup);

      if (!parsedBackup || typeof parsedBackup !== 'object') {
        throw new Error('Backup must be an object.');
      }

      const backupCandidate = parsedBackup as Partial<WorkspaceBackupDto>;

      if (
        backupCandidate.formatVersion !== 1 ||
        !Array.isArray(backupCandidate.collections) ||
        !Array.isArray(backupCandidate.templates) ||
        !Array.isArray(backupCandidate.cards)
      ) {
        throw new Error('Backup format is not supported.');
      }

      return backupCandidate as WorkspaceBackupDto;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Invalid JSON.';
      throw new ApplicationError(
        `This backup could not be imported: ${errorMessage}`,
        'invalid_backup',
      );
    }
  }

  private assertValidReferences(workspace: WorkspaceDto): void {
    const collectionIds = new Set(workspace.collections.map((collection) => collection.id));
    const templateIds = new Set(workspace.templates.map((template) => template.id));
    const cardIds = new Set(workspace.cards.map((card) => card.id));

    if (
      collectionIds.size !== workspace.collections.length ||
      templateIds.size !== workspace.templates.length ||
      cardIds.size !== workspace.cards.length
    ) {
      throw new ApplicationError('Backup ids must be unique.', 'invalid_backup');
    }

    for (const collection of workspace.collections) {
      if (collection.parentCollectionId && !collectionIds.has(collection.parentCollectionId)) {
        throw new ApplicationError(
          `Collection "${collection.name}" has a missing parent.`,
          'invalid_backup',
        );
      }

      const visitedCollectionIds = new Set<string>([collection.id]);
      let parentCollectionId = collection.parentCollectionId;

      while (parentCollectionId) {
        if (visitedCollectionIds.has(parentCollectionId)) {
          throw new ApplicationError(
            'The collection hierarchy contains a cycle.',
            'invalid_backup',
          );
        }

        visitedCollectionIds.add(parentCollectionId);
        parentCollectionId = workspace.collections.find(
          (candidate) => candidate.id === parentCollectionId,
        )?.parentCollectionId ?? null;
      }

      for (const cardId of collection.cardIds) {
        if (!cardIds.has(cardId)) {
          throw new ApplicationError(
            `Collection "${collection.name}" references a missing card.`,
            'invalid_backup',
          );
        }
      }
    }

    for (const card of workspace.cards) {
      const template = workspace.templates.find((candidate) => candidate.id === card.templateId);

      if (!template) {
        throw new ApplicationError(
          `Card "${card.name}" references a missing template.`,
          'invalid_backup',
        );
      }

      if (!template.versions.some((version) => version.id === card.templateVersionId)) {
        throw new ApplicationError(
          `Card "${card.name}" references a missing template version.`,
          'invalid_backup',
        );
      }
    }
  }
}
