import { describe, expect, it } from 'vitest';
import { getDescendantCollectionIds } from '../presentation/collectionUtils';
import { buildRouteHash, parseRouteHash } from '../presentation/navigation';
import { createTestCollectionSnapshot } from './TestFactories';

describe('studio navigation and collection selectors', () => {
  it('round-trips editor routes and encoded card searches', () => {
    const editorRoute = { page: 'template-editor', templateId: 'template-1' } as const;
    const searchRoute = { page: 'cards', search: 'hidden stair' } as const;

    expect(parseRouteHash(buildRouteHash(editorRoute))).toEqual(editorRoute);
    expect(parseRouteHash(buildRouteHash(searchRoute))).toEqual(searchRoute);
    expect(parseRouteHash('#/unknown')).toEqual({ page: 'overview' });
  });

  it('includes every nested generation in a collection selector', () => {
    const collections = [
      createTestCollectionSnapshot({ id: 'collection-root' }),
      createTestCollectionSnapshot({
        id: 'collection-child',
        parentCollectionId: 'collection-root',
      }),
      createTestCollectionSnapshot({
        id: 'collection-grandchild',
        parentCollectionId: 'collection-child',
      }),
      createTestCollectionSnapshot({ id: 'collection-other' }),
    ];

    expect([...getDescendantCollectionIds(collections, 'collection-root')].sort()).toEqual([
      'collection-child',
      'collection-grandchild',
      'collection-root',
    ]);
  });
});
