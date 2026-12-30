import type { WorkspaceBackupRepository } from '../../application/ports/WorkspaceBackupRepository';
import type { WorkspaceBackupDto } from '../../application/WorkspaceDto';
import type { LocalStorageWorkspaceStore } from './LocalStorageWorkspaceStore';

export class LocalStorageWorkspaceBackupRepository implements WorkspaceBackupRepository {
  constructor(private readonly workspaceStore: LocalStorageWorkspaceStore) {}

  async replaceAll(backup: WorkspaceBackupDto): Promise<void> {
    this.workspaceStore.writeWorkspace({
      collections: backup.collections,
      templates: backup.templates,
      cards: backup.cards,
    });
  }
}
