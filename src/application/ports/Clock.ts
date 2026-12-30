import type { IsoDateString } from '../../domain/shared/DomainPrimitives';

export interface Clock {
  now(): IsoDateString;
}
