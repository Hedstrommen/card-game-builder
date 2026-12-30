import type { CollectionSnapshot } from '../domain/collections/Collection';

export function getDescendantCollectionIds(
  collections: CollectionSnapshot[],
  rootCollectionId: string,
): Set<string> {
  const descendantIds = new Set<string>([rootCollectionId]);
  let foundAnotherGeneration = true;

  while (foundAnotherGeneration) {
    foundAnotherGeneration = false;

    for (const collection of collections) {
      if (
        collection.parentCollectionId &&
        descendantIds.has(collection.parentCollectionId) &&
        !descendantIds.has(collection.id)
      ) {
        descendantIds.add(collection.id);
        foundAnotherGeneration = true;
      }
    }
  }

  return descendantIds;
}

export function getCollectionDepth(
  collections: CollectionSnapshot[],
  collectionId: string,
): number {
  let depth = 0;
  let currentCollection = collections.find((collection) => collection.id === collectionId);
  const visitedIds = new Set<string>();

  while (currentCollection?.parentCollectionId && !visitedIds.has(currentCollection.id)) {
    visitedIds.add(currentCollection.id);
    depth += 1;
    currentCollection = collections.find(
      (collection) => collection.id === currentCollection?.parentCollectionId,
    );
  }

  return depth;
}
