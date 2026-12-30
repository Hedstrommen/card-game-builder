import type { CollectionRepository } from '../../domain/collections/CollectionRepository';
import { Collection } from '../../domain/collections/Collection';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import type { LocalStorageWorkspaceStore } from './LocalStorageWorkspaceStore';

export class LocalStorageCollectionRepository implements CollectionRepository {
  constructor(private readonly workspaceStore: LocalStorageWorkspaceStore) {}

  async findById(collectionId: EntityId): Promise<Collection | null> {
    const snapshot = this.workspaceStore
      .readWorkspace()
      .collections.find((collection) => collection.id === collectionId);
    return snapshot ? Collection.fromSnapshot(snapshot) : null;
  }

  async listAll(): Promise<Collection[]> {
    return this.workspaceStore
      .readWorkspace()
      .collections.map((snapshot) => Collection.fromSnapshot(snapshot));
  }

  async save(collection: Collection): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    const collectionSnapshot = collection.toSnapshot();
    const existingCollectionIndex = workspace.collections.findIndex(
      (candidate) => candidate.id === collection.id,
    );

    if (existingCollectionIndex >= 0) {
      workspace.collections[existingCollectionIndex] = collectionSnapshot;
    } else {
      workspace.collections.push(collectionSnapshot);
    }

    this.workspaceStore.writeWorkspace(workspace);
  }

  async delete(collectionId: EntityId): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    workspace.collections = workspace.collections.filter(
      (collection) => collection.id !== collectionId,
    );
    this.workspaceStore.writeWorkspace(workspace);
  }
}
