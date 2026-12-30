import { useEffect, useState } from 'react';
import type { TemplateFieldDraft } from '../../application/use-cases/TemplateUseCases';
import {
  TEMPLATE_FIELD_TYPES,
  type TemplateFieldPlacement,
  type TemplateFieldSnapshot,
  type TemplateFieldType,
} from '../../domain/templates/TemplateField';
import type {
  ArtworkShape,
  TemplateLayoutSnapshot,
  TextDensity,
  TitleAlignment,
} from '../../domain/templates/TemplateLayout';
import type { TemplateVersionSnapshot } from '../../domain/templates/TemplateVersion';
import { CardPreview } from '../components/CardPreview';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { formatShortDate, getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';

interface TemplateEditorPageProps {
  templateId: string;
}

const FIELD_PLACEMENTS: { value: TemplateFieldPlacement; label: string }[] = [
  { value: 'header', label: 'Header' },
  { value: 'artwork', label: 'Artwork' },
  { value: 'body', label: 'Body' },
  { value: 'footer', label: 'Footer' },
];

const DEFAULT_LAYOUT: TemplateLayoutSnapshot = {
  accentColor: '#635bdf',
  artworkShape: 'rectangle',
  titleAlignment: 'left',
  textDensity: 'comfortable',
};

function getEditableFields(templateVersion: TemplateVersionSnapshot): TemplateFieldDraft[] {
  return templateVersion.fields.map((field) => ({
    ...field,
    options: [...field.options],
  }));
}

export function TemplateEditorPage({ templateId }: TemplateEditorPageProps) {
  const {
    application,
    workspace,
    refreshWorkspace,
    showToast,
    navigate,
    openCreateCard,
  } = useStudio();
  const template = workspace.templates.find((candidate) => candidate.id === templateId);
  const currentVersion = template?.versions.find(
    (version) => version.id === template.currentVersionId,
  );
  const [templateName, setTemplateName] = useState(template?.name ?? '');
  const [description, setDescription] = useState(template?.description ?? '');
  const [fields, setFields] = useState<TemplateFieldDraft[]>([]);
  const [layout, setLayout] = useState<TemplateLayoutSnapshot>(
    currentVersion?.layout ?? DEFAULT_LAYOUT,
  );
  const [versionNote, setVersionNote] = useState('');
  const [previewVersionId, setPreviewVersionId] = useState(currentVersion?.id ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (template && currentVersion) {
      setTemplateName(template.name);
      setDescription(template.description);
      setFields(getEditableFields(currentVersion));
      setLayout({ ...currentVersion.layout });
      setVersionNote('');
      setPreviewVersionId(currentVersion.id);
    }
  }, [template?.id, template?.updatedAt]);

  const previewVersion = template?.versions.find(
    (version) => version.id === previewVersionId,
  ) ?? currentVersion;
  const draftFieldSnapshots: TemplateFieldSnapshot[] = fields.map((field, fieldIndex) => ({
    ...field,
    id: field.id ?? `draft-field-${fieldIndex}`,
    options: [...field.options],
  }));
  const previewTemplateVersion = previewVersion
    ? previewVersion.id === currentVersion?.id
      ? { ...previewVersion, fields: draftFieldSnapshots, layout }
      : previewVersion
    : undefined;
  const previewFieldValues = Object.fromEntries(
    (previewTemplateVersion?.fields ?? []).map((field) => [field.key, field.defaultValue]),
  );
  const hasUnpublishedChanges = Boolean(
    template && currentVersion && (
      templateName !== template.name ||
      description !== template.description ||
      JSON.stringify(fields) !== JSON.stringify(currentVersion.fields) ||
      JSON.stringify(layout) !== JSON.stringify(currentVersion.layout)
    ),
  );
  const cardsOfType = template
    ? workspace.cards.filter((card) => card.cardType === template.cardType)
    : [];
  const cardsUsingTemplate = template
    ? workspace.cards.filter((card) => card.templateId === template.id)
    : [];
  const nextVersionNumber = template
    ? Math.max(...template.versions.map((version) => version.versionNumber)) + 1
    : 1;

  if (!template || !currentVersion) {
    return (
      <EmptyState
        icon="alert"
        title="This template could not be found"
        description="It may have been deleted or restored from an older backup."
        action={<button className="button button--primary" onClick={() => navigate({ page: 'templates' })}>Back to templates</button>}
      />
    );
  }

  const updateField = (fieldIndex: number, updates: Partial<TemplateFieldDraft>) => {
    setFields((currentFields) => currentFields.map((field, index) =>
      index === fieldIndex ? { ...field, ...updates } : field,
    ));
  };

  const addField = () => {
    let fieldNumber = fields.length + 1;
    let fieldKey = `newField${fieldNumber}`;

    while (fields.some((field) => field.key === fieldKey)) {
      fieldNumber += 1;
      fieldKey = `newField${fieldNumber}`;
    }

    setFields((currentFields) => [
      ...currentFields,
      {
        key: fieldKey,
        label: 'New field',
        type: 'text',
        placement: 'body',
        required: false,
        defaultValue: '',
        options: [],
      },
    ]);
  };

  const moveField = (fieldIndex: number, direction: -1 | 1) => {
    setFields((currentFields) => {
      const destinationIndex = fieldIndex + direction;
      if (destinationIndex < 0 || destinationIndex >= currentFields.length) {
        return currentFields;
      }

      const reorderedFields = [...currentFields];
      [reorderedFields[fieldIndex], reorderedFields[destinationIndex]] = [
        reorderedFields[destinationIndex],
        reorderedFields[fieldIndex],
      ];
      return reorderedFields;
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage('');

    try {
      const savedTemplate = await application.saveTemplateVersion({
        templateId: template.id,
        name: templateName,
        description,
        note: versionNote,
        fields,
        layout,
      });
      await refreshWorkspace();
      const savedVersion = savedTemplate.versions.find(
        (version) => version.id === savedTemplate.currentVersionId,
      );
      showToast(`Version ${savedVersion?.versionNumber ?? nextVersionNumber} was saved.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    setRestoringVersionId(versionId);
    setErrorMessage('');

    try {
      const restoredTemplate = await application.restoreTemplateVersion(template.id, versionId);
      await refreshWorkspace();
      const restoredVersion = restoredTemplate.versions.find(
        (version) => version.id === restoredTemplate.currentVersionId,
      );
      showToast(`Previous version restored as v${restoredVersion?.versionNumber}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setRestoringVersionId(null);
    }
  };

  const handleApplyToCards = async () => {
    setIsApplying(true);
    setErrorMessage('');

    try {
      const updatedCardCount = await application.applyTemplateToCardType(template.id);
      await refreshWorkspace();
      showToast(`Template v${currentVersion.versionNumber} was applied to ${updatedCardCount} cards.`);
      setIsApplyDialogOpen(false);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsApplyDialogOpen(false);
    } finally {
      setIsApplying(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      await application.deleteTemplate(template.id);
      await refreshWorkspace();
      showToast(`Template “${template.name}” was deleted.`);
      navigate({ page: 'templates' });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="page template-editor-page">
      <button className="back-button" onClick={() => navigate({ page: 'templates' })}>
        <Icon name="arrowLeft" size={17} /> Back to templates
      </button>
      <PageHeader
        eyebrow="Template editor"
        title={template.name}
        description={`${template.cardType} · ${cardsUsingTemplate.length} cards use this template`}
        actions={
          <>
            <button className="button button--secondary" onClick={() => openCreateCard(template.id)}><Icon name="plus" size={17} /> Create card</button>
            <button className="button button--primary" onClick={handleSave} disabled={isSaving || !templateName.trim() || !versionNote.trim()}>
              <Icon name="check" size={17} /> {isSaving ? 'Saving…' : `Save v${nextVersionNumber}`}
            </button>
          </>
        }
      />

      {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
      {hasUnpublishedChanges && (
        <div className="status-banner status-banner--info">
          <span><Icon name="info" size={20} /></span>
          <div><strong>You have unpublished template changes</strong><p>Add a version note and save to create a new immutable version. Cards will not change until you apply it.</p></div>
        </div>
      )}

      <section className="panel template-apply-banner">
        <span className="template-apply-banner__icon"><Icon name="layers" size={23} /></span>
        <div>
          <h2>Propagate the saved template</h2>
          <p>Apply v{currentVersion.versionNumber} to all {cardsOfType.length} {template.cardType} cards. Matching values are preserved; cards using other templates of this type will also be reassigned.</p>
        </div>
        <button
          className="button button--secondary"
          onClick={() => setIsApplyDialogOpen(true)}
          disabled={cardsOfType.length === 0 || hasUnpublishedChanges}
          title={hasUnpublishedChanges ? 'Save your changes before applying this version' : undefined}
        >
          Review bulk update <Icon name="chevronRight" size={16} />
        </button>
      </section>

      <div className="template-editor-layout">
        <div className="template-editor-forms">
          <section className="panel editor-section">
            <div className="panel__header"><div><h2>Template details</h2><p>Name and describe this reusable design.</p></div></div>
            <div className="form-stack">
              <div className="form-field"><label htmlFor="template-editor-name">Name</label><input id="template-editor-name" value={templateName} onChange={(changeEvent) => setTemplateName(changeEvent.target.value)} /></div>
              <div className="form-field"><label htmlFor="template-editor-description">Description</label><textarea id="template-editor-description" value={description} onChange={(changeEvent) => setDescription(changeEvent.target.value)} rows={3} /></div>
            </div>
          </section>

          <section className="panel editor-section">
            <div className="panel__header"><div><h2>Layout & style</h2><p>Changes appear in the live preview.</p></div></div>
            <div className="form-grid">
              <div className="form-field form-field--color"><label htmlFor="layout-accent">Accent color</label><input id="layout-accent" type="color" value={layout.accentColor} onChange={(changeEvent) => setLayout((currentLayout) => ({ ...currentLayout, accentColor: changeEvent.target.value }))} /></div>
              <div className="form-field"><label htmlFor="layout-artwork">Artwork shape</label><select id="layout-artwork" value={layout.artworkShape} onChange={(changeEvent) => setLayout((currentLayout) => ({ ...currentLayout, artworkShape: changeEvent.target.value as ArtworkShape }))}><option value="rectangle">Rectangle</option><option value="arch">Arch</option><option value="circle">Circle</option></select></div>
              <div className="form-field"><label htmlFor="layout-alignment">Title alignment</label><select id="layout-alignment" value={layout.titleAlignment} onChange={(changeEvent) => setLayout((currentLayout) => ({ ...currentLayout, titleAlignment: changeEvent.target.value as TitleAlignment }))}><option value="left">Left</option><option value="center">Center</option></select></div>
              <div className="form-field"><label htmlFor="layout-density">Text density</label><select id="layout-density" value={layout.textDensity} onChange={(changeEvent) => setLayout((currentLayout) => ({ ...currentLayout, textDensity: changeEvent.target.value as TextDensity }))}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div>
            </div>
          </section>

          <section className="panel editor-section template-fields-section">
            <div className="panel__header">
              <div><h2>Card fields</h2><p>Define what authors can edit and where it appears.</p></div>
              <button className="button button--secondary button--small" onClick={addField}><Icon name="plus" size={15} /> Add field</button>
            </div>
            <div className="template-field-list">
              {fields.map((field, fieldIndex) => (
                <article className="template-field-card" key={field.id ?? `new-${fieldIndex}`}>
                  <header>
                    <span className="template-field-card__number">{fieldIndex + 1}</span>
                    <strong>{field.label || 'Untitled field'}</strong>
                    <span className="template-field-card__type">{field.type}</span>
                    <div>
                      <button className="icon-button" onClick={() => moveField(fieldIndex, -1)} disabled={fieldIndex === 0} aria-label={`Move ${field.label} up`}><Icon name="arrowUp" size={15} /></button>
                      <button className="icon-button" onClick={() => moveField(fieldIndex, 1)} disabled={fieldIndex === fields.length - 1} aria-label={`Move ${field.label} down`}><Icon name="arrowDown" size={15} /></button>
                      <button className="icon-button icon-button--danger" onClick={() => setFields((currentFields) => currentFields.filter((_, index) => index !== fieldIndex))} aria-label={`Remove ${field.label}`}><Icon name="trash" size={15} /></button>
                    </div>
                  </header>
                  <div className="form-grid form-grid--compact">
                    <div className="form-field"><label>Label</label><input value={field.label} onChange={(changeEvent) => updateField(fieldIndex, { label: changeEvent.target.value })} /></div>
                    <div className="form-field"><label>Field key</label><input value={field.key} onChange={(changeEvent) => updateField(fieldIndex, { key: changeEvent.target.value })} /><span className="field-hint">camelCase, unique</span></div>
                    <div className="form-field"><label>Input type</label><select value={field.type} onChange={(changeEvent) => updateField(fieldIndex, { type: changeEvent.target.value as TemplateFieldType })}>{TEMPLATE_FIELD_TYPES.map((fieldType) => <option key={fieldType} value={fieldType}>{fieldType}</option>)}</select></div>
                    <div className="form-field"><label>Placement</label><select value={field.placement} onChange={(changeEvent) => updateField(fieldIndex, { placement: changeEvent.target.value as TemplateFieldPlacement })}>{FIELD_PLACEMENTS.map((placement) => <option key={placement.value} value={placement.value}>{placement.label}</option>)}</select></div>
                    <div className="form-field"><label>Default value</label><input value={field.defaultValue} onChange={(changeEvent) => updateField(fieldIndex, { defaultValue: changeEvent.target.value })} /></div>
                    {field.type === 'select' && <div className="form-field"><label>Options</label><input value={field.options.join(', ')} onChange={(changeEvent) => updateField(fieldIndex, { options: changeEvent.target.value.split(',').map((option) => option.trim()).filter(Boolean) })} /><span className="field-hint">Comma separated</span></div>}
                    <label className="checkbox-row"><input type="checkbox" checked={field.required} onChange={(changeEvent) => updateField(fieldIndex, { required: changeEvent.target.checked })} /> Required when editing a card</label>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel editor-section version-note-section">
            <div><h2>Save a new version</h2><p>Version {nextVersionNumber} will become current. Previous versions stay available.</p></div>
            <div className="form-field"><label htmlFor="version-note">Version note</label><input id="version-note" value={versionNote} onChange={(changeEvent) => setVersionNote(changeEvent.target.value)} placeholder="e.g. Improve rules text spacing" /></div>
          </section>

          <section className="panel editor-section danger-zone">
            <div><h2>Delete template</h2><p>Only templates with no assigned cards can be deleted.</p></div>
            <button className="button button--danger-secondary" onClick={() => setIsDeleteDialogOpen(true)}><Icon name="trash" size={16} /> Delete</button>
          </section>
        </div>

        <aside className="template-preview-column">
          <section className="panel editor-preview-panel">
            <div className="panel__header"><div><h2>Live preview</h2><p>{previewVersion?.id === currentVersion.id ? 'Editing current draft' : `Viewing v${previewVersion?.versionNumber}`}</p></div><Icon name="eye" size={19} /></div>
            {previewTemplateVersion && <div className="editor-preview-panel__card"><CardPreview name="Sample card" cardType={template.cardType} fieldValues={previewFieldValues} templateVersion={previewTemplateVersion} size="large" /></div>}
            <div className="editor-preview-panel__note"><Icon name="info" size={16} /><p>The sample uses each field’s default value.</p></div>
          </section>
        </aside>

        <aside className="template-versions-column">
          <section className="panel version-history-panel">
            <div className="panel__header"><div><h2>Version history</h2><p>{template.versions.length} saved versions</p></div><Icon name="clock" size={19} /></div>
            <div className="version-history-list">
              {[...template.versions].sort((firstVersion, secondVersion) => secondVersion.versionNumber - firstVersion.versionNumber).map((version) => {
                const isCurrent = version.id === currentVersion.id;
                const isPreviewing = version.id === previewVersion?.id;
                return (
                  <article className={`version-history-item ${isPreviewing ? 'is-previewing' : ''}`} key={version.id}>
                    <div className="version-history-item__heading"><strong>Version {version.versionNumber}</strong>{isCurrent && <span>Current</span>}</div>
                    <p>{version.note || 'No version note'}</p>
                    <small>{formatShortDate(version.createdAt)} · {version.fields.length} fields</small>
                    <div className="version-history-item__actions">
                      <button className="text-button" onClick={() => setPreviewVersionId(version.id)}><Icon name="eye" size={14} /> {isPreviewing ? 'Previewing' : 'Preview'}</button>
                      {!isCurrent && <button className="text-button" onClick={() => handleRestore(version.id)} disabled={restoringVersionId === version.id}><Icon name="restore" size={14} /> {restoringVersionId === version.id ? 'Restoring…' : 'Restore'}</button>}
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="version-history-panel__note"><Icon name="info" size={14} /> Restore creates a new version; history is never erased.</p>
          </section>
        </aside>
      </div>

      {isApplyDialogOpen && (
        <ConfirmDialog
          title={`Apply v${currentVersion.versionNumber} to every ${template.cardType} card?`}
          description={`This updates ${cardsOfType.length} cards, including cards currently using other ${template.cardType} templates. Values with matching field keys are preserved; new fields receive their defaults.`}
          confirmLabel={`Update ${cardsOfType.length} cards`}
          onConfirm={handleApplyToCards}
          onCancel={() => setIsApplyDialogOpen(false)}
          isBusy={isApplying}
          isDestructive
        />
      )}

      {isDeleteDialogOpen && (
        <ConfirmDialog
          title={`Delete “${template.name}”?`}
          description="This deletes the template and all of its version history. Cards must be reassigned first."
          confirmLabel="Delete template"
          onConfirm={handleDelete}
          onCancel={() => setIsDeleteDialogOpen(false)}
          isBusy={isDeleting}
          isDestructive
        />
      )}
    </div>
  );
}
