import type { CardRepository } from '../../domain/cards/CardRepository';
import type { CollectionRepository } from '../../domain/collections/CollectionRepository';
import type { CardTemplateRepository } from '../../domain/templates/CardTemplateRepository';
import type { WorkspaceDto } from '../WorkspaceDto';

export class GetWorkspace {
  constructor(
    private readonly collectionRepository: CollectionRepository,
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly cardRepository: CardRepository,
  ) {}

  async execute(): Promise<WorkspaceDto> {
    const [collections, templates, cards] = await Promise.all([
      this.collectionRepository.listAll(),
      this.cardTemplateRepository.listAll(),
      this.cardRepository.listAll(),
    ]);

    return {
      collections: collections
        .map((collection) => collection.toSnapshot())
        .sort((firstCollection, secondCollection) =>
          firstCollection.name.localeCompare(secondCollection.name),
        ),
      templates: templates
        .map((template) => template.toSnapshot())
        .sort((firstTemplate, secondTemplate) =>
          firstTemplate.name.localeCompare(secondTemplate.name),
        ),
      cards: cards
        .map((card) => card.toSnapshot())
        .sort((firstCard, secondCard) =>
          secondCard.updatedAt.localeCompare(firstCard.updatedAt),
        ),
    };
  }
}
