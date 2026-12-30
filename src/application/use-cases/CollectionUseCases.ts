import { Collection, type CollectionDetails, type CollectionSnapshot } from '../../domain/collections/Collection';
import type { CollectionRepository } from '../../domain/collections/CollectionRepository';
import type { CardRepository } from '../../domain/cards/CardRepository';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import { ApplicationError } from '../ApplicationError';
import type { Clock } from '../ports/Clock';
import type { IdGenerator } from '../ports/IdGenerator';

export class CreateCollection {
  constructor(
    private readonly collectionRepository: CollectionRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(details: CollectionDetails): Promise<CollectionSnapshot> {
    if (details.parentCollectionId) {
      const parentCollection = await this.collectionRepository.findById(
        details.parentCollectionId,
      );

      if (!parentCollection) {
        throw new ApplicationError('The parent collection was not found.', 'not_found');
      }
    }

    const timestamp = this.clock.now();
    const collection = Collection.create(
      this.idGenerator.createId('collection'),
      details,
      timestamp,
    );
    await this.collectionRepository.save(collection);
    return collection.toSnapshot();
  }
}

export class UpdateCollection {
  constructor(
    private readonly collectionRepository: CollectionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    collectionId: EntityId,
    details: CollectionDetails,
  ): Promise<CollectionSnapshot> {
    const [collection, allCollections] = await Promise.all([
      this.collectionRepository.findById(collectionId),
      this.collectionRepository.listAll(),
    ]);

    if (!collection) {
      throw new ApplicationError('The collection was not found.', 'not_found');
    }

    this.assertValidParent(collection, details.parentCollectionId, allCollections);
    collection.updateDetails(details, this.clock.now());
    await this.collectionRepository.save(collection);
    return collection.toSnapshot();
  }

  private assertValidParent(
    collection: Collection,
    parentCollectionId: EntityId | null,
    allCollections: Collection[],
  ): void {
    let currentParentId = parentCollectionId;
    const visitedCollectionIds = new Set<EntityId>();

    while (currentParentId) {
      if (currentParentId === collection.id) {
        throw new ApplicationError(
          'A collection cannot be moved inside itself or one of its groups.',
          'conflict',
        );
      }

      if (visitedCollectionIds.has(currentParentId)) {
        throw new ApplicationError('The collection hierarchy contains a cycle.', 'conflict');
      }

      visitedCollectionIds.add(currentParentId);
      const parentCollection = allCollections.find(
        (candidate) => candidate.id === currentParentId,
      );

      if (!parentCollection) {
        throw new ApplicationError('The parent collection was not found.', 'not_found');
      }

      currentParentId = parentCollection.parentCollectionId;
    }
  }
}

export class DeleteCollection {
  constructor(
    private readonly collectionRepository: CollectionRepository,
  ) {}

  async execute(collectionId: EntityId): Promise<void> {
    const [collection, allCollections] = await Promise.all([
      this.collectionRepository.findById(collectionId),
      this.collectionRepository.listAll(),
    ]);

    if (!collection) {
      throw new ApplicationError('The collection was not found.', 'not_found');
    }

    const hasChildCollections = allCollections.some(
      (candidate) => candidate.parentCollectionId === collectionId,
    );

    if (hasChildCollections) {
      throw new ApplicationError(
        'Move or delete the groups inside this collection before deleting it.',
        'conflict',
      );
    }

    await this.collectionRepository.delete(collectionId);
  }
}

export class ChangeCardCollectionMembership {
  constructor(
    private readonly collectionRepository: CollectionRepository,
    private readonly cardRepository: CardRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    cardId: EntityId,
    collectionId: EntityId,
    shouldIncludeCard: boolean,
  ): Promise<void> {
    const [card, collection] = await Promise.all([
      this.cardRepository.findById(cardId),
      this.collectionRepository.findById(collectionId),
    ]);

    if (!card) {
      throw new ApplicationError('The card was not found.', 'not_found');
    }

    if (!collection) {
      throw new ApplicationError('The collection was not found.', 'not_found');
    }

    const changedAt = this.clock.now();
    const membershipChanged = shouldIncludeCard
      ? collection.addCard(cardId, changedAt)
      : collection.removeCard(cardId, changedAt);

    if (membershipChanged) {
      await this.collectionRepository.save(collection);
    }
  }
}
