import { describe, expect, it } from 'vitest';
import {
  AssignTemplateToCard,
  CreateCard,
  DeleteCard,
  DuplicateCard,
} from '../application/use-cases/CardUseCases';
import { ApplyTemplateToCardType } from '../application/use-cases/TemplateUseCases';
import { CardTemplate } from '../domain/templates/CardTemplate';
import {
  FixedClock,
  InMemoryCardRepository,
  InMemoryCardTemplateRepository,
  InMemoryCollectionRepository,
  SequentialIdGenerator,
  TEST_TIMESTAMP,
  createTestCardSnapshot,
  createTestCollectionSnapshot,
  createTestField,
  createTestTemplateSnapshot,
} from './TestFactories';

describe('card application use cases', () => {
  it('creates a card from template defaults and adds it to collections', async () => {
    const templateRepository = new InMemoryCardTemplateRepository([
      createTestTemplateSnapshot(),
    ]);
    const collectionRepository = new InMemoryCollectionRepository([
      createTestCollectionSnapshot({ id: 'collection-1' }),
    ]);
    const cardRepository = new InMemoryCardRepository();
    const createCard = new CreateCard(
      cardRepository,
      templateRepository,
      collectionRepository,
      new SequentialIdGenerator(),
      new FixedClock(),
    );

    const createdCard = await createCard.execute({
      name: 'New asset',
      templateId: 'template-asset',
      collectionIds: ['collection-1'],
      fieldValues: { rules: 'Gain 1 resource.' },
    });

    expect(createdCard.fieldValues).toEqual({
      faction: 'Neutral',
      cost: '1',
      artwork: '',
      rules: 'Gain 1 resource.',
    });
    expect(collectionRepository.listSnapshots()[0].cardIds).toEqual([createdCard.id]);
  });

  it('applies one current template to every card of that type', async () => {
    const templateRepository = new InMemoryCardTemplateRepository([
      createTestTemplateSnapshot(),
      createTestTemplateSnapshot('template-other'),
    ]);
    const cardRepository = new InMemoryCardRepository([
      createTestCardSnapshot({ id: 'card-1', name: 'First card' }),
      createTestCardSnapshot({
        id: 'card-2',
        name: 'Second card',
        templateId: 'template-other',
        templateVersionId: 'template-other-version-1',
        fieldValues: {
          faction: 'Seeker',
          cost: '3',
          artwork: '',
          rules: 'Other rules',
        },
      }),
    ]);
    const template = await templateRepository.findById('template-asset');
    const currentFields = template!.currentVersion.toSnapshot().fields;
    template!.createVersion(
      'template-asset-version-2',
      'Add level',
      [
        ...currentFields,
        createTestField({
          id: 'field-level',
          key: 'level',
          label: 'Level',
          type: 'number',
          placement: 'header',
          defaultValue: '2',
        }),
      ],
      template!.currentVersion.toSnapshot().layout,
      TEST_TIMESTAMP,
    );
    await templateRepository.save(template!);
    const applyTemplate = new ApplyTemplateToCardType(
      templateRepository,
      cardRepository,
      new FixedClock(),
    );

    const updatedCardCount = await applyTemplate.execute('template-asset');

    expect(updatedCardCount).toBe(2);
    for (const savedCard of cardRepository.listSnapshots()) {
      expect(savedCard.templateId).toBe('template-asset');
      expect(savedCard.templateVersionId).toBe('template-asset-version-2');
      expect(savedCard.fieldValues.level).toBe('2');
    }
    expect(cardRepository.listSnapshots()[0].fieldValues.rules).toBe('Test rules');
    expect(cardRepository.listSnapshots()[1].fieldValues.rules).toBe('Other rules');
    expect(cardRepository.listSnapshots()[1].fieldValues.cost).toBe('3');
  });

  it('does not persist partial bulk updates when a card is invalid', async () => {
    const templateRepository = new InMemoryCardTemplateRepository([
      createTestTemplateSnapshot(),
    ]);
    const cardRepository = new InMemoryCardRepository([
      createTestCardSnapshot({ id: 'card-1' }),
      createTestCardSnapshot({ id: 'card-2', name: 'Second card' }),
    ]);
    const template = await templateRepository.findById('template-asset');
    template!.createVersion(
      'template-asset-version-2',
      'Add required note',
      [
        ...template!.currentVersion.toSnapshot().fields,
        createTestField({
          id: 'field-required-note',
          key: 'requiredNote',
          label: 'Required note',
          type: 'text',
          required: true,
        }),
      ],
      template!.currentVersion.toSnapshot().layout,
      TEST_TIMESTAMP,
    );
    await templateRepository.save(template!);
    const applyTemplate = new ApplyTemplateToCardType(
      templateRepository,
      cardRepository,
      new FixedClock(),
    );

    await expect(applyTemplate.execute('template-asset')).rejects.toThrow(
      'cannot use this version',
    );
    expect(cardRepository.listSnapshots().every(
      (card) => card.templateVersionId === 'template-asset-version-1',
    )).toBe(true);
  });

  it('validates current draft values when assigning a new template version', async () => {
    const templateRepository = new InMemoryCardTemplateRepository([
      createTestTemplateSnapshot(),
    ]);
    const cardRepository = new InMemoryCardRepository([createTestCardSnapshot()]);
    const template = await templateRepository.findById('template-asset');
    template!.createVersion(
      'template-asset-version-2',
      'Add required note',
      [
        ...template!.currentVersion.toSnapshot().fields,
        createTestField({
          id: 'field-required-note',
          key: 'requiredNote',
          label: 'Required note',
          type: 'text',
          required: true,
        }),
      ],
      template!.currentVersion.toSnapshot().layout,
      TEST_TIMESTAMP,
    );
    await templateRepository.save(template!);
    const assignTemplate = new AssignTemplateToCard(
      cardRepository,
      templateRepository,
      new FixedClock(),
    );

    const updatedCard = await assignTemplate.execute(
      'card-test',
      'template-asset',
      {
        name: 'Updated card',
        fieldValues: {
          faction: 'Neutral',
          cost: '1',
          artwork: '',
          rules: 'Test rules',
          requiredNote: 'Filled in the editor',
        },
      },
    );

    expect(updatedCard.name).toBe('Updated card');
    expect(updatedCard.templateVersionId).toBe('template-asset-version-2');
    expect(updatedCard.fieldValues.requiredNote).toBe('Filled in the editor');
  });

  it('copies collection membership on duplicate and cleans up on delete', async () => {
    const cardRepository = new InMemoryCardRepository([createTestCardSnapshot()]);
    const collectionRepository = new InMemoryCollectionRepository([
      createTestCollectionSnapshot({ cardIds: ['card-test'] }),
    ]);
    const idGenerator = new SequentialIdGenerator();
    const clock = new FixedClock();
    const duplicateCard = new DuplicateCard(
      cardRepository,
      collectionRepository,
      idGenerator,
      clock,
    );
    const deleteCard = new DeleteCard(cardRepository, collectionRepository, clock);

    const duplicatedCard = await duplicateCard.execute('card-test');
    expect(collectionRepository.listSnapshots()[0].cardIds).toEqual([
      'card-test',
      duplicatedCard.id,
    ]);

    await deleteCard.execute('card-test');
    expect(await cardRepository.findById('card-test')).toBeNull();
    expect(collectionRepository.listSnapshots()[0].cardIds).toEqual([duplicatedCard.id]);
  });
});

describe('template test factory', () => {
  it('creates valid independent template aggregates', () => {
    const firstTemplate = CardTemplate.fromSnapshot(createTestTemplateSnapshot());
    const secondTemplate = CardTemplate.fromSnapshot(createTestTemplateSnapshot('template-other'));

    expect(firstTemplate.id).not.toBe(secondTemplate.id);
    expect(firstTemplate.currentVersion.fields).toHaveLength(4);
  });
});
