import { describe, expect, it } from 'vitest';
import { Card, findCardValidationErrors } from '../domain/cards/Card';
import { CardTemplate } from '../domain/templates/CardTemplate';
import {
  TEST_TIMESTAMP,
  createTestCardSnapshot,
  createTestField,
  createTestTemplateSnapshot,
} from './TestFactories';

describe('Card', () => {
  it('preserves compatible values and applies defaults when changing template', () => {
    const template = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const originalFields = template.currentVersion.toSnapshot().fields;
    const fieldsWithoutArtwork = originalFields.filter((field) => field.key !== 'artwork');
    template.createVersion(
      'template-asset-version-2',
      'Add level',
      [
        ...fieldsWithoutArtwork,
        createTestField({
          id: 'field-level',
          key: 'level',
          label: 'Level',
          type: 'number',
          placement: 'header',
          defaultValue: '2',
        }),
      ],
      template.currentVersion.toSnapshot().layout,
      TEST_TIMESTAMP,
    );
    const card = Card.fromSnapshot(createTestCardSnapshot({
      fieldValues: {
        faction: 'Seeker',
        cost: '4',
        artwork: '/artwork/old.svg',
        rules: 'Keep these rules',
      },
    }));

    card.applyTemplate(template, TEST_TIMESTAMP);

    expect(card.templateVersionId).toBe('template-asset-version-2');
    expect(card.fieldValues).toEqual({
      faction: 'Seeker',
      cost: '4',
      rules: 'Keep these rules',
      level: '2',
    });
  });

  it('reports required and numeric field errors', () => {
    const template = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const validationErrors = findCardValidationErrors(
      '',
      { faction: '', cost: 'not-a-number', artwork: '', rules: '' },
      template.currentVersion,
    );

    expect(validationErrors).toContain('Card name is required.');
    expect(validationErrors).toContain('Faction is required.');
    expect(validationErrors).toContain('Cost must be a number.');
  });
});
