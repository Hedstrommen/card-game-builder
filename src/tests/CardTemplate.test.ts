import { describe, expect, it } from 'vitest';
import { CardTemplate } from '../domain/templates/CardTemplate';
import {
  TEST_TIMESTAMP,
  createTestField,
  createTestLayout,
  createTestTemplateSnapshot,
} from './TestFactories';

describe('CardTemplate', () => {
  it('keeps previous versions immutable when a new version is saved', () => {
    const template = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const originalVersion = template.currentVersion.toSnapshot();
    const newFields = [
      ...originalVersion.fields,
      createTestField({
        id: 'field-flavor',
        key: 'flavor',
        label: 'Flavor',
        defaultValue: 'A test flavor',
      }),
    ];

    template.createVersion(
      'template-asset-version-2',
      'Add flavor',
      newFields,
      createTestLayout({ accentColor: '#112233' }),
      TEST_TIMESTAMP,
    );

    expect(template.currentVersion.versionNumber).toBe(2);
    expect(template.versions).toHaveLength(2);
    expect(template.getVersion(originalVersion.id).toSnapshot()).toEqual(originalVersion);
    expect(template.currentVersion.layout.accentColor).toBe('#112233');
  });

  it('restores an old version as a new version instead of rewriting history', () => {
    const template = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const originalVersion = template.currentVersion.toSnapshot();
    template.createVersion(
      'template-asset-version-2',
      'Change layout',
      originalVersion.fields,
      createTestLayout({ artworkShape: 'arch' }),
      TEST_TIMESTAMP,
    );

    const restoredVersion = template.restoreVersion(
      originalVersion.id,
      'template-asset-version-3',
      TEST_TIMESTAMP,
    );

    expect(restoredVersion.versionNumber).toBe(3);
    expect(restoredVersion.note).toBe('Restored from version 1');
    expect(restoredVersion.toSnapshot().fields).toEqual(originalVersion.fields);
    expect(restoredVersion.layout.artworkShape).toBe('rectangle');
    expect(template.versions).toHaveLength(3);
    expect(template.getVersion('template-asset-version-2').layout.artworkShape).toBe('arch');
  });

  it('rejects duplicate field keys in a version', () => {
    const template = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const duplicateFields = [
      createTestField({ id: 'field-first', key: 'rules' }),
      createTestField({ id: 'field-second', key: 'rules' }),
    ];

    expect(() => template.createVersion(
      'template-asset-version-2',
      'Invalid fields',
      duplicateFields,
      createTestLayout(),
      TEST_TIMESTAMP,
    )).toThrow('Each template field must have a unique key.');
  });
});
