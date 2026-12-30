import { useId, useState, type FormEvent } from 'react';
import { CARD_TYPES, type CardType } from '../../domain/templates/CardType';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';
import { Modal } from './Modal';

interface TemplateFormDialogProps {
  onClose: () => void;
}

export function TemplateFormDialog({ onClose }: TemplateFormDialogProps) {
  const { application, refreshWorkspace, showToast, navigate } = useStudio();
  const formId = useId();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cardType, setCardType] = useState<CardType>('Asset');
  const [accentColor, setAccentColor] = useState('#635bdf');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    setIsSaving(true);
    setErrorMessage('');

    try {
      const createdTemplate = await application.createTemplate({
        name,
        description,
        cardType,
        accentColor,
      });
      await refreshWorkspace();
      showToast(`Template “${createdTemplate.name}” was created.`);
      onClose();
      navigate({ page: 'template-editor', templateId: createdTemplate.id });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title="Create a card template"
      description="We’ll add sensible starter fields for this card type. You can customize everything next."
      onClose={onClose}
      footer={
        <>
          <button className="button button--secondary" onClick={onClose}>Cancel</button>
          <button
            className="button button--primary"
            type="submit"
            form={formId}
            disabled={isSaving || !name.trim()}
          >
            {isSaving ? 'Creating…' : 'Create template'}
          </button>
        </>
      }
    >
      <form className="form-stack" id={formId} onSubmit={handleSubmit}>
        {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
        <div className="form-field">
          <label htmlFor="template-name">Template name</label>
          <input
            id="template-name"
            value={name}
            onChange={(changeEvent) => setName(changeEvent.target.value)}
            placeholder="e.g. Classic Asset"
            autoFocus
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="template-description">Description</label>
          <textarea
            id="template-description"
            value={description}
            onChange={(changeEvent) => setDescription(changeEvent.target.value)}
            placeholder="When should this template be used?"
            rows={3}
          />
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="template-type">Card type</label>
            <select
              id="template-type"
              value={cardType}
              onChange={(changeEvent) => setCardType(changeEvent.target.value as CardType)}
            >
              {CARD_TYPES.map((availableCardType) => (
                <option key={availableCardType} value={availableCardType}>
                  {availableCardType}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field form-field--color">
            <label htmlFor="template-color">Accent</label>
            <input
              id="template-color"
              type="color"
              value={accentColor}
              onChange={(changeEvent) => setAccentColor(changeEvent.target.value)}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
