import type { WorkspaceBackupDto } from '../application/WorkspaceDto';
import type { Clock } from '../application/ports/Clock';
import type { IdGenerator } from '../application/ports/IdGenerator';
import type { WorkspaceBackupRepository } from '../application/ports/WorkspaceBackupRepository';
import { Card, type CardSnapshot } from '../domain/cards/Card';
import type { CardRepository } from '../domain/cards/CardRepository';
import { Collection, type CollectionSnapshot } from '../domain/collections/Collection';
import type { CollectionRepository } from '../domain/collections/CollectionRepository';
import type { EntityId, IsoDateString } from '../domain/shared/DomainPrimitives';
import { CardTemplate, type CardTemplateSnapshot } from '../domain/templates/CardTemplate';
import type { CardTemplateRepository } from '../domain/templates/CardTemplateRepository';
import type { CardType } from '../domain/templates/CardType';
import type { TemplateFieldSnapshot } from '../domain/templates/TemplateField';
import type { TemplateLayoutSnapshot } from '../domain/templates/TemplateLayout';
import { TemplateVersion } from '../domain/templates/TemplateVersion';

export const TEST_TIMESTAMP = '2026-01-15T12:00:00.000Z';

export class SequentialIdGenerator implements IdGenerator {
  private nextIdNumber = 1;

  createId(prefix: string): EntityId {
    const generatedId = `${prefix}-test-${this.nextIdNumber}`;
    this.nextIdNumber += 1;
    return generatedId;
  }
}

export class FixedClock implements Clock {
  now(): IsoDateString {
    return TEST_TIMESTAMP;
  }
}

export class MemoryStorage implements Storage {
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

abstract class InMemoryAggregateRepository<
  Snapshot extends { id: EntityId },
  Aggregate,
> {
  protected snapshots: Snapshot[];

  constructor(initialSnapshots: Snapshot[] = []) {
    this.snapshots = structuredClone(initialSnapshots);
  }

  protected abstract restoreAggregate(snapshot: Snapshot): Aggregate;
  protected abstract getSnapshot(aggregate: Aggregate): Snapshot;

  async findById(aggregateId: EntityId): Promise<Aggregate | null> {
    const snapshot = this.snapshots.find((candidate) => candidate.id === aggregateId);
    return snapshot ? this.restoreAggregate(snapshot) : null;
  }

  async listAll(): Promise<Aggregate[]> {
    return this.snapshots.map((snapshot) => this.restoreAggregate(snapshot));
  }

  async save(aggregate: Aggregate): Promise<void> {
    const snapshot = structuredClone(this.getSnapshot(aggregate));
    const existingIndex = this.snapshots.findIndex(
      (candidate) => candidate.id === snapshot.id,
    );

    if (existingIndex >= 0) {
      this.snapshots[existingIndex] = snapshot;
    } else {
      this.snapshots.push(snapshot);
    }
  }

  async delete(aggregateId: EntityId): Promise<void> {
    this.snapshots = this.snapshots.filter(
      (candidate) => candidate.id !== aggregateId,
    );
  }

  listSnapshots(): Snapshot[] {
    return structuredClone(this.snapshots);
  }
}

export class InMemoryCollectionRepository
  extends InMemoryAggregateRepository<CollectionSnapshot, Collection>
  implements CollectionRepository {
  protected restoreAggregate(snapshot: CollectionSnapshot): Collection {
    return Collection.fromSnapshot(snapshot);
  }

  protected getSnapshot(collection: Collection): CollectionSnapshot {
    return collection.toSnapshot();
  }
}

export class InMemoryCardTemplateRepository
  extends InMemoryAggregateRepository<CardTemplateSnapshot, CardTemplate>
  implements CardTemplateRepository {
  protected restoreAggregate(snapshot: CardTemplateSnapshot): CardTemplate {
    return CardTemplate.fromSnapshot(snapshot);
  }

  protected getSnapshot(template: CardTemplate): CardTemplateSnapshot {
    return template.toSnapshot();
  }
}

export class InMemoryCardRepository
  extends InMemoryAggregateRepository<CardSnapshot, Card>
  implements CardRepository {
  protected restoreAggregate(snapshot: CardSnapshot): Card {
    return Card.fromSnapshot(snapshot);
  }

  protected getSnapshot(card: Card): CardSnapshot {
    return card.toSnapshot();
  }

  async listByCardType(cardType: CardType): Promise<Card[]> {
    const allCards = await this.listAll();
    return allCards.filter((card) => card.cardType === cardType);
  }
}

export class InMemoryWorkspaceBackupRepository implements WorkspaceBackupRepository {
  savedBackup: WorkspaceBackupDto | null = null;

  async replaceAll(backup: WorkspaceBackupDto): Promise<void> {
    this.savedBackup = structuredClone(backup);
  }
}

export function createTestField(
  overrides: Partial<TemplateFieldSnapshot> = {},
): TemplateFieldSnapshot {
  return {
    id: 'field-rules',
    key: 'rules',
    label: 'Rules',
    type: 'textarea',
    placement: 'body',
    required: false,
    defaultValue: '',
    options: [],
    ...overrides,
  };
}

export function createTestLayout(
  overrides: Partial<TemplateLayoutSnapshot> = {},
): TemplateLayoutSnapshot {
  return {
    accentColor: '#635bdf',
    artworkShape: 'rectangle',
    titleAlignment: 'left',
    textDensity: 'comfortable',
    ...overrides,
  };
}

export function createTestTemplateSnapshot(
  templateId = 'template-asset',
  cardType: CardType = 'Asset',
): CardTemplateSnapshot {
  const fields = [
    createTestField({
      id: `${templateId}-field-faction`,
      key: 'faction',
      label: 'Faction',
      type: 'select',
      placement: 'header',
      required: true,
      defaultValue: 'Neutral',
      options: ['Neutral', 'Seeker', 'Guardian'],
    }),
    createTestField({
      id: `${templateId}-field-cost`,
      key: 'cost',
      label: 'Cost',
      type: 'number',
      placement: 'header',
      defaultValue: '1',
    }),
    createTestField({
      id: `${templateId}-field-artwork`,
      key: 'artwork',
      label: 'Artwork',
      type: 'image',
      placement: 'artwork',
    }),
    createTestField({
      id: `${templateId}-field-rules`,
      key: 'rules',
      label: 'Rules',
      type: 'textarea',
      placement: 'body',
    }),
  ];

  return CardTemplate.create(
    templateId,
    'Test Asset',
    'Template for tests',
    cardType,
    TemplateVersion.create(
      `${templateId}-version-1`,
      1,
      'Initial version',
      fields,
      createTestLayout(),
      TEST_TIMESTAMP,
    ),
    TEST_TIMESTAMP,
  ).toSnapshot();
}

export function createTestCardSnapshot(
  overrides: Partial<CardSnapshot> = {},
): CardSnapshot {
  return {
    id: 'card-test',
    name: 'Test card',
    templateId: 'template-asset',
    templateVersionId: 'template-asset-version-1',
    cardType: 'Asset',
    fieldValues: {
      faction: 'Neutral',
      cost: '1',
      artwork: '',
      rules: 'Test rules',
    },
    createdAt: TEST_TIMESTAMP,
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}

export function createTestCollectionSnapshot(
  overrides: Partial<CollectionSnapshot> = {},
): CollectionSnapshot {
  return {
    id: 'collection-test',
    name: 'Test collection',
    description: 'Collection for tests',
    parentCollectionId: null,
    accentColor: '#635bdf',
    cardIds: [],
    createdAt: TEST_TIMESTAMP,
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}
