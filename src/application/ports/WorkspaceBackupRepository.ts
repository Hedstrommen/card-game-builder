import type { WorkspaceBackupDto } from '../WorkspaceDto';

export interface WorkspaceBackupRepository {
  replaceAll(backup: WorkspaceBackupDto): Promise<void>;
}
