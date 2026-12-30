import { findCardValidationErrors } from '../../domain/cards/Card';
import type { CardRepository } from '../../domain/cards/CardRepository';
import {
  CardTemplate,
  type CardTemplateSnapshot,
} from '../../domain/templates/CardTemplate';
import type { CardTemplateRepository } from '../../domain/templates/CardTemplateRepository';
import type { CardType } from '../../domain/templates/CardType';
import type {
  TemplateFieldSnapshot,
} from '../../domain/templates/TemplateField';
import type { TemplateLayoutSnapshot } from '../../domain/templates/TemplateLayout';
import { createInitialTemplateVersion } from '../../domain/templates/TemplateVersion';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import { ApplicationError } from '../ApplicationError';
import type { Clock } from '../ports/Clock';
import type { IdGenerator } from '../ports/IdGenerator';
import {
  createStarterTemplateFields,
  createStarterTemplateLayout,
} from './StarterTemplateFields';

export type TemplateFieldDraft = Omit<TemplateFieldSnapshot, 'id'> & {
  id?: EntityId;
};

export interface CreateTemplateInput {
  name: string;
  description: string;
  cardType: CardType;
  accentColor: string;
}

export interface SaveTemplateVersionInput {
  templateId: EntityId;
  name: string;
  description: string;
  note: string;
  fields: TemplateFieldDraft[];
  layout: TemplateLayoutSnapshot;
}

export class CreateTemplate {
  constructor(
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateTemplateInput): Promise<CardTemplateSnapshot> {
    const timestamp = this.clock.now();
    const initialVersion = createInitialTemplateVersion(
      this.idGenerator.createId('version'),
      createStarterTemplateFields(input.cardType, this.idGenerator),
      createStarterTemplateLayout(input.accentColor),
      timestamp,
    );
    const template = CardTemplate.create(
      this.idGenerator.createId('template'),
      input.name,
      input.description,
      input.cardType,
      initialVersion,
      timestamp,
    );
    await this.cardTemplateRepository.save(template);
    return template.toSnapshot();
  }
}

export class SaveTemplateVersion {
  constructor(
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: SaveTemplateVersionInput): Promise<CardTemplateSnapshot> {
    const template = await this.cardTemplateRepository.findById(input.templateId);

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    const changedAt = this.clock.now();
    template.updateDetails(input.name, input.description, changedAt);
    template.createVersion(
      this.idGenerator.createId('version'),
      input.note,
      input.fields.map((field) => ({
        ...field,
        id: field.id ?? this.idGenerator.createId('field'),
        options: [...field.options],
      })),
      input.layout,
      changedAt,
    );
    await this.cardTemplateRepository.save(template);
    return template.toSnapshot();
  }
}

export class RestoreTemplateVersion {
  constructor(
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(
    templateId: EntityId,
    versionId: EntityId,
  ): Promise<CardTemplateSnapshot> {
    const template = await this.cardTemplateRepository.findById(templateId);

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    template.restoreVersion(
      versionId,
      this.idGenerator.createId('version'),
      this.clock.now(),
    );
    await this.cardTemplateRepository.save(template);
    return template.toSnapshot();
  }
}

export class ApplyTemplateToCardType {
  constructor(
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly cardRepository: CardRepository,
    private readonly clock: Clock,
  ) {}

  async execute(templateId: EntityId): Promise<number> {
    const template = await this.cardTemplateRepository.findById(templateId);

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    const matchingCards = await this.cardRepository.listByCardType(template.cardType);
    const changedAt = this.clock.now();

    for (const card of matchingCards) {
      card.applyTemplate(template, changedAt);
      const validationErrors = findCardValidationErrors(
        card.name,
        card.fieldValues,
        template.currentVersion,
      );

      if (validationErrors.length > 0) {
        throw new ApplicationError(
          `${card.name} cannot use this version: ${validationErrors.join(' ')}`,
          'conflict',
        );
      }
    }

    for (const card of matchingCards) {
      await this.cardRepository.save(card);
    }

    return matchingCards.length;
  }
}

export class DeleteTemplate {
  constructor(
    private readonly cardTemplateRepository: CardTemplateRepository,
    private readonly cardRepository: CardRepository,
  ) {}

  async execute(templateId: EntityId): Promise<void> {
    const template = await this.cardTemplateRepository.findById(templateId);

    if (!template) {
      throw new ApplicationError('The template was not found.', 'not_found');
    }

    const allCards = await this.cardRepository.listAll();
    const isTemplateInUse = allCards.some((card) => card.templateId === templateId);

    if (isTemplateInUse) {
      throw new ApplicationError(
        'Reassign or delete the cards using this template before deleting it.',
        'conflict',
      );
    }

    await this.cardTemplateRepository.delete(templateId);
  }
}
