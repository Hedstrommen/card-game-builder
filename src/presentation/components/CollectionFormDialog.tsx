import { useId, useState, type FormEvent } from 'react';
import type { CollectionSnapshot } from '../../domain/collections/Collection';
import { getDescendantCollectionIds } from '../collectionUtils';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';
import { Modal } from './Modal';

interface CollectionFormDialogProps {
  collection?: CollectionSnapshot;
  defaultParentId?: string | null;
  onClose: () => void;
}

export function CollectionFormDialog({
  collection,
  defaultParentId = null,
  onClose,
}: CollectionFormDialogProps) {
  const { application, workspace, refreshWorkspace, showToast, navigate } = useStudio();
  const formId = useId();
  const [name, setName] = useState(collection?.name ?? '');
  const [description, setDescription] = useState(collection?.description ?? '');
  const [parentCollectionId, setParentCollectionId] = useState<string | null>(
    collection?.parentCollectionId ?? defaultParentId,
  );
  const [accentColor, setAccentColor] = useState(collection?.accentColor ?? '#635bdf');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const excludedParentIds = collection
    ? getDescendantCollectionIds(workspace.collections, collection.id)
    : new Set<string>();

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    setIsSaving(true);
    setErrorMessage('');

    try {
      const details = {
        name,
        description,
        parentCollectionId,
        accentColor,
      };
      const savedCollection = collection
        ? await application.updateCollection(collection.id, details)
        : await application.createCollection(details);
      await refreshWorkspace();
      showToast(`Collection “${savedCollection.name}” was ${collection ? 'updated' : 'created'}.`);
      onClose();
      navigate({ page: 'collections', collectionId: savedCollection.id });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={collection ? 'Edit collection' : 'Create a collection'}
      description="Use collections for base games, factions, card types, or any other group."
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
            {isSaving ? 'Saving…' : collection ? 'Save changes' : 'Create collection'}
          </button>
        </>
      }
    >
      <form className="form-stack" id={formId} onSubmit={handleSubmit}>
        {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}
        <div className="form-field">
          <label htmlFor="collection-name">Name</label>
          <input
            id="collection-name"
            value={name}
            onChange={(changeEvent) => setName(changeEvent.target.value)}
            placeholder="e.g. Base game, Seekers, Assets"
            autoFocus
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="collection-description">Description</label>
          <textarea
            id="collection-description"
            value={description}
            onChange={(changeEvent) => setDescription(changeEvent.target.value)}
            placeholder="What belongs in this collection?"
            rows={3}
          />
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="collection-parent">Parent group</label>
            <select
              id="collection-parent"
              value={parentCollectionId ?? ''}
              onChange={(changeEvent) =>
                setParentCollectionId(changeEvent.target.value || null)
              }
            >
              <option value="">No parent</option>
              {workspace.collections
                .filter((candidate) => !excludedParentIds.has(candidate.id))
                .map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>{candidate.name}</option>
                ))}
            </select>
          </div>
          <div className="form-field form-field--color">
            <label htmlFor="collection-color">Color</label>
            <input
              id="collection-color"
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
