import { describe, expect, it } from 'vitest';
import { GetWorkspace } from '../application/use-cases/GetWorkspace';
import {
  ExportWorkspace,
  ImportWorkspace,
} from '../application/use-cases/WorkspaceBackupUseCases';
import {
  FixedClock,
  InMemoryCardRepository,
  InMemoryCardTemplateRepository,
  InMemoryCollectionRepository,
  InMemoryWorkspaceBackupRepository,
  TEST_TIMESTAMP,
  createTestCardSnapshot,
  createTestCollectionSnapshot,
  createTestTemplateSnapshot,
} from './TestFactories';

describe('workspace backup use cases', () => {
  it('exports and imports a complete valid workspace', async () => {
    const collectionRepository = new InMemoryCollectionRepository([
      createTestCollectionSnapshot({ cardIds: ['card-test'] }),
    ]);
    const templateRepository = new InMemoryCardTemplateRepository([
      createTestTemplateSnapshot(),
    ]);
    const cardRepository = new InMemoryCardRepository([createTestCardSnapshot()]);
    const getWorkspace = new GetWorkspace(
      collectionRepository,
      templateRepository,
      cardRepository,
    );
    const clock = new FixedClock();
    const exportWorkspace = new ExportWorkspace(getWorkspace, clock);
    const backupRepository = new InMemoryWorkspaceBackupRepository();
    const importWorkspace = new ImportWorkspace(backupRepository, clock);

    const exportedBackup = await exportWorkspace.execute();
    await importWorkspace.execute(JSON.stringify(exportedBackup));

    expect(backupRepository.savedBackup?.collections).toHaveLength(1);
    expect(backupRepository.savedBackup?.templates).toHaveLength(1);
    expect(backupRepository.savedBackup?.cards).toHaveLength(1);
    expect(backupRepository.savedBackup?.formatVersion).toBe(1);
  });

  it('rejects a card that references a missing template', async () => {
    const backupRepository = new InMemoryWorkspaceBackupRepository();
    const importWorkspace = new ImportWorkspace(backupRepository, new FixedClock());
    const invalidBackup = {
      formatVersion: 1,
      exportedAt: TEST_TIMESTAMP,
      collections: [],
      templates: [],
      cards: [createTestCardSnapshot()],
    };

    await expect(importWorkspace.execute(JSON.stringify(invalidBackup))).rejects.toThrow(
      'references a missing template',
    );
    expect(backupRepository.savedBackup).toBeNull();
  });

  it('rejects cyclic collection hierarchies in a backup', async () => {
    const backupRepository = new InMemoryWorkspaceBackupRepository();
    const importWorkspace = new ImportWorkspace(backupRepository, new FixedClock());
    const invalidBackup = {
      formatVersion: 1,
      exportedAt: TEST_TIMESTAMP,
      collections: [
        createTestCollectionSnapshot({
          id: 'collection-1',
          parentCollectionId: 'collection-2',
        }),
        createTestCollectionSnapshot({
          id: 'collection-2',
          parentCollectionId: 'collection-1',
        }),
      ],
      templates: [],
      cards: [],
    };

    await expect(importWorkspace.execute(JSON.stringify(invalidBackup))).rejects.toThrow(
      'hierarchy contains a cycle',
    );
    expect(backupRepository.savedBackup).toBeNull();
  });

  it('reports malformed JSON without replacing the workspace', async () => {
    const backupRepository = new InMemoryWorkspaceBackupRepository();
    const importWorkspace = new ImportWorkspace(backupRepository, new FixedClock());

    await expect(importWorkspace.execute('{not-json')).rejects.toThrow(
      'could not be imported',
    );
    expect(backupRepository.savedBackup).toBeNull();
  });
});
