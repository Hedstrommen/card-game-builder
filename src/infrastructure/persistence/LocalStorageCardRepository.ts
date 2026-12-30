import { Card } from '../../domain/cards/Card';
import type { CardRepository } from '../../domain/cards/CardRepository';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import type { CardType } from '../../domain/templates/CardType';
import type { LocalStorageWorkspaceStore } from './LocalStorageWorkspaceStore';

export class LocalStorageCardRepository implements CardRepository {
  constructor(private readonly workspaceStore: LocalStorageWorkspaceStore) {}

  async findById(cardId: EntityId): Promise<Card | null> {
    const snapshot = this.workspaceStore
      .readWorkspace()
      .cards.find((card) => card.id === cardId);
    return snapshot ? Card.fromSnapshot(snapshot) : null;
  }

  async listAll(): Promise<Card[]> {
    return this.workspaceStore
      .readWorkspace()
      .cards.map((snapshot) => Card.fromSnapshot(snapshot));
  }

  async listByCardType(cardType: CardType): Promise<Card[]> {
    const allCards = await this.listAll();
    return allCards.filter((card) => card.cardType === cardType);
  }

  async save(card: Card): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    const cardSnapshot = card.toSnapshot();
    const existingCardIndex = workspace.cards.findIndex(
      (candidate) => candidate.id === card.id,
    );

    if (existingCardIndex >= 0) {
      workspace.cards[existingCardIndex] = cardSnapshot;
    } else {
      workspace.cards.push(cardSnapshot);
    }

    this.workspaceStore.writeWorkspace(workspace);
  }

  async delete(cardId: EntityId): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    workspace.cards = workspace.cards.filter((card) => card.id !== cardId);
    this.workspaceStore.writeWorkspace(workspace);
  }
}
