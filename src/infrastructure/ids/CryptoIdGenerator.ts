import type { IdGenerator } from '../../application/ports/IdGenerator';

export class CryptoIdGenerator implements IdGenerator {
  createId(prefix: string): string {
    return `${prefix}-${crypto.randomUUID()}`;
  }
}
