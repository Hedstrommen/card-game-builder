import { describe, expect, it } from 'vitest';
import { Collection } from '../domain/collections/Collection';
import { TEST_TIMESTAMP, createTestCollectionSnapshot } from './TestFactories';

describe('Collection', () => {
  it('keeps card membership unique and supports removal', () => {
    const collection = Collection.create(
      'collection-1',
      {
        name: '  Base game  ',
        description: 'Core cards',
        parentCollectionId: null,
        accentColor: '#635BDF',
      },
      TEST_TIMESTAMP,
    );

    expect(collection.name).toBe('Base game');
    expect(collection.addCard('card-1', TEST_TIMESTAMP)).toBe(true);
    expect(collection.addCard('card-1', TEST_TIMESTAMP)).toBe(false);
    expect(collection.cardIds).toEqual(['card-1']);
    expect(collection.removeCard('card-1', TEST_TIMESTAMP)).toBe(true);
    expect(collection.removeCard('card-1', TEST_TIMESTAMP)).toBe(false);
    expect(collection.cardIds).toEqual([]);
  });

  it('rejects a collection as its own parent during creation', () => {
    expect(() => Collection.create(
      'collection-1',
      {
        name: 'Base game',
        description: '',
        parentCollectionId: 'collection-1',
        accentColor: '#635bdf',
      },
      TEST_TIMESTAMP,
    )).toThrow('A collection cannot be its own parent.');
  });

  it('revalidates persisted snapshots', () => {
    expect(() => Collection.fromSnapshot(createTestCollectionSnapshot({
      accentColor: 'purple',
    }))).toThrow('Accent color must be a six-digit hex color.');
  });
});
