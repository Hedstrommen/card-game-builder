import {
  DomainValidationError,
  type EntityId,
  type IsoDateString,
  requireEntityId,
  requireHexColor,
  requireNonEmptyText,
} from '../shared/DomainPrimitives';

export interface CollectionSnapshot {
  id: EntityId;
  name: string;
  description: string;
  parentCollectionId: EntityId | null;
  accentColor: string;
  cardIds: EntityId[];
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface CollectionDetails {
  name: string;
  description: string;
  parentCollectionId: EntityId | null;
  accentColor: string;
}

export class Collection {
  private constructor(private readonly state: CollectionSnapshot) {}

  static create(
    id: EntityId,
    details: CollectionDetails,
    timestamp: IsoDateString,
  ): Collection {
    return new Collection({
      id: requireEntityId(id, 'Collection id'),
      name: requireNonEmptyText(details.name, 'Collection name', 80),
      description: details.description.trim(),
      parentCollectionId: details.parentCollectionId,
      accentColor: requireHexColor(details.accentColor),
      cardIds: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  static fromSnapshot(snapshot: CollectionSnapshot): Collection {
    const collection = Collection.create(
      snapshot.id,
      {
        name: snapshot.name,
        description: snapshot.description,
        parentCollectionId: snapshot.parentCollectionId,
        accentColor: snapshot.accentColor,
      },
      snapshot.createdAt,
    );

    if (snapshot.parentCollectionId === snapshot.id) {
      throw new DomainValidationError('A collection cannot be its own parent.');
    }

    collection.state.cardIds = [...new Set(snapshot.cardIds)];
    collection.state.updatedAt = snapshot.updatedAt;
    return collection;
  }

  get id(): EntityId {
    return this.state.id;
  }

  get name(): string {
    return this.state.name;
  }

  get parentCollectionId(): EntityId | null {
    return this.state.parentCollectionId;
  }

  get cardIds(): readonly EntityId[] {
    return this.state.cardIds;
  }

  get updatedAt(): IsoDateString {
    return this.state.updatedAt;
  }

  updateDetails(details: CollectionDetails, changedAt: IsoDateString): void {
    if (details.parentCollectionId === this.id) {
      throw new DomainValidationError('A collection cannot be its own parent.');
    }

    this.state.name = requireNonEmptyText(details.name, 'Collection name', 80);
    this.state.description = details.description.trim();
    this.state.parentCollectionId = details.parentCollectionId;
    this.state.accentColor = requireHexColor(details.accentColor);
    this.state.updatedAt = changedAt;
  }

  addCard(cardId: EntityId, changedAt: IsoDateString): boolean {
    const normalizedCardId = requireEntityId(cardId, 'Card id');

    if (this.state.cardIds.includes(normalizedCardId)) {
      return false;
    }

    this.state.cardIds.push(normalizedCardId);
    this.state.updatedAt = changedAt;
    return true;
  }

  removeCard(cardId: EntityId, changedAt: IsoDateString): boolean {
    const previousCardCount = this.state.cardIds.length;
    this.state.cardIds = this.state.cardIds.filter((storedCardId) => storedCardId !== cardId);

    if (this.state.cardIds.length === previousCardCount) {
      return false;
    }

    this.state.updatedAt = changedAt;
    return true;
  }

  toSnapshot(): CollectionSnapshot {
    return {
      ...this.state,
      cardIds: [...this.state.cardIds],
    };
  }
}
