import { useEffect, useMemo, useState } from 'react';
import type { CardFieldValues } from '../../domain/cards/Card';
import type { TemplateFieldPlacement } from '../../domain/templates/TemplateField';
import { CardFieldEditor } from '../components/CardFieldEditor';
import { CardPreview } from '../components/CardPreview';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';

interface CardEditorPageProps {
  cardId: string;
}

const FIELD_GROUP_LABELS: Record<TemplateFieldPlacement, string> = {
  header: 'Header & stats',
  artwork: 'Artwork',
  body: 'Rules & body',
  footer: 'Footer',
};

export function CardEditorPage({ cardId }: CardEditorPageProps) {
  const {
    application,
    workspace,
    refreshWorkspace,
    showToast,
    navigate,
  } = useStudio();
  const card = workspace.cards.find((candidate) => candidate.id === cardId);
  const originalTemplate = workspace.templates.find(
    (template) => template.id === card?.templateId,
  );
  const [cardName, setCardName] = useState(card?.name ?? '');
  const [fieldValues, setFieldValues] = useState<CardFieldValues>(card?.fieldValues ?? {});
  const [selectedTemplateId, setSelectedTemplateId] = useState(card?.templateId ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingTemplate, setIsUpdatingTemplate] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyCollectionId, setBusyCollectionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (card) {
      setCardName(card.name);
      setFieldValues({ ...card.fieldValues });
      setSelectedTemplateId(card.templateId);
    }
  }, [card?.id, card?.updatedAt]);

  const selectedTemplate = workspace.templates.find(
    (template) => template.id === selectedTemplateId,
  );
  const originalVersion = originalTemplate?.versions.find(
    (version) => version.id === card?.templateVersionId,
  );
  const previewVersion = selectedTemplateId === card?.templateId
    ? originalVersion
    : selectedTemplate?.versions.find(
        (version) => version.id === selectedTemplate.currentVersionId,
      );
  const normalizedFieldValues = useMemo(() => {
    if (!previewVersion) return {};
    return Object.fromEntries(
      previewVersion.fields.map((field) => [
        field.key,
        fieldValues[field.key] ?? field.defaultValue,
      ]),
    );
  }, [previewVersion, fieldValues]);
  const isTemplateChanged = Boolean(card && selectedTemplateId !== card.templateId);
  const isOutdated = Boolean(
    originalTemplate && card && originalTemplate.currentVersionId !== card.templateVersionId,
  );
  const hasUnsavedChanges = Boolean(
    card && (
      cardName !== card.name ||
      isTemplateChanged ||
      JSON.stringify(normalizedFieldValues) !== JSON.stringify(card.fieldValues)
    ),
  );

  if (!card || !originalTemplate || !originalVersion) {
    return (
      <EmptyState
        icon="alert"
        title="This card could not be found"
        description="It may have been deleted or restored from an older backup."
        action={<button className="button button--primary" onClick={() => navigate({ page: 'cards' })}>Back to library</button>}
      />
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMessage('');

    try {
      if (isTemplateChanged) {
        await application.assignTemplateToCard(
          card.id,
          selectedTemplateId,
          {
            name: cardName,
            fieldValues: normalizedFieldValues,
          },
        );
      } else {
        await application.updateCard({
          cardId: card.id,
          name: cardName,
          fieldValues: normalizedFieldValues,
        });
      }
      await refreshWorkspace();
      showToast(`“${cardName}” was saved.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateTemplate = async () => {
    setIsUpdatingTemplate(true);
    setErrorMessage('');

    try {
      const currentVersion = originalTemplate.versions.find(
        (version) => version.id === originalTemplate.currentVersionId,
      )!;
      const updatedFieldValues = Object.fromEntries(
        currentVersion.fields.map((field) => [
          field.key,
          fieldValues[field.key] ?? field.defaultValue,
        ]),
      );
      await application.assignTemplateToCard(
        card.id,
        originalTemplate.id,
        {
          name: cardName,
          fieldValues: updatedFieldValues,
        },
      );
      await refreshWorkspace();
      showToast(`“${card.name}” now uses template v${currentVersion.versionNumber}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsUpdatingTemplate(false);
    }
  };

  const handleDuplicate = async () => {
    setErrorMessage('');

    try {
      const duplicatedCard = await application.duplicateCard(card.id);
      await refreshWorkspace();
      showToast(`“${duplicatedCard.name}” was created.`);
      navigate({ page: 'card-editor', cardId: duplicatedCard.id });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      await application.deleteCard(card.id);
      await refreshWorkspace();
      showToast(`“${card.name}” was deleted.`);
      navigate({ page: 'cards' });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMembershipChange = async (collectionId: string, shouldIncludeCard: boolean) => {
    setBusyCollectionId(collectionId);
    setErrorMessage('');

    try {
      await application.changeCardCollectionMembership(
        card.id,
        collectionId,
        shouldIncludeCard,
      );
      await refreshWorkspace();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusyCollectionId(null);
    }
  };

  return (
    <div className="page card-editor-page">
      <button className="back-button" onClick={() => navigate({ page: 'cards' })}>
        <Icon name="arrowLeft" size={17} /> Back to card library
      </button>
      <PageHeader
        eyebrow={`${card.cardType} editor`}
        title={card.name}
        description={`${originalTemplate.name} · Version ${originalVersion.versionNumber}`}
        actions={
          <>
            <button className="button button--secondary" onClick={handleDuplicate}><Icon name="copy" size={16} /> Duplicate</button>
            <button className="button button--secondary print-button" onClick={() => window.print()}><Icon name="printer" size={16} /> Print</button>
            <button className="button button--primary" onClick={handleSave} disabled={isSaving || !cardName.trim() || !hasUnsavedChanges}>
              <Icon name="check" size={17} /> {isSaving ? 'Saving…' : 'Save changes'}
            </button>
          </>
        }
      />

      {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
      {isOutdated && (
        <div className="status-banner status-banner--warning">
          <span><Icon name="info" size={20} /></span>
          <div><strong>A newer template is available</strong><p>This card uses v{originalVersion.versionNumber}; the current version is v{originalTemplate.versions.find((version) => version.id === originalTemplate.currentVersionId)?.versionNumber}. Your compatible values will be preserved.</p></div>
          <button className="button button--secondary button--small" onClick={handleUpdateTemplate} disabled={isUpdatingTemplate}>{isUpdatingTemplate ? 'Updating…' : 'Update template'}</button>
        </div>
      )}

      <div className="editor-layout">
        <div className="editor-form-column">
          <section className="panel editor-section">
            <div className="panel__header"><div><h2>Card details</h2><p>The essentials used across your workspace.</p></div></div>
            <div className="form-stack">
              <div className="form-field">
                <label htmlFor="editor-card-name">Card name</label>
                <input id="editor-card-name" value={cardName} onChange={(changeEvent) => setCardName(changeEvent.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="editor-card-template">Template</label>
                <select id="editor-card-template" value={selectedTemplateId} onChange={(changeEvent) => setSelectedTemplateId(changeEvent.target.value)}>
                  {workspace.templates.map((template) => <option key={template.id} value={template.id}>{template.name} — {template.cardType}</option>)}
                </select>
                <span className="field-hint">Changing templates keeps values with matching field keys. Save to confirm.</span>
              </div>
            </div>
          </section>

          {selectedTemplate && previewVersion && (
            <>
              {(Object.keys(FIELD_GROUP_LABELS) as TemplateFieldPlacement[]).map((placement) => {
                const fields = previewVersion.fields.filter((field) => field.placement === placement);
                if (fields.length === 0) return null;

                return (
                  <section className="panel editor-section" key={placement}>
                    <div className="panel__header"><div><h2>{FIELD_GROUP_LABELS[placement]}</h2><p>{fields.length} {fields.length === 1 ? 'field' : 'fields'} from this template.</p></div></div>
                    <div className="form-grid">
                      {fields.map((field) => (
                        <CardFieldEditor
                          key={field.id}
                          field={field}
                          value={fieldValues[field.key] ?? field.defaultValue}
                          onChange={(value) => setFieldValues((currentValues) => ({ ...currentValues, [field.key]: value }))}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </>
          )}

          <section className="panel editor-section">
            <div className="panel__header"><div><h2>Collections</h2><p>A card can belong to any number of groups.</p></div></div>
            <div className="checkbox-grid">
              {workspace.collections.map((collection) => (
                <label className="checkbox-card" key={collection.id}>
                  <input
                    type="checkbox"
                    checked={collection.cardIds.includes(card.id)}
                    disabled={busyCollectionId === collection.id}
                    onChange={(changeEvent) => handleMembershipChange(collection.id, changeEvent.target.checked)}
                  />
                  <span className="collection-color" style={{ backgroundColor: collection.accentColor }} />
                  <span>{collection.name}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="panel editor-section danger-zone">
            <div><h2>Delete card</h2><p>Remove this card from your library and every collection.</p></div>
            <button className="button button--danger-secondary" onClick={() => setIsDeleteDialogOpen(true)}><Icon name="trash" size={16} /> Delete</button>
          </section>
        </div>

        <aside className="editor-preview-column">
          <section className="panel editor-preview-panel">
            <div className="panel__header">
              <div><h2>Live preview</h2><p>{hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'}</p></div>
              <span className="version-badge">v{previewVersion?.versionNumber ?? originalVersion.versionNumber}</span>
            </div>
            {selectedTemplate && previewVersion && (
              <div className="editor-preview-panel__card">
                <CardPreview
                  name={cardName}
                  cardType={selectedTemplate.cardType}
                  fieldValues={normalizedFieldValues}
                  templateVersion={previewVersion}
                  size="large"
                />
              </div>
            )}
            <div className="editor-preview-panel__note"><Icon name="info" size={16} /><p>The preview updates as you type. Print uses this card only.</p></div>
          </section>
        </aside>
      </div>

      {isDeleteDialogOpen && (
        <ConfirmDialog
          title={`Delete “${card.name}”?`}
          description="This removes the card from your library and all of its collections."
          confirmLabel="Delete card"
          onConfirm={handleDelete}
          onCancel={() => setIsDeleteDialogOpen(false)}
          isBusy={isDeleting}
          isDestructive
        />
      )}
    </div>
  );
}
