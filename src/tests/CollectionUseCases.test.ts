import { describe, expect, it } from 'vitest';
import {
  DeleteCollection,
  UpdateCollection,
} from '../application/use-cases/CollectionUseCases';
import {
  FixedClock,
  InMemoryCollectionRepository,
  createTestCollectionSnapshot,
} from './TestFactories';

describe('collection application use cases', () => {
  it('prevents moving a collection inside its own descendant', async () => {
    const collectionRepository = new InMemoryCollectionRepository([
      createTestCollectionSnapshot({ id: 'collection-root', name: 'Root' }),
      createTestCollectionSnapshot({
        id: 'collection-child',
        name: 'Child',
        parentCollectionId: 'collection-root',
      }),
      createTestCollectionSnapshot({
        id: 'collection-grandchild',
        name: 'Grandchild',
        parentCollectionId: 'collection-child',
      }),
    ]);
    const updateCollection = new UpdateCollection(collectionRepository, new FixedClock());

    await expect(updateCollection.execute('collection-root', {
      name: 'Root',
      description: '',
      parentCollectionId: 'collection-grandchild',
      accentColor: '#635bdf',
    })).rejects.toThrow('cannot be moved inside itself');
  });

  it('protects collections that still contain groups', async () => {
    const collectionRepository = new InMemoryCollectionRepository([
      createTestCollectionSnapshot({ id: 'collection-root' }),
      createTestCollectionSnapshot({
        id: 'collection-child',
        parentCollectionId: 'collection-root',
      }),
    ]);
    const deleteCollection = new DeleteCollection(collectionRepository);

    await expect(deleteCollection.execute('collection-root')).rejects.toThrow(
      'Move or delete the groups',
    );
    expect(collectionRepository.listSnapshots()).toHaveLength(2);
  });
});
