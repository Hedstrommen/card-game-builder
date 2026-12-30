import { describe, expect, it } from 'vitest';
import { CardforgeApplication } from '../application/CardforgeApplication';
import { CARD_TYPES } from '../domain/templates/CardType';
import {
  FixedClock,
  InMemoryCardRepository,
  InMemoryCardTemplateRepository,
  InMemoryCollectionRepository,
  InMemoryWorkspaceBackupRepository,
  SequentialIdGenerator,
} from './TestFactories';

describe('starter template smoke tests', () => {
  it('creates a valid default card for every supported card type', async () => {
    const collectionRepository = new InMemoryCollectionRepository();
    const templateRepository = new InMemoryCardTemplateRepository();
    const cardRepository = new InMemoryCardRepository();
    const application = new CardforgeApplication(
      collectionRepository,
      templateRepository,
      cardRepository,
      new InMemoryWorkspaceBackupRepository(),
      new SequentialIdGenerator(),
      new FixedClock(),
    );

    for (const cardType of CARD_TYPES) {
      const template = await application.createTemplate({
        name: `${cardType} template`,
        description: `${cardType} smoke test`,
        cardType,
        accentColor: '#635bdf',
      });
      const card = await application.createCard({
        name: `${cardType} card`,
        templateId: template.id,
      });

      expect(card.cardType).toBe(cardType);
      expect(card.templateVersionId).toBe(template.currentVersionId);
    }

    const workspace = await application.getWorkspace();
    expect(workspace.templates).toHaveLength(CARD_TYPES.length);
    expect(workspace.cards).toHaveLength(CARD_TYPES.length);
  });
});
