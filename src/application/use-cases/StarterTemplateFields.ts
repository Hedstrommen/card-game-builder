import type { CardType } from '../../domain/templates/CardType';
import type {
  TemplateFieldPlacement,
  TemplateFieldSnapshot,
  TemplateFieldType,
} from '../../domain/templates/TemplateField';
import type { TemplateLayoutSnapshot } from '../../domain/templates/TemplateLayout';
import type { IdGenerator } from '../ports/IdGenerator';

interface StarterFieldDetails {
  key: string;
  label: string;
  type: TemplateFieldType;
  placement: TemplateFieldPlacement;
  defaultValue?: string;
  options?: string[];
  required?: boolean;
}

const FACTION_OPTIONS = [
  'Guardian',
  'Seeker',
  'Rogue',
  'Mystic',
  'Survivor',
  'Neutral',
  'Mythos',
];

export function createStarterTemplateFields(
  cardType: CardType,
  idGenerator: IdGenerator,
): TemplateFieldSnapshot[] {
  const createField = (details: StarterFieldDetails): TemplateFieldSnapshot => ({
    id: idGenerator.createId('field'),
    key: details.key,
    label: details.label,
    type: details.type,
    placement: details.placement,
    defaultValue: details.defaultValue ?? '',
    options: details.options ?? [],
    required: details.required ?? false,
  });

  const factionField = createField({
    key: 'faction',
    label: 'Faction',
    type: 'select',
    placement: 'header',
    defaultValue: 'Neutral',
    options: FACTION_OPTIONS,
    required: true,
  });
  const artworkField = createField({
    key: 'artwork',
    label: 'Artwork URL',
    type: 'image',
    placement: 'artwork',
  });
  const rulesField = createField({
    key: 'rules',
    label: 'Rules text',
    type: 'textarea',
    placement: 'body',
  });
  const flavorField = createField({
    key: 'flavor',
    label: 'Flavor text',
    type: 'textarea',
    placement: 'body',
  });
  const levelField = createField({
    key: 'level',
    label: 'Level',
    type: 'number',
    placement: 'header',
    defaultValue: '0',
  });
  const costField = createField({
    key: 'cost',
    label: 'Cost',
    type: 'number',
    placement: 'header',
    defaultValue: '0',
    required: true,
  });

  const fieldsByCardType: Record<CardType, TemplateFieldSnapshot[]> = {
    Asset: [
      factionField,
      costField,
      levelField,
      createField({
        key: 'slot',
        label: 'Slot',
        type: 'select',
        placement: 'header',
        defaultValue: 'Hand',
        options: ['Hand', 'Hand x2', 'Arcane', 'Ally', 'Body', 'Accessory', 'Pet'],
      }),
      artworkField,
      rulesField,
      flavorField,
    ],
    Event: [factionField, costField, levelField, artworkField, rulesField, flavorField],
    Skill: [
      factionField,
      levelField,
      createField({
        key: 'skillIcons',
        label: 'Skill icons',
        type: 'text',
        placement: 'header',
        defaultValue: 'Wild',
      }),
      artworkField,
      rulesField,
      flavorField,
    ],
    Investigator: [
      factionField,
      createField({
        key: 'subtitle',
        label: 'Subtitle',
        type: 'text',
        placement: 'header',
        defaultValue: 'The Investigator',
      }),
      createField({
        key: 'health',
        label: 'Health',
        type: 'number',
        placement: 'header',
        defaultValue: '6',
        required: true,
      }),
      createField({
        key: 'sanity',
        label: 'Sanity',
        type: 'number',
        placement: 'header',
        defaultValue: '6',
        required: true,
      }),
      artworkField,
      createField({
        key: 'skills',
        label: 'Skill values',
        type: 'text',
        placement: 'body',
        defaultValue: 'Willpower 3 · Intellect 3 · Combat 3 · Agility 3',
      }),
      rulesField,
      flavorField,
    ],
    Enemy: [
      factionField,
      createField({
        key: 'health',
        label: 'Health',
        type: 'number',
        placement: 'header',
        defaultValue: '3',
      }),
      createField({
        key: 'damage',
        label: 'Damage',
        type: 'number',
        placement: 'header',
        defaultValue: '1',
      }),
      createField({
        key: 'horror',
        label: 'Horror',
        type: 'number',
        placement: 'header',
        defaultValue: '1',
      }),
      artworkField,
      rulesField,
      flavorField,
    ],
    Location: [
      factionField,
      createField({
        key: 'shroud',
        label: 'Shroud',
        type: 'number',
        placement: 'header',
        defaultValue: '2',
      }),
      createField({
        key: 'clues',
        label: 'Clues',
        type: 'number',
        placement: 'header',
        defaultValue: '2',
      }),
      artworkField,
      rulesField,
      flavorField,
      createField({
        key: 'connections',
        label: 'Connections',
        type: 'text',
        placement: 'footer',
      }),
    ],
    Treachery: [factionField, artworkField, rulesField, flavorField],
    Act: [
      factionField,
      createField({
        key: 'stage',
        label: 'Stage',
        type: 'number',
        placement: 'header',
        defaultValue: '1a',
      }),
      artworkField,
      rulesField,
      flavorField,
    ],
    Agenda: [
      factionField,
      createField({
        key: 'stage',
        label: 'Stage',
        type: 'number',
        placement: 'header',
        defaultValue: '1a',
      }),
      artworkField,
      rulesField,
      flavorField,
    ],
    Custom: [
      factionField,
      costField,
      levelField,
      artworkField,
      rulesField,
      flavorField,
      createField({
        key: 'footer',
        label: 'Footer text',
        type: 'text',
        placement: 'footer',
      }),
    ],
  };

  return fieldsByCardType[cardType].map((field) => ({
    ...field,
    options: [...field.options],
  }));
}

export function createStarterTemplateLayout(
  accentColor = '#635bdf',
): TemplateLayoutSnapshot {
  return {
    accentColor,
    artworkShape: 'rectangle',
    titleAlignment: 'left',
    textDensity: 'comfortable',
  };
}
