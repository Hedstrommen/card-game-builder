import { describe, expect, it } from 'vitest';
import { Card } from '../domain/cards/Card';
import { Collection } from '../domain/collections/Collection';
import { CardTemplate } from '../domain/templates/CardTemplate';
import { LocalStorageCardRepository } from '../infrastructure/persistence/LocalStorageCardRepository';
import { LocalStorageCardTemplateRepository } from '../infrastructure/persistence/LocalStorageCardTemplateRepository';
import { LocalStorageCollectionRepository } from '../infrastructure/persistence/LocalStorageCollectionRepository';
import { LocalStorageWorkspaceBackupRepository } from '../infrastructure/persistence/LocalStorageWorkspaceBackupRepository';
import { LocalStorageWorkspaceStore } from '../infrastructure/persistence/LocalStorageWorkspaceStore';
import {
  TEST_TIMESTAMP,
  createTestCardSnapshot,
  createTestCollectionSnapshot,
  createTestTemplateSnapshot,
} from './TestFactories';

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('local workspace persistence', () => {
  it('preserves other aggregates when each repository saves', async () => {
    const storage = new MemoryStorage();
    const workspaceStore = new LocalStorageWorkspaceStore(storage, 'test-workspace');
    const collectionRepository = new LocalStorageCollectionRepository(workspaceStore);
    const templateRepository = new LocalStorageCardTemplateRepository(workspaceStore);
    const cardRepository = new LocalStorageCardRepository(workspaceStore);

    await collectionRepository.save(Collection.fromSnapshot(createTestCollectionSnapshot()));
    await templateRepository.save(CardTemplate.fromSnapshot(createTestTemplateSnapshot()));
    await cardRepository.save(Card.fromSnapshot(createTestCardSnapshot()));

    const savedWorkspace = workspaceStore.readWorkspace();
    expect(savedWorkspace.collections).toHaveLength(1);
    expect(savedWorkspace.templates).toHaveLength(1);
    expect(savedWorkspace.cards).toHaveLength(1);
    expect(await collectionRepository.findById('collection-test')).not.toBeNull();
    expect(await templateRepository.findById('template-asset')).not.toBeNull();
    expect(await cardRepository.findById('card-test')).not.toBeNull();
  });

  it('replaces the whole workspace through the backup adapter', async () => {
    const storage = new MemoryStorage();
    const workspaceStore = new LocalStorageWorkspaceStore(storage, 'test-workspace');
    workspaceStore.writeWorkspace({
      collections: [createTestCollectionSnapshot()],
      templates: [createTestTemplateSnapshot()],
      cards: [createTestCardSnapshot()],
    });
    const backupRepository = new LocalStorageWorkspaceBackupRepository(workspaceStore);

    await backupRepository.replaceAll({
      formatVersion: 1,
      exportedAt: TEST_TIMESTAMP,
      collections: [],
      templates: [],
      cards: [],
    });

    expect(workspaceStore.readWorkspace()).toEqual({
      collections: [],
      templates: [],
      cards: [],
    });
  });

  it('surfaces corrupted local data instead of silently overwriting it', () => {
    const storage = new MemoryStorage();
    storage.setItem('test-workspace', '{broken-json');
    const workspaceStore = new LocalStorageWorkspaceStore(storage, 'test-workspace');

    expect(() => workspaceStore.readWorkspace()).toThrow();
  });
});
