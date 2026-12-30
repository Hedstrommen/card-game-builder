import type { EntityId } from '../shared/DomainPrimitives';
import type { Collection } from './Collection';

export interface CollectionRepository {
  findById(collectionId: EntityId): Promise<Collection | null>;
  listAll(): Promise<Collection[]>;
  save(collection: Collection): Promise<void>;
  delete(collectionId: EntityId): Promise<void>;
}
