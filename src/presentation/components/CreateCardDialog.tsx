import { useId, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

interface CreateCardDialogProps {
  initialTemplateId?: string;
  onClose: () => void;
}

export function CreateCardDialog({ initialTemplateId, onClose }: CreateCardDialogProps) {
  const { application, workspace, refreshWorkspace, showToast, navigate } = useStudio();
  const formId = useId();
  const [cardName, setCardName] = useState('');
  const [templateId, setTemplateId] = useState(
    initialTemplateId ?? workspace.templates[0]?.id ?? '',
  );
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const selectedTemplate = workspace.templates.find((template) => template.id === templateId);

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    setIsSaving(true);
    setErrorMessage('');

    try {
      const createdCard = await application.createCard({
        name: cardName,
        templateId,
        collectionIds,
      });
      await refreshWorkspace();
      showToast(`“${createdCard.name}” was created.`);
      onClose();
      navigate({ page: 'card-editor', cardId: createdCard.id });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title="Create a new card"
      description="Start with a template, then make the card your own."
      onClose={onClose}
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
      <form className="form-stack" id={formId} onSubmit={handleSubmit}>
        {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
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
            onChange={(changeEvent) => setTemplateId(changeEvent.target.value)}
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
    </Modal>
  );
}
