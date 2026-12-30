import type { EntityId } from '../shared/DomainPrimitives';
import type { CardType } from '../templates/CardType';
import type { Card } from './Card';

export interface CardRepository {
  findById(cardId: EntityId): Promise<Card | null>;
  listAll(): Promise<Card[]>;
  listByCardType(cardType: CardType): Promise<Card[]>;
  save(card: Card): Promise<void>;
  delete(cardId: EntityId): Promise<void>;
}
