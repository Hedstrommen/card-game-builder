import { useId, useState, type FormEvent } from 'react';
import type { CardFieldValues } from '../../domain/cards/Card';
import type { TemplateFieldPlacement } from '../../domain/templates/TemplateField';
import { getCreationFieldValues } from '../createCardUtils';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';
import { CardFieldEditor } from './CardFieldEditor';
import { CardPreview } from './CardPreview';
import { Icon } from './Icon';
import { Modal } from './Modal';

interface CreateCardDialogProps {
  initialTemplateId?: string;
  onClose: () => void;
}

const FIELD_GROUP_LABELS: Record<TemplateFieldPlacement, string> = {
  header: 'Header & stats',
  artwork: 'Artwork',
  body: 'Rules & body',
  footer: 'Footer',
};

export function CreateCardDialog({ initialTemplateId, onClose }: CreateCardDialogProps) {
  const { application, workspace, refreshWorkspace, showToast, navigate } = useStudio();
  const formId = useId();
  const [cardName, setCardName] = useState('');
  const [templateId, setTemplateId] = useState(
    initialTemplateId ?? workspace.templates[0]?.id ?? '',
  );
  const selectedTemplate = workspace.templates.find((template) => template.id === templateId);
  const currentVersion = selectedTemplate?.versions.find(
    (version) => version.id === selectedTemplate.currentVersionId,
  );
  const [fieldValues, setFieldValues] = useState<CardFieldValues>(() =>
    getCreationFieldValues(selectedTemplate),
  );
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [activeMobileView, setActiveMobileView] = useState<'details' | 'preview'>('details');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const previewFieldValues = getCreationFieldValues(selectedTemplate, fieldValues);

  const handleTemplateChange = (nextTemplateId: string) => {
    const nextTemplate = workspace.templates.find(
      (template) => template.id === nextTemplateId,
    );
    setTemplateId(nextTemplateId);
    setFieldValues((currentValues) =>
      getCreationFieldValues(nextTemplate, currentValues),
    );
  };

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    setIsSaving(true);
    setErrorMessage('');

    try {
      const createdCard = await application.createCard({
        name: cardName,
        templateId,
        fieldValues: previewFieldValues,
        collectionIds,
      });
      await refreshWorkspace();
      showToast(`“${createdCard.name}” was created.`);
      onClose();
      navigate({ page: 'card-editor', cardId: createdCard.id });
    } catch (error) {
      setActiveMobileView('details');
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title="Create a new card"
      description="Design your card and watch the live preview update as you type."
      onClose={onClose}
      size="wide"
      footer={
        <>
          <button className="button button--secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button
            className="button button--primary"
            type="submit"
            form={formId}
            disabled={isSaving || !templateId || !cardName.trim()}
          >
            <Icon name="plus" size={17} />
            {isSaving ? 'Creating…' : 'Create card'}
          </button>
        </>
      }
    >
      <div className="create-card-dialog__mobile-view-toggle" aria-label="Creation view">
        <button
          type="button"
          className={activeMobileView === 'details' ? 'is-active' : ''}
          aria-pressed={activeMobileView === 'details'}
          onClick={() => setActiveMobileView('details')}
        >
          <Icon name="edit" size={16} /> Details
        </button>
        <button
          type="button"
          className={activeMobileView === 'preview' ? 'is-active' : ''}
          aria-pressed={activeMobileView === 'preview'}
          onClick={() => setActiveMobileView('preview')}
        >
          <Icon name="eye" size={16} /> Live preview
        </button>
      </div>

      <div className={`create-card-dialog__layout create-card-dialog__layout--${activeMobileView}`}>
        <form className="create-card-dialog__form form-stack" id={formId} onSubmit={handleSubmit}>
          {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
          <section className="create-card-dialog__section">
            <div className="form-field">
              <label htmlFor="new-card-name">Card name</label>
              <input
                id="new-card-name"
                value={cardName}
                onChange={(changeEvent) => setCardName(changeEvent.target.value)}
                placeholder="e.g. Lantern of the Deep"
                autoFocus
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="new-card-template">Template</label>
              <select
                id="new-card-template"
                value={templateId}
                onChange={(changeEvent) => handleTemplateChange(changeEvent.target.value)}
                required
              >
                {workspace.templates.length === 0 && <option value="">Create a template first</option>}
                {workspace.templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} — {template.cardType}
                  </option>
                ))}
              </select>
              {selectedTemplate && (
                <span className="field-hint">{selectedTemplate.description}</span>
              )}
            </div>
          </section>

          {currentVersion && (
            (Object.keys(FIELD_GROUP_LABELS) as TemplateFieldPlacement[]).map((placement) => {
              const fields = currentVersion.fields.filter(
                (field) => field.placement === placement,
              );

              if (fields.length === 0) {
                return null;
              }

              return (
                <section className="create-card-dialog__section" key={placement}>
                  <h3>{FIELD_GROUP_LABELS[placement]}</h3>
                  <div className="form-grid">
                    {fields.map((field) => (
                      <CardFieldEditor
                        key={field.id}
                        field={field}
                        value={previewFieldValues[field.key] ?? field.defaultValue}
                        onChange={(value) => {
                          setFieldValues((currentValues) => ({
                            ...currentValues,
                            [field.key]: value,
                          }));
                        }}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}

          <fieldset className="form-fieldset">
            <legend>Add to collections <span>Optional</span></legend>
            <div className="checkbox-grid">
              {workspace.collections.map((collection) => (
                <label className="checkbox-card" key={collection.id}>
                  <input
                    type="checkbox"
                    checked={collectionIds.includes(collection.id)}
                    onChange={(changeEvent) => {
                      setCollectionIds((currentIds) =>
                        changeEvent.target.checked
                          ? [...currentIds, collection.id]
                          : currentIds.filter((collectionId) => collectionId !== collection.id),
                      );
                    }}
                  />
                  <span className="collection-color" style={{ backgroundColor: collection.accentColor }} />
                  <span>{collection.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </form>

        <aside className="create-card-dialog__preview" aria-label="Live card preview">
          <div className="create-card-dialog__preview-header">
            <div>
              <strong>Live preview</strong>
              <p>Updates as you type</p>
            </div>
            <span className="create-card-dialog__live-badge"><span /> Live</span>
          </div>
          {selectedTemplate && currentVersion ? (
            <div className="create-card-dialog__preview-card">
              <CardPreview
                name={cardName || 'Untitled card'}
                cardType={selectedTemplate.cardType}
                fieldValues={previewFieldValues}
                templateVersion={currentVersion}
                size="large"
              />
            </div>
          ) : (
            <p className="create-card-dialog__preview-empty">Select a template to see your card.</p>
          )}
          <p className="create-card-dialog__preview-note">
            <Icon name="info" size={15} /> Nothing is saved until you select Create card.
          </p>
        </aside>
      </div>
    </Modal>
  );
}
