import type { EntityId } from '../shared/DomainPrimitives';
import type { CardTemplate } from './CardTemplate';

export interface CardTemplateRepository {
  findById(templateId: EntityId): Promise<CardTemplate | null>;
  listAll(): Promise<CardTemplate[]>;
  save(template: CardTemplate): Promise<void>;
  delete(templateId: EntityId): Promise<void>;
}
