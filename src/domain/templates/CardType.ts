export const CARD_TYPES = [
  'Asset',
  'Event',
  'Skill',
  'Investigator',
  'Enemy',
  'Location',
  'Treachery',
  'Act',
  'Agenda',
  'Custom',
] as const;

export type CardType = (typeof CARD_TYPES)[number];

export function isCardType(value: string): value is CardType {
  return CARD_TYPES.some((cardType) => cardType === value);
}
