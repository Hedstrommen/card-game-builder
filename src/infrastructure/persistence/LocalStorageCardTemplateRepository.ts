import { CardTemplate } from '../../domain/templates/CardTemplate';
import type { CardTemplateRepository } from '../../domain/templates/CardTemplateRepository';
import type { EntityId } from '../../domain/shared/DomainPrimitives';
import type { LocalStorageWorkspaceStore } from './LocalStorageWorkspaceStore';

export class LocalStorageCardTemplateRepository implements CardTemplateRepository {
  constructor(private readonly workspaceStore: LocalStorageWorkspaceStore) {}

  async findById(templateId: EntityId): Promise<CardTemplate | null> {
    const snapshot = this.workspaceStore
      .readWorkspace()
      .templates.find((template) => template.id === templateId);
    return snapshot ? CardTemplate.fromSnapshot(snapshot) : null;
  }

  async listAll(): Promise<CardTemplate[]> {
    return this.workspaceStore
      .readWorkspace()
      .templates.map((snapshot) => CardTemplate.fromSnapshot(snapshot));
  }

  async save(template: CardTemplate): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    const templateSnapshot = template.toSnapshot();
    const existingTemplateIndex = workspace.templates.findIndex(
      (candidate) => candidate.id === template.id,
    );

    if (existingTemplateIndex >= 0) {
      workspace.templates[existingTemplateIndex] = templateSnapshot;
    } else {
      workspace.templates.push(templateSnapshot);
    }

    this.workspaceStore.writeWorkspace(workspace);
  }

  async delete(templateId: EntityId): Promise<void> {
    const workspace = this.workspaceStore.readWorkspace();
    workspace.templates = workspace.templates.filter(
      (template) => template.id !== templateId,
    );
    this.workspaceStore.writeWorkspace(workspace);
  }
}
