import type { EntityId } from '../../domain/shared/DomainPrimitives';

export interface IdGenerator {
  createId(prefix: string): EntityId;
}
