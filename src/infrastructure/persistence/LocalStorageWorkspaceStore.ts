import type { WorkspaceBackupDto, WorkspaceDto } from '../../application/WorkspaceDto';

const EMPTY_WORKSPACE: WorkspaceDto = {
  collections: [],
  templates: [],
  cards: [],
};

export class LocalStorageWorkspaceStore {
  constructor(
    private readonly storage: Storage,
    private readonly storageKey = 'cardforge.workspace.v1',
  ) {}

  hasSavedWorkspace(): boolean {
    return this.storage.getItem(this.storageKey) !== null;
  }

  readWorkspace(): WorkspaceDto {
    const serializedWorkspace = this.storage.getItem(this.storageKey);

    if (!serializedWorkspace) {
      return structuredClone(EMPTY_WORKSPACE);
    }

    const parsedWorkspace = JSON.parse(serializedWorkspace) as Partial<WorkspaceBackupDto>;

    if (
      !Array.isArray(parsedWorkspace.collections) ||
      !Array.isArray(parsedWorkspace.templates) ||
      !Array.isArray(parsedWorkspace.cards)
    ) {
      throw new Error('The saved Cardforge workspace is not valid.');
    }

    return {
      collections: parsedWorkspace.collections,
      templates: parsedWorkspace.templates,
      cards: parsedWorkspace.cards,
    };
  }

  writeWorkspace(workspace: WorkspaceDto): void {
    this.storage.setItem(this.storageKey, JSON.stringify(workspace));
  }
}
