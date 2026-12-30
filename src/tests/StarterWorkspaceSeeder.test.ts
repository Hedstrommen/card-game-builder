import { describe, expect, it } from 'vitest';
import { CardforgeApplication } from '../application/CardforgeApplication';
import { LocalStorageCardRepository } from '../infrastructure/persistence/LocalStorageCardRepository';
import { LocalStorageCardTemplateRepository } from '../infrastructure/persistence/LocalStorageCardTemplateRepository';
import { LocalStorageCollectionRepository } from '../infrastructure/persistence/LocalStorageCollectionRepository';
import { LocalStorageWorkspaceBackupRepository } from '../infrastructure/persistence/LocalStorageWorkspaceBackupRepository';
import { LocalStorageWorkspaceStore } from '../infrastructure/persistence/LocalStorageWorkspaceStore';
import { StarterWorkspaceSeeder } from '../infrastructure/persistence/StarterWorkspaceSeeder';
import {
  FixedClock,
  MemoryStorage,
  SequentialIdGenerator,
} from './TestFactories';

describe('starter workspace smoke test', () => {
  it('seeds a valid workspace once through the real application and adapters', async () => {
    const storage = new MemoryStorage();
    const workspaceStore = new LocalStorageWorkspaceStore(storage, 'test-workspace');
    const collectionRepository = new LocalStorageCollectionRepository(workspaceStore);
    const templateRepository = new LocalStorageCardTemplateRepository(workspaceStore);
    const cardRepository = new LocalStorageCardRepository(workspaceStore);
    const backupRepository = new LocalStorageWorkspaceBackupRepository(workspaceStore);
    const application = new CardforgeApplication(
      collectionRepository,
      templateRepository,
      cardRepository,
      backupRepository,
      new SequentialIdGenerator(),
      new FixedClock(),
    );
    const seeder = new StarterWorkspaceSeeder(application, workspaceStore);

    await seeder.seed();
    const workspace = await application.getWorkspace();

    expect(workspace.collections).toHaveLength(5);
    expect(workspace.templates).toHaveLength(6);
    expect(workspace.cards).toHaveLength(6);

    for (const card of workspace.cards) {
      const template = workspace.templates.find(
        (candidate) => candidate.id === card.templateId,
      );
      expect(template).toBeDefined();
      expect(template?.versions.some(
        (version) => version.id === card.templateVersionId,
      )).toBe(true);
    }

    const serializedWorkspace = storage.getItem('test-workspace');
    await seeder.seed();
    expect(storage.getItem('test-workspace')).toBe(serializedWorkspace);

    const exportedBackup = JSON.parse(await application.exportWorkspace());
    expect(exportedBackup.formatVersion).toBe(1);
    expect(exportedBackup.cards).toHaveLength(6);
  });
});
