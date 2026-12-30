export type ApplicationErrorCode = 'not_found' | 'conflict' | 'invalid_backup';

export class ApplicationError extends Error {
  constructor(
    message: string,
    readonly code: ApplicationErrorCode,
  ) {
    super(message);
    this.name = 'ApplicationError';
  }
}
