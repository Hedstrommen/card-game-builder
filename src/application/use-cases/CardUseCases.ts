import {
  Card,
  findCardValidationErrors,
  type CardFieldValues,
  type CardSnapshot,
} from '../../domain/cards/Card';
import type { CardRepository } from '../../domain/cards/CardRepository';
import type { CollectionRepository } from '../../domain/collections/CollectionRepository';
import type { CardTemplateRepository } from '../../domain/templates/CardTemplateRepository';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import { ApplicationError } from '../ApplicationError';
import type { Clock } from '../ports/Clock';
import type { IdGenerator } from '../ports/IdGenerator';

export interface CreateCardInput {
  name: string;
  templateId: EntityId;
  fieldValues?: CardFieldValues;
  collectionIds?: EntityId[];
}

export interface UpdateCardInput {
  cardId: EntityId;
  name: string;
  fieldValues: CardFieldValues;
}

export interface CardTemplateAssignment {
  name?: string;
  fieldValues?: CardFieldValues;
}

export class CreateCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly collectionRepository: CollectionRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateCardInput): Promise<CardSnapshot> {
    const template = await this.cardTemplateRepository.findById(input.templateId);

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    const allCollections = await this.collectionRepository.listAll();
    const collectionIds = input.collectionIds ?? [];

    for (const collectionId of collectionIds) {
      if (!allCollections.some((collection) => collection.id === collectionId)) {
        throw new ApplicationError('One of the selected collections was not found.', 'not_found');
      }
    }

    const currentVersion = template.currentVersion;
    const defaultFieldValues = Object.fromEntries(
      currentVersion.fields.map((field) => [field.key, field.defaultValue]),
    );
    const fieldValues = {
      ...defaultFieldValues,
      ...input.fieldValues,
    };
    const validationErrors = findCardValidationErrors(
      input.name,
      fieldValues,
      currentVersion,
    );

    if (validationErrors.length > 0) {
      throw new ApplicationError(validationErrors.join(' '), 'conflict');
    }

    const timestamp = this.clock.now();
    const card = Card.create(
      this.idGenerator.createId('card'),
      input.name,
      template.id,
      currentVersion.id,
      template.cardType,
      fieldValues,
      timestamp,
    );
    await this.cardRepository.save(card);

    for (const collection of allCollections) {
      if (collectionIds.includes(collection.id)) {
        collection.addCard(card.id, timestamp);
        await this.collectionRepository.save(collection);
      }
    }

    return card.toSnapshot();
  }
}

export class UpdateCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateCardInput): Promise<CardSnapshot> {
    const card = await this.cardRepository.findById(input.cardId);

    if (!card) {
      throw new ApplicationError('The card was not found.', 'not_found');
    }

    const template = await this.cardTemplateRepository.findById(card.templateId);

    if (!template) {
      throw new ApplicationError('The card template was not found.', 'not_found');
    }

    const templateVersion = template.getVersion(card.templateVersionId);
    const validationErrors = findCardValidationErrors(
      input.name,
      input.fieldValues,
      templateVersion,
    );

    if (validationErrors.length > 0) {
      throw new ApplicationError(validationErrors.join(' '), 'conflict');
    }

    card.updateDetails(input.name, input.fieldValues, this.clock.now());
    await this.cardRepository.save(card);
    return card.toSnapshot();
  }
}

export class AssignTemplateToCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    cardId: EntityId,
    templateId: EntityId,
    assignment: CardTemplateAssignment = {},
  ): Promise<CardSnapshot> {
    const [card, template] = await Promise.all([
      this.cardRepository.findById(cardId),
      this.cardTemplateRepository.findById(templateId),
    ]);

    if (!card) {
      throw new ApplicationError('The card was not found.', 'not_found');
    }

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    const changedAt = this.clock.now();
    card.applyTemplate(template, changedAt);

    if (assignment.name !== undefined || assignment.fieldValues !== undefined) {
      card.updateDetails(
        assignment.name ?? card.name,
        assignment.fieldValues ?? { ...card.fieldValues },
        changedAt,
      );
    }

    const validationErrors = findCardValidationErrors(
      card.name,
      card.fieldValues,
      template.currentVersion,
    );

    if (validationErrors.length > 0) {
      throw new ApplicationError(validationErrors.join(' '), 'conflict');
    }

    await this.cardRepository.save(card);
    return card.toSnapshot();
  }
}

export class DuplicateCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly collectionRepository: CollectionRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(cardId: EntityId): Promise<CardSnapshot> {
    const [originalCard, allCollections] = await Promise.all([
      this.cardRepository.findById(cardId),
      this.collectionRepository.listAll(),
    ]);

    if (!originalCard) {
      throw new ApplicationError('The card was not found.', 'not_found');
    }

    const timestamp = this.clock.now();
    const duplicatedCard = Card.create(
      this.idGenerator.createId('card'),
      `${originalCard.name.slice(0, 74)} copy`,
      originalCard.templateId,
      originalCard.templateVersionId,
      originalCard.cardType,
      originalCard.fieldValues,
      timestamp,
    );
    await this.cardRepository.save(duplicatedCard);

    for (const collection of allCollections) {
      if (collection.cardIds.includes(originalCard.id)) {
        collection.addCard(duplicatedCard.id, timestamp);
        await this.collectionRepository.save(collection);
      }
    }

    return duplicatedCard.toSnapshot();
  }
}

export class DeleteCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly collectionRepository: CollectionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(cardId: EntityId): Promise<void> {
    const card = await this.cardRepository.findById(cardId);

    if (!card) {
      throw new ApplicationError('The card was not found.', 'not_found');
    }

    const allCollections = await this.collectionRepository.listAll();
    const changedAt = this.clock.now();

    for (const collection of allCollections) {
      if (collection.removeCard(cardId, changedAt)) {
        await this.collectionRepository.save(collection);
      }
    }

    await this.cardRepository.delete(cardId);
  }
}
