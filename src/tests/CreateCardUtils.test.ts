import { describe, expect, it } from 'vitest';
import { getCreationFieldValues } from '../presentation/createCardUtils';
import { createTestTemplateSnapshot } from './TestFactories';

describe('creation field values', () => {
  it('uses current template defaults for a new card', () => {
    const values = getCreationFieldValues(createTestTemplateSnapshot());

    expect(values).toEqual({
      faction: 'Neutral',
      cost: '1',
      artwork: '',
      rules: '',
    });
  });

  it('preserves compatible values and drops fields removed from the template', () => {
    const values = getCreationFieldValues(createTestTemplateSnapshot(), {
      faction: 'Seeker',
      cost: '4',
      artwork: '/artwork/custom.svg',
      rules: 'Keep these rules',
      obsoleteField: 'Remove this value',
    });

    expect(values).toEqual({
      faction: 'Seeker',
      cost: '4',
      artwork: '/artwork/custom.svg',
      rules: 'Keep these rules',
    });
    expect(values).not.toHaveProperty('obsoleteField');
  });

  it('returns no values without a selected template', () => {
    expect(getCreationFieldValues(undefined)).toEqual({});
  });
});
